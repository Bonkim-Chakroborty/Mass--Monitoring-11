import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Bell,
  CalendarDays,
  CheckCircle2,
  Clock3,
  KeyRound,
  Loader2,
  Lock,
  Megaphone,
  MessageSquareWarning,
  ReceiptText,
  UserCircle2,
  UtensilsCrossed,
  Wallet,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { LanguageSwitcher } from '../../components/LanguageSwitcher';
import { useAuthContext } from '../../contexts/AuthContext';
import { useI18n } from '../../i18n/I18nContext';
import { backendApi } from '../../services/backendApi';
import { phase4Api, type PaymentReceiptRow } from '../../services/phase4Api';
import { NotificationCenterPanel } from '../../components/phase4/NotificationCenterPanel';
import { ReceiptPreviewModal } from '../../components/phase4/ReceiptPreviewModal';

function toNum(v: string | number | null | undefined): number {
  const n = Number(v ?? 0);
  return Number.isFinite(n) ? n : 0;
}

function LoadingPanel() {
  const { t } = useI18n();
  return (
    <div className="bg-white rounded-[22px] border border-black/[0.06] py-16 flex items-center justify-center gap-2 text-sm text-[#6B7280]">
      <Loader2 className="w-4 h-4 animate-spin" />
      <span>{t.memberPortal.loadingText}</span>
    </div>
  );
}

