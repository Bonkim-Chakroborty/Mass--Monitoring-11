import { useMemo, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { translateBazarCategory, translatePaidFrom } from '../i18n/translations';
import { calculateTotalBazarExpenses, LIMITS } from '../utils/calculations';
import type { BazarCategory, BazarEntry, Member } from '../types/mess';

interface BazarManagementViewProps {
  members: Member[];
  bazars: BazarEntry[];
  todayDate: string;
  onAddBazar: (bazar: Omit<BazarEntry, 'id'>) => void;
  onDeleteBazar: (bazarId: string) => void;
  openModalOnMount?: boolean;
  onModalHandled?: () => void;
}

const CATEGORIES: BazarCategory[] = [
  'Vegetables & Fish',
  'Meat & Poultry',
  'Grocery & Spices',
  'Cooking Oil & Gas',
  'Utilities',
  'Other',
];

export function BazarManagementView({
  members,
  bazars,
  todayDate,
  onAddBazar,
  onDeleteBazar,
  openModalOnMount,
  onModalHandled,
}: BazarManagementViewProps) {
  const { t, lang, fmt, num, bdt } = useI18n();
  const [categoryFilter, setCategoryFilter] = useState<'all' | BazarCategory>('all');
  const [modalOpen, setModalOpen] = useState(Boolean(openModalOnMount));
  const [shopperId, setShopperId] = useState(members[0]?.id ?? '');
  const [items, setItems] = useState('');
  const [category, setCategory] = useState<BazarCategory>('Vegetables & Fish');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayDate);
  const [paidFrom, setPaidFrom] = useState<BazarEntry['paidFrom']>('Mess Fund');
  const [error, setError] = useState('');

  if (openModalOnMount && onModalHandled) {
    onModalHandled();
  }

  const totalSpent = useMemo(() => calculateTotalBazarExpenses(bazars), [bazars]);

  const filtered = useMemo(() => {
    const list =
      categoryFilter === 'all' ? bazars : bazars.filter((b) => b.category === categoryFilter);
    return list.slice().sort((a, b) => b.date.localeCompare(a.date));
  }, [bazars, categoryFilter]);

  const memberName = (id: string) => members.find((m) => m.id === id)?.name ?? t.app.member;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanItems = items.trim();
    const numericAmount = Number(amount);
    if (!cleanItems) {
      setError(t.bazar.validationItems);
      return;
    }
    if (!amount || Number.isNaN(numericAmount) || numericAmount <= 0) {
      setError(t.bazar.validationAmount);
      return;
    }
    onAddBazar({
      date,
      shopperId,
      items: cleanItems.slice(0, LIMITS.ITEMS_MAX),
      category,
      amount: Math.round(numericAmount),
      paidFrom,
    });
    setItems('');
    setAmount('');
    setError('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#141518]">{t.bazar.title}</h2>
          <p className="text-sm text-[#636873] mt-0.5">
            {fmt(t.bazar.subtitle, { count: num(bazars.length) })}{' '}
            <span className="font-mono-num tabular-nums font-semibold text-[#141518]">
              {bdt(totalSpent)}
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setShopperId(members[0]?.id ?? '');
            setError('');
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#111214] text-white text-sm font-medium hover:bg-[#23252A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#C6F432]" />
          <span>{t.bazar.addEntry}</span>
        </button>
      </div>

      {/* Category segmented filter */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setCategoryFilter('all')}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
            categoryFilter === 'all'
              ? 'bg-[#111214] text-white'
              : 'bg-white border border-black/[0.06] text-[#525866] hover:text-[#141518]'
          }`}
        >
          {t.bazar.allCategories}
        </button>
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              categoryFilter === cat
                ? 'bg-[#111214] text-white'
                : 'bg-white border border-black/[0.06] text-[#525866] hover:text-[#141518]'
            }`}
          >
            {translateBazarCategory(cat, lang)}
          </button>
        ))}
      </div>

      {/* Bazar log table */}
      <div className="bg-white rounded-[22px] border border-black/[0.06] shadow-[0_1px_3px_rgba(0,0,0,0.03)] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-14 text-center text-sm text-[#6B7280]">
            {t.bazar.emptyState}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-100 text-[12px] font-medium text-[#7C828D]">
                  <th className="py-3.5 px-5 font-medium">{t.bazar.colDate}</th>
                  <th className="py-3.5 px-4 font-medium">{t.bazar.colItems}</th>
                  <th className="py-3.5 px-4 font-medium">{t.bazar.colShopper}</th>
                  <th className="py-3.5 px-4 font-medium">{t.bazar.colCategorySource}</th>
                  <th className="py-3.5 px-4 text-right font-medium">{t.bazar.colAmount}</th>
                  <th className="py-3.5 px-5 text-right font-medium">{t.bazar.colAction}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-sm">
                {filtered.map((b) => (
                  <tr key={b.id} className="hover:bg-[#FAFAFB]">
                    <td className="py-3 px-5 font-mono-num tabular-nums text-xs text-[#525866] whitespace-nowrap">
                      {num(b.date)}
                    </td>
                    <td className="py-3 px-4 font-medium text-[#141518] max-w-xs">
                      {b.items}
                    </td>
                    <td className="py-3 px-4 text-[#374151] whitespace-nowrap">
                      {memberName(b.shopperId)}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#6B7280] whitespace-nowrap">
                      {translateBazarCategory(b.category, lang)} · {translatePaidFrom(b.paidFrom, lang)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num tabular-nums font-semibold text-[#141518]">
                      {bdt(b.amount)}
                    </td>
                    <td className="py-3 px-5 text-right">
                      <button
                        type="button"
                        aria-label={fmt(t.bazar.deleteAria, { items: b.items })}
                        onClick={() => onDeleteBazar(b.id)}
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
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[1px]">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="bazar-modal-title"
            className="w-full max-w-md bg-white rounded-[22px] border border-black/[0.08] shadow-xl p-6"
          >
            <div className="flex items-center justify-between mb-5">
              <h3 id="bazar-modal-title" className="font-display text-lg font-bold text-[#141518]">
                {t.bazar.modalTitle}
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
                <label htmlFor="baz-items" className="block text-xs font-medium text-[#374151] mb-1.5">
                  {t.bazar.fieldItems}
                </label>
                <input
                  id="baz-items"
                  type="text"
                  maxLength={LIMITS.ITEMS_MAX}
                  value={items}
                  onChange={(e) => setItems(e.target.value)}
                  placeholder={t.bazar.placeholderItems}
                  className="w-full h-10 px-3.5 rounded-xl border border-black/10 text-sm focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="baz-amount" className="block text-xs font-medium text-[#374151] mb-1.5">
                    {t.bazar.fieldAmount}
                  </label>
                  <input
                    id="baz-amount"
                    type="number"
                    min={1}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder={t.bazar.placeholderAmount}
                    className="w-full h-10 px-3.5 rounded-xl border border-black/10 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
                  />
                </div>
                <div>
                  <label htmlFor="baz-date" className="block text-xs font-medium text-[#374151] mb-1.5">
                    {t.bazar.fieldDate}
                  </label>
                  <input
                    id="baz-date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full h-10 px-3.5 rounded-xl border border-black/10 text-sm focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="baz-shopper" className="block text-xs font-medium text-[#374151] mb-1.5">
                    {t.bazar.fieldShopper}
                  </label>
                  <select
                    id="baz-shopper"
                    value={shopperId}
                    onChange={(e) => setShopperId(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-black/10 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
                  >
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="baz-paid" className="block text-xs font-medium text-[#374151] mb-1.5">
                    {t.bazar.fieldPaidFrom}
                  </label>
                  <select
                    id="baz-paid"
                    value={paidFrom}
                    onChange={(e) => setPaidFrom(e.target.value as BazarEntry['paidFrom'])}
                    className="w-full h-10 px-3 rounded-xl border border-black/10 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
                  >
                    <option value="Mess Fund">{translatePaidFrom('Mess Fund', lang)}</option>
                    <option value="Personal">{translatePaidFrom('Personal', lang)}</option>
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="baz-cat" className="block text-xs font-medium text-[#374151] mb-1.5">
                  {t.bazar.fieldCategory}
                </label>
                <select
                  id="baz-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as BazarCategory)}
                  className="w-full h-10 px-3 rounded-xl border border-black/10 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {translateBazarCategory(c, lang)}
                    </option>
                  ))}
                </select>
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
                  {t.bazar.saveExpense}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
