import type { AppRole } from '../types/auth';

export type AppRouteId =
  | 'dashboard'
  | 'adminDashboard'
  | 'members'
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
  | 'approvals'
  | 'rolePermissions'
  | 'activityLog'
  | 'settings'
  | 'systemSettings'
  | 'transactions'
  | 'notices'
  | 'complaints'
  | 'myDashboard'
  | 'myMeal'
  | 'myAccount'
  | 'mealHistory'
  | 'paymentsReceipts'
  | 'myProfile';

export type ModuleStatus = 'active' | 'development';

export interface RouteConfig {
  id: AppRouteId;
  path: string;
  /** Key inside translations.nav */
  navKey:
    | 'dashboard'
    | 'adminDashboard'
    | 'members'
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
    | 'approvals'
    | 'rolePermissions'
    | 'activityLog'
    | 'settings'
    | 'systemSettings'
    | 'transactions'
    | 'notices'
    | 'complaints'
    | 'myDashboard'
    | 'myMeal'
    | 'myAccount'
    | 'mealHistory'
    | 'paymentsReceipts'
    | 'myProfile';
  showInSidebar: boolean;
  sidebarGroup: 'primary' | 'utility' | 'hidden';
  moduleStatus: ModuleStatus;
  allowedRoles: readonly AppRole[];
}

const ALL_ROLES: readonly AppRole[] = ['Super Admin', 'Admin', 'Manager', 'Assistant Manager', 'Member'];
const STAFF_ROLES: readonly AppRole[] = ['Super Admin', 'Admin', 'Manager', 'Assistant Manager'];
const MANAGER_AND_ADMIN: readonly AppRole[] = ['Super Admin', 'Admin', 'Manager'];
const ADMIN_ROLES: readonly AppRole[] = ['Super Admin', 'Admin'];
const SUPER_ADMIN_ONLY: readonly AppRole[] = ['Super Admin'];

/**
 * Single centralized route registry for MESS MANAGER (single mess only).
 * Role-specific sidebar items live in src/routes/navigation.ts.
 */
