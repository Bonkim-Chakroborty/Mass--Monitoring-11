import { useState } from 'react';
import { Cloud, Database, Languages, RotateCcw, Save } from 'lucide-react';
import { LanguageSwitcher } from './LanguageSwitcher';
import { useI18n } from '../i18n/I18nContext';
import { LIMITS } from '../utils/calculations';
import type { MessSettings } from '../types/mess';

interface SettingsViewProps {
  settings: MessSettings;
  userEmail: string | null;
  isCloudSignedIn: boolean;
  onSaveSettings: (settings: MessSettings) => void;
  onSignInGoogle: () => void;
  onSeedCloudSample: () => void;
  onResetDemoData: () => void;
}

export function SettingsView({
  settings,
  userEmail,
  isCloudSignedIn,
  onSaveSettings,
  onSignInGoogle,
  onSeedCloudSample,
  onResetDemoData,
}: SettingsViewProps) {
  const { t, fmt } = useI18n();
  const [form, setForm] = useState<MessSettings>(settings);
  const [savedState, setSavedState] = useState<'none' | 'saved' | 'err_names' | 'err_rate'>('none');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.messName.trim() || !form.managerName.trim()) {
      setSavedState('err_names');
      return;
    }
    if (!form.fixedMealRate || form.fixedMealRate <= 0) {
      setSavedState('err_rate');
      return;
    }
    onSaveSettings({
      ...form,
      messName: form.messName.trim().slice(0, LIMITS.NAME_MAX),
      managerName: form.managerName.trim().slice(0, LIMITS.NAME_MAX),
      address: form.address.trim().slice(0, LIMITS.ITEMS_MAX),
      fixedMealRate: Math.max(1, Math.round(Number(form.fixedMealRate) || 40)),
      managerOpeningBalance: Math.max(0, Math.round(Number(form.managerOpeningBalance) || 0)),
      monthlyFixedCost: Math.max(0, Math.round(Number(form.monthlyFixedCost) || 0)),
      riceAlertThresholdKg: Math.max(0, Math.round(Number(form.riceAlertThresholdKg) || 0)),
    });
    setSavedState('saved');
    setTimeout(() => setSavedState('none'), 3000);
  };

  const feedbackText =
    savedState === 'saved'
      ? t.toasts.settingsSaved
      : savedState === 'err_names'
        ? t.settings.validationNamesRequired
        : savedState === 'err_rate'
          ? t.settings.validationRatePositive
          : '';

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="font-display text-xl font-bold text-[#141518]">{t.settings.title}</h2>
        <p className="text-sm text-[#636873] mt-0.5">{t.settings.subtitle}</p>
      </div>

      {/* Language Preference Card */}
      <section className="bg-white rounded-[22px] border border-black/[0.06] shadow-[0_1px_3px_rgba(0,0,0,0.03)] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#EFFAD4] text-[#34540E] flex items-center justify-center shrink-0">
              <Languages className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-[15px] font-bold text-[#141518]">
                {t.settings.languageSectionTitle}
              </h3>
              <p className="text-xs text-[#6B7280] mt-0.5">{t.settings.languageSectionDesc}</p>
            </div>
          </div>
          <LanguageSwitcher compact />
        </div>
      </section>

      {/* Cloud sync panel */}
      <section className="bg-white rounded-[22px] border border-black/[0.06] shadow-[0_1px_3px_rgba(0,0,0,0.03)] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                isCloudSignedIn
                  ? 'bg-[#E6F6EC] text-[#14532D]'
                  : 'bg-[#EFEAFE] text-[#3F2E8D]'
              }`}
            >
              <Cloud className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-[15px] font-bold text-[#141518]">
                {isCloudSignedIn ? t.settings.cloudConnectedTitle : t.settings.cloudConnectTitle}
              </h3>
              <p className="text-xs text-[#6B7280] mt-0.5">
                {isCloudSignedIn
                  ? fmt(t.settings.cloudConnectedDesc, { email: userEmail ?? '' })
                  : t.settings.cloudConnectDesc}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!isCloudSignedIn ? (
              <button
                type="button"
                onClick={onSignInGoogle}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#111214] text-white text-sm font-medium hover:bg-[#23252A] cursor-pointer whitespace-nowrap"
              >
                <Cloud className="w-4 h-4 text-[#C6F432]" />
                <span>{t.auth.signInGoogle}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onSeedCloudSample}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#EFFAD4] text-[#34540E] text-sm font-semibold hover:bg-[#DFF3AD] cursor-pointer whitespace-nowrap"
              >
                <Database className="w-4 h-4" />
                <span>{t.settings.loadSampleMembers}</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Mess Configuration form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-[22px] border border-black/[0.06] shadow-[0_1px_3px_rgba(0,0,0,0.03)] p-6 space-y-5"
      >
        <h3 className="font-display text-[15px] font-bold text-[#141518]">
          {t.settings.configTitle}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="s-name" className="block text-xs font-medium text-[#374151] mb-1.5">
              {t.settings.fieldMessName}
            </label>
            <input
              id="s-name"
              type="text"
              maxLength={LIMITS.NAME_MAX}
              value={form.messName}
              onChange={(e) => setForm({ ...form, messName: e.target.value })}
              className="w-full h-10 px-3.5 rounded-xl border border-black/10 text-sm focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
            />
          </div>
          <div>
            <label htmlFor="s-mgr" className="block text-xs font-medium text-[#374151] mb-1.5">
              {t.settings.fieldManagerName}
            </label>
            <input
              id="s-mgr"
              type="text"
              maxLength={LIMITS.NAME_MAX}
              value={form.managerName}
              onChange={(e) => setForm({ ...form, managerName: e.target.value })}
              className="w-full h-10 px-3.5 rounded-xl border border-black/10 text-sm focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="s-addr" className="block text-xs font-medium text-[#374151] mb-1.5">
              {t.settings.fieldAddress}
            </label>
            <input
              id="s-addr"
              type="text"
              maxLength={LIMITS.ITEMS_MAX}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full h-10 px-3.5 rounded-xl border border-black/10 text-sm focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
            />
          </div>

          <div>
            <label htmlFor="s-rate" className="block text-xs font-medium text-[#374151] mb-1.5">
              {t.settings.fieldFixedMealRate}
            </label>
            <input
              id="s-rate"
              type="number"
              min={1}
              max={5000}
              value={form.fixedMealRate}
              onChange={(e) =>
                setForm({ ...form, fixedMealRate: Number(e.target.value) })
              }
              className="w-full h-10 px-3.5 rounded-xl border border-black/10 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
            />
          </div>
          <div>
            <label htmlFor="s-mgrbal" className="block text-xs font-medium text-[#374151] mb-1.5">
              {t.settings.fieldManagerOpeningBalance}
            </label>
            <input
              id="s-mgrbal"
              type="number"
              min={0}
              value={form.managerOpeningBalance}
              onChange={(e) =>
                setForm({ ...form, managerOpeningBalance: Number(e.target.value) })
              }
              className="w-full h-10 px-3.5 rounded-xl border border-black/10 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
            />
          </div>

          <div>
            <label htmlFor="s-open" className="block text-xs font-medium text-[#374151] mb-1.5">
              {t.settings.fieldWindowOpen}
            </label>
            <input
              id="s-open"
              type="time"
              value={form.mealWindowOpen}
              onChange={(e) => setForm({ ...form, mealWindowOpen: e.target.value })}
              className="w-full h-10 px-3.5 rounded-xl border border-black/10 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
            />
          </div>
          <div>
            <label htmlFor="s-close" className="block text-xs font-medium text-[#374151] mb-1.5">
              {t.settings.fieldWindowClose}
            </label>
            <input
              id="s-close"
              type="time"
              value={form.mealWindowClose}
              onChange={(e) => setForm({ ...form, mealWindowClose: e.target.value })}
              className="w-full h-10 px-3.5 rounded-xl border border-black/10 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
            />
          </div>

          <div>
            <label htmlFor="s-month" className="block text-xs font-medium text-[#374151] mb-1.5">
              {t.settings.fieldMonthLabel}
            </label>
            <input
              id="s-month"
              type="text"
              maxLength={40}
              value={form.monthLabel}
              onChange={(e) => setForm({ ...form, monthLabel: e.target.value })}
              className="w-full h-10 px-3.5 rounded-xl border border-black/10 text-sm focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
            />
          </div>
          <div>
            <label htmlFor="s-fixed" className="block text-xs font-medium text-[#374151] mb-1.5">
              {t.settings.fieldMonthlyFixedCost}
            </label>
            <input
              id="s-fixed"
              type="number"
              min={0}
              value={form.monthlyFixedCost}
              onChange={(e) =>
                setForm({ ...form, monthlyFixedCost: Number(e.target.value) })
              }
              className="w-full h-10 px-3.5 rounded-xl border border-black/10 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
            />
          </div>
          <div>
            <label htmlFor="s-rice" className="block text-xs font-medium text-[#374151] mb-1.5">
              {t.settings.fieldRiceThreshold}
            </label>
            <input
              id="s-rice"
              type="number"
              min={0}
              value={form.riceAlertThresholdKg}
              onChange={(e) =>
                setForm({ ...form, riceAlertThresholdKg: Number(e.target.value) })
              }
              className="w-full h-10 px-3.5 rounded-xl border border-black/10 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-neutral-100">
          <div className="flex items-center gap-3">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#111214] text-white text-sm font-medium hover:bg-[#23252A] cursor-pointer"
            >
              <Save className="w-4 h-4 text-[#C6F432]" />
              <span>{t.settings.saveSettings}</span>
            </button>
            {feedbackText && (
              <span
                className={`text-xs font-medium ${
                  savedState === 'saved' ? 'text-[#15803D]' : 'text-[#9F1239]'
                }`}
              >
                {feedbackText}
              </span>
            )}
          </div>

          {!isCloudSignedIn && (
            <button
              type="button"
              onClick={onResetDemoData}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium text-[#6B7280] hover:bg-[#F4F5F7] hover:text-[#141518] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.settings.resetPreviewData}</span>
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
