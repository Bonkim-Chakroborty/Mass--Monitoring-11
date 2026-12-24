import { useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Clock, Lock, ShieldCheck, Unlock } from 'lucide-react';
import { Avatar } from './Avatar';
import { useI18n } from '../i18n/I18nContext';
import { translateRole } from '../i18n/translations';
import {
  calculateTodayMealCounts,
  getCurrentHHMM,
  isWithinMealWindow,
  makeDeductionRef,
} from '../utils/calculations';
import type {
  DailyDeductionBatch,
  DailyMealStatus,
  MealEntry,
  Member,
  MessSettings,
} from '../types/mess';

interface MealManagementViewProps {
  members: Member[];
  meals: MealEntry[];
  settings: MessSettings;
  dailyDeductions: DailyDeductionBatch[];
  todayDate: string;
  onSetSingleMealStatus: (memberId: string, date: string, status: DailyMealStatus) => void;
  onSetAllMealsForDate: (date: string, status: DailyMealStatus) => void;
  onRunDailyDeduction: (date: string) => Promise<void> | void;
  onUpdateMealWindow: (openHHMM: string, closeHHMM: string) => void;
}

export function MealManagementView({
  members,
  meals,
  settings,
  dailyDeductions,
  todayDate,
  onSetSingleMealStatus,
  onSetAllMealsForDate,
  onRunDailyDeduction,
  onUpdateMealWindow,
}: MealManagementViewProps) {
  const { t, lang, fmt, num, bdt, time12h } = useI18n();
  const [selectedDate, setSelectedDate] = useState(todayDate);
  const [managerOverride, setManagerOverride] = useState(false);
  const [runningDeduction, setRunningDeduction] = useState(false);
  const [actionError, setActionError] = useState('');
  const [openDraft, setOpenDraft] = useState(settings.mealWindowOpen);
  const [closeDraft, setCloseDraft] = useState(settings.mealWindowClose);

  const activeMembers = useMemo(
    () => members.filter((m) => m.status === 'active'),
    [members],
  );

  const entriesMap = useMemo(() => {
    const map = new Map<string, MealEntry>();
    for (const m of meals) {
      if (m.date === selectedDate) map.set(m.memberId, m);
    }
    return map;
  }, [meals, selectedDate]);

  const counts = useMemo(
    () => calculateTodayMealCounts(members, meals, selectedDate),
    [members, meals, selectedDate],
  );

  const existingBatch = useMemo(
    () => dailyDeductions.find((b) => b.date === selectedDate),
    [dailyDeductions, selectedDate],
  );

  const currentHHMM = getCurrentHHMM();
  const windowIsOpen = isWithinMealWindow(
    currentHHMM,
    settings.mealWindowOpen,
    settings.mealWindowClose,
  );
  const isFinalized = Boolean(existingBatch);
  const isEditable = !isFinalized && (windowIsOpen || managerOverride);
  const projectedTotal = counts.mealOn * settings.fixedMealRate;

  const memberName = (id: string) => members.find((m) => m.id === id)?.name ?? t.app.member;

  const handleSaveWindow = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateMealWindow(openDraft, closeDraft);
  };

  const handleExecuteDeduction = async () => {
    setActionError('');
    setRunningDeduction(true);
    try {
      await onRunDailyDeduction(selectedDate);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : t.errors.couldNotExecuteDeduction);
    } finally {
      setRunningDeduction(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & date selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#141518]">
            {t.meals.title}
          </h2>
          <p className="text-sm text-[#636873] mt-0.5">
            {t.meals.subtitlePrefix}{' '}
            <span className="font-mono-num tabular-nums font-semibold text-[#141518]">
              {bdt(settings.fixedMealRate)}
            </span>{' '}
            {t.meals.subtitleSuffix}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <label htmlFor="meal-date" className="sr-only">
              {t.meals.selectDateLabel}
            </label>
            <Calendar className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="meal-date"
              type="date"
              value={selectedDate}
              onChange={(e) => {
                setSelectedDate(e.target.value);
                setActionError('');
              }}
              className="h-10 pl-9 pr-3 rounded-xl bg-white border border-black/[0.08] text-sm font-mono tabular-nums text-[#141518] focus:outline-none focus:ring-2 focus:ring-[#111214]/15"
            />
          </div>
          <button
            type="button"
            disabled={!isEditable}
            onClick={() => onSetAllMealsForDate(selectedDate, 'ON')}
            className="px-3.5 py-2.5 rounded-xl bg-[#EFFAD4] text-[#34540E] text-xs font-semibold hover:bg-[#DFF3AD] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer"
          >
            {t.meals.allOn}
          </button>
          <button
            type="button"
            disabled={!isEditable}
            onClick={() => onSetAllMealsForDate(selectedDate, 'OFF')}
            className="px-3.5 py-2.5 rounded-xl bg-white border border-black/[0.08] text-[#525866] text-xs font-semibold hover:bg-[#ECEEF2] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer"
          >
            {t.meals.allOff}
          </button>
        </div>
      </div>

      {/* Manager-controlled Meal Time Window + Atomic Daily Deduction panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Time Window Card */}
        <div className="xl:col-span-6 bg-white rounded-[22px] border border-black/[0.06] shadow-[0_1px_3px_rgba(0,0,0,0.03)] p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                isFinalized
                  ? 'bg-[#EFEAFE] text-[#3F2E8D]'
                  : windowIsOpen
                    ? 'bg-[#EFFAD4] text-[#34540E]'
                    : 'bg-[#FCECEC] text-[#8F1D32]'
              }`}>
                {isFinalized || !windowIsOpen ? (
                  <Lock className="w-5 h-5" />
                ) : (
                  <Unlock className="w-5 h-5" />
                )}
              </div>
              <div>
                <h3 className="font-display text-[15px] font-bold text-[#141518]">
                  {isFinalized
                    ? t.meals.statusFinalizedLocked
                    : windowIsOpen
                      ? t.meals.statusWindowOpen
                      : t.meals.statusWindowExpired}
                </h3>
                <p className="text-xs text-[#6B7280] mt-0.5 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  <span>
                    {time12h(settings.mealWindowOpen)} – {time12h(settings.mealWindowClose)} ·{' '}
                    {fmt(t.meals.nowLabel, { time: time12h(currentHHMM) })}
                  </span>
                </p>
              </div>
            </div>

            {!isFinalized && (
              <button
                type="button"
                aria-pressed={managerOverride}
                onClick={() => setManagerOverride((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  managerOverride
                    ? 'bg-[#111214] text-[#C6F432]'
                    : 'bg-[#F4F5F7] text-[#374151] hover:bg-[#E5E7EB]'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{managerOverride ? t.meals.overrideOn : t.meals.overrideOff}</span>
              </button>
            )}
          </div>

          <form onSubmit={handleSaveWindow} className="flex flex-wrap items-end gap-3 pt-3 border-t border-neutral-100">
            <div>
              <label htmlFor="win-open" className="block text-[11px] font-medium text-[#6B7280] mb-1">
                {t.meals.openingTime}
              </label>
              <input
                id="win-open"
                type="time"
                value={openDraft}
                onChange={(e) => setOpenDraft(e.target.value)}
                className="h-9 px-3 rounded-xl border border-black/10 text-xs font-mono tabular-nums bg-white"
              />
            </div>
            <div>
              <label htmlFor="win-close" className="block text-[11px] font-medium text-[#6B7280] mb-1">
                {t.meals.closingTime}
              </label>
              <input
                id="win-close"
                type="time"
                value={closeDraft}
                onChange={(e) => setCloseDraft(e.target.value)}
                className="h-9 px-3 rounded-xl border border-black/10 text-xs font-mono tabular-nums bg-white"
              />
            </div>
            <button
              type="submit"
              className="h-9 px-4 rounded-xl bg-[#F4F5F7] text-[#141518] text-xs font-semibold hover:bg-[#E5E7EB] transition-colors cursor-pointer whitespace-nowrap"
            >
              {t.meals.updateWindow}
            </button>
          </form>
        </div>

        {/* Atomic Double-Entry Deduction Card */}
        <div className="xl:col-span-6 bg-[#111214] text-white rounded-[22px] p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-display text-[15px] font-bold text-white">
                {t.meals.atomicTitle}
              </h3>
              <p className="text-xs text-[#A0A5B1] mt-1 font-mono-num tabular-nums">
                {fmt(t.meals.onMembersFormula, {
                  count: num(counts.mealOn),
                  rate: bdt(settings.fixedMealRate),
                })}{' '}
                <span className="text-[#C6F432] font-semibold">
                  {bdt(projectedTotal)}
                </span>
              </p>
            </div>
            <span className="text-[11px] font-mono text-[#A0A5B1] shrink-0">
              {makeDeductionRef(selectedDate)}
            </span>
          </div>

          <div className="text-xs text-[#C5C9D2] leading-relaxed">
            {isFinalized ? (
              <div className="flex items-start gap-2 text-[#C6F432]">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  {fmt(t.meals.completedSummary, {
                    date: num(selectedDate),
                    count: num(existingBatch!.onCount),
                    rate: bdt(existingBatch!.mealRate),
                    total: bdt(existingBatch!.totalAmount),
                  })}
                </span>
              </div>
            ) : (
              <span>
                {fmt(t.meals.pendingSummary, {
                  count: num(counts.mealOn),
                  rate: bdt(settings.fixedMealRate),
                  total: bdt(projectedTotal),
                })}
              </span>
            )}
          </div>

          {actionError && (
            <div className="px-3 py-2 rounded-xl bg-[#3A1C24] text-[#FDA4AF] text-xs font-medium">
              {actionError}
            </div>
          )}

          <div className="flex items-center justify-between gap-3 pt-1">
            <span className="text-[11px] text-[#8E939E]">
              {isFinalized ? t.meals.permanentLockActive : t.meals.cannotRunTwice}
            </span>
            <button
              type="button"
              disabled={isFinalized || runningDeduction || counts.mealOn === 0}
              onClick={handleExecuteDeduction}
              className={`px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                isFinalized
                  ? 'bg-[#262930] text-[#8E939E] cursor-not-allowed'
                  : 'bg-[#C6F432] text-[#111214] hover:bg-[#B4E023] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed'
              }`}
            >
              {isFinalized
                ? t.meals.alreadyDeducted
                : runningDeduction
                  ? t.meals.processing
                  : fmt(t.meals.lockAndDeduct, { total: bdt(projectedTotal) })}
            </button>
          </div>
        </div>
      </div>

      {/* Single Daily ON/OFF Member Table */}
      <div className="bg-white rounded-[22px] border border-black/[0.06] shadow-[0_1px_3px_rgba(0,0,0,0.03)] overflow-hidden">
        <div className="px-5 py-4 border-b border-neutral-100 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-[15px] font-bold text-[#141518]">
              {fmt(t.meals.listTitle, { date: num(selectedDate) })}
            </h3>
            <p className="text-xs text-[#6B7280] mt-0.5">
              {fmt(t.meals.listSummary, {
                on: num(counts.mealOn),
                off: num(counts.mealOff),
              })}{' '}
              <span className="font-mono-num tabular-nums font-medium text-[#141518]">
                {bdt(projectedTotal)}
              </span>
            </p>
          </div>
          {!isEditable && !isFinalized && (
            <span className="text-xs font-medium text-[#8F1D32]">
              {t.meals.lockedOutsideWindow}
            </span>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-neutral-100 text-[12px] font-medium text-[#7C828D]">
                <th className="py-3.5 px-5 font-medium">{t.meals.colMember}</th>
                <th className="py-3.5 px-4 font-medium">{t.meals.colRole}</th>
                <th className="py-3.5 px-4 text-center font-medium">{t.meals.colDailyStatus}</th>
                <th className="py-3.5 px-4 text-right font-medium">{t.meals.colCharge}</th>
                <th className="py-3.5 px-5 text-right font-medium">{t.meals.colAccountState}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 text-sm">
              {activeMembers.map((member) => {
                const entry = entriesMap.get(member.id);
                const isOn = entry?.status === 'ON';
                const charged = isFinalized && existingBatch?.onMemberIds.includes(member.id);
                return (
                  <tr key={member.id} className="hover:bg-[#FAFAFB] transition-colors">
                    <td className="py-3 px-5">
                      <div className="flex items-center gap-3">
                        <Avatar name={member.name} src={member.avatarUrl} size="sm" />
                        <div>
                          <div className="font-medium text-[#141518] whitespace-nowrap">
                            {member.name}
                          </div>
                          {entry?.note && (
                            <div className="text-[11px] text-[#6B7280]">{entry.note}</div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#6B7280] whitespace-nowrap">
                      {translateRole(member.role, lang)}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        type="button"
                        disabled={!isEditable}
                        aria-label={fmt(t.meals.toggleAria, {
                          next: isOn ? t.dashboard.statusOff : t.dashboard.statusOn,
                          name: member.name,
                        })}
                        aria-pressed={isOn}
                        onClick={() =>
                          onSetSingleMealStatus(member.id, selectedDate, isOn ? 'OFF' : 'ON')
                        }
                        className={`min-w-[84px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                          !isEditable
                            ? isOn
                              ? 'bg-[#EFFAD4] text-[#34540E] opacity-75 cursor-not-allowed'
                              : 'bg-[#F4F5F7] text-[#9CA3AF] cursor-not-allowed'
                            : isOn
                              ? 'bg-[#C6F432] text-[#111214] hover:bg-[#B4E023] cursor-pointer'
                              : 'bg-[#F4F5F7] text-[#6B7280] hover:bg-[#E5E7EB] cursor-pointer'
                        }`}
                      >
                        {isOn ? t.meals.mealOn : t.meals.mealOff}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num tabular-nums font-medium text-[#141518]">
                      {isOn ? bdt(settings.fixedMealRate) : bdt(0)}
                    </td>
                    <td className="py-3 px-5 text-right text-xs font-medium whitespace-nowrap">
                      {charged ? (
                        <span className="text-[#15803D]">{t.meals.stateDeductedOnce}</span>
                      ) : isFinalized ? (
                        <span className="text-[#6B7280]">{t.meals.stateNotCharged}</span>
                      ) : isOn ? (
                        <span className="text-[#854D0E]">{t.meals.statePending}</span>
                      ) : (
                        <span className="text-[#6B7280]">{t.meals.stateNoCharge}</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Permanent Stored Final Daily Meal Lists (Audit History) */}
      <div className="bg-white rounded-[22px] border border-black/[0.06] shadow-[0_1px_3px_rgba(0,0,0,0.03)] overflow-hidden">
        <div className="px-5 py-4 border-b border-neutral-100">
          <h3 className="font-display text-[15px] font-bold text-[#141518]">
            {t.meals.auditLogTitle}
          </h3>
          <p className="text-xs text-[#6B7280] mt-0.5">
            {t.meals.auditLogSubtitle}
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-neutral-100 text-[12px] font-medium text-[#7C828D]">
                <th className="py-3 px-5 font-medium">{t.meals.colDateRef}</th>
                <th className="py-3 px-4 font-medium">{t.meals.colFinalOnMembers}</th>
                <th className="py-3 px-4 text-right font-medium">{t.meals.colRate}</th>
                <th className="py-3 px-4 text-right font-medium">{t.meals.colManagerDebit}</th>
                <th className="py-3 px-5 font-medium">{t.meals.colExecutedBy}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 text-sm">
              {dailyDeductions
                .slice()
                .sort((a, b) => b.date.localeCompare(a.date))
                .map((batch) => (
                  <tr key={batch.id} className="hover:bg-[#FAFAFB]">
                    <td className="py-3 px-5 whitespace-nowrap">
                      <div className="font-mono-num tabular-nums text-xs font-semibold text-[#141518]">
                        {num(batch.date)}
                      </div>
                      <div className="font-mono text-[11px] text-[#6B7280]">{batch.id}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#374151] max-w-sm">
                      <span className="font-semibold text-[#141518]">
                        {fmt(t.meals.auditOnCount, { count: num(batch.onCount) })}
                      </span>{' '}
                      {batch.onMemberIds.map((id) => memberName(id)).join(', ')}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num tabular-nums text-[#525866]">
                      {bdt(batch.mealRate)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num tabular-nums font-semibold text-[#9F1239]">
                      -{bdt(batch.totalAmount)}
                    </td>
                    <td className="py-3 px-5 text-xs text-[#6B7280] whitespace-nowrap">
                      {batch.executedBy}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
