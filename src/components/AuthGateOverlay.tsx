import { Cloud, UtensilsCrossed } from 'lucide-react';
import { LanguageSwitcher } from './LanguageSwitcher';
import { useI18n } from '../i18n/I18nContext';

interface AuthGateOverlayProps {
  onResumeWorkspace: () => void;
  onSignInGoogle: () => void;
}

export function AuthGateOverlay({
  onResumeWorkspace,
  onSignInGoogle,
}: AuthGateOverlayProps) {
  const { t } = useI18n();

  return (
    <div className="min-h-screen bg-[#111214] flex flex-col items-center justify-center p-6 relative">
      <div className="absolute top-6 right-6">
        <LanguageSwitcher tone="dark" />
      </div>
      <div className="w-full max-w-md bg-white rounded-[26px] p-8 shadow-2xl text-center">
        <div className="mx-auto w-12 h-12 rounded-2xl bg-[#C6F432] text-[#111214] flex items-center justify-center mb-5">
          <UtensilsCrossed className="w-6 h-6" strokeWidth={2.4} />
        </div>
        <h1 className="font-display text-2xl font-bold text-[#141518]">
          {t.app.brandName}
        </h1>
        <p className="text-sm text-[#636873] mt-2 leading-relaxed">
          {t.auth.signedOutSubtitle}
        </p>
        <div className="mt-7 space-y-3">
          <button
            type="button"
            onClick={onSignInGoogle}
            className="w-full h-11 rounded-xl bg-[#111214] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#23252A] transition-colors cursor-pointer"
          >
            <Cloud className="w-4 h-4 text-[#C6F432]" />
            <span>{t.auth.signInGoogle}</span>
          </button>
          <button
            type="button"
            onClick={onResumeWorkspace}
            className="w-full h-11 rounded-xl bg-[#F4F5F7] text-[#141518] text-sm font-medium hover:bg-[#E5E7EB] transition-colors cursor-pointer"
          >
            {t.auth.continueDashboard}
          </button>
        </div>
      </div>
    </div>
  );
}
