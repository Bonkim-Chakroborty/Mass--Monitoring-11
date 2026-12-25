import { useEffect, useMemo, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider, isFirebaseSyncDisabled } from './lib/firebase';
import {
  createBazarCloud,
  createDepositCloud,
  createRiceLogCloud,
  deleteBazarCloud,
  deleteComplaintCloud,
  deleteDepositCloud,
  deleteMemberCloud,
  deleteNoticeCloud,
  deleteRiceLogCloud,
  loadWorkspaceFromCloud,
  runAtomicDailyDeductionCloud,
  saveSettingsToCloud,
  seedSampleWorkspaceToCloud,
  upsertComplaintCloud,
  upsertMealCloud,
  upsertMemberCloud,
  upsertNoticeCloud,
} from './lib/firestoreSync';
import { I18nProvider, useI18n } from './i18n/I18nContext';
import { AuthContextProvider, useAuthContext } from './contexts/AuthContext';
import { useDocumentTitle } from './hooks/useDocumentTitle';
import { getPathForNavSection, getRouteByPathname } from './routes/routes';
import { getDashboardPathForRole, type AppRole, type Permission } from './types/auth';
import { translateComplaintStatus } from './i18n/translations';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { DashboardView } from './components/DashboardView';
import { MembersView } from './components/MembersView';
import { MealManagementView } from './components/MealManagementView';
import { MoneyManagementView } from './components/MoneyManagementView';
import { BazarManagementView } from './components/BazarManagementView';
import { RiceManagementView } from './components/RiceManagementView';
import { TransactionsView } from './components/TransactionsView';
import { NoticesView } from './components/NoticesView';
import { ComplaintsView } from './components/ComplaintsView';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { Loader2, ShieldAlert } from 'lucide-react';
import { BackendAuthModal } from './components/BackendAuthModal';
import { DueManagementPage } from './pages/DueManagementPage';
import { MonthlyBudgetPage } from './pages/MonthlyBudgetPage';
import { PaymentReceiptsPage } from './pages/PaymentReceiptsPage';
import { NoticesComplaintsPage } from './pages/NoticesComplaintsPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { ActivityLogPage } from './pages/ActivityLogPage';
import { LoginPage } from './pages/auth/LoginPage';
import { SuperAdminLoginPage } from './pages/auth/SuperAdminLoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage';
import { PendingApprovalPage } from './pages/auth/PendingApprovalPage';
import { AccountRejectedPage } from './pages/auth/AccountRejectedPage';
import { AdminApprovalsPage } from './pages/admin/AdminApprovalsPage';
import { AdminRolesPage } from './pages/admin/AdminRolesPage';
import { AssistantDashboardPage } from './pages/assistant/AssistantDashboardPage';
import {
  MemberAccountPage,
  MemberComplaintsPage,
  MemberDashboardPage,
  MemberMealHistoryPage,
  MemberMyMealPage,
  MemberNoticesPage,
  MemberNotificationsPage,
  MemberPaymentsPage,
  MemberProfilePage,
  MemberSettingsPage,
} from './pages/member/MemberPages';
import {
  SEED_ACCOUNT_TRANSACTIONS,
  SEED_BAZARS,
  SEED_COMPLAINTS,
  SEED_DAILY_DEDUCTIONS,
  SEED_DEPOSITS,
  SEED_MEALS,
  SEED_MEMBERS,
  SEED_NOTICES,
  SEED_RICE_LOGS,
  SEED_SETTINGS,
  TODAY_DATE,
} from './data/seedData';
import {
  buildUnifiedTransactions,
  calculateMemberSummaries,
  calculateRiceStock,
  calculateTotalBazarExpenses,
  calculateTotalDeposits,
  calculateTotalOnMeals,
  calculateTotalRiceExpenses,
  executeAtomicDailyDeduction,
  makeSafeId,
} from './utils/calculations';
import type {
  AccountTransaction,
  BazarEntry,
  Complaint,
  ComplaintStatus,
  DailyDeductionBatch,
  DailyMealStatus,
  DepositEntry,
  MealEntry,
  Member,
  MessSettings,
  NavSection,
  Notice,
  RiceLog,
} from './types/mess';

// Bumped version so old multi-meal localStorage snapshots never break the single-daily-meal schema
const STORAGE_KEY = 'mess_manager_workspace_v2';

function loadLocalPreview() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as {
      settings?: MessSettings;
      members?: Member[];
      meals?: MealEntry[];
      deposits?: DepositEntry[];
      bazars?: BazarEntry[];
      riceLogs?: RiceLog[];
      notices?: Notice[];
      complaints?: Complaint[];
      dailyDeductions?: DailyDeductionBatch[];
      accountTransactions?: AccountTransaction[];
    };
  } catch {
    return null;
  }
}

