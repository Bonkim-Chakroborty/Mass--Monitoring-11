export type AppRole = 'Super Admin' | 'Admin' | 'Manager' | 'Assistant Manager' | 'Member';
export type AccountStatus = 'active' | 'pending' | 'rejected' | 'inactive';

export type Permission =
  | 'members:manage'
  | 'approvals:manage'
  | 'roles:manage'
  | 'meals:toggle_self'
  | 'meals:override_lock'
  | 'meals:execute_deduction'
  | 'meals:configure_window'
  | 'money:manage_deposits'
  | 'bazar:manage'
  | 'rice:manage'
  | 'dues:view'
  | 'budget:manage'
  | 'receipts:view'
  | 'notices:publish'
  | 'complaints:resolve'
  | 'reports:export'
  | 'activity:view'
  | 'settings:manage';

const FULL_ADMIN_PERMS: readonly Permission[] = [
  'members:manage',
  'approvals:manage',
  'roles:manage',
  'meals:toggle_self',
  'meals:override_lock',
  'meals:execute_deduction',
  'meals:configure_window',
  'money:manage_deposits',
  'bazar:manage',
  'rice:manage',
  'dues:view',
  'budget:manage',
  'receipts:view',
  'notices:publish',
  'complaints:resolve',
  'reports:export',
  'activity:view',
  'settings:manage',
];

export const ROLE_PERMISSIONS: Record<AppRole, readonly Permission[]> = {
  'Super Admin': FULL_ADMIN_PERMS,
  Admin: FULL_ADMIN_PERMS,
  Manager: [
    'meals:toggle_self',
    'meals:override_lock',
    'meals:execute_deduction',
    'meals:configure_window',
    'money:manage_deposits',
    'bazar:manage',
    'rice:manage',
    'dues:view',
    'receipts:view',
    'notices:publish',
    'complaints:resolve',
    'reports:export',
  ],
  'Assistant Manager': ['meals:toggle_self'],
  Member: ['meals:toggle_self', 'dues:view', 'receipts:view'],
};

export function getDashboardPathForRole(role: AppRole, accountStatus: AccountStatus = 'active'): string {
  if (accountStatus === 'pending') return '/pending-approval';
  if (accountStatus === 'rejected') return '/account-rejected';
  if (accountStatus === 'inactive') return '/login';
  if (role === 'Super Admin' || role === 'Admin') return '/admin/dashboard';
  if (role === 'Manager') return '/manager/dashboard';
  if (role === 'Assistant Manager') return '/assistant/dashboard';
  return '/member/dashboard';
}

export interface AuthUserProfile {
  id: string;
  name: string;
  email: string | null;
  role: AppRole;
  accountStatus?: AccountStatus;
  avatarUrl?: string;
  /** True when running with local preview placeholder auth instead of real backend RBAC. */
  isDevelopmentPlaceholder: boolean;
}
