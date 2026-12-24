import { z } from 'zod';
import { fromPaisa, toPaisa } from './domain.ts';

export const BUDGET_CATEGORIES = [
  'Bazar',
  'Rice',
  'Other Expenses',
  'Maintenance',
  'Emergency Expenses',
] as const;

export type BudgetCategory = (typeof BUDGET_CATEGORIES)[number];
export type DuePaymentStatus = 'Paid' | 'Partially Paid' | 'Unpaid';
export type BudgetAlertLevel = 'ok' | 'warning' | 'overspent';
export type NotificationCategory = 'meal' | 'financial' | 'system';

const SECRET_KEY_PATTERN =
  /password|passwd|secret|token|hash|authorization|cookie|credential|api[-_]?key|fcm/i;

/**
 * Recursively redact any secret-bearing fields before persisting audit log snapshots.
 */
export function redactSecrets(value: unknown, depth = 0): unknown {
  if (depth > 6 || value === null || value === undefined) return value;
  if (typeof value !== 'object') return value;
  if (Array.isArray(value)) {
    return value.map((item) => redactSecrets(item, depth + 1));
  }
  const out: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
    if (SECRET_KEY_PATTERN.test(key)) {
      out[key] = '[REDACTED]';
    } else {
      out[key] = redactSecrets(val, depth + 1);
    }
  }
  return out;
}

export function sanitizeAuditRecord(
  obj: Record<string, unknown> | null | undefined,
): Record<string, unknown> | null {
  if (!obj) return null;
  return redactSecrets(obj) as Record<string, unknown>;
}

/** Generate standardized collision-safe receipt reference (MM-YYYYMM-00001). */
export function formatReceiptNumber(monthKeyYYYYMM: string, sequence: number): string {
  const clean = monthKeyYYYYMM.replace(/[^0-9]/g, '').slice(0, 6);
  const seq = String(Math.max(1, Math.trunc(sequence))).padStart(5, '0');
  return `MM-${clean}-${seq}`;
}

export interface LedgerTxForDue {
  txDate: string;
  direction: 'credit' | 'debit' | string;
  amount: string | number;
  kind?: string;
}

export interface MemberDueBreakdown {
  previousDuePaisa: number;
  newChargesPaisa: number;
  paymentsPaisa: number;
  totalChargedPaisa: number;
  totalPaidPaisa: number;
  currentDuePaisa: number;
  netBalancePaisa: number;
  lastPaymentDate: string | null;
  status: DuePaymentStatus;
}

/**
 * Authoritative ledger-only due calculator (exact integer paisa math).
 * Never maintains a separate editable due balance that can disagree with the member ledger.
 */
export function computeMemberDueFromLedger(params: {
  monthKey: string; // YYYY-MM
  transactions: readonly LedgerTxForDue[];
  accountBalance?: string | number;
}): MemberDueBreakdown {
  const monthStart = `${params.monthKey}-01`;
  const monthEnd = `${params.monthKey}-31`;

  let priorDebits = 0;
  let priorCredits = 0;
  let monthDebits = 0;
  let monthCredits = 0;
  let totalDebits = 0;
  let totalCredits = 0;
  let lastPaymentDate: string | null = null;

  for (const tx of params.transactions) {
    const amt = toPaisa(tx.amount);
    if (tx.direction === 'debit') {
      totalDebits += amt;
      if (tx.txDate < monthStart) priorDebits += amt;
      else if (tx.txDate <= monthEnd) monthDebits += amt;
    } else if (tx.direction === 'credit') {
      totalCredits += amt;
      if (tx.txDate < monthStart) priorCredits += amt;
      else if (tx.txDate <= monthEnd) monthCredits += amt;
      if (
        (!lastPaymentDate || tx.txDate > lastPaymentDate) &&
        (!tx.kind || tx.kind === 'deposit' || tx.kind === 'payment' || tx.kind === 'due_payment')
      ) {
        lastPaymentDate = tx.txDate;
      }
    }
  }

  const previousDuePaisa = Math.max(0, priorDebits - priorCredits);
  const netBalancePaisa =
    params.accountBalance !== undefined
      ? toPaisa(params.accountBalance)
      : totalCredits - totalDebits;
  const currentDuePaisa = Math.max(0, -netBalancePaisa);

  let status: DuePaymentStatus = 'Paid';
  if (currentDuePaisa > 0) {
    status = totalCredits > 0 ? 'Partially Paid' : 'Unpaid';
  }

  return {
    previousDuePaisa,
    newChargesPaisa: monthDebits,
    paymentsPaisa: monthCredits,
    totalChargedPaisa: totalDebits,
    totalPaidPaisa: totalCredits,
    currentDuePaisa,
    netBalancePaisa,
    lastPaymentDate,
    status,
  };
}

