import {
  Bell,
  CalendarDays,
  FileBarChart2,
  FileCheck2,
  History,
  LayoutDashboard,
  LogOut,
  Megaphone,
  MessageSquareWarning,
  PiggyBank,
  ReceiptText,
  Settings,
  ShieldCheck,
  ShoppingBasket,
  UserCircle2,
  UserCog,
  Users,
  UtensilsCrossed,
  Wallet,
  Wheat,
  X,
  type LucideIcon,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAuthContext } from '../contexts/AuthContext';
import { useI18n } from '../i18n/I18nContext';
import { getNavItemsForRole, type RoleNavItem } from '../routes/navigation';

interface SidebarProps {
  onLogout: () => void;
  openComplaintsCount: number;
  unreadNotificationsCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  messName: string;
}

const ICONS: Record<RoleNavItem['icon'], LucideIcon> = {
  dashboard: LayoutDashboard,
  members: Users,
  approvals: ShieldCheck,
  roles: UserCog,
  meals: UtensilsCrossed,
  money: Wallet,
  account: Wallet,
  history: CalendarDays,
  bazar: ShoppingBasket,
  rice: Wheat,
  dues: ReceiptText,
  budget: PiggyBank,
  receipts: FileCheck2,
  noticesComplaints: Megaphone,
  notices: Megaphone,
  complaints: MessageSquareWarning,
  notifications: Bell,
  reports: FileBarChart2,
  activityLog: History,
  profile: UserCircle2,
  settings: Settings,
};

export function Sidebar({
  onLogout,
  openComplaintsCount,
  unreadNotificationsCount,
  mobileOpen,
  onCloseMobile,
  messName,
}: SidebarProps) {
  const { t, num } = useI18n();
  const { backendUser, role, pendingCount } = useAuthContext();

  const items = getNavItemsForRole(role, backendUser?.permissions ?? []);
  const primaryItems = items.filter((item) => item.group === 'primary');
  const utilityItems = items.filter((item) => item.group === 'utility');

  const roleBadgeText =
    role === 'Super Admin'
      ? t.authPages.roleSuperAdmin
      : role === 'Admin'
        ? t.phase1.roleAdmin
        : role === 'Manager'
          ? t.phase1.roleManager
          : role === 'Assistant Manager'
            ? t.phase1.roleAssistantManager
            : t.phase1.roleMember;

  const badgeValue = (item: RoleNavItem) => {
    if (item.badgeType === 'approvals') return pendingCount;
    if (item.badgeType === 'complaints') return openComplaintsCount;
    if (item.badgeType === 'notifications') return unreadNotificationsCount;
    return 0;
  };

  const navContent = (
    <div className="flex flex-col h-full bg-[#111214] text-white w-[252px] select-none">
      {/* Brand header */}
      <div className="flex items-center justify-between px-5 pt-6 pb-5 border-b border-white/[0.06]">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#C6F432] text-[#111214] flex items-center justify-center shrink-0">
            <UtensilsCrossed className="w-[18px] h-[18px]" strokeWidth={2.4} />
          </div>
          <div className="min-w-0">
            <div className="font-display text-[15px] font-bold tracking-tight text-white leading-tight whitespace-nowrap truncate">
              {t.app.brandName}
            </div>
            <div className="text-[11px] text-[#C6F432] font-medium truncate leading-tight mt-0.5">
              {roleBadgeText} · {messName}
            </div>
          </div>
        </div>
        <button
          type="button"
          aria-label={t.nav.closeMenuAria}
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-lg text-[#9CA3AF] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Role-specific Primary navigation */}
      <nav
        aria-label={t.nav.mainNavigationAria}
        className="flex-1 overflow-y-auto sidebar-scroll px-3 py-3 space-y-0.5"
      >
        {primaryItems.map((item) => {
          const Icon = ICONS[item.icon] ?? LayoutDashboard;
          const count = badgeValue(item);

          return (
            <NavLink
              key={item.id}
              to={item.path}
              end
              onClick={onCloseMobile}
              className={({ isActive }) =>
                `w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-[13px] font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6F432] ${
                  isActive
                    ? 'bg-[#C6F432] text-[#111214] font-semibold'
                    : 'text-[#A0A5B1] hover:bg-[#1C1E23] hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon
                      className="w-[16px] h-[16px] shrink-0"
                      strokeWidth={isActive ? 2.2 : 1.8}
                    />
                    <span className="truncate">{t.nav[item.labelKey]}</span>
                  </span>
                  {count > 0 && (
                    <span
                      className={`text-[11px] font-mono-num tabular-nums font-semibold shrink-0 ml-2 ${
                        isActive ? 'text-[#111214]' : 'text-[#C6F432]'
                      }`}
                    >
                      {num(count)}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom utility links + Logout */}
      <div className="px-3 py-3 border-t border-white/[0.06] space-y-0.5">
        {utilityItems.map((item) => {
          const Icon = ICONS[item.icon] ?? Settings;
          return (
            <NavLink
              key={item.id}
              to={item.path}
              end
              onClick={onCloseMobile}
              className={({ isActive }) =>
                `w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6F432] ${
                  isActive
                    ? 'bg-[#C6F432] text-[#111214] font-semibold'
                    : 'text-[#A0A5B1] hover:bg-[#1C1E23] hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className="w-[16px] h-[16px] shrink-0"
                    strokeWidth={isActive ? 2.2 : 1.8}
                  />
                  <span>{t.nav[item.labelKey]}</span>
                </>
              )}
            </NavLink>
          );
        })}
        <button
          type="button"
          onClick={() => {
            onCloseMobile();
            onLogout();
          }}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-medium text-[#A0A5B1] hover:bg-[#2A1A1D] hover:text-[#FDA4AF] transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDA4AF]"
        >
          <LogOut className="w-[16px] h-[16px] shrink-0" strokeWidth={1.8} />
          <span>{t.nav.logout}</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0 h-screen sticky top-0 z-30">
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <button
            type="button"
            aria-label={t.nav.closeOverlayAria}
            onClick={onCloseMobile}
            className="fixed inset-0 bg-black/50 cursor-pointer"
          />
          <aside className="relative z-10 h-full shadow-2xl">{navContent}</aside>
        </div>
      )}
    </>
  );
}