function AccessRestrictedCard() {
  const { t } = useI18n();
  const { role, backendUser } = useAuthContext();
  const navigate = useNavigate();

  return (
    <div className="bg-white rounded-[24px] border border-black/[0.06] p-10 text-center max-w-lg mx-auto my-8 space-y-4">
      <div className="w-12 h-12 rounded-2xl bg-[#FFF1F2] text-[#9F1239] flex items-center justify-center mx-auto">
        <ShieldAlert className="w-6 h-6" />
      </div>
      <h2 className="font-display text-xl font-bold text-[#141518]">
        {t.authPages.roleRestrictedTitle}
      </h2>
      <p className="text-sm text-[#525866]">{t.authPages.roleRestrictedDesc}</p>
      <button
        type="button"
        onClick={() =>
          navigate(getDashboardPathForRole(role, backendUser?.accountStatus ?? 'active'), {
            replace: true,
          })
        }
        className="h-10 px-5 rounded-xl bg-[#111214] text-[#C6F432] text-sm font-semibold hover:bg-[#23252A] cursor-pointer"
      >
        {t.authPages.goToMyDashboard}
      </button>
    </div>
  );
}

function RoleGuard({
  allowed,
  children,
}: {
  allowed: readonly AppRole[];
  children: React.ReactNode;
}) {
  const { role } = useAuthContext();
  if (allowed.includes(role)) {
    return <>{children}</>;
  }
  return <AccessRestrictedCard />;
}

function PermissionGuard({
  allowRoles = ['Super Admin', 'Admin'],
  requiredAny = [],
  children,
}: {
  allowRoles?: readonly AppRole[];
  requiredAny?: readonly Permission[];
  children: React.ReactNode;
}) {
  const { role, hasPermission } = useAuthContext();
  if (allowRoles.includes(role)) {
    return <>{children}</>;
  }
  if (requiredAny.length > 0 && requiredAny.some((p) => hasPermission(p))) {
    return <>{children}</>;
  }
  return <AccessRestrictedCard />;
}

const PUBLIC_AUTH_PATHS = new Set([
  '/login',
  '/super-admin/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/pending-approval',
  '/account-rejected',
]);