export interface BudgetCategoryMetric {
  category: BudgetCategory;
  allocatedPaisa: number;
  actualPaisa: number;
  remainingPaisa: number;
  usagePct: number;
  alertLevel: BudgetAlertLevel;
}

/**
 * Exact budget utilization calculation with 80% warning and 100% overspending alert thresholds.
 */
export function computeBudgetCategoryMetric(params: {
  category: BudgetCategory;
  allocated: string | number;
  actual: string | number;
}): BudgetCategoryMetric {
  const allocatedPaisa = Math.max(0, toPaisa(params.allocated));
  const actualPaisa = Math.max(0, toPaisa(params.actual));
  const remainingPaisa = allocatedPaisa - actualPaisa;

  const usagePct =
    allocatedPaisa > 0
      ? Math.round((actualPaisa * 10000) / allocatedPaisa) / 100
      : actualPaisa > 0
        ? 100
        : 0;

  let alertLevel: BudgetAlertLevel = 'ok';
  if (allocatedPaisa > 0 && actualPaisa >= allocatedPaisa) {
    alertLevel = 'overspent';
  } else if (allocatedPaisa === 0 && actualPaisa > 0) {
    alertLevel = 'overspent';
  } else if (usagePct >= 80) {
    alertLevel = 'warning';
  }

  return {
    category: params.category,
    allocatedPaisa,
    actualPaisa,
    remainingPaisa,
    usagePct,
    alertLevel,
  };
}

/**
 * Map approved bazar_entries categories to Monthly Budget categories.
 * Note: Daily meal deductions (meal_deduction_batches) are tracked separately
 * as an informational reference and NEVER summed on top of Bazar/Rice expenses.
 */
export function mapBazarCategoryToBudgetCategory(category: string): BudgetCategory {
  if (category === 'Utilities' || category === 'Maintenance') return 'Maintenance';
  if (category === 'Emergency Expenses' || category === 'Emergency') return 'Emergency Expenses';
  if (category === 'Other') return 'Other Expenses';
  return 'Bazar';
}

export function serializeBudgetCategoryMetric(m: BudgetCategoryMetric) {
  return {
    category: m.category,
    allocatedAmount: fromPaisa(m.allocatedPaisa),
    actualAmount: fromPaisa(m.actualPaisa),
    remainingAmount: fromPaisa(m.remainingPaisa),
    usagePct: m.usagePct,
    alertLevel: m.alertLevel,
  };
}

export function getMonthKeyFromDate(dateStr: string): string {
  return dateStr.slice(0, 7);
}

export function getPreviousMonthKey(monthKey: string): string {
  const [yStr, mStr] = monthKey.split('-');
  let y = Number(yStr);
  let m = Number(mStr) - 1;
  if (m <= 0) {
    m = 12;
    y -= 1;
  }
  return `${y}-${String(m).padStart(2, '0')}`;
}

// ---------- Zod Validation Schemas for Phase 4 ----------
export const monthKeySchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Invalid month (YYYY-MM)');

export const notificationPrefSchema = z.object({
  mealEnabled: z.boolean().optional(),
  financialEnabled: z.boolean().optional(),
  systemEnabled: z.boolean().optional(),
  remindersEnabled: z.boolean().optional(),
  browserPushEnabled: z.boolean().optional(),
  fcmToken: z.string().trim().max(512).nullable().optional(),
});

export const duePaymentSchema = z.object({
  memberId: z.coerce.number().int().positive(),
  amount: z.coerce.number().finite().positive().max(5000000),
  paymentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date (YYYY-MM-DD)').optional(),
  method: z.enum(['Cash', 'bKash', 'Nagad', 'Bank']).default('Cash'),
  transactionReference: z.string().trim().min(3).max(120).optional(),
  notes: z.string().trim().max(300).optional(),
  idempotencyKey: z.string().trim().min(4).max(120).optional(),
});

export const dueReminderSchema = z.object({
  memberId: z.coerce.number().int().positive().optional(),
});

export const budgetUpsertSchema = z.object({
  monthKey: monthKeySchema,
  expectedIncome: z.coerce.number().finite().min(0).max(50000000),
  expectedExpenses: z.coerce.number().finite().min(0).max(50000000).optional(),
  notes: z.string().trim().max(500).optional(),
  categories: z
    .array(
      z.object({
        category: z.enum(BUDGET_CATEGORIES),
        allocatedAmount: z.coerce.number().finite().min(0).max(50000000),
        notes: z.string().trim().max(240).optional(),
      }),
    )
    .min(1),
});
