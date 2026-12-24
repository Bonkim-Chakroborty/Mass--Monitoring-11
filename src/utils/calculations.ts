import type {
  AccountTransaction,
  BazarEntry,
  DailyDeductionBatch,
  DepositEntry,
  MealEntry,
  Member,
  MemberFinancialSummary,
  MessSettings,
  RiceLog,
  TransactionRow,
} from '../types/mess';
import {
  formatBDTLocale,
  formatChartDateLabel,
  formatMessage,
  TRANSLATIONS,
  translateBazarCategory,
  translateMemberStatus,
  translatePaidFrom,
  translatePaymentMethod,
  translateRole,
  type Language,
} from '../i18n/translations.ts';

export const LIMITS = {
  NAME_MAX: 80,
  PHONE_MAX: 32,
  EMAIL_MAX: 120,
  ITEMS_MAX: 240,
  NOTE_MAX: 240,
  TITLE_MAX: 120,
  BODY_MAX: 1000,
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
} as const;

export function formatBDT(amount: number, showSign = false): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const rounded = Math.round(safe);
  const abs = Math.abs(rounded);
  const formatted = new Intl.NumberFormat('en-IN').format(abs);
  if (rounded < 0) return `-৳${formatted}`;
  if (showSign && rounded > 0) return `+৳${formatted}`;
  return `৳${formatted}`;
}

