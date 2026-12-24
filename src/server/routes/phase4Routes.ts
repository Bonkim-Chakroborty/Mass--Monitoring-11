import { Router, type Response } from 'express';
import { and, desc, eq, gte, ilike, inArray, lte, or, sql } from 'drizzle-orm';
import { db } from '../../db/index.ts';
import {
  activityLogs,
  bazarEntries,
  budgetCategories,
  mealDeductionBatches,
  memberAccounts,
  members,
  messSettings,
  monthlyBudgets,
  notificationPreferences,
  notifications,
  paymentReceipts,
  riceTransactions,
  transactions,
  users,
} from '../../db/schema.ts';
import { ensureDatabaseSeeded } from '../../db/seed.ts';
import {
  requireAuth,
  requirePermission,
  type AuthRequest,
} from '../../middleware/auth.ts';
import { fromPaisa, getDhakaDateStr, toPaisa } from '../domain.ts';
import {
  BUDGET_CATEGORIES,
  budgetUpsertSchema,
  computeBudgetCategoryMetric,
  computeMemberDueFromLedger,
  duePaymentSchema,
  dueReminderSchema,
  formatReceiptNumber,
  getMonthKeyFromDate,
  getPreviousMonthKey,
  mapBazarCategoryToBudgetCategory,
  monthKeySchema,
  notificationPrefSchema,
  serializeBudgetCategoryMetric,
  type BudgetCategory,
} from '../phase4Domain.ts';
import { logActivity } from '../audit.ts';
import {
  createNotification,
  notificationBus,
  notifyRoleUsers,
} from '../services/notificationService.ts';
import { generateReceiptPdfBuffer } from '../services/receiptPdf.ts';

export const phase4Router = Router();
phase4Router.use(requireAuth);

const RECEIPT_SEQ_LOCK_ID = 948271;

function parsePositiveInt(raw: string | undefined): number | null {
  if (!raw) return null;
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function hasPerm(user: NonNullable<AuthRequest['authUser']>, perm: string): boolean {
  if (user.role === 'Super Admin' || user.role === 'Admin') return true;
  return user.permissions.includes(perm as never);
}

function canManageFinance(user: NonNullable<AuthRequest['authUser']>): boolean {
  return (
    user.role === 'Super Admin' ||
    user.role === 'Admin' ||
    user.role === 'Manager' ||
    hasPerm(user, 'money:manage_deposits')
  );
}

function canViewBudgets(user: NonNullable<AuthRequest['authUser']>): boolean {
  return (
    user.role === 'Super Admin' ||
    user.role === 'Admin' ||
    user.role === 'Manager' ||
    hasPerm(user, 'budget:manage')
  );
}

function dbPgCode(err: unknown): string | undefined {
  const e = err as { code?: string; cause?: { code?: string } };
  return e?.code ?? e?.cause?.code;
}

/**
 * Shared atomic receipt creation helper — must be called INSIDE a db.transaction after
 * acquiring `pg_advisory_xact_lock(RECEIPT_SEQ_LOCK_ID)`.
 */
export async function issueConfirmedReceiptInTx(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  params: {
    transactionId: number;
    memberId: number;
    memberName: string;
    memberEmail: string;
    paymentDate: string;
    amountPaisa: number;
    method: string;
    transactionReference: string;
    previousBalancePaisa: number;
    newBalancePaisa: number;
    receivedByUserId: number;
    receivedByName: string;
    notes: string;
  },
) {
  await tx.execute(sql`SELECT pg_advisory_xact_lock(${RECEIPT_SEQ_LOCK_ID})`);

  const yyyymm = params.paymentDate.replace(/-/g, '').slice(0, 6);
  const pattern = `MM-${yyyymm}-%`;
  const [seqRow] = await tx
    .select({
      maxRef: sql<string | null>`MAX(${paymentReceipts.receiptNumber})`,
    })
    .from(paymentReceipts)
    .where(ilike(paymentReceipts.receiptNumber, pattern));

  let nextSeq = 1;
  if (seqRow?.maxRef) {
    const parts = seqRow.maxRef.split('-');
    const lastNum = Number(parts[2] ?? '0');
    if (Number.isInteger(lastNum) && lastNum > 0) nextSeq = lastNum + 1;
  }

  const receiptNumber = formatReceiptNumber(yyyymm, nextSeq);
  const [messCfg] = await tx.select().from(messSettings).where(eq(messSettings.id, 1)).limit(1);

  const previousDuePaisa = Math.max(0, -params.previousBalancePaisa);
  const remainingDuePaisa = Math.max(0, -params.newBalancePaisa);

  const [receipt] = await tx
    .insert(paymentReceipts)
    .values({
      receiptNumber,
      transactionId: params.transactionId,
      memberId: params.memberId,
      memberName: params.memberName,
      memberEmail: params.memberEmail,
      paymentDate: params.paymentDate,
      amount: fromPaisa(params.amountPaisa),
      method: params.method,
      transactionReference: params.transactionReference,
      previousBalance: fromPaisa(params.previousBalancePaisa),
      newBalance: fromPaisa(params.newBalancePaisa),
      previousDue: fromPaisa(previousDuePaisa),
      remainingDue: fromPaisa(remainingDuePaisa),
      receivedByUserId: params.receivedByUserId,
      receivedByName: params.receivedByName,
      status: 'confirmed',
      notes: params.notes,
      messName: messCfg?.messName || 'Greenview Mess',
      messAddress: messCfg?.address || '',
      messContact: messCfg?.contactPhone || '',
    })
    .returning();

  return receipt;
}

/** Compute exact actual monthly expenses from approved Bazar + Rice entries (zero meal double-counting). */
async function computeMonthlyActuals(monthKey: string) {
  const start = `${monthKey}-01`;
  const end = `${monthKey}-31`;

  const [bazarRows, riceRows, batchRows] = await Promise.all([
    db
      .select()
      .from(bazarEntries)
      .where(
        and(
          eq(bazarEntries.approvalStatus, 'approved'),
          gte(bazarEntries.purchaseDate, start),
          lte(bazarEntries.purchaseDate, end),
        ),
      ),
    db
      .select()
      .from(riceTransactions)
      .where(
        and(
          eq(riceTransactions.approvalStatus, 'approved'),
          inArray(riceTransactions.type, ['purchase', 'stock_in']),
          gte(riceTransactions.txDate, start),
          lte(riceTransactions.txDate, end),
        ),
      ),
    db
      .select()
      .from(mealDeductionBatches)
      .where(and(gte(mealDeductionBatches.mealDate, start), lte(mealDeductionBatches.mealDate, end))),
  ]);

  const byCatPaisa: Record<BudgetCategory, number> = {
    Bazar: 0,
    Rice: 0,
    'Other Expenses': 0,
    Maintenance: 0,
    'Emergency Expenses': 0,
  };

  for (const b of bazarRows) {
    const mapped = mapBazarCategoryToBudgetCategory(b.category);
    byCatPaisa[mapped] += toPaisa(b.total);
  }
  for (const r of riceRows) {
    byCatPaisa.Rice += toPaisa(r.totalCost);
  }

  const totalActualPaisa = Object.values(byCatPaisa).reduce((a, b) => a + b, 0);
  // Informational reference ONLY — NOT added to totalActualPaisa so meal expense is never double-counted.
  const dailyMealDeductionPaisa = batchRows.reduce((a, b) => a + toPaisa(b.totalAmount), 0);

  return { byCatPaisa, totalActualPaisa, dailyMealDeductionPaisa, batchCount: batchRows.length };
}

// ============================================================
// 1. NOTIFICATION CENTER (/api/v1/notifications)
// ============================================================
phase4Router.get('/notifications/stream', (req: AuthRequest, res: Response) => {
  const userId = req.authUser!.id;
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);

  const onNotification = (payload: unknown) => {
    res.write(`event: notification\ndata: ${JSON.stringify(payload)}\n\n`);
  };

  const eventName = `user:${userId}`;
  notificationBus.on(eventName, onNotification);

  const heartbeat = setInterval(() => {
    res.write(': keepalive\n\n');
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    notificationBus.off(eventName, onNotification);
    res.end();
  });
});

