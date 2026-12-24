import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  Info,
  Loader2,
  Plus,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useI18n } from '../i18n/I18nContext';
import { useAuthContext } from '../contexts/AuthContext';
import {
  phase4Api,
  type BudgetCategoryName,
  type BudgetListResponse,
  type MonthlyBudgetRow,
} from '../services/phase4Api';

const ALL_CATEGORIES: BudgetCategoryName[] = [
  'Bazar',
  'Rice',
  'Other Expenses',
  'Maintenance',
  'Emergency Expenses',
];

export function MonthlyBudgetPage() {
  const { t, bdt, num } = useI18n();
  const { role, hasPermission } = useAuthContext();
  const canEdit =
    role === 'Super Admin' || role === 'Admin' || hasPermission('budget:manage');

  const [data, setData] = useState<BudgetListResponse | null>(null);
  const [selectedMonth, setSelectedMonth] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<MonthlyBudgetRow | null>(null);
  const [formMonth, setFormMonth] = useState('');
  const [expectedIncome, setExpectedIncome] = useState('0');
  const [expectedExpenses, setExpectedExpenses] = useState('0');
  const [notes, setNotes] = useState('');
  const [catInputs, setCatInputs] = useState<Record<BudgetCategoryName, string>>({
    Bazar: '0',
    Rice: '0',
    'Other Expenses': '0',
    Maintenance: '0',
    'Emergency Expenses': '0',
  });
  const [saving, setSaving] = useState(false);

  const categoryLabel = (cat: BudgetCategoryName) => {
    if (cat === 'Bazar') return t.phase4.budget.catBazar;
    if (cat === 'Rice') return t.phase4.budget.catRice;
    if (cat === 'Other Expenses') return t.phase4.budget.catOther;
    if (cat === 'Maintenance') return t.phase4.budget.catMaintenance;
    return t.phase4.budget.catEmergency;
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await phase4Api.listBudgets();
      setData(res);
      setSelectedMonth((prev) => prev || res.currentMonthKey);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load budgets.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const activeBudget = useMemo(
    () => data?.budgets.find((b) => b.monthKey === selectedMonth) ?? null,
    [data, selectedMonth],
  );

  const openCreateModal = () => {
    setEditingBudget(null);
    setFormMonth(selectedMonth || data?.currentMonthKey || '2026-12');
    setExpectedIncome('0');
    setExpectedExpenses('0');
    setNotes('');
    setCatInputs({
      Bazar: '0',
      Rice: '0',
      'Other Expenses': '0',
      Maintenance: '0',
      'Emergency Expenses': '0',
    });
    setModalOpen(true);
  };

  const openEditModal = (b: MonthlyBudgetRow) => {
    setEditingBudget(b);
    setFormMonth(b.monthKey);
    setExpectedIncome(b.expectedIncome);
    setExpectedExpenses(b.expectedExpenses);
    setNotes(b.notes || '');
    const map: Record<BudgetCategoryName, string> = {
      Bazar: '0',
      Rice: '0',
      'Other Expenses': '0',
      Maintenance: '0',
      'Emergency Expenses': '0',
    };
    for (const c of b.categories) {
      map[c.category] = c.allocatedAmount;
    }
    setCatInputs(map);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const categories = ALL_CATEGORIES.map((category) => ({
        category,
        allocatedAmount: Math.max(0, Number(catInputs[category]) || 0),
      }));
      const payload = {
        monthKey: formMonth,
        expectedIncome: Math.max(0, Number(expectedIncome) || 0),
        expectedExpenses: Math.max(0, Number(expectedExpenses) || 0),
        notes: notes.trim() || undefined,
        categories,
      };
      if (editingBudget) {
        await phase4Api.updateBudget(editingBudget.id, payload);
      } else {
        await phase4Api.createBudget(payload);
      }
      setModalOpen(false);
      setSelectedMonth(formMonth);
      setToast(t.phase4.budget.saveSuccess);
      setTimeout(() => setToast(null), 3000);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save monthly budget.');
    } finally {
      setSaving(false);
    }
  };

  const alertBadge = (level: 'ok' | 'warning' | 'overspent') => {
    if (level === 'overspent') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#FFF1F2] text-[#9F1239] text-[11px] font-semibold">
          <AlertTriangle className="w-3 h-3" />
          <span>{t.phase4.budget.alertOverspent}</span>
        </span>
      );
    }
    if (level === 'warning') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#FEF3C7] text-[#92400E] text-[11px] font-semibold">
          <AlertTriangle className="w-3 h-3" />
          <span>{t.phase4.budget.alertWarning}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#E6F6EC] text-[#14532D] text-[11px] font-semibold">
        <CheckCircle2 className="w-3 h-3" />
        <span>{t.phase4.budget.alertOk}</span>
      </span>
    );
  };

  const chartData = useMemo(() => {
    if (!activeBudget) return [];
    return activeBudget.categories.map((c) => ({
      name: categoryLabel(c.category),
      allocated: Number(c.allocatedAmount),
      actual: Number(c.actualAmount),
      previous: Number(c.previousMonthActual),
    }));
  }, [activeBudget, t.phase4.budget]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#141518]">
            {t.phase4.budget.title}
          </h2>
          <p className="text-sm text-[#525866] mt-1">{t.phase4.budget.subtitle}</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="h-10 px-3 rounded-xl bg-white border border-black/[0.08] text-xs font-semibold"
          />
          {canEdit && activeBudget && (
            <button
              type="button"
              onClick={() => openEditModal(activeBudget)}
              className="h-10 px-4 rounded-xl bg-white border border-black/[0.08] text-xs font-semibold text-[#141518] hover:bg-[#ECEEF2] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Edit3 className="w-4 h-4" />
              <span>{t.phase4.budget.editBudget}</span>
            </button>
          )}
          {canEdit && !activeBudget && (
            <button
              type="button"
              onClick={openCreateModal}
              className="h-10 px-4 rounded-xl bg-[#111214] text-[#C6F432] text-xs font-semibold hover:bg-[#23252A] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t.phase4.budget.createBudget}</span>
            </button>
          )}
        </div>
      </div>

      {toast && (
        <div role="status" className="rounded-xl bg-[#E6F6EC] border border-[#BBE5C8] px-4 py-2.5 text-xs font-medium text-[#14532D]">
          {toast}
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-xl bg-[#FFF1F2] border border-[#FECDD3] px-4 py-3 text-xs font-medium text-[#9F1239]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-[22px] border border-black/[0.06] py-16 flex items-center justify-center gap-2 text-sm text-[#525866]">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>{t.phase4.common.loading}</span>
        </div>
      ) : !activeBudget ? (
        <div className="bg-white rounded-[22px] border border-black/[0.06] p-12 text-center space-y-4">
          <h3 className="font-display text-lg font-bold text-[#141518]">
            {t.phase4.budget.empty}
          </h3>
          <p className="text-sm text-[#525866]">{t.phase4.budget.noBudgetForMonth}</p>
          {data?.currentMonthActuals && (
            <div className="max-w-md mx-auto rounded-xl bg-[#F4F5F7] p-4 text-xs space-y-1 text-[#374151]">
              <div>
                {t.phase4.budget.actualExpenses}:{' '}
                <strong className="font-mono-num">
                  {bdt(Number(data.currentMonthActuals.totalActualExpenses))}
                </strong>
              </div>
              <div>
                {t.phase4.budget.mealRefTitle}:{' '}
                <strong className="font-mono-num">
                  {bdt(Number(data.currentMonthActuals.dailyMealDeductionReference))}
                </strong>
              </div>
            </div>
          )}
          {canEdit && (
            <button
              type="button"
              onClick={openCreateModal}
              className="h-10 px-5 rounded-xl bg-[#111214] text-[#C6F432] text-xs font-semibold hover:bg-[#23252A] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t.phase4.budget.createBudget}</span>
            </button>
          )}
        </div>
      ) : (
        <>
          {/* KPI Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-[22px] border border-black/[0.06] p-5">
              <div className="text-xs font-medium text-[#525866]">{t.phase4.budget.totalBudget}</div>
              <div className="font-display font-mono-num text-2xl font-bold text-[#141518] mt-1">
                {bdt(Number(activeBudget.totalBudget))}
              </div>
            </div>
            <div className="bg-[#EFEAFE] rounded-[22px] border border-black/[0.06] p-5">
              <div className="text-xs font-medium text-[#525866]">{t.phase4.budget.actualExpenses}</div>
              <div className="font-display font-mono-num text-2xl font-bold text-[#4338CA] mt-1">
                {bdt(Number(activeBudget.actualExpenses))}
              </div>
            </div>
            <div className="bg-[#EFFAD4] rounded-[22px] border border-black/[0.06] p-5">
              <div className="text-xs font-medium text-[#525866]">{t.phase4.budget.remainingBudget}</div>
              <div className={`font-display font-mono-num text-2xl font-bold mt-1 ${Number(activeBudget.remainingBudget) < 0 ? 'text-[#9F1239]' : 'text-[#14532D]'}`}>
                {bdt(Number(activeBudget.remainingBudget))}
              </div>
            </div>
            <div className="bg-white rounded-[22px] border border-black/[0.06] p-5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#525866]">{t.phase4.budget.usagePercent}</span>
                {alertBadge(activeBudget.alertLevel)}
              </div>
              <div className="font-display font-mono-num text-2xl font-bold text-[#141518]">
                {num(Math.round(activeBudget.usagePct))}%
              </div>
            </div>
          </div>

          {/* Separate Meal Deduction Reference Banner (prevents double counting!) */}
          <div className="rounded-2xl bg-[#111214] text-white p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#C6F432]/15 text-[#C6F432] flex items-center justify-center shrink-0">
                <Info className="w-4 h-4" />
              </div>
              <div>
                <div className="text-sm font-bold text-white">{t.phase4.budget.mealRefTitle}</div>
                <p className="text-xs text-white/75 mt-0.5">{t.phase4.budget.mealRefHint}</p>
              </div>
            </div>
            <div className="sm:text-right shrink-0">
              <div className="font-display font-mono-num text-xl font-bold text-[#C6F432]">
                {bdt(Number(activeBudget.dailyMealDeductionReference))}
              </div>
              <div className="text-[11px] text-white/70">
                {num(activeBudget.dailyMealBatchCount)} batches · {t.phase4.budget.prevMonthLabel}:{' '}
                {bdt(Number(activeBudget.previousMonthActualExpenses))}
              </div>
            </div>
          </div>

          {/* Category Progress Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeBudget.categories.map((cat) => {
              const pctClamped = Math.min(100, Math.max(0, cat.usagePct));
              const barColor =
                cat.alertLevel === 'overspent'
                  ? 'bg-[#BE123C]'
                  : cat.alertLevel === 'warning'
                    ? 'bg-[#D97706]'
                    : 'bg-[#65A30D]';
              return (
                <div
                  key={cat.category}
                  className="bg-white rounded-[22px] border border-black/[0.06] p-5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-[#141518]">
                      {categoryLabel(cat.category)}
                    </h3>
                    {alertBadge(cat.alertLevel)}
                  </div>
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="font-mono-num text-base font-bold text-[#141518]">
                      {bdt(Number(cat.actualAmount))}
                    </span>
                    <span className="text-[#6B7280] font-mono-num">
                      / {bdt(Number(cat.allocatedAmount))}
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-[#ECEEF2] overflow-hidden">
                    <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pctClamped}%` }} />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#525866]">
                    <span>
                      {t.phase4.budget.remainingLabel}:{' '}
                      <strong className="font-mono-num">{bdt(Number(cat.remainingAmount))}</strong>
                    </span>
                    <span>
                      {t.phase4.budget.prevMonthLabel}:{' '}
                      <strong className="font-mono-num">{bdt(Number(cat.previousMonthActual))}</strong>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Recharts Comparison */}
          <div className="bg-white rounded-[22px] border border-black/[0.06] p-6 space-y-4">
            <h3 className="font-display text-base font-bold text-[#141518]">
              {t.phase4.budget.chartTitle}
            </h3>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="allocated" name={t.phase4.budget.chartAllocated} fill="#111214" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="actual" name={t.phase4.budget.chartActual} fill="#84CC16" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="previous" name={t.phase4.budget.chartPrevMonth} fill="#A78BFA" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}

      {/* Create/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4 overflow-y-auto" role="dialog" aria-modal="true">
          <form
            onSubmit={(e) => void handleSave(e)}
            className="w-full max-w-lg bg-white rounded-[24px] shadow-xl p-6 space-y-4 border border-black/[0.08]"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#141518]">
                {editingBudget ? t.phase4.budget.modalTitleEdit : t.phase4.budget.modalTitleCreate}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label={t.phase4.common.close}
                className="w-8 h-8 rounded-lg hover:bg-[#F4F5F7] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <label className="block space-y-1">
                <span className="font-semibold text-[#374151]">{t.phase4.budget.fieldMonth}</span>
                <input
                  type="month"
                  required
                  disabled={Boolean(editingBudget)}
                  value={formMonth}
                  onChange={(e) => setFormMonth(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-black/[0.1] text-sm disabled:bg-[#F4F5F7]"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-semibold text-[#374151]">{t.phase4.budget.fieldExpectedIncome}</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={expectedIncome}
                    onChange={(e) => setExpectedIncome(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-black/[0.1] font-mono-num text-sm"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-semibold text-[#374151]">{t.phase4.budget.fieldExpectedExpenses}</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={expectedExpenses}
                    onChange={(e) => setExpectedExpenses(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-black/[0.1] font-mono-num text-sm"
                  />
                </label>
              </div>

              <div className="pt-2 space-y-2">
                <div className="font-bold text-[#141518] uppercase text-[11px]">
                  {t.phase4.budget.categoriesHeading}
                </div>
                {ALL_CATEGORIES.map((cat) => (
                  <label key={cat} className="flex items-center justify-between gap-3">
                    <span className="text-xs font-medium text-[#374151]">{categoryLabel(cat)}</span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={catInputs[cat]}
                      onChange={(e) => setCatInputs((p) => ({ ...p, [cat]: e.target.value }))}
                      className="w-36 h-9 px-3 rounded-xl border border-black/[0.1] text-right font-mono-num text-sm"
                    />
                  </label>
                ))}
              </div>

              <label className="block space-y-1">
                <span className="font-semibold text-[#374151]">{t.phase4.budget.fieldNotes}</span>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-black/[0.1] text-sm"
                />
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="h-10 px-4 rounded-xl bg-[#F4F5F7] text-xs font-medium text-[#374151] cursor-pointer"
              >
                {t.phase4.common.cancel}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-10 px-4 rounded-xl bg-[#111214] text-[#C6F432] text-xs font-semibold hover:bg-[#23252A] disabled:opacity-60 inline-flex items-center gap-1.5 cursor-pointer"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{t.phase4.common.save}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
