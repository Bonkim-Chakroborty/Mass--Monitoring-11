import { useMemo, useState } from 'react';
import { Lock, Search } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import type { TransactionRow } from '../types/mess';

interface TransactionsViewProps {
  transactions: TransactionRow[];
}

export function TransactionsView({ transactions }: TransactionsViewProps) {
  const { t, num, bdt } = useI18n();
  const [search, setSearch] = useState('');
  const [kindFilter, setKindFilter] = useState<
    'all' | 'deposit' | 'member_deduction' | 'manager_deduction' | 'expense' | 'rice'
  >('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (kindFilter !== 'all' && tx.kind !== kindFilter) return false;
      if (!q) return true;
      return (
        tx.title.toLowerCase().includes(q) ||
        tx.party.toLowerCase().includes(q) ||
        tx.category.toLowerCase().includes(q) ||
        (tx.reference ?? '').toLowerCase().includes(q)
      );
    });
  }, [transactions, search, kindFilter]);

  const totalIn = filtered
    .filter((tx) => tx.kind === 'deposit')
    .reduce((a, tx) => a + tx.amount, 0);
  const totalOut = filtered
    .filter((tx) => tx.kind !== 'deposit')
    .reduce((a, tx) => a + tx.amount, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#141518]">
            {t.transactions.title}
          </h2>
          <p className="text-sm text-[#636873] mt-0.5">
            {t.transactions.depositsLabel}{' '}
            <span className="font-mono-num tabular-nums font-medium text-[#15803D]">
              {bdt(totalIn)}
            </span>{' '}
            · {t.transactions.debitsLabel}{' '}
            <span className="font-mono-num tabular-nums font-medium text-[#141518]">
              {bdt(totalOut)}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1 p-1 bg-white rounded-xl border border-black/[0.06]">
          {(
            [
              { id: 'all', label: t.transactions.tabAll },
              { id: 'deposit', label: t.transactions.tabDeposits },
              { id: 'member_deduction', label: t.transactions.tabMemberDebits },
              { id: 'manager_deduction', label: t.transactions.tabManagerDebits },
              { id: 'expense', label: t.transactions.tabBazar },
              { id: 'rice', label: t.transactions.tabRice },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setKindFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                kindFilter === tab.id
                  ? 'bg-[#111214] text-white'
                  : 'text-[#525866] hover:text-[#141518]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="relative max-w-sm">
        <label htmlFor="tx-search" className="sr-only">
          {t.transactions.searchLabel}
        </label>
        <Search className="w-4 h-4 text-[#808691] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          id="tx-search"
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t.transactions.searchPlaceholder}
          className="w-full h-10 pl-10 pr-4 rounded-xl bg-white border border-black/[0.06] text-sm text-[#141518] focus:outline-none focus:ring-2 focus:ring-[#111214]/15"
        />
      </div>

      <div className="bg-white rounded-[22px] border border-black/[0.06] shadow-[0_1px_3px_rgba(0,0,0,0.03)] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-14 text-center text-sm text-[#6B7280]">
            {t.transactions.emptyState}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-100 text-[12px] font-medium text-[#7C828D]">
                  <th className="py-3.5 px-5 font-medium">{t.transactions.colDate}</th>
                  <th className="py-3.5 px-4 font-medium">{t.transactions.colDescRef}</th>
                  <th className="py-3.5 px-4 font-medium">{t.transactions.colAccount}</th>
                  <th className="py-3.5 px-4 font-medium">{t.transactions.colCategory}</th>
                  <th className="py-3.5 px-5 text-right font-medium">{t.transactions.colAmount}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-sm">
                {filtered.map((tx) => (
                  <tr key={tx.id} className="hover:bg-[#FAFAFB]">
                    <td className="py-3 px-5 font-mono-num tabular-nums text-xs text-[#525866] whitespace-nowrap">
                      {num(tx.date)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#141518] flex items-center gap-1.5">
                        {tx.immutable && <Lock className="w-3 h-3 text-[#6B7280] shrink-0" />}
                        <span>{tx.title}</span>
                      </div>
                      {tx.reference && (
                        <div className="text-[11px] font-mono text-[#6B7280] mt-0.5">
                          {t.app.refPrefix}: {tx.reference}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-[#374151] whitespace-nowrap">
                      <div className="text-[13px]">{tx.party}</div>
                      <div className="text-[11px] text-[#6B7280]">{tx.methodOrSource}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#6B7280] whitespace-nowrap">
                      {tx.category}
                    </td>
                    <td
                      className={`py-3 px-5 text-right font-mono-num tabular-nums font-semibold whitespace-nowrap ${
                        tx.kind === 'deposit'
                          ? 'text-[#15803D]'
                          : tx.kind === 'manager_deduction'
                            ? 'text-[#9F1239]'
                            : 'text-[#141518]'
                      }`}
                    >
                      {tx.kind === 'deposit' ? `+${bdt(tx.amount)}` : `-${bdt(tx.amount)}`}
                    </td>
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