phase4Router.get('/notifications/preferences', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.authUser!.id;
    const [pref] = await db
      .select()
      .from(notificationPreferences)
      .where(eq(notificationPreferences.userId, userId))
      .limit(1);

    res.json({
      preferences: pref ?? {
        userId,
        mealEnabled: true,
        financialEnabled: true,
        systemEnabled: true,
        remindersEnabled: true,
        browserPushEnabled: false,
        fcmToken: null,
      },
      pushConfigured: Boolean(process.env['VAPID_PUBLIC_KEY'] || process.env['FCM_SERVER_KEY']),
    });
  } catch (err) {
    console.error('Get notification preferences failed:', err);
    res.status(500).json({ error: 'Failed to load notification preferences.' });
  }
});

phase4Router.patch('/notifications/preferences', async (req: AuthRequest, res: Response) => {
  const parsed = notificationPrefSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid preferences.' });
    return;
  }
  try {
    const userId = req.authUser!.id;
    const [existing] = await db
      .select()
      .from(notificationPreferences)
      .where(eq(notificationPreferences.userId, userId))
      .limit(1);

    const nextValues = {
      userId,
      mealEnabled: parsed.data.mealEnabled ?? existing?.mealEnabled ?? true,
      financialEnabled: parsed.data.financialEnabled ?? existing?.financialEnabled ?? true,
      systemEnabled: parsed.data.systemEnabled ?? existing?.systemEnabled ?? true,
      remindersEnabled: parsed.data.remindersEnabled ?? existing?.remindersEnabled ?? true,
      browserPushEnabled: parsed.data.browserPushEnabled ?? existing?.browserPushEnabled ?? false,
      fcmToken: parsed.data.fcmToken !== undefined ? parsed.data.fcmToken : (existing?.fcmToken ?? null),
      updatedAt: new Date(),
    };

    const [saved] = await db
      .insert(notificationPreferences)
      .values(nextValues)
      .onConflictDoUpdate({
        target: notificationPreferences.userId,
        set: {
          mealEnabled: nextValues.mealEnabled,
          financialEnabled: nextValues.financialEnabled,
          systemEnabled: nextValues.systemEnabled,
          remindersEnabled: nextValues.remindersEnabled,
          browserPushEnabled: nextValues.browserPushEnabled,
          fcmToken: nextValues.fcmToken,
          updatedAt: nextValues.updatedAt,
        },
      })
      .returning();

    res.json({ preferences: saved });
  } catch (err) {
    console.error('Update notification preferences failed:', err);
    res.status(500).json({ error: 'Failed to update notification preferences.' });
  }
});

phase4Router.get('/notifications', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.authUser!.id;
    const category = String(req.query.category || '').trim();
    const unreadOnly = req.query.unreadOnly === 'true';
    const includeArchived = req.query.includeArchived === 'true';
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 25)));
    const offset = (page - 1) * limit;

    const conditions = [eq(notifications.userId, userId)];
    if (!includeArchived) conditions.push(eq(notifications.isArchived, false));
    if (unreadOnly) conditions.push(eq(notifications.isRead, false));
    if (category === 'meal' || category === 'financial' || category === 'system') {
      conditions.push(eq(notifications.category, category));
    }

    const [rows, totalRow, unreadRow] = await Promise.all([
      db
        .select()
        .from(notifications)
        .where(and(...conditions))
        .orderBy(desc(notifications.createdAt), desc(notifications.id))
        .limit(limit)
        .offset(offset),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(notifications)
        .where(and(...conditions)),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(notifications)
        .where(
          and(
            eq(notifications.userId, userId),
            eq(notifications.isRead, false),
            eq(notifications.isArchived, false),
          ),
        ),
    ]);

    res.json({
      notifications: rows,
      total: totalRow[0]?.count ?? 0,
      unreadCount: unreadRow[0]?.count ?? 0,
      page,
      limit,
    });
  } catch (err) {
    console.error('List notifications failed:', err);
    res.status(500).json({ error: 'Failed to load notifications.' });
  }
});

phase4Router.post('/notifications/read-all', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.authUser!.id;
    const now = new Date();
    const updated = await db
      .update(notifications)
      .set({ isRead: true, readAt: now })
      .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)))
      .returning({ id: notifications.id });

    res.json({ ok: true, markedCount: updated.length });
  } catch (err) {
    console.error('Mark all notifications read failed:', err);
    res.status(500).json({ error: 'Failed to mark notifications as read.' });
  }
});

phase4Router.patch('/notifications/:id/read', async (req: AuthRequest, res: Response) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid notification ID.' });
    return;
  }
  try {
    const [existing] = await db
      .select()
      .from(notifications)
      .where(eq(notifications.id, id))
      .limit(1);

    if (!existing) {
      res.status(404).json({ error: 'Notification not found.' });
      return;
    }
    if (existing.userId !== req.authUser!.id) {
      res.status(403).json({ error: 'Cannot access another user notification.' });
      return;
    }

    const [updated] = await db
      .update(notifications)
      .set({ isRead: true, readAt: existing.readAt ?? new Date() })
      .where(eq(notifications.id, id))
      .returning();

    res.json({ notification: updated });
  } catch (err) {
    console.error('Mark notification read failed:', err);
    res.status(500).json({ error: 'Failed to update notification.' });
  }
});

