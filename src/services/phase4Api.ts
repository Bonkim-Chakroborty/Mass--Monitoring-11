import { API_BASE_URL, apiRequest, fetchAuthenticatedBlob, triggerBlobDownload } from './apiClient';

// ============================================================
// SHARED PHASE 4 TYPES
// ============================================================
export type NotificationCategory = 'meal' | 'financial' | 'system';

export interface NotificationItem {
  id: number;
  userId: number;
  category: NotificationCategory;
  type: string;
  title: string;
  description: string;
  titleBn: string;
  descriptionBn: string;
  isRead: boolean;
  readAt: string | null;
  isArchived: boolean;
  relatedEntityType: string | null;
  relatedEntityId: string | null;
  actionUrl: string | null;
  createdAt: string;
}

export interface NotificationPreferences {
  mealEnabled: boolean;
  financialEnabled: boolean;
  systemEnabled: boolean;
  remindersEnabled: boolean;
  emailEnabled: boolean;
  pushEnabled: boolean;
  smsEnabled: boolean;
  pushProviderConfigured?: boolean;
}

export interface DueOverviewResponse {
  monthKey: string;
  scopedToSelf: boolean;
  totalMessDue: string;
  totalMemberDue: string;
  totalPaid: string;
  totalCharged: string;
  partiallyPaidAmount: string;
  unpaidAmount: string;
  paidCount: number;
  partialCount: number;
  unpaidCount: number;
  memberCount: number;
}

export interface MemberDueRow {
  memberId: number;
  memberName: string;
  email: string;
  phone: string;
  roleName: string;
  memberStatus: string;
  previousDue: string;
  newCharges: string;
  paymentsThisMonth: string;
  totalCharged: string;
  totalPaid: string;
  currentDue: string;
  advanceCredit: string;
  accountBalance: string;
  lastPaymentDate: string | null;
  status: 'Paid' | 'Partially Paid' | 'Unpaid';
}

export interface DuePaymentHistoryRow {
  id: number;
  reference: string;
  txDate: string;
  memberId: number;
  memberName: string;
  amount: string;
  method: string;
  description: string;
  balanceAfter: string;
  receiptId: number | null;
  receiptNumber: string | null;
  createdAt: string;
}

export interface PaymentReceiptRow {
  id: number;
  receiptNumber: string;
  transactionId: number;
  memberId: number;
  memberName: string;
  memberEmail: string;
  paymentDate: string;
  amount: string;
  method: string;
  transactionReference: string;
  previousDue: string;
  remainingDue: string;
  status: string;
  receivedByUserId: number | null;
  receivedByName: string;
  notes: string;
  messName: string;
  messAddress: string;
  messContact: string;
  createdAt: string;
}

export interface ActivityLogRow {
  id: number;
  actorUserId: number | null;
  actorName: string;
  actorRole: string;
  module: string;
  action: string;
  entityType: string;
  entityId: string | null;
  summary: string;
  previousValue: Record<string, unknown> | null;
  newValue: Record<string, unknown> | null;
  ipAddress: string | null;
  createdAt: string;
}

export type BudgetCategoryName =
  | 'Bazar'
  | 'Rice'
  | 'Other Expenses'
  | 'Maintenance'
  | 'Emergency Expenses';

export interface BudgetCategoryMetric {
  category: BudgetCategoryName;
  allocatedAmount: string;
  actualAmount: string;
  remainingAmount: string;
  usagePct: number;
  alertLevel: 'ok' | 'warning' | 'overspent';
  notes: string;
  previousMonthActual: string;
}

export interface MonthlyBudgetRow {
  id: number;
  monthKey: string;
  totalBudget: string;
  expectedIncome: string;
  expectedExpenses: string;
  actualExpenses: string;
  remainingBudget: string;
  usagePct: number;
  alertLevel: 'ok' | 'warning' | 'overspent';
  previousMonthKey: string;
  previousMonthActualExpenses: string;
  dailyMealDeductionReference: string;
  dailyMealBatchCount: number;
  notes: string;
  categories: BudgetCategoryMetric[];
  updatedAt: string;
}

export interface BudgetListResponse {
  budgets: MonthlyBudgetRow[];
  currentMonthKey: string;
  currentMonthActuals: {
    totalActualExpenses: string;
    dailyMealDeductionReference: string;
    categories: Array<{ category: BudgetCategoryName; actualAmount: string }>;
  };
}