export function parseHHMM(time: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time.trim());
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function getCurrentHHMM(date: Date = new Date()): string {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export function formatTime12h(hhmm: string): string {
  const mins = parseHHMM(hhmm);
  if (mins === null) return hhmm;
  const h24 = Math.floor(mins / 60);
  const m = mins % 60;
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

/**
 * Returns true if currentHHMM is within [openHHMM, closeHHMM] inclusive.
 * Automatically returns false once the deadline passes (lock state).
 */
export function isWithinMealWindow(
  currentHHMM: string,
  openHHMM: string,
  closeHHMM: string,
): boolean {
  const now = parseHHMM(currentHHMM);
  const open = parseHHMM(openHHMM);
  const close = parseHHMM(closeHHMM);
  if (now === null || open === null || close === null) return false;
  if (open <= close) {
    return now >= open && now <= close;
  }
  // Overnight window (e.g. 20:00 to 08:00)
  return now >= open || now <= close;
}

export function makeDeductionRef(date: string): string {
  return `deduction_${date.replace(/[^0-9-]/g, '')}`;
}

export function isMealOn(entry?: Pick<MealEntry, 'status'>): boolean {
  return entry?.status === 'ON';
}

export function calculateTotalOnMeals(meals: MealEntry[]): number {
  return meals.filter((m) => m.status === 'ON').length;
}

export function calculateTotalDeposits(deposits: DepositEntry[]): number {
  return Math.round(deposits.reduce((acc, d) => acc + (Number(d.amount) || 0), 0));
}

export function calculateTotalBazarExpenses(bazars: BazarEntry[]): number {
  return Math.round(bazars.reduce((acc, b) => acc + (Number(b.amount) || 0), 0));
}

export function calculateTotalRiceExpenses(riceLogs: RiceLog[]): number {
  return Math.round(
    riceLogs
      .filter((r) => r.type === 'stock_in')
      .reduce((acc, r) => acc + (Number(r.costBdt) || 0), 0),
  );
}

export function calculateRiceStock(riceLogs: RiceLog[]): {
  totalInKg: number;
  totalConsumedKg: number;
  remainingKg: number;
  avgDailyKg: number;
  estimatedDaysLeft: number;
} {
  let totalInKg = 0;
  let totalConsumedKg = 0;
  const consumptionDates = new Set<string>();

  for (const log of riceLogs) {
    const qty = Number(log.quantityKg) || 0;
    if (log.type === 'stock_in') {
      totalInKg += qty;
    } else {
      totalConsumedKg += qty;
      consumptionDates.add(log.date);
    }
  }

  const remainingKg = Math.max(0, Math.round((totalInKg - totalConsumedKg) * 100) / 100);
  const days = Math.max(1, consumptionDates.size);
  const avgDailyKg = Math.round((totalConsumedKg / days) * 100) / 100;
  const estimatedDaysLeft = avgDailyKg > 0 ? Math.floor(remainingKg / avgDailyKg) : 0;

  return {
    totalInKg: Math.round(totalInKg * 100) / 100,
    totalConsumedKg: Math.round(totalConsumedKg * 100) / 100,
    remainingKg,
    avgDailyKg,
    estimatedDaysLeft,
  };
}

export function calculateTodayMealCounts(
  members: Member[],
  meals: MealEntry[],
  date: string,
): {
  mealOn: number;
  mealOff: number;
  onMemberIds: string[];
  offMemberIds: string[];
} {
  const activeMembers = members.filter((m) => m.status === 'active');
  const byMember = new Map<string, MealEntry>();
  for (const entry of meals) {
    if (entry.date === date) byMember.set(entry.memberId, entry);
  }

  const onMemberIds: string[] = [];
  const offMemberIds: string[] = [];

  for (const member of activeMembers) {
    if (isMealOn(byMember.get(member.id))) {
      onMemberIds.push(member.id);
    } else {
      offMemberIds.push(member.id);
    }
  }

  return {
    mealOn: onMemberIds.length,
    mealOff: offMemberIds.length,
    onMemberIds,
    offMemberIds,
  };
}

export function calculateManagerAccountSummary(
  settings: Pick<MessSettings, 'managerOpeningBalance'>,
  accountTransactions: AccountTransaction[],
): { openingBalance: number; totalDeducted: number; currentBalance: number } {
  const openingBalance = Math.round(Number(settings.managerOpeningBalance) || 0);
  const totalDeducted = Math.round(
    accountTransactions
      .filter((tx) => tx.kind === 'manager_meal_deduction')
      .reduce((acc, tx) => acc + (Number(tx.amount) || 0), 0),
  );
  return {
    openingBalance,
    totalDeducted,
    currentBalance: openingBalance - totalDeducted,
  };
}

export function calculateMemberSummaries(
  members: Member[],
  meals: MealEntry[],
  deposits: DepositEntry[],
  accountTransactions: AccountTransaction[],
  settings: Pick<MessSettings, 'monthlyFixedCost'>,
): MemberFinancialSummary[] {
  const totalOnByMember = new Map<string, number>();
  const deductedMealsByMember = new Map<string, number>();
  const deductedAmountByMember = new Map<string, number>();
  const depositsByMember = new Map<string, number>();

  for (const m of meals) {
    if (m.status === 'ON') {
      totalOnByMember.set(m.memberId, (totalOnByMember.get(m.memberId) || 0) + 1);
    }
  }
  for (const tx of accountTransactions) {
    if (tx.kind === 'member_meal_deduction') {
      deductedMealsByMember.set(tx.memberId, (deductedMealsByMember.get(tx.memberId) || 0) + 1);
      deductedAmountByMember.set(
        tx.memberId,
        (deductedAmountByMember.get(tx.memberId) || 0) + (Number(tx.amount) || 0),
      );
    }
  }
  for (const d of deposits) {
    depositsByMember.set(d.memberId, (depositsByMember.get(d.memberId) || 0) + (Number(d.amount) || 0));
  }

  return members.map((member) => {
    const totalMeals = totalOnByMember.get(member.id) || 0;
    const deductedMeals = deductedMealsByMember.get(member.id) || 0;
    const totalDeposits = Math.round(depositsByMember.get(member.id) || 0);
    const mealCost = Math.round(deductedAmountByMember.get(member.id) || 0);
    const fixedCost = member.status === 'active' ? Math.round(settings.monthlyFixedCost || 0) : 0;
    const totalCost = mealCost + fixedCost;
    const balance = totalDeposits - totalCost;

    return {
      member,
      totalMeals,
      deductedMeals,
      totalDeposits,
      mealCost,
      fixedCost,
      totalCost,
      balance,
    };
  });
}

export interface AtomicDeductionInput {
  date: string;
  members: Member[];
  meals: MealEntry[];
  fixedMealRate: number;
  managerMemberId: string;
  executedBy: string;
  existingDeductions: DailyDeductionBatch[];
  existingTransactions: AccountTransaction[];
  executedAt?: string;
  /** Used strictly by automated unit tests to prove full rollback on partial failure. */
  simulateFailure?: boolean;
}

export interface AtomicDeductionResult {
  batch: DailyDeductionBatch;
  newTransactions: AccountTransaction[];
  nextMeals: MealEntry[];
  nextDeductions: DailyDeductionBatch[];
  nextTransactions: AccountTransaction[];
}

/**
 * Atomic double-entry daily meal deduction engine.
 * - Enforces one deduction batch per day via unique reference `deduction_YYYY-MM-DD`.
 * - Charges each ON member exactly `fixedMealRate` once (OFF members charged 0).
 * - Deducts `onCount * fixedMealRate` from the Manager account as a separate transaction.
 * - Throws without mutating inputs if any validation or step fails (full rollback).
 */
export function executeAtomicDailyDeduction(
  input: AtomicDeductionInput,
): AtomicDeductionResult {
  const {
    date,
    members,
    meals,
    fixedMealRate,
    managerMemberId,
    executedBy,
    existingDeductions,
    existingTransactions,
    simulateFailure = false,
  } = input;

  const rate = Math.round(Number(fixedMealRate) || 0);
  if (rate <= 0) {
    throw new Error('Fixed meal rate must be greater than ৳0.');
  }

  const deductionRef = makeDeductionRef(date);
  if (
    existingDeductions.some((b) => b.id === deductionRef || b.date === date) ||
    existingTransactions.some((t) => t.deductionRef === deductionRef)
  ) {
    throw new Error(`Daily deduction already completed for ${date} (${deductionRef}).`);
  }

  const manager = members.find((m) => m.id === managerMemberId);
  if (!manager) {
    throw new Error('Authorized manager account not found.');
  }

  const { onMemberIds } = calculateTodayMealCounts(members, meals, date);
  if (onMemberIds.length === 0) {
    throw new Error(`No members are marked Meal ON for ${date}. Nothing to deduct.`);
  }

  const executedAt = input.executedAt ?? new Date().toISOString();
  const totalAmount = onMemberIds.length * rate;

  // Stage all writes in isolated arrays before committing
  const stagedMemberTxs: AccountTransaction[] = onMemberIds.map((memberId) => {
    const memberName = members.find((m) => m.id === memberId)?.name ?? 'Member';
    return {
      id: `tx_mem_${date}_${memberId}`,
      deductionRef,
      date,
      accountType: 'member',
      memberId,
      kind: 'member_meal_deduction',
      amount: rate,
      description: `Daily meal charge (${memberName}) · ${date}`,
      createdAt: executedAt,
    };
  });

  if (simulateFailure) {
    throw new Error('Simulated transaction failure — entire deduction rolled back.');
  }

  const stagedManagerTx: AccountTransaction = {
    id: `tx_mgr_${date}`,
    deductionRef,
    date,
    accountType: 'manager',
    memberId: manager.id,
    kind: 'manager_meal_deduction',
    amount: totalAmount,
    description: `Total daily meal expense (${onMemberIds.length} × ৳${rate}) · ${date}`,
    createdAt: executedAt,
  };

  const batch: DailyDeductionBatch = {
    id: deductionRef,
    date,
    mealRate: rate,
    onMemberIds: [...onMemberIds],
    onCount: onMemberIds.length,
    totalAmount,
    managerMemberId: manager.id,
    executedBy,
    executedAt,
  };

  // Mark all meal records for this date as finalized (locked snapshot)
  const nextMeals: MealEntry[] = meals.map((m) =>
    m.date === date ? { ...m, finalized: true } : m,
  );
  // Ensure every active member has a stored final daily record (ON or OFF)
  const activeMembers = members.filter((m) => m.status === 'active');
  for (const member of activeMembers) {
    if (!nextMeals.some((m) => m.date === date && m.memberId === member.id)) {
      nextMeals.push({
        id: `${date}_${member.id}`,
        date,
        memberId: member.id,
        status: 'OFF',
        finalized: true,
      });
    }
  }

  const newTransactions = [...stagedMemberTxs, stagedManagerTx];
  return {
    batch,
    newTransactions,
    nextMeals,
    nextDeductions: [batch, ...existingDeductions],
    nextTransactions: [...newTransactions, ...existingTransactions],
  };
}

export function buildUnifiedTransactions(
  members: Member[],
  deposits: DepositEntry[],
  bazars: BazarEntry[],
  riceLogs: RiceLog[],
  accountTransactions: AccountTransaction[],
  lang: Language = 'en',
): TransactionRow[] {
  const dict = TRANSLATIONS[lang];
  const memberName = (id?: string) =>
    members.find((m) => m.id === id)?.name ?? dict.app.unknownMember;

  const depositRows: TransactionRow[] = deposits.map((d) => ({
    id: `dep-${d.id}`,
    date: d.date,
    title: d.note?.trim() || dict.transactions.defaultDepositTitle,
    party: memberName(d.memberId),
    kind: 'deposit',
    category: dict.txCategories.deposit,
    amount: Math.round(d.amount),
    methodOrSource: translatePaymentMethod(d.method, lang),
  }));

  const bazarRows: TransactionRow[] = bazars.map((b) => ({
    id: `baz-${b.id}`,
    date: b.date,
    title: b.items,
    party: memberName(b.shopperId),
    kind: 'expense',
    category: translateBazarCategory(b.category, lang),
    amount: Math.round(b.amount),
    methodOrSource: translatePaidFrom(b.paidFrom, lang),
  }));

  const riceRows: TransactionRow[] = riceLogs
    .filter((r) => r.type === 'stock_in' && r.costBdt > 0)
    .map((r) => ({
      id: `ric-${r.id}`,
      date: r.date,
      title: formatMessage(dict.transactions.ricePurchaseTitle, {
        qty: r.quantityKg,
      }),
      party: r.memberId ? memberName(r.memberId) : dict.app.messStore,
      kind: 'rice',
      category: dict.txCategories.riceStock,
      amount: Math.round(r.costBdt),
      methodOrSource: dict.txSources.messFund,
    }));

  const deductionRows: TransactionRow[] = accountTransactions.map((tx) => {
    const isManager = tx.kind === 'manager_meal_deduction';
    let title = tx.description;
    if (lang === 'bn') {
      if (isManager) {
        const match = /\((\d+)\s*×\s*৳(\d+)\)/.exec(tx.description);
        if (match) {
          title = formatMessage(dict.transactions.managerMealExpenseDesc, {
            count: match[1],
            rate: formatBDTLocale(Number(match[2]), lang),
            date: tx.date,
          });
        }
      } else {
        title = formatMessage(dict.transactions.memberMealChargeDesc, {
          name: memberName(tx.memberId),
          date: tx.date,
        });
      }
    }
    return {
      id: tx.id,
      date: tx.date,
      title,
      party: memberName(tx.memberId),
      kind: isManager ? 'manager_deduction' : 'member_deduction',
      category: isManager
        ? dict.txCategories.managerDeduction
        : dict.txCategories.memberDeduction,
      amount: Math.round(tx.amount),
      methodOrSource:
        tx.accountType === 'manager'
          ? dict.txSources.managerAccount
          : dict.txSources.memberAccount,
      reference: tx.deductionRef,
      immutable: true,
    };
  });

  return [...deductionRows, ...depositRows, ...bazarRows, ...riceRows].sort((a, b) =>
    b.date.localeCompare(a.date),
  );
}

export function generateCsvContent(
  summaries: MemberFinancialSummary[],
  fixedMealRate: number,
  lang: Language = 'en',
): string {
  const header = TRANSLATIONS[lang].reports.csvHeaders;

  const escapeCsv = (value: string | number): string => {
    const str = String(value);
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = summaries.map((s) =>
    [
      s.member.name,
      translateRole(s.member.role, lang),
      translateMemberStatus(s.member.status, lang),
      s.totalMeals,
      s.deductedMeals,
      fixedMealRate,
      s.mealCost,
      s.fixedCost,
      s.totalCost,
      s.totalDeposits,
      s.balance,
    ]
      .map(escapeCsv)
      .join(','),
  );

  return [header.join(','), ...rows].join('\n');
}

export function buildDailyAnalyticsSeries(
  dates: string[],
  meals: MealEntry[],
  deposits: DepositEntry[],
  bazars: BazarEntry[],
  riceLogs: RiceLog[],
  accountTransactions: AccountTransaction[],
  lang: Language = 'en',
): Array<{
  date: string;
  label: string;
  meals: number;
  activeMembers: number;
  income: number;
  expenses: number;
}> {
  return dates.map((date) => {
    const dayOnCount = meals.filter((m) => m.date === date && m.status === 'ON').length;

    const income = Math.round(
      deposits.filter((d) => d.date === date).reduce((acc, d) => acc + d.amount, 0),
    );
    const managerMealSpend = accountTransactions
      .filter((tx) => tx.date === date && tx.kind === 'manager_meal_deduction')
      .reduce((acc, tx) => acc + tx.amount, 0);
    const bazarSpend = bazars
      .filter((b) => b.date === date)
      .reduce((acc, b) => acc + b.amount, 0);
    const riceSpend = riceLogs
      .filter((r) => r.date === date && r.type === 'stock_in')
      .reduce((acc, r) => acc + r.costBdt, 0);

    const label = formatChartDateLabel(date, lang);

    return {
      date,
      label,
      meals: dayOnCount,
      activeMembers: dayOnCount,
      income,
      expenses: Math.round(managerMealSpend > 0 ? managerMealSpend : bazarSpend + riceSpend),
    };
  });
}

export function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  const stamp = Date.now().toString(36);
  return `${prefix}_${stamp}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}
