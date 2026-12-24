import crypto from 'node:crypto';
import { z } from 'zod';
import { ROLE_PERMISSIONS, type AppRole, type Permission } from '../types/auth.ts';

export const MESS_TIMEZONE = 'Asia/Dhaka';
export const MAX_FAILED_LOGIN_ATTEMPTS = 5;
export const ACCOUNT_LOCK_MINUTES = 15;
export const SESSION_TTL_HOURS = 24;
export const RESET_TOKEN_TTL_MINUTES = 30;

export const SYSTEM_ROLES: ReadonlyArray<{ name: AppRole; description: string }> = [
  { name: 'Super Admin', description: 'Single website owner with full system administration and approval control' },
  { name: 'Admin', description: 'Legacy administrator alias (non-assignable via public registration)' },
  { name: 'Manager', description: 'Meal, bazar, rice, and authorized financial management (requires approval)' },
  { name: 'Assistant Manager', description: 'Only permissions explicitly assigned by Super Admin' },
  { name: 'Member', description: 'Self-service daily meal status, own ledger, notices, and complaints' },
];

export const ALL_PERMISSION_DEFS: ReadonlyArray<{
  key: Permission;
  module: string;
  description: string;
}> = [
  { key: 'members:manage', module: 'members', description: 'Create, update, approve, and toggle member status' },
  { key: 'approvals:manage', module: 'approvals', description: 'Approve or reject member and manager registration applications' },
  { key: 'roles:manage', module: 'roles', description: 'Assign roles and user-level permissions (Super Admin only)' },
  { key: 'meals:toggle_self', module: 'meals', description: 'Toggle own daily Meal ON/OFF within time window' },
  { key: 'meals:override_lock', module: 'meals', description: 'Override meal deadline lock for any member' },
  { key: 'meals:execute_deduction', module: 'meals', description: 'Finalize daily meal list and execute atomic deductions' },
  { key: 'meals:configure_window', module: 'meals', description: 'Configure fixed meal rate and ON/OFF time window' },
  { key: 'money:manage_deposits', module: 'money', description: 'Record deposits, charges, and ledger reversals' },
  { key: 'bazar:manage', module: 'bazar', description: 'Create and approve daily bazar entries' },
  { key: 'rice:manage', module: 'rice', description: 'Record rice purchases, consumption, and adjustments' },
  { key: 'dues:view', module: 'dues', description: 'View due summary (own for members, all for staff)' },
  { key: 'budget:manage', module: 'budget', description: 'Configure monthly mess budget parameters' },
  { key: 'receipts:view', module: 'receipts', description: 'View payment receipts' },
  { key: 'notices:publish', module: 'notices', description: 'Publish, update, and remove mess notices' },
  { key: 'complaints:resolve', module: 'complaints', description: 'Review and resolve member complaints' },
  { key: 'reports:export', module: 'reports', description: 'Generate and export settlement reports' },
  { key: 'activity:view', module: 'activity', description: 'View append-only system activity audit logs' },
  { key: 'settings:manage', module: 'settings', description: 'Manage global mess settings, roles, and permissions' },
];

export const ROLE_PERMISSION_MAP = ROLE_PERMISSIONS;

export function isSuperAdminRole(role: AppRole): boolean {
  return role === 'Super Admin';
}

export function isAdminOrSuperAdmin(role: AppRole): boolean {
  return role === 'Super Admin' || role === 'Admin';
}

/** Convert BDT numeric/string value safely into integer paisa (avoids float drift). */
export function toPaisa(value: number | string): number {
  const n = typeof value === 'string' ? Number(value) : value;
  if (!Number.isFinite(n)) {
    throw new Error('Invalid monetary amount.');
  }
  return Math.round(n * 100);
}

/** Convert integer paisa back to exact 2-decimal SQL numeric string (e.g., "160.00"). */
export function fromPaisa(paisa: number): string {
  const sign = paisa < 0 ? '-' : '';
  const abs = Math.abs(Math.round(paisa));
  const whole = Math.floor(abs / 100);
  const frac = String(abs % 100).padStart(2, '0');
  return `${sign}${whole}.${frac}`;
}

/** Format quantity safely to 3 decimal SQL numeric string (e.g., "25.500"). */
export function toMilliUnits(value: number | string): number {
  const n = typeof value === 'string' ? Number(value) : value;
  if (!Number.isFinite(n)) {
    throw new Error('Invalid quantity.');
  }
  return Math.round(n * 1000);
}

export function fromMilliUnits(milli: number): string {
  const sign = milli < 0 ? '-' : '';
  const abs = Math.abs(Math.round(milli));
  const whole = Math.floor(abs / 1000);
  const frac = String(abs % 1000).padStart(3, '0');
  return `${sign}${whole}.${frac}`;
}

