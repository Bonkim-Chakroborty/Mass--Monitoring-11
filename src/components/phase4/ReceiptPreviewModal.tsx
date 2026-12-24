import { useState } from 'react';
import { CheckCircle2, Download, Loader2, Printer, X } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { phase4Api, type PaymentReceiptRow } from '../../services/phase4Api';

export function ReceiptPreviewModal({
  receipt,
  onClose,
}: {
  receipt: PaymentReceiptRow;
  onClose: () => void;
}) {
  const { t, bdt, num } = useI18n();
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDownloadPdf = async () => {
    setDownloading(true);
    setError(null);
    try {
      await phase4Api.downloadReceiptPdf(receipt.id, receipt.receiptNumber);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF download failed.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto print:bg-white print:p-0 print:static"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-2xl bg-white rounded-[24px] shadow-2xl overflow-hidden border border-black/[0.08] print:shadow-none print:border-0 print:rounded-none print:max-w-none">
        {/* Action Bar (hidden when printing) */}
        <div className="px-5 py-3.5 bg-[#F4F5F7] border-b border-black/[0.06] flex items-center justify-between gap-2 print:hidden">
          <span className="text-xs font-semibold text-[#141518]">
            {t.phase4.receipts.previewTitle}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="h-9 px-3.5 rounded-xl bg-white border border-black/[0.08] text-xs font-semibold text-[#141518] hover:bg-[#ECEEF2] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{t.phase4.common.print}</span>
            </button>
            <button
              type="button"
              disabled={downloading}
              onClick={() => void handleDownloadPdf()}
              className="h-9 px-3.5 rounded-xl bg-[#111214] text-[#C6F432] text-xs font-semibold hover:bg-[#23252A] disabled:opacity-60 inline-flex items-center gap-1.5 cursor-pointer"
            >
              {downloading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>{t.phase4.common.downloadPdf}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.phase4.common.close}
              className="w-9 h-9 rounded-xl bg-white border border-black/[0.08] flex items-center justify-center text-[#525866] hover:bg-[#ECEEF2] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {error && (
          <div className="mx-6 mt-4 rounded-xl bg-[#FFF1F2] border border-[#FECDD3] px-4 py-2 text-xs text-[#9F1239] print:hidden">
            {error}
          </div>
        )}

        {/* Printable Official Receipt Sheet */}
        <div className="p-6 sm:p-8 space-y-6">
          <div className="bg-[#111214] text-white rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 print:rounded-lg">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-widest text-[#C6F432]">
                {t.phase4.receipts.officialReceipt}
              </div>
              <h2 className="font-display text-2xl font-bold mt-1">{receipt.messName || 'MESS MANAGER'}</h2>
              {receipt.messAddress && (
                <p className="text-xs text-white/75 mt-1">{receipt.messAddress}</p>
              )}
              {receipt.messContact && (
                <p className="text-xs text-white/75">{receipt.messContact}</p>
              )}
            </div>
            <div className="sm:text-right">
              <div className="text-xs text-white/70">{t.phase4.receipts.colReceiptNo}</div>
              <div className="font-mono text-lg font-bold text-[#C6F432]">
                {receipt.receiptNumber}
              </div>
              <div className="inline-flex items-center gap-1 mt-2 px-2.5 py-0.5 rounded-lg bg-[#C6F432]/15 text-[#C6F432] text-[11px] font-semibold">
                <CheckCircle2 className="w-3 h-3" />
                <span>{t.phase4.receipts.confirmed}</span>
              </div>
            </div>
          </div>

          {/* Core Details Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="rounded-xl bg-[#F4F5F7] p-4 space-y-1">
              <div className="text-[11px] font-semibold text-[#6B7280] uppercase">
                {t.phase4.receipts.receivedFrom}
              </div>
              <div className="font-semibold text-[#141518]">{receipt.memberName}</div>
              {receipt.memberEmail && (
                <div className="text-xs text-[#525866]">{receipt.memberEmail}</div>
              )}
            </div>
            <div className="rounded-xl bg-[#F4F5F7] p-4 space-y-1">
              <div className="text-[11px] font-semibold text-[#6B7280] uppercase">
                {t.phase4.receipts.colDate} &amp; {t.phase4.receipts.paymentMethod}
              </div>
              <div className="font-mono-num font-semibold text-[#141518]">
                {num(receipt.paymentDate)}
              </div>
              <div className="text-xs text-[#525866]">{receipt.method}</div>
            </div>
          </div>

          {/* Amount Breakdown Table */}
          <div className="rounded-2xl border border-black/[0.08] overflow-hidden">
            <table className="w-full text-sm">
              <tbody className="divide-y divide-neutral-100">
                <tr>
                  <td className="py-3.5 px-4 text-[#525866]">{t.phase4.receipts.previousDue}</td>
                  <td className="py-3.5 px-4 text-right font-mono-num font-medium text-[#141518]">
                    {bdt(Number(receipt.previousDue))}
                  </td>
                </tr>
                <tr className="bg-[#EFFAD4]/70">
                  <td className="py-4 px-4 font-bold text-[#141518]">
                    {t.phase4.receipts.colAmount}
                  </td>
                  <td className="py-4 px-4 text-right font-mono-num text-xl font-bold text-[#14532D]">
                    {bdt(Number(receipt.amount))}
                  </td>
                </tr>
                <tr>
                  <td className="py-3.5 px-4 text-[#525866]">{t.phase4.receipts.remainingDue}</td>
                  <td className="py-3.5 px-4 text-right font-mono-num font-semibold text-[#141518]">
                    {bdt(Number(receipt.remainingDue))}
                  </td>
                </tr>
                <tr>
                  <td className="py-3 px-4 text-xs text-[#6B7280]">{t.phase4.receipts.txReference}</td>
                  <td className="py-3 px-4 text-right font-mono text-xs text-[#374151]">
                    {receipt.transactionReference}
                  </td>
                </tr>
                <tr>
                  <td className="py-3 px-4 text-xs text-[#6B7280]">{t.phase4.receipts.receivedBy}</td>
                  <td className="py-3 px-4 text-right text-xs font-medium text-[#141518]">
                    {receipt.receivedByName}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {receipt.notes && (
            <div className="rounded-xl bg-[#F7F8FA] border border-black/[0.05] px-4 py-3 text-xs text-[#374151]">
              <span className="font-semibold text-[#141518]">{t.phase4.common.notes}: </span>
              {receipt.notes}
            </div>
          )}

          {/* Signatures */}
          <div className="pt-8 flex items-end justify-between gap-6">
            <div className="text-[11px] text-[#6B7280] max-w-xs print:hidden">
              {t.phase4.receipts.pdfNote}
            </div>
            <div className="text-center border-t border-black/25 pt-2 min-w-[170px] ml-auto">
              <div className="text-xs font-semibold text-[#141518]">
                {t.phase4.receipts.authorizedSignature}
              </div>
              <div className="text-[11px] text-[#6B7280]">{receipt.receivedByName}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