function MessManagerShell({
  user,
  authReady,
}: {
  user: User | null;
  authReady: boolean;
}) {
  const { t, lang, fmt, num, bdt } = useI18n();
  const {
    isAuthenticated,
    authChecked,
    backendUser,
    role,
    hasPermission,
    logoutBackend,
  } = useAuthContext();
  const navigate = useNavigate();
  const location = useLocation();
  const activeRoute = useMemo(() => getRouteByPathname(location.pathname), [location.pathname]);
  useDocumentTitle(t.nav[activeRoute.navKey], t.app.brandName);
  const initialLocal = useMemo(() => loadLocalPreview(), []);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [openBazarModal, setOpenBazarModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [cloudLoading, setCloudLoading] = useState(false);

  // Single Mess Workspace state
  const [settings, setSettings] = useState<MessSettings>(
    initialLocal?.settings ?? SEED_SETTINGS,
  );
  const [members, setMembers] = useState<Member[]>(
    initialLocal?.members ?? SEED_MEMBERS,
  );
  const [meals, setMeals] = useState<MealEntry[]>(
    initialLocal?.meals ?? SEED_MEALS,
  );
  const [dailyDeductions, setDailyDeductions] = useState<DailyDeductionBatch[]>(
    initialLocal?.dailyDeductions ?? SEED_DAILY_DEDUCTIONS,
  );
  const [accountTransactions, setAccountTransactions] = useState<AccountTransaction[]>(
    initialLocal?.accountTransactions ?? SEED_ACCOUNT_TRANSACTIONS,
  );
  const [deposits, setDeposits] = useState<DepositEntry[]>(
    initialLocal?.deposits ?? SEED_DEPOSITS,
  );
  const [bazars, setBazars] = useState<BazarEntry[]>(
    initialLocal?.bazars ?? SEED_BAZARS,
  );
  const [riceLogs, setRiceLogs] = useState<RiceLog[]>(
    initialLocal?.riceLogs ?? SEED_RICE_LOGS,
  );
  const [notices, setNotices] = useState<Notice[]>(
    initialLocal?.notices ?? SEED_NOTICES,
  );
  const [complaints, setComplaints] = useState<Complaint[]>(
    initialLocal?.complaints ?? SEED_COMPLAINTS,
  );

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  useEffect(() => {
    if (isFirebaseSyncDisabled || !authReady || !user) return;
    let active = true;
    setCloudLoading(true);
    loadWorkspaceFromCloud(user.uid)
      .then((snap) => {
        if (!active) return;
        const hasCloudData =
          snap.settings !== null ||
          snap.members.length > 0 ||
          snap.meals.length > 0 ||
          snap.deposits.length > 0 ||
          snap.bazars.length > 0;
        if (hasCloudData) {
          if (snap.settings) setSettings(snap.settings);
          setMembers(snap.members);
          setMeals(snap.meals);
          setDeposits(snap.deposits);
          setBazars(snap.bazars);
          setRiceLogs(snap.riceLogs);
          setNotices(snap.notices);
          setComplaints(snap.complaints);
          setDailyDeductions(snap.dailyDeductions);
          setAccountTransactions(snap.accountTransactions);
        }
      })
      .catch((err) => {
        showToast(t.errors.couldNotLoadCloud);
        console.error(err);
      })
      .finally(() => {
        if (active) setCloudLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authReady, user, t.errors.couldNotLoadCloud]);

  useEffect(() => {
    if (user) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          settings,
          members,
          meals,
          dailyDeductions,
          accountTransactions,
          deposits,
          bazars,
          riceLogs,
          notices,
          complaints,
        }),
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [
    user,
    settings,
    members,
    meals,
    dailyDeductions,
    accountTransactions,
    deposits,
    bazars,
    riceLogs,
    notices,
    complaints,
  ]);

  const summaries = useMemo(
    () =>
      calculateMemberSummaries(
        members,
        meals,
        deposits,
        accountTransactions,
        settings,
      ),
    [members, meals, deposits, accountTransactions, settings],
  );
  const transactions = useMemo(
    () =>
      buildUnifiedTransactions(
        members,
        deposits,
        bazars,
        riceLogs,
        accountTransactions,
        lang,
      ),
    [members, deposits, bazars, riceLogs, accountTransactions, lang],
  );
  const riceStock = useMemo(() => calculateRiceStock(riceLogs), [riceLogs]);
  const totalOnMeals = useMemo(() => calculateTotalOnMeals(meals), [meals]);
  const totalBazar = useMemo(() => calculateTotalBazarExpenses(bazars), [bazars]);
  const totalRice = useMemo(() => calculateTotalRiceExpenses(riceLogs), [riceLogs]);
  const totalDeposits = useMemo(() => calculateTotalDeposits(deposits), [deposits]);
  const openComplaintsCount = useMemo(
    () => complaints.filter((c) => c.status !== 'Resolved').length,
    [complaints],
  );
  const unreadNotificationsCount = useMemo(() => {
    const lowRice = riceStock.remainingKg <= settings.riceAlertThresholdKg ? 1 : 0;
    const pinned = notices.filter((n) => n.pinned).slice(0, 1).length;
    return lowRice + Math.min(openComplaintsCount, 3) + pinned;
  }, [riceStock.remainingKg, settings.riceAlertThresholdKg, openComplaintsCount, notices]);
  const handleNavigateSection = (section: NavSection) => {
    navigate(getPathForNavSection(section));
  };

  const managerMember = useMemo(
    () => members.find((m) => m.role === 'Manager') ?? members[0],
    [members],
  );

  const handleSignInGoogle = async () => {
    if (isFirebaseSyncDisabled) {
      showToast('Legacy Google cloud sync is disabled in this test environment.');
      return;
    }
    try {
      await signInWithPopup(auth, googleProvider);
      showToast(t.toasts.signedInCloud);
    } catch (error) {
      console.error('Sign-in failed:', error);
      showToast(t.errors.signInCancelled);
    }
  };

  const handleRequestLogout = () => {
    setLogoutModalOpen(true);
  };

  const handleConfirmLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logoutBackend();
      if (user) {
        try {
          await signOut(auth);
        } catch {
          // Ignore Firebase sign-out error
        }
      }
      localStorage.removeItem(STORAGE_KEY);
      setLogoutModalOpen(false);
      navigate('/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  const handleAddMember = (draft: Omit<Member, 'id'>, initialDeposit: number) => {
    const newMember: Member = { ...draft, id: makeSafeId('mem') };
    setMembers((prev) => [...prev, newMember]);
    if (user) void upsertMemberCloud(user.uid, newMember, true);

    if (initialDeposit > 0) {
      const dep: DepositEntry = {
        id: makeSafeId('dep'),
        date: draft.joinDate || TODAY_DATE,
        memberId: newMember.id,
        amount: initialDeposit,
        method: 'Cash',
        note: t.transactions.defaultDepositTitle,
      };
      setDeposits((prev) => [dep, ...prev]);
      if (user) void createDepositCloud(user.uid, dep);
    }
    showToast(fmt(t.toasts.addedMember, { name: newMember.name }));
  };

  const handleUpdateMember = (updated: Member) => {
    setMembers((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
    if (user) void upsertMemberCloud(user.uid, updated, false);
    showToast(fmt(t.toasts.updatedMember, { name: updated.name }));
  };

  const handleDeleteMember = (memberId: string) => {
    const target = members.find((m) => m.id === memberId);
    setMembers((prev) => prev.filter((m) => m.id !== memberId));
    if (user) void deleteMemberCloud(memberId);
    if (target) showToast(fmt(t.toasts.removedMember, { name: target.name }));
  };

  const handleSetSingleMealStatus = (
    memberId: string,
    date: string,
    status: DailyMealStatus,
  ) => {
    if (dailyDeductions.some((b) => b.date === date)) {
      showToast(t.toasts.listLockedDeducted);
      return;
    }
    const existing = meals.find((m) => m.date === date && m.memberId === memberId);
    const updated: MealEntry = {
      id: existing?.id ?? (user ? `${user.uid.slice(0, 8)}_${date}_${memberId}` : `${date}_${memberId}`),
      date,
      memberId,
      status,
      finalized: false,
      note: existing?.note,
    };
    setMeals((prev) =>
      existing
        ? prev.map((m) => (m.id === existing.id ? updated : m))
        : [...prev, updated],
    );
    if (user) void upsertMealCloud(user.uid, updated, !existing);
  };

  const handleQuickToggleMeal = (memberId: string, date: string) => {
    const existing = meals.find((m) => m.date === date && m.memberId === memberId);
    const nextStatus: DailyMealStatus = existing?.status === 'ON' ? 'OFF' : 'ON';
    handleSetSingleMealStatus(memberId, date, nextStatus);
  };

  const handleSetAllMealsForDate = (date: string, status: DailyMealStatus) => {
    if (dailyDeductions.some((b) => b.date === date)) {
      showToast(t.toasts.listLockedDeducted);
      return;
    }
    const active = members.filter((m) => m.status === 'active');
    const nextMeals = [...meals];
    for (const member of active) {
      const idx = nextMeals.findIndex((m) => m.date === date && m.memberId === member.id);
      const updated: MealEntry = {
        id:
          idx >= 0
            ? nextMeals[idx].id
            : user
              ? `${user.uid.slice(0, 8)}_${date}_${member.id}`
              : `${date}_${member.id}`,
        date,
        memberId: member.id,
        status,
        finalized: false,
      };
      if (idx >= 0) nextMeals[idx] = updated;
      else nextMeals.push(updated);
      if (user) void upsertMealCloud(user.uid, updated, idx < 0);
    }
    setMeals(nextMeals);
    showToast(
      fmt(t.toasts.allSetStatus, {
        status: status === 'ON' ? t.dashboard.statusOn : t.dashboard.statusOff,
      }),
    );
  };

  const handleRunDailyDeduction = async (date: string) => {
    if (!managerMember) {
      throw new Error(t.errors.noManagerFound);
    }

    if (user) {
      const cloudResult = await runAtomicDailyDeductionCloud(user.uid, {
        date,
        members,
        meals,
        fixedMealRate: settings.fixedMealRate,
        managerMemberId: managerMember.id,
        executedBy: user.displayName || settings.managerName,
      });
      setDailyDeductions((prev) => [cloudResult.batch, ...prev]);
      setAccountTransactions((prev) => [...cloudResult.newTransactions, ...prev]);
      setMeals((prev) =>
        prev.map((m) => (m.date === date ? { ...m, finalized: true } : m)),
      );
      showToast(
        fmt(t.toasts.deductionSuccess, {
          rate: bdt(cloudResult.batch.mealRate),
          count: num(cloudResult.batch.onCount),
          total: bdt(cloudResult.batch.totalAmount),
        }),
      );
      return;
    }

    // Local preview atomic transaction (rolls back on any error)
    const res = executeAtomicDailyDeduction({
      date,
      members,
      meals,
      fixedMealRate: settings.fixedMealRate,
      managerMemberId: managerMember.id,
      executedBy: settings.managerName,
      existingDeductions: dailyDeductions,
      existingTransactions: accountTransactions,
    });
    setMeals(res.nextMeals);
    setDailyDeductions(res.nextDeductions);
    setAccountTransactions(res.nextTransactions);
    showToast(
      fmt(t.toasts.deductionSuccess, {
        rate: bdt(res.batch.mealRate),
        count: num(res.batch.onCount),
        total: bdt(res.batch.totalAmount),
      }),
    );
  };

  const handleUpdateMealWindow = (openHHMM: string, closeHHMM: string) => {
    const next = {
      ...settings,
      mealWindowOpen: openHHMM,
      mealWindowClose: closeHHMM,
    };
    setSettings(next);
    if (user) void saveSettingsToCloud(user.uid, next);
    showToast(
      fmt(t.toasts.mealWindowUpdated, {
        open: num(openHHMM),
        close: num(closeHHMM),
      }),
    );
  };

  const handleAddDeposit = (draft: Omit<DepositEntry, 'id'>) => {
    const dep: DepositEntry = { ...draft, id: makeSafeId('dep') };
    setDeposits((prev) => [dep, ...prev]);
    if (user) void createDepositCloud(user.uid, dep);
    showToast(t.toasts.depositRecorded);
  };

  const handleDeleteDeposit = (id: string) => {
    setDeposits((prev) => prev.filter((d) => d.id !== id));
    if (user) void deleteDepositCloud(id);
    showToast(t.toasts.depositDeleted);
  };

  const handleAddBazar = (draft: Omit<BazarEntry, 'id'>) => {
    const entry: BazarEntry = { ...draft, id: makeSafeId('baz') };
    setBazars((prev) => [entry, ...prev]);
    if (user) void createBazarCloud(user.uid, entry);
    showToast(t.toasts.bazarSaved);
  };

  const handleDeleteBazar = (id: string) => {
    setBazars((prev) => prev.filter((b) => b.id !== id));
    if (user) void deleteBazarCloud(id);
    showToast(t.toasts.bazarRemoved);
  };

  const handleAddRiceLog = (draft: Omit<RiceLog, 'id'>) => {
    const log: RiceLog = { ...draft, id: makeSafeId('rice') };
    setRiceLogs((prev) => [log, ...prev]);
    if (user) void createRiceLogCloud(user.uid, log);
    showToast(log.type === 'stock_in' ? t.toasts.riceStockAdded : t.toasts.riceUsageLogged);
  };

  const handleDeleteRiceLog = (id: string) => {
    setRiceLogs((prev) => prev.filter((r) => r.id !== id));
    if (user) void deleteRiceLogCloud(id);
    showToast(t.toasts.riceLogDeleted);
  };

  const handleAddNotice = (draft: Omit<Notice, 'id'>) => {
    const notice: Notice = { ...draft, id: makeSafeId('not') };
    setNotices((prev) => [notice, ...prev]);
    if (user) void upsertNoticeCloud(user.uid, notice, true);
    showToast(t.toasts.noticePublished);
  };

  const handleTogglePin = (id: string) => {
    const target = notices.find((n) => n.id === id);
    if (!target) return;
    const updated = { ...target, pinned: !target.pinned };
    setNotices((prev) => prev.map((n) => (n.id === id ? updated : n)));
    if (user) void upsertNoticeCloud(user.uid, updated, false);
  };

  const handleDeleteNotice = (id: string) => {
    setNotices((prev) => prev.filter((n) => n.id !== id));
    if (user) void deleteNoticeCloud(id);
    showToast(t.toasts.noticeDeleted);
  };

  const handleAddComplaint = (draft: Omit<Complaint, 'id'>) => {
    const cmp: Complaint = { ...draft, id: makeSafeId('cmp') };
    setComplaints((prev) => [cmp, ...prev]);
    if (user) void upsertComplaintCloud(user.uid, cmp, true);
    showToast(t.toasts.complaintSubmitted);
  };

  const handleUpdateComplaintStatus = (id: string, status: ComplaintStatus) => {
    const target = complaints.find((c) => c.id === id);
    if (!target) return;
    const updated = { ...target, status };
    setComplaints((prev) => prev.map((c) => (c.id === id ? updated : c)));
    if (user) void upsertComplaintCloud(user.uid, updated, false);
    showToast(
      fmt(t.toasts.complaintStatusUpdated, {
        status: translateComplaintStatus(status, lang),
      }),
    );
  };

  const handleDeleteComplaint = (id: string) => {
    setComplaints((prev) => prev.filter((c) => c.id !== id));
    if (user) void deleteComplaintCloud(id);
    showToast(t.toasts.complaintDeleted);
  };

  const handleSaveSettings = (next: MessSettings) => {
    setSettings(next);
    if (user) void saveSettingsToCloud(user.uid, next);
  };

  const handleSeedCloudSample = async () => {
    if (isFirebaseSyncDisabled || !user) return;
    await seedSampleWorkspaceToCloud(user.uid, {
      settings,
      members: SEED_MEMBERS,
    });
    const refreshed = await loadWorkspaceFromCloud(user.uid);
    if (refreshed.settings) setSettings(refreshed.settings);
    setMembers(refreshed.members);
    showToast(t.toasts.sampleMembersLoaded);
  };

  const handleResetDemoData = () => {
    setSettings(SEED_SETTINGS);
    setMembers(SEED_MEMBERS);
    setMeals(SEED_MEALS);
    setDailyDeductions(SEED_DAILY_DEDUCTIONS);
    setAccountTransactions(SEED_ACCOUNT_TRANSACTIONS);
    setDeposits(SEED_DEPOSITS);
    setBazars(SEED_BAZARS);
    setRiceLogs(SEED_RICE_LOGS);
    setNotices(SEED_NOTICES);
    setComplaints(SEED_COMPLAINTS);
    localStorage.removeItem(STORAGE_KEY);
    showToast(t.toasts.previewReset);
  };

  const isPublicAuthPath = PUBLIC_AUTH_PATHS.has(location.pathname);

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-[#F4F5F7] flex items-center justify-center p-6">
        <div className="inline-flex items-center gap-2.5 text-sm font-medium text-[#525866]">
          <Loader2 className="w-4 h-4 animate-spin text-[#111214]" />
          <span>{t.authPages.checkingSession}</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    if (!isPublicAuthPath) {
      return <Navigate to="/login" replace />;
    }
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/super-admin/login" element={<SuperAdminLoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/pending-approval" element={<PendingApprovalPage />} />
        <Route path="/account-rejected" element={<AccountRejectedPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  const homeDashboardPath = getDashboardPathForRole(
    role,
    backendUser?.accountStatus ?? 'active',
  );

  const dashboardElement = (
    <DashboardView
      todayDate={TODAY_DATE}
      settings={settings}
      members={members}
      meals={meals}
      deposits={deposits}
      bazars={bazars}
      riceLogs={riceLogs}
      dailyDeductions={dailyDeductions}
      accountTransactions={accountTransactions}
      transactions={transactions}
      notices={notices}
      complaints={complaints}
      isSamplePreview={false}
      onNavigate={handleNavigateSection}
      onQuickToggleMeal={handleQuickToggleMeal}
      onQuickResolveComplaint={(id) =>
        handleUpdateComplaintStatus(id, 'Resolved')
      }
      onOpenQuickBazar={() => {
        setOpenBazarModal(true);
        navigate('/bazar');
      }}
    />
  );

  const currentDisplayName = backendUser?.displayName || user?.displayName || settings.managerName;
  const currentEmail = backendUser?.email || user?.email || null;
  const isStaffWithAlerts =
    role === 'Super Admin' ||
    role === 'Admin' ||
    role === 'Manager' ||
    hasPermission('complaints:resolve');
  const isStaffWithGlobalData =
    role === 'Super Admin' || role === 'Admin' || role === 'Manager';
  const sidebarComplaintsCount = isStaffWithAlerts ? openComplaintsCount : 0;
  const sidebarNotificationsCount = isStaffWithGlobalData ? unreadNotificationsCount : 0;

  return (
    <div className="min-h-screen bg-[#F4F5F7] text-[#141518] flex">
      <div className="print:hidden">
        <Sidebar
          onLogout={handleRequestLogout}
          openComplaintsCount={sidebarComplaintsCount}
          unreadNotificationsCount={sidebarNotificationsCount}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          messName={settings.messName}
        />
      </div>

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          activeRoute={activeRoute}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          managerName={currentDisplayName}
          userEmail={currentEmail}
          isCloudSignedIn={Boolean(user)}
          onSignInGoogle={handleSignInGoogle}
          onLogout={handleRequestLogout}
          members={isStaffWithGlobalData ? members : []}
          transactions={isStaffWithGlobalData ? transactions : []}
          notices={isStaffWithGlobalData ? notices : []}
          complaints={isStaffWithAlerts ? complaints : []}
          riceRemainingKg={isStaffWithGlobalData ? riceStock.remainingKg : settings.riceAlertThresholdKg + 1}
          riceThresholdKg={settings.riceAlertThresholdKg}
        />

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          {cloudLoading && (
            <div className="mb-4 px-4 py-2.5 rounded-xl bg-white border border-black/[0.06] text-xs text-[#525866]">
              {t.app.syncingCloud}
            </div>
          )}

          <Routes>
            <Route path="/" element={<Navigate to={homeDashboardPath} replace />} />
            <Route path="/login" element={<Navigate to={homeDashboardPath} replace />} />
            <Route path="/register" element={<Navigate to={homeDashboardPath} replace />} />
            <Route path="/super-admin/login" element={<Navigate to={homeDashboardPath} replace />} />
            <Route path="/pending-approval" element={<Navigate to={homeDashboardPath} replace />} />
            <Route path="/account-rejected" element={<Navigate to={homeDashboardPath} replace />} />
            {/* Role-Specific Dashboards */}
            <Route
              path="/admin/dashboard"
              element={
                <RoleGuard allowed={['Super Admin', 'Admin']}>
                  {dashboardElement}
                </RoleGuard>
              }
            />
            <Route
              path="/manager/dashboard"
              element={
                <RoleGuard allowed={['Super Admin', 'Admin', 'Manager']}>
                  {dashboardElement}
                </RoleGuard>
              }
            />
            <Route
              path="/assistant/dashboard"
              element={
                <RoleGuard allowed={['Super Admin', 'Admin', 'Manager', 'Assistant Manager']}>
                  <AssistantDashboardPage />
                </RoleGuard>
              }
            />

            {/* Member Personal Portal (10 strictly personal pages backed by real PostgreSQL APIs) */}
            <Route path="/member/dashboard" element={<MemberDashboardPage />} />
            <Route path="/member/my-meal" element={<MemberMyMealPage />} />
            <Route path="/member/my-account" element={<MemberAccountPage />} />
            <Route path="/member/meal-history" element={<MemberMealHistoryPage />} />
            <Route path="/member/payments" element={<MemberPaymentsPage />} />
            <Route path="/member/notices" element={<MemberNoticesPage />} />
            <Route path="/member/notifications" element={<MemberNotificationsPage />} />
            <Route path="/member/complaints" element={<MemberComplaintsPage />} />
            <Route path="/member/profile" element={<MemberProfilePage />} />
            <Route path="/member/settings" element={<MemberSettingsPage />} />

            {/* Super Admin Only Routes */}
            <Route
              path="/admin/approvals"
              element={
                <RoleGuard allowed={['Super Admin']}>
                  <AdminApprovalsPage />
                </RoleGuard>
              }
            />
            <Route
              path="/admin/roles"
              element={
                <RoleGuard allowed={['Super Admin']}>
                  <AdminRolesPage />
                </RoleGuard>
              }
            />

            {/* Strictly Permission-Gated Management Routes */}
            <Route
              path="/members"
              element={
                <PermissionGuard requiredAny={['members:manage']}>
                  <MembersView
                    members={members}
                    summaries={summaries}
                    todayDate={TODAY_DATE}
                    onAddMember={handleAddMember}
                    onUpdateMember={handleUpdateMember}
                    onDeleteMember={handleDeleteMember}
                  />
                </PermissionGuard>
              }
            />
            <Route
              path="/meals"
              element={
                <PermissionGuard
                  requiredAny={[
                    'meals:execute_deduction',
                    'meals:override_lock',
                    'meals:configure_window',
                  ]}
                >
                  <MealManagementView
                    members={members}
                    meals={meals}
                    settings={settings}
                    dailyDeductions={dailyDeductions}
                    todayDate={TODAY_DATE}
                    onSetSingleMealStatus={handleSetSingleMealStatus}
                    onSetAllMealsForDate={handleSetAllMealsForDate}
                    onRunDailyDeduction={handleRunDailyDeduction}
                    onUpdateMealWindow={handleUpdateMealWindow}
                  />
                </PermissionGuard>
              }
            />
            <Route
              path="/money"
              element={
                <PermissionGuard requiredAny={['money:manage_deposits']}>
                  <MoneyManagementView
                    members={members}
                    deposits={deposits}
                    summaries={summaries}
                    settings={settings}
                    accountTransactions={accountTransactions}
                    todayDate={TODAY_DATE}
                    onAddDeposit={handleAddDeposit}
                    onDeleteDeposit={handleDeleteDeposit}
                  />
                </PermissionGuard>
              }
            />
            <Route
              path="/bazar"
              element={
                <PermissionGuard requiredAny={['bazar:manage']}>
                  <BazarManagementView
                    members={members}
                    bazars={bazars}
                    todayDate={TODAY_DATE}
                    onAddBazar={handleAddBazar}
                    onDeleteBazar={handleDeleteBazar}
                    openModalOnMount={openBazarModal}
                    onModalHandled={() => setOpenBazarModal(false)}
                  />
                </PermissionGuard>
              }
            />
            <Route
              path="/rice"
              element={
                <PermissionGuard requiredAny={['rice:manage']}>
                  <RiceManagementView
                    members={members}
                    riceLogs={riceLogs}
                    todayDate={TODAY_DATE}
                    thresholdKg={settings.riceAlertThresholdKg}
                    onAddRiceLog={handleAddRiceLog}
                    onDeleteRiceLog={handleDeleteRiceLog}
                  />
                </PermissionGuard>
              }
            />
            <Route
              path="/dues"
              element={
                <RoleGuard allowed={['Super Admin', 'Admin', 'Manager']}>
                  <DueManagementPage />
                </RoleGuard>
              }
            />
            <Route
              path="/budget"
              element={
                <PermissionGuard requiredAny={['budget:manage']}>
                  <MonthlyBudgetPage />
                </PermissionGuard>
              }
            />
            <Route
              path="/receipts"
              element={
                <PermissionGuard
                  allowRoles={['Super Admin', 'Admin', 'Manager']}
                  requiredAny={['money:manage_deposits']}
                >
                  <PaymentReceiptsPage />
                </PermissionGuard>
              }
            />
            <Route
              path="/notices-complaints"
              element={
                <PermissionGuard requiredAny={['notices:publish', 'complaints:resolve']}>
                  <NoticesComplaintsPage
                    notices={notices}
                    complaints={complaints}
                    members={members}
                    managerName={currentDisplayName}
                    todayDate={TODAY_DATE}
                    onAddNotice={handleAddNotice}
                    onTogglePin={handleTogglePin}
                    onDeleteNotice={handleDeleteNotice}
                    onAddComplaint={handleAddComplaint}
                    onUpdateComplaintStatus={handleUpdateComplaintStatus}
                    onDeleteComplaint={handleDeleteComplaint}
                  />
                </PermissionGuard>
              }
            />
            <Route
              path="/notifications"
              element={
                <RoleGuard allowed={['Super Admin', 'Admin', 'Manager']}>
                  <NotificationsPage />
                </RoleGuard>
              }
            />
            <Route
              path="/transactions"
              element={
                <PermissionGuard
                  allowRoles={['Super Admin', 'Admin', 'Manager']}
                  requiredAny={['money:manage_deposits']}
                >
                  <TransactionsView transactions={transactions} />
                </PermissionGuard>
              }
            />
            <Route
              path="/notices"
              element={
                <PermissionGuard requiredAny={['notices:publish']}>
                  <NoticesView
                    notices={notices}
                    managerName={currentDisplayName}
                    todayDate={TODAY_DATE}
                    onAddNotice={handleAddNotice}
                    onTogglePin={handleTogglePin}
                    onDeleteNotice={handleDeleteNotice}
                  />
                </PermissionGuard>
              }
            />
            <Route
              path="/complaints"
              element={
                <PermissionGuard requiredAny={['complaints:resolve']}>
                  <ComplaintsView
                    members={members}
                    complaints={complaints}
                    todayDate={TODAY_DATE}
                    onAddComplaint={handleAddComplaint}
                    onUpdateStatus={handleUpdateComplaintStatus}
                    onDeleteComplaint={handleDeleteComplaint}
                  />
                </PermissionGuard>
              }
            />
            <Route
              path="/reports"
              element={
                <PermissionGuard requiredAny={['reports:export']}>
                  <ReportsView
                    settings={settings}
                    totalOnMeals={totalOnMeals}
                    totalBazar={totalBazar}
                    totalRice={totalRice}
                    totalDeposits={totalDeposits}
                    summaries={summaries}
                    accountTransactions={accountTransactions}
                  />
                </PermissionGuard>
              }
            />
            <Route
              path="/activity-log"
              element={
                <PermissionGuard requiredAny={['activity:view']}>
                  <ActivityLogPage />
                </PermissionGuard>
              }
            />
            <Route
              path="/settings"
              element={
                <RoleGuard allowed={['Super Admin', 'Admin']}>
                  <SettingsView
                    settings={settings}
                    userEmail={currentEmail}
                    isCloudSignedIn={Boolean(user)}
                    onSaveSettings={handleSaveSettings}
                    onSignInGoogle={handleSignInGoogle}
                    onSeedCloudSample={handleSeedCloudSample}
                    onResetDemoData={handleResetDemoData}
                  />
                </RoleGuard>
              }
            />
            <Route path="*" element={<Navigate to={homeDashboardPath} replace />} />
          </Routes>
          </main>
        </div>

        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-[#111214] text-white text-sm font-medium shadow-lg border border-white/10 print:hidden"
          >
            {toast}
          </div>
        )}

        {logoutModalOpen && (
          <div
            className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
          >
            <div className="w-full max-w-sm bg-white rounded-[24px] border border-black/[0.08] shadow-xl p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-[#141518]">
                {t.authPages.logoutConfirmTitle}
              </h2>
              <p className="text-sm text-[#525866] leading-relaxed">
                {t.authPages.logoutConfirmDesc}
              </p>
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={loggingOut}
                  onClick={() => setLogoutModalOpen(false)}
                  className="h-10 px-4 rounded-xl bg-[#F4F5F7] text-sm font-medium text-[#374151] hover:bg-[#E5E7EB] cursor-pointer"
                >
                  {t.authPages.logoutCancel}
                </button>
                <button
                  type="button"
                  disabled={loggingOut}
                  onClick={() => void handleConfirmLogout()}
                  className="h-10 px-4 rounded-xl bg-[#9F1239] text-white text-sm font-semibold hover:bg-[#881337] disabled:opacity-60 inline-flex items-center gap-2 cursor-pointer"
                >
                  {loggingOut && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {loggingOut
                      ? t.authPages.signingOut
                      : t.authPages.logoutConfirmButton}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}

        <BackendAuthModal onSignInGoogle={handleSignInGoogle} />
      </div>
  );
}

function AppWithAuthAndI18n() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    if (isFirebaseSyncDisabled) {
      setUser(null);
      setAuthReady(true);
      return;
    }
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  return (
    <I18nProvider userUid={user?.uid ?? null}>
      <AuthContextProvider
        userId={user?.uid ?? null}
        displayName={user?.displayName || SEED_SETTINGS.managerName}
        email={user?.email || null}
        isCloudSignedIn={Boolean(user)}
      >
        <MessManagerShell user={user} authReady={authReady} />
      </AuthContextProvider>
    </I18nProvider>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppWithAuthAndI18n />
    </ErrorBoundary>
  );
}
