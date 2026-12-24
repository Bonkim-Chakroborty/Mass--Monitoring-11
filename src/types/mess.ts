export type NavSection =
  | 'dashboard'
  | 'members'
  | 'meals'
  | 'money'
  | 'bazar'
  | 'rice'
  | 'transactions'
  | 'notices'
  | 'complaints'
  | 'reports'
  | 'settings';

export type MemberRole = 'Manager' | 'Member' | 'Assistant Manager';
export type MemberStatus = 'active' | 'inactive';

export interface Member {
  id: string;
  name: string;
  phone: string;
  email: string;
  role: MemberRole;
  joinDate: string; // YYYY-MM-DD
  status: MemberStatus;
  avatarUrl?: string;
}

export type DailyMealStatus = 'ON' | 'OFF';

/** Single daily meal record per member per day (no breakfast/lunch/dinner split). */
export interface MealEntry {
  id: string;
  date: string; // YYYY-MM-DD
  memberId: string;
  status: DailyMealStatus;
  finalized?: boolean; // true once daily deduction executes
  note?: string;
}

export type AccountTransactionKind =
  | 'member_meal_deduction'
  | 'manager_meal_deduction';

/** Immutable audit record created atomically during daily deduction. */
export interface AccountTransaction {
  id: string;
  deductionRef: string; // unique daily batch reference e.g. deduction_2026-12-23
  date: string; // YYYY-MM-DD
  accountType: 'member' | 'manager';
  memberId: string;
  kind: AccountTransactionKind;
  amount: number; // positive BDT deducted
  description: string;
  createdAt: string; // ISO timestamp
}

/** Permanent snapshot of the final daily meal list & deduction batch. */
export interface DailyDeductionBatch {
  id: string; // deterministic: deduction_YYYY-MM-DD
  date: string; // YYYY-MM-DD
  mealRate: number; // fixed rate locked at execution time
  onMemberIds: string[];
  onCount: number;
  totalAmount: number; // onCount * mealRate
  managerMemberId: string;
  executedBy: string;
  executedAt: string; // ISO timestamp
}

export interface DepositEntry {
  id: string;
  date: string; // YYYY-MM-DD
  memberId: string;
  amount: number; // BDT
  method: 'Cash' | 'bKash' | 'Nagad' | 'Bank';
  note?: string;
}

export type BazarCategory =
  | 'Vegetables & Fish'
  | 'Meat & Poultry'
  | 'Grocery & Spices'
  | 'Cooking Oil & Gas'
  | 'Utilities'
  | 'Other';

export interface BazarEntry {
  id: string;
  date: string; // YYYY-MM-DD
  shopperId: string;
  items: string;
  category: BazarCategory;
  amount: number; // BDT
  paidFrom: 'Mess Fund' | 'Personal';
}

export type RiceLogType = 'stock_in' | 'consumed';

export interface RiceLog {
  id: string;
  date: string; // YYYY-MM-DD
  type: RiceLogType;
  quantityKg: number;
  costBdt: number; // 0 for consumed logs
  memberId?: string;
  note: string;
}

export type NoticePriority = 'Normal' | 'Important';

export interface Notice {
  id: string;
  title: string;
  body: string;
  date: string; // YYYY-MM-DD
  authorName: string;
  priority: NoticePriority;
  pinned: boolean;
}

export type ComplaintStatus = 'Open' | 'In Review' | 'Resolved';
export type ComplaintCategory = 'Food Quality' | 'Bazar & Cost' | 'Hygiene' | 'Timing' | 'Other';

export interface Complaint {
  id: string;
  title: string;
  description: string;
  memberId: string;
  category: ComplaintCategory;
  date: string; // YYYY-MM-DD
  status: ComplaintStatus;
}

export interface MessSettings {
  messName: string;
  managerName: string;
  address: string;
  fixedMealRate: number; // mandatory fixed daily meal charge in BDT (e.g. 40)
  mealWindowOpen: string; // HH:MM 24h (e.g. "06:00")
  mealWindowClose: string; // HH:MM 24h (e.g. "21:00")
  managerOpeningBalance: number; // manager account starting balance in BDT
  monthlyFixedCost: number; // optional shared utility/cook fee per member in BDT
  monthLabel: string; // e.g., "December 2026"
  riceAlertThresholdKg: number;
}

export interface TransactionRow {
  id: string;
  date: string;
  title: string;
  party: string;
  kind: 'deposit' | 'expense' | 'rice' | 'member_deduction' | 'manager_deduction';
  category: string;
  amount: number;
  methodOrSource: string;
  reference?: string;
  immutable?: boolean;
}

export interface MemberFinancialSummary {
  member: Member;
  totalMeals: number; // total finalized + active ON days
  deductedMeals: number; // days permanently charged
  totalDeposits: number;
  mealCost: number; // exact sum of member_meal_deduction audit entries
  fixedCost: number;
  totalCost: number;
  balance: number; // deposits - (deducted meal charges + fixedCost)
}
