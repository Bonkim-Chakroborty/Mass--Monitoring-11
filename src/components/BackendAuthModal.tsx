import { useState, type FormEvent } from 'react';
import { Loader2, Lock, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuthContext } from '../contexts/AuthContext';
import { useI18n } from '../i18n/I18nContext';

interface BackendAuthModalProps {
  onSignInGoogle?: () => void;
}

/**
 * In-app Password Change modal for authenticated users.
 * Primary sign-in, registration, and Super Admin setup live on dedicated routes
 * (/login, /register, /super-admin/login).
 */
export function BackendAuthModal(_props: BackendAuthModalProps) {
  const { t, fmt } = useI18n();
  const navigate = useNavigate();
  const { authModalOpen, setAuthModalOpen, backendUser, changePassword } = useAuthContext();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!authModalOpen || !backendUser) return null;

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
      await changePassword(currentPassword, newPassword, confirmPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setAuthModalOpen(false);
      navigate('/login', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md bg-white rounded-[24px] border border-black/[0.08] shadow-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-neutral-100 flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[#141518]">
              {t.phase3Auth.titlePassword}
            </h2>
            <p className="text-xs text-[#15803D] mt-1 font-medium">
              {fmt(t.phase3Auth.signedInAs, {
                name: backendUser.displayName,
                role:
                  backendUser.role === 'Super Admin'
                    ? t.authPages.roleSuperAdmin
                    : backendUser.role,
              })}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAuthModalOpen(false)}
            aria-label={t.phase3Auth.closeAria}
            className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#F4F5F7] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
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
              htmlFor="modal-cur-pw"
              className="block text-xs font-medium text-[#374151] mb-1.5"
            >
              {t.authPages.currentPasswordLabel}
            </label>
            <input
              id="modal-cur-pw"
              type="password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full h-10 px-3.5 rounded-xl border border-black/[0.1] text-sm focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
            />
          </div>

          <div>
            <label
              htmlFor="modal-new-pw"
              className="block text-xs font-medium text-[#374151] mb-1.5"
            >
              {t.authPages.newPasswordLabel}
            </label>
            <input
              id="modal-new-pw"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full h-10 px-3.5 rounded-xl border border-black/[0.1] text-sm focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
            />
          </div>

          <div>
            <label
              htmlFor="modal-confirm-pw"
              className="block text-xs font-medium text-[#374151] mb-1.5"
            >
              {t.authPages.confirmPasswordLabel}
            </label>
            <input
              id="modal-confirm-pw"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full h-10 px-3.5 rounded-xl border border-black/[0.1] text-sm focus:outline-none focus:ring-2 focus:ring-[#111214]/20"
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full h-11 rounded-xl bg-[#111214] text-white text-sm font-semibold hover:bg-[#23252A] disabled:opacity-60 inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {busy ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Lock className="w-4 h-4 text-[#C6F432]" />
            )}
            <span>{t.phase3Auth.submitPassword}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
