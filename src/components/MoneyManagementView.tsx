import { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { Avatar } from './Avatar';
import { useI18n } from '../i18n/I18nContext';
import { translatePaymentMethod } from '../i18n/translations';
import { calculateManagerAccountSummary, LIMITS } from '../utils/calculations';
import type {
  AccountTransaction,
  DepositEntry,
  Member,
  MemberFinancialSummary,
  MessSettings,
} from '../types/mess';

interface MoneyManagementViewProps {
  members: Member[];
  deposits: DepositEntry[];
  summaries: MemberFinancialSummary[];
  settings: MessSettings;
  accountTransactions: AccountTransaction[];
  todayDate: string;
  onAddDeposit: (deposit: Omit<DepositEntry, 'id'>) => void;
  onDeleteDeposit: (depositId: string) => void;
}

export function MoneyManagementView({
  members,
  deposits,
  summaries,
  settings,
  accountTransactions,
  todayDate,
  onAddDeposit,
  onDeleteDeposit,
}: MoneyManagementViewProps) {
  const { t, lang, fmt, num, bdt } = useI18n();
  const [modalOpen, setModalOpen] = useState(false);
  const [memberId, setMemberId] = useState(members[0]?.id ?? '');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayDate);
  const [method, setMethod] = useState<DepositEntry['method']>('bKash');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const mgrSummary = calculateManagerAccountSummary(settings, accountTransactions);
  const totalCollected = summaries.reduce((a, s) => a + s.totalDeposits, 0);
  const totalMemberDeducted = summaries.reduce((a, s) => a + s.mealCost, 0);
  const totalDue = summaries.filter((s) => s.balance < 0).reduce((a, s) => a + Math.abs(s.balance), 0);

  const memberName = (id: string) => members.find((m) => m.id === id)?.name ?? t.app.member;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!memberId) {
      setError(t.money.validationMember);
      return;
    }
    if (!amount || Number.isNaN(numericAmount) || numericAmount <= 0) {
      setError(t.money.validationAmount);
      return;
    }
    onAddDeposit({
      memberId,
      date,
      amount: Math.round(numericAmount),
      method,
      note: note.trim().slice(0, LIMITS.NOTE_MAX),
    });
    setAmount('');
    setNote('');
    setError('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#141518]">{t.money.title}</h2>
          <p className="text-sm text-[#636873] mt-0.5">
            {fmt(t.money.subtitle, { rate: bdt(settings.fixedMealRate) })}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setMemberId(members[0]?.id ?? '');
            setError('');
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#111214] text-white text-sm font-medium hover:bg-[#23252A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#C6F432]" />
          <span>{t.money.recordDeposit}</span>
        </button>
      </div>

      {/* Manager & Member Summary pastel strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#111214] text-white rounded-[20px] p-5">
          <div className="text-xs font-medium text-[#A0A5B1]">{t.money.managerBalanceCard}</div>
          <div className="font-display text-2xl font-bold font-mono-num tabular-nums text-[#C6F432] mt-1">
            {bdt(mgrSummary.currentBalance)}
          </div>
          <div className="text-[11px] text-[#8E939E] mt-1">
            {fmt(t.money.managerBalanceSub, {
              opening: bdt(mgrSummary.openingBalance),
              deducted: bdt(mgrSummary.totalDeducted),
            })}
          </div>
        </div>
        <div className="bg-[#E6F6EC] rounded-[20px] p-5">
          <div className="text-xs font-medium text-[#14532D]">{t.money.totalCollectedCard}</div>
          <div className="font-display text-2xl font-bold font-mono-num tabular-nums text-[#0F3D20] mt-1">
            {bdt(totalCollected)}
          </div>
        </div>
        <div className="bg-[#EFEAFE] rounded-[20px] p-5">
          <div className="text-xs font-medium text-[#3F2E8D]">{t.money.totalMemberDebitsCard}</div>
          <div className="font-display text-2xl font-bold font-mono-num tabular-nums text-[#2A1D66] mt-1">
            {bdt(totalMemberDeducted)}
          </div>
        </div>
        <div className="bg-[#FCECEC] rounded-[20px] p-5">
          <div className="text-xs font-medium text-[#8F1D32]">{t.money.totalDueCard}</div>
          <div className="font-display text-2xl font-bold font-mono-num tabular-nums text-[#6B1222] mt-1">
            {bdt(totalDue)}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Per-member balance ledger */}
        <div className="xl:col-span-7 bg-white rounded-[22px] border border-black/[0.06] shadow-[0_1px_3px_rgba(0,0,0,0.03)] overflow-hidden">
          <div className="px-5 py-4 border-b border-neutral-100">
            <h3 className="font-display text-[15px] font-bold text-[#141518]">
              {t.money.balancesTableTitle}
            </h3>
            <p className="text-xs text-[#6B7280] mt-0.5">
              {t.money.balancesTableSubtitle}
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-100 text-[12px] font-medium text-[#7C828D]">
                  <th className="py-3 px-5 font-medium">{t.money.colMember}</th>
                  <th className="py-3 px-3 text-right font-medium">{t.money.colDeposits}</th>
                  <th className="py-3 px-3 text-right font-medium">{t.money.colMealDebits}</th>
                  <th className="py-3 px-3 text-right font-medium">{t.money.colFixed}</th>
                  <th className="py-3 px-5 text-right font-medium">{t.money.colBalance}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-sm">
                {summaries.map((s) => (
                  <tr key={s.member.id} className="hover:bg-[#FAFAFB]">
                    <td className="py-3 px-5">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={s.member.name} src={s.member.avatarUrl} size="sm" />
                        <div>
                          <div className="font-medium text-[#141518]">{s.member.name}</div>
                          <div className="text-[11px] text-[#6B7280] font-mono-num tabular-nums">
                            {fmt(t.money.deductedDaysSub, { count: num(s.deductedMeals) })}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num tabular-nums text-[#141518]">
                      {bdt(s.totalDeposits)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num tabular-nums text-[#525866]">
                      -{bdt(s.mealCost)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num tabular-nums text-[#525866]">
                      -{bdt(s.fixedCost)}
                    </td>
                    <td
                      className={`py-3 px-5 text-right font-mono-num tabular-nums font-semibold ${
                        s.balance >= 0 ? 'text-[#15803D]' : 'text-[#9F1239]'
                      }`}
                    >
                      {bdt(s.balance, true)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Deposit history */}
        <div className="xl:col-span-5 bg-white rounded-[22px] border border-black/[0.06] shadow-[0_1px_3px_rgba(0,0,0,0.03)] overflow-hidden">
          <div className="px-5 py-4 border-b border-neutral-100">
            <h3 className="font-display text-[15px] font-bold text-[#141518]">
              {t.money.depositHistoryTitle}
            </h3>
          </div>
          <div className="divide-y divide-neutral-100 max-h-[480px] overflow-y-auto">
            {deposits.length === 0 ? (
              <div className="py-12 text-center text-sm text-[#6B7280]">
                {t.money.emptyDeposits}
              </div>
            ) : (
              deposits
                .slice()
                .sort((a, b) => b.date.localeCompare(a.date))
                .map((d) => (
                  <div key={d.id} className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-[#FAFAFB]">
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold text-[#141518] truncate">
                        {memberName(d.memberId)}
                      </div>
                      <div className="text-[11.5px] text-[#6B7280] mt-0.5 truncate">
                        {num(d.date)} · {translatePaymentMethod(d.method, lang)}
                        {d.note ? ` · ${d.note}` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono-num tabular-nums text-[13px] font-semibold text-[#15803D]">
                        +{bdt(d.amount)}
                      </span>
                      <button
                        type="button"
                        aria-label={fmt(t.money.deleteDepositAria, { name: memberName(d.memberId) })}
                        onClick={() => onDeleteDeposit(d.id)}
                        className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#FCECEC] hover:text-[#9F1239] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
            )}
          </div>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[1px]">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="deposit-modal-title"
            className="w-full max-w-md bg-white rounded-[22px] border border-black/[0.08] shadow-xl p-6"
          >
            <div className="flex items-center justify-between mb-5">
              <h3 id="deposit-modal-title" className="font-display text-lg font-bold text-[#141518]">
                {t.money.modalTitle}
              </h3>
              <button
                type="button"
                aria-label={t.app.closeDialog}
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#F4F5F7] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="px-3.5 py-2.5 rounded-xl bg-[#FCECEC] text-[#9F1239] text-xs font-medium">
                  {error}
                </div>
              )}
              <div>
                <label htmlFor="dep-member" className="block text-xs font-medium text-[#374151] mb-1.5">
                  {t.money.fieldMember}
                </label>
                <select
                  id="dep-member"
                  value={memberId}
                  onChange={(e) => setMemberId(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-black/10 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
                >
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="dep-amount" className="block text-xs font-medium text-[#374151] mb-1.5">
                    {t.money.fieldAmount}
                  </label>
                  <input
                    id="dep-amount"
                    type="number"
                    min={1}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder={t.money.placeholderAmount}
                    className="w-full h-10 px-3.5 rounded-xl border border-black/10 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
                  />
                </div>
                <div>
                  <label htmlFor="dep-method" className="block text-xs font-medium text-[#374151] mb-1.5">
                    {t.money.fieldMethod}
                  </label>
                  <select
                    id="dep-method"
                    value={method}
                    onChange={(e) => setMethod(e.target.value as DepositEntry['method'])}
                    className="w-full h-10 px-3 rounded-xl border border-black/10 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
                  >
                    <option value="bKash">{translatePaymentMethod('bKash', lang)}</option>
                    <option value="Nagad">{translatePaymentMethod('Nagad', lang)}</option>
                    <option value="Cash">{translatePaymentMethod('Cash', lang)}</option>
                    <option value="Bank">{translatePaymentMethod('Bank', lang)}</option>
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="dep-date" className="block text-xs font-medium text-[#374151] mb-1.5">
                  {t.money.fieldDate}
                </label>
                <input
                  id="dep-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl border border-black/10 text-sm focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
                />
              </div>
              <div>
                <label htmlFor="dep-note" className="block text-xs font-medium text-[#374151] mb-1.5">
                  {t.money.fieldNote}
                </label>
                <input
                  id="dep-note"
                  type="text"
                  maxLength={LIMITS.NOTE_MAX}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={t.money.placeholderNote}
                  className="w-full h-10 px-3.5 rounded-xl border border-black/10 text-sm focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
                />
              </div>
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-sm font-medium text-[#525866] hover:bg-[#F4F5F7] cursor-pointer"
                >
                  {t.app.cancel}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#111214] text-white text-sm font-medium hover:bg-[#23252A] cursor-pointer"
                >
                  {t.money.saveDeposit}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
