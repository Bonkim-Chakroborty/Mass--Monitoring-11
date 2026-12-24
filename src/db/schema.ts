import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

/**
 * MESS MANAGER — Normalized PostgreSQL Schema (Single Mess Only)
 *
 * Security invariants:
 * - Exactly ONE Super Admin enforced at database level via `super_admin_lock` (id = 1 CHECK + UNIQUE user_id).
 * - Public registration applications strictly forbid 'Super Admin' / 'Admin' via CHECK constraint.
 * - All monetary amounts use exact NUMERIC(14, 2) (BDT ৳), never floating point.
 * - All rice weights use exact NUMERIC(10, 3) (kg).
 */

// 1. Roles
export const roles = pgTable('roles', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(), // Super Admin | Admin | Manager | Assistant Manager | Member
  description: text('description').notNull().default(''),
  isSystem: boolean('is_system').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// 2. Permissions
export const permissions = pgTable('permissions', {
  id: serial('id').primaryKey(),
  key: text('key').notNull().unique(),
  module: text('module').notNull(),
  description: text('description').notNull().default(''),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// Default role -> permission mappings
export const rolePermissions = pgTable(
  'role_permissions',
  {
    roleId: integer('role_id')
      .notNull()
      .references(() => roles.id, { onDelete: 'cascade' }),
    permissionId: integer('permission_id')
      .notNull()
      .references(() => permissions.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.roleId, t.permissionId] })],
);

// 3. Users (email + password primary auth, accountStatus lifecycle)
export const users = pgTable(
  'users',
  {
    id: serial('id').primaryKey(),
    firebaseUid: text('firebase_uid').unique(),
    username: text('username').notNull().unique(),
    email: text('email').unique(),
    passwordHash: text('password_hash'),
    displayName: text('display_name').notNull(),
    phone: text('phone').notNull().default(''),
    address: text('address').notNull().default(''),
    avatarUrl: text('avatar_url'),
    roleId: integer('role_id')
      .notNull()
      .references(() => roles.id),
    accountStatus: text('account_status').notNull().default('active'), // active | pending | rejected | inactive
    isActive: boolean('is_active').notNull().default(true),
    failedLoginAttempts: integer('failed_login_attempts').notNull().default(0),
    lockedUntil: timestamp('locked_until', { withTimezone: true }),
    passwordChangedAt: timestamp('password_changed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('users_role_idx').on(t.roleId),
    index('users_status_idx').on(t.accountStatus),
    check('users_account_status_enum', sql`${t.accountStatus} IN ('active', 'pending', 'rejected', 'inactive')`),
  ],
);

// Database-level singleton lock guaranteeing AT MOST ONE Super Admin account can ever exist.
export const superAdminLock = pgTable(
  'super_admin_lock',
  {
    id: integer('id').primaryKey().default(1),
    userId: integer('user_id')
      .notNull()
      .unique()
      .references(() => users.id, { onDelete: 'restrict' }),
    claimedAt: timestamp('claimed_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [check('super_admin_lock_singleton', sql`${t.id} = 1`)],
);

// Registration Applications (Member Registration & Manager Application — NEVER Super Admin)
export const registrationApplications = pgTable(
  'registration_applications',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .unique()
      .references(() => users.id, { onDelete: 'cascade' }),
    fullName: text('full_name').notNull(),
    email: text('email').notNull().unique(),
    phone: text('phone').notNull(),
    address: text('address').notNull().default(''),
    requestedRole: text('requested_role').notNull(), // Member | Manager ONLY
    status: text('status').notNull().default('pending'), // pending | approved | rejected
    reviewNote: text('review_note'),
    reviewedBy: integer('reviewed_by').references(() => users.id, { onDelete: 'set null' }),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('reg_apps_status_idx').on(t.status),
    index('reg_apps_role_idx').on(t.requestedRole),
    check('reg_apps_requested_role_safe', sql`${t.requestedRole} IN ('Member', 'Manager')`),
    check('reg_apps_status_enum', sql`${t.status} IN ('pending', 'approved', 'rejected')`),
  ],
);

// Server-side sessions (stores SHA-256 hash of opaque random bearer/cookie token)
export const userSessions = pgTable(
  'user_sessions',
  {
    id: serial('id').primaryKey(),
    tokenHash: text('token_hash').notNull().unique(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('user_sessions_user_idx').on(t.userId)],
);

// Legacy sessions table retained so existing schema stays non-destructive
export const sessions = pgTable(
  'sessions',
  {
    id: serial('id').primaryKey(),
    tokenHash: text('token_hash').notNull().unique(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('sessions_user_idx').on(t.userId)],
);

// Password reset token hashes
export const passwordResetTokens = pgTable(
  'password_reset_tokens',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull().unique(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('reset_tokens_user_idx').on(t.userId)],
);

// 4. User-level permission overrides (for Assistant Managers / custom grants)
export const userPermissions = pgTable(
  'user_permissions',
  {
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    permissionId: integer('permission_id')
      .notNull()
      .references(() => permissions.id, { onDelete: 'cascade' }),
    granted: boolean('granted').notNull().default(true),
    grantedBy: integer('granted_by').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.permissionId] })],
);

// 5. Members
export const members = pgTable(
  'members',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .unique()
      .references(() => users.id, { onDelete: 'set null' }),
    name: text('name').notNull(),
    phone: text('phone').notNull(),
    email: text('email'),
    roleName: text('role_name').notNull().default('Member'),
    joinDate: text('join_date').notNull(), // YYYY-MM-DD
    approvalStatus: text('approval_status').notNull().default('approved'), // pending | approved | rejected
    status: text('status').notNull().default('active'), // active | inactive
    leaveRequestedAt: timestamp('leave_requested_at', { withTimezone: true }),
    avatarUrl: text('avatar_url'),
    createdBy: integer('created_by').references(() => users.id, { onDelete: 'set null' }),
    updatedBy: integer('updated_by').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('members_status_idx').on(t.status)],
);

// 6. Mess Settings (SINGLETON — strictly one mess)
export const messSettings = pgTable(
  'mess_settings',
  {
    id: integer('id').primaryKey().default(1),
    messName: text('mess_name').notNull().default('Greenview Mess'),
    managerMemberId: integer('manager_member_id').references(() => members.id, {
      onDelete: 'set null',
    }),
    managerName: text('manager_name').notNull().default('Manager'),
    address: text('address').notNull().default(''),
    contactPhone: text('contact_phone').notNull().default(''),
    monthLabel: text('month_label').notNull().default('December 2026'),
    monthlyFixedCost: numeric('monthly_fixed_cost', { precision: 14, scale: 2 })
      .notNull()
      .default('0.00'),
    riceAlertThresholdKg: numeric('rice_alert_threshold_kg', { precision: 10, scale: 3 })
      .notNull()
      .default('15.000'),
    timezone: text('timezone').notNull().default('Asia/Dhaka'),
    updatedBy: integer('updated_by').references(() => users.id, { onDelete: 'set null' }),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [check('mess_settings_singleton', sql`${t.id} = 1`)],
);

// 7. Meal Settings (SINGLETON — fixed daily rate & Asia/Dhaka ON/OFF time window)
export const mealSettings = pgTable(
  'meal_settings',
  {
    id: integer('id').primaryKey().default(1),
    fixedMealRate: numeric('fixed_meal_rate', { precision: 14, scale: 2 })
      .notNull()
      .default('40.00'),
    openingTime: text('opening_time').notNull().default('06:00'), // HH:MM Asia/Dhaka
    closingTime: text('closing_time').notNull().default('21:00'), // HH:MM Asia/Dhaka
    allowManagerOverride: boolean('allow_manager_override').notNull().default(true),
    updatedBy: integer('updated_by').references(() => users.id, { onDelete: 'set null' }),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check('meal_settings_singleton', sql`${t.id} = 1`),
    check('meal_rate_positive', sql`${t.fixedMealRate} > 0`),
  ],
);

// 8. Meal Records (STRICT: one full-day ON/OFF status per member per date)
export const mealRecords = pgTable(
  'meal_records',
  {
    id: serial('id').primaryKey(),
    mealDate: text('meal_date').notNull(), // YYYY-MM-DD (Asia/Dhaka)
    memberId: integer('member_id')
      .notNull()
      .references(() => members.id, { onDelete: 'restrict' }),
    status: text('status').notNull().default('OFF'), // ON | OFF
    finalized: boolean('finalized').notNull().default(false),
    note: text('note').notNull().default(''),
    overrideBy: integer('override_by').references(() => users.id, { onDelete: 'set null' }),
    overrideReason: text('override_reason'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('meal_records_date_member_uq').on(t.mealDate, t.memberId),
    index('meal_records_date_idx').on(t.mealDate),
    check('meal_status_enum', sql`${t.status} IN ('ON', 'OFF')`),
  ],
);

// Immutable daily meal deduction batch snapshot (prevents duplicate daily deductions)
export const mealDeductionBatches = pgTable(
  'meal_deduction_batches',
  {
    id: serial('id').primaryKey(),
    deductionRef: text('deduction_ref').notNull().unique(), // deduction_YYYY-MM-DD
    mealDate: text('meal_date').notNull().unique(), // YYYY-MM-DD
    mealRate: numeric('meal_rate', { precision: 14, scale: 2 }).notNull(),
    onCount: integer('on_count').notNull(),
    totalAmount: numeric('total_amount', { precision: 14, scale: 2 }).notNull(),
    managerMemberId: integer('manager_member_id')
      .notNull()
      .references(() => members.id, { onDelete: 'restrict' }),
    onMemberIds: jsonb('on_member_ids').$type<number[]>().notNull(),
    executedBy: integer('executed_by').references(() => users.id, { onDelete: 'set null' }),
    executedByName: text('executed_by_name').notNull(),
    executedAt: timestamp('executed_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check('batch_on_count_positive', sql`${t.onCount} > 0`),
    check('batch_total_positive', sql`${t.totalAmount} > 0`),
  ],
);

// 9. Member Accounts
export const memberAccounts = pgTable('member_accounts', {
  id: serial('id').primaryKey(),
  memberId: integer('member_id')
    .notNull()
    .unique()
    .references(() => members.id, { onDelete: 'restrict' }),
  balance: numeric('balance', { precision: 14, scale: 2 }).notNull().default('0.00'),
  totalDeposited: numeric('total_deposited', { precision: 14, scale: 2 }).notNull().default('0.00'),
  totalMealDeducted: numeric('total_meal_deducted', { precision: 14, scale: 2 })
    .notNull()
    .default('0.00'),
  totalOtherCharges: numeric('total_other_charges', { precision: 14, scale: 2 })
    .notNull()
    .default('0.00'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

// 10. Manager Accounts
export const managerAccounts = pgTable('manager_accounts', {
  id: serial('id').primaryKey(),
  memberId: integer('member_id')
    .notNull()
    .unique()
    .references(() => members.id, { onDelete: 'restrict' }),
  openingBalance: numeric('opening_balance', { precision: 14, scale: 2 })
    .notNull()
    .default('0.00'),
  balance: numeric('balance', { precision: 14, scale: 2 }).notNull().default('0.00'),
  totalMealDeducted: numeric('total_meal_deducted', { precision: 14, scale: 2 })
    .notNull()
    .default('0.00'),
  totalBazarPaid: numeric('total_bazar_paid', { precision: 14, scale: 2 })
    .notNull()
    .default('0.00'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

// 11. Transactions (append-only double-entry financial ledger)
export const transactions = pgTable(
  'transactions',
  {
    id: serial('id').primaryKey(),
    reference: text('reference').notNull().unique(),
    txDate: text('tx_date').notNull(),
    accountType: text('account_type').notNull(), // member | manager
    memberId: integer('member_id')
      .notNull()
      .references(() => members.id, { onDelete: 'restrict' }),
    kind: text('kind').notNull(),
    direction: text('direction').notNull(), // credit | debit
    amount: numeric('amount', { precision: 14, scale: 2 }).notNull(),
    balanceAfter: numeric('balance_after', { precision: 14, scale: 2 }).notNull(),
    method: text('method').notNull().default('Ledger'),
    description: text('description').notNull(),
    relatedBatchId: integer('related_batch_id').references(() => mealDeductionBatches.id, {
      onDelete: 'restrict',
    }),
    reversalOfId: integer('reversal_of_id'),
    createdBy: integer('created_by').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('transactions_date_idx').on(t.txDate),
    index('transactions_member_idx').on(t.memberId),
    check('tx_amount_positive', sql`${t.amount} > 0`),
    check('tx_account_type_enum', sql`${t.accountType} IN ('member', 'manager')`),
    check('tx_direction_enum', sql`${t.direction} IN ('credit', 'debit')`),
  ],
);

// 12. Bazar Entries
export const bazarEntries = pgTable(
  'bazar_entries',
  {
    id: serial('id').primaryKey(),
    purchaseDate: text('purchase_date').notNull(),
    item: text('item').notNull(),
    quantity: numeric('quantity', { precision: 10, scale: 3 }).notNull().default('1.000'),
    unit: text('unit').notNull().default('lot'),
    unitPrice: numeric('unit_price', { precision: 14, scale: 2 }).notNull(),
    total: numeric('total', { precision: 14, scale: 2 }).notNull(),
    purchaserMemberId: integer('purchaser_member_id')
      .notNull()
      .references(() => members.id, { onDelete: 'restrict' }),
    category: text('category').notNull(),
    paidFrom: text('paid_from').notNull().default('Mess Fund'),
    receiptRef: text('receipt_ref'),
    approvalStatus: text('approval_status').notNull().default('approved'),
    createdBy: integer('created_by').references(() => users.id, { onDelete: 'set null' }),
    approvedBy: integer('approved_by').references(() => users.id, { onDelete: 'set null' }),
    approvedAt: timestamp('approved_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('bazar_date_idx').on(t.purchaseDate),
    check('bazar_qty_positive', sql`${t.quantity} > 0`),
    check('bazar_price_non_neg', sql`${t.unitPrice} >= 0`),
    check('bazar_total_positive', sql`${t.total} > 0`),
  ],
);

// 13. Rice Stock (SINGLETON)
export const riceStock = pgTable(
  'rice_stock',
  {
    id: integer('id').primaryKey().default(1),
    openingStockKg: numeric('opening_stock_kg', { precision: 10, scale: 3 })
      .notNull()
      .default('0.000'),
    currentStockKg: numeric('current_stock_kg', { precision: 10, scale: 3 })
      .notNull()
      .default('0.000'),
    totalPurchasedKg: numeric('total_purchased_kg', { precision: 10, scale: 3 })
      .notNull()
      .default('0.000'),
    totalConsumedKg: numeric('total_consumed_kg', { precision: 10, scale: 3 })
      .notNull()
      .default('0.000'),
    updatedBy: integer('updated_by').references(() => users.id, { onDelete: 'set null' }),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [check('rice_stock_singleton', sql`${t.id} = 1`)],
);

// 14. Rice Transactions
export const riceTransactions = pgTable(
  'rice_transactions',
  {
    id: serial('id').primaryKey(),
    txDate: text('tx_date').notNull(),
    type: text('type').notNull(),
    quantityKg: numeric('quantity_kg', { precision: 10, scale: 3 }).notNull(),
    unitPrice: numeric('unit_price', { precision: 14, scale: 2 }).notNull().default('0.00'),
    totalCost: numeric('total_cost', { precision: 14, scale: 2 }).notNull().default('0.00'),
    balanceAfterKg: numeric('balance_after_kg', { precision: 10, scale: 3 }).notNull(),
    memberId: integer('member_id').references(() => members.id, { onDelete: 'set null' }),
    note: text('note').notNull().default(''),
    approvalStatus: text('approval_status').notNull().default('approved'),
    createdBy: integer('created_by').references(() => users.id, { onDelete: 'set null' }),
    approvedBy: integer('approved_by').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('rice_tx_date_idx').on(t.txDate),
    check('rice_tx_type_enum', sql`${t.type} IN ('opening', 'purchase', 'stock_in', 'consumed', 'adjustment')`),
  ],
);

// 15. Notices
export const notices = pgTable(
  'notices',
  {
    id: serial('id').primaryKey(),
    title: text('title').notNull(),
    body: text('body').notNull(),
    noticeDate: text('notice_date').notNull(),
    authorUserId: integer('author_user_id').references(() => users.id, { onDelete: 'set null' }),
    authorName: text('author_name').notNull(),
    priority: text('priority').notNull().default('Normal'),
    pinned: boolean('pinned').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('notices_date_idx').on(t.noticeDate)],
);

// 16. Complaints
export const complaints = pgTable(
  'complaints',
  {
    id: serial('id').primaryKey(),
    title: text('title').notNull(),
    description: text('description').notNull(),
    memberId: integer('member_id')
      .notNull()
      .references(() => members.id, { onDelete: 'restrict' }),
    category: text('category').notNull(),
    complaintDate: text('complaint_date').notNull(),
    status: text('status').notNull().default('Open'),
    resolutionNote: text('resolution_note'),
    resolvedBy: integer('resolved_by').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('complaints_member_idx').on(t.memberId)],
);

// 17. Activity Logs (append-only audit trail — enriched for Phase 4)
export const activityLogs = pgTable(
  'activity_logs',
  {
    id: serial('id').primaryKey(),
    actorUserId: integer('actor_user_id').references(() => users.id, { onDelete: 'set null' }),
    actorName: text('actor_name').notNull(),
    actorRole: text('actor_role').notNull().default('System'),
    action: text('action').notNull(),
    module: text('module').notNull().default('system'),
    entityType: text('entity_type').notNull(),
    entityId: text('entity_id').notNull(),
    summary: text('summary').notNull(),
    previousValue: jsonb('previous_value').$type<Record<string, unknown> | null>(),
    newValue: jsonb('new_value').$type<Record<string, unknown> | null>(),
    metadata: jsonb('metadata').$type<Record<string, unknown>>(),
    ipAddress: text('ip_address'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('activity_logs_created_idx').on(t.createdAt),
    index('activity_logs_module_idx').on(t.module),
    index('activity_logs_action_idx').on(t.action),
    index('activity_logs_actor_idx').on(t.actorUserId),
  ],
);

// 18. Notifications (Phase 4 Notification Center — user-specific, bilingual)
export const notifications = pgTable(
  'notifications',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    category: text('category').notNull(), // meal | financial | system
    type: text('type').notNull(),
    title: text('title').notNull(),
    description: text('description').notNull(),
    titleBn: text('title_bn').notNull().default(''),
    descriptionBn: text('description_bn').notNull().default(''),
    relatedEntityType: text('related_entity_type'),
    relatedEntityId: text('related_entity_id'),
    actionUrl: text('action_url'),
    isRead: boolean('is_read').notNull().default(false),
    readAt: timestamp('read_at', { withTimezone: true }),
    isArchived: boolean('is_archived').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('notifications_user_read_idx').on(t.userId, t.isRead, t.isArchived),
    index('notifications_created_idx').on(t.createdAt),
    check('notifications_category_enum', sql`${t.category} IN ('meal', 'financial', 'system')`),
  ],
);

// 19. Notification Preferences (Phase 4 — ready for future Web Push / FCM)
export const notificationPreferences = pgTable('notification_preferences', {
  userId: integer('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  mealEnabled: boolean('meal_enabled').notNull().default(true),
  financialEnabled: boolean('financial_enabled').notNull().default(true),
  systemEnabled: boolean('system_enabled').notNull().default(true),
  remindersEnabled: boolean('reminders_enabled').notNull().default(true),
  browserPushEnabled: boolean('browser_push_enabled').notNull().default(false),
  fcmToken: text('fcm_token'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

// 20. Monthly Budgets (Phase 4 — one budget record per YYYY-MM)
export const monthlyBudgets = pgTable(
  'monthly_budgets',
  {
    id: serial('id').primaryKey(),
    monthKey: text('month_key').notNull().unique(), // YYYY-MM
    totalBudget: numeric('total_budget', { precision: 14, scale: 2 }).notNull().default('0.00'),
    expectedIncome: numeric('expected_income', { precision: 14, scale: 2 }).notNull().default('0.00'),
    expectedExpenses: numeric('expected_expenses', { precision: 14, scale: 2 }).notNull().default('0.00'),
    notes: text('notes').notNull().default(''),
    createdBy: integer('created_by').references(() => users.id, { onDelete: 'set null' }),
    updatedBy: integer('updated_by').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check('monthly_budgets_total_non_neg', sql`${t.totalBudget} >= 0`),
    check('monthly_budgets_income_non_neg', sql`${t.expectedIncome} >= 0`),
    check('monthly_budgets_expected_non_neg', sql`${t.expectedExpenses} >= 0`),
  ],
);

// 21. Budget Categories (Phase 4 — category allocations per monthly budget)
export const budgetCategories = pgTable(
  'budget_categories',
  {
    id: serial('id').primaryKey(),
    budgetId: integer('budget_id')
      .notNull()
      .references(() => monthlyBudgets.id, { onDelete: 'cascade' }),
    category: text('category').notNull(), // Bazar | Rice | Other Expenses | Maintenance | Emergency Expenses
    allocatedAmount: numeric('allocated_amount', { precision: 14, scale: 2 }).notNull().default('0.00'),
    notes: text('notes').notNull().default(''),
  },
  (t) => [
    uniqueIndex('budget_categories_budget_cat_uq').on(t.budgetId, t.category),
    check(
      'budget_category_enum',
      sql`${t.category} IN ('Bazar', 'Rice', 'Other Expenses', 'Maintenance', 'Emergency Expenses')`,
    ),
    check('budget_category_alloc_non_neg', sql`${t.allocatedAmount} >= 0`),
  ],
);

// 22. Payment Receipts (Phase 4 — immutable confirmed receipts, collision-safe numbering)
export const paymentReceipts = pgTable(
  'payment_receipts',
  {
    id: serial('id').primaryKey(),
    receiptNumber: text('receipt_number').notNull().unique(), // MM-YYYYMM-00001
    transactionId: integer('transaction_id')
      .notNull()
      .unique()
      .references(() => transactions.id, { onDelete: 'restrict' }),
    memberId: integer('member_id')
      .notNull()
      .references(() => members.id, { onDelete: 'restrict' }),
    memberName: text('member_name').notNull(),
    memberEmail: text('member_email').notNull().default(''),
    paymentDate: text('payment_date').notNull(), // YYYY-MM-DD
    amount: numeric('amount', { precision: 14, scale: 2 }).notNull(),
    method: text('method').notNull(),
    transactionReference: text('transaction_reference').notNull(),
    previousBalance: numeric('previous_balance', { precision: 14, scale: 2 }).notNull(),
    newBalance: numeric('new_balance', { precision: 14, scale: 2 }).notNull(),
    previousDue: numeric('previous_due', { precision: 14, scale: 2 }).notNull(),
    remainingDue: numeric('remaining_due', { precision: 14, scale: 2 }).notNull(),
    receivedByUserId: integer('received_by_user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    receivedByName: text('received_by_name').notNull(),
    status: text('status').notNull().default('confirmed'), // confirmed | reversed
    notes: text('notes').notNull().default(''),
    messName: text('mess_name').notNull(),
    messAddress: text('mess_address').notNull().default(''),
    messContact: text('mess_contact').notNull().default(''),
    generatedAt: timestamp('generated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('payment_receipts_member_idx').on(t.memberId),
    index('payment_receipts_date_idx').on(t.paymentDate),
    check('payment_receipts_amount_pos', sql`${t.amount} > 0`),
    check('payment_receipts_status_enum', sql`${t.status} IN ('confirmed', 'reversed')`),
  ],
);
