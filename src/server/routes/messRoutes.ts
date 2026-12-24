import { Router, type Response } from 'express';
import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import { db } from '../../db/index.ts';
import {
  activityLogs,
  bazarEntries,
  complaints,
  managerAccounts,
  mealDeductionBatches,
  mealRecords,
  mealSettings,
  memberAccounts,
  members,
  messSettings,
  notices,
  riceStock,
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
import {
  MESS_TIMEZONE,
  bazarSchema,
  calculateBazarTotalPaisa,
  canAccessMemberData,
  chargeSchema,
  complaintSchema,
  computeDailyMealFinalization,
  computeNextRiceStockMilli,
  createMemberSchema,
  fromMilliUnits,
  fromPaisa,
  getDhakaDateStr,
  getDhakaTimeHHMM,
  isWithinDhakaMealWindow,
  mealFinalizeSchema,
  mealSettingsSchema,
  mealStatusSchema,
  messSettingsSchema,
  noticeSchema,
  paymentSchema,
  reverseTxSchema,
  riceTxSchema,
  toMilliUnits,
  toPaisa,
  updateComplaintSchema,
  updateMemberSchema,
} from '../domain.ts';
import { logActivity } from '../audit.ts';
import {
  createNotification,
  notifyAllActiveUsers,
  notifyRoleUsers,
  notifyUsersWithPermission,
} from '../services/notificationService.ts';
import { issueConfirmedReceiptInTx } from './phase4Routes.ts';

export const messRouter = Router();

// Every mess API route requires verified authentication
messRouter.use(requireAuth);

function parsePositiveInt(raw: string): number | null {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function dbPgCode(err: unknown): string | undefined {
  const e = err as { code?: string; cause?: { code?: string } };
  return e?.code ?? e?.cause?.code;
}

function hasPerm(user: NonNullable<AuthRequest['authUser']>, perm: string): boolean {
  if (user.role === 'Super Admin' || user.role === 'Admin') return true;
  return user.permissions.includes(perm as never);
}

function canViewGlobalMembers(user: NonNullable<AuthRequest['authUser']>): boolean {
  return (
    user.role === 'Super Admin' ||
    user.role === 'Admin' ||
    user.role === 'Manager' ||
    hasPerm(user, 'members:manage')
  );
}

function canViewGlobalMeals(user: NonNullable<AuthRequest['authUser']>): boolean {
  return (
    user.role === 'Super Admin' ||
    user.role === 'Admin' ||
    hasPerm(user, 'meals:execute_deduction') ||
    hasPerm(user, 'meals:override_lock') ||
    hasPerm(user, 'meals:configure_window')
  );
}

function canViewGlobalFinance(user: NonNullable<AuthRequest['authUser']>): boolean {
  return (
    user.role === 'Super Admin' ||
    user.role === 'Admin' ||
    hasPerm(user, 'money:manage_deposits') ||
    hasPerm(user, 'budget:manage') ||
    hasPerm(user, 'reports:export')
  );
}

function canViewAllComplaints(user: NonNullable<AuthRequest['authUser']>): boolean {
  return user.role === 'Super Admin' || user.role === 'Admin' || hasPerm(user, 'complaints:resolve');
}

// ============================================================
// 1. BOOTSTRAP SNAPSHOT (Strictly role & permission scoped)
// ============================================================
messRouter.get('/bootstrap', async (req: AuthRequest, res: Response) => {
  try {
    await ensureDatabaseSeeded();
    const user = req.authUser!;
    const viewMembers = canViewGlobalMembers(user);
    const viewMeals = canViewGlobalMeals(user);
    const viewFinance = canViewGlobalFinance(user);
    const viewBazar = user.role === 'Super Admin' || user.role === 'Admin' || hasPerm(user, 'bazar:manage');
    const viewRice = user.role === 'Super Admin' || user.role === 'Admin' || hasPerm(user, 'rice:manage');
    const viewComplaints = canViewAllComplaints(user);
    const today = getDhakaDateStr();
    const nowTime = getDhakaTimeHHMM();

    const [messRow] = await db.select().from(messSettings).where(eq(messSettings.id, 1)).limit(1);
    const [mealCfg] = await db.select().from(mealSettings).where(eq(mealSettings.id, 1)).limit(1);
    const [riceRow] = viewRice
      ? await db.select().from(riceStock).where(eq(riceStock.id, 1)).limit(1)
      : [null];

    const memberRows = viewMembers
      ? await db.select().from(members).orderBy(members.id)
      : user.memberId
        ? await db.select().from(members).where(eq(members.id, user.memberId))
        : [];

    const accountRows = viewFinance
      ? await db.select().from(memberAccounts)
      : user.memberId
        ? await db.select().from(memberAccounts).where(eq(memberAccounts.memberId, user.memberId))
        : [];

    const managerAcctRows = viewFinance ? await db.select().from(managerAccounts) : [];

    const mealRows = viewMeals
      ? await db.select().from(mealRecords).orderBy(desc(mealRecords.mealDate)).limit(500)
      : user.memberId
        ? await db
            .select()
            .from(mealRecords)
            .where(eq(mealRecords.memberId, user.memberId))
            .orderBy(desc(mealRecords.mealDate))
            .limit(120)
        : [];

    const batchRows = viewMeals
      ? await db
          .select()
          .from(mealDeductionBatches)
          .orderBy(desc(mealDeductionBatches.mealDate))
          .limit(60)
      : [];

    const txRows = viewFinance
      ? await db.select().from(transactions).orderBy(desc(transactions.id)).limit(300)
      : user.memberId
        ? await db
            .select()
            .from(transactions)
            .where(
              and(eq(transactions.accountType, 'member'), eq(transactions.memberId, user.memberId)),
            )
            .orderBy(desc(transactions.id))
            .limit(120)
        : [];

    const bazarRows = viewBazar
      ? await db.select().from(bazarEntries).orderBy(desc(bazarEntries.purchaseDate), desc(bazarEntries.id)).limit(200)
      : [];

    const riceTxRows = viewRice
      ? await db.select().from(riceTransactions).orderBy(desc(riceTransactions.txDate), desc(riceTransactions.id)).limit(200)
      : [];

    const noticeRows = await db.select().from(notices).orderBy(desc(notices.pinned), desc(notices.id)).limit(100);

    const complaintRows = viewComplaints
      ? await db.select().from(complaints).orderBy(desc(complaints.id)).limit(100)
      : user.memberId
        ? await db.select().from(complaints).where(eq(complaints.memberId, user.memberId)).orderBy(desc(complaints.id)).limit(50)
        : [];

    res.json({
      serverTime: { timezone: MESS_TIMEZONE, date: today, time: nowTime },
      windowOpen: mealCfg
        ? isWithinDhakaMealWindow(nowTime, mealCfg.openingTime, mealCfg.closingTime)
        : false,
      messSettings: messRow,
      mealSettings: mealCfg,
      riceStock: riceRow,
      members: memberRows,
      memberAccounts: accountRows,
      managerAccounts: managerAcctRows,
      meals: mealRows,
      deductionBatches: batchRows,
      transactions: txRows,
      bazarEntries: bazarRows,
      riceTransactions: riceTxRows,
      notices: noticeRows,
      complaints: complaintRows,
    });
  } catch (err) {
    console.error('Bootstrap failed:', err);
    res.status(500).json({ error: 'Failed to load mess workspace.' });
  }
});

// ============================================================
// 2. SETTINGS (Single Mess Only)
// ============================================================
messRouter.get('/settings', async (_req: AuthRequest, res: Response) => {
  try {
    await ensureDatabaseSeeded();
    const [messRow] = await db.select().from(messSettings).where(eq(messSettings.id, 1)).limit(1);
    const [mealRow] = await db.select().from(mealSettings).where(eq(mealSettings.id, 1)).limit(1);
    res.json({ messSettings: messRow, mealSettings: mealRow, timezone: MESS_TIMEZONE });
  } catch (err) {
    console.error('Get settings failed:', err);
    res.status(500).json({ error: 'Failed to fetch settings.' });
  }
});

messRouter.put(
  '/settings/mess',
  requirePermission('settings:manage'),
  async (req: AuthRequest, res: Response) => {
    const parsed = messSettingsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid mess settings.' });
      return;
    }

    try {
      const [prevMess] = await db.select().from(messSettings).where(eq(messSettings.id, 1)).limit(1);
      await db.transaction(async (tx) => {
        await tx
          .update(messSettings)
          .set({
            messName: parsed.data.messName,
            managerName: parsed.data.managerName,
            managerMemberId: parsed.data.managerMemberId ?? null,
            contactPhone: parsed.data.contactPhone ?? prevMess?.contactPhone ?? '',
            address: parsed.data.address,
            monthLabel: parsed.data.monthLabel,
            monthlyFixedCost: fromPaisa(toPaisa(parsed.data.monthlyFixedCost)),
            riceAlertThresholdKg: fromMilliUnits(toMilliUnits(parsed.data.riceAlertThresholdKg)),
            updatedBy: req.authUser!.id,
            updatedAt: new Date(),
          })
          .where(eq(messSettings.id, 1));

        if (parsed.data.managerMemberId && parsed.data.managerOpeningBalance !== undefined) {
          const openPaisa = toPaisa(parsed.data.managerOpeningBalance);
          const existingMgr = await tx
            .select()
            .from(managerAccounts)
            .where(eq(managerAccounts.memberId, parsed.data.managerMemberId))
            .limit(1);
          if (!existingMgr[0]) {
            await tx.insert(managerAccounts).values({
              memberId: parsed.data.managerMemberId,
              openingBalance: fromPaisa(openPaisa),
              balance: fromPaisa(openPaisa),
              totalMealDeducted: '0.00',
              totalBazarPaid: '0.00',
            });
          } else {
            const oldOpen = toPaisa(existingMgr[0].openingBalance);
            const delta = openPaisa - oldOpen;
            const nextBal = toPaisa(existingMgr[0].balance) + delta;
            await tx
              .update(managerAccounts)
              .set({
                openingBalance: fromPaisa(openPaisa),
                balance: fromPaisa(nextBal),
                updatedAt: new Date(),
              })
              .where(eq(managerAccounts.id, existingMgr[0].id));
          }
        }
      });

      const [updated] = await db.select().from(messSettings).where(eq(messSettings.id, 1)).limit(1);

      await logActivity({
        actor: req.authUser!,
        action: 'settings.mess_updated',
        module: 'settings',
        entityType: 'mess_settings',
        entityId: 1,
        summary: `Updated mess settings ("${parsed.data.messName}").`,
        previousValue: prevMess
          ? { messName: prevMess.messName, contactPhone: prevMess.contactPhone, monthlyFixedCost: prevMess.monthlyFixedCost }
          : null,
        newValue: updated
          ? { messName: updated.messName, contactPhone: updated.contactPhone, monthlyFixedCost: updated.monthlyFixedCost }
          : null,
        req,
      });
      res.json({ messSettings: updated });
    } catch (err) {
      console.error('Update mess settings failed:', err);
      res.status(500).json({ error: 'Failed to update mess settings.' });
    }
  },
);

messRouter.put(
  '/settings/meal',
  requirePermission('meals:configure_window'),
  async (req: AuthRequest, res: Response) => {
    const parsed = mealSettingsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid meal settings.' });
      return;
    }

    try {
      const [updated] = await db
        .update(mealSettings)
        .set({
          fixedMealRate: fromPaisa(toPaisa(parsed.data.fixedMealRate)),
          openingTime: parsed.data.openingTime,
          closingTime: parsed.data.closingTime,
          allowManagerOverride: parsed.data.allowManagerOverride,
          updatedBy: req.authUser!.id,
          updatedAt: new Date(),
        })
        .where(eq(mealSettings.id, 1))
        .returning();

      await logActivity({
        actor: req.authUser!,
        action: 'settings.meal_updated',
        entityType: 'meal_settings',
        entityId: 1,
        summary: `Meal rate set to ৳${updated.fixedMealRate}, window ${updated.openingTime}–${updated.closingTime} (Asia/Dhaka).`,
        req,
      });

      res.json({ mealSettings: updated });
    } catch (err) {
      console.error('Update meal settings failed:', err);
      res.status(500).json({ error: 'Failed to update meal settings.' });
    }
  },
);

