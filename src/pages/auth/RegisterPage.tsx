import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Loader2, ShieldAlert, UserPlus } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthLayout } from './AuthLayout';
import { useAuthContext } from '../../contexts/AuthContext';
import { useI18n } from '../../i18n/I18nContext';

export function RegisterPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { registerApplication } = useAuthContext();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [requestedRole, setRequestedRole] = useState<'Member' | 'Manager'>('Member');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError(null);

    if (password !== confirmPassword) {
      setError(t.authPages.passwordMismatchError);
      return;
    }

    setBusy(true);
    try {
      await registerApplication({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        address: address.trim(),
        requestedRole,
        password,
        confirmPassword,
      });
      navigate('/pending-approval', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title={t.authPages.registerTitle}
      subtitle={t.authPages.registerSubtitle}
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div className="rounded-xl bg-[#EFEAFE] border border-[#DDD6FE] px-3.5 py-2.5 text-xs text-[#3730A3] flex items-start gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{t.authPages.registerApprovalNote}</span>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl bg-[#FFF1F2] border border-[#FECDD3] px-3.5 py-2.5 text-xs font-medium text-[#9F1239]"
          >
            {error}
          </div>
        )}

        <div>
          <label htmlFor="reg-name" className="block text-xs font-medium text-[#374151] mb-1">
            {t.authPages.fullNameLabel}
          </label>
          <input
            id="reg-name"
            type="text"
            required
            minLength={2}
            placeholder={t.authPages.fullNamePlaceholder}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full h-10 px-3.5 rounded-xl bg-white border border-black/[0.1] text-sm focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="reg-email" className="block text-xs font-medium text-[#374151] mb-1">
              {t.authPages.emailLabel}
            </label>
            <input
              id="reg-email"
              type="email"
              required
              autoComplete="email"
              placeholder={t.authPages.emailPlaceholder}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-10 px-3.5 rounded-xl bg-white border border-black/[0.1] text-sm focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
            />
          </div>
          <div>
            <label htmlFor="reg-phone" className="block text-xs font-medium text-[#374151] mb-1">
              {t.authPages.phoneLabel}
            </label>
            <input
              id="reg-phone"
              type="tel"
              required
              placeholder={t.authPages.phonePlaceholder}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full h-10 px-3.5 rounded-xl bg-white border border-black/[0.1] text-sm focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
            />
          </div>
        </div>

        <div>
          <label htmlFor="reg-address" className="block text-xs font-medium text-[#374151] mb-1">
            {t.authPages.addressLabel}
          </label>
          <input
            id="reg-address"
            type="text"
            required
            placeholder={t.authPages.addressPlaceholder}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full h-10 px-3.5 rounded-xl bg-white border border-black/[0.1] text-sm focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
          />
        </div>

        <div>
          <label htmlFor="reg-role" className="block text-xs font-medium text-[#374151] mb-1">
            {t.authPages.requestedRoleLabel}
          </label>
          <select
            id="reg-role"
            value={requestedRole}
            onChange={(e) => setRequestedRole(e.target.value === 'Manager' ? 'Manager' : 'Member')}
            className="w-full h-10 px-3.5 rounded-xl bg-white border border-black/[0.1] text-sm focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
          >
            <option value="Member">{t.authPages.requestedRoleMember}</option>
            <option value="Manager">{t.authPages.requestedRoleManager}</option>
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="reg-password" className="block text-xs font-medium text-[#374151] mb-1">
              {t.authPages.passwordLabel}
            </label>
            <div className="relative">
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-10 pl-3.5 pr-9 rounded-xl bg-white border border-black/[0.1] text-sm focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? t.authPages.hidePassword : t.authPages.showPassword}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-[#6B7280] cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
          <div>
            <label htmlFor="reg-confirm" className="block text-xs font-medium text-[#374151] mb-1">
              {t.authPages.confirmPasswordLabel}
            </label>
            <input
              id="reg-confirm"
              type={showPassword ? 'text' : 'password'}
              required
              minLength={8}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full h-10 px-3.5 rounded-xl bg-white border border-black/[0.1] text-sm focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={busy}
          className="w-full h-11 rounded-xl bg-[#111214] text-white text-sm font-semibold hover:bg-[#23252A] disabled:opacity-60 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer mt-2"
        >
          {busy ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <UserPlus className="w-4 h-4 text-[#C6F432]" />
          )}
          <span>{t.authPages.registerSubmit}</span>
        </button>

        <p className="pt-2 text-center text-xs text-[#525866]">
          {t.authPages.alreadyHaveAccount}{' '}
          <Link to="/login" className="font-semibold text-[#111214] hover:underline">
            {t.authPages.loginSubmit}
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
