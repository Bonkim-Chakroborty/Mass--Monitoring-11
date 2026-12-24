import { Clock3 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AuthLayout } from './AuthLayout';
import { useAuthContext } from '../../contexts/AuthContext';
import { useI18n } from '../../i18n/I18nContext';

export function PendingApprovalPage() {
  const { t } = useI18n();
  const { statusNotice } = useAuthContext();

  return (
    <AuthLayout
      title={t.authPages.pendingTitle}
      subtitle={t.authPages.pendingSubtitle}
      badge={t.approvals.statusPending}
    >
      <div className="space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-[#FEF9C3] text-[#854D0E] flex items-center justify-center">
          <Clock3 className="w-6 h-6" />
        </div>

        <p className="text-sm text-[#374151] leading-relaxed">{t.authPages.pendingHint}</p>

        {statusNotice && (
          <div className="rounded-xl bg-[#F4F5F7] border border-black/[0.06] p-4 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#6B7280]">{t.authPages.pendingApplicantLabel}</span>
              <span className="font-semibold text-[#141518] truncate">{statusNotice.email}</span>
            </div>
            {statusNotice.requestedRole && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#6B7280]">{t.authPages.pendingRoleLabel}</span>
                <span className="font-semibold text-[#141518]">
                  {statusNotice.requestedRole === 'Manager'
                    ? t.phase1.roleManager
                    : t.phase1.roleMember}
                </span>
              </div>
            )}
          </div>
        )}

        <Link
          to="/login"
          className="w-full h-11 rounded-xl bg-[#111214] text-white text-sm font-semibold hover:bg-[#23252A] inline-flex items-center justify-center transition-colors"
        >
          {t.authPages.checkStatusButton}
        </Link>
      </div>
    </AuthLayout>
  );
}