// ============================================================
// 3. MEMBERS (with strict Member isolation)
// ============================================================
messRouter.get('/members', async (req: AuthRequest, res: Response) => {
  try {
    const user = req.authUser!;
    if (!canViewGlobalMembers(user)) {
      if (!user.memberId) {
        res.json({ members: [] });
        return;
      }
      const rows = await db.select().from(members).where(eq(members.id, user.memberId));
      res.json({ members: rows });
      return;
    }
    const rows = await db.select().from(members).orderBy(members.id);
    res.json({ members: rows });
  } catch (err) {
    console.error('List members failed:', err);
    res.status(500).json({ error: 'Failed to fetch members.' });
  }
});

messRouter.get('/members/:id', async (req: AuthRequest, res: Response) => {
  const memberId = parsePositiveInt(req.params.id);
  if (!memberId) {
    res.status(400).json({ error: 'Invalid member ID.' });
    return;
  }
  if (!canViewGlobalMembers(req.authUser!) && req.authUser!.memberId !== memberId) {
    res.status(403).json({ error: 'Access denied: cannot view another member account.' });
    return;
  }

  try {
    const [memberRow] = await db.select().from(members).where(eq(members.id, memberId)).limit(1);
    if (!memberRow) {
      res.status(404).json({ error: 'Member not found.' });
      return;
    }
    const [acct] = await db
      .select()
      .from(memberAccounts)
      .where(eq(memberAccounts.memberId, memberId))
      .limit(1);
    res.json({ member: memberRow, account: acct ?? null });
  } catch (err) {
    console.error('Get member failed:', err);
    res.status(500).json({ error: 'Failed to fetch member.' });
  }
});

messRouter.post(
  '/members',
  requirePermission('members:manage'),
  async (req: AuthRequest, res: Response) => {
    const parsed = createMemberSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid member data.' });
      return;
    }

    try {
      const created = await db.transaction(async (tx) => {
        const [memberRow] = await tx
          .insert(members)
          .values({
            name: parsed.data.name,
            phone: parsed.data.phone,
            email: parsed.data.email || null,
            roleName: parsed.data.roleName,
            joinDate: parsed.data.joinDate || getDhakaDateStr(),
            approvalStatus: parsed.data.approvalStatus ?? 'approved',
            status: (parsed.data.approvalStatus ?? 'approved') === 'approved' ? 'active' : 'inactive',
            createdBy: req.authUser!.id,
            updatedBy: req.authUser!.id,
          })
          .returning();

        const [acctRow] = await tx
          .insert(memberAccounts)
          .values({
            memberId: memberRow.id,
            balance: '0.00',
            totalDeposited: '0.00',
            totalMealDeducted: '0.00',
            totalOtherCharges: '0.00',
          })
          .returning();

        if (parsed.data.roleName === 'Manager') {
          await tx
            .insert(managerAccounts)
            .values({
              memberId: memberRow.id,
              openingBalance: '0.00',
              balance: '0.00',
              totalMealDeducted: '0.00',
              totalBazarPaid: '0.00',
            })
            .onConflictDoNothing({ target: managerAccounts.memberId });
        }

        return { member: memberRow, account: acctRow };
      });

      await logActivity({
        actor: req.authUser!,
        action: 'member.created',
        entityType: 'member',
        entityId: created.member.id,
        summary: `Added member "${created.member.name}" (${created.member.roleName}).`,
        req,
      });

      res.status(201).json(created);
    } catch (err) {
      console.error('Create member failed:', err);
      res.status(500).json({ error: 'Failed to create member.' });
    }
  },
);

messRouter.put(
  '/members/:id',
  requirePermission('members:manage'),
  async (req: AuthRequest, res: Response) => {
    const memberId = parsePositiveInt(req.params.id);
    const parsed = updateMemberSchema.safeParse(req.body);
    if (!memberId || !parsed.success) {
      res.status(400).json({ error: 'Invalid member ID or update fields.' });
      return;
    }

    try {
      const [updated] = await db
        .update(members)
        .set({
          ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
          ...(parsed.data.phone !== undefined ? { phone: parsed.data.phone } : {}),
          ...(parsed.data.email !== undefined ? { email: parsed.data.email || null } : {}),
          ...(parsed.data.roleName !== undefined ? { roleName: parsed.data.roleName } : {}),
          ...(parsed.data.joinDate !== undefined ? { joinDate: parsed.data.joinDate } : {}),
          ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
          updatedBy: req.authUser!.id,
          updatedAt: new Date(),
        })
        .where(eq(members.id, memberId))
        .returning();

      if (!updated) {
        res.status(404).json({ error: 'Member not found.' });
        return;
      }

      await logActivity({
        actor: req.authUser!,
        action: 'member.updated',
        entityType: 'member',
        entityId: memberId,
        summary: `Updated member "${updated.name}".`,
        req,
      });

      res.json({ member: updated });
    } catch (err) {
      console.error('Update member failed:', err);
      res.status(500).json({ error: 'Failed to update member.' });
    }
  },
);

