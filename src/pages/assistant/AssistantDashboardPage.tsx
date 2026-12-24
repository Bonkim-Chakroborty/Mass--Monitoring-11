import {
  ArrowRight,
  FileBarChart2,
  History,
  Megaphone,
  PiggyBank,
  ShieldAlert,
  ShoppingBasket,
  Users,
  UtensilsCrossed,
  Wallet,
  Wheat,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuthContext } from '../../contexts/AuthContext';
import { useI18n } from '../../i18n/I18nContext';
import type { Permission } from '../../types/auth';

export function AssistantDashboardPage() {
  const { t } = useI18n();
  const { backendUser, hasPermission } = useAuthContext();

  const modules: Array<{
    key: string;
    label: string;
    path: string;
    icon: typeof Wallet;
    check: () => boolean;
  }> = [
    { key: 'members', label: t.nav.members, path: '/members', icon: Users, check: () => hasPermission('members:manage') },
    {
      key: 'meals',
      label: t.nav.meals,
      path: '/meals',
      icon: UtensilsCrossed,
      check: () =>
        hasPermission('meals:override_lock') ||
        hasPermission('meals:execute_deduction') ||
        hasPermission('meals:configure_window'),
    },
    { key: 'money', label: t.nav.money, path: '/money', icon: Wallet, check: () => hasPermission('money:manage_deposits') },
    { key: 'bazar', label: t.nav.bazar, path: '/bazar', icon: ShoppingBasket, check: () => hasPermission('bazar:manage') },
    { key: 'rice', label: t.nav.rice, path: '/rice', icon: Wheat, check: () => hasPermission('rice:manage') },
    { key: 'budget', label: t.nav.budget, path: '/budget', icon: PiggyBank, check: () => hasPermission('budget:manage') },
    {
      key: 'notices',
      label: t.nav.noticesComplaints,
      path: '/notices-complaints',
      icon: Megaphone,
      check: () => hasPermission('notices:publish') || hasPermission('complaints:resolve'),
    },
    { key: 'reports', label: t.nav.reports, path: '/reports', icon: FileBarChart2, check: () => hasPermission('reports:export') },
    { key: 'activity', label: t.nav.activityLog, path: '/activity-log', icon: History, check: () => hasPermission('activity:view') },
  ];

  const assigned = modules.filter((m) => m.check());
  const _unused: Permission | null = null;
  void _unused;

  return (
    <div className="space-y-6">
      <div className="bg-[#111214] text-white rounded-[24px] p-6 sm:p-7">
        <span className="inline-block px-2.5 py-1 rounded-lg bg-[#C6F432] text-[#111214] text-[11px] font-semibold mb-2">
          {t.phase1.roleAssistantManager}
        </span>
        <h2 className="font-display text-2xl font-bold tracking-tight">
          {t.assistantPortal.title}
        </h2>
        <p className="text-sm text-[#A0A5B1] mt-1">
          {backendUser?.displayName ? `${backendUser.displayName} — ` : ''}
          {t.assistantPortal.subtitle}
        </p>
      </div>

      {/* Assigned Management Modules */}
      <div className="space-y-3">
        <h3 className="font-display text-base font-bold text-[#141518]">
          {t.assistantPortal.assignedModulesHeading}
        </h3>
        {assigned.length === 0 ? (
          <div className="bg-white rounded-[22px] border border-black/[0.06] p-8 text-center space-y-2">
            <div className="w-11 h-11 rounded-2xl bg-[#FEF9C3] text-[#854D0E] flex items-center justify-center mx-auto">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div className="font-display text-base font-bold text-[#141518]">
              {t.assistantPortal.noModulesTitle}
            </div>
            <p className="text-sm text-[#525866] max-w-md mx-auto">
              {t.assistantPortal.noModulesDesc}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {assigned.map((m) => {
              const Icon = m.icon;
              return (
                <Link
                  key={m.key}
                  to={m.path}
                  className="bg-white rounded-[22px] border border-black/[0.06] p-5 hover:border-[#111214]/30 transition-colors flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#EFFAD4] text-[#3F6212] flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-[#141518] truncate">{m.label}</div>
                      <div className="text-[11px] text-[#3F6212] font-medium">
                        {t.assistantPortal.badgeAssigned}
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#6B7280] shrink-0" />
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Personal Member Access */}
      <div className="space-y-3">
        <h3 className="font-display text-base font-bold text-[#141518]">
          {t.assistantPortal.personalSectionHeading}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { label: t.nav.myMeal, path: '/member/my-meal' },
            { label: t.nav.myAccount, path: '/member/my-account' },
            { label: t.nav.notices, path: '/member/notices' },
          ].map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className="bg-white rounded-[20px] border border-black/[0.06] px-5 py-4 hover:bg-[#F7F8FA] transition-colors flex items-center justify-between text-sm font-semibold text-[#141518]"
            >
              <span>{item.label}</span>
              <ArrowRight className="w-4 h-4 text-[#6B7280]" />
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