phase4Router.patch('/notifications/:id/archive', async (req: AuthRequest, res: Response) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid notification ID.' });
    return;
  }
  try {
    const [existing] = await db
      .select()
      .from(notifications)
      .where(eq(notifications.id, id))
      .limit(1);
    if (!existing) {
      res.status(404).json({ error: 'Notification not found.' });
      return;
    }
    if (existing.userId !== req.authUser!.id) {
      res.status(403).json({ error: 'Cannot archive another user notification.' });
      return;
    }
    const [updated] = await db
      .update(notifications)
      .set({ isArchived: true, isRead: true, readAt: existing.readAt ?? new Date() })
      .where(eq(notifications.id, id))
      .returning();
    res.json({ notification: updated });
  } catch (err) {
    console.error('Archive notification failed:', err);
    res.status(500).json({ error: 'Failed to archive notification.' });
  }
});

phase4Router.delete('/notifications/:id', async (req: AuthRequest, res: Response) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid notification ID.' });
    return;
  }
  try {
    const [existing] = await db
      .select()
      .from(notifications)
      .where(eq(notifications.id, id))
      .limit(1);
    if (!existing) {
      res.status(404).json({ error: 'Notification not found.' });
      return;
    }
    if (existing.userId !== req.authUser!.id && req.authUser!.role !== 'Super Admin') {
      res.status(403).json({ error: 'Cannot delete another user notification.' });
      return;
    }
    await db.delete(notifications).where(eq(notifications.id, id));
    res.json({ ok: true });
  } catch (err) {
    console.error('Delete notification failed:', err);
    res.status(500).json({ error: 'Failed to delete notification.' });
  }
});

// ============================================================
// 2. DUE MANAGEMENT (/api/v1/due)
// ============================================================
async function buildMemberDueRows(monthKey: string, restrictMemberId: number | null) {
  const memberRows = restrictMemberId
    ? await db.select().from(members).where(eq(members.id, restrictMemberId))
    : await db.select().from(members).orderBy(members.id);

  if (memberRows.length === 0) return [];
  const memberIds = memberRows.map((m) => m.id);

  const [acctRows, txRows] = await Promise.all([
    db.select().from(memberAccounts).where(inArray(memberAccounts.memberId, memberIds)),
    db
      .select()
      .from(transactions)
      .where(and(eq(transactions.accountType, 'member'), inArray(transactions.memberId, memberIds))),
  ]);

  const acctByMember = new Map(acctRows.map((a) => [a.memberId, a]));
  const txByMember = new Map<number, typeof txRows>();
  for (const tx of txRows) {
    const arr = txByMember.get(tx.memberId) ?? [];
    arr.push(tx);
    txByMember.set(tx.memberId, arr);
  }

  return memberRows.map((m) => {
    const acct = acctByMember.get(m.id);
    const mTx = txByMember.get(m.id) ?? [];
    const breakdown = computeMemberDueFromLedger({
      monthKey,
      transactions: mTx,
      accountBalance: acct ? acct.balance : undefined,
    });
    return {
      memberId: m.id,
      userId: m.userId,
      memberName: m.name,
      email: m.email || '',
      phone: m.phone,
      roleName: m.roleName,
      memberStatus: m.status,
      previousDue: fromPaisa(breakdown.previousDuePaisa),
      newCharges: fromPaisa(breakdown.newChargesPaisa),
      payments: fromPaisa(breakdown.paymentsPaisa),
      totalCharged: fromPaisa(breakdown.totalChargedPaisa),
      totalPaid: fromPaisa(breakdown.totalPaidPaisa),
      currentDue: fromPaisa(breakdown.currentDuePaisa),
      netBalance: fromPaisa(breakdown.netBalancePaisa),
      lastPaymentDate: breakdown.lastPaymentDate,
      status: breakdown.status,
    };
  });
}

phase4Router.get('/due/overview', async (req: AuthRequest, res: Response) => {
  try {
    const rawMonth = String(req.query.month || '').trim();
    const monthKey = monthKeySchema.safeParse(rawMonth).success
      ? rawMonth
      : getMonthKeyFromDate(getDhakaDateStr());
    const user = req.authUser!;
    const isStaff = canManageFinance(user);
    const restrictId = isStaff ? null : (user.memberId ?? -1);

    const rows = restrictId === -1 ? [] : await buildMemberDueRows(monthKey, restrictId);

    let totalDuePaisa = 0;
    let totalPaidPaisa = 0;
    let totalChargedPaisa = 0;
    let partiallyPaidPaisa = 0;
    let unpaidAmountPaisa = 0;
    let paidCount = 0;
    let partialCount = 0;
    let unpaidCount = 0;

    for (const r of rows) {
      const due = toPaisa(r.currentDue);
      totalDuePaisa += due;
      totalPaidPaisa += toPaisa(r.totalPaid);
      totalChargedPaisa += toPaisa(r.totalCharged);
      if (r.status === 'Paid') paidCount += 1;
      else if (r.status === 'Partially Paid') {
        partialCount += 1;
        partiallyPaidPaisa += due;
      } else {
        unpaidCount += 1;
        unpaidAmountPaisa += due;
      }
    }

    res.json({
      monthKey,
      scopedToSelf: !isStaff,
      totalMessDue: fromPaisa(totalDuePaisa),
      totalMemberDue: fromPaisa(totalDuePaisa),
      totalPaid: fromPaisa(totalPaidPaisa),
      totalCharged: fromPaisa(totalChargedPaisa),
      partiallyPaidAmount: fromPaisa(partiallyPaidPaisa),
      unpaidAmount: fromPaisa(unpaidAmountPaisa),
      paidCount,
      partialCount,
      unpaidCount,
      memberCount: rows.length,
    });
  } catch (err) {
    console.error('Due overview failed:', err);
    res.status(500).json({ error: 'Failed to load due overview.' });
  }
});

phase4Router.get('/due/members', async (req: AuthRequest, res: Response) => {
  try {
    const rawMonth = String(req.query.month || '').trim();
    const monthKey = monthKeySchema.safeParse(rawMonth).success
      ? rawMonth
      : getMonthKeyFromDate(getDhakaDateStr());
    const search = String(req.query.search || '').trim().toLowerCase();
    const statusFilter = String(req.query.status || '').trim();

    const user = req.authUser!;
    const isStaff = canManageFinance(user);
    const restrictId = isStaff ? null : (user.memberId ?? -1);

    let rows = restrictId === -1 ? [] : await buildMemberDueRows(monthKey, restrictId);
    if (search) {
      rows = rows.filter(
        (r) =>
          r.memberName.toLowerCase().includes(search) ||
          String(r.memberId).includes(search) ||
          r.email.toLowerCase().includes(search) ||
          r.phone.includes(search),
      );
    }
    if (statusFilter === 'Paid' || statusFilter === 'Partially Paid' || statusFilter === 'Unpaid') {
      rows = rows.filter((r) => r.status === statusFilter);
    }

    res.json({ monthKey, members: rows });
  } catch (err) {
    console.error('Due members list failed:', err);
    res.status(500).json({ error: 'Failed to load member due list.' });
  }
});

