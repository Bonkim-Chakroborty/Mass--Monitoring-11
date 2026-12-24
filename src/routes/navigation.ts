import type { AppRole, Permission } from '../types/auth';

export interface RoleNavItem {
  id: string;
  path: string;
  labelKey:
    | 'adminDashboard'
    | 'dashboard'
    | 'members'
    | 'approvals'
    | 'rolePermissions'
    | 'meals'
    | 'money'
    | 'bazar'
    | 'rice'
    | 'dues'
    | 'budget'
    | 'receipts'
    | 'noticesComplaints'
    | 'notifications'
    | 'reports'
    | 'activityLog'
    | 'systemSettings'
    | 'settings'
    | 'myDashboard'
    | 'myMeal'
    | 'myAccount'
    | 'mealHistory'
    | 'paymentsReceipts'
    | 'notices'
    | 'complaints'
    | 'myProfile';
  icon:
    | 'dashboard'
    | 'members'
    | 'approvals'
    | 'roles'
    | 'meals'
    | 'money'
    | 'bazar'
    | 'rice'
    | 'dues'
    | 'budget'
    | 'receipts'
    | 'noticesComplaints'
    | 'notices'
    | 'complaints'
    | 'notifications'
    | 'reports'
    | 'activityLog'
    | 'profile'
    | 'settings'
    | 'account'
    | 'history';
  group: 'primary' | 'utility';
  /** Optional permission requirement (for Manager / Assistant Manager dynamic items) */
  requiredAnyPermission?: readonly Permission[];
  badgeType?: 'approvals' | 'complaints' | 'notifications';
}

// ============================================================
// 1. MEMBER — STRICTLY PERSONAL NAVIGATION ONLY (10 links + Logout)
// ============================================================
export const MEMBER_NAV_ITEMS: readonly RoleNavItem[] = [
  { id: 'member-dashboard', path: '/member/dashboard', labelKey: 'myDashboard', icon: 'dashboard', group: 'primary' },
  { id: 'member-meal', path: '/member/my-meal', labelKey: 'myMeal', icon: 'meals', group: 'primary' },
  { id: 'member-account', path: '/member/my-account', labelKey: 'myAccount', icon: 'account', group: 'primary' },
  { id: 'member-history', path: '/member/meal-history', labelKey: 'mealHistory', icon: 'history', group: 'primary' },
  { id: 'member-payments', path: '/member/payments', labelKey: 'paymentsReceipts', icon: 'receipts', group: 'primary' },
  { id: 'member-notices', path: '/member/notices', labelKey: 'notices', icon: 'notices', group: 'primary' },
  { id: 'member-notifications', path: '/member/notifications', labelKey: 'notifications', icon: 'notifications', group: 'primary', badgeType: 'notifications' },
  { id: 'member-complaints', path: '/member/complaints', labelKey: 'complaints', icon: 'complaints', group: 'primary' },
  { id: 'member-profile', path: '/member/profile', labelKey: 'myProfile', icon: 'profile', group: 'utility' },
  { id: 'member-settings', path: '/member/settings', labelKey: 'settings', icon: 'settings', group: 'utility' },
];

// ============================================================
// 2. MANAGER — AUTHORIZED MESS MANAGEMENT ONLY
// (No Approval Center, No Roles & Permissions, No System Settings)
// ============================================================
export const MANAGER_NAV_ITEMS: readonly RoleNavItem[] = [
  { id: 'mgr-dashboard', path: '/manager/dashboard', labelKey: 'dashboard', icon: 'dashboard', group: 'primary' },
  { id: 'mgr-meals', path: '/meals', labelKey: 'meals', icon: 'meals', group: 'primary', requiredAnyPermission: ['meals:execute_deduction', 'meals:override_lock', 'meals:configure_window'] },
  { id: 'mgr-money', path: '/money', labelKey: 'money', icon: 'money', group: 'primary', requiredAnyPermission: ['money:manage_deposits'] },
  { id: 'mgr-bazar', path: '/bazar', labelKey: 'bazar', icon: 'bazar', group: 'primary', requiredAnyPermission: ['bazar:manage'] },
  { id: 'mgr-rice', path: '/rice', labelKey: 'rice', icon: 'rice', group: 'primary', requiredAnyPermission: ['rice:manage'] },
  { id: 'mgr-dues', path: '/dues', labelKey: 'dues', icon: 'dues', group: 'primary', requiredAnyPermission: ['money:manage_deposits', 'dues:view'] },
  { id: 'mgr-receipts', path: '/receipts', labelKey: 'receipts', icon: 'receipts', group: 'primary', requiredAnyPermission: ['money:manage_deposits', 'receipts:view'] },
  { id: 'mgr-notices', path: '/notices-complaints', labelKey: 'noticesComplaints', icon: 'noticesComplaints', group: 'primary', badgeType: 'complaints', requiredAnyPermission: ['notices:publish', 'complaints:resolve'] },
  { id: 'mgr-notifications', path: '/notifications', labelKey: 'notifications', icon: 'notifications', group: 'primary', badgeType: 'notifications' },
  { id: 'mgr-reports', path: '/reports', labelKey: 'reports', icon: 'reports', group: 'primary', requiredAnyPermission: ['reports:export'] },
  { id: 'mgr-profile', path: '/member/profile', labelKey: 'myProfile', icon: 'profile', group: 'utility' },
  { id: 'mgr-settings', path: '/member/settings', labelKey: 'settings', icon: 'settings', group: 'utility' },
];