// ============================================================
// 1. MEMBER DASHBOARD (/member/dashboard)
// Strictly personal overview — ZERO global mess management data
// ============================================================
export function MemberDashboardPage() {
  const { t, fmt, num, bdt } = useI18n();
  const { backendUser } = useAuthContext();
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [mealData, setMealData] = useState<Awaited<ReturnType<typeof backendApi.getMyMealsToday>> | null>(null);
  const [account, setAccount] = useState<{
    balance: string;
    totalDeposited: string;
    totalMealDeducted: string;
    totalOtherCharges: string;
  } | null>(null);
  const [txs, setTxs] = useState<Awaited<ReturnType<typeof backendApi.getMyTransactions>>['transactions']>([]);
  const [notices, setNotices] = useState<Awaited<ReturnType<typeof backendApi.getNotices>>['notices']>([]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [m, a, tx, n] = await Promise.all([
        backendApi.getMyMealsToday(),
        backendApi.getMyAccounts(),
        backendApi.getMyTransactions(),
        backendApi.getNotices(),
      ]);
      setMealData(m);
      setAccount(a.memberAccounts[0] ?? null);
      setTxs(tx.transactions.slice(0, 5));
      setNotices(n.notices.slice(0, 3));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load your dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const myTodayMeal = mealData?.meals[0];
  const currentStatus = myTodayMeal?.status ?? 'OFF';
  const canToggle = Boolean(mealData?.windowOpen && !mealData?.finalized && backendUser?.memberId);

  const handleToggle = async (nextStatus: 'ON' | 'OFF') => {
    if (!canToggle || busy) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await backendApi.setMealStatus({ status: nextStatus });
      setNotice(t.memberPortal.mealUpdatedNotice);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update meal status.');
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingPanel />;

  const balanceVal = toNum(account?.balance);
  const depositedVal = toNum(account?.totalDeposited);
  const mealCostVal = toNum(account?.totalMealDeducted);
  const dueVal = balanceVal < 0 ? Math.abs(balanceVal) : 0;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-[#111214] text-white rounded-[24px] p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="inline-block px-2.5 py-1 rounded-lg bg-[#C6F432] text-[#111214] text-[11px] font-semibold mb-2">
            {t.phase1.roleMember} · {t.memberPortal.personalNote}
          </span>
          <h2 className="font-display text-2xl font-bold tracking-tight">
            {fmt(t.memberPortal.welcomeTitle, { name: backendUser?.displayName || '' })}
          </h2>
          <p className="text-sm text-[#A0A5B1] mt-1">{t.memberPortal.welcomeSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!canToggle || busy}
            onClick={() => void handleToggle(currentStatus === 'ON' ? 'OFF' : 'ON')}
            className={`h-11 px-5 rounded-xl text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
              currentStatus === 'ON'
                ? 'bg-white/10 text-white hover:bg-white/20'
                : 'bg-[#C6F432] text-[#111214] hover:bg-[#B8E628]'
            }`}
          >
            {busy ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <UtensilsCrossed className="w-4 h-4" />
            )}
            <span>
              {currentStatus === 'ON'
                ? t.memberPortal.turnMealOff
                : t.memberPortal.turnMealOn}
            </span>
          </button>
        </div>
      </div>

      {!backendUser?.memberId && (
        <div className="rounded-2xl bg-[#FEF9C3] border border-[#FDE047] px-4 py-3 text-sm text-[#854D0E]">
          {t.memberPortal.noLinkedMemberWarning}
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-2xl bg-[#FFF1F2] border border-[#FECDD3] px-4 py-3 text-sm font-medium text-[#9F1239]">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" className="rounded-2xl bg-[#E6F6EC] border border-[#BBE5C8] px-4 py-3 text-sm font-medium text-[#14532D]">
          {notice}
        </div>
      )}

      {/* Personal Pastel Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-[22px] bg-[#EFFAD4] border border-black/[0.04] p-5">
          <div className="text-xs font-medium text-[#3F6212]">{t.memberPortal.cardTodayMeal}</div>
          <div className="font-display text-2xl font-bold text-[#141518] mt-2">
            {myTodayMeal
              ? myTodayMeal.status === 'ON'
                ? t.memberPortal.mealOnLabel
                : t.memberPortal.mealOffLabel
              : t.memberPortal.mealNotSet}
          </div>
          <div className="text-[11px] text-[#3F6212] mt-1.5">
            {mealData?.finalized
              ? t.memberPortal.finalizedLabel
              : mealData?.windowOpen
                ? t.memberPortal.windowOpenLabel
                : t.memberPortal.windowClosedLabel}
          </div>
        </div>

        <div className="rounded-[22px] bg-white border border-black/[0.06] p-5">
          <div className="text-xs font-medium text-[#6B7280]">{t.memberPortal.cardBalance}</div>
          <div className={`font-display font-mono-num text-2xl font-bold mt-2 ${balanceVal < 0 ? 'text-[#9F1239]' : 'text-[#141518]'}`}>
            {bdt(balanceVal)}
          </div>
          <div className="text-[11px] text-[#6B7280] mt-1.5">
            {t.memberPortal.cardMealRate}: {bdt(toNum(mealData?.mealSettings?.fixedMealRate))}
          </div>
        </div>

        <div className="rounded-[22px] bg-[#EFEAFE] border border-black/[0.04] p-5">
          <div className="text-xs font-medium text-[#4338CA]">{t.memberPortal.cardDeposited}</div>
          <div className="font-display font-mono-num text-2xl font-bold text-[#141518] mt-2">
            {bdt(depositedVal)}
          </div>
          <div className="text-[11px] text-[#4338CA] mt-1.5">{t.memberPortal.paymentsTitle}</div>
        </div>

        <div className="rounded-[22px] bg-white border border-black/[0.06] p-5">
          <div className="text-xs font-medium text-[#6B7280]">
            {dueVal > 0 ? t.memberPortal.cardCurrentDue : t.memberPortal.cardMealCost}
          </div>
          <div className="font-display font-mono-num text-2xl font-bold text-[#141518] mt-2">
            {bdt(dueVal > 0 ? dueVal : mealCostVal)}
          </div>
          <div className="text-[11px] text-[#6B7280] mt-1.5">
            {fmt(t.memberPortal.mealWindowHours, {
              open: num(mealData?.mealSettings?.openingTime ?? '06:00'),
              close: num(mealData?.mealSettings?.closingTime ?? '21:00'),
            })}
          </div>
        </div>
      </div>

      {/* Bottom Two-Column Personal Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white rounded-[22px] border border-black/[0.06] p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-bold text-[#141518]">
              {t.memberPortal.recentTransactionsTitle}
            </h3>
            <Link
              to="/member/payments"
              className="text-xs font-semibold text-[#4338CA] hover:underline inline-flex items-center gap-1"
            >
              <span>{t.memberPortal.viewAllLink}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {txs.length === 0 ? (
            <p className="text-sm text-[#6B7280] py-8 text-center">{t.memberPortal.noTransactionsYet}</p>
          ) : (
            <div className="divide-y divide-neutral-100">
              {txs.map((tx) => (
                <div key={tx.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <div className="font-medium text-[#141518] truncate">{tx.description}</div>
                    <div className="text-xs text-[#6B7280] font-mono-num">{num(tx.txDate)}</div>
                  </div>
                  <div
                    className={`font-mono-num font-semibold shrink-0 ${
                      tx.direction === 'credit' ? 'text-[#15803D]' : 'text-[#9F1239]'
                    }`}
                  >
                    {tx.direction === 'credit' ? '+' : '-'}
                    {bdt(toNum(tx.amount))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white rounded-[22px] border border-black/[0.06] p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-bold text-[#141518]">
              {t.memberPortal.latestNoticesTitle}
            </h3>
            <Link
              to="/member/notices"
              className="text-xs font-semibold text-[#4338CA] hover:underline inline-flex items-center gap-1"
            >
              <span>{t.memberPortal.viewAllLink}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {notices.length === 0 ? (
            <p className="text-sm text-[#6B7280] py-8 text-center">{t.memberPortal.noNoticesYet}</p>
          ) : (
            <div className="space-y-3">
              {notices.map((n) => (
                <div key={n.id} className="rounded-xl bg-[#F4F5F7] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#141518] truncate">{n.title}</span>
                    {n.pinned && (
                      <span className="text-[10px] font-semibold bg-[#111214] text-[#C6F432] px-1.5 py-0.5 rounded shrink-0">
                        {t.memberPortal.pinnedLabel}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#525866] mt-1 line-clamp-2">{n.body}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================
// 2. MY MEAL (/member/my-meal)
// ============================================================
export function MemberMyMealPage() {
  const { t, fmt, num, bdt } = useI18n();
  const { backendUser } = useAuthContext();
  const [data, setData] = useState<Awaited<ReturnType<typeof backendApi.getMyMealsToday>> | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await backendApi.getMyMealsToday());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load meal status.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const setStatus = async (status: 'ON' | 'OFF') => {
    if (busy) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await backendApi.setMealStatus({ status });
      setNotice(t.memberPortal.mealUpdatedNotice);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update meal.');
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingPanel />;

  const myMeal = data?.meals[0];
  const canToggle = Boolean(data?.windowOpen && !data?.finalized && backendUser?.memberId);

  return (
    <div className="max-w-2xl space-y-5">
      <div className="bg-white rounded-[24px] border border-black/[0.06] p-6 sm:p-8 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#141518]">{t.nav.myMeal}</h2>
            <p className="text-sm text-[#525866] mt-1">
              {fmt(t.memberPortal.mealWindowHours, {
                open: num(data?.mealSettings?.openingTime ?? '06:00'),
                close: num(data?.mealSettings?.closingTime ?? '21:00'),
              })}
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold ${
              data?.finalized
                ? 'bg-[#EFEAFE] text-[#4338CA]'
                : data?.windowOpen
                  ? 'bg-[#E6F6EC] text-[#14532D]'
                  : 'bg-[#FFF1F2] text-[#9F1239]'
            }`}
          >
            {data?.windowOpen && !data?.finalized ? (
              <CheckCircle2 className="w-3.5 h-3.5" />
            ) : (
              <Lock className="w-3.5 h-3.5" />
            )}
            <span>
              {data?.finalized
                ? t.memberPortal.finalizedLabel
                : data?.windowOpen
                  ? t.memberPortal.windowOpenLabel
                  : t.memberPortal.windowClosedLabel}
            </span>
          </span>
        </div>

        {error && (
          <div role="alert" className="rounded-xl bg-[#FFF1F2] border border-[#FECDD3] px-4 py-3 text-xs font-medium text-[#9F1239]">
            {error}
          </div>
        )}
        {notice && (
          <div role="status" className="rounded-xl bg-[#E6F6EC] border border-[#BBE5C8] px-4 py-3 text-xs font-medium text-[#14532D]">
            {notice}
          </div>
        )}

        <div className="rounded-2xl bg-[#F4F5F7] p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-[#6B7280]">{num(data?.date ?? '')}</div>
            <div className="font-display text-3xl font-bold text-[#141518] mt-1">
              {myMeal
                ? myMeal.status === 'ON'
                  ? t.memberPortal.mealOnLabel
                  : t.memberPortal.mealOffLabel
                : t.memberPortal.mealNotSet}
            </div>
            <div className="text-xs text-[#525866] mt-1">
              {t.memberPortal.cardMealRate}: {bdt(toNum(data?.mealSettings?.fixedMealRate))}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={!canToggle || busy || myMeal?.status === 'ON'}
              onClick={() => void setStatus('ON')}
              className="h-11 px-5 rounded-xl bg-[#111214] text-[#C6F432] text-sm font-semibold hover:bg-[#23252A] disabled:opacity-40 cursor-pointer"
            >
              {t.memberPortal.turnMealOn}
            </button>
            <button
              type="button"
              disabled={!canToggle || busy || myMeal?.status === 'OFF'}
              onClick={() => void setStatus('OFF')}
              className="h-11 px-5 rounded-xl bg-white border border-black/[0.1] text-[#141518] text-sm font-semibold hover:bg-[#ECEEF2] disabled:opacity-40 cursor-pointer"
            >
              {t.memberPortal.turnMealOff}
            </button>
          </div>
        </div>

        {!canToggle && (
          <p className="text-xs text-[#6B7280] flex items-center gap-2">
            <Clock3 className="w-4 h-4 shrink-0" />
            <span>{t.memberPortal.mealLockedHint}</span>
          </p>
        )}
      </div>
    </div>
  );
}

// ============================================================
// 3. MY ACCOUNT (/member/my-account)
// ============================================================
export function MemberAccountPage() {
  const { t, bdt } = useI18n();
  const [account, setAccount] = useState<{
    balance: string;
    totalDeposited: string;
    totalMealDeducted: string;
    totalOtherCharges: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    backendApi
      .getMyAccounts()
      .then((res) => setAccount(res.memberAccounts[0] ?? null))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load account.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingPanel />;

  const balance = toNum(account?.balance);
  const due = balance < 0 ? Math.abs(balance) : 0;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-[#141518]">{t.memberPortal.accountTitle}</h2>
        <p className="text-sm text-[#525866] mt-1">{t.memberPortal.accountSubtitle}</p>
      </div>
      {error && (
        <div role="alert" className="rounded-xl bg-[#FFF1F2] border border-[#FECDD3] px-4 py-3 text-sm text-[#9F1239]">
          {error}
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: t.memberPortal.cardBalance, value: bdt(balance), bg: 'bg-[#EFFAD4]' },
          { label: t.memberPortal.cardDeposited, value: bdt(toNum(account?.totalDeposited)), bg: 'bg-white' },
          { label: t.memberPortal.cardMealCost, value: bdt(toNum(account?.totalMealDeducted)), bg: 'bg-[#EFEAFE]' },
          { label: due > 0 ? t.memberPortal.cardCurrentDue : t.memberPortal.totalOtherCharges, value: bdt(due > 0 ? due : toNum(account?.totalOtherCharges)), bg: 'bg-white' },
        ].map((card) => (
          <div key={card.label} className={`${card.bg} rounded-[22px] border border-black/[0.06] p-6`}>
            <Wallet className="w-5 h-5 text-[#141518]/70 mb-3" />
            <div className="text-xs font-medium text-[#525866]">{card.label}</div>
            <div className="font-display font-mono-num text-2xl font-bold text-[#141518] mt-1">
              {card.value}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================
// 4. MEAL HISTORY (/member/meal-history)
// ============================================================
export function MemberMealHistoryPage() {
  const { t, num } = useI18n();
  const [meals, setMeals] = useState<Awaited<ReturnType<typeof backendApi.getMyMealHistory>>['meals']>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    backendApi
      .getMyMealHistory()
      .then((res) => setMeals(res.meals))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load meal history.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingPanel />;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-2xl font-bold text-[#141518]">{t.memberPortal.mealHistoryTitle}</h2>
        <p className="text-sm text-[#525866] mt-1">{t.memberPortal.mealHistorySubtitle}</p>
      </div>
      {error && (
        <div role="alert" className="rounded-xl bg-[#FFF1F2] border border-[#FECDD3] px-4 py-3 text-sm text-[#9F1239]">
          {error}
        </div>
      )}
      <div className="bg-white rounded-[22px] border border-black/[0.06] overflow-hidden">
        {meals.length === 0 ? (
          <div className="py-16 text-center text-sm text-[#6B7280] flex flex-col items-center gap-2">
            <CalendarDays className="w-6 h-6 text-[#9CA3AF]" />
            <span>{t.memberPortal.noMealsYet}</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-neutral-100 text-[11px] font-semibold text-[#6B7280] uppercase">
                  <th className="py-3.5 px-5">{t.memberPortal.colDate}</th>
                  <th className="py-3.5 px-5">{t.memberPortal.colStatus}</th>
                  <th className="py-3.5 px-5">{t.memberPortal.colLocked}</th>
                  <th className="py-3.5 px-5">{t.memberPortal.colNote}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {meals.map((m) => (
                  <tr key={m.id}>
                    <td className="py-3.5 px-5 font-mono-num">{num(m.mealDate)}</td>
                    <td className="py-3.5 px-5">
                      <span
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                          m.status === 'ON'
                            ? 'bg-[#E6F6EC] text-[#14532D]'
                            : 'bg-[#F4F5F7] text-[#525866]'
                        }`}
                      >
                        {m.status === 'ON' ? t.memberPortal.mealOnLabel : t.memberPortal.mealOffLabel}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-xs text-[#525866]">
                      {m.locked ? t.memberPortal.lockedYes : t.memberPortal.lockedNo}
                    </td>
                    <td className="py-3.5 px-5 text-xs text-[#525866]">{m.note || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================
// 5. PAYMENTS & RECEIPTS (/member/payments)
// ============================================================
export function MemberPaymentsPage() {
  const { t, num, bdt } = useI18n();
  const [txs, setTxs] = useState<Awaited<ReturnType<typeof backendApi.getMyTransactions>>['transactions']>([]);
  const [receipts, setReceipts] = useState<PaymentReceiptRow[]>([]);
  const [activeReceipt, setActiveReceipt] = useState<PaymentReceiptRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([backendApi.getMyTransactions(), phase4Api.listReceipts({ limit: 50 })])
      .then(([txRes, recRes]) => {
        setTxs(txRes.transactions);
        setReceipts(recRes.receipts);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load payments.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingPanel />;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-[#141518]">{t.memberPortal.paymentsTitle}</h2>
        <p className="text-sm text-[#525866] mt-1">{t.memberPortal.paymentsSubtitle}</p>
      </div>
      {error && (
        <div role="alert" className="rounded-xl bg-[#FFF1F2] border border-[#FECDD3] px-4 py-3 text-sm text-[#9F1239]">
          {error}
        </div>
      )}

      {/* Member's Own Confirmed Payment Receipts */}
      {receipts.length > 0 && (
        <div className="bg-white rounded-[22px] border border-black/[0.06] overflow-hidden">
          <div className="px-5 py-4 border-b border-neutral-100">
            <h3 className="font-display text-base font-bold text-[#141518]">
              {t.phase4.receipts.title}
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-neutral-100 text-[11px] font-semibold text-[#6B7280] uppercase">
                  <th className="py-3 px-5">{t.phase4.receipts.colReceiptNo}</th>
                  <th className="py-3 px-4">{t.phase4.receipts.colDate}</th>
                  <th className="py-3 px-4">{t.phase4.receipts.colMethod}</th>
                  <th className="py-3 px-4 text-right">{t.phase4.receipts.colAmount}</th>
                  <th className="py-3 px-5 text-right">{t.phase4.common.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {receipts.map((r) => (
                  <tr key={r.id}>
                    <td className="py-3 px-5 font-mono text-xs font-bold text-[#4338CA]">
                      {r.receiptNumber}
                    </td>
                    <td className="py-3 px-4 font-mono-num text-xs text-[#525866]">
                      {num(r.paymentDate)}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#374151]">{r.method}</td>
                    <td className="py-3 px-4 text-right font-mono-num font-bold text-[#14532D]">
                      {bdt(toNum(r.amount))}
                    </td>
                    <td className="py-3 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => setActiveReceipt(r)}
                        className="h-8 px-3 rounded-lg bg-[#111214] text-[#C6F432] text-xs font-semibold hover:bg-[#23252A] cursor-pointer"
                      >
                        {t.phase4.common.view} / PDF
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Personal Ledger History */}
      <div className="bg-white rounded-[22px] border border-black/[0.06] overflow-hidden">
        {txs.length === 0 ? (
          <div className="py-16 text-center text-sm text-[#6B7280] flex flex-col items-center gap-2">
            <ReceiptText className="w-6 h-6 text-[#9CA3AF]" />
            <span>{t.memberPortal.noTransactionsYet}</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-neutral-100 text-[11px] font-semibold text-[#6B7280] uppercase">
                  <th className="py-3.5 px-5">{t.memberPortal.colDate}</th>
                  <th className="py-3.5 px-5">{t.memberPortal.colType}</th>
                  <th className="py-3.5 px-5">{t.memberPortal.colRef}</th>
                  <th className="py-3.5 px-5 text-right">{t.memberPortal.colAmount}</th>
                  <th className="py-3.5 px-5 text-right">{t.memberPortal.colBalanceAfter}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {txs.map((tx) => (
                  <tr key={tx.id}>
                    <td className="py-3.5 px-5 font-mono-num">{num(tx.txDate)}</td>
                    <td className="py-3.5 px-5 font-medium text-[#141518]">{tx.description}</td>
                    <td className="py-3.5 px-5 font-mono text-xs text-[#6B7280]">{tx.reference}</td>
                    <td
                      className={`py-3.5 px-5 text-right font-mono-num font-semibold ${
                        tx.direction === 'credit' ? 'text-[#15803D]' : 'text-[#9F1239]'
                      }`}
                    >
                      {tx.direction === 'credit' ? '+' : '-'}
                      {bdt(toNum(tx.amount))}
                    </td>
                    <td className="py-3.5 px-5 text-right font-mono-num text-[#141518]">
                      {bdt(toNum(tx.balanceAfter))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {activeReceipt && (
        <ReceiptPreviewModal receipt={activeReceipt} onClose={() => setActiveReceipt(null)} />
      )}
    </div>
  );
}

// ============================================================
// 6. NOTICES (/member/notices)
// ============================================================
export function MemberNoticesPage() {
  const { t, num } = useI18n();
  const [notices, setNotices] = useState<Awaited<ReturnType<typeof backendApi.getNotices>>['notices']>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    backendApi
      .getNotices()
      .then((res) => setNotices(res.notices))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingPanel />;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-2xl font-bold text-[#141518]">{t.memberPortal.noticesTitle}</h2>
        <p className="text-sm text-[#525866] mt-1">{t.memberPortal.noticesSubtitle}</p>
      </div>
      {notices.length === 0 ? (
        <div className="bg-white rounded-[22px] border border-black/[0.06] py-16 text-center text-sm text-[#6B7280] flex flex-col items-center gap-2">
          <Megaphone className="w-6 h-6 text-[#9CA3AF]" />
          <span>{t.memberPortal.noNoticesYet}</span>
        </div>
      ) : (
        <div className="space-y-3">
          {notices.map((n) => (
            <div key={n.id} className="bg-white rounded-[22px] border border-black/[0.06] p-5 space-y-2">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-display text-base font-bold text-[#141518]">{n.title}</h3>
                {n.pinned && (
                  <span className="px-2 py-0.5 rounded-lg bg-[#111214] text-[#C6F432] text-[11px] font-semibold shrink-0">
                    {t.memberPortal.pinnedLabel}
                  </span>
                )}
              </div>
              <p className="text-sm text-[#374151] leading-relaxed">{n.body}</p>
              <div className="text-xs text-[#6B7280]">
                {n.authorName} · {num(n.publishDate)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================================
// 7. NOTIFICATIONS (/member/notifications)
// ============================================================
export function MemberNotificationsPage() {
  return <NotificationCenterPanel />;
}

// ============================================================
// 8. COMPLAINTS (/member/complaints)
// ============================================================
export function MemberComplaintsPage() {
  const { t, num } = useI18n();
  const [complaints, setComplaints] = useState<Awaited<ReturnType<typeof backendApi.getMyComplaints>>['complaints']>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Food Quality');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await backendApi.getMyComplaints();
      setComplaints(res.complaints);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await backendApi.submitComplaint({
        title: title.trim(),
        category,
        description: description.trim(),
      });
      setTitle('');
      setDescription('');
      setNotice(t.memberPortal.complaintSubmittedNotice);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit complaint.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-[#141518]">{t.memberPortal.complaintsTitle}</h2>
        <p className="text-sm text-[#525866] mt-1">{t.memberPortal.complaintsSubtitle}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form onSubmit={handleSubmit} className="lg:col-span-5 bg-white rounded-[22px] border border-black/[0.06] p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-[#141518]">{t.memberPortal.submitComplaintTitle}</h3>
          {error && <div role="alert" className="rounded-xl bg-[#FFF1F2] px-3.5 py-2.5 text-xs text-[#9F1239]">{error}</div>}
          {notice && <div role="status" className="rounded-xl bg-[#E6F6EC] px-3.5 py-2.5 text-xs text-[#14532D]">{notice}</div>}
          <div>
            <label className="block text-xs font-medium text-[#374151] mb-1">{t.memberPortal.complaintTitleLabel}</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full h-10 px-3.5 rounded-xl border border-black/[0.1] text-sm focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#374151] mb-1">{t.memberPortal.complaintCategoryLabel}</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full h-10 px-3.5 rounded-xl border border-black/[0.1] text-sm focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
            >
              <option value="Food Quality">Food Quality</option>
              <option value="Hygiene">Hygiene</option>
              <option value="Billing">Billing</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#374151] mb-1">{t.memberPortal.complaintDescLabel}</label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-black/[0.1] text-sm focus:outline-none focus:ring-2 focus:ring-[#111214]/20 resize-none"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full h-10 rounded-xl bg-[#111214] text-[#C6F432] text-sm font-semibold hover:bg-[#23252A] disabled:opacity-60 cursor-pointer"
          >
            {t.memberPortal.complaintSubmitBtn}
          </button>
        </form>

        <div className="lg:col-span-7 bg-white rounded-[22px] border border-black/[0.06] p-6 space-y-3">
          {loading ? (
            <LoadingPanel />
          ) : complaints.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#6B7280] flex flex-col items-center gap-2">
              <MessageSquareWarning className="w-6 h-6 text-[#9CA3AF]" />
              <span>{t.memberPortal.noComplaintsYet}</span>
            </div>
          ) : (
            complaints.map((c) => (
              <div key={c.id} className="rounded-xl bg-[#F4F5F7] p-4 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="font-semibold text-sm text-[#141518]">{c.title}</div>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-lg bg-white text-[#141518] shrink-0">
                    {c.status}
                  </span>
                </div>
                <p className="text-xs text-[#525866]">{c.description}</p>
                <div className="text-[11px] text-[#6B7280]">{c.category} · {num(c.complaintDate)}</div>
                {c.resolutionNote && (
                  <div className="pt-2 mt-2 border-t border-black/[0.06] text-xs text-[#14532D]">
                    <span className="font-semibold">{t.memberPortal.resolutionNoteLabel}: </span>
                    {c.resolutionNote}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================
// 9. MY PROFILE (/member/profile)
// ============================================================
export function MemberProfilePage() {
  const { t } = useI18n();
  const { backendUser, setAuthModalOpen } = useAuthContext();

  const roleLabel =
    backendUser?.role === 'Super Admin'
      ? t.authPages.roleSuperAdmin
      : backendUser?.role === 'Manager'
        ? t.phase1.roleManager
        : backendUser?.role === 'Assistant Manager'
          ? t.phase1.roleAssistantManager
          : t.phase1.roleMember;

  return (
    <div className="max-w-2xl space-y-5">
      <div>
        <h2 className="font-display text-2xl font-bold text-[#141518]">{t.memberPortal.profileTitle}</h2>
        <p className="text-sm text-[#525866] mt-1">{t.memberPortal.profileSubtitle}</p>
      </div>
      <div className="bg-white rounded-[24px] border border-black/[0.06] p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#111214] text-[#C6F432] flex items-center justify-center shrink-0">
            <UserCircle2 className="w-8 h-8" />
          </div>
          <div>
            <div className="font-display text-xl font-bold text-[#141518]">{backendUser?.displayName}</div>
            <div className="text-sm text-[#6B7280]">{backendUser?.email}</div>
          </div>
        </div>
        <div className="rounded-2xl bg-[#F4F5F7] p-5 space-y-3 text-sm">
          <div className="flex justify-between gap-3">
            <span className="text-[#6B7280]">{t.memberPortal.fieldRole}</span>
            <span className="font-semibold text-[#141518]">{roleLabel}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-[#6B7280]">{t.memberPortal.fieldStatus}</span>
            <span className="font-semibold text-[#15803D]">{backendUser?.accountStatus}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-[#6B7280]">{t.memberPortal.fieldPhone}</span>
            <span className="font-mono tabular-nums text-[#141518]">{backendUser?.phone || '—'}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-[#6B7280]">{t.memberPortal.fieldAddress}</span>
            <span className="text-[#141518] text-right">{backendUser?.address || '—'}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setAuthModalOpen(true)}
          className="h-10 px-5 rounded-xl bg-[#111214] text-[#C6F432] text-sm font-semibold hover:bg-[#23252A] inline-flex items-center gap-2 cursor-pointer"
        >
          <KeyRound className="w-4 h-4" />
          <span>{t.memberPortal.changePasswordBtn}</span>
        </button>
      </div>
    </div>
  );
}

// ============================================================
// 10. MEMBER SETTINGS (/member/settings) — NO system mess settings
// ============================================================
export function MemberSettingsPage() {
  const { t } = useI18n();
  const { setAuthModalOpen } = useAuthContext();

  return (
    <div className="max-w-2xl space-y-5">
      <div>
        <h2 className="font-display text-2xl font-bold text-[#141518]">{t.memberPortal.settingsTitle}</h2>
        <p className="text-sm text-[#525866] mt-1">{t.memberPortal.settingsSubtitle}</p>
      </div>
      <div className="bg-white rounded-[24px] border border-black/[0.06] p-6 space-y-3">
        <h3 className="font-display text-base font-bold text-[#141518]">{t.settings.languageSectionTitle}</h3>
        <p className="text-sm text-[#525866]">{t.settings.languageSectionDesc}</p>
        <div className="pt-1">
          <LanguageSwitcher />
        </div>
      </div>
      <div className="bg-white rounded-[24px] border border-black/[0.06] p-6 space-y-3">
        <h3 className="font-display text-base font-bold text-[#141518]">{t.memberPortal.securitySectionTitle}</h3>
        <p className="text-sm text-[#525866]">{t.memberPortal.securitySectionDesc}</p>
        <button
          type="button"
          onClick={() => setAuthModalOpen(true)}
          className="h-10 px-5 rounded-xl bg-[#111214] text-[#C6F432] text-sm font-semibold hover:bg-[#23252A] inline-flex items-center gap-2 cursor-pointer"
        >
          <KeyRound className="w-4 h-4" />
          <span>{t.memberPortal.changePasswordBtn}</span>
        </button>
      </div>
    </div>
  );
}