messRouter.post(
  '/members/:id/approve',
  requirePermission('members:manage'),
  async (req: AuthRequest, res: Response) => {
    const memberId = parsePositiveInt(req.params.id);
    if (!memberId) {
      res.status(400).json({ error: 'Invalid member ID.' });
      return;
    }

    try {
      const updated = await db.transaction(async (tx) => {
        const [memberRow] = await tx
          .update(members)
          .set({
            approvalStatus: 'approved',
            status: 'active',
            updatedBy: req.authUser!.id,
            updatedAt: new Date(),
          })
          .where(eq(members.id, memberId))
          .returning();
        if (!memberRow) return null;
        if (memberRow.userId) {
          await tx
            .update(users)
            .set({ isActive: true, updatedAt: new Date() })
            .where(eq(users.id, memberRow.userId));
        }
        return memberRow;
      });

      if (!updated) {
        res.status(404).json({ error: 'Member not found.' });
        return;
      }

      await logActivity({
        actor: req.authUser!,
        action: 'member.approved',
        entityType: 'member',
        entityId: memberId,
        summary: `Approved registration for "${updated.name}".`,
        req,
      });

      res.json({ member: updated });
    } catch (err) {
      console.error('Approve member failed:', err);
      res.status(500).json({ error: 'Failed to approve member.' });
    }
  },
);

messRouter.post(
  '/members/:id/leave-request',
  async (req: AuthRequest, res: Response) => {
    const memberId = parsePositiveInt(req.params.id);
    if (!memberId) {
      res.status(400).json({ error: 'Invalid member ID.' });
      return;
    }
    if (
      !canAccessMemberData({
        role: req.authUser!.role,
        callerMemberId: req.authUser!.memberId,
        targetMemberId: memberId,
      })
    ) {
      res.status(403).json({ error: 'Cannot submit leave request for another member.' });
      return;
    }
    try {
      const [updated] = await db
        .update(members)
        .set({ leaveRequestedAt: new Date(), updatedAt: new Date() })
        .where(eq(members.id, memberId))
        .returning();
      if (!updated) {
        res.status(404).json({ error: 'Member not found.' });
        return;
      }
      await logActivity({
        actor: req.authUser!,
        action: 'member.leave_requested',
        entityType: 'member',
        entityId: memberId,
        summary: `Leave request submitted for "${updated.name}".`,
        req,
      });
      res.json({ member: updated });
    } catch (err) {
      console.error('Leave request failed:', err);
      res.status(500).json({ error: 'Failed to submit leave request.' });
    }
  },
);

// ============================================================
// 4. SINGLE DAILY MEAL SYSTEM (Authoritative Asia/Dhaka Clock)
// ============================================================
messRouter.get('/meals/today', async (req: AuthRequest, res: Response) => {
  try {
    await ensureDatabaseSeeded();
    const today = getDhakaDateStr();
    const nowTime = getDhakaTimeHHMM();
    const [cfg] = await db.select().from(mealSettings).where(eq(mealSettings.id, 1)).limit(1);
    const windowOpen = cfg
      ? isWithinDhakaMealWindow(nowTime, cfg.openingTime, cfg.closingTime)
      : false;
    const [batch] = await db
      .select()
      .from(mealDeductionBatches)
      .where(eq(mealDeductionBatches.mealDate, today))
      .limit(1);

    const user = req.authUser!;
    const rows = !canViewGlobalMeals(user)
      ? user.memberId
        ? await db
            .select()
            .from(mealRecords)
            .where(and(eq(mealRecords.mealDate, today), eq(mealRecords.memberId, user.memberId)))
        : []
      : await db.select().from(mealRecords).where(eq(mealRecords.mealDate, today));

    res.json({
      date: today,
      time: nowTime,
      timezone: MESS_TIMEZONE,
      windowOpen,
      finalized: Boolean(batch),
      batch: batch ?? null,
      mealSettings: cfg,
      meals: rows,
    });
  } catch (err) {
    console.error('Get today meals failed:', err);
    res.status(500).json({ error: 'Failed to fetch today meal list.' });
  }
});

messRouter.post('/meals/status', async (req: AuthRequest, res: Response) => {
  const parsed = mealStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid meal status payload.' });
    return;
  }

  try {
    await ensureDatabaseSeeded();
    const user = req.authUser!;
    const mealDate = parsed.data.date || getDhakaDateStr();
    const serverToday = getDhakaDateStr();
    const nowTime = getDhakaTimeHHMM();

    const targetMemberId = parsed.data.memberId ?? user.memberId;
    if (!targetMemberId) {
      res.status(400).json({ error: 'No member profile linked to this account.' });
      return;
    }

    const canOverride = hasPerm(user, 'meals:override_lock');

    if (!canOverride && user.memberId !== targetMemberId) {
      res.status(403).json({ error: 'You can only change your own daily meal status.' });
      return;
    }

    const [cfg] = await db.select().from(mealSettings).where(eq(mealSettings.id, 1)).limit(1);
    const windowOpen =
      cfg && mealDate === serverToday
        ? isWithinDhakaMealWindow(nowTime, cfg.openingTime, cfg.closingTime)
        : false;

    if (!windowOpen) {
      if (!canOverride || !cfg?.allowManagerOverride) {
        res.status(423).json({
          error: `Meal window is locked (${cfg?.openingTime ?? '06:00'}–${cfg?.closingTime ?? '21:00'} Asia/Dhaka). Only authorized managers can override.`,
        });
        return;
      }
    }

    // Check if the day is already finalized/deducted (terminal immutable lock)
    const [existingBatch] = await db
      .select()
      .from(mealDeductionBatches)
      .where(eq(mealDeductionBatches.mealDate, mealDate))
      .limit(1);
    if (existingBatch) {
      res.status(409).json({
        error: `Daily meal list for ${mealDate} is already finalized and deducted (${existingBatch.deductionRef}).`,
      });
      return;
    }

    const [targetMember] = await db
      .select()
      .from(members)
      .where(eq(members.id, targetMemberId))
      .limit(1);
    if (!targetMember || targetMember.status !== 'active') {
      res.status(400).json({ error: 'Member not found or inactive.' });
      return;
    }

    const isOverride = !windowOpen && canOverride;
    const [saved] = await db
      .insert(mealRecords)
      .values({
        mealDate,
        memberId: targetMemberId,
        status: parsed.data.status,
        finalized: false,
        note: parsed.data.note ?? '',
        overrideBy: isOverride ? user.id : null,
        overrideReason: isOverride ? parsed.data.overrideReason || 'Manager override' : null,
      })
      .onConflictDoUpdate({
        target: [mealRecords.mealDate, mealRecords.memberId],
        set: {
          status: parsed.data.status,
          note: parsed.data.note ?? '',
          overrideBy: isOverride ? user.id : null,
          overrideReason: isOverride ? parsed.data.overrideReason || 'Manager override' : null,
          updatedAt: new Date(),
        },
        where: eq(mealRecords.finalized, false),
      })
      .returning();

    if (!saved) {
      res.status(409).json({ error: 'Meal record is already finalized and locked.' });
      return;
    }

    await logActivity({
      actor: user,
      action: isOverride ? 'meal.override' : 'meal.status_updated',
      module: 'meals',
      entityType: 'meal_record',
      entityId: saved.id,
      summary: `${targetMember.name} set to Meal ${saved.status} for ${mealDate}${isOverride ? ' (override)' : ''}.`,
      newValue: { mealDate, memberId: targetMemberId, status: saved.status, isOverride },
      req,
    });

    if (targetMember.userId) {
      const statusBn = saved.status === 'ON' ? 'চালু (ON)' : 'বন্ধ (OFF)';
      await createNotification({
        userId: targetMember.userId,
        category: 'meal',
        type: isOverride ? 'meal_override' : saved.status === 'ON' ? 'meal_on' : 'meal_off',
        title: isOverride
          ? `Meal overridden to ${saved.status}`
          : `Meal ${saved.status} confirmed`,
        description: `Your daily meal for ${mealDate} is set to ${saved.status}${isOverride ? ` by ${user.displayName}` : ''}.`,
        titleBn: isOverride
          ? `মিল ওভাররাইড: ${statusBn}`
          : `মিল ${statusBn} নিশ্চিত হয়েছে`,
        descriptionBn: `${mealDate} তারিখের জন্য আপনার দৈনিক মিল ${statusBn} করা হয়েছে${isOverride ? ` (${user.displayName} কর্তৃক)` : ''}।`,
        relatedEntityType: 'meal_record',
        relatedEntityId: saved.id,
        actionUrl: '/member/meal',
      });
    }

    res.json({ meal: saved, serverTime: { date: serverToday, time: nowTime, windowOpen } });
  } catch (err) {
    console.error('Update meal status failed:', err);
    res.status(500).json({ error: 'Failed to update daily meal status.' });
  }
});

