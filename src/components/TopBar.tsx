import { useEffect, useRef, useState } from 'react';
import { Bell, ChevronDown, Cloud, LogIn, LogOut, Menu, Search, Settings, ShieldCheck, UserCircle2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Avatar } from './Avatar';
import { Breadcrumb } from './common';
import { LanguageSwitcher } from './LanguageSwitcher';
import { MANAGER_AVATAR } from '../data/seedData';
import { useAuthContext } from '../contexts/AuthContext';
import { useI18n } from '../i18n/I18nContext';
import { translateComplaintStatus } from '../i18n/translations';
import { getPathForNavSection, type RouteConfig } from '../routes/routes';
import { getDashboardPathForRole, type AppRole } from '../types/auth';
import { phase4Api, type NotificationItem } from '../services/phase4Api';
import type { Complaint, Member, Notice, TransactionRow } from '../types/mess';

interface TopBarProps {
  activeRoute: RouteConfig;
  onOpenMobileMenu: () => void;
  managerName: string;
  userEmail: string | null;
  isCloudSignedIn: boolean;
  onSignInGoogle: () => void;
  onLogout: () => void;
  members: Member[];
  transactions: TransactionRow[];
  notices: Notice[];
  complaints: Complaint[];
  riceRemainingKg: number;
  riceThresholdKg: number;
}

