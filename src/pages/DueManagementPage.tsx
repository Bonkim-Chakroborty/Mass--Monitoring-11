import { useCallback, useEffect, useState } from 'react';
import {
  BellRing,
  CheckCircle2,
  Eye,
  Loader2,
  Plus,
  ReceiptText,
  Search,
  Wallet,
  X,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useAuthContext } from '../contexts/AuthContext';
import {
  phase4Api,
  type DueOverviewResponse,
  type DuePaymentHistoryRow,
  type MemberDueRow,
  type PaymentReceiptRow,
} from '../services/phase4Api';
import { ReceiptPreviewModal } from '../components/phase4/ReceiptPreviewModal';

function getCurrentMonthKey(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const m = parts.find((p) => p.type === 'month')?.value ?? '12';
  return `${y}-${m}`;
}

function getTodayDate(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function DueManagementPage() {
  const { t, bdt, num } = useI18n();
  const { role, hasPermission } = useAuthContext();
  const canManagePayments =
    role === 'Super Admin' ||
    role === 'Admin' ||
    role === 'Manager' ||
    hasPermission('money:manage_deposits');

  const [month, setMonth] = useState(getCurrentMonthKey());
  const [tab, setTab] = useState<'members' | 'history'>('members');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [overview, setOverview] = useState<DueOverviewResponse | null>(null);
  const [members, setMembers] = useState<MemberDueRow[]>([]);
  const [history, setHistory] = useState<DuePaymentHistoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Payment Modal
  const [payMember, setPayMember] = useState<MemberDueRow | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<'Cash' | 'bKash' | 'Nagad' | 'Bank'>('Cash');
  const [payDate, setPayDate] = useState(getTodayDate());
  const [payRef, setPayRef] = useState('');
  const [payNotes, setPayNotes] = useState('');
  const [payBusy, setPayBusy] = useState(false);

  // Statement Drawer
  const [statement, setStatement] = useState<Awaited<
    ReturnType<typeof phase4Api.getDueMemberDetail>
  > | null>(null);
  const [statementLoading, setStatementLoading] = useState(false);

  // Receipt Preview
  const [activeReceipt, setActiveReceipt] = useState<PaymentReceiptRow | null>(null);
  const [reminding, setReminding] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((p) => (p === msg ? null : p)), 3500);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ov, mems, hist] = await Promise.all([
        phase4Api.getDueOverview(month),
        phase4Api.getDueMembers({ month, search, status: statusFilter }),
        phase4Api.getDueHistory(),
      ]);
      setOverview(ov);
      setMembers(mems.members);
      setHistory(hist.payments);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load due data.');
    } finally {
      setLoading(false);
    }
  }, [month, search, statusFilter]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openPaymentModal = (m: MemberDueRow) => {
    setPayMember(m);
    const dueNum = Number(m.currentDue);
    setPayAmount(dueNum > 0 ? dueNum.toFixed(2) : '');
    setPayMethod('Cash');
    setPayDate(getTodayDate());
    setPayRef('');
    setPayNotes('');
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payMember) return;
    const amt = Number(payAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setError('Please enter a valid positive payment amount.');
      return;
    }
    setPayBusy(true);
    setError(null);
    try {
      const idempKey =
        payRef.trim() || `due_${payMember.memberId}_${payDate}_${Math.round(amt * 100)}_${Date.now()}`;
      const res = await phase4Api.recordDuePayment({
        memberId: payMember.memberId,
        amount: amt,
        paymentDate: payDate,
        method: payMethod,
        reference: payRef.trim() || undefined,
        notes: payNotes.trim() || undefined,
        idempotencyKey: idempKey,
      });
      setPayMember(null);
      setActiveReceipt(res.receipt);
      showToast(
        t.phase4.due.paymentSuccess.replace('{receipt}', res.receipt.receiptNumber),
      );
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to record payment.');
    } finally {
      setPayBusy(false);
    }
  };

  const handleViewStatement = async (m: MemberDueRow) => {
    setStatementLoading(true);
    setError(null);
    try {
      const detail = await phase4Api.getDueMemberDetail(m.memberId, month);
      setStatement(detail);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load statement.');
    } finally {
      setStatementLoading(false);
    }
  };

  const handleSendReminders = async () => {
    setReminding(true);
    setError(null);
    try {
      const res = await phase4Api.sendDueReminders({ month });
      showToast(t.phase4.due.remindersSent.replace('{count}', num(res.sentCount)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send reminders.');
    } finally {
      setReminding(false);
    }
  };

  const statusBadge = (status: MemberDueRow['status']) => {
    if (status === 'Paid') {
      return (
        <span className="px-2.5 py-0.5 rounded-lg bg-[#E6F6EC] text-[#14532D] text-xs font-semibold">
          {t.phase4.due.statusPaid}
        </span>
      );
    }
    if (status === 'Partially Paid') {
      return (
        <span className="px-2.5 py-0.5 rounded-lg bg-[#FEF3C7] text-[#92400E] text-xs font-semibold">
          {t.phase4.due.statusPartial}
        </span>
      );
    }
    return (
      <span className="px-2.5 py-0.5 rounded-lg bg-[#FFF1F2] text-[#9F1239] text-xs font-semibold">
        {t.phase4.due.statusUnpaid}
      </span>
    );
  };

  const handleOpenReceiptById = async (receiptNumber: string) => {
    try {
      const res = await phase4Api.verifyReceipt(receiptNumber);
      if (res.valid && res.receipt) setActiveReceipt(res.receipt);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Receipt not found.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#141518]">{t.phase4.due.title}</h2>
          <p className="text-sm text-[#525866] mt-1">{t.phase4.due.subtitle}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            aria-label={t.phase4.common.month}
            className="h-10 px-3 rounded-xl bg-white border border-black/[0.08] text-xs font-semibold text-[#141518]"
          />
          {canManagePayments && (
            <button
              type="button"
              disabled={reminding}
              onClick={() => void handleSendReminders()}
              className="h-10 px-4 rounded-xl bg-[#111214] text-[#C6F432] text-xs font-semibold hover:bg-[#23252A] disabled:opacity-60 inline-flex items-center gap-1.5 cursor-pointer"
            >
              {reminding ? <Loader2 className="w-4 h-4 animate-spin" /> : <BellRing className="w-4 h-4" />}
              <span>{t.phase4.due.sendReminders}</span>
            </button>
          )}
        </div>
      </div>

      {toast && (
        <div role="status" className="rounded-xl bg-[#E6F6EC] border border-[#BBE5C8] px-4 py-2.5 text-xs font-medium text-[#14532D] inline-flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{toast}</span>
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-xl bg-[#FFF1F2] border border-[#FECDD3] px-4 py-3 text-xs font-medium text-[#9F1239]">
          {error}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: t.phase4.due.totalDue,
            value: bdt(Number(overview?.totalMessDue ?? 0)),
            bg: 'bg-[#FFF1F2]',
            accent: 'text-[#9F1239]',
          },
          {
            label: t.phase4.due.totalPaid,
            value: bdt(Number(overview?.totalPaid ?? 0)),
            bg: 'bg-[#EFFAD4]',
            accent: 'text-[#14532D]',
          },
          {
            label: t.phase4.due.partialCount,
            value: num(overview?.partialCount ?? 0),
            bg: 'bg-[#FEF3C7]',
            accent: 'text-[#92400E]',
          },
          {
            label: t.phase4.due.unpaidCount,
            value: num(overview?.unpaidCount ?? 0),
            bg: 'bg-white',
            accent: 'text-[#141518]',
          },
        ].map((card) => (
          <div key={card.label} className={`${card.bg} rounded-[22px] border border-black/[0.06] p-5`}>
            <Wallet className={`w-5 h-5 ${card.accent} opacity-75 mb-3`} />
            <div className="text-xs font-medium text-[#525866]">{card.label}</div>
            <div className={`font-display font-mono-num text-2xl font-bold ${card.accent} mt-1`}>
              {card.value}
            </div>
          </div>
        ))}
      </div>

      {/* Tabs & Filters */}
      <div className="bg-white rounded-2xl border border-black/[0.06] p-3 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTab('members')}
            className={`h-9 px-4 rounded-lg text-xs font-semibold cursor-pointer ${
              tab === 'members' ? 'bg-[#111214] text-[#C6F432]' : 'text-[#525866] hover:bg-[#F4F5F7]'
            }`}
          >
            {t.phase4.due.tabMembers}
          </button>
          <button
            type="button"
            onClick={() => setTab('history')}
            className={`h-9 px-4 rounded-lg text-xs font-semibold cursor-pointer ${
              tab === 'history' ? 'bg-[#111214] text-[#C6F432]' : 'text-[#525866] hover:bg-[#F4F5F7]'
            }`}
          >
            {t.phase4.due.tabHistory}
          </button>
        </div>

        {tab === 'members' && (
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <Search className="w-4 h-4 text-[#808691] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.phase4.due.searchPlaceholder}
                className="h-9 pl-9 pr-3 rounded-xl bg-[#F4F5F7] text-xs text-[#141518] focus:outline-none focus:ring-2 focus:ring-[#111214]/15"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 px-3 rounded-xl bg-[#F4F5F7] text-xs font-medium text-[#141518]"
            >
              <option value="All">{t.phase4.common.filterAll}</option>
              <option value="Paid">{t.phase4.due.statusPaid}</option>
              <option value="Partially Paid">{t.phase4.due.statusPartial}</option>
              <option value="Unpaid">{t.phase4.due.statusUnpaid}</option>
            </select>
          </div>
        )}
      </div>

      {/* Main Table */}
      <div className="bg-white rounded-[22px] border border-black/[0.06] overflow-hidden">
        {loading ? (
          <div className="py-16 flex items-center justify-center gap-2 text-sm text-[#525866]">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>{t.phase4.common.loading}</span>
          </div>
        ) : tab === 'members' ? (
          members.length === 0 ? (
            <div className="py-16 text-center text-sm text-[#6B7280]">{t.phase4.due.emptyMembers}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-neutral-100 text-[11px] font-semibold text-[#6B7280] uppercase">
                    <th className="py-3.5 px-4">{t.phase4.due.colMember}</th>
                    <th className="py-3.5 px-3 text-right">{t.phase4.due.colPrevDue}</th>
                    <th className="py-3.5 px-3 text-right">{t.phase4.due.colNewCharges}</th>
                    <th className="py-3.5 px-3 text-right">{t.phase4.due.colPayments}</th>
                    <th className="py-3.5 px-3 text-right">{t.phase4.due.colCurrentDue}</th>
                    <th className="py-3.5 px-3">{t.phase4.due.colLastPayment}</th>
                    <th className="py-3.5 px-3">{t.phase4.due.colStatus}</th>
                    <th className="py-3.5 px-4 text-right">{t.phase4.common.actions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {members.map((m) => (
                    <tr key={m.memberId} className="hover:bg-[#FAFAFB]">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-[#141518]">{m.memberName}</div>
                        <div className="text-xs text-[#6B7280]">{m.phone || m.email || '—'}</div>
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono-num text-[#374151]">
                        {bdt(Number(m.previousDue))}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono-num text-[#374151]">
                        {bdt(Number(m.newCharges))}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono-num text-[#15803D]">
                        {bdt(Number(m.paymentsThisMonth))}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono-num font-bold">
                        <span className={Number(m.currentDue) > 0 ? 'text-[#9F1239]' : 'text-[#14532D]'}>
                          {bdt(Number(m.currentDue))}
                        </span>
                        {Number(m.advanceCredit) > 0 && (
                          <div className="text-[10px] font-medium text-[#15803D]">
                            {t.phase4.due.advanceCredit}: {bdt(Number(m.advanceCredit))}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-xs font-mono-num text-[#525866]">
                        {m.lastPaymentDate ? num(m.lastPaymentDate) : '—'}
                      </td>
                      <td className="py-3.5 px-3">{statusBadge(m.status)}</td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleViewStatement(m)}
                            className="h-8 px-2.5 rounded-lg bg-[#F4F5F7] text-xs font-medium text-[#141518] hover:bg-[#E5E7EB] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>{t.phase4.due.viewStatement}</span>
                          </button>
                          {canManagePayments && (
                            <button
                              type="button"
                              onClick={() => openPaymentModal(m)}
                              className="h-8 px-2.5 rounded-lg bg-[#111214] text-[#C6F432] text-xs font-semibold hover:bg-[#23252A] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>{t.phase4.due.recordPayment}</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : history.length === 0 ? (
          <div className="py-16 text-center text-sm text-[#6B7280]">{t.phase4.due.emptyHistory}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-neutral-100 text-[11px] font-semibold text-[#6B7280] uppercase">
                  <th className="py-3.5 px-4">{t.phase4.receipts.colDate}</th>
                  <th className="py-3.5 px-4">{t.phase4.due.colMember}</th>
                  <th className="py-3.5 px-4">{t.phase4.receipts.colMethod}</th>
                  <th className="py-3.5 px-4">{t.phase4.common.reference}</th>
                  <th className="py-3.5 px-4 text-right">{t.phase4.receipts.colAmount}</th>
                  <th className="py-3.5 px-4 text-right">{t.phase4.due.colReceipt}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {history.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3.5 px-4 font-mono-num text-xs">{num(p.txDate)}</td>
                    <td className="py-3.5 px-4 font-medium text-[#141518]">{p.memberName}</td>
                    <td className="py-3.5 px-4 text-xs text-[#525866]">{p.method}</td>
                    <td className="py-3.5 px-4 font-mono text-xs text-[#6B7280]">{p.reference}</td>
                    <td className="py-3.5 px-4 text-right font-mono-num font-bold text-[#15803D]">
                      {bdt(Number(p.amount))}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {p.receiptNumber ? (
                        <button
                          type="button"
                          onClick={() => void handleOpenReceiptById(p.receiptNumber!)}
                          className="h-7 px-2.5 rounded-lg bg-[#EFEAFE] text-[#4338CA] text-xs font-mono font-semibold hover:bg-[#E0D7FE] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <ReceiptText className="w-3 h-3" />
                          <span>{p.receiptNumber}</span>
                        </button>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Record Payment Modal */}
      {payMember && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <form
            onSubmit={(e) => void handleRecordPayment(e)}
            className="w-full max-w-md bg-white rounded-[24px] shadow-xl p-6 space-y-4 border border-black/[0.08]"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#141518]">
                {t.phase4.due.modalTitle}
              </h3>
              <button
                type="button"
                onClick={() => setPayMember(null)}
                aria-label={t.phase4.common.close}
                className="w-8 h-8 rounded-lg hover:bg-[#F4F5F7] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="rounded-xl bg-[#F4F5F7] px-4 py-3 text-xs flex items-center justify-between">
              <span className="font-semibold text-[#141518]">{payMember.memberName}</span>
              <span className="font-mono-num font-bold text-[#9F1239]">
                {t.phase4.due.colCurrentDue}: {bdt(Number(payMember.currentDue))}
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <label className="block space-y-1">
                <span className="font-semibold text-[#374151]">{t.phase4.due.fieldAmount}</span>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-black/[0.1] font-mono-num text-sm"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-semibold text-[#374151]">{t.phase4.due.fieldMethod}</span>
                  <select
                    value={payMethod}
                    onChange={(e) => setPayMethod(e.target.value as typeof payMethod)}
                    className="w-full h-10 px-3 rounded-xl border border-black/[0.1] text-sm"
                  >
                    <option value="Cash">Cash</option>
                    <option value="bKash">bKash</option>
                    <option value="Nagad">Nagad</option>
                    <option value="Bank">Bank</option>
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="font-semibold text-[#374151]">{t.phase4.due.fieldDate}</span>
                  <input
                    type="date"
                    required
                    value={payDate}
                    onChange={(e) => setPayDate(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-black/[0.1] text-sm"
                  />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="font-semibold text-[#374151]">{t.phase4.due.fieldRef}</span>
                <input
                  type="text"
                  value={payRef}
                  onChange={(e) => setPayRef(e.target.value)}
                  placeholder="TRX-..."
                  className="w-full h-10 px-3 rounded-xl border border-black/[0.1] text-sm font-mono"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-[#374151]">{t.phase4.due.fieldNotes}</span>
                <input
                  type="text"
                  value={payNotes}
                  onChange={(e) => setPayNotes(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-black/[0.1] text-sm"
                />
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPayMember(null)}
                className="h-10 px-4 rounded-xl bg-[#F4F5F7] text-xs font-medium text-[#374151] cursor-pointer"
              >
                {t.phase4.common.cancel}
              </button>
              <button
                type="submit"
                disabled={payBusy}
                className="h-10 px-4 rounded-xl bg-[#111214] text-[#C6F432] text-xs font-semibold hover:bg-[#23252A] disabled:opacity-60 inline-flex items-center gap-1.5 cursor-pointer"
              >
                {payBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{t.phase4.due.submitPayment}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Statement Modal */}
      {(statement || statementLoading) && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4 overflow-y-auto" role="dialog" aria-modal="true">
          <div className="w-full max-w-2xl bg-white rounded-[24px] shadow-xl p-6 space-y-4 border border-black/[0.08]">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#141518]">
                {t.phase4.due.statementTitle}
              </h3>
              <button
                type="button"
                onClick={() => setStatement(null)}
                aria-label={t.phase4.common.close}
                className="w-8 h-8 rounded-lg hover:bg-[#F4F5F7] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {statementLoading || !statement ? (
              <div className="py-12 flex items-center justify-center gap-2 text-sm text-[#525866]">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t.phase4.common.loading}</span>
              </div>
            ) : (
              <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
                <div className="rounded-xl bg-[#F4F5F7] p-4 flex items-center justify-between text-sm">
                  <div>
                    <div className="font-bold text-[#141518]">{statement.due.memberName}</div>
                    <div className="text-xs text-[#6B7280]">{statement.monthKey}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-[#6B7280]">{t.phase4.due.colCurrentDue}</div>
                    <div className="font-mono-num text-xl font-bold text-[#9F1239]">
                      {bdt(Number(statement.due.currentDue))}
                    </div>
                  </div>
                </div>
                <div>
                  <h4 className="text-xs font-bold uppercase text-[#6B7280] mb-2">
                    {t.phase4.due.ledgerTxTitle}
                  </h4>
                  <div className="divide-y divide-neutral-100 rounded-xl border border-black/[0.06]">
                    {statement.transactions.slice(0, 15).map((tx) => (
                      <div key={tx.id} className="px-3.5 py-2.5 flex items-center justify-between text-xs">
                        <div>
                          <div className="font-medium text-[#141518]">{tx.description}</div>
                          <div className="text-[#6B7280] font-mono">{tx.txDate} · {tx.reference}</div>
                        </div>
                        <span className={`font-mono-num font-bold ${tx.direction === 'credit' ? 'text-[#15803D]' : 'text-[#9F1239]'}`}>
                          {tx.direction === 'credit' ? '+' : '-'}{bdt(Number(tx.amount))}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                {statement.receipts.length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold uppercase text-[#6B7280] mb-2">
                      {t.phase4.due.receiptsTitle}
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {statement.receipts.map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => {
                            setStatement(null);
                            setActiveReceipt(r);
                          }}
                          className="h-8 px-3 rounded-lg bg-[#EFEAFE] text-[#4338CA] text-xs font-mono font-semibold hover:bg-[#E0D7FE] cursor-pointer"
                        >
                          {r.receiptNumber} · {bdt(Number(r.amount))}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {activeReceipt && (
        <ReceiptPreviewModal receipt={activeReceipt} onClose={() => setActiveReceipt(null)} />
      )}
    </div>
  );
}