messRouter.get('/meals/history', async (req: AuthRequest, res: Response) => {
  try {
    const user = req.authUser!;
    const qMemberId = req.query.memberId ? parsePositiveInt(String(req.query.memberId)) : null;
    const viewGlobalMeals = canViewGlobalMeals(user);
    if (qMemberId && !viewGlobalMeals && user.memberId !== qMemberId) {
      res.status(403).json({ error: 'Cannot view another member meal history.' });
      return;
    }

    const effectiveMemberId = !viewGlobalMeals ? user.memberId : qMemberId;
    if (!viewGlobalMeals && !effectiveMemberId) {
      res.json({ meals: [] });
      return;
    }
    const rows = effectiveMemberId
      ? await db
          .select()
          .from(mealRecords)
          .where(eq(mealRecords.memberId, effectiveMemberId))
          .orderBy(desc(mealRecords.mealDate))
          .limit(365)
      : await db.select().from(mealRecords).orderBy(desc(mealRecords.mealDate)).limit(500);

    res.json({ meals: rows });
  } catch (err) {
    console.error('Get meal history failed:', err);
    res.status(500).json({ error: 'Failed to fetch meal history.' });
  }
});

messRouter.get('/meals/batches', requirePermission('meals:execute_deduction'), async (_req, res) => {
  try {
    const rows = await db
      .select()
      .from(mealDeductionBatches)
      .orderBy(desc(mealDeductionBatches.mealDate))
      .limit(100);
    res.json({ batches: rows });
  } catch (err) {
    console.error('Get batches failed:', err);
    res.status(500).json({ error: 'Failed to load deduction batches.' });
  }
});

/**
 * CRITICAL ATOMIC DAILY MEAL FINALIZATION & DOUBLE-ENTRY LEDGER DEDUCTION
 *
 * Example: Rate ৳40, 4 Meal ON members:
 * - Member A..D each debited ৳40.00 (separate ledger rows)
 * - Manager account debited ৳160.00 ONCE (separate ledger row — mess daily meal expense)
 * - Meal OFF members charged ৳0.00
 * - Protected by PostgreSQL transaction + row locks + UNIQUE(meal_date) + UNIQUE(reference)
 */
messRouter.post(
  '/meals/finalize',
  requirePermission('meals:execute_deduction'),
  async (req: AuthRequest, res: Response) => {
    const parsed = mealFinalizeSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid finalize payload.' });
      return;
    }

    const mealDate = parsed.data.date || getDhakaDateStr();

    try {
      await ensureDatabaseSeeded();
      const result = await db.transaction(async (tx) => {
        // 1. Lock singleton meal_settings to serialize concurrent finalizations
        const [cfg] = await tx.select().from(mealSettings).where(eq(mealSettings.id, 1)).limit(1);
        await tx.execute(sql`SELECT id FROM meal_settings WHERE id = 1 FOR UPDATE`);

        const [existingBatch] = await tx
          .select()
          .from(mealDeductionBatches)
          .where(eq(mealDeductionBatches.mealDate, mealDate))
          .limit(1);
        if (existingBatch) {
          throw Object.assign(
            new Error(`Daily deduction already executed for ${mealDate} (${existingBatch.deductionRef}).`),
            { httpStatus: 409 },
          );
        }

        // Resolve manager account member
        const [messCfg] = await tx.select().from(messSettings).where(eq(messSettings.id, 1)).limit(1);
        let managerMemberId = parsed.data.managerMemberId ?? messCfg?.managerMemberId ?? null;
        if (!managerMemberId) {
          const [mgrMember] = await tx
            .select()
            .from(members)
            .where(and(eq(members.roleName, 'Manager'), eq(members.status, 'active')))
            .limit(1);
          managerMemberId = mgrMember?.id ?? null;
        }
        if (!managerMemberId) {
          throw Object.assign(new Error('No active Manager account configured.'), { httpStatus: 400 });
        }

        // 2. Lock all meal records for the date
        await tx.execute(
          sql`SELECT id FROM meal_records WHERE meal_date = ${mealDate} FOR UPDATE`,
        );

        const activeMembers = await tx
          .select()
          .from(members)
          .where(eq(members.status, 'active'));

        const dayMeals = await tx
          .select()
          .from(mealRecords)
          .where(eq(mealRecords.mealDate, mealDate));

        const mealByMember = new Map(dayMeals.map((m) => [m.memberId, m]));
        const onMembers = activeMembers.filter((m) => mealByMember.get(m.id)?.status === 'ON');

        const plan = computeDailyMealFinalization({
          mealDate,
          mealRate: cfg.fixedMealRate,
          onMemberIds: onMembers.map((m) => m.id),
          existingBatchDates: [],
        });

        // 3. Create immutable daily deduction batch lock row (UNIQUE meal_date + deduction_ref)
        const [batch] = await tx
          .insert(mealDeductionBatches)
          .values({
            deductionRef: plan.deductionRef,
            mealDate,
            mealRate: fromPaisa(plan.mealRatePaisa),
            onCount: plan.onCount,
            totalAmount: fromPaisa(plan.totalAmountPaisa),
            managerMemberId,
            onMemberIds: onMembers.map((m) => m.id),
            executedBy: req.authUser!.id,
            executedByName: req.authUser!.displayName,
          })
          .returning();

        // 4. Lock & finalize every active member's daily meal status (insert OFF if absent)
        for (const m of activeMembers) {
          const existingMeal = mealByMember.get(m.id);
          if (existingMeal) {
            await tx
              .update(mealRecords)
              .set({ finalized: true, updatedAt: new Date() })
              .where(eq(mealRecords.id, existingMeal.id));
          } else {
            await tx.insert(mealRecords).values({
              mealDate,
              memberId: m.id,
              status: 'OFF',
              finalized: true,
              note: '',
            });
          }
        }

        // 5. Debit each Meal ON member exactly once inside this transaction
        const createdTxRows = [];
        for (const item of plan.memberReferences) {
          const mem = activeMembers.find((m) => m.id === item.memberId)!;
          await tx
            .insert(memberAccounts)
            .values({
              memberId: item.memberId,
              balance: '0.00',
              totalDeposited: '0.00',
              totalMealDeducted: '0.00',
              totalOtherCharges: '0.00',
            })
            .onConflictDoNothing({ target: memberAccounts.memberId });

          await tx.execute(
            sql`SELECT id FROM member_accounts WHERE member_id = ${item.memberId} FOR UPDATE`,
          );
          const [acct] = await tx
            .select()
            .from(memberAccounts)
            .where(eq(memberAccounts.memberId, item.memberId))
            .limit(1);

          const nextBalPaisa = toPaisa(acct.balance) - item.amountPaisa;
          const nextMealDeductedPaisa = toPaisa(acct.totalMealDeducted) + item.amountPaisa;

          await tx
            .update(memberAccounts)
            .set({
              balance: fromPaisa(nextBalPaisa),
              totalMealDeducted: fromPaisa(nextMealDeductedPaisa),
              updatedAt: new Date(),
            })
            .where(eq(memberAccounts.id, acct.id));

          const [txRow] = await tx
            .insert(transactions)
            .values({
              reference: item.reference,
              txDate: mealDate,
              accountType: 'member',
              memberId: item.memberId,
              kind: 'member_meal_deduction',
              direction: 'debit',
              amount: fromPaisa(item.amountPaisa),
              balanceAfter: fromPaisa(nextBalPaisa),
              method: 'Daily Meal Ledger',
              description: `Daily meal charge (${mem.name}) · ${mealDate}`,
              relatedBatchId: batch.id,
              createdBy: req.authUser!.id,
            })
            .returning();
          createdTxRows.push(txRow);
        }

        // 6. Debit Manager account the aggregate total ONCE (separate ledger entry)
        await tx
          .insert(managerAccounts)
          .values({
            memberId: managerMemberId,
            openingBalance: '0.00',
            balance: '0.00',
            totalMealDeducted: '0.00',
            totalBazarPaid: '0.00',
          })
          .onConflictDoNothing({ target: managerAccounts.memberId });

        await tx.execute(
          sql`SELECT id FROM manager_accounts WHERE member_id = ${managerMemberId} FOR UPDATE`,
        );
        const [mgrAcct] = await tx
          .select()
          .from(managerAccounts)
          .where(eq(managerAccounts.memberId, managerMemberId))
          .limit(1);

        const nextMgrBalPaisa = toPaisa(mgrAcct.balance) - plan.totalAmountPaisa;
        const nextMgrDeductedPaisa = toPaisa(mgrAcct.totalMealDeducted) + plan.totalAmountPaisa;

        await tx
          .update(managerAccounts)
          .set({
            balance: fromPaisa(nextMgrBalPaisa),
            totalMealDeducted: fromPaisa(nextMgrDeductedPaisa),
            updatedAt: new Date(),
          })
          .where(eq(managerAccounts.id, mgrAcct.id));

        const [mgrTx] = await tx
          .insert(transactions)
          .values({
            reference: plan.managerReference,
            txDate: mealDate,
            accountType: 'manager',
            memberId: managerMemberId,
            kind: 'manager_meal_deduction',
            direction: 'debit',
            amount: fromPaisa(plan.totalAmountPaisa),
            balanceAfter: fromPaisa(nextMgrBalPaisa),
            method: 'Daily Meal Ledger',
            description: `Total daily meal expense (${plan.onCount} × ৳${fromPaisa(plan.mealRatePaisa)}) · ${mealDate}`,
            relatedBatchId: batch.id,
            createdBy: req.authUser!.id,
          })
          .returning();
        createdTxRows.push(mgrTx);

        return { batch, transactions: createdTxRows };
      });

      await logActivity({
        actor: req.authUser!,
        action: 'meal.finalized_and_deducted',
        module: 'meals',
        entityType: 'meal_deduction_batch',
        entityId: result.batch.id,
        summary: `Finalized ${mealDate}: ${result.batch.onCount} ON × ৳${result.batch.mealRate} = ৳${result.batch.totalAmount}.`,
        newValue: {
          mealDate,
          deductionRef: result.batch.deductionRef,
          onCount: result.batch.onCount,
          mealRate: result.batch.mealRate,
          totalAmount: result.batch.totalAmount,
        },
        req,
      });

      // Notify all Meal ON members that daily meal list is locked & deducted
      const onMemberIds = Array.isArray(result.batch.onMemberIds) ? result.batch.onMemberIds : [];
      if (onMemberIds.length > 0) {
        const onUsers = await db
          .select({ userId: members.userId })
          .from(members)
          .where(inArray(members.id, onMemberIds));
        await Promise.all(
          onUsers
            .filter((m) => m.userId !== null)
            .map((m) =>
              createNotification({
                userId: m.userId!,
                category: 'meal',
                type: 'meal_locked',
                title: `Daily meal finalized (${mealDate})`,
                description: `Meal list is locked and ৳${result.batch.mealRate} has been deducted from your account.`,
                titleBn: `দৈনিক মিল চূড়ান্ত ও লক (${mealDate})`,
                descriptionBn: `মিল তালিকা লক হয়েছে এবং আপনার অ্যাকাউন্ট থেকে ৳${result.batch.mealRate} কাটা হয়েছে।`,
                relatedEntityType: 'meal_deduction_batch',
                relatedEntityId: result.batch.id,
                actionUrl: '/member/history',
              }),
            ),
        );
      }

      res.status(201).json(result);
    } catch (err: unknown) {
      const e = err as { httpStatus?: number; message?: string };
      if (e?.httpStatus) {
        res.status(e.httpStatus).json({ error: e.message });
        return;
      }
      if (dbPgCode(err) === '23505') {
        res.status(409).json({
          error: `Daily deduction already executed for ${mealDate}. Duplicate prevented.`,
        });
        return;
      }
      console.error('Atomic meal finalization failed:', err);
      res.status(500).json({ error: 'Daily meal finalization failed and was rolled back.' });
    }
  },
);