export const APP_ROUTES: readonly RouteConfig[] = [
  {
    id: 'dashboard',
    path: '/',
    navKey: 'dashboard',
    showInSidebar: true,
    sidebarGroup: 'primary',
    moduleStatus: 'active',
    allowedRoles: ALL_ROLES,
  },
  {
    id: 'adminDashboard',
    path: '/admin/dashboard',
    navKey: 'adminDashboard',
    showInSidebar: false,
    sidebarGroup: 'hidden',
    moduleStatus: 'active',
    allowedRoles: ADMIN_ROLES,
  },
  {
    id: 'members',
    path: '/members',
    navKey: 'members',
    showInSidebar: true,
    sidebarGroup: 'primary',
    moduleStatus: 'active',
    allowedRoles: STAFF_ROLES,
  },
  {
    id: 'meals',
    path: '/meals',
    navKey: 'meals',
    showInSidebar: true,
    sidebarGroup: 'primary',
    moduleStatus: 'active',
    allowedRoles: STAFF_ROLES,
  },
  {
    id: 'money',
    path: '/money',
    navKey: 'money',
    showInSidebar: true,
    sidebarGroup: 'primary',
    moduleStatus: 'active',
    allowedRoles: STAFF_ROLES,
  },
  {
    id: 'bazar',
    path: '/bazar',
    navKey: 'bazar',
    showInSidebar: true,
    sidebarGroup: 'primary',
    moduleStatus: 'active',
    allowedRoles: STAFF_ROLES,
  },
  {
    id: 'rice',
    path: '/rice',
    navKey: 'rice',
    showInSidebar: true,
    sidebarGroup: 'primary',
    moduleStatus: 'active',
    allowedRoles: STAFF_ROLES,
  },
  {
    id: 'dues',
    path: '/dues',
    navKey: 'dues',
    showInSidebar: true,
    sidebarGroup: 'primary',
    moduleStatus: 'active',
    allowedRoles: MANAGER_AND_ADMIN,
  },
  {
    id: 'budget',
    path: '/budget',
    navKey: 'budget',
    showInSidebar: true,
    sidebarGroup: 'primary',
    moduleStatus: 'active',
    allowedRoles: STAFF_ROLES,
  },
  {
    id: 'receipts',
    path: '/receipts',
    navKey: 'receipts',
    showInSidebar: true,
    sidebarGroup: 'primary',
    moduleStatus: 'active',
    allowedRoles: STAFF_ROLES,
  },
  {
    id: 'noticesComplaints',
    path: '/notices-complaints',
    navKey: 'noticesComplaints',
    showInSidebar: true,
    sidebarGroup: 'primary',
    moduleStatus: 'active',
    allowedRoles: STAFF_ROLES,
  },
  {
    id: 'notifications',
    path: '/notifications',
    navKey: 'notifications',
    showInSidebar: true,
    sidebarGroup: 'primary',
    moduleStatus: 'active',
    allowedRoles: MANAGER_AND_ADMIN,
  },
  {
    id: 'reports',
    path: '/reports',
    navKey: 'reports',
    showInSidebar: true,
    sidebarGroup: 'primary',
    moduleStatus: 'active',
    allowedRoles: STAFF_ROLES,
  },
  {
    id: 'approvals',
    path: '/admin/approvals',
    navKey: 'approvals',
    showInSidebar: true,
    sidebarGroup: 'primary',
    moduleStatus: 'active',
    allowedRoles: SUPER_ADMIN_ONLY,
  },
  {
    id: 'rolePermissions',
    path: '/admin/roles',
    navKey: 'rolePermissions',
    showInSidebar: false,
    sidebarGroup: 'hidden',
    moduleStatus: 'active',
    allowedRoles: SUPER_ADMIN_ONLY,
  },
  {
    id: 'activityLog',
    path: '/activity-log',
    navKey: 'activityLog',
    showInSidebar: true,
    sidebarGroup: 'primary',
    moduleStatus: 'active',
    allowedRoles: STAFF_ROLES,
  },
  {
    id: 'settings',
    path: '/settings',
    navKey: 'systemSettings',
    showInSidebar: true,
    sidebarGroup: 'utility',
    moduleStatus: 'active',
    allowedRoles: ADMIN_ROLES,
  },
  {
    id: 'systemSettings',
    path: '/settings',
    navKey: 'systemSettings',
    showInSidebar: false,
    sidebarGroup: 'hidden',
    moduleStatus: 'active',
    allowedRoles: ADMIN_ROLES,
  },
  // Secondary / preserved direct routes for management drill-downs
  {
    id: 'transactions',
    path: '/transactions',
    navKey: 'transactions',
    showInSidebar: false,
    sidebarGroup: 'hidden',
    moduleStatus: 'active',
    allowedRoles: STAFF_ROLES,
  },
  {
    id: 'notices',
    path: '/notices',
    navKey: 'notices',
    showInSidebar: false,
    sidebarGroup: 'hidden',
    moduleStatus: 'active',
    allowedRoles: STAFF_ROLES,
  },
  {
    id: 'complaints',
    path: '/complaints',
    navKey: 'complaints',
    showInSidebar: false,
    sidebarGroup: 'hidden',
    moduleStatus: 'active',
    allowedRoles: STAFF_ROLES,
  },
  // Member personal portal routes
  {
    id: 'myDashboard',
    path: '/member/dashboard',
    navKey: 'myDashboard',
    showInSidebar: false,
    sidebarGroup: 'hidden',
    moduleStatus: 'active',
    allowedRoles: ALL_ROLES,
  },
  {
    id: 'myMeal',
    path: '/member/my-meal',
    navKey: 'myMeal',
    showInSidebar: false,
    sidebarGroup: 'hidden',
    moduleStatus: 'active',
    allowedRoles: ALL_ROLES,
  },
  {
    id: 'myAccount',
    path: '/member/my-account',
    navKey: 'myAccount',
    showInSidebar: false,
    sidebarGroup: 'hidden',
    moduleStatus: 'active',
    allowedRoles: ALL_ROLES,
  },
  {
    id: 'mealHistory',
    path: '/member/meal-history',
    navKey: 'mealHistory',
    showInSidebar: false,
    sidebarGroup: 'hidden',
    moduleStatus: 'active',
    allowedRoles: ALL_ROLES,
  },
  {
    id: 'paymentsReceipts',
    path: '/member/payments',
    navKey: 'paymentsReceipts',
    showInSidebar: false,
    sidebarGroup: 'hidden',
    moduleStatus: 'active',
    allowedRoles: ALL_ROLES,
  },
  {
    id: 'myProfile',
    path: '/member/profile',
    navKey: 'myProfile',
    showInSidebar: false,
    sidebarGroup: 'hidden',
    moduleStatus: 'active',
    allowedRoles: ALL_ROLES,
  },
];

export const ROUTE_BY_ID: Record<AppRouteId, RouteConfig> = APP_ROUTES.reduce(
  (acc, route) => {
    acc[route.id] = route;
    return acc;
  },
  {} as Record<AppRouteId, RouteConfig>,
);

const PORTAL_ROUTE_OVERRIDES: Record<string, RouteConfig> = {
  '/manager/dashboard': { ...ROUTE_BY_ID.dashboard, path: '/manager/dashboard' },
  '/assistant/dashboard': { ...ROUTE_BY_ID.dashboard, path: '/assistant/dashboard' },
  '/member/notices': { ...ROUTE_BY_ID.notices, path: '/member/notices', allowedRoles: ALL_ROLES },
  '/member/notifications': { ...ROUTE_BY_ID.notifications, path: '/member/notifications', allowedRoles: ALL_ROLES },
  '/member/complaints': { ...ROUTE_BY_ID.complaints, path: '/member/complaints', allowedRoles: ALL_ROLES },
  '/member/settings': { ...ROUTE_BY_ID.settings, path: '/member/settings', navKey: 'settings', allowedRoles: ALL_ROLES },
};

export function getRouteByPathname(pathname: string): RouteConfig {
  const normalized = pathname === '' ? '/' : pathname;
  if (PORTAL_ROUTE_OVERRIDES[normalized]) {
    return PORTAL_ROUTE_OVERRIDES[normalized];
  }
  const exact = APP_ROUTES.find((r) => r.path === normalized);
  if (exact) return exact;
  return ROUTE_BY_ID.dashboard;
}

export function getPathForNavSection(section: string): string {
  const found = APP_ROUTES.find((r) => r.id === section);
  return found ? found.path : '/';
}