/** Validate bazar total = quantity * unitPrice using exact integer arithmetic. */
export function calculateBazarTotalPaisa(quantity: number | string, unitPrice: number | string): number {
  const qtyMilli = toMilliUnits(quantity);
  const pricePaisa = toPaisa(unitPrice);
  if (qtyMilli <= 0 || pricePaisa < 0) {
    throw new Error('Quantity must be positive and unit price cannot be negative.');
  }
  return Math.round((qtyMilli * pricePaisa) / 1000);
}

/** Validate rice stock update so stock never becomes negative unless explicitly approved adjustment. */
export function computeNextRiceStockMilli(params: {
  currentStockKg: string | number;
  type: 'opening' | 'purchase' | 'stock_in' | 'consumed' | 'adjustment';
  quantityKg: string | number;
  allowNegativeAdjustment?: boolean;
}): { nextMilli: number; deltaMilli: number } {
  const currentMilli = toMilliUnits(params.currentStockKg);
  const qtyMilli = toMilliUnits(params.quantityKg);

  let deltaMilli = 0;
  if (params.type === 'opening' || params.type === 'purchase' || params.type === 'stock_in') {
    if (qtyMilli <= 0) throw new Error('Rice quantity must be greater than zero.');
    deltaMilli = qtyMilli;
  } else if (params.type === 'consumed') {
    if (qtyMilli <= 0) throw new Error('Consumed rice quantity must be greater than zero.');
    deltaMilli = -qtyMilli;
  } else {
    // adjustment can be positive or negative
    if (qtyMilli === 0) throw new Error('Adjustment quantity cannot be zero.');
    deltaMilli = qtyMilli;
  }

  const nextMilli = currentMilli + deltaMilli;
  if (nextMilli < 0 && !(params.type === 'adjustment' && params.allowNegativeAdjustment)) {
    throw new Error('Insufficient rice stock. Negative balance requires an approved adjustment.');
  }

  return { nextMilli, deltaMilli };
}

