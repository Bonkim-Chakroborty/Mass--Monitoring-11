import { useRef, useState } from 'react';
import { Download, FileDown, Loader2 } from 'lucide-react';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { useI18n } from '../i18n/I18nContext';
import {
  calculateManagerAccountSummary,
  generateCsvContent,
} from '../utils/calculations';
import type {
  AccountTransaction,
  MemberFinancialSummary,
  MessSettings,
} from '../types/mess';

interface ReportsViewProps {
  settings: MessSettings;
  totalOnMeals: number;
  totalBazar: number;
  totalRice: number;
  totalDeposits: number;
  summaries: MemberFinancialSummary[];
  accountTransactions: AccountTransaction[];
}

export function ReportsView({
  settings,
  totalOnMeals,
  totalBazar,
  totalRice,
  totalDeposits,
  summaries,
  accountTransactions,
}: ReportsViewProps) {
  const { t, lang, fmt, num, bdt, month } = useI18n();
  const reportRef = useRef<HTMLDivElement>(null);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [pdfFeedback, setPdfFeedback] = useState<{
    kind: 'success' | 'error';
    message: string;
  } | null>(null);

  const mgrSummary = calculateManagerAccountSummary(settings, accountTransactions);
  const totalFixed = summaries.reduce((a, s) => a + s.fixedCost, 0);
  const totalMemberDeducted = summaries.reduce((a, s) => a + s.mealCost, 0);

  const safeFileSlug = (settings.messName || 'mess-manager')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'mess-manager';

  const handleExportPdf = async () => {
    const target = reportRef.current;
    if (!target || exportingPdf) return;

    setExportingPdf(true);
    setPdfFeedback(null);

    const prevTableScroll = target.querySelector<HTMLElement>('[data-pdf-table-wrap]');
    const prevOverflow = prevTableScroll?.style.overflow ?? '';
    const pdfHeader = target.querySelector<HTMLElement>('[data-pdf-header]');

    try {
      // Wait for Google Fonts (Hind Siliguri / Noto Sans Bengali) so Bangla conjuncts render cleanly
      if (document.fonts && typeof document.fonts.ready?.then === 'function') {
        await document.fonts.ready;
      }

      if (prevTableScroll) {
        prevTableScroll.style.overflow = 'visible';
      }
      if (pdfHeader) {
        pdfHeader.classList.remove('hidden');
      }

      // Compute full natural dimensions AFTER unhiding the PDF header and expanding the table wrapper
      const pad = 24;
      const contentWidth = Math.max(target.scrollWidth, 960);
      const contentHeight = Math.ceil(target.getBoundingClientRect().height);
      const captureWidth = contentWidth + pad * 2;
      const captureHeight = contentHeight + pad * 2;

      const dataUrl = await toPng(target, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: '#F4F5F7',
        width: captureWidth,
        height: captureHeight,
        style: {
          width: `${captureWidth}px`,
          height: `${captureHeight}px`,
          padding: `${pad}px`,
          margin: '0',
          boxSizing: 'border-box',
          backgroundColor: '#F4F5F7',
        },
        filter: (node) =>
          !(node instanceof HTMLElement && node.dataset.pdfIgnore === 'true'),
      });

      const img = new Image();
      img.src = dataUrl;
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to load rendered report image.'));
      });

      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'pt',
        format: 'a4',
      });

      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 20;
      const printableWidth = pageWidth - margin * 2;
      const printableHeight = pageHeight - margin * 2;

      const scale = printableWidth / img.naturalWidth;
      const scaledHeight = img.naturalHeight * scale;

      // Slice cleanly across multiple A4 landscape pages when content is taller than one page
      let renderedHeight = 0;
      let pageIndex = 0;
      while (renderedHeight < scaledHeight) {
        if (pageIndex > 0) pdf.addPage();
        const sourceY = Math.round(renderedHeight / scale);
        const sliceHeightPt = Math.min(printableHeight, scaledHeight - renderedHeight);
        const sliceHeightPx = Math.max(1, Math.round(sliceHeightPt / scale));

        const sliceCanvas = document.createElement('canvas');
        sliceCanvas.width = img.naturalWidth;
        sliceCanvas.height = sliceHeightPx;
        const ctx = sliceCanvas.getContext('2d');
        if (!ctx) {
          throw new Error('Could not initialize canvas for PDF rendering.');
        }
        ctx.fillStyle = '#F4F5F7';
        ctx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
        ctx.drawImage(
          img,
          0,
          sourceY,
          img.naturalWidth,
          sliceHeightPx,
          0,
          0,
          img.naturalWidth,
          sliceHeightPx,
        );

        const sliceUrl = sliceCanvas.toDataURL('image/jpeg', 0.92);
        pdf.addImage(
          sliceUrl,
          'JPEG',
          margin,
          margin,
          printableWidth,
          sliceHeightPt,
          undefined,
          'FAST',
        );

        renderedHeight += sliceHeightPt;
        pageIndex += 1;
      }

      const filename = `${safeFileSlug}-${t.reports.csvFilenameSuffix}-${lang}.pdf`;
      pdf.save(filename);
      setPdfFeedback({ kind: 'success', message: t.reports.pdfDownloaded });
    } catch (error) {
      console.error('PDF export failed:', error);
      setPdfFeedback({ kind: 'error', message: t.reports.pdfFailed });
    } finally {
      if (prevTableScroll) {
        prevTableScroll.style.overflow = prevOverflow;
      }
      if (pdfHeader) {
        pdfHeader.classList.add('hidden');
      }
      setExportingPdf(false);
    }
  };

  const handleExportCsv = () => {
    const csv = generateCsvContent(summaries, settings.fixedMealRate, lang);
    // Include UTF-8 BOM so Excel renders Bengali Unicode text cleanly
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${safeFileSlug}-${t.reports.csvFilenameSuffix}-${lang}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#141518]">
            {t.reports.title}
          </h2>
          <p className="text-sm text-[#636873] mt-0.5">
            {fmt(t.reports.subtitle, {
              messName: settings.messName,
              month: month(settings.monthLabel),
              rate: bdt(settings.fixedMealRate),
            })}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 print:hidden">
          <button
            type="button"
            onClick={handleExportPdf}
            disabled={exportingPdf}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-black/[0.08] text-sm font-medium text-[#141518] hover:bg-[#ECEEF2] disabled:opacity-60 disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer"
          >
            {exportingPdf ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <FileDown className="w-4 h-4" />
            )}
            <span>{exportingPdf ? t.reports.exportingPdf : t.reports.printPdf}</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#111214] text-white text-sm font-medium hover:bg-[#23252A] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#C6F432]" />
            <span>{t.reports.exportCsv}</span>
          </button>
        </div>
      </div>

      {pdfFeedback && (
        <div
          role="status"
          className={`rounded-xl px-4 py-2.5 text-sm font-medium border ${
            pdfFeedback.kind === 'success'
              ? 'bg-[#E6F6EC] border-[#BBE5C8] text-[#14532D]'
              : 'bg-[#FFF1F2] border-[#FECDD3] text-[#9F1239]'
          }`}
        >
          {pdfFeedback.message}
        </div>
      )}

      {/* Printable / PDF export container */}
      <div ref={reportRef} className="space-y-5">
        {/* PDF header shown only inside the exported document */}
        <div data-pdf-header className="hidden pb-3 border-b border-black/[0.08]">
          <h2 className="font-display text-xl font-bold text-[#141518]">
            {t.reports.title}
          </h2>
          <p className="text-sm text-[#636873] mt-0.5">
            {fmt(t.reports.subtitle, {
              messName: settings.messName,
              month: month(settings.monthLabel),
              rate: bdt(settings.fixedMealRate),
            })}
          </p>
        </div>

        {/* Key calculation summary cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#EFFAD4] rounded-[20px] p-5">
            <div className="text-xs font-medium text-[#34540E]">{t.reports.fixedRateCard}</div>
            <div className="font-display text-2xl font-bold font-mono-num tabular-nums text-[#1E3307] mt-1">
              {bdt(settings.fixedMealRate)}
            </div>
            <div className="text-[11px] text-[#4B6B24] mt-1">
              {fmt(t.reports.totalOnDaysSub, { count: num(totalOnMeals) })}
            </div>
          </div>
          <div className="bg-[#EFEAFE] rounded-[20px] p-5">
            <div className="text-xs font-medium text-[#3F2E8D]">{t.reports.managerDeductedCard}</div>
            <div className="font-display text-2xl font-bold font-mono-num tabular-nums text-[#2A1D66] mt-1">
              {bdt(mgrSummary.totalDeducted)}
            </div>
            <div className="text-[11px] text-[#5B49A8] mt-1">
              {fmt(t.reports.balanceSub, { amount: bdt(mgrSummary.currentBalance) })}
            </div>
          </div>
          <div className="bg-[#E6F6EC] rounded-[20px] p-5">
            <div className="text-xs font-medium text-[#14532D]">{t.reports.totalDepositsCard}</div>
            <div className="font-display text-2xl font-bold font-mono-num tabular-nums text-[#0F3D20] mt-1">
              {bdt(totalDeposits)}
            </div>
            <div className="text-[11px] text-[#286841] mt-1">
              {fmt(t.reports.memberDebitsSub, { amount: bdt(totalMemberDeducted) })}
            </div>
          </div>
          <div className="bg-[#FEF3E2] rounded-[20px] p-5">
            <div className="text-xs font-medium text-[#854D0E]">{t.reports.purchasesCard}</div>
            <div className="font-display text-2xl font-bold font-mono-num tabular-nums text-[#5E3508] mt-1">
              {bdt(totalBazar + totalRice)}
            </div>
            <div className="text-[11px] text-[#854D0E] mt-1">
              {fmt(t.reports.fixedChargesSub, { amount: bdt(totalFixed) })}
            </div>
          </div>
        </div>

        {/* Settlement breakdown table */}
        <div className="bg-white rounded-[22px] border border-black/[0.06] shadow-[0_1px_3px_rgba(0,0,0,0.03)] overflow-hidden">
          <div className="px-5 py-4 border-b border-neutral-100">
            <h3 className="font-display text-[15px] font-bold text-[#141518]">
              {t.reports.sheetTitle}
            </h3>
          </div>
          <div data-pdf-table-wrap className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-100 text-[12px] font-medium text-[#7C828D]">
                  <th className="py-3.5 px-5 font-medium">{t.reports.colMember}</th>
                  <th className="py-3.5 px-3 text-right font-medium">{t.reports.colDeductedDays}</th>
                  <th className="py-3.5 px-3 text-right font-medium">{t.reports.colMealDebits}</th>
                  <th className="py-3.5 px-3 text-right font-medium">{t.reports.colFixedCost}</th>
                  <th className="py-3.5 px-3 text-right font-medium">{t.reports.colTotalCost}</th>
                  <th className="py-3.5 px-3 text-right font-medium">{t.reports.colDeposits}</th>
                  <th className="py-3.5 px-5 text-right font-medium">{t.reports.colFinalSettlement}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-sm">
                {summaries.map((s) => (
                  <tr key={s.member.id} className="hover:bg-[#FAFAFB]">
                    <td className="py-3 px-5 font-medium text-[#141518] whitespace-nowrap">
                      {s.member.name}
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num tabular-nums text-[#374151]">
                      {num(s.deductedMeals)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num tabular-nums text-[#374151]">
                      {bdt(s.mealCost)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num tabular-nums text-[#374151]">
                      {bdt(s.fixedCost)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num tabular-nums font-medium text-[#141518]">
                      {bdt(s.totalCost)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num tabular-nums text-[#141518]">
                      {bdt(s.totalDeposits)}
                    </td>
                    <td
                      className={`py-3 px-5 text-right font-mono-num tabular-nums font-semibold whitespace-nowrap ${
                        s.balance >= 0 ? 'text-[#15803D]' : 'text-[#9F1239]'
                      }`}
                    >
                      {s.balance >= 0
                        ? fmt(t.reports.refundLabel, { amount: bdt(s.balance) })
                        : fmt(t.reports.dueLabel, { amount: bdt(Math.abs(s.balance)) })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer shown in PDF / print */}
        <div className="pt-3 border-t border-neutral-200 text-xs text-[#6B7280] text-center">
          {t.reports.printGeneratedNote}
        </div>
      </div>
    </div>
  );
}
