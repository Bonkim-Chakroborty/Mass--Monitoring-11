import { useState, type FormEvent } from 'react';
import { ArrowLeft, CheckCircle2, Loader2, Lock } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { AuthLayout } from './AuthLayout';
import { useI18n } from '../../i18n/I18nContext';
import { backendApi } from '../../services/backendApi';

export function ResetPasswordPage() {
  const { t } = useI18n();
  const [params] = useSearchParams();
  const [token, setToken] = useState(params.get('token') ?? '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError(null);

    if (newPassword !== confirmPassword) {
      setError(t.authPages.passwordMismatchError);
      return;
    }

    setBusy(true);
    try {
      await backendApi.confirmPasswordReset({
        token: token.trim(),
        newPassword,
        confirmPassword,
      });
      setDone(true);
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title={t.authPages.resetTitle}
      subtitle={t.authPages.resetSubtitle}
    >
      {done ? (
        <div className="space-y-4 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#E6F6EC] text-[#15803D] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <p className="text-sm font-medium text-[#14532D]">{t.authPages.resetSuccessNotice}</p>
          <Link
            to="/login"
            className="w-full h-11 rounded-xl bg-[#111214] text-white text-sm font-semibold hover:bg-[#23252A] inline-flex items-center justify-center"
          >
            {t.authPages.loginSubmit}
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-xl bg-[#FFF1F2] border border-[#FECDD3] px-3.5 py-2.5 text-xs font-medium text-[#9F1239]"
            >
              {error}
            </div>
          )}

          <div>
            <label htmlFor="reset-token" className="block text-xs font-medium text-[#374151] mb-1.5">
              {t.authPages.resetTokenLabel}
            </label>
            <input
              id="reset-token"
              type="text"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              className="w-full h-10 px-3.5 rounded-xl bg-white border border-black/[0.1] font-mono text-xs focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
            />
          </div>

          <div>
            <label htmlFor="reset-pw" className="block text-xs font-medium text-[#374151] mb-1.5">
              {t.authPages.newPasswordLabel}
            </label>
            <input
              id="reset-pw"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-white border border-black/[0.1] text-sm focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
            />
          </div>

          <div>
            <label htmlFor="reset-confirm" className="block text-xs font-medium text-[#374151] mb-1.5">
              {t.authPages.confirmPasswordLabel}
            </label>
            <input
              id="reset-confirm"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-white border border-black/[0.1] text-sm focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full h-11 rounded-xl bg-[#111214] text-white text-sm font-semibold hover:bg-[#23252A] disabled:opacity-60 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {busy ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Lock className="w-4 h-4 text-[#C6F432]" />
            )}
            <span>{t.authPages.resetSubmit}</span>
          </button>

          <div className="pt-2 text-center">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#525866] hover:text-[#111214]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{t.authPages.backToLogin}</span>
            </Link>
          </div>
        </form>
      )}
    </AuthLayout>
  );
}
