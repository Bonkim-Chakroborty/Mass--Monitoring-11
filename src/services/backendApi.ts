import { apiRequest } from './apiClient';
import type { AccountStatus, AppRole, Permission } from '../types/auth';

export interface BackendUser {
  id: number;
  firebaseUid: string | null;
  username: string;
  email: string | null;
  displayName: string;
  phone: string | null;
  address: string | null;
  avatarUrl: string | null;
  role: AppRole;
  roleId: number;
  accountStatus: AccountStatus;
  permissions: Permission[];
  memberId: number | null;
  authMethod: 'session' | 'firebase';
}

export interface AuthStatusResponse {
  hasSuperAdmin: boolean;
  needsSuperAdminSetup: boolean;
  requiresSetupSecret: boolean;
  authProviders: string[];
  timezone: string;
}

export interface AuthLoginResponse {
  token?: string;
  expiresAt?: string;
  user: BackendUser;
  redirectTo: string;
  accountStatus?: AccountStatus;
  message?: string;
  reviewNote?: string | null;
}

export interface RegisterResponse {
  message: string;
  redirectTo: string;
  application: {
    id: number;
    fullName: string;
    email: string;
    requestedRole: 'Member' | 'Manager';
    status: AccountStatus;
  };
}

export interface RegistrationApplicationRow {
  id: number;
  userId: number;
  fullName: string;
  email: string;
  phone: string;
  address: string | null;
  requestedRole: 'Member' | 'Manager';
  status: 'pending' | 'approved' | 'rejected';
  reviewNote: string | null;
  reviewedBy: number | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminApprovalsResponse {
  pendingMembers: RegistrationApplicationRow[];
  pendingManagers: RegistrationApplicationRow[];
  approved: RegistrationApplicationRow[];
  rejected: RegistrationApplicationRow[];
}

export const backendApi = {
  getAuthStatus: () =>
    apiRequest<AuthStatusResponse>('/api/auth/status', { skipAuth: true }),

  setupSuperAdmin: (payload: {
    fullName: string;
    email: string;
    phone?: string;
    password: string;
    confirmPassword: string;
    setupSecret?: string;
  }) =>
    apiRequest<AuthLoginResponse>('/api/auth/super-admin/setup', {
      method: 'POST',
      body: payload,
      skipAuth: true,
    }),

  loginSuperAdmin: (payload: { email: string; password: string }) =>
    apiRequest<AuthLoginResponse>('/api/auth/super-admin/login', {
      method: 'POST',
      body: payload,
      skipAuth: true,
    }),

  login: (payload: { email: string; password: string }) =>
    apiRequest<AuthLoginResponse>('/api/auth/login', {
      method: 'POST',
      body: payload,
      skipAuth: true,
    }),

  register: (payload: {
    fullName: string;
    email: string;
    phone: string;
    address: string;
    requestedRole: 'Member' | 'Manager';
    password: string;
    confirmPassword: string;
  }) =>
    apiRequest<RegisterResponse>('/api/auth/register', {
      method: 'POST',
      body: payload,
      skipAuth: true,
    }),

  logout: () => apiRequest<{ ok: boolean; message?: string }>('/api/auth/logout', { method: 'POST' }),

  me: () => apiRequest<{ user: BackendUser; redirectTo: string }>('/api/auth/me'),

  changePassword: (payload: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }) =>
    apiRequest<{ ok: boolean; message: string }>('/api/auth/change-password', {
      method: 'POST',
      body: payload,
    }),

  requestPasswordReset: (email: string) =>
    apiRequest<{ ok: boolean; message: string; resetTokenPreview?: string }>(
      '/api/auth/forgot-password',
      {
        method: 'POST',
        body: { email },
        skipAuth: true,
      },
    ),

  confirmPasswordReset: (payload: {
    token: string;
    newPassword: string;
    confirmPassword: string;
  }) =>
    apiRequest<{ ok: boolean; message: string }>('/api/auth/reset-password', {
      method: 'POST',
      body: payload,
      skipAuth: true,
    }),

  // Super Admin Approval Center
  getPendingCount: () =>
    apiRequest<{ pendingCount: number }>('/api/auth/admin/pending-count'),

  getApprovals: () => apiRequest<AdminApprovalsResponse>('/api/auth/admin/approvals'),

  approveApplication: (
    id: number,
    payload: { note?: string; grantRole?: 'Member' | 'Manager' | 'Assistant Manager' } = {},
  ) =>
    apiRequest<{ ok: boolean; application: RegistrationApplicationRow }>(
      `/api/auth/admin/approvals/${id}/approve`,
      { method: 'POST', body: payload },
    ),

  rejectApplication: (id: number, payload: { note?: string } = {}) =>
    apiRequest<{ ok: boolean; application: RegistrationApplicationRow }>(
      `/api/auth/admin/approvals/${id}/reject`,
      { method: 'POST', body: payload },
    ),

  getBootstrap: () => apiRequest<Record<string, unknown>>('/api/bootstrap'),

  // Member personal self-service APIs (strictly scoped server-side)
  getMyMealsToday: () =>
    apiRequest<{
      date: string;
      time: string;
      timezone: string;
      windowOpen: boolean;
      finalized: boolean;
      mealSettings: {
        fixedMealRate: string;
        openingTime: string;
        closingTime: string;
        allowManagerOverride: boolean;
      };
      meals: Array<{
        id: number;
        mealDate: string;
        memberId: number;
        status: 'ON' | 'OFF';
        locked: boolean;
        note: string | null;
      }>;
    }>('/api/meals/today'),