phase4Router.get('/due/members/:id', async (req: AuthRequest, res: Response) => {
  const memberId = parsePositiveInt(req.params.id);
  if (!memberId) {
    res.status(400).json({ error: 'Invalid member ID.' });
    return;
  }
  const user = req.authUser!;
  if (!canManageFinance(user) && user.memberId !== memberId) {
    res.status(403).json({ error: 'Access denied: cannot view another member due statement.' });
    return;
  }
  try {
    const rawMonth = String(req.query.month || '').trim();
    const monthKey = monthKeySchema.safeParse(rawMonth).success
      ? rawMonth
      : getMonthKeyFromDate(getDhakaDateStr());

    const rows = await buildMemberDueRows(monthKey, memberId);
    if (rows.length === 0) {
      res.status(404).json({ error: 'Member not found.' });
      return;
    }

    const [txRows, receipts] = await Promise.all([
      db
        .select()
        .from(transactions)
        .where(and(eq(transactions.accountType, 'member'), eq(transactions.memberId, memberId)))
        .orderBy(desc(transactions.txDate), desc(transactions.id))
        .limit(200),
      db
        .select()
        .from(paymentReceipts)
        .where(eq(paymentReceipts.memberId, memberId))
        .orderBy(desc(paymentReceipts.generatedAt))
        .limit(100),
    ]);

    res.json({ monthKey, due: rows[0], transactions: txRows, receipts });
  } catch (err) {
    console.error('Due member detail failed:', err);
    res.status(500).json({ error: 'Failed to load member due statement.' });
  }
});

phase4Router.get('/due/history', async (req: AuthRequest, res: Response) => {
  try {
    const user = req.authUser!;
    const isStaff = canManageFinance(user);
    const qMemberId = req.query.memberId ? parsePositiveInt(String(req.query.memberId)) : null;
    if (qMemberId && !isStaff && user.memberId !== qMemberId) {
      res.status(403).json({ error: 'Access denied: cannot view another member payment history.' });
      return;
    }
    const effectiveMemberId = isStaff ? qMemberId : user.memberId;
    if (!isStaff && !effectiveMemberId) {
      res.json({ payments: [] });
      return;
    }

    const conditions = [
      eq(transactions.accountType, 'member'),
      eq(transactions.direction, 'credit'),
    ];
    if (effectiveMemberId) conditions.push(eq(transactions.memberId, effectiveMemberId));
    const fromDate = String(req.query.from || '').trim();
    const toDate = String(req.query.to || '').trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(fromDate)) conditions.push(gte(transactions.txDate, fromDate));
    if (/^\d{4}-\d{2}-\d{2}$/.test(toDate)) conditions.push(lte(transactions.txDate, toDate));

    const rows = await db
      .select({
        id: transactions.id,
        reference: transactions.reference,
        txDate: transactions.txDate,
        memberId: transactions.memberId,
        memberName: members.name,
        kind: transactions.kind,
        amount: transactions.amount,
        balanceAfter: transactions.balanceAfter,
        method: transactions.method,
        description: transactions.description,
        createdAt: transactions.createdAt,
        receiptId: paymentReceipts.id,
        receiptNumber: paymentReceipts.receiptNumber,
      })
      .from(transactions)
      .innerJoin(members, eq(transactions.memberId, members.id))
      .leftJoin(paymentReceipts, eq(paymentReceipts.transactionId, transactions.id))
      .where(and(...conditions))
      .orderBy(desc(transactions.txDate), desc(transactions.id))
      .limit(200);

    res.json({ payments: rows });
  } catch (err) {
    console.error('Due payment history failed:', err);
    res.status(500).json({ error: 'Failed to load payment history.' });
  }
});