// ============================================================
// 5. ACCOUNTS, LEDGER TRANSACTIONS, PAYMENTS, CHARGES & REVERSALS
// ============================================================
messRouter.get('/accounts', async (req: AuthRequest, res: Response) => {
  try {
    const user = req.authUser!;
    if (!canViewGlobalFinance(user)) {
      const accts = user.memberId
        ? await db.select().from(memberAccounts).where(eq(memberAccounts.memberId, user.memberId))
        : [];
      res.json({ memberAccounts: accts, managerAccounts: [] });
      return;
    }
    const [mAccts, mgrAccts] = await Promise.all([
      db.select().from(memberAccounts),
      db.select().from(managerAccounts),
    ]);
    res.json({ memberAccounts: mAccts, managerAccounts: mgrAccts });
  } catch (err) {
    console.error('Get accounts failed:', err);
    res.status(500).json({ error: 'Failed to load accounts.' });
  }
});

messRouter.get('/accounts/:memberId', async (req: AuthRequest, res: Response) => {
  const memberId = parsePositiveInt(req.params.memberId);
  if (!memberId) {
    res.status(400).json({ error: 'Invalid member ID.' });
    return;
  }
  if (!canViewGlobalFinance(req.authUser!) && req.authUser!.memberId !== memberId) {
    res.status(403).json({ error: 'Access denied: cannot view another member balance.' });
    return;
  }
  try {
    const [acct] = await db
      .select()
      .from(memberAccounts)
      .where(eq(memberAccounts.memberId, memberId))
      .limit(1);
    if (!acct) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    res.json({ account: acct });
  } catch (err) {
    console.error('Get member account failed:', err);
    res.status(500).json({ error: 'Failed to fetch account.' });
  }
});

messRouter.get('/transactions', async (req: AuthRequest, res: Response) => {
  try {
    const user = req.authUser!;
    const qMemberId = req.query.memberId ? parsePositiveInt(String(req.query.memberId)) : null;
    const viewGlobalFinance = canViewGlobalFinance(user);
    if (qMemberId && !viewGlobalFinance && user.memberId !== qMemberId) {
      res.status(403).json({ error: 'Access denied: cannot view another member transactions.' });
      return;
    }

    if (!viewGlobalFinance) {
      if (!user.memberId) {
        res.json({ transactions: [] });
        return;
      }
      const rows = await db
        .select()
        .from(transactions)
        .where(and(eq(transactions.accountType, 'member'), eq(transactions.memberId, user.memberId)))
        .orderBy(desc(transactions.id))
        .limit(200);
      res.json({ transactions: rows });
      return;
    }

    const rows = qMemberId
      ? await db
          .select()
          .from(transactions)
          .where(eq(transactions.memberId, qMemberId))
          .orderBy(desc(transactions.id))
          .limit(300)
      : await db.select().from(transactions).orderBy(desc(transactions.id)).limit(400);

    res.json({ transactions: rows });
  } catch (err) {
    console.error('List transactions failed:', err);
    res.status(500).json({ error: 'Failed to load transactions.' });
  }
});

messRouter.post(
  '/payments',
  requirePermission('money:manage_deposits'),
  async (req: AuthRequest, res: Response) => {
    const parsed = paymentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid payment payload.' });
      return;
    }

    try {
      const txDate = parsed.data.date || getDhakaDateStr();
      const amountPaisa = toPaisa(parsed.data.amount);
      const idempKey =
        (req.headers['idempotency-key'] as string | undefined)?.trim() ||
        parsed.data.idempotencyKey ||
        `pay_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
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

        const nextBal = toPaisa(acct.balance) + amountPaisa;
        const nextDep = toPaisa(acct.totalDeposited) + amountPaisa;

        const [txRow] = await tx
          .insert(transactions)
          .values({
            reference,
            txDate,
            accountType: 'member',
            memberId: member.id,
            kind: 'deposit',
            direction: 'credit',
            amount: fromPaisa(amountPaisa),
            balanceAfter: fromPaisa(nextBal),
            method: parsed.data.method,
            description: parsed.data.note || `Member deposit (${parsed.data.method})`,
            createdBy: req.authUser!.id,
          })
          .returning();

        const [updatedAcct] = await tx
          .update(memberAccounts)
          .set({
            balance: fromPaisa(nextBal),
            totalDeposited: fromPaisa(nextDep),
            updatedAt: new Date(),
          })
          .where(eq(memberAccounts.id, acct.id))
          .returning();

        const receipt = await issueConfirmedReceiptInTx(tx, {
          transactionId: txRow.id,
          memberId: member.id,
          memberName: member.name,
          memberEmail: member.email ?? '',
          paymentDate: txDate,
          amountPaisa,
          method: parsed.data.method,
          transactionReference: txRow.reference,
          previousBalancePaisa: toPaisa(acct.balance),
          newBalancePaisa: nextBal,
          receivedByUserId: req.authUser!.id,
          receivedByName: req.authUser!.displayName,
          notes: parsed.data.note || '',
        });

        return {
          transaction: txRow,
          account: updatedAcct,
          receipt,
          memberName: member.name,
          memberUserId: member.userId,
          previousBalance: acct.balance,
        };
      });

      await logActivity({
        actor: req.authUser!,
        action: 'ledger.deposit',
        module: 'finance',
        entityType: 'transaction',
        entityId: result.transaction.id,
        summary: `Recorded deposit of ৳${result.transaction.amount} for ${result.memberName} (${parsed.data.method}), receipt ${result.receipt.receiptNumber}.`,
        previousValue: { balance: result.previousBalance },
        newValue: {
          balance: result.account.balance,
          amount: result.transaction.amount,
          receiptNumber: result.receipt.receiptNumber,
        },
        req,
      });

      if (result.memberUserId) {
        await createNotification({
          userId: result.memberUserId,
          category: 'financial',
          type: 'payment_received',
          title: `Payment received: ৳${result.transaction.amount}`,
          description: `Deposit confirmed via ${parsed.data.method}. Receipt ${result.receipt.receiptNumber} is ready.`,
          titleBn: `পেমেন্ট গৃহীত: ৳${result.transaction.amount}`,
          descriptionBn: `${parsed.data.method} মাধ্যমে আপনার জমা নিশ্চিত হয়েছে। রসিদ ${result.receipt.receiptNumber} তৈরি হয়েছে।`,
          relatedEntityType: 'payment_receipt',
          relatedEntityId: result.receipt.id,
          actionUrl: '/member/payments',
        });
      }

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
      console.error('Record payment failed:', err);
      res.status(500).json({ error: 'Failed to record deposit transaction.' });
    }
  },
);

messRouter.post(
  '/charges',
  requirePermission('money:manage_deposits'),
  async (req: AuthRequest, res: Response) => {
    const parsed = chargeSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid charge payload.' });
      return;
    }

    try {
      const txDate = parsed.data.date || getDhakaDateStr();
      const amountPaisa = toPaisa(parsed.data.amount);
      const reference =
        parsed.data.idempotencyKey || `chg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

      const result = await db.transaction(async (tx) => {
        await tx.execute(
          sql`SELECT id FROM member_accounts WHERE member_id = ${parsed.data.memberId} FOR UPDATE`,
        );
        const [acct] = await tx
          .select()
          .from(memberAccounts)
          .where(eq(memberAccounts.memberId, parsed.data.memberId))
          .limit(1);
        if (!acct) throw Object.assign(new Error('Member account not found.'), { httpStatus: 404 });

        const nextBal = toPaisa(acct.balance) - amountPaisa;
        const nextOther = toPaisa(acct.totalOtherCharges) + amountPaisa;

        const [txRow] = await tx
          .insert(transactions)
          .values({
            reference,
            txDate,
            accountType: 'member',
            memberId: parsed.data.memberId,
            kind: 'other_charge',
            direction: 'debit',
            amount: fromPaisa(amountPaisa),
            balanceAfter: fromPaisa(nextBal),
            method: 'Charge',
            description: parsed.data.description,
            createdBy: req.authUser!.id,
          })
          .returning();

        const [updatedAcct] = await tx
          .update(memberAccounts)
          .set({
            balance: fromPaisa(nextBal),
            totalOtherCharges: fromPaisa(nextOther),
            updatedAt: new Date(),
          })
          .where(eq(memberAccounts.id, acct.id))
          .returning();

        return { transaction: txRow, account: updatedAcct };
      });

      res.status(201).json(result);
    } catch (err: unknown) {
      const e = err as { httpStatus?: number; message?: string };
      if (e?.httpStatus) {
        res.status(e.httpStatus).json({ error: e.message });
        return;
      }
      if (dbPgCode(err) === '23505') {
        res.status(409).json({ error: 'Duplicate charge reference prevented.' });
        return;
      }
      console.error('Record charge failed:', err);
      res.status(500).json({ error: 'Failed to record charge.' });
    }
  },
);