export function TopBar({
  activeRoute,
  onOpenMobileMenu,
  managerName,
  userEmail,
  isCloudSignedIn,
  onSignInGoogle,
  onLogout,
  members,
  transactions,
  notices,
  complaints,
  riceRemainingKg,
  riceThresholdKg,
}: TopBarProps) {
  const navigate = useNavigate();
  const { role, backendUser, pendingCount, hasPermission, setAuthModalOpen } = useAuthContext();
  const { t, lang, fmt, num, bdt } = useI18n();
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [liveNotifs, setLiveNotifs] = useState<NotificationItem[]>([]);
  const [liveUnreadCount, setLiveUnreadCount] = useState<number>(0);

  useEffect(() => {
    if (!backendUser) return;
    let active = true;
    phase4Api
      .listNotifications({ limit: 6 })
      .then((res) => {
        if (!active) return;
        setLiveNotifs(res.notifications);
        setLiveUnreadCount(res.unreadCount);
      })
      .catch(() => {
        // Keep silent if notifications API fails transiently
      });
    const unsub = phase4Api.subscribeNotificationsStream((incoming) => {
      if (!active) return;
      setLiveNotifs((prev) =>
        prev.some((x) => x.id === incoming.id) ? prev : [incoming, ...prev].slice(0, 6),
      );
      if (!incoming.isRead) {
        setLiveUnreadCount((c) => c + 1);
      }
    });
    return () => {
      active = false;
      unsub();
    };
  }, [backendUser]);

  const isAdmin = role === 'Super Admin' || role === 'Admin';
  const canSearchGlobal =
    isAdmin ||
    role === 'Manager' ||
    (role === 'Assistant Manager' &&
      (hasPermission('members:manage') ||
        hasPermission('money:manage_deposits') ||
        hasPermission('bazar:manage') ||
        hasPermission('rice:manage') ||
        hasPermission('reports:export') ||
        hasPermission('activity:view')));
  const canSeeStaffAlerts =
    isAdmin || role === 'Manager' || hasPermission('rice:manage') || hasPermission('complaints:resolve');
  const homePath = getDashboardPathForRole(role, backendUser?.accountStatus ?? 'active');
  const notificationsPath = isAdmin || role === 'Manager' ? '/notifications' : '/member/notifications';
  const settingsPath = isAdmin ? '/settings' : '/member/settings';
  const noticesPath = isAdmin || hasPermission('notices:publish') ? '/notices' : '/member/notices';

  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (event: MouseEvent) => {
      const target = event.target as Node;
      if (searchRef.current && !searchRef.current.contains(target)) setSearchOpen(false);
      if (notifRef.current && !notifRef.current.contains(target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const roleLabel = (r: AppRole): string => {
    if (r === 'Super Admin') return t.authPages.roleSuperAdmin;
    if (r === 'Admin') return t.phase1.roleAdmin;
    if (r === 'Manager') return t.phase1.roleManager;
    if (r === 'Assistant Manager') return t.phase1.roleAssistantManager;
    return t.phase1.roleMember;
  };

  const q = query.trim().toLowerCase();
  const matchedMembers = canSearchGlobal && q
    ? members.filter((m) => m.name.toLowerCase().includes(q) || m.phone.includes(q)).slice(0, 4)
    : [];
  const matchedTx = canSearchGlobal && q
    ? transactions
        .filter((tx) => tx.title.toLowerCase().includes(q) || tx.party.toLowerCase().includes(q))
        .slice(0, 4)
    : [];
  const matchedNotices = canSearchGlobal && q
    ? notices.filter((n) => n.title.toLowerCase().includes(q)).slice(0, 2)
    : [];

  const openComplaints = canSeeStaffAlerts ? complaints.filter((c) => c.status !== 'Resolved') : [];
  const liveMapped = liveNotifs.map((n) => ({
    id: `db-${n.id}`,
    title: lang === 'bn' ? n.titleBn || n.title : n.title,
    detail: lang === 'bn' ? n.descriptionBn || n.description : n.description,
    path: n.actionUrl || notificationsPath,
  }));

  const notifications: Array<{ id: string; title: string; detail: string; path: string }> = [
    ...(role === 'Super Admin' && pendingCount > 0
      ? [
          {
            id: 'pending-approvals',
            title: t.approvals.pageTitle,
            detail: fmt(t.approvals.pendingBadgeCount, { count: num(pendingCount) }),
            path: '/admin/approvals',
          },
        ]
      : []),
    ...(liveMapped.length > 0
      ? liveMapped
      : [
          ...(canSeeStaffAlerts && riceRemainingKg <= riceThresholdKg
            ? [
                {
                  id: 'rice-low',
                  title: t.topBar.lowRiceAlert,
                  detail: fmt(t.topBar.lowRiceDetail, {
                    remaining: num(riceRemainingKg),
                    threshold: num(riceThresholdKg),
                  }),
                  path: '/rice',
                },
              ]
            : []),
          ...(canSeeStaffAlerts
            ? openComplaints.slice(0, 2).map((c) => ({
                id: `cmp-${c.id}`,
                title: fmt(t.topBar.complaintPrefix, { title: c.title }),
                detail: `${translateComplaintStatus(c.status, lang)} · ${num(c.date)}`,
                path: '/notices-complaints',
              }))
            : []),
          ...notices.filter((n) => n.pinned).slice(0, 1).map((n) => ({
            id: `not-${n.id}`,
            title: fmt(t.topBar.pinnedNoticePrefix, { title: n.title }),
            detail: num(n.date),
            path: noticesPath,
          })),
        ]),
  ];

  const unreadCount = liveUnreadCount + (role === 'Super Admin' && pendingCount > 0 ? pendingCount : 0);
  const currentTitle = t.nav[activeRoute.navKey];

  return (
    <header className="sticky top-0 z-20 min-h-[72px] py-2 bg-[#F4F5F7]/90 backdrop-blur-md border-b border-black/[0.06] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-4 print:hidden">
      {/* Left: mobile menu + current page title & breadcrumb */}
      <div className="flex items-center gap-2.5 min-w-0 shrink">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label={t.nav.openMenuAria}
          className="lg:hidden p-2 rounded-xl bg-white border border-black/[0.06] text-[#141518] hover:bg-[#ECEEF2] transition-colors cursor-pointer shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <h1 className={`font-display text-[15px] sm:text-[19px] font-bold text-[#141518] whitespace-nowrap truncate leading-tight ${lang === 'bn' ? 'tracking-normal' : 'tracking-tight'}`}>
            {currentTitle}
          </h1>
          <Breadcrumb
            className="hidden sm:flex mt-0.5"
            items={[
              { label: t.phase1.homeBreadcrumb, to: homePath },
              { label: currentTitle },
            ]}
          />
        </div>
      </div>

      {/* Center: global search (staff with global permissions only) */}
      {canSearchGlobal ? (
      <div ref={searchRef} className="relative flex-1 max-w-md hidden md:block">
        <label htmlFor="global-search" className="sr-only">
          {t.topBar.searchLabel}
        </label>
        <Search className="w-4 h-4 text-[#808691] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          id="global-search"
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setSearchOpen(true);
          }}
          onFocus={() => setSearchOpen(true)}
          placeholder={t.topBar.searchPlaceholder}
          className="w-full h-10 pl-10 pr-4 rounded-xl bg-white border border-black/[0.06] text-sm text-[#141518] placeholder:text-[#8E939E] focus:outline-none focus:ring-2 focus:ring-[#111214]/15 transition-shadow"
        />

        {searchOpen && q.length > 0 && (
          <div className="absolute left-0 right-0 mt-2 bg-white rounded-2xl border border-black/[0.08] shadow-lg overflow-hidden z-40">
            {matchedMembers.length === 0 && matchedTx.length === 0 && matchedNotices.length === 0 ? (
              <div className="px-4 py-5 text-sm text-[#6B7280] text-center">
                {fmt(t.topBar.noMatches, { query })}
              </div>
            ) : (
              <div className="max-h-80 overflow-y-auto divide-y divide-neutral-100">
                {matchedMembers.length > 0 && (
                  <div className="p-2">
                    <div className="px-2.5 py-1 text-[11px] font-medium text-[#7C828D]">
                      {t.nav.members}
                    </div>
                    {matchedMembers.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          navigate(getPathForNavSection('members'));
                          setSearchOpen(false);
                          setQuery('');
                        }}
                        className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-[#F4F5F7] text-left cursor-pointer"
                      >
                        <span className="text-sm font-medium text-[#141518]">{m.name}</span>
                        <span className="text-xs text-[#6B7280] font-mono tabular-nums">
                          {m.phone}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
                {matchedTx.length > 0 && (
                  <div className="p-2">
                    <div className="px-2.5 py-1 text-[11px] font-medium text-[#7C828D]">
                      {t.nav.transactions}
                    </div>
                    {matchedTx.map((tx) => (
                      <button
                        key={tx.id}
                        type="button"
                        onClick={() => {
                          navigate(getPathForNavSection('transactions'));
                          setSearchOpen(false);
                          setQuery('');
                        }}
                        className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-[#F4F5F7] text-left gap-3 cursor-pointer"
                      >
                        <span className="text-sm text-[#141518] truncate">{tx.title}</span>
                        <span className="text-xs font-mono-num tabular-nums font-medium text-[#141518] shrink-0">
                          {bdt(tx.amount)}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
                {matchedNotices.length > 0 && (
                  <div className="p-2">
                    <div className="px-2.5 py-1 text-[11px] font-medium text-[#7C828D]">
                      {t.nav.notices}
                    </div>
                    {matchedNotices.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          navigate(getPathForNavSection('notices'));
                          setSearchOpen(false);
                          setQuery('');
                        }}
                        className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-[#F4F5F7] text-left cursor-pointer"
                      >
                        <span className="text-sm text-[#141518] truncate">{n.title}</span>
                        <span className="text-xs text-[#6B7280]">{num(n.date)}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
      ) : (
        <div className="flex-1" />
      )}

      {/* Right: language switcher + notifications + profile */}
      <div className="flex items-center gap-2 shrink-0">
        <LanguageSwitcher />

        <div ref={notifRef} className="relative">
          <button
            type="button"
            aria-label={t.topBar.notifications}
            aria-expanded={notifOpen}
            onClick={() => {
              setNotifOpen((prev) => !prev);
            }}
            className="relative w-10 h-10 rounded-xl bg-white border border-black/[0.06] flex items-center justify-center text-[#3D424A] hover:bg-[#ECEEF2] transition-colors cursor-pointer"
          >
            <Bell className="w-[18px] h-[18px]" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#111214] text-[#C6F432] text-[10px] font-mono-num font-semibold flex items-center justify-center">
                {num(unreadCount)}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-white rounded-2xl border border-black/[0.08] shadow-lg overflow-hidden z-40">
              <div className="px-4 py-3 border-b border-neutral-100 flex items-center justify-between">
                <span className="font-display text-sm font-semibold text-[#141518]">
                  {t.topBar.notifications}
                </span>
                <span className="text-xs text-[#6B7280] tabular-nums">
                  {fmt(t.topBar.itemsCount, { count: num(notifications.length) })}
                </span>
              </div>
              {notifications.length === 0 ? (
                <div className="px-4 py-6 text-sm text-[#6B7280] text-center">
                  {t.topBar.allCaughtUp}
                </div>
              ) : (
                <div className="divide-y divide-neutral-100 max-h-72 overflow-y-auto">
                  {notifications.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        navigate(item.path);
                        setNotifOpen(false);
                      }}
                      className="w-full px-4 py-3 text-left hover:bg-[#F7F8FA] transition-colors cursor-pointer"
                    >
                      <div className="text-sm font-medium text-[#141518] truncate">
                        {item.title}
                      </div>
                      <div className="text-xs text-[#6B7280] mt-0.5">{item.detail}</div>
                    </button>
                  ))}
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  setNotifOpen(false);
                  navigate(notificationsPath);
                }}
                className="w-full px-4 py-2.5 text-center text-xs font-medium text-[#141518] border-t border-neutral-100 hover:bg-[#F4F5F7] transition-colors cursor-pointer"
              >
                {t.phase1.openNotificationsPage}
              </button>
            </div>
          )}
        </div>

        <div ref={profileRef} className="relative">
          <button
            type="button"
            aria-expanded={profileOpen}
            onClick={() => setProfileOpen((prev) => !prev)}
            className="flex items-center gap-2 pl-1.5 pr-1.5 sm:pr-3 py-1 rounded-xl bg-white border border-black/[0.06] hover:bg-[#ECEEF2] transition-colors cursor-pointer"
          >
            <Avatar name={managerName} src={MANAGER_AVATAR} size="sm" tone="dark" />
            <div className="hidden xl:block text-left leading-tight">
              <div className="text-[13px] font-semibold text-[#141518] whitespace-nowrap">
                {managerName}
              </div>
              <div className="text-[11px] text-[#6B7280] whitespace-nowrap">
                {roleLabel(role)}
                {isCloudSignedIn ? ` · ${t.topBar.cloudSynced}` : ''}
              </div>
            </div>
            <ChevronDown className="w-4 h-4 text-[#6B7280] hidden xl:block" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl border border-black/[0.08] shadow-lg overflow-hidden z-40">
              <div className="px-4 py-3 border-b border-neutral-100">
                <div className="text-sm font-semibold text-[#141518]">{managerName}</div>
                <div className="text-xs text-[#6B7280] truncate mt-0.5">
                  {backendUser?.email || userEmail || '—'}
                </div>
                <div className="inline-flex items-center gap-1.5 mt-2 px-2 py-0.5 rounded-md bg-[#F4F5F7] text-[11px] font-semibold text-[#141518]">
                  <ShieldCheck className="w-3 h-3 text-[#3F6212]" />
                  <span>{roleLabel(role)}</span>
                </div>
              </div>

              <div className="p-2 space-y-0.5">
                {!isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/member/profile');
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-[#3D424A] hover:bg-[#F4F5F7] transition-colors cursor-pointer"
                  >
                    <UserCircle2 className="w-4 h-4" />
                    <span>{t.nav.myProfile}</span>
                  </button>
                )}
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      setAuthModalOpen(true);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-[#141518] hover:bg-[#EFEAFE] transition-colors cursor-pointer"
                  >
                    <LogIn className="w-4 h-4 text-[#4338CA]" />
                    <span>{backendUser ? t.phase3Auth.tabPassword : t.phase3Auth.openSignIn}</span>
                  </button>
                )}
                {isAdmin && (
                  !isCloudSignedIn ? (
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        onSignInGoogle();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-[#141518] hover:bg-[#EFFAD4] transition-colors cursor-pointer"
                    >
                      <Cloud className="w-4 h-4 text-[#3F6212]" />
                      <span>{t.topBar.signInCloud}</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-2.5 px-3 py-2 text-xs text-[#14532D]">
                      <Cloud className="w-4 h-4" />
                      <span>{t.topBar.syncedFirestore}</span>
                    </div>
                  )
                )}
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    navigate(settingsPath);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-[#3D424A] hover:bg-[#F4F5F7] transition-colors cursor-pointer"
                >
                  <Settings className="w-4 h-4" />
                  <span>{isAdmin ? t.nav.systemSettings : t.nav.settings}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    onLogout();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-[#9F1239] hover:bg-[#FCECEC] transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{t.nav.logout}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
