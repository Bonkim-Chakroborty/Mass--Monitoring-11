import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  formatBDTLocale,
  formatDigits,
  formatMessage,
  formatMonthLabelLocale,
  formatTime12hLocale,
  TRANSLATIONS,
  type Language,
  type TranslationDict,
} from './translations';

const LANG_STORAGE_PREFIX = 'mess_manager_lang';

function readStoredLanguage(userUid?: string | null): Language {
  try {
    if (userUid) {
      const userVal = localStorage.getItem(`${LANG_STORAGE_PREFIX}_${userUid}`);
      if (userVal === 'bn' || userVal === 'en') return userVal;
    }
    const globalVal = localStorage.getItem(LANG_STORAGE_PREFIX);
    if (globalVal === 'bn' || globalVal === 'en') return globalVal;
  } catch {
    // Ignore storage access errors
  }
  return 'en';
}

interface I18nContextValue {
  lang: Language;
  setLang: (next: Language) => void;
  t: TranslationDict;
  fmt: (template: string, vars: Record<string, string | number>) => string;
  num: (value: string | number) => string;
  bdt: (amount: number, showSign?: boolean) => string;
  time12h: (hhmm: string) => string;
  month: (label: string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({
  children,
  userUid,
}: {
  children: React.ReactNode;
  userUid?: string | null;
}) {
  const [lang, setLangState] = useState<Language>(() => readStoredLanguage(userUid));

  // Sync per-user preference when signed-in account changes
  useEffect(() => {
    if (!userUid) return;
    try {
      const userVal = localStorage.getItem(`${LANG_STORAGE_PREFIX}_${userUid}`);
      if (userVal === 'bn' || userVal === 'en') {
        setLangState(userVal);
      }
    } catch {
      // Ignore storage errors
    }
  }, [userUid]);

  // Apply document lang attribute & title for proper Unicode Bengali font switching
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = TRANSLATIONS[lang].app.pageTitle;
  }, [lang]);

  const setLang = useCallback(
    (next: Language) => {
      setLangState(next);
      try {
        localStorage.setItem(LANG_STORAGE_PREFIX, next);
        if (userUid) {
          localStorage.setItem(`${LANG_STORAGE_PREFIX}_${userUid}`, next);
        }
      } catch {
        // Ignore storage errors
      }
    },
    [userUid],
  );

  const value = useMemo<I18nContextValue>(
    () => ({
      lang,
      setLang,
      t: TRANSLATIONS[lang],
      fmt: formatMessage,
      num: (v) => formatDigits(v, lang),
      bdt: (amount, showSign = false) => formatBDTLocale(amount, lang, showSign),
      time12h: (hhmm) => formatTime12hLocale(hhmm, lang),
      month: (label) => formatMonthLabelLocale(label, lang),
    }),
    [lang, setLang],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within an I18nProvider.');
  }
  return ctx;
}
