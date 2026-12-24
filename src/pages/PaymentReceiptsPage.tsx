import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Eye,
  Loader2,
  ReceiptText,
  Search,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { phase4Api, type PaymentReceiptRow } from '../services/phase4Api';
import { ReceiptPreviewModal } from '../components/phase4/ReceiptPreviewModal';

export function PaymentReceiptsPage() {
  const { t, bdt, num } = useI18n();

  const [receipts, setReceipts] = useState<PaymentReceiptRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const limit = 25;

  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [verifyInput, setVerifyInput] = useState('');
  const [verifyResult, setVerifyResult] = useState<{
    valid: boolean;
    receiptNumber: string;
    receipt?: PaymentReceiptRow;
  } | null>(null);
  const [verifying, setVerifying] = useState(false);

  const [activeReceipt, setActiveReceipt] = useState<PaymentReceiptRow | null>(null);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await phase4Api.listReceipts({
        search: search.trim() || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
        page,
        limit,
      });
      setReceipts(res.receipts);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load payment receipts.');
    } finally {
      setLoading(false);
    }
  }, [search, dateFrom, dateTo, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyInput.trim()) return;
    setVerifying(true);
    setError(null);
    try {
      const res = await phase4Api.verifyReceipt(verifyInput.trim());
      setVerifyResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setVerifying(false);
    }
  };

  const handleDownload = async (r: PaymentReceiptRow) => {
    setDownloadingId(r.id);
    setError(null);
    try {
      await phase4Api.downloadReceiptPdf(r.id, r.receiptNumber);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF download failed.');
    } finally {
      setDownloadingId(null);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-[#141518]">
          {t.phase4.receipts.title}
        </h2>
        <p className="text-sm text-[#525866] mt-1">{t.phase4.receipts.subtitle}</p>
      </div>

      {error && (
        <div role="alert" className="rounded-xl bg-[#FFF1F2] border border-[#FECDD3] px-4 py-3 text-xs font-medium text-[#9F1239]">
          {error}
        </div>
      )}

      {/* Verify Receipt Card */}
      <form
        onSubmit={(e) => void handleVerify(e)}
        className="bg-white rounded-[22px] border border-black/[0.06] p-5 space-y-3"
      >
        <div className="flex items-center gap-2 text-sm font-bold text-[#141518]">
          <ShieldCheck className="w-4 h-4 text-[#3F6212]" />
          <span>{t.phase4.receipts.verifyTitle}</span>
        </div>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={verifyInput}
            onChange={(e) => setVerifyInput(e.target.value)}
            placeholder={t.phase4.receipts.verifyPlaceholder}
            className="flex-1 h-10 px-3.5 rounded-xl bg-[#F4F5F7] font-mono text-sm text-[#141518]"
          />
          <button
            type="submit"
            disabled={verifying}
            className="h-10 px-5 rounded-xl bg-[#111214] text-[#C6F432] text-xs font-semibold hover:bg-[#23252A] disabled:opacity-60 inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {verifying && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{t.phase4.receipts.verifyBtn}</span>
          </button>
        </div>

        {verifyResult && (
          <div
            className={`rounded-xl px-4 py-3 text-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 ${
              verifyResult.valid
                ? 'bg-[#E6F6EC] text-[#14532D]'
                : 'bg-[#FFF1F2] text-[#9F1239]'
            }`}
          >
            <div className="flex items-center gap-2 font-semibold">
              {verifyResult.valid ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <XCircle className="w-4 h-4 shrink-0" />
              )}
              <span>
                {verifyResult.valid
                  ? t.phase4.receipts.verifyValid
                  : t.phase4.receipts.verifyInvalid}
              </span>
            </div>
            {verifyResult.valid && verifyResult.receipt && (
              <button
                type="button"
                onClick={() => setActiveReceipt(verifyResult.receipt!)}
                className="h-8 px-3 rounded-lg bg-white text-[#14532D] font-semibold cursor-pointer"
              >
                {t.phase4.common.view}: {verifyResult.receipt.receiptNumber}
              </button>
            )}
          </div>
        )}
      </form>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-black/[0.06] p-4 grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div className="relative sm:col-span-2">
          <Search className="w-4 h-4 text-[#808691] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder={t.phase4.receipts.searchPlaceholder}
            className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#F4F5F7] text-xs text-[#141518]"
          />
        </div>
        <input
          type="date"
          value={dateFrom}
          onChange={(e) => {
            setPage(1);
            setDateFrom(e.target.value);
          }}
          aria-label={t.phase4.common.dateFrom}
          className="h-10 px-3 rounded-xl bg-[#F4F5F7] text-xs"
        />
        <input
          type="date"
          value={dateTo}
          onChange={(e) => {
            setPage(1);
            setDateTo(e.target.value);
          }}
          aria-label={t.phase4.common.dateTo}
          className="h-10 px-3 rounded-xl bg-[#F4F5F7] text-xs"
        />
      </div>

      {/* Receipts Table */}
      <div className="bg-white rounded-[22px] border border-black/[0.06] overflow-hidden">
        {loading ? (
          <div className="py-16 flex items-center justify-center gap-2 text-sm text-[#525866]">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>{t.phase4.common.loading}</span>
          </div>
        ) : receipts.length === 0 ? (
          <div className="py-16 text-center text-sm text-[#6B7280] flex flex-col items-center gap-2">
            <ReceiptText className="w-6 h-6 text-[#9CA3AF]" />
            <span>{t.phase4.receipts.empty}</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-neutral-100 text-[11px] font-semibold text-[#6B7280] uppercase">
                  <th className="py-3.5 px-4">{t.phase4.receipts.colReceiptNo}</th>
                  <th className="py-3.5 px-3">{t.phase4.receipts.colMember}</th>
                  <th className="py-3.5 px-3">{t.phase4.receipts.colDate}</th>
                  <th className="py-3.5 px-3">{t.phase4.receipts.colMethod}</th>
                  <th className="py-3.5 px-3 text-right">{t.phase4.receipts.colAmount}</th>
                  <th className="py-3.5 px-3">{t.phase4.receipts.colStatus}</th>
                  <th className="py-3.5 px-4 text-right">{t.phase4.common.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {receipts.map((r) => (
                  <tr key={r.id} className="hover:bg-[#FAFAFB]">
                    <td className="py-3.5 px-4 font-mono text-xs font-bold text-[#4338CA]">
                      {r.receiptNumber}
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="font-semibold text-[#141518]">{r.memberName}</div>
                      <div className="text-[11px] text-[#6B7280] font-mono">{r.transactionReference}</div>
                    </td>
                    <td className="py-3.5 px-3 font-mono-num text-xs text-[#525866]">
                      {num(r.paymentDate)}
                    </td>
                    <td className="py-3.5 px-3 text-xs text-[#374151]">{r.method}</td>
                    <td className="py-3.5 px-3 text-right font-mono-num font-bold text-[#14532D]">
                      {bdt(Number(r.amount))}
                    </td>
                    <td className="py-3.5 px-3">
                      <span className="px-2 py-0.5 rounded-lg bg-[#E6F6EC] text-[#14532D] text-xs font-semibold">
                        {t.phase4.receipts.confirmed}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setActiveReceipt(r)}
                          className="h-8 px-2.5 rounded-lg bg-[#F4F5F7] text-xs font-medium text-[#141518] hover:bg-[#E5E7EB] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{t.phase4.common.view}</span>
                        </button>
                        <button
                          type="button"
                          disabled={downloadingId === r.id}
                          onClick={() => void handleDownload(r)}
                          className="h-8 px-2.5 rounded-lg bg-[#111214] text-[#C6F432] text-xs font-semibold hover:bg-[#23252A] disabled:opacity-60 inline-flex items-center gap-1 cursor-pointer"
                        >
                          {downloadingId === r.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Download className="w-3.5 h-3.5" />
                          )}
                          <span>PDF</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="px-4 py-3 border-t border-neutral-100 flex items-center justify-between text-xs text-[#525866]">
          <span>
            {t.phase4.common.pageOf
              .replace('{page}', num(page))
              .replace('{pages}', num(totalPages))}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-8 px-3 rounded-lg bg-[#F4F5F7] font-medium disabled:opacity-40 cursor-pointer"
            >
              {t.phase4.common.previous}
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="h-8 px-3 rounded-lg bg-[#F4F5F7] font-medium disabled:opacity-40 cursor-pointer"
            >
              {t.phase4.common.next}
            </button>
          </div>
        </div>
      </div>

      {activeReceipt && (
        <ReceiptPreviewModal receipt={activeReceipt} onClose={() => setActiveReceipt(null)} />
      )}
    </div>
  );
}
