import { jsPDF } from 'jspdf';

export interface ReceiptPdfData {
  receiptNumber: string;
  messName: string;
  messAddress: string;
  messContact: string;
  memberName: string;
  memberId: number;
  memberEmail: string;
  paymentDate: string;
  amount: string;
  method: string;
  transactionReference: string;
  previousBalance: string;
  newBalance: string;
  previousDue: string;
  remainingDue: string;
  receivedByName: string;
  status: string;
  notes: string;
  generatedAt: string;
}

function fmtBdtAscii(value: string): string {
  const n = Number(value);
  const formatted = Number.isFinite(n)
    ? n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : value;
  return `BDT ${formatted}`;
}

/**
 * Generates a clean, printable A4 binary PDF payment receipt server-side using jsPDF.
 * Uses ASCII-safe BDT notation because built-in PDF Helvetica lacks Bengali Unicode glyphs;
 * the frontend print button also supports full Bangla Unicode print output via Hind Siliguri.
 */
export function generateReceiptPdfBuffer(data: ReceiptPdfData): Buffer {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Dark header bar matching MESS MANAGER visual identity
  doc.setFillColor(17, 18, 20);
  doc.roundedRect(14, 14, pageWidth - 28, 34, 4, 4, 'F');

  doc.setTextColor(198, 244, 50); // Lime accent
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('MESS MANAGER', 22, 28);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text(data.messName || 'Single Mess Portal', 22, 35);

  doc.setFontSize(8.5);
  doc.setTextColor(180, 185, 195);
  const contactLine = [data.messAddress, data.messContact].filter(Boolean).join('  |  ');
  if (contactLine) doc.text(contactLine, 22, 41);

  // Right side: Receipt title + number
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('PAYMENT RECEIPT', pageWidth - 22, 28, { align: 'right' });

  doc.setTextColor(198, 244, 50);
  doc.setFont('courier', 'bold');
  doc.setFontSize(10);
  doc.text(data.receiptNumber, pageWidth - 22, 35, { align: 'right' });

  doc.setTextColor(220, 225, 230);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`Status: ${data.status.toUpperCase()}`, pageWidth - 22, 41, { align: 'right' });

  // Member & Payment Metadata grid
  let y = 60;
  doc.setDrawColor(230, 232, 236);
  doc.setFillColor(248, 249, 251);
  doc.roundedRect(14, y - 6, pageWidth - 28, 36, 3, 3, 'FD');

  doc.setTextColor(107, 114, 128);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('MEMBER DETAILS', 22, y + 1);
  doc.text('PAYMENT DETAILS', pageWidth / 2 + 4, y + 1);

  doc.setTextColor(20, 21, 24);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text(`${data.memberName} (ID: #${data.memberId})`, 22, y + 8);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Email: ${data.memberEmail || '-'}`, 22, y + 15);
  doc.text(`Received By: ${data.receivedByName}`, 22, y + 22);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Payment Date: ${data.paymentDate}`, pageWidth / 2 + 4, y + 8);
  doc.text(`Method: ${data.method}`, pageWidth / 2 + 4, y + 15);
  doc.text(`Tx Reference: ${data.transactionReference}`, pageWidth / 2 + 4, y + 22);

  // Amount Highlight Card
  y = 104;
  doc.setFillColor(239, 250, 212);
  doc.setDrawColor(198, 244, 50);
  doc.roundedRect(14, y - 4, pageWidth - 28, 24, 3, 3, 'FD');

  doc.setTextColor(63, 98, 18);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('CONFIRMED PAYMENT AMOUNT', 22, y + 4);

  doc.setTextColor(20, 21, 24);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(fmtBdtAscii(data.amount), pageWidth - 22, y + 11, { align: 'right' });

  doc.setTextColor(63, 98, 18);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(`Generated: ${data.generatedAt}`, 22, y + 13);

  // Ledger Reconciliation Table
  y = 140;
  doc.setTextColor(20, 21, 24);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('LEDGER BALANCE & DUE RECONCILIATION', 14, y);

  y += 6;
  const rows: Array<[string, string]> = [
    ['Previous Account Balance', fmtBdtAscii(data.previousBalance)],
    ['Payment Credited', `+ ${fmtBdtAscii(data.amount)}`],
    ['New Account Balance', fmtBdtAscii(data.newBalance)],
    ['Previous Outstanding Due', fmtBdtAscii(data.previousDue)],
    ['Remaining Outstanding Due', fmtBdtAscii(data.remainingDue)],
  ];

  rows.forEach(([label, val], idx) => {
    const rowY = y + idx * 10;
    doc.setFillColor(idx % 2 === 0 ? 255 : 248, idx % 2 === 0 ? 255 : 249, idx % 2 === 0 ? 255 : 251);
    doc.rect(14, rowY, pageWidth - 28, 10, 'F');
    doc.setDrawColor(235, 237, 240);
    doc.line(14, rowY + 10, pageWidth - 14, rowY + 10);

    doc.setFont('helvetica', idx === 2 || idx === 4 ? 'bold' : 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(55, 65, 81);
    doc.text(label, 20, rowY + 6.7);

    doc.setFont('courier', 'bold');
    doc.setTextColor(20, 21, 24);
    doc.text(val, pageWidth - 20, rowY + 6.7, { align: 'right' });
  });

  // Notes section
  y += rows.length * 10 + 12;
  if (data.notes) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(107, 114, 128);
    doc.text('NOTES', 14, y);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(55, 65, 81);
    doc.text(data.notes, 14, y + 6, { maxWidth: pageWidth - 28 });
    y += 18;
  }

  // Verification Footer
  y = Math.max(y + 18, 250);
  doc.setDrawColor(220, 224, 230);
  doc.line(14, y, pageWidth - 14, y);
  doc.setTextColor(107, 114, 128);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(
    `This receipt is system-generated from verified PostgreSQL ledger records and uniquely numbered (${data.receiptNumber}).`,
    pageWidth / 2,
    y + 7,
    { align: 'center' },
  );
  doc.text(
    'Verify authenticity anytime in MESS MANAGER -> Payment Receipts -> Verify Receipt.',
    pageWidth / 2,
    y + 12,
    { align: 'center' },
  );

  const arrayBuf = doc.output('arraybuffer');
  return Buffer.from(arrayBuf);
}