// ============================================================
// 3. ASSISTANT MANAGER — ONLY EXPLICITLY ASSIGNED MODULES
// ============================================================
export const ASSISTANT_NAV_ITEMS: readonly RoleNavItem[] = [
  { id: 'asst-dashboard', path: '/assistant/dashboard', labelKey: 'dashboard', icon: 'dashboard', group: 'primary' },
  { id: 'asst-my-meal', path: '/member/my-meal', labelKey: 'myMeal', icon: 'meals', group: 'primary' },
  { id: 'asst-members', path: '/members', labelKey: 'members', icon: 'members', group: 'primary', requiredAnyPermission: ['members:manage'] },
  { id: 'asst-meals', path: '/meals', labelKey: 'meals', icon: 'meals', group: 'primary', requiredAnyPermission: ['meals:execute_deduction', 'meals:override_lock', 'meals:configure_window'] },
  { id: 'asst-money', path: '/money', labelKey: 'money', icon: 'money', group: 'primary', requiredAnyPermission: ['money:manage_deposits'] },
  { id: 'asst-bazar', path: '/bazar', labelKey: 'bazar', icon: 'bazar', group: 'primary', requiredAnyPermission: ['bazar:manage'] },
  { id: 'asst-rice', path: '/rice', labelKey: 'rice', icon: 'rice', group: 'primary', requiredAnyPermission: ['rice:manage'] },
  { id: 'asst-budget', path: '/budget', labelKey: 'budget', icon: 'budget', group: 'primary', requiredAnyPermission: ['budget:manage'] },
  { id: 'asst-receipts', path: '/receipts', labelKey: 'receipts', icon: 'receipts', group: 'primary', requiredAnyPermission: ['money:manage_deposits'] },
  { id: 'asst-notices-mgmt', path: '/notices-complaints', labelKey: 'noticesComplaints', icon: 'noticesComplaints', group: 'primary', requiredAnyPermission: ['notices:publish', 'complaints:resolve'] },
  { id: 'asst-notices-read', path: '/member/notices', labelKey: 'notices', icon: 'notices', group: 'primary' },
  { id: 'asst-notifications', path: '/member/notifications', labelKey: 'notifications', icon: 'notifications', group: 'primary', badgeType: 'notifications' },
  { id: 'asst-reports', path: '/reports', labelKey: 'reports', icon: 'reports', group: 'primary', requiredAnyPermission: ['reports:export'] },
  { id: 'asst-activity', path: '/activity-log', labelKey: 'activityLog', icon: 'activityLog', group: 'primary', requiredAnyPermission: ['activity:view'] },
  { id: 'asst-profile', path: '/member/profile', labelKey: 'myProfile', icon: 'profile', group: 'utility' },
  { id: 'asst-settings', path: '/member/settings', labelKey: 'settings', icon: 'settings', group: 'utility' },
];

// ============================================================
// 4. SUPER ADMIN — FULL SYSTEM ADMINISTRATION
// ============================================================
export const SUPER_ADMIN_NAV_ITEMS: readonly RoleNavItem[] = [
  { id: 'sa-dashboard', path: '/admin/dashboard', labelKey: 'adminDashboard', icon: 'dashboard', group: 'primary' },
  { id: 'sa-members', path: '/members', labelKey: 'members', icon: 'members', group: 'primary' },
  { id: 'sa-approvals', path: '/admin/approvals', labelKey: 'approvals', icon: 'approvals', group: 'primary', badgeType: 'approvals' },
  { id: 'sa-roles', path: '/admin/roles', labelKey: 'rolePermissions', icon: 'roles', group: 'primary' },
  { id: 'sa-meals', path: '/meals', labelKey: 'meals', icon: 'meals', group: 'primary' },
  { id: 'sa-money', path: '/money', labelKey: 'money', icon: 'money', group: 'primary' },
  { id: 'sa-bazar', path: '/bazar', labelKey: 'bazar', icon: 'bazar', group: 'primary' },
  { id: 'sa-rice', path: '/rice', labelKey: 'rice', icon: 'rice', group: 'primary' },
  { id: 'sa-dues', path: '/dues', labelKey: 'dues', icon: 'dues', group: 'primary' },
  { id: 'sa-budget', path: '/budget', labelKey: 'budget', icon: 'budget', group: 'primary' },
  { id: 'sa-receipts', path: '/receipts', labelKey: 'receipts', icon: 'receipts', group: 'primary' },
  { id: 'sa-notices', path: '/notices-complaints', labelKey: 'noticesComplaints', icon: 'noticesComplaints', group: 'primary', badgeType: 'complaints' },
  { id: 'sa-notifications', path: '/notifications', labelKey: 'notifications', icon: 'notifications', group: 'primary', badgeType: 'notifications' },
  { id: 'sa-reports', path: '/reports', labelKey: 'reports', icon: 'reports', group: 'primary' },
  { id: 'sa-activity', path: '/activity-log', labelKey: 'activityLog', icon: 'activityLog', group: 'primary' },
  { id: 'sa-settings', path: '/settings', labelKey: 'systemSettings', icon: 'settings', group: 'utility' },
];

export function getNavItemsForRole(
  role: AppRole,
  permissions: readonly Permission[],
): readonly RoleNavItem[] {
  if (role === 'Super Admin' || role === 'Admin') {
    return SUPER_ADMIN_NAV_ITEMS;
  }
  if (role === 'Manager') {
    return MANAGER_NAV_ITEMS.filter(
      (item) =>
        !item.requiredAnyPermission ||
        item.requiredAnyPermission.some((p) => permissions.includes(p)),
    );
  }
  if (role === 'Assistant Manager') {
    return ASSISTANT_NAV_ITEMS.filter(
      (item) =>
        !item.requiredAnyPermission ||
        item.requiredAnyPermission.some((p) => permissions.includes(p)),
    );
  }
  return MEMBER_NAV_ITEMS;
}
