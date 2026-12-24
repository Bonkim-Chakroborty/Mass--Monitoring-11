import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Loader2, LogIn, ShieldCheck } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthLayout } from './AuthLayout';
import { useAuthContext } from '../../contexts/AuthContext';
import { useI18n } from '../../i18n/I18nContext';
import { ApiError } from '../../services/apiClient';

export function LoginPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { loginWithEmail } = useAuthContext();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);

    try {
      const res = await loginWithEmail(email.trim(), password);
      if (res.accountStatus === 'pending' || res.redirectTo === '/pending-approval') {
        navigate('/pending-approval', { replace: true });
        return;
      }
      if (res.accountStatus === 'rejected' || res.redirectTo === '/account-rejected') {
        navigate('/account-rejected', { replace: true });
        return;
      }
      navigate(res.redirectTo || '/', { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.status === 403 && /rejected/i.test(err.message)) {
        navigate('/account-rejected', { replace: true });
        return;
      }
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title={t.authPages.loginTitle}
      subtitle={t.authPages.loginSubtitle}
    >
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
          <label
            htmlFor="login-email"
            className="block text-xs font-medium text-[#374151] mb-1.5"
          >
            {t.authPages.emailLabel}
          </label>
          <input
            id="login-email"
            type="email"
            required
            autoComplete="email"
            placeholder={t.authPages.emailPlaceholder}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full h-11 px-3.5 rounded-xl bg-white border border-black/[0.1] text-sm text-[#141518] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="login-password"
              className="block text-xs font-medium text-[#374151]"
            >
              {t.authPages.passwordLabel}
            </label>
            <Link
              to="/forgot-password"
              className="text-xs font-medium text-[#4338CA] hover:underline"
            >
              {t.authPages.forgotPasswordLink}
            </Link>
          </div>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-11 pl-3.5 pr-11 rounded-xl bg-white border border-black/[0.1] text-sm text-[#141518] focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? t.authPages.hidePassword : t.authPages.showPassword}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[#6B7280] hover:bg-[#F4F5F7] cursor-pointer"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={busy}
          className="w-full h-11 rounded-xl bg-[#111214] text-white text-sm font-semibold hover:bg-[#23252A] disabled:opacity-60 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          {busy ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <LogIn className="w-4 h-4 text-[#C6F432]" />
          )}
          <span>{t.authPages.loginSubmit}</span>
        </button>

        <div className="pt-3 border-t border-neutral-100 flex flex-col gap-2.5 text-center">
          <p className="text-xs text-[#525866]">
            {t.authPages.noAccountPrompt}{' '}
            <Link to="/register" className="font-semibold text-[#111214] hover:underline">
              {t.authPages.createAccountLink}
            </Link>
          </p>
          <Link
            to="/super-admin/login"
            className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-[#525866] hover:text-[#111214] transition-colors py-1"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{t.authPages.superAdminPortalLink}</span>
          </Link>
        </div>
      </form>
    </AuthLayout>
  );
}
