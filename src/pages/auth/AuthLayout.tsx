import { UtensilsCrossed } from 'lucide-react';
import { LanguageSwitcher } from '../../components/LanguageSwitcher';
import { useI18n } from '../../i18n/I18nContext';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  badge?: string;
  tone?: 'default' | 'dark';
  children: React.ReactNode;
}

export function AuthLayout({
  title,
  subtitle,
  badge,
  tone = 'default',
  children,
}: AuthLayoutProps) {
  const { t, lang } = useI18n();

  return (
    <div className="min-h-screen bg-[#F4F5F7] text-[#141518] flex flex-col">
      {/* Top strip with brand & EN/বাংলা language switcher */}
      <header className="w-full max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#111214] text-[#C6F432] flex items-center justify-center shrink-0">
            <UtensilsCrossed className="w-[18px] h-[18px]" strokeWidth={2.4} />
          </div>
          <div className="min-w-0">
            <div className="font-display text-[15px] font-bold tracking-tight text-[#111214] leading-tight truncate">
              {t.app.brandName}
            </div>
            <div className="text-[11px] text-[#6B7280] leading-tight truncate">
              {t.authPages.brandSubtitle}
            </div>
          </div>
        </div>
        <LanguageSwitcher />
      </header>

      {/* Main centered card */}
      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-6 sm:py-10">
        <div className="w-full max-w-[460px]">
          <div
            className={`rounded-[24px] overflow-hidden border shadow-[0_12px_40px_rgba(17,18,20,0.06)] ${
              tone === 'dark'
                ? 'bg-[#111214] border-white/10 text-white'
                : 'bg-white border-black/[0.06] text-[#141518]'
            }`}
          >
            <div
              className={`px-6 sm:px-8 pt-7 pb-5 border-b ${
                tone === 'dark' ? 'border-white/10' : 'border-neutral-100'
              }`}
            >
              {badge && (
                <div
                  className={`inline-block mb-3 px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                    tone === 'dark'
                      ? 'bg-[#C6F432] text-[#111214]'
                      : 'bg-[#EFFAD4] text-[#34540E]'
                  }`}
                >
                  {badge}
                </div>
              )}
              <h1
                className={`font-display text-[22px] sm:text-[24px] font-bold leading-snug ${
                  lang === 'bn' ? 'tracking-normal' : 'tracking-tight'
                }`}
              >
                {title}
              </h1>
              <p
                className={`text-sm mt-1.5 leading-relaxed ${
                  tone === 'dark' ? 'text-[#A0A5B1]' : 'text-[#525866]'
                }`}
              >
                {subtitle}
              </p>
            </div>

            <div className="px-6 sm:px-8 py-6">{children}</div>
          </div>
        </div>
      </main>
    </div>
  );
}