/** Append-only financial correction: creates a reversal ledger entry, never deletes original rows. */
messRouter.post(
  '/transactions/:id/reverse',
  requirePermission('money:manage_deposits'),
  async (req: AuthRequest, res: Response) => {
    const txId = parsePositiveInt(req.params.id);
    const parsed = reverseTxSchema.safeParse(req.body);
    if (!txId || !parsed.success) {
      res.status(400).json({ error: 'Invalid transaction ID or reversal reason.' });
      return;
    }

    try {
      const reversal = await db.transaction(async (tx) => {
        const [orig] = await tx
          .select()
          .from(transactions)
          .where(eq(transactions.id, txId))
          .limit(1);
        if (!orig) throw Object.assign(new Error('Transaction not found.'), { httpStatus: 404 });
        if (orig.kind === 'reversal') {
          throw Object.assign(new Error('Cannot reverse a reversal transaction.'), { httpStatus: 400 });
        }

        const revRef = `rev_${orig.reference}`;
        const amountPaisa = toPaisa(orig.amount);
        const reverseDirection = orig.direction === 'debit' ? 'credit' : 'debit';
        const deltaPaisa = reverseDirection === 'credit' ? amountPaisa : -amountPaisa;

        let nextBalStr = '0.00';
        if (orig.accountType === 'member') {
          await tx.execute(
            sql`SELECT id FROM member_accounts WHERE member_id = ${orig.memberId} FOR UPDATE`,
          );
          const [acct] = await tx
            .select()
            .from(memberAccounts)
            .where(eq(memberAccounts.memberId, orig.memberId))
            .limit(1);
          const nextBal = toPaisa(acct.balance) + deltaPaisa;
          nextBalStr = fromPaisa(nextBal);
          await tx
            .update(memberAccounts)
            .set({ balance: nextBalStr, updatedAt: new Date() })
            .where(eq(memberAccounts.id, acct.id));
        } else {
          await tx.execute(
            sql`SELECT id FROM manager_accounts WHERE member_id = ${orig.memberId} FOR UPDATE`,
          );
          const [acct] = await tx
            .select()
            .from(managerAccounts)
            .where(eq(managerAccounts.memberId, orig.memberId))
            .limit(1);
          const nextBal = toPaisa(acct.balance) + deltaPaisa;
          nextBalStr = fromPaisa(nextBal);
          await tx
            .update(managerAccounts)
            .set({ balance: nextBalStr, updatedAt: new Date() })
            .where(eq(managerAccounts.id, acct.id));
        }

        const [revRow] = await tx
          .insert(transactions)
          .values({
            reference: revRef,
            txDate: getDhakaDateStr(),
            accountType: orig.accountType,
            memberId: orig.memberId,
            kind: 'reversal',
            direction: reverseDirection,
            amount: orig.amount,
            balanceAfter: nextBalStr,
            method: 'Reversal',
            description: `Reversal of ${orig.reference}: ${parsed.data.reason}`,
            reversalOfId: orig.id,
            createdBy: req.authUser!.id,
          })
          .returning();

        return revRow;
      });

      await logActivity({
        actor: req.authUser!,
        action: 'ledger.reversal',
        entityType: 'transaction',
        entityId: reversal.id,
        summary: `Created reversal entry ${reversal.reference}.`,
        req,
      });

      res.status(201).json({ transaction: reversal });
    } catch (err: unknown) {
      const e = err as { httpStatus?: number; message?: string };
      if (e?.httpStatus) {
        res.status(e.httpStatus).json({ error: e.message });
        return;
      }
      if (dbPgCode(err) === '23505') {
        res.status(409).json({ error: 'This transaction has already been reversed.' });
        return;
      }
      console.error('Reverse transaction failed:', err);
      res.status(500).json({ error: 'Failed to create reversal transaction.' });
    }
  },
);

// ============================================================
// 6. BAZAR MANAGEMENT (Backend-calculated totals)
// ============================================================
messRouter.get('/bazar', requirePermission('bazar:manage'), async (_req: AuthRequest, res: Response) => {
  try {
    const rows = await db
      .select()
      .from(bazarEntries)
      .orderBy(desc(bazarEntries.purchaseDate), desc(bazarEntries.id))
      .limit(250);
    res.json({ bazarEntries: rows });
  } catch (err) {
    console.error('List bazar failed:', err);
    res.status(500).json({ error: 'Failed to fetch bazar entries.' });
  }
});

messRouter.post(
  '/bazar',
  requirePermission('bazar:manage'),
  async (req: AuthRequest, res: Response) => {
    const parsed = bazarSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid bazar payload.' });
      return;
    }

    try {
      const totalPaisa = calculateBazarTotalPaisa(parsed.data.quantity, parsed.data.unitPrice);
      if (totalPaisa <= 0) {
        res.status(400).json({ error: 'Calculated bazar total must be greater than zero.' });
        return;
      }
      const isApprover =
        req.authUser!.role === 'Super Admin' ||
        req.authUser!.role === 'Admin' ||
        req.authUser!.role === 'Manager';
      const approvalStatus = isApprover ? 'approved' : 'pending';

      const [created] = await db
        .insert(bazarEntries)
        .values({
          purchaseDate: parsed.data.purchaseDate || getDhakaDateStr(),
          item: parsed.data.item,
          quantity: fromMilliUnits(toMilliUnits(parsed.data.quantity)),
          unit: parsed.data.unit,
          unitPrice: fromPaisa(toPaisa(parsed.data.unitPrice)),
          total: fromPaisa(totalPaisa),
          purchaserMemberId: parsed.data.purchaserMemberId,
          category: parsed.data.category,
          paidFrom: parsed.data.paidFrom,
          receiptRef: parsed.data.receiptRef || null,
          approvalStatus,
          createdBy: req.authUser!.id,
          approvedBy: isApprover ? req.authUser!.id : null,
          approvedAt: isApprover ? new Date() : null,
        })
        .returning();

      await logActivity({
        actor: req.authUser!,
        action: 'bazar.created',
        module: 'bazar',
        entityType: 'bazar_entry',
        entityId: created.id,
        summary: `Recorded bazar "${created.item}" (৳${created.total}, ${approvalStatus}).`,
        newValue: { item: created.item, category: created.category, total: created.total, approvalStatus },
        req,
      });

      if (approvalStatus === 'pending') {
        await notifyRoleUsers(
          ['Super Admin', 'Admin', 'Manager'],
          {
            category: 'system',
            type: 'bazar_pending_approval',
            title: `Bazar approval needed: ${created.item}`,
            description: `${req.authUser!.displayName} submitted a ৳${created.total} bazar entry awaiting review.`,
            titleBn: `বাজার অনুমোদন প্রয়োজন: ${created.item}`,
            descriptionBn: `${req.authUser!.displayName} ৳${created.total} টাকার বাজার এন্ট্রি জমা দিয়েছেন।`,
            relatedEntityType: 'bazar_entry',
            relatedEntityId: created.id,
            actionUrl: '/bazar',
          },
          req.authUser!.id,
        );
      }

      res.status(201).json({ bazarEntry: created });
    } catch (err) {
      console.error('Create bazar failed:', err);
      res.status(500).json({ error: 'Failed to create bazar entry.' });
    }
  },
);

