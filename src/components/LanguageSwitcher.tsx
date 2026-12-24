import { Languages } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';

interface LanguageSwitcherProps {
  compact?: boolean;
  tone?: 'light' | 'dark';
}

export function LanguageSwitcher({
  compact = false,
  tone = 'light',
}: LanguageSwitcherProps) {
  const { lang, setLang, t } = useI18n();

  const wrapClass =
    tone === 'dark'
      ? 'bg-white/10 border-white/10'
      : 'bg-white border-black/[0.06]';

  const activeClass =
    tone === 'dark'
      ? 'bg-[#C6F432] text-[#111214]'
      : 'bg-[#111214] text-white';

  const inactiveClass =
    tone === 'dark'
      ? 'text-[#D1D5DB] hover:text-white'
      : 'text-[#525866] hover:text-[#141518]';

  return (
    <div
      role="group"
      aria-label={t.app.languageLabel}
      className={`inline-flex items-center p-0.5 rounded-xl border shrink-0 ${wrapClass}`}
    >
      {!compact && (
        <Languages
          className={`w-3.5 h-3.5 ml-2 mr-1 hidden sm:block shrink-0 ${
            tone === 'dark' ? 'text-[#A0A5B1]' : 'text-[#6B7280]'
          }`}
          aria-hidden="true"
        />
      )}
      <button
        type="button"
        aria-pressed={lang === 'en'}
        onClick={() => setLang('en')}
        className={`px-2.5 py-1.5 rounded-[10px] text-[12px] font-semibold leading-none transition-colors whitespace-nowrap cursor-pointer ${
          lang === 'en' ? activeClass : inactiveClass
        }`}
      >
        {t.app.englishOption}
      </button>
      <button
        type="button"
        aria-pressed={lang === 'bn'}
        onClick={() => setLang('bn')}
        className={`px-2.5 py-1.5 rounded-[10px] text-[12px] font-semibold leading-none transition-colors whitespace-nowrap cursor-pointer ${
          lang === 'bn' ? activeClass : inactiveClass
        }`}
      >
        {t.app.banglaOption}
      </button>
    </div>
  );
}
