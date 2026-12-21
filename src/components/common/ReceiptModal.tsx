import { Copy, Download, Printer, ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';
import type { CenterSettings, PaymentRecord, Student, StudentLedgerSummary } from '../../types';
import { formatCurrency, getMethodDisplayBn } from '../../utils/coachingLogic';
import { formatMonthLabelBn } from '../../data/coachingData';
import { formatPaymentTimestampDisplay } from '../../utils/dateSystem';

interface ReceiptModalProps {
  receipt: PaymentRecord;
  student?: Student;
  ledger?: StudentLedgerSummary;
  settings: CenterSettings;
  batchName: string;
  onClose: () => void;
}

export function ReceiptModal({
  receipt,
  student,
  ledger,
  settings,
  batchName,
  onClose,
}: ReceiptModalProps) {
  const [copied, setCopied] = useState(false);
  const methodDisplay = getMethodDisplayBn(receipt.method, receipt.mobileProvider);
  const lang = settings.language === 'en' ? 'en' : 'bn';
  const timeFmt = settings.timeFormat === '24h' ? '24h' : '12h';
  const ts = formatPaymentTimestampDisplay(receipt, lang, timeFmt);

  const shareText = [
    settings.centerName,
    `পেমেন্ট রশিদ: ${receipt.receiptNo}`,
    receipt.systemTransactionId ? `System TXN ID: ${receipt.systemTransactionId}` : '',
    `শিক্ষার্থী: ${receipt.studentNameSnapshot}`,
    `ক্লাস/ব্যাচ: ${student ? `${student.className} · ` : ''}${batchName}`,
    `খাত: ${receipt.feeType === 'tuition' ? 'মাসিক বেতন' : 'অন্যান্য ফি'} — ${receipt.categoryLabel} (${receipt.monthLabel})`,
    `পরিশোধ: ${formatCurrency(receipt.amount)} (${methodDisplay})`,
    receipt.creditAdded ? `অতিরিক্ত ক্রেডিট জমা: ${formatCurrency(receipt.creditAdded)}` : '',
    receipt.creditUsed ? `ক্রেডিট সমন্বয়: ${formatCurrency(receipt.creditUsed)}` : '',
    receipt.transactionId ? `External Trx ID: ${receipt.transactionId}` : '',
    receipt.note ? `রেফারেন্স/নোট: ${receipt.note}` : '',
    `তারিখ: ${ts.dateText}${ts.weekdayText ? ` (${ts.weekdayText})` : ''}`,
    ts.hasExactTime ? `সময়: ${ts.timeText}${receipt.recordedTimeZone ? ` (${receipt.recordedTimeZone})` : ''}` : '',
    receipt.isHistoricalEntry && ts.recordedText
      ? `এন্ট্রি সময় (Recorded At): ${ts.recordedText}`
      : '',
    ledger
      ? `বেতন বকেয়া: ${formatCurrency(ledger.totalTuitionDue)} | অন্যান্য ফি বকেয়া: ${formatCurrency(ledger.otherFeesDue)}${ledger.creditBalance > 0 ? ` | ক্রেডিট: ${formatCurrency(ledger.creditBalance)}` : ''}`
      : '',
    settings.receiptNote,
  ]
    .filter(Boolean)
    .join('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadTxt = () => {
    const blob = new Blob([shareText], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `receipt-${receipt.systemTransactionId || receipt.receiptNo}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#11221B]/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-modal-title"
    >
      <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto bg-white rounded-2xl border border-[#DCE6E1] shadow-xl print-surface">
        <div className="bg-[#0F6B50] px-5 py-4 text-white flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={settings.logoDataUrl || '/batchfee-logo.png'}
              alt={settings.centerName || 'BatchFee'}
              className="w-10 h-10 rounded-xl object-contain shrink-0"
            />
            <div className="min-w-0">
              <h2 id="receipt-modal-title" className="text-base font-bold truncate">
                {settings.centerName || 'BatchFee'}
              </h2>
              <p className="text-xs opacity-85 truncate">
                BatchFee · পেমেন্ট রশিদ
                {settings.phone ? ` · ${settings.phone}` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="w-8 h-8 rounded-lg flex items-center justify-center bg-white/15 hover:bg-white/25 cursor-pointer no-print shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="text-center pb-3 border-b border-dashed border-[#DCE6E1]">
            <p className="text-xs text-[#687E76] font-mono">{receipt.receiptNo}</p>
            {receipt.systemTransactionId && (
              <p className="text-[11px] font-bold font-mono text-[#0B533E] mt-0.5">
                TXN: {receipt.systemTransactionId}
              </p>
            )}
            <p className="text-3xl font-bold text-[#0F6B50] font-mono tabular-nums mt-1">
              {formatCurrency(receipt.amount)}
            </p>
            <div className="flex items-center justify-center gap-2 mt-1">
              <p className="text-xs font-semibold text-[#445C53]">
                {receipt.feeType === 'tuition'
                  ? 'মাসিক বেতন'
                  : `অন্যান্য ফি · ${receipt.categoryLabel}`}
              </p>
              {receipt.pinVerified && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#E3F2EC] text-[#0B533E] text-[10px] font-bold">
                  <ShieldCheck className="w-3 h-3" />
                  PIN
                </span>
              )}
            </div>
          </div>

          <div className="space-y-2 text-sm">
            <div className="flex justify-between gap-3">
              <span className="text-[#687E76]">শিক্ষার্থী</span>
              <span className="font-semibold text-[#11221B] text-right">
                {receipt.studentNameSnapshot}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-[#687E76]">ক্লাস / ব্যাচ</span>
              <span className="font-medium text-[#11221B] text-right">
                {student ? `${student.className} · ` : ''}
                {batchName}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-[#687E76]">কোন মাসের জন্য</span>
              <span className="font-medium text-[#11221B] text-right">
                {receipt.monthLabel}
              </span>
            </div>
            {receipt.monthAllocations && receipt.monthAllocations.length > 1 && (
              <div className="rounded-xl bg-[#F4F7F5] border border-[#DCE6E1] p-2.5 text-xs space-y-1">
                <p className="font-bold text-[#445C53]">মাসভিত্তিক বণ্টন:</p>
                {receipt.monthAllocations.map((alloc) => (
                  <div key={alloc.monthKey} className="flex justify-between font-mono">
                    <span className="text-[#687E76]">{formatMonthLabelBn(alloc.monthKey)}</span>
                    <span className="font-bold text-[#11221B]">{formatCurrency(alloc.amount)}</span>
                  </div>
                ))}
              </div>
            )}
            <div className="flex justify-between gap-3">
              <span className="text-[#687E76]">পেমেন্ট মাধ্যম</span>
              <span className="font-medium text-[#11221B] text-right">
                {methodDisplay}
              </span>
            </div>
            {receipt.creditAdded && receipt.creditAdded > 0 && (
              <div className="flex justify-between gap-3 text-xs bg-[#E3F2EC] rounded-lg px-2.5 py-1.5">
                <span className="font-semibold text-[#0B533E]">অতিরিক্ত ক্রেডিট জমা</span>
                <span className="font-bold font-mono text-[#0B533E]">
                  +{formatCurrency(receipt.creditAdded)}
                </span>
              </div>
            )}
            {receipt.creditUsed && receipt.creditUsed > 0 && (
              <div className="flex justify-between gap-3 text-xs bg-[#FEF3E2] rounded-lg px-2.5 py-1.5">
                <span className="font-semibold text-[#92400E]">ক্রেডিট সমন্বয়</span>
                <span className="font-bold font-mono text-[#92400E]">
                  {formatCurrency(receipt.creditUsed)}
                </span>
              </div>
            )}
            {receipt.transactionId && (
              <div className="flex justify-between gap-3">
                <span className="text-[#687E76]">External Trx ID</span>
                <span className="font-semibold font-mono text-[#11221B] text-right">
                  {receipt.transactionId}
                </span>
              </div>
            )}
            <div className="flex justify-between gap-3">
              <span className="text-[#687E76]">তারিখ ও বার</span>
              <span className="font-medium text-[#11221B] font-mono text-right">
                {ts.dateText}
                {ts.weekdayText ? ` · ${ts.weekdayText}` : ''}
              </span>
            </div>
            {ts.hasExactTime && (
              <div className="flex justify-between gap-3">
                <span className="text-[#687E76]">সময়</span>
                <span className="font-semibold text-[#0B533E] font-mono text-right">
                  {ts.timeText}
                  {receipt.recordedTimeZone ? (
                    <span className="block text-[10px] font-normal text-[#687E76]">
                      {receipt.recordedTimeZone}
                    </span>
                  ) : null}
                </span>
              </div>
            )}
            {receipt.isHistoricalEntry && ts.recordedText && (
              <div className="flex justify-between gap-3 text-xs bg-[#FFF2E6] rounded-lg px-2.5 py-1.5">
                <span className="font-semibold text-[#9A3412]">এন্ট্রি রেকর্ড সময়</span>
                <span className="font-mono font-bold text-[#9A3412] text-right">
                  {ts.recordedText}
                </span>
              </div>
            )}
            {receipt.note && (
              <div className="flex justify-between gap-3">
                <span className="text-[#687E76]">রেফারেন্স / নোট</span>
                <span className="font-medium text-[#11221B] text-right">
                  {receipt.note}
                </span>
              </div>
            )}
            {ledger && (
              <div className="pt-2 border-t border-[#EAF2EE] space-y-1">
                <div className="flex justify-between gap-3 text-xs">
                  <span className="text-[#687E76]">বেতন বকেয়া</span>
                  <span
                    className={`font-bold font-mono tabular-nums ${
                      ledger.totalTuitionDue > 0 ? 'text-[#B91C1C]' : 'text-[#0F6B50]'
                    }`}
                  >
                    {formatCurrency(ledger.totalTuitionDue)}
                  </span>
                </div>
                <div className="flex justify-between gap-3 text-xs">
                  <span className="text-[#687E76]">অন্যান্য ফি বকেয়া</span>
                  <span
                    className={`font-bold font-mono tabular-nums ${
                      ledger.otherFeesDue > 0 ? 'text-[#B45309]' : 'text-[#0F6B50]'
                    }`}
                  >
                    {formatCurrency(ledger.otherFeesDue)}
                  </span>
                </div>
                {ledger.creditBalance > 0 && (
                  <div className="flex justify-between gap-3 text-xs">
                    <span className="text-[#687E76]">অবশিষ্ট ক্রেডিট ব্যালেন্স</span>
                    <span className="font-bold font-mono tabular-nums text-[#0F6B50]">
                      {formatCurrency(ledger.creditBalance)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between gap-3 pt-1">
                  <span className="text-[#445C53] font-semibold">মোট বকেয়া</span>
                  <span
                    className={`font-bold font-mono tabular-nums ${
                      ledger.totalDueAll > 0 ? 'text-[#B91C1C]' : 'text-[#0F6B50]'
                    }`}
                  >
                    {formatCurrency(ledger.totalDueAll)}
                  </span>
                </div>
              </div>
            )}
          </div>

          <p className="text-xs text-center text-[#687E76] bg-[#F4F7F5] rounded-xl px-3 py-2">
            {settings.receiptNote}
          </p>

          <div className="grid grid-cols-3 gap-2 no-print">
            <button
              type="button"
              onClick={handleCopy}
              className="min-h-[42px] flex items-center justify-center gap-1 rounded-xl text-xs font-semibold bg-[#E3F2EC] text-[#0B533E] hover:bg-[#D4EAE1] transition-colors cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              {copied ? 'কপি' : 'কপি'}
            </button>
            <button
              type="button"
              onClick={handleDownloadTxt}
              className="min-h-[42px] flex items-center justify-center gap-1 rounded-xl text-xs font-semibold bg-[#F4F7F5] border border-[#DCE6E1] text-[#11221B] hover:bg-[#EAF2EE] transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              ডাউনলোড
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[42px] flex items-center justify-center gap-1 rounded-xl text-xs font-bold bg-[#0F6B50] text-white hover:bg-[#0B533E] transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              PDF
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