messRouter.patch(
  '/bazar/:id/approve',
  requirePermission('money:manage_deposits'),
  async (req: AuthRequest, res: Response) => {
    const id = parsePositiveInt(req.params.id);
    const status = req.body?.status === 'rejected' ? 'rejected' : 'approved';
    if (!id) {
      res.status(400).json({ error: 'Invalid bazar ID.' });
      return;
    }
    try {
      const [updated] = await db
        .update(bazarEntries)
        .set({
          approvalStatus: status,
          approvedBy: req.authUser!.id,
          approvedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(bazarEntries.id, id))
        .returning();
      if (!updated) {
        res.status(404).json({ error: 'Bazar entry not found.' });
        return;
      }
      await logActivity({
        actor: req.authUser!,
        action: `bazar.${status}`,
        module: 'bazar',
        entityType: 'bazar_entry',
        entityId: id,
        summary: `Bazar entry "${updated.item}" marked ${status}.`,
        newValue: { approvalStatus: status, total: updated.total },
        req,
      });
      if (updated.createdBy && updated.createdBy !== req.authUser!.id) {
        await createNotification({
          userId: updated.createdBy,
          category: 'system',
          type: status === 'approved' ? 'bazar_approved' : 'bazar_rejected',
          title: `Bazar ${status}: ${updated.item}`,
          description: `Your bazar entry (৳${updated.total}) was ${status} by ${req.authUser!.displayName}.`,
          titleBn: `বাজার ${status === 'approved' ? 'অনুমোদিত' : 'প্রত্যাখ্যাত'}: ${updated.item}`,
          descriptionBn: `আপনার বাজার এন্ট্রি (৳${updated.total}) ${req.authUser!.displayName} কর্তৃক ${status === 'approved' ? 'অনুমোদিত' : 'প্রত্যাখ্যাত'} হয়েছে।`,
          relatedEntityType: 'bazar_entry',
          relatedEntityId: updated.id,
          actionUrl: '/bazar',
        });
      }
      res.json({ bazarEntry: updated });
    } catch (err) {
      console.error('Approve bazar failed:', err);
      res.status(500).json({ error: 'Failed to update bazar approval status.' });
    }
  },
);

// ============================================================
// 7. RICE MANAGEMENT (Row-locked transactional stock updates)
// ============================================================
messRouter.get('/rice', requirePermission('rice:manage'), async (_req: AuthRequest, res: Response) => {
  try {
    await ensureDatabaseSeeded();
    const [stock] = await db.select().from(riceStock).where(eq(riceStock.id, 1)).limit(1);
    const history = await db
      .select()
      .from(riceTransactions)
      .orderBy(desc(riceTransactions.txDate), desc(riceTransactions.id))
      .limit(250);
    res.json({ stock, transactions: history });
  } catch (err) {
    console.error('Get rice stock failed:', err);
    res.status(500).json({ error: 'Failed to fetch rice stock.' });
  }
});

messRouter.post(
  '/rice',
  requirePermission('rice:manage'),
  async (req: AuthRequest, res: Response) => {
    const parsed = riceTxSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid rice entry.' });
      return;
    }

    try {
      await ensureDatabaseSeeded();
      const canApproveNegative =
        Boolean(parsed.data.allowNegativeAdjustment) &&
        (req.authUser!.role === 'Super Admin' ||
          req.authUser!.role === 'Admin' ||
          req.authUser!.role === 'Manager');

      const result = await db.transaction(async (tx) => {
        await tx.execute(sql`SELECT id FROM rice_stock WHERE id = 1 FOR UPDATE`);
        const [stock] = await tx.select().from(riceStock).where(eq(riceStock.id, 1)).limit(1);

        const { nextMilli, deltaMilli } = computeNextRiceStockMilli({
          currentStockKg: stock.currentStockKg,
          type: parsed.data.type,
          quantityKg: parsed.data.quantityKg,
          allowNegativeAdjustment: canApproveNegative,
        });

        const purchasedMilli = toMilliUnits(stock.totalPurchasedKg);
        const consumedMilli = toMilliUnits(stock.totalConsumedKg);
        const openingMilli = toMilliUnits(stock.openingStockKg);

        const nextOpening = parsed.data.type === 'opening' ? openingMilli + deltaMilli : openingMilli;
        const nextPurchased =
          parsed.data.type === 'purchase' || parsed.data.type === 'stock_in'
            ? purchasedMilli + deltaMilli
            : purchasedMilli;
        const nextConsumed =
          parsed.data.type === 'consumed' ? consumedMilli + Math.abs(deltaMilli) : consumedMilli;

        const totalCostPaisa =
          parsed.data.type === 'consumed'
            ? 0
            : Math.round((Math.abs(deltaMilli) * toPaisa(parsed.data.unitPrice)) / 1000);

        const [updatedStock] = await tx
          .update(riceStock)
          .set({
            openingStockKg: fromMilliUnits(nextOpening),
            currentStockKg: fromMilliUnits(nextMilli),
            totalPurchasedKg: fromMilliUnits(nextPurchased),
            totalConsumedKg: fromMilliUnits(nextConsumed),
            updatedBy: req.authUser!.id,
            updatedAt: new Date(),
          })
          .where(eq(riceStock.id, 1))
          .returning();

        const [txRow] = await tx
          .insert(riceTransactions)
          .values({
            txDate: parsed.data.txDate || getDhakaDateStr(),
            type: parsed.data.type,
            quantityKg: fromMilliUnits(toMilliUnits(parsed.data.quantityKg)),
            unitPrice: fromPaisa(toPaisa(parsed.data.unitPrice)),
            totalCost: fromPaisa(totalCostPaisa),
            balanceAfterKg: fromMilliUnits(nextMilli),
            memberId: parsed.data.memberId ?? null,
            note: parsed.data.note,
            approvalStatus: 'approved',
            createdBy: req.authUser!.id,
            approvedBy: req.authUser!.id,
          })
          .returning();

        return { stock: updatedStock, transaction: txRow };
      });

      await logActivity({
        actor: req.authUser!,
        action: `rice.${parsed.data.type}`,
        module: 'rice',
        entityType: 'rice_transaction',
        entityId: result.transaction.id,
        summary: `Rice ${parsed.data.type}: ${result.transaction.quantityKg} kg (remaining ${result.stock.currentStockKg} kg).`,
        newValue: {
          type: parsed.data.type,
          quantityKg: result.transaction.quantityKg,
          balanceAfterKg: result.stock.currentStockKg,
        },
        req,
      });

      const [messCfg] = await db.select().from(messSettings).where(eq(messSettings.id, 1)).limit(1);
      if (messCfg && Number(result.stock.currentStockKg) <= Number(messCfg.riceAlertThresholdKg)) {
        await notifyUsersWithPermission('rice:manage', {
          category: 'system',
          type: 'low_rice_stock',
          title: `Low rice stock: ${result.stock.currentStockKg} kg left`,
          description: `Rice inventory dropped below the ${messCfg.riceAlertThresholdKg} kg threshold.`,
          titleBn: `চালের মজুদ কম: ${result.stock.currentStockKg} কেজি বাকি`,
          descriptionBn: `চালের মজুদ নির্ধারিত সীমা (${messCfg.riceAlertThresholdKg} কেজি) এর নিচে নেমেছে।`,
          relatedEntityType: 'rice_stock',
          relatedEntityId: 1,
          actionUrl: '/rice',
        });
      }

      res.status(201).json(result);
    } catch (err: unknown) {
      const e = err as { message?: string };
      if (e?.message?.includes('Insufficient rice stock') || e?.message?.includes('quantity')) {
        res.status(400).json({ error: e.message });
        return;
      }
      console.error('Rice stock update failed:', err);
      res.status(500).json({ error: 'Failed to update rice stock.' });
    }
  },
);