/** Authoritative server date string in Asia/Dhaka timezone (YYYY-MM-DD). */
export function getDhakaDateStr(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: MESS_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const y = parts.find((p) => p.type === 'year')?.value ?? '1970';
  const m = parts.find((p) => p.type === 'month')?.value ?? '01';
  const d = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${y}-${m}-${d}`;
}

/** Authoritative server time in Asia/Dhaka timezone (HH:MM 24h). */
export function getDhakaTimeHHMM(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: MESS_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);
  const hh = parts.find((p) => p.type === 'hour')?.value ?? '00';
  const mm = parts.find((p) => p.type === 'minute')?.value ?? '00';
  return `${hh === '24' ? '00' : hh}:${mm}`;
}

/** Check if an HH:MM time falls within openingTime..closingTime (supports overnight windows too). */
export function isWithinDhakaMealWindow(nowHHMM: string, openingTime: string, closingTime: string): boolean {
  const toMinutes = (hhmm: string) => {
    const [h, m] = hhmm.split(':').map(Number);
    return h * 60 + m;
  };
  const current = toMinutes(nowHHMM);
  const open = toMinutes(openingTime);
  const close = toMinutes(closingTime);
  if (open <= close) {
    return current >= open && current <= close;
  }
  return current >= open || current <= close;
}

/** Pure calculator for atomic daily meal finalization (exact integer paisa math). */
export function computeDailyMealFinalization(params: {
  mealDate: string;
  mealRate: string | number;
  onMemberIds: number[];
  existingBatchDates: readonly string[];
}): {
  deductionRef: string;
  onCount: number;
  mealRatePaisa: number;
  totalAmountPaisa: number;
  memberReferences: Array<{ memberId: number; reference: string; amountPaisa: number }>;
  managerReference: string;
} {
  if (params.existingBatchDates.includes(params.mealDate)) {
    throw new Error(`Daily deduction already executed for ${params.mealDate}.`);
  }
  const uniqueOnIds = Array.from(new Set(params.onMemberIds));
  if (uniqueOnIds.length === 0) {
    throw new Error(`No active members are marked Meal ON for ${params.mealDate}.`);
  }
  const mealRatePaisa = toPaisa(params.mealRate);
  if (mealRatePaisa <= 0) {
    throw new Error('Fixed daily meal rate must be greater than ৳0.');
  }
  const totalAmountPaisa = uniqueOnIds.length * mealRatePaisa;
  const deductionRef = `deduction_${params.mealDate}`;
  return {
    deductionRef,
    onCount: uniqueOnIds.length,
    mealRatePaisa,
    totalAmountPaisa,
    memberReferences: uniqueOnIds.map((memberId) => ({
      memberId,
      reference: `${deductionRef}_mem_${memberId}`,
      amountPaisa: mealRatePaisa,
    })),
    managerReference: `${deductionRef}_mgr`,
  };
}

/** Secure password hashing using Node crypto.scrypt with random 16-byte salt. */
export async function hashPassword(password: string): Promise<string> {
  if (password.length < 8) {
    throw new Error('Password must be at least 8 characters.');
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = await new Promise<Buffer>((resolve, reject) => {
    crypto.scrypt(password, salt, 64, { N: 16384, r: 8, p: 1 }, (err, key) => {
      if (err) reject(err);
      else resolve(key);
    });
  });
  return `scrypt$${salt}$${derived.toString('hex')}`;
}

/** Constant-time password verification against stored scrypt hash. */
export async function verifyPassword(password: string, storedHash: string | null | undefined): Promise<boolean> {
  if (!storedHash || !password) return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hexKey] = parts;
  if (!salt || !hexKey) return false;
  try {
    const derived = await new Promise<Buffer>((resolve, reject) => {
      crypto.scrypt(password, salt, 64, { N: 16384, r: 8, p: 1 }, (err, key) => {
        if (err) reject(err);
        else resolve(key);
      });
    });
    const storedBuf = Buffer.from(hexKey, 'hex');
    if (storedBuf.length !== derived.length) return false;
    return crypto.timingSafeEqual(storedBuf, derived);
  } catch {
    return false;
  }
}

export function generateSecureToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('base64url');
}

export function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

/**
 * Member isolation invariant:
 * - Admin / Manager / Assistant Manager with members:manage or dues:view may read scoped records.
 * - Role === 'Member' can ONLY access their own linked member record.
 */
export function canAccessMemberData(params: {
  role: AppRole;
  callerMemberId: number | null;
  targetMemberId: number;
}): boolean {
  if (params.role === 'Super Admin' || params.role === 'Admin' || params.role === 'Manager') {
    return true;
  }
  if (params.role === 'Assistant Manager') {
    return true;
  }
  return params.callerMemberId !== null && params.callerMemberId === params.targetMemberId;
}

// ---------- Zod Request Validation Schemas ----------
export const dateStrSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date (YYYY-MM-DD)');
export const hhmmSchema = z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Invalid time (HH:MM)');
export const positiveMoneySchema = z.coerce.number().finite().positive().max(5000000);
export const nonNegMoneySchema = z.coerce.number().finite().min(0).max(5000000);

export const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.').max(120),
  password: z.string().min(1, 'Password is required.').max(128),
});

export const superAdminSetupSchema = z
  .object({
    fullName: z.string().trim().min(2).max(80),
    email: z.string().trim().email('Please enter a valid email address.').max(120),
    phone: z.string().trim().min(6).max(32).optional().or(z.literal('')),
    password: z.string().min(10, 'Super Admin password must be at least 10 characters.').max(128),
    confirmPassword: z.string().min(10).max(128),
    setupSecret: z.string().trim().max(200).optional(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export const bootstrapAdminSchema = z.object({
  username: z.string().trim().min(3).max(40).optional(),
  displayName: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(120),
  password: z.string().min(8).max(128),
});

// Public registration STRICTLY allows ONLY 'Member' or 'Manager' — NEVER 'Super Admin' or 'Admin'.
export const registerMemberSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name is required.').max(80),
    email: z.string().trim().email('Please enter a valid email address.').max(120),
    phone: z.string().trim().min(6, 'Phone number is required.').max(32),
    address: z.string().trim().min(3, 'Address is required.').max(240),
    requestedRole: z.enum(['Member', 'Manager'], {
      message: 'Public registration only supports Member or Manager applications.',
    }),
    password: z.string().min(8, 'Password must be at least 8 characters.').max(128),
    confirmPassword: z.string().min(8).max(128),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export const approvalDecisionSchema = z.object({
  note: z.string().trim().max(400).optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: z.string().min(8).max(128),
});

export const resetRequestSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.').max(120),
});

export const resetConfirmSchema = z
  .object({
    token: z.string().trim().min(16).max(200),
    newPassword: z.string().min(8, 'Password must be at least 8 characters.').max(128),
    confirmPassword: z.string().min(8).max(128),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export const createMemberSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(6).max(32),
  email: z.string().trim().email().max(120).optional().or(z.literal('')),
  roleName: z.enum(['Admin', 'Manager', 'Assistant Manager', 'Member']).default('Member'),
  joinDate: dateStrSchema.optional(),
  approvalStatus: z.enum(['pending', 'approved', 'rejected']).optional(),
});

export const updateMemberSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().min(6).max(32).optional(),
  email: z.string().trim().email().max(120).optional().or(z.literal('')),
  roleName: z.enum(['Admin', 'Manager', 'Assistant Manager', 'Member']).optional(),
  joinDate: dateStrSchema.optional(),
  status: z.enum(['active', 'inactive']).optional(),
});

export const mealStatusSchema = z.object({
  date: dateStrSchema.optional(),
  memberId: z.coerce.number().int().positive().optional(),
  status: z.enum(['ON', 'OFF']),
  note: z.string().trim().max(240).optional(),
  overrideReason: z.string().trim().max(240).optional(),
});

export const mealFinalizeSchema = z.object({
  date: dateStrSchema.optional(),
  managerMemberId: z.coerce.number().int().positive().optional(),
});

export const messSettingsSchema = z.object({
  messName: z.string().trim().min(2).max(80),
  managerName: z.string().trim().min(2).max(80),
  managerMemberId: z.coerce.number().int().positive().nullable().optional(),
  contactPhone: z.string().trim().max(40).optional().default(''),
  address: z.string().trim().max(240).default(''),
  monthLabel: z.string().trim().min(2).max(40),
  monthlyFixedCost: nonNegMoneySchema,
  riceAlertThresholdKg: z.coerce.number().finite().min(0).max(5000),
  managerOpeningBalance: nonNegMoneySchema.optional(),
});

export const mealSettingsSchema = z.object({
  fixedMealRate: positiveMoneySchema.max(10000),
  openingTime: hhmmSchema,
  closingTime: hhmmSchema,
  allowManagerOverride: z.boolean().default(true),
});

export const paymentSchema = z.object({
  memberId: z.coerce.number().int().positive(),
  amount: positiveMoneySchema,
  date: dateStrSchema.optional(),
  method: z.enum(['Cash', 'bKash', 'Nagad', 'Bank']).default('Cash'),
  note: z.string().trim().max(240).optional(),
  idempotencyKey: z.string().trim().min(4).max(120).optional(),
});

export const chargeSchema = z.object({
  memberId: z.coerce.number().int().positive(),
  amount: positiveMoneySchema,
  date: dateStrSchema.optional(),
  description: z.string().trim().min(2).max(240),
  idempotencyKey: z.string().trim().min(4).max(120).optional(),
});

export const reverseTxSchema = z.object({
  reason: z.string().trim().min(4).max(240),
});

export const bazarSchema = z.object({
  purchaseDate: dateStrSchema.optional(),
  item: z.string().trim().min(2).max(240),
  quantity: z.coerce.number().finite().positive().max(10000).default(1),
  unit: z.string().trim().min(1).max(32).default('lot'),
  unitPrice: positiveMoneySchema,
  purchaserMemberId: z.coerce.number().int().positive(),
  category: z.enum([
    'Vegetables & Fish',
    'Meat & Poultry',
    'Grocery & Spices',
    'Cooking Oil & Gas',
    'Utilities',
    'Maintenance',
    'Emergency Expenses',
    'Other',
  ]),
  paidFrom: z.enum(['Mess Fund', 'Personal']).default('Mess Fund'),
  receiptRef: z.string().trim().max(200).optional(),
});

export const riceTxSchema = z.object({
  txDate: dateStrSchema.optional(),
  type: z.enum(['opening', 'purchase', 'stock_in', 'consumed', 'adjustment']),
  quantityKg: z.coerce.number().finite().refine((v) => v !== 0, 'Quantity cannot be zero'),
  unitPrice: nonNegMoneySchema.default(0),
  memberId: z.coerce.number().int().positive().nullable().optional(),
  note: z.string().trim().max(240).default(''),
  allowNegativeAdjustment: z.boolean().optional(),
});

export const noticeSchema = z.object({
  title: z.string().trim().min(2).max(120),
  body: z.string().trim().min(2).max(1000),
  noticeDate: dateStrSchema.optional(),
  priority: z.enum(['Normal', 'Important']).default('Normal'),
  pinned: z.boolean().default(false),
});

export const complaintSchema = z.object({
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().min(2).max(1000),
  category: z.enum(['Food Quality', 'Bazar & Cost', 'Hygiene', 'Timing', 'Other']),
  complaintDate: dateStrSchema.optional(),
});

export const updateComplaintSchema = z.object({
  status: z.enum(['Open', 'In Review', 'Resolved']),
  resolutionNote: z.string().trim().max(500).optional(),
});