// ============================================================
// API CLIENT
// ============================================================
export const phase4Api = {
  // 1. Notifications
  listNotifications: (params?: {
    category?: 'all' | NotificationCategory;
    unreadOnly?: boolean;
    includeArchived?: boolean;
    limit?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.category && params.category !== 'all') qs.set('category', params.category);
    if (params?.unreadOnly) qs.set('unreadOnly', 'true');
    if (params?.includeArchived) qs.set('includeArchived', 'true');
    if (params?.limit) qs.set('limit', String(params.limit));
    const q = qs.toString();
    return apiRequest<{
      notifications: NotificationItem[];
      unreadCount: number;
      total: number;
    }>(`/api/v1/notifications${q ? `?${q}` : ''}`);
  },

  markNotificationRead: (id: number, isRead = true) =>
    apiRequest<{ notification: NotificationItem }>(`/api/v1/notifications/${id}/read`, {
      method: 'PATCH',
      body: { isRead },
    }),

  markAllNotificationsRead: () =>
    apiRequest<{ ok: boolean; markedCount: number }>('/api/v1/notifications/read-all', {
      method: 'POST',
    }),

  archiveNotification: (id: number, isArchived = true) =>
    apiRequest<{ notification: NotificationItem }>(`/api/v1/notifications/${id}/archive`, {
      method: 'PATCH',
      body: { isArchived },
    }),

  deleteNotification: (id: number) =>
    apiRequest<{ ok: boolean }>(`/api/v1/notifications/${id}`, {
      method: 'DELETE',
    }),

  getNotificationPreferences: () =>
    apiRequest<{
      preferences: NotificationPreferences;
      externalPushConfigured: boolean;
    }>('/api/v1/notifications/preferences'),

  updateNotificationPreferences: (payload: Partial<NotificationPreferences>) =>
    apiRequest<{ preferences: NotificationPreferences }>('/api/v1/notifications/preferences', {
      method: 'PATCH',
      body: payload,
    }),

  subscribeNotificationsStream: (onEvent: (data: NotificationItem) => void): (() => void) => {
    let es: EventSource | null = null;
    try {
      es = new EventSource(`${API_BASE_URL}/api/v1/notifications/stream`, {
        withCredentials: true,
      });
      es.onmessage = (ev) => {
        try {
          const parsed = JSON.parse(ev.data) as NotificationItem & { event?: string };
          if (parsed && typeof parsed.id === 'number') {
            onEvent(parsed);
          }
        } catch {
          // Ignore keepalive or non-JSON frames
        }
      };
      es.addEventListener('notification', (ev) => {
        try {
          const parsed = JSON.parse((ev as MessageEvent<string>).data) as NotificationItem;
          if (parsed && typeof parsed.id === 'number') {
            onEvent(parsed);
          }
        } catch {
          // Ignore malformed event
        }
      });
    } catch {
      // Fallback gracefully when SSE isn't available
    }
    return () => {
      es?.close();
    };
  },

  // 2. Due Management
  getDueOverview: (month?: string) => {
    const qs = month ? `?month=${encodeURIComponent(month)}` : '';
    return apiRequest<DueOverviewResponse>(`/api/v1/due/overview${qs}`);
  },

  getDueMembers: (params?: { month?: string; search?: string; status?: string }) => {
    const qs = new URLSearchParams();
    if (params?.month) qs.set('month', params.month);
    if (params?.search) qs.set('search', params.search);
    if (params?.status && params.status !== 'All') qs.set('status', params.status);
    const q = qs.toString();
    return apiRequest<{ monthKey: string; members: MemberDueRow[] }>(
      `/api/v1/due/members${q ? `?${q}` : ''}`,
    );
  },

  getDueMemberDetail: (memberId: number, month?: string) => {
    const qs = month ? `?month=${encodeURIComponent(month)}` : '';
    return apiRequest<{
      monthKey: string;
      due: MemberDueRow;
      transactions: Array<{
        id: number;
        reference: string;
        txDate: string;
        kind: string;
        direction: string;
        amount: string;
        balanceAfter: string;
        method: string;
        description: string;
      }>;
      receipts: PaymentReceiptRow[];
    }>(`/api/v1/due/members/${memberId}${qs}`);
  },

  getDueHistory: (memberId?: number) => {
    const qs = memberId ? `?memberId=${memberId}` : '';
    return apiRequest<{ payments: DuePaymentHistoryRow[] }>(`/api/v1/due/history${qs}`);
  },

  recordDuePayment: (payload: {
    memberId: number;
    amount: number;
    paymentDate?: string;
    method: 'Cash' | 'bKash' | 'Nagad' | 'Bank';
    reference?: string;
    notes?: string;
    idempotencyKey?: string;
  }) =>
    apiRequest<{
      transaction: { id: number; reference: string; amount: string };
      account: { balance: string };
      receipt: PaymentReceiptRow;
    }>('/api/v1/due/payments', {
      method: 'POST',
      body: payload,
      idempotencyKey: payload.idempotencyKey,
    }),

  sendDueReminders: (payload: { memberIds?: number[]; month?: string }) =>
    apiRequest<{ ok: boolean; sentCount: number }>('/api/v1/due/reminders', {
      method: 'POST',
      body: payload,
    }),

  // 3. Activity Logs
  listActivityLogs: (params?: {
    dateFrom?: string;
    dateTo?: string;
    role?: string;
    module?: string;
    action?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.dateFrom) qs.set('dateFrom', params.dateFrom);
    if (params?.dateTo) qs.set('dateTo', params.dateTo);
    if (params?.role && params.role !== 'All') qs.set('role', params.role);
    if (params?.module && params.module !== 'All') qs.set('module', params.module);
    if (params?.action) qs.set('action', params.action);
    if (params?.search) qs.set('search', params.search);
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    const q = qs.toString();
    return apiRequest<{
      logs: ActivityLogRow[];
      total: number;
      page: number;
      limit: number;
      scope: 'global' | 'management' | 'self';
    }>(`/api/v1/activity-logs${q ? `?${q}` : ''}`);
  },

  exportActivityLogsCsv: async (params?: {
    dateFrom?: string;
    dateTo?: string;
    role?: string;
    module?: string;
    action?: string;
  }) => {
    const qs = new URLSearchParams();
    if (params?.dateFrom) qs.set('dateFrom', params.dateFrom);
    if (params?.dateTo) qs.set('dateTo', params.dateTo);
    if (params?.role && params.role !== 'All') qs.set('role', params.role);
    if (params?.module && params.module !== 'All') qs.set('module', params.module);
    if (params?.action) qs.set('action', params.action);
    const q = qs.toString();
    const { blob, filename } = await fetchAuthenticatedBlob(
      `/api/v1/activity-logs/export${q ? `?${q}` : ''}`,
    );
    triggerBlobDownload(blob, filename || `mess-activity-logs.csv`);
  },

  // 4. Monthly Budget
  listBudgets: () => apiRequest<BudgetListResponse>('/api/v1/budgets'),

  getBudget: (idOrMonth: string | number) =>
    apiRequest<{ budget: MonthlyBudgetRow }>(`/api/v1/budgets/${idOrMonth}`),

  createBudget: (payload: {
    monthKey: string;
    expectedIncome: number;
    expectedExpenses: number;
    notes?: string;
    categories: Array<{ category: BudgetCategoryName; allocatedAmount: number; notes?: string }>;
  }) =>
    apiRequest<{ budget: MonthlyBudgetRow }>('/api/v1/budgets', {
      method: 'POST',
      body: payload,
    }),

  updateBudget: (
    id: number,
    payload: {
      monthKey: string;
      expectedIncome: number;
      expectedExpenses: number;
      notes?: string;
      categories: Array<{ category: BudgetCategoryName; allocatedAmount: number; notes?: string }>;
    },
  ) =>
    apiRequest<{ budget: MonthlyBudgetRow }>(`/api/v1/budgets/${id}`, {
      method: 'PUT',
      body: payload,
    }),

  // 5. Payment Receipts
  listReceipts: (params?: {
    search?: string;
    dateFrom?: string;
    dateTo?: string;
    memberId?: number;
    status?: string;
    page?: number;
    limit?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.dateFrom) qs.set('dateFrom', params.dateFrom);
    if (params?.dateTo) qs.set('dateTo', params.dateTo);
    if (params?.memberId) qs.set('memberId', String(params.memberId));
    if (params?.status && params.status !== 'All') qs.set('status', params.status);
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    const q = qs.toString();
    return apiRequest<{
      receipts: PaymentReceiptRow[];
      total: number;
      page: number;
      limit: number;
    }>(`/api/v1/receipts${q ? `?${q}` : ''}`);
  },

  verifyReceipt: (receiptNumber: string) =>
    apiRequest<{
      valid: boolean;
      receiptNumber: string;
      receipt?: PaymentReceiptRow;
    }>(`/api/v1/receipts/verify/${encodeURIComponent(receiptNumber.trim())}`),

  downloadReceiptPdf: async (receiptId: number, receiptNumber: string) => {
    const { blob, filename } = await fetchAuthenticatedBlob(`/api/v1/receipts/${receiptId}/pdf`);
    triggerBlobDownload(blob, filename || `receipt-${receiptNumber}.pdf`);
  },
};