  getMyMealHistory: () =>
    apiRequest<{
      meals: Array<{
        id: number;
        mealDate: string;
        memberId: number;
        status: 'ON' | 'OFF';
        locked: boolean;
        note: string | null;
        updatedAt: string;
      }>;
    }>('/api/meals/history'),

  getMyAccounts: () =>
    apiRequest<{
      memberAccounts: Array<{
        memberId: number;
        balance: string;
        totalDeposited: string;
        totalMealDeducted: string;
        totalOtherCharges: string;
      }>;
    }>('/api/accounts'),

  getMyTransactions: () =>
    apiRequest<{
      transactions: Array<{
        id: number;
        txDate: string;
        type: string;
        direction: 'credit' | 'debit';
        amount: string;
        balanceBefore: string;
        balanceAfter: string;
        reference: string;
        description: string;
        createdAt: string;
      }>;
    }>('/api/transactions'),

  getNotices: () =>
    apiRequest<{
      notices: Array<{
        id: number;
        title: string;
        body: string;
        category: string;
        pinned: boolean;
        publishDate: string;
        authorName: string;
      }>;
    }>('/api/notices'),

  getMyComplaints: () =>
    apiRequest<{
      complaints: Array<{
        id: number;
        title: string;
        description: string;
        category: string;
        complaintDate: string;
        status: 'Open' | 'In Review' | 'Resolved';
        resolutionNote: string | null;
      }>;
    }>('/api/complaints'),

  submitComplaint: (payload: {
    title: string;
    description: string;
    category: string;
    complaintDate?: string;
  }) =>
    apiRequest<{
      complaint: {
        id: number;
        title: string;
        description: string;
        category: string;
        complaintDate: string;
        status: 'Open' | 'In Review' | 'Resolved';
      };
    }>('/api/complaints', { method: 'POST', body: payload }),

  // Super Admin Role & Permission Management
  getAdminUsers: () =>
    apiRequest<{
      users: Array<{
        id: number;
        email: string | null;
        displayName: string;
        phone: string;
        roleId: number;
        roleName: AppRole;
        accountStatus: AccountStatus;
        isActive: boolean;
        createdAt: string;
        permissions: Permission[];
      }>;
    }>('/api/auth/users'),

  getAdminPermissions: () =>
    apiRequest<{
      permissions: Array<{
        id: number;
        key: Permission;
        module: string;
        description: string;
      }>;
    }>('/api/auth/permissions'),

  updateUserRole: (userId: number, roleName: 'Manager' | 'Assistant Manager' | 'Member') =>
    apiRequest<{ ok: boolean; userId: number; roleName: AppRole }>(
      `/api/auth/users/${userId}/role`,
      { method: 'PUT', body: { roleName } },
    ),

  updateUserPermissions: (
    userId: number,
    grants: Array<{ key: Permission; granted: boolean }>,
  ) =>
    apiRequest<{ ok: boolean }>(`/api/auth/users/${userId}/permissions`, {
      method: 'PUT',
      body: { grants },
    }),

  updateUserStatus: (userId: number, isActive: boolean) =>
    apiRequest<{ ok: boolean }>(`/api/auth/users/${userId}/status`, {
      method: 'PUT',
      body: { isActive },
    }),

  getMembers: () => apiRequest<{ members: unknown[] }>('/api/members'),

  createMember: (payload: {
    name: string;
    phone: string;
    email?: string;
    roleName: AppRole;
    joinDate?: string;
  }) => apiRequest('/api/members', { method: 'POST', body: payload }),

  approveMember: (id: number) =>
    apiRequest(`/api/members/${id}/approve`, { method: 'POST' }),

  setMealStatus: (payload: {
    date?: string;
    memberId?: number;
    status: 'ON' | 'OFF';
    note?: string;
    overrideReason?: string;
  }) => apiRequest('/api/meals/status', { method: 'POST', body: payload }),

  finalizeMeals: (payload: { date?: string; managerMemberId?: number }) =>
    apiRequest('/api/meals/finalize', {
      method: 'POST',
      body: payload,
      idempotencyKey: payload.date ? `deduction_${payload.date}` : undefined,
    }),

  recordPayment: (payload: {
    memberId: number;
    amount: number;
    date?: string;
    method: 'Cash' | 'bKash' | 'Nagad' | 'Bank';
    note?: string;
    idempotencyKey?: string;
  }) =>
    apiRequest('/api/payments', {
      method: 'POST',
      body: payload,
      idempotencyKey: payload.idempotencyKey,
    }),

  reverseTransaction: (id: number, reason: string) =>
    apiRequest(`/api/transactions/${id}/reverse`, {
      method: 'POST',
      body: { reason },
    }),

  createBazar: (payload: {
    purchaseDate?: string;
    item: string;
    quantity: number;
    unit: string;
    unitPrice: number;
    purchaserMemberId: number;
    category: string;
    paidFrom: 'Mess Fund' | 'Personal';
    receiptRef?: string;
  }) => apiRequest('/api/bazar', { method: 'POST', body: payload }),

  createRiceTx: (payload: {
    txDate?: string;
    type: 'opening' | 'purchase' | 'stock_in' | 'consumed' | 'adjustment';
    quantityKg: number;
    unitPrice?: number;
    memberId?: number | null;
    note?: string;
    allowNegativeAdjustment?: boolean;
  }) => apiRequest('/api/rice', { method: 'POST', body: payload }),

  getActivityLogs: () => apiRequest<{ logs: unknown[] }>('/api/activity-logs'),
  getMonthlyReport: () => apiRequest('/api/reports/monthly'),
};
