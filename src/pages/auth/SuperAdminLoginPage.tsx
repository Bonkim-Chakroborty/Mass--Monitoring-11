import { useState, type FormEvent } from 'react';
import { ArrowLeft, Eye, EyeOff, Loader2, Lock, ShieldCheck } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthLayout } from './AuthLayout';
import { useAuthContext } from '../../contexts/AuthContext';
import { useI18n } from '../../i18n/I18nContext';

export function SuperAdminLoginPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const {
    needsSuperAdminSetup,
    requiresSetupSecret,
    loginSuperAdmin,
    setupSuperAdmin,
  } = useAuthContext();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [setupSecret, setSetupSecret] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isSetupMode = needsSuperAdminSetup;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError(null);

    if (isSetupMode && password !== confirmPassword) {
      setError(t.authPages.passwordMismatchError);
      return;
    }

    setBusy(true);
    try {
      if (isSetupMode) {
        const res = await setupSuperAdmin({
          fullName: displayName.trim(),
          email: email.trim(),
          password,
          confirmPassword,
          setupSecret: setupSecret.trim() || undefined,
        });
        navigate(res.redirectTo || '/admin/dashboard', { replace: true });
      } else {
        const res = await loginSuperAdmin(email.trim(), password);
        navigate(res.redirectTo || '/admin/dashboard', { replace: true });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      tone="dark"
      badge={t.authPages.superAdminBadge}
      title={isSetupMode ? t.authPages.superAdminSetupTitle : t.authPages.superAdminTitle}
      subtitle={isSetupMode ? t.authPages.superAdminSetupSubtitle : t.authPages.superAdminSubtitle}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-xl bg-white/[0.06] border border-white/10 px-3.5 py-2.5 text-xs text-[#C6F432] flex items-start gap-2">
          <Lock className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            {isSetupMode
              ? t.authPages.superAdminSetupNotice
              : t.authPages.superAdminLockedBanner}
          </span>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl bg-[#4C1D24] border border-[#9F1239]/60 px-3.5 py-2.5 text-xs font-medium text-[#FECDD3]"
          >
            {error}
          </div>
        )}

        {isSetupMode && (
          <div>
            <label
              htmlFor="sa-name"
              className="block text-xs font-medium text-[#D1D5DB] mb-1.5"
            >
              {t.authPages.fullNameLabel}
            </label>
            <input
              id="sa-name"
              type="text"
              required
              minLength={2}
              placeholder={t.authPages.fullNamePlaceholder}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-[#1C1E23] border border-white/15 text-sm text-white placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#C6F432]/40"
            />
          </div>
        )}

        <div>
          <label
            htmlFor="sa-email"
            className="block text-xs font-medium text-[#D1D5DB] mb-1.5"
          >
            {t.authPages.emailLabel}
          </label>
          <input
            id="sa-email"
            type="email"
            required
            autoComplete="email"
            placeholder={t.authPages.emailPlaceholder}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full h-11 px-3.5 rounded-xl bg-[#1C1E23] border border-white/15 text-sm text-white placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#C6F432]/40"
          />
        </div>

        <div>
          <label
            htmlFor="sa-password"
            className="block text-xs font-medium text-[#D1D5DB] mb-1.5"
          >
            {t.authPages.passwordLabel}
          </label>
          <div className="relative">
            <input
              id="sa-password"
              type={showPassword ? 'text' : 'password'}
              required
              minLength={isSetupMode ? 10 : 1}
              autoComplete={isSetupMode ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-11 pl-3.5 pr-11 rounded-xl bg-[#1C1E23] border border-white/15 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#C6F432]/40"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? t.authPages.hidePassword : t.authPages.showPassword}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[#9CA3AF] hover:bg-white/10 cursor-pointer"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {isSetupMode && (
          <div>
            <label
              htmlFor="sa-confirm-password"
              className="block text-xs font-medium text-[#D1D5DB] mb-1.5"
            >
              {t.authPages.confirmPasswordLabel}
            </label>
            <input
              id="sa-confirm-password"
              type={showPassword ? 'text' : 'password'}
              required
              minLength={10}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-[#1C1E23] border border-white/15 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#C6F432]/40"
            />
          </div>
        )}

        {isSetupMode && requiresSetupSecret && (
          <div>
            <label
              htmlFor="sa-secret"
              className="block text-xs font-medium text-[#D1D5DB] mb-1.5"
            >
              {t.authPages.setupSecretLabel}
            </label>
            <input
              id="sa-secret"
              type="password"
              required
              placeholder={t.authPages.setupSecretPlaceholder}
              value={setupSecret}
              onChange={(e) => setSetupSecret(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-[#1C1E23] border border-white/15 text-sm text-white placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#C6F432]/40"
            />
          </div>
        )}

        <button
          type="submit"
          disabled={busy}
          className="w-full h-11 rounded-xl bg-[#C6F432] text-[#111214] text-sm font-bold hover:bg-[#B8E628] disabled:opacity-60 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          {busy ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <ShieldCheck className="w-4 h-4" />
          )}
          <span>
            {isSetupMode
              ? t.authPages.superAdminSetupSubmit
              : t.authPages.superAdminLoginSubmit}
          </span>
        </button>

        <div className="pt-3 border-t border-white/10 text-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A0A5B1] hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t.authPages.backToLogin}</span>
          </Link>
        </div>
      </form>
    </AuthLayout>
  );
}
