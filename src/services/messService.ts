/**
 * Service contracts documenting planned Node.js/Express + PostgreSQL/MySQL endpoints
 * for the single-mess MESS MANAGER architecture.
 *
 * Notice the mandatory atomic daily meal rule:
 * - Single ON/OFF status per member per day (no breakfast/lunch/dinner split).
 * - POST /api/v1/meals/daily-deduction requires an idempotency key (deduction_YYYY-MM-DD)
 *   so duplicate deductions are prevented at the database transaction level.
 */

export interface PlannedEndpointSpec {
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  path: string;
  purpose: string;
}

export const PLANNED_API_MODULES = {
  dues: [
    { method: 'GET', path: '/api/v1/dues/summary', purpose: 'Aggregate overdue member balances and monthly due aging' },
    { method: 'POST', path: '/api/v1/dues/reminders', purpose: 'Dispatch payment reminder notifications to members with due balance' },
    { method: 'POST', path: '/api/v1/dues/settlements', purpose: 'Record verified due settlement against the member ledger atomically' },
  ],
  budget: [
    { method: 'GET', path: '/api/v1/budget/monthly/:month', purpose: 'Fetch monthly category budget caps and actual spend' },
    { method: 'PATCH', path: '/api/v1/budget/monthly/:month', purpose: 'Update target allocations for bazar, rice, and fixed utility costs' },
    { method: 'GET', path: '/api/v1/budget/variance', purpose: 'Compute budget-vs-actual variance per category' },
  ],
  receipts: [
    { method: 'GET', path: '/api/v1/receipts', purpose: 'List immutable numbered payment receipts issued for deposits' },
    { method: 'GET', path: '/api/v1/receipts/:receiptNo/pdf', purpose: 'Stream bilingual PDF payment receipt for download or printing' },
    { method: 'POST', path: '/api/v1/receipts/:depositId/verify', purpose: 'Mark bKash/Nagad/Bank deposit receipt as manager-verified' },
  ],
  notifications: [
    { method: 'GET', path: '/api/v1/notifications', purpose: 'Fetch per-user unread and historical alerts (meal window, dues, notices)' },
    { method: 'PATCH', path: '/api/v1/notifications/:id/read', purpose: 'Mark individual notification read across web and Android app' },
    { method: 'POST', path: '/api/v1/notifications/preferences', purpose: 'Save channel preferences (in-app, Android FCM push, SMS)' },
  ],
  activityLog: [
    { method: 'GET', path: '/api/v1/activity-logs', purpose: 'Paginated append-only audit trail across members, meals, and ledger' },
    { method: 'GET', path: '/api/v1/activity-logs/:entityType/:id', purpose: 'Inspect full change history for a single daily deduction or expense' },
  ],
} as const satisfies Record<string, readonly PlannedEndpointSpec[]>;