phase4Router.post(
  '/due/payments',
  requirePermission('money:manage_deposits'),
  async (req: AuthRequest, res: Response) => {
    const parsed = duePaymentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid payment payload.' });
      return;
    }

    try {
      await ensureDatabaseSeeded();
      const paymentDate = parsed.data.paymentDate || getDhakaDateStr();
      const amountPaisa = toPaisa(parsed.data.amount);
      const idempKey =
        (req.headers['idempotency-key'] as string | undefined)?.trim() ||
        parsed.data.idempotencyKey ||
        parsed.data.transactionReference ||
        `duepay_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const reference = idempKey.slice(0, 120);

      const result = await db.transaction(async (tx) => {
        const [member] = await tx
          .select()
          .from(members)
          .where(eq(members.id, parsed.data.memberId))
          .limit(1);
        if (!member) {
          throw Object.assign(new Error('Member not found.'), { httpStatus: 404 });
        }

        await tx
          .insert(memberAccounts)
          .values({
            memberId: member.id,
            balance: '0.00',
            totalDeposited: '0.00',
            totalMealDeducted: '0.00',
            totalOtherCharges: '0.00',
          })
          .onConflictDoNothing({ target: memberAccounts.memberId });

        await tx.execute(
          sql`SELECT id FROM member_accounts WHERE member_id = ${member.id} FOR UPDATE`,
        );
        const [acct] = await tx
          .select()
          .from(memberAccounts)
          .where(eq(memberAccounts.memberId, member.id))
          .limit(1);

        const prevBalPaisa = toPaisa(acct.balance);
        const nextBalPaisa = prevBalPaisa + amountPaisa;
        const nextDepPaisa = toPaisa(acct.totalDeposited) + amountPaisa;

        const [txRow] = await tx
          .insert(transactions)
          .values({
            reference,
            txDate: paymentDate,
            accountType: 'member',
            memberId: member.id,
            kind: 'deposit',
            direction: 'credit',
            amount: fromPaisa(amountPaisa),
            balanceAfter: fromPaisa(nextBalPaisa),
            method: parsed.data.method,
            description:
              parsed.data.notes ||
              `Due payment (${parsed.data.method}) — ${member.name}`,
            createdBy: req.authUser!.id,
          })
          .returning();

        const [updatedAcct] = await tx
          .update(memberAccounts)
          .set({
            balance: fromPaisa(nextBalPaisa),
            totalDeposited: fromPaisa(nextDepPaisa),
            updatedAt: new Date(),
          })
          .where(eq(memberAccounts.id, acct.id))
          .returning();

        const receipt = await issueConfirmedReceiptInTx(tx, {
          transactionId: txRow.id,
          memberId: member.id,
          memberName: member.name,
          memberEmail: member.email || '',
          paymentDate,
          amountPaisa,
          method: parsed.data.method,
          transactionReference: reference,
          previousBalancePaisa: prevBalPaisa,
          newBalancePaisa: nextBalPaisa,
          receivedByUserId: req.authUser!.id,
          receivedByName: req.authUser!.displayName,
          notes: parsed.data.notes || '',
        });

        return {
          transaction: txRow,
          account: updatedAcct,
          receipt,
          member,
          prevBalPaisa,
          nextBalPaisa,
        };
      });

      // Notify member (if linked user account exists) & managers
      if (result.member.userId) {
        await createNotification({
          userId: result.member.userId,
          category: 'financial',
          type: 'payment_received',
          title: `Payment received: ৳${result.receipt.amount}`,
          description: `Receipt ${result.receipt.receiptNumber} generated for your ${parsed.data.method} payment. Remaining due: ৳${result.receipt.remainingDue}.`,
          titleBn: `পেমেন্ট গৃহীত: ৳${result.receipt.amount}`,
          descriptionBn: `আপনার ${parsed.data.method} পেমেন্টের জন্য রসিদ ${result.receipt.receiptNumber} তৈরি হয়েছে। অবশিষ্ট বকেয়া: ৳${result.receipt.remainingDue}।`,
          relatedEntityType: 'payment_receipt',
          relatedEntityId: result.receipt.id,
          actionUrl: '/member/payments',
          bypassPreferences: true,
        });
      }

      await logActivity({
        actor: req.authUser!,
        action: 'due.payment_recorded',
        module: 'due',
        entityType: 'payment_receipt',
        entityId: result.receipt.id,
        summary: `Recorded payment of ৳${result.receipt.amount} from ${result.member.name} (${parsed.data.method}). Receipt ${result.receipt.receiptNumber}.`,
        previousValue: { balance: fromPaisa(result.prevBalPaisa) },
        newValue: {
          balance: fromPaisa(result.nextBalPaisa),
          receiptNumber: result.receipt.receiptNumber,
          reference,
        },
        req,
      });

      res.status(201).json({
        transaction: result.transaction,
        account: result.account,
        receipt: result.receipt,
      });
    } catch (err: unknown) {
      const e = err as { httpStatus?: number; message?: string };
      if (e?.httpStatus) {
        res.status(e.httpStatus).json({ error: e.message });
        return;
      }
      if (dbPgCode(err) === '23505') {
        res.status(409).json({ error: 'Duplicate payment reference prevented.' });
        return;
      }
      console.error('Record due payment failed:', err);
      res.status(500).json({ error: 'Failed to record due payment.' });
    }
  },
);

phase4Router.post(
  '/due/reminders',
  requirePermission('money:manage_deposits'),
  async (req: AuthRequest, res: Response) => {
    const parsed = dueReminderSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid reminder request.' });
      return;
    }
    try {
      const monthKey = getMonthKeyFromDate(getDhakaDateStr());
      const rows = await buildMemberDueRows(monthKey, parsed.data.memberId ?? null);
      const dueMembers = rows.filter((r) => toPaisa(r.currentDue) > 0 && r.userId);
      await Promise.all(
        dueMembers.map((m) =>
          createNotification({
            userId: m.userId!,
            category: 'financial',
            type: 'due_reminder',
            title: `Due reminder: ৳${m.currentDue}`,
            description: `You currently have an outstanding mess balance of ৳${m.currentDue}. Please clear it at your convenience.`,
            titleBn: `বকেয়া অনুস্মারক: ৳${m.currentDue}`,
            descriptionBn: `আপনার বর্তমান মেস বকেয়া ৳${m.currentDue}। সুবিধামতো পরিশোধ করার অনুরোধ করা হলো।`,
            relatedEntityType: 'member',
            relatedEntityId: m.memberId,
            actionUrl: '/member/my-account',
          }),
        ),
      );
      await logActivity({
        actor: req.authUser!,
        action: 'due.reminders_sent',
        module: 'due',
        entityType: 'member',
        entityId: parsed.data.memberId ?? 'all',
        summary: `Sent due reminders to ${dueMembers.length} member(s).`,
        req,
      });
      res.json({ ok: true, sentCount: dueMembers.length });
    } catch (err) {
      console.error('Send due reminders failed:', err);
      res.status(500).json({ error: 'Failed to send due reminders.' });
    }
  },
);

// ============================================================
// 3. ACTIVITY LOG (/api/v1/activity-logs — IMMUTABLE APPEND-ONLY)
// ============================================================
const MANAGER_ALLOWED_AUDIT_MODULES = [
  'meal',
  'due',
  'payment',
  'ledger',
  'bazar',
  'rice',
  'notice',
  'complaint',
  'receipt',
  'budget',
];

const MEMBER_ALLOWED_AUDIT_MODULES = ['meal', 'complaint', 'auth', 'receipt'];

function buildActivityScopeConditions(user: NonNullable<AuthRequest['authUser']>) {
  if (user.role === 'Super Admin' || user.role === 'Admin') {
    return [];
  }
  if (user.role === 'Manager') {
    return [
      or(
        inArray(activityLogs.module, MANAGER_ALLOWED_AUDIT_MODULES),
        eq(activityLogs.actorUserId, user.id),
      )!,
    ];
  }
  if (user.role === 'Assistant Manager' && hasPerm(user, 'activity:view')) {
    return [
      or(
        inArray(activityLogs.module, MANAGER_ALLOWED_AUDIT_MODULES),
        eq(activityLogs.actorUserId, user.id),
      )!,
    ];
  }
  return [
    eq(activityLogs.actorUserId, user.id),
    inArray(activityLogs.module, MEMBER_ALLOWED_AUDIT_MODULES),
  ];
}

phase4Router.get('/activity-logs/export', async (req: AuthRequest, res: Response) => {
  const user = req.authUser!;
  if (
    user.role !== 'Super Admin' &&
    user.role !== 'Admin' &&
    user.role !== 'Manager' &&
    !hasPerm(user, 'activity:view')
  ) {
    res.status(403).json({ error: 'Activity log export requires management authorization.' });
    return;
  }
  try {
    const scope = buildActivityScopeConditions(user);
    const rows = await db
      .select()
      .from(activityLogs)
      .where(scope.length ? and(...scope) : undefined)
      .orderBy(desc(activityLogs.createdAt), desc(activityLogs.id))
      .limit(1000);

    const escape = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const header = ['ID', 'Timestamp', 'Actor', 'Role', 'Module', 'Action', 'Entity Type', 'Entity ID', 'Summary', 'IP'];
    const lines = [
      header.map(escape).join(','),
      ...rows.map((r) =>
        [
          r.id,
          r.createdAt.toISOString(),
          r.actorName,
          r.actorRole,
          r.module,
          r.action,
          r.entityType,
          r.entityId,
          r.summary,
          r.ipAddress ?? '',
        ]
          .map(escape)
          .join(','),
      ),
    ];

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="mess-activity-logs.csv"');
    res.send('\uFEFF' + lines.join('\n'));
  } catch (err) {
    console.error('Export activity logs failed:', err);
    res.status(500).json({ error: 'Failed to export activity logs.' });
  }
});

phase4Router.get('/activity-logs', async (req: AuthRequest, res: Response) => {
  try {
    const user = req.authUser!;
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 25)));
    const offset = (page - 1) * limit;

    const conditions = [...buildActivityScopeConditions(user)];

    const mod = String(req.query.module || '').trim();
    const roleFilter = String(req.query.role || '').trim();
    const actionFilter = String(req.query.action || '').trim();
    const userFilter = parsePositiveInt(req.query.userId ? String(req.query.userId) : undefined);
    const search = String(req.query.search || '').trim();
    const fromDate = String(req.query.from || '').trim();
    const toDate = String(req.query.to || '').trim();

    if (mod) conditions.push(eq(activityLogs.module, mod));
    if (roleFilter) conditions.push(eq(activityLogs.actorRole, roleFilter));
    if (actionFilter) conditions.push(ilike(activityLogs.action, `%${actionFilter}%`));
    if (userFilter && (user.role === 'Super Admin' || user.role === 'Admin' || userFilter === user.id)) {
      conditions.push(eq(activityLogs.actorUserId, userFilter));
    }
    if (search) {
      conditions.push(
        or(
          ilike(activityLogs.summary, `%${search}%`),
          ilike(activityLogs.actorName, `%${search}%`),
          ilike(activityLogs.action, `%${search}%`),
        )!,
      );
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(fromDate)) {
      conditions.push(gte(activityLogs.createdAt, new Date(`${fromDate}T00:00:00+06:00`)));
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(toDate)) {
      conditions.push(lte(activityLogs.createdAt, new Date(`${toDate}T23:59:59.999+06:00`)));
    }

    const whereClause = conditions.length ? and(...conditions) : undefined;
    const [rows, countRow] = await Promise.all([
      db
        .select()
        .from(activityLogs)
        .where(whereClause)
        .orderBy(desc(activityLogs.createdAt), desc(activityLogs.id))
        .limit(limit)
        .offset(offset),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(activityLogs)
        .where(whereClause),
    ]);

    res.json({
      logs: rows,
      total: countRow[0]?.count ?? 0,
      page,
      limit,
      scope: user.role === 'Super Admin' || user.role === 'Admin' ? 'global' : user.role === 'Manager' ? 'management' : 'self',
    });
  } catch (err) {
    console.error('List activity logs failed:', err);
    res.status(500).json({ error: 'Failed to load activity logs.' });
  }
});

phase4Router.get('/activity-logs/:id', async (req: AuthRequest, res: Response) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid log ID.' });
    return;
  }
  try {
    const scope = buildActivityScopeConditions(req.authUser!);
    const [row] = await db
      .select()
      .from(activityLogs)
      .where(scope.length ? and(eq(activityLogs.id, id), ...scope) : eq(activityLogs.id, id))
      .limit(1);

    if (!row) {
      res.status(404).json({ error: 'Activity log not found or access denied.' });
      return;
    }
    res.json({ log: row });
  } catch (err) {
    console.error('Get activity log failed:', err);
    res.status(500).json({ error: 'Failed to fetch activity log.' });
  }
});

// ============================================================
// 4. MONTHLY BUDGET (/api/v1/budgets)
// ============================================================
async function hydrateBudget(budgetRow: typeof monthlyBudgets.$inferSelect) {
  const [catRows, actuals, prevActuals] = await Promise.all([
    db.select().from(budgetCategories).where(eq(budgetCategories.budgetId, budgetRow.id)),
    computeMonthlyActuals(budgetRow.monthKey),
    computeMonthlyActuals(getPreviousMonthKey(budgetRow.monthKey)),
  ]);

  const allocMap = new Map(catRows.map((c) => [c.category as BudgetCategory, c]));
  const categories = BUDGET_CATEGORIES.map((cat) => {
    const allocRow = allocMap.get(cat);
    const metric = computeBudgetCategoryMetric({
      category: cat,
      allocated: allocRow ? allocRow.allocatedAmount : '0.00',
      actual: fromPaisa(actuals.byCatPaisa[cat]),
    });
    return {
      ...serializeBudgetCategoryMetric(metric),
      notes: allocRow?.notes ?? '',
      previousMonthActual: fromPaisa(prevActuals.byCatPaisa[cat]),
    };
  });

  const totalMetric = computeBudgetCategoryMetric({
    category: 'Bazar',
    allocated: budgetRow.totalBudget,
    actual: fromPaisa(actuals.totalActualPaisa),
  });

  return {
    id: budgetRow.id,
    monthKey: budgetRow.monthKey,
    totalBudget: budgetRow.totalBudget,
    expectedIncome: budgetRow.expectedIncome,
    expectedExpenses: budgetRow.expectedExpenses,
    actualExpenses: fromPaisa(actuals.totalActualPaisa),
    remainingBudget: fromPaisa(totalMetric.remainingPaisa),
    usagePct: totalMetric.usagePct,
    alertLevel: totalMetric.alertLevel,
    previousMonthKey: getPreviousMonthKey(budgetRow.monthKey),
    previousMonthActualExpenses: fromPaisa(prevActuals.totalActualPaisa),
    // Separate informational metric — NEVER added to actualExpenses (prevents meal double counting!)
    dailyMealDeductionReference: fromPaisa(actuals.dailyMealDeductionPaisa),
    dailyMealBatchCount: actuals.batchCount,
    notes: budgetRow.notes,
    categories,
    updatedAt: budgetRow.updatedAt,
  };
}

phase4Router.get('/budgets', async (req: AuthRequest, res: Response) => {
  if (!canViewBudgets(req.authUser!)) {
    res.status(403).json({ error: 'Global budget access requires management permission.' });
    return;
  }
  try {
    const rows = await db
      .select()
      .from(monthlyBudgets)
      .orderBy(desc(monthlyBudgets.monthKey))
      .limit(24);
    const hydrated = await Promise.all(rows.map((r) => hydrateBudget(r)));

    const currentMonth = getMonthKeyFromDate(getDhakaDateStr());
    const liveCurrentActuals = await computeMonthlyActuals(currentMonth);

    res.json({
      budgets: hydrated,
      currentMonthKey: currentMonth,
      currentMonthActuals: {
        totalActualExpenses: fromPaisa(liveCurrentActuals.totalActualPaisa),
        dailyMealDeductionReference: fromPaisa(liveCurrentActuals.dailyMealDeductionPaisa),
        categories: BUDGET_CATEGORIES.map((c) => ({
          category: c,
          actualAmount: fromPaisa(liveCurrentActuals.byCatPaisa[c]),
        })),
      },
    });
  } catch (err) {
    console.error('List budgets failed:', err);
    res.status(500).json({ error: 'Failed to load monthly budgets.' });
  }
});

phase4Router.get('/budgets/:idOrMonth', async (req: AuthRequest, res: Response) => {
  if (!canViewBudgets(req.authUser!)) {
    res.status(403).json({ error: 'Global budget access requires management permission.' });
    return;
  }
  try {
    const param = String(req.params.idOrMonth);
    const [row] = monthKeySchema.safeParse(param).success
      ? await db.select().from(monthlyBudgets).where(eq(monthlyBudgets.monthKey, param)).limit(1)
      : parsePositiveInt(param)
        ? await db.select().from(monthlyBudgets).where(eq(monthlyBudgets.id, Number(param))).limit(1)
        : [undefined];

    if (!row) {
      res.status(404).json({ error: 'Budget not found.' });
      return;
    }
    res.json({ budget: await hydrateBudget(row) });
  } catch (err) {
    console.error('Get budget failed:', err);
    res.status(500).json({ error: 'Failed to fetch monthly budget.' });
  }
});

phase4Router.post(
  '/budgets',
  requirePermission('budget:manage'),
  async (req: AuthRequest, res: Response) => {
    const parsed = budgetUpsertSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid budget payload.' });
      return;
    }
    try {
      const totalBudgetPaisa = parsed.data.categories.reduce(
        (sum, c) => sum + toPaisa(c.allocatedAmount),
        0,
      );
      const expectedExpPaisa =
        parsed.data.expectedExpenses !== undefined
          ? toPaisa(parsed.data.expectedExpenses)
          : totalBudgetPaisa;

      const created = await db.transaction(async (tx) => {
        const [budgetRow] = await tx
          .insert(monthlyBudgets)
          .values({
            monthKey: parsed.data.monthKey,
            totalBudget: fromPaisa(totalBudgetPaisa),
            expectedIncome: fromPaisa(toPaisa(parsed.data.expectedIncome)),
            expectedExpenses: fromPaisa(expectedExpPaisa),
            notes: parsed.data.notes ?? '',
            createdBy: req.authUser!.id,
            updatedBy: req.authUser!.id,
          })
          .returning();

        for (const cat of parsed.data.categories) {
          await tx
            .insert(budgetCategories)
            .values({
              budgetId: budgetRow.id,
              category: cat.category,
              allocatedAmount: fromPaisa(toPaisa(cat.allocatedAmount)),
              notes: cat.notes ?? '',
            })
            .onConflictDoUpdate({
              target: [budgetCategories.budgetId, budgetCategories.category],
              set: {
                allocatedAmount: fromPaisa(toPaisa(cat.allocatedAmount)),
                notes: cat.notes ?? '',
              },
            });
        }
        return budgetRow;
      });

      const hydrated = await hydrateBudget(created);

      // Alert managers/admins on 80% warning or 100% overspent categories
      const alerts = hydrated.categories.filter((c) => c.alertLevel !== 'ok');
      if (alerts.length > 0) {
        await notifyRoleUsers(['Super Admin', 'Admin', 'Manager'], {
          category: 'financial',
          type: 'budget_alert',
          title: `Budget alert for ${hydrated.monthKey}`,
          description: alerts
            .map((a) => `${a.category}: ${a.usagePct}% used`)
            .join(', '),
          titleBn: `${hydrated.monthKey} মাসের বাজেট সতর্কতা`,
          descriptionBn: alerts
            .map((a) => `${a.category}: ${a.usagePct}% ব্যবহৃত`)
            .join(', '),
          relatedEntityType: 'monthly_budget',
          relatedEntityId: hydrated.id,
          actionUrl: '/budget',
        });
      }

      await logActivity({
        actor: req.authUser!,
        action: 'budget.created',
        module: 'budget',
        entityType: 'monthly_budget',
        entityId: created.id,
        summary: `Created budget for ${created.monthKey} (total ৳${created.totalBudget}).`,
        newValue: { monthKey: created.monthKey, totalBudget: created.totalBudget },
        req,
      });

      res.status(201).json({ budget: hydrated });
    } catch (err: unknown) {
      if (dbPgCode(err) === '23505') {
        res.status(409).json({ error: 'A budget already exists for this month. Use update instead.' });
        return;
      }
      console.error('Create budget failed:', err);
      res.status(500).json({ error: 'Failed to create monthly budget.' });
    }
  },
);

phase4Router.put(
  '/budgets/:id',
  requirePermission('budget:manage'),
  async (req: AuthRequest, res: Response) => {
    const id = parsePositiveInt(req.params.id);
    const parsed = budgetUpsertSchema.safeParse(req.body);
    if (!id || !parsed.success) {
      res.status(400).json({ error: 'Invalid budget ID or update fields.' });
      return;
    }
    try {
      const [existing] = await db
        .select()
        .from(monthlyBudgets)
        .where(eq(monthlyBudgets.id, id))
        .limit(1);
      if (!existing) {
        res.status(404).json({ error: 'Budget not found.' });
        return;
      }

      const totalBudgetPaisa = parsed.data.categories.reduce(
        (sum, c) => sum + toPaisa(c.allocatedAmount),
        0,
      );
      const expectedExpPaisa =
        parsed.data.expectedExpenses !== undefined
          ? toPaisa(parsed.data.expectedExpenses)
          : totalBudgetPaisa;

      const updated = await db.transaction(async (tx) => {
        const [row] = await tx
          .update(monthlyBudgets)
          .set({
            totalBudget: fromPaisa(totalBudgetPaisa),
            expectedIncome: fromPaisa(toPaisa(parsed.data.expectedIncome)),
            expectedExpenses: fromPaisa(expectedExpPaisa),
            notes: parsed.data.notes ?? existing.notes,
            updatedBy: req.authUser!.id,
            updatedAt: new Date(),
          })
          .where(eq(monthlyBudgets.id, id))
          .returning();

        for (const cat of parsed.data.categories) {
          await tx
            .insert(budgetCategories)
            .values({
              budgetId: id,
              category: cat.category,
              allocatedAmount: fromPaisa(toPaisa(cat.allocatedAmount)),
              notes: cat.notes ?? '',
            })
            .onConflictDoUpdate({
              target: [budgetCategories.budgetId, budgetCategories.category],
              set: {
                allocatedAmount: fromPaisa(toPaisa(cat.allocatedAmount)),
                notes: cat.notes ?? '',
              },
            });
        }
        return row;
      });

      await logActivity({
        actor: req.authUser!,
        action: 'budget.updated',
        module: 'budget',
        entityType: 'monthly_budget',
        entityId: id,
        summary: `Updated budget for ${updated.monthKey} (৳${existing.totalBudget} → ৳${updated.totalBudget}).`,
        previousValue: { totalBudget: existing.totalBudget, expectedIncome: existing.expectedIncome },
        newValue: { totalBudget: updated.totalBudget, expectedIncome: updated.expectedIncome },
        req,
      });

      res.json({ budget: await hydrateBudget(updated) });
    } catch (err) {
      console.error('Update budget failed:', err);
      res.status(500).json({ error: 'Failed to update monthly budget.' });
    }
  },
);

// ============================================================
// 5. PAYMENT RECEIPTS (/api/v1/receipts)
// ============================================================
phase4Router.get('/receipts', async (req: AuthRequest, res: Response) => {
  try {
    const user = req.authUser!;
    const isStaff = canManageFinance(user);
    const qMemberId = req.query.memberId ? parsePositiveInt(String(req.query.memberId)) : null;
    if (qMemberId && !isStaff && user.memberId !== qMemberId) {
      res.status(403).json({ error: 'Access denied: cannot view another member receipts.' });
      return;
    }

    const conditions = [];
    if (!isStaff) {
      if (!user.memberId) {
        res.json({ receipts: [], total: 0, page: 1, limit: 25 });
        return;
      }
      conditions.push(eq(paymentReceipts.memberId, user.memberId));
    } else if (qMemberId) {
      conditions.push(eq(paymentReceipts.memberId, qMemberId));
    }

    const search = String(req.query.search || '').trim();
    const fromDate = String(req.query.from || '').trim();
    const toDate = String(req.query.to || '').trim();
    const statusFilter = String(req.query.status || '').trim();
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 25)));
    const offset = (page - 1) * limit;

    if (search) {
      conditions.push(
        or(
          ilike(paymentReceipts.receiptNumber, `%${search}%`),
          ilike(paymentReceipts.memberName, `%${search}%`),
          ilike(paymentReceipts.transactionReference, `%${search}%`),
        )!,
      );
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(fromDate)) conditions.push(gte(paymentReceipts.paymentDate, fromDate));
    if (/^\d{4}-\d{2}-\d{2}$/.test(toDate)) conditions.push(lte(paymentReceipts.paymentDate, toDate));
    if (statusFilter === 'confirmed' || statusFilter === 'reversed') {
      conditions.push(eq(paymentReceipts.status, statusFilter));
    }

    const whereClause = conditions.length ? and(...conditions) : undefined;
    const [rows, countRow] = await Promise.all([
      db
        .select()
        .from(paymentReceipts)
        .where(whereClause)
        .orderBy(desc(paymentReceipts.generatedAt), desc(paymentReceipts.id))
        .limit(limit)
        .offset(offset),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(paymentReceipts)
        .where(whereClause),
    ]);

    res.json({ receipts: rows, total: countRow[0]?.count ?? 0, page, limit });
  } catch (err) {
    console.error('List receipts failed:', err);
    res.status(500).json({ error: 'Failed to load payment receipts.' });
  }
});

phase4Router.get('/receipts/verify/:receiptNumber', async (req: AuthRequest, res: Response) => {
  const num = String(req.params.receiptNumber || '').trim();
  if (!num || num.length > 40) {
    res.status(400).json({ valid: false, error: 'Invalid receipt number.' });
    return;
  }
  try {
    const [receipt] = await db
      .select()
      .from(paymentReceipts)
      .where(ilike(paymentReceipts.receiptNumber, num))
      .limit(1);

    if (!receipt) {
      res.json({ valid: false, receiptNumber: num });
      return;
    }

    const isOwnerOrStaff = canManageFinance(req.authUser!) || req.authUser!.memberId === receipt.memberId;
    res.json({
      valid: receipt.status === 'confirmed',
      receiptNumber: receipt.receiptNumber,
      status: receipt.status,
      paymentDate: receipt.paymentDate,
      amount: receipt.amount,
      generatedAt: receipt.generatedAt,
      ...(isOwnerOrStaff ? { memberName: receipt.memberName, method: receipt.method, receipt } : {}),
    });
  } catch (err) {
    console.error('Verify receipt failed:', err);
    res.status(500).json({ error: 'Failed to verify receipt.' });
  }
});

phase4Router.get('/receipts/:id', async (req: AuthRequest, res: Response) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid receipt ID.' });
    return;
  }
  try {
    const [receipt] = await db
      .select()
      .from(paymentReceipts)
      .where(eq(paymentReceipts.id, id))
      .limit(1);
    if (!receipt) {
      res.status(404).json({ error: 'Receipt not found.' });
      return;
    }
    if (!canManageFinance(req.authUser!) && req.authUser!.memberId !== receipt.memberId) {
      res.status(403).json({ error: 'Access denied: cannot view another member receipt.' });
      return;
    }
    res.json({ receipt });
  } catch (err) {
    console.error('Get receipt failed:', err);
    res.status(500).json({ error: 'Failed to fetch receipt.' });
  }
});

phase4Router.get('/receipts/:id/pdf', async (req: AuthRequest, res: Response) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid receipt ID.' });
    return;
  }
  try {
    const [receipt] = await db
      .select()
      .from(paymentReceipts)
      .where(eq(paymentReceipts.id, id))
      .limit(1);
    if (!receipt) {
      res.status(404).json({ error: 'Receipt not found.' });
      return;
    }
    if (!canManageFinance(req.authUser!) && req.authUser!.memberId !== receipt.memberId) {
      res.status(403).json({ error: 'Access denied: cannot download another member receipt.' });
      return;
    }
    if (receipt.status !== 'confirmed') {
      res.status(409).json({ error: 'Only confirmed payments have valid final PDF receipts.' });
      return;
    }

    const pdfBuf = generateReceiptPdfBuffer({
      receiptNumber: receipt.receiptNumber,
      messName: receipt.messName,
      messAddress: receipt.messAddress,
      messContact: receipt.messContact,
      memberName: receipt.memberName,
      memberId: receipt.memberId,
      memberEmail: receipt.memberEmail,
      paymentDate: receipt.paymentDate,
      amount: receipt.amount,
      method: receipt.method,
      transactionReference: receipt.transactionReference,
      previousBalance: receipt.previousBalance,
      newBalance: receipt.newBalance,
      previousDue: receipt.previousDue,
      remainingDue: receipt.remainingDue,
      receivedByName: receipt.receivedByName,
      status: receipt.status,
      notes: receipt.notes,
      generatedAt: receipt.generatedAt.toISOString().replace('T', ' ').slice(0, 19) + ' UTC',
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="receipt-${receipt.receiptNumber}.pdf"`,
    );
    res.send(pdfBuf);
  } catch (err) {
    console.error('Receipt PDF generation failed:', err);
    res.status(500).json({ error: 'Failed to generate receipt PDF.' });
  }
});

// Keep unused import clean
void users;
