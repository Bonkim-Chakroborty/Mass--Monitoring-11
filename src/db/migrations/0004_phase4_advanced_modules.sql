-- Phase 4: Advanced Management System Migration
-- Additive, idempotent PostgreSQL migration (matches src/db/schema.ts)
-- Preserves all existing Phase 1-3 tables and data.

ALTER TABLE mess_settings
  ADD COLUMN IF NOT EXISTS contact_phone TEXT NOT NULL DEFAULT '';

ALTER TABLE activity_logs
  ADD COLUMN IF NOT EXISTS actor_role TEXT NOT NULL DEFAULT 'System',
  ADD COLUMN IF NOT EXISTS module TEXT NOT NULL DEFAULT 'system',
  ADD COLUMN IF NOT EXISTS previous_value JSONB,
  ADD COLUMN IF NOT EXISTS new_value JSONB;

CREATE INDEX IF NOT EXISTS activity_logs_module_idx ON activity_logs (module);
CREATE INDEX IF NOT EXISTS activity_logs_action_idx ON activity_logs (action);
CREATE INDEX IF NOT EXISTS activity_logs_actor_idx ON activity_logs (actor_user_id);

CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category TEXT NOT NULL CHECK (category IN ('meal', 'financial', 'system')),
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  title_bn TEXT NOT NULL DEFAULT '',
  description_bn TEXT NOT NULL DEFAULT '',
  related_entity_type TEXT,
  related_entity_id TEXT,
  action_url TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  read_at TIMESTAMPTZ,
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS notifications_user_read_idx ON notifications (user_id, is_read, is_archived);
CREATE INDEX IF NOT EXISTS notifications_created_idx ON notifications (created_at);

CREATE TABLE IF NOT EXISTS notification_preferences (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  meal_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  financial_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  system_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  reminders_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  browser_push_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  fcm_token TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS monthly_budgets (
  id SERIAL PRIMARY KEY,
  month_key TEXT NOT NULL UNIQUE,
  total_budget NUMERIC(14,2) NOT NULL DEFAULT 0.00 CHECK (total_budget >= 0),
  expected_income NUMERIC(14,2) NOT NULL DEFAULT 0.00 CHECK (expected_income >= 0),
  expected_expenses NUMERIC(14,2) NOT NULL DEFAULT 0.00 CHECK (expected_expenses >= 0),
  notes TEXT NOT NULL DEFAULT '',
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS budget_categories (
  id SERIAL PRIMARY KEY,
  budget_id INTEGER NOT NULL REFERENCES monthly_budgets(id) ON DELETE CASCADE,
  category TEXT NOT NULL CHECK (category IN ('Bazar', 'Rice', 'Other Expenses', 'Maintenance', 'Emergency Expenses')),
  allocated_amount NUMERIC(14,2) NOT NULL DEFAULT 0.00 CHECK (allocated_amount >= 0),
  notes TEXT NOT NULL DEFAULT '',
  UNIQUE (budget_id, category)
);

CREATE TABLE IF NOT EXISTS payment_receipts (
  id SERIAL PRIMARY KEY,
  receipt_number TEXT NOT NULL UNIQUE,
  transaction_id INTEGER NOT NULL UNIQUE REFERENCES transactions(id) ON DELETE RESTRICT,
  member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE RESTRICT,
  member_name TEXT NOT NULL,
  member_email TEXT NOT NULL DEFAULT '',
  payment_date TEXT NOT NULL,
  amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  method TEXT NOT NULL,
  transaction_reference TEXT NOT NULL,
  previous_balance NUMERIC(14,2) NOT NULL,
  new_balance NUMERIC(14,2) NOT NULL,
  previous_due NUMERIC(14,2) NOT NULL,
  remaining_due NUMERIC(14,2) NOT NULL,
  received_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  received_by_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'reversed')),
  notes TEXT NOT NULL DEFAULT '',
  mess_name TEXT NOT NULL,
  mess_address TEXT NOT NULL DEFAULT '',
  mess_contact TEXT NOT NULL DEFAULT '',
  generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS payment_receipts_member_idx ON payment_receipts (member_id);
CREATE INDEX IF NOT EXISTS payment_receipts_date_idx ON payment_receipts (payment_date);