// ============================================================
// 8. NOTICES & COMPLAINTS
// ============================================================
messRouter.get('/notices', async (_req: AuthRequest, res: Response) => {
  try {
    const rows = await db
      .select()
      .from(notices)
      .orderBy(desc(notices.pinned), desc(notices.id))
      .limit(100);
    res.json({ notices: rows });
  } catch (err) {
    console.error('List notices failed:', err);
    res.status(500).json({ error: 'Failed to load notices.' });
  }
});

messRouter.post(
  '/notices',
  requirePermission('notices:publish'),
  async (req: AuthRequest, res: Response) => {
    const parsed = noticeSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid notice.' });
      return;
    }
    try {
      const [created] = await db
        .insert(notices)
        .values({
          title: parsed.data.title,
          body: parsed.data.body,
          noticeDate: parsed.data.noticeDate || getDhakaDateStr(),
          authorUserId: req.authUser!.id,
          authorName: req.authUser!.displayName,
          priority: parsed.data.priority,
          pinned: parsed.data.pinned,
        })
        .returning();
      await logActivity({
        actor: req.authUser!,
        action: 'notice.created',
        module: 'notices',
        entityType: 'notice',
        entityId: created.id,
        summary: `Published notice "${created.title}" (${created.priority}).`,
        req,
      });
      await notifyAllActiveUsers(
        {
          category: 'system',
          type: created.priority === 'Important' ? 'manager_announcement' : 'new_notice',
          title: `Notice: ${created.title}`,
          description: created.body.slice(0, 180),
          titleBn: `নোটিশ: ${created.title}`,
          descriptionBn: created.body.slice(0, 180),
          relatedEntityType: 'notice',
          relatedEntityId: created.id,
          actionUrl: '/notices',
        },
        req.authUser!.id,
      );
      res.status(201).json({ notice: created });
    } catch (err) {
      console.error('Create notice failed:', err);
      res.status(500).json({ error: 'Failed to publish notice.' });
    }
  },
);

messRouter.delete(
  '/notices/:id',
  requirePermission('notices:publish'),
  async (req: AuthRequest, res: Response) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid notice ID.' });
      return;
    }
    try {
      await db.delete(notices).where(eq(notices.id, id));
      res.json({ ok: true });
    } catch (err) {
      console.error('Delete notice failed:', err);
      res.status(500).json({ error: 'Failed to delete notice.' });
    }
  },
);

messRouter.get('/complaints', async (req: AuthRequest, res: Response) => {
  try {
    const user = req.authUser!;
    const rows = !canViewAllComplaints(user)
      ? user.memberId
        ? await db
            .select()
            .from(complaints)
            .where(eq(complaints.memberId, user.memberId))
            .orderBy(desc(complaints.id))
            .limit(100)
        : []
      : await db.select().from(complaints).orderBy(desc(complaints.id)).limit(150);
    res.json({ complaints: rows });
  } catch (err) {
    console.error('List complaints failed:', err);
    res.status(500).json({ error: 'Failed to load complaints.' });
  }
});

messRouter.post('/complaints', async (req: AuthRequest, res: Response) => {
  const parsed = complaintSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid complaint.' });
    return;
  }
  const memberId = req.authUser!.memberId;
  if (!memberId) {
    res.status(400).json({ error: 'No member profile linked to your account.' });
    return;
  }
  try {
    const [created] = await db
      .insert(complaints)
      .values({
        title: parsed.data.title,
        description: parsed.data.description,
        category: parsed.data.category,
        memberId,
        complaintDate: parsed.data.complaintDate || getDhakaDateStr(),
        status: 'Open',
      })
      .returning();
    await logActivity({
      actor: req.authUser!,
      action: 'complaint.created',
      module: 'complaints',
      entityType: 'complaint',
      entityId: created.id,
      summary: `Submitted complaint "${created.title}" (${created.category}).`,
      req,
    });
    await notifyUsersWithPermission(
      'complaints:resolve',
      {
        category: 'system',
        type: 'new_complaint',
        title: `New complaint: ${created.title}`,
        description: `${req.authUser!.displayName} submitted a ${created.category} complaint.`,
        titleBn: `নতুন অভিযোগ: ${created.title}`,
        descriptionBn: `${req.authUser!.displayName} একটি নতুন অভিযোগ (${created.category}) জমা দিয়েছেন।`,
        relatedEntityType: 'complaint',
        relatedEntityId: created.id,
        actionUrl: '/complaints',
      },
      req.authUser!.id,
    );
    res.status(201).json({ complaint: created });
  } catch (err) {
    console.error('Create complaint failed:', err);
    res.status(500).json({ error: 'Failed to submit complaint.' });
  }
});

messRouter.patch(
  '/complaints/:id',
  requirePermission('complaints:resolve'),
  async (req: AuthRequest, res: Response) => {
    const id = parsePositiveInt(req.params.id);
    const parsed = updateComplaintSchema.safeParse(req.body);
    if (!id || !parsed.success) {
      res.status(400).json({ error: 'Invalid complaint update.' });
      return;
    }
    try {
      const [updated] = await db
        .update(complaints)
        .set({
          status: parsed.data.status,
          resolutionNote: parsed.data.resolutionNote ?? null,
          resolvedBy: parsed.data.status === 'Resolved' ? req.authUser!.id : null,
          updatedAt: new Date(),
        })
        .where(eq(complaints.id, id))
        .returning();
      if (!updated) {
        res.status(404).json({ error: 'Complaint not found.' });
        return;
      }
      await logActivity({
        actor: req.authUser!,
        action: 'complaint.updated',
        module: 'complaints',
        entityType: 'complaint',
        entityId: updated.id,
        summary: `Complaint "${updated.title}" updated to ${updated.status}.`,
        newValue: { status: updated.status, resolutionNote: updated.resolutionNote },
        req,
      });
      const [memberRow] = await db
        .select({ userId: members.userId })
        .from(members)
        .where(eq(members.id, updated.memberId))
        .limit(1);
      if (memberRow?.userId) {
        await createNotification({
          userId: memberRow.userId,
          category: 'system',
          type: parsed.data.resolutionNote ? 'complaint_reply' : 'complaint_status',
          title: `Complaint ${updated.status}: ${updated.title}`,
          description: parsed.data.resolutionNote || `Your complaint status changed to ${updated.status}.`,
          titleBn: `অভিযোগের অবস্থা (${updated.status}): ${updated.title}`,
          descriptionBn:
            parsed.data.resolutionNote || `আপনার অভিযোগের বর্তমান অবস্থা: ${updated.status}।`,
          relatedEntityType: 'complaint',
          relatedEntityId: updated.id,
          actionUrl: '/member/complaints',
        });
      }
      res.json({ complaint: updated });
    } catch (err) {
      console.error('Update complaint failed:', err);
      res.status(500).json({ error: 'Failed to update complaint.' });
    }
  },
);

// ============================================================
// 9. ACTIVITY LOGS & MONTHLY REPORT
// ============================================================
messRouter.get(
  '/activity-logs',
  requirePermission('activity:view'),
  async (_req: AuthRequest, res: Response) => {
    try {
      const rows = await db
        .select()
        .from(activityLogs)
        .orderBy(desc(activityLogs.id))
        .limit(200);
      res.json({ logs: rows });
    } catch (err) {
      console.error('List activity logs failed:', err);
      res.status(500).json({ error: 'Failed to load activity logs.' });
    }
  },
);

messRouter.get(
  '/reports/monthly',
  requirePermission('reports:export'),
  async (_req: AuthRequest, res: Response) => {
    try {
      const [messCfg] = await db.select().from(messSettings).where(eq(messSettings.id, 1)).limit(1);
      const [mealCfg] = await db.select().from(mealSettings).where(eq(mealSettings.id, 1)).limit(1);
      const allMembers = await db.select().from(members).orderBy(members.id);
      const memberIds = allMembers.map((m) => m.id);
      const allAccounts = memberIds.length
        ? await db.select().from(memberAccounts).where(inArray(memberAccounts.memberId, memberIds))
        : [];
      const batches = await db
        .select()
        .from(mealDeductionBatches)
        .orderBy(desc(mealDeductionBatches.mealDate));
      const approvedBazar = await db
        .select()
        .from(bazarEntries)
        .where(eq(bazarEntries.approvalStatus, 'approved'));

      const totalBazarPaisa = approvedBazar.reduce((sum, b) => sum + toPaisa(b.total), 0);
      const totalMealExpensePaisa = batches.reduce((sum, b) => sum + toPaisa(b.totalAmount), 0);

      res.json({
        messSettings: messCfg,
        mealSettings: mealCfg,
        summary: {
          totalMembers: allMembers.length,
          totalDeductionBatches: batches.length,
          totalMealExpenseBdt: fromPaisa(totalMealExpensePaisa),
          totalApprovedBazarBdt: fromPaisa(totalBazarPaisa),
        },
        members: allMembers,
        accounts: allAccounts,
        batches,
      });
    } catch (err) {
      console.error('Monthly report failed:', err);
      res.status(500).json({ error: 'Failed to generate monthly report.' });
    }
  },
);
