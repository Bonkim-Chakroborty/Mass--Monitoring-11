import { ShieldX } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AuthLayout } from './AuthLayout';
import { useAuthContext } from '../../contexts/AuthContext';
import { useI18n } from '../../i18n/I18nContext';

export function AccountRejectedPage() {
  const { t } = useI18n();
  const { statusNotice } = useAuthContext();

  return (
    <AuthLayout
      title={t.authPages.rejectedTitle}
      subtitle={t.authPages.rejectedSubtitle}
      badge={t.approvals.statusRejected}
    >
      <div className="space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-[#FFF1F2] text-[#9F1239] flex items-center justify-center">
          <ShieldX className="w-6 h-6" />
        </div>

        <p className="text-sm text-[#374151] leading-relaxed">{t.authPages.rejectedHint}</p>

        {statusNotice?.reviewNote && (
          <div className="rounded-xl bg-[#FFF1F2] border border-[#FECDD3] p-4 space-y-1">
            <div className="text-[11px] font-semibold text-[#9F1239]">
              {t.authPages.rejectedNoteLabel}
            </div>
            <p className="text-xs text-[#881337]">{statusNotice.reviewNote}</p>
          </div>
        )}

        <Link
          to="/login"
          className="w-full h-11 rounded-xl bg-[#111214] text-white text-sm font-semibold hover:bg-[#23252A] inline-flex items-center justify-center transition-colors"
        >
          {t.authPages.backToLogin}
        </Link>
      </div>
    </AuthLayout>
  );
}
