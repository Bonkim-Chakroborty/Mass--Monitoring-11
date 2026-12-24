import { useState, type FormEvent } from 'react';
import { ArrowLeft, KeyRound, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AuthLayout } from './AuthLayout';
import { useI18n } from '../../i18n/I18nContext';
import { backendApi } from '../../services/backendApi';

export function ForgotPasswordPage() {
  const { t } = useI18n();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [previewToken, setPreviewToken] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await backendApi.requestPasswordReset(email.trim());
      setSent(true);
      setPreviewToken(res.resetTokenPreview ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process request.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title={t.authPages.forgotTitle}
      subtitle={t.authPages.forgotSubtitle}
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

        {sent && (
          <div
            role="status"
            className="rounded-xl bg-[#E6F6EC] border border-[#BBE5C8] px-3.5 py-3 text-xs text-[#14532D] space-y-2"
          >
            <p className="font-medium">{t.authPages.forgotSentNotice}</p>
            {previewToken && (
              <div className="bg-white/80 border border-[#BBE5C8] rounded-lg p-2.5 break-all font-mono text-[11px] text-[#111214]">
                <div className="font-sans font-semibold mb-1 text-[#14532D]">
                  {t.authPages.resetTokenHint}
                </div>
                {previewToken}
              </div>
            )}
            <Link
              to={
                previewToken
                  ? `/reset-password?token=${encodeURIComponent(previewToken)}`
                  : '/reset-password'
              }
              className="inline-block font-semibold text-[#111214] underline"
            >
              {t.authPages.goToResetLink}
            </Link>
          </div>
        )}

        <div>
          <label htmlFor="forgot-email" className="block text-xs font-medium text-[#374151] mb-1.5">
            {t.authPages.emailLabel}
          </label>
          <input
            id="forgot-email"
            type="email"
            required
            autoComplete="email"
            placeholder={t.authPages.emailPlaceholder}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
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
            <KeyRound className="w-4 h-4 text-[#C6F432]" />
          )}
          <span>{t.authPages.forgotSubmit}</span>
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
    </AuthLayout>
  );
}
