import { useMemo, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { calculateRiceStock, LIMITS } from '../utils/calculations';
import type { Member, RiceLog, RiceLogType } from '../types/mess';

interface RiceManagementViewProps {
  members: Member[];
  riceLogs: RiceLog[];
  todayDate: string;
  thresholdKg: number;
  onAddRiceLog: (log: Omit<RiceLog, 'id'>) => void;
  onDeleteRiceLog: (logId: string) => void;
}

export function RiceManagementView({
  members,
  riceLogs,
  todayDate,
  thresholdKg,
  onAddRiceLog,
  onDeleteRiceLog,
}: RiceManagementViewProps) {
  const { t, fmt, num, bdt } = useI18n();
  const [modalType, setModalType] = useState<RiceLogType | null>(null);
  const [date, setDate] = useState(todayDate);
  const [quantityKg, setQuantityKg] = useState('');
  const [costBdt, setCostBdt] = useState('');
  const [memberId, setMemberId] = useState(members[0]?.id ?? '');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const stock = useMemo(() => calculateRiceStock(riceLogs), [riceLogs]);
  const isLow = stock.remainingKg <= thresholdKg;
  const pctLeft = stock.totalInKg > 0 ? Math.min(100, Math.round((stock.remainingKg / stock.totalInKg) * 100)) : 0;

  const openModal = (type: RiceLogType) => {
    setModalType(type);
    setDate(todayDate);
    setQuantityKg('');
    setCostBdt('');
    setNote('');
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Number(quantityKg);
    const cost = modalType === 'stock_in' ? Number(costBdt) : 0;
    if (!quantityKg || Number.isNaN(qty) || qty <= 0) {
      setError(t.rice.validationQty);
      return;
    }
    if (modalType === 'stock_in' && (Number.isNaN(cost) || cost < 0)) {
      setError(t.rice.validationCost);
      return;
    }
    onAddRiceLog({
      date,
      type: modalType!,
      quantityKg: Math.round(qty * 100) / 100,
      costBdt: Math.round(cost),
      memberId: modalType === 'stock_in' ? memberId : undefined,
      note:
        note.trim().slice(0, LIMITS.NOTE_MAX) ||
        (modalType === 'stock_in' ? t.rice.defaultPurchaseNote : t.rice.defaultCookingNote),
    });
    setModalType(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#141518]">{t.rice.title}</h2>
          <p className="text-sm text-[#636873] mt-0.5">{t.rice.subtitle}</p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => openModal('consumed')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-black/[0.08] text-sm font-medium text-[#141518] hover:bg-[#ECEEF2] transition-colors whitespace-nowrap cursor-pointer"
          >
            {t.rice.logUsage}
          </button>
          <button
            type="button"
            onClick={() => openModal('stock_in')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#111214] text-white text-sm font-medium hover:bg-[#23252A] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#C6F432]" />
            <span>{t.rice.addStock}</span>
          </button>
        </div>
      </div>

      {/* Stock metric cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className={`${isLow ? 'bg-[#FCECEC]' : 'bg-[#EFFAD4]'} rounded-[20px] p-5`}>
          <div className={`text-xs font-medium ${isLow ? 'text-[#8F1D32]' : 'text-[#34540E]'}`}>
            {t.rice.remainingStock} {isLow ? t.rice.lowSuffix : ''}
          </div>
          <div className={`font-display text-2xl font-bold font-mono-num tabular-nums mt-1 ${isLow ? 'text-[#6B1222]' : 'text-[#1E3307]'}`}>
            {num(stock.remainingKg)} {t.app.kgUnit}
          </div>
        </div>
        <div className="bg-[#EFEAFE] rounded-[20px] p-5">
          <div className="text-xs font-medium text-[#3F2E8D]">{t.rice.totalStockedIn}</div>
          <div className="font-display text-2xl font-bold font-mono-num tabular-nums text-[#2A1D66] mt-1">
            {num(stock.totalInKg)} {t.app.kgUnit}
          </div>
        </div>
        <div className="bg-[#FEF3E2] rounded-[20px] p-5">
          <div className="text-xs font-medium text-[#854D0E]">{t.rice.consumedSoFar}</div>
          <div className="font-display text-2xl font-bold font-mono-num tabular-nums text-[#5E3508] mt-1">
            {num(stock.totalConsumedKg)} {t.app.kgUnit}
          </div>
        </div>
        <div className="bg-[#EBF3FE] rounded-[20px] p-5">
          <div className="text-xs font-medium text-[#1E3A8A]">{t.rice.estimatedDaysLeft}</div>
          <div className="font-display text-2xl font-bold font-mono-num tabular-nums text-[#172554] mt-1">
            {num(stock.estimatedDaysLeft)} {t.app.daysUnit}
          </div>
        </div>
      </div>

      {/* Stock capacity bar */}
      <div className="bg-white rounded-[22px] border border-black/[0.06] shadow-[0_1px_3px_rgba(0,0,0,0.03)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#525866] mb-2">
          <span>{fmt(t.rice.reserveLabel, { pct: num(pctLeft) })}</span>
          <span className="font-mono-num tabular-nums">
            {fmt(t.rice.avgDailyUse, {
              avg: num(stock.avgDailyKg),
              threshold: num(thresholdKg),
            })}
          </span>
        </div>
        <div className="w-full h-3 rounded-full bg-[#ECEEF2] overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${isLow ? 'bg-[#E11D48]' : 'bg-[#B7E627]'}`}
            style={{ width: `${pctLeft}%` }}
          />
        </div>
      </div>

      {/* Log history */}
      <div className="bg-white rounded-[22px] border border-black/[0.06] shadow-[0_1px_3px_rgba(0,0,0,0.03)] overflow-hidden">
        <div className="px-5 py-4 border-b border-neutral-100">
          <h3 className="font-display text-[15px] font-bold text-[#141518]">{t.rice.logTitle}</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-neutral-100 text-[12px] font-medium text-[#7C828D]">
                <th className="py-3 px-5 font-medium">{t.rice.colDate}</th>
                <th className="py-3 px-4 font-medium">{t.rice.colEntry}</th>
                <th className="py-3 px-4 font-medium">{t.rice.colNote}</th>
                <th className="py-3 px-4 text-right font-medium">{t.rice.colQuantity}</th>
                <th className="py-3 px-4 text-right font-medium">{t.rice.colCost}</th>
                <th className="py-3 px-5 text-right font-medium">{t.rice.colAction}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 text-sm">
              {riceLogs
                .slice()
                .sort((a, b) => b.date.localeCompare(a.date))
                .map((log) => (
                  <tr key={log.id} className="hover:bg-[#FAFAFB]">
                    <td className="py-3 px-5 font-mono-num tabular-nums text-xs text-[#525866] whitespace-nowrap">
                      {num(log.date)}
                    </td>
                    <td className="py-3 px-4 font-medium whitespace-nowrap">
                      <span className={log.type === 'stock_in' ? 'text-[#15803D]' : 'text-[#525866]'}>
                        {log.type === 'stock_in' ? t.rice.entryStockAdded : t.rice.entryConsumed}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-[#374151]">{log.note}</td>
                    <td className="py-3 px-4 text-right font-mono-num tabular-nums font-semibold text-[#141518] whitespace-nowrap">
                      {log.type === 'stock_in'
                        ? `+${num(log.quantityKg)} ${t.app.kgUnit}`
                        : `-${num(log.quantityKg)} ${t.app.kgUnit}`}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num tabular-nums text-[#525866]">
                      {log.costBdt > 0 ? bdt(log.costBdt) : '—'}
                    </td>
                    <td className="py-3 px-5 text-right">
                      <button
                        type="button"
                        aria-label={fmt(t.rice.deleteAria, { note: log.note })}
                        onClick={() => onDeleteRiceLog(log.id)}
                        className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#FCECEC] hover:text-[#9F1239] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[1px]">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="rice-modal-title"
            className="w-full max-w-md bg-white rounded-[22px] border border-black/[0.08] shadow-xl p-6"
          >
            <div className="flex items-center justify-between mb-5">
              <h3 id="rice-modal-title" className="font-display text-lg font-bold text-[#141518]">
                {modalType === 'stock_in' ? t.rice.modalAddTitle : t.rice.modalUsageTitle}
              </h3>
              <button
                type="button"
                aria-label={t.app.closeDialog}
                onClick={() => setModalType(null)}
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
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="rice-qty" className="block text-xs font-medium text-[#374151] mb-1.5">
                    {t.rice.fieldQty}
                  </label>
                  <input
                    id="rice-qty"
                    type="number"
                    min={0.1}
                    step={0.5}
                    value={quantityKg}
                    onChange={(e) => setQuantityKg(e.target.value)}
                    placeholder={modalType === 'stock_in' ? '50' : '4.5'}
                    className="w-full h-10 px-3.5 rounded-xl border border-black/10 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
                  />
                </div>
                <div>
                  <label htmlFor="rice-date" className="block text-xs font-medium text-[#374151] mb-1.5">
                    {t.rice.fieldDate}
                  </label>
                  <input
                    id="rice-date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full h-10 px-3.5 rounded-xl border border-black/10 text-sm focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
                  />
                </div>
              </div>
              {modalType === 'stock_in' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="rice-cost" className="block text-xs font-medium text-[#374151] mb-1.5">
                      {t.rice.fieldCost}
                    </label>
                    <input
                      id="rice-cost"
                      type="number"
                      min={0}
                      value={costBdt}
                      onChange={(e) => setCostBdt(e.target.value)}
                      placeholder="3650"
                      className="w-full h-10 px-3.5 rounded-xl border border-black/10 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
                    />
                  </div>
                  <div>
                    <label htmlFor="rice-buyer" className="block text-xs font-medium text-[#374151] mb-1.5">
                      {t.rice.fieldPurchasedBy}
                    </label>
                    <select
                      id="rice-buyer"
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
                </div>
              )}
              <div>
                <label htmlFor="rice-note" className="block text-xs font-medium text-[#374151] mb-1.5">
                  {t.rice.fieldNote}
                </label>
                <input
                  id="rice-note"
                  type="text"
                  maxLength={LIMITS.NOTE_MAX}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={modalType === 'stock_in' ? t.rice.placeholderStockNote : t.rice.placeholderUsageNote}
                  className="w-full h-10 px-3.5 rounded-xl border border-black/10 text-sm focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
                />
              </div>
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalType(null)}
                  className="px-4 py-2 rounded-xl text-sm font-medium text-[#525866] hover:bg-[#F4F5F7] cursor-pointer"
                >
                  {t.app.cancel}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#111214] text-white text-sm font-medium hover:bg-[#23252A] cursor-pointer"
                >
                  {t.rice.saveEntry}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
