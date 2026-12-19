import { Copy, Printer, X } from 'lucide-react';
import { useState } from 'react';
import type { CenterSettings, PaymentRecord, Student, StudentLedgerSummary } from '../../types';
import { formatCurrency, getMethodDisplayBn } from '../../utils/coachingLogic';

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

  const shareText = [
    settings.centerName,
    `পেমেন্ট রশিদ: ${receipt.receiptNo}`,
    `শিক্ষার্থী: ${receipt.studentNameSnapshot}`,
    `ক্লাস/ব্যাচ: ${student ? `${student.className} · ` : ''}${batchName}`,
    `খাত: ${receipt.feeType === 'tuition' ? 'মাসিক বেতন' : 'অন্যান্য ফি'} — ${receipt.categoryLabel} (${receipt.monthLabel})`,
    `পরিশোধ: ${formatCurrency(receipt.amount)} (${methodDisplay})`,
    receipt.transactionId ? `Transaction ID: ${receipt.transactionId}` : '',
    receipt.note ? `রেফারেন্স/নোট: ${receipt.note}` : '',
    `তারিখ: ${receipt.dateLabel}`,
    ledger
      ? `বেতন বকেয়া: ${formatCurrency(ledger.totalTuitionDue)} | অন্যান্য ফি বকেয়া: ${formatCurrency(ledger.otherFeesDue)}`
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#11221B]/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-modal-title"
    >
      <div className="w-full max-w-md bg-white rounded-2xl border border-[#DCE6E1] shadow-xl overflow-hidden print-surface">
        <div className="bg-[#0F6B50] px-5 py-4 text-white flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={settings.logoDataUrl || '/hishabi-logo.png'}
              alt={settings.centerName || 'হিসাবি (Hishabi)'}
              className="w-10 h-10 rounded-xl object-contain bg-white shrink-0"
            />
            <div className="min-w-0">
              <h2 id="receipt-modal-title" className="text-base font-bold truncate">
                {settings.centerName || 'হিসাবি (Hishabi)'}
              </h2>
              <p className="text-xs opacity-85 truncate">
                হিসাবি (Hishabi) · পেমেন্ট রশিদ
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
            <p className="text-3xl font-bold text-[#0F6B50] font-mono tabular-nums mt-1">
              {formatCurrency(receipt.amount)}
            </p>
            <p className="text-xs font-semibold text-[#445C53] mt-0.5">
              {receipt.feeType === 'tuition'
                ? 'মাসিক বেতন'
                : `অন্যান্য ফি · ${receipt.categoryLabel}`}
            </p>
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
            <div className="flex justify-between gap-3">
              <span className="text-[#687E76]">পেমেন্ট মাধ্যম</span>
              <span className="font-medium text-[#11221B] text-right">
                {methodDisplay}
              </span>
            </div>
            {receipt.transactionId && (
              <div className="flex justify-between gap-3">
                <span className="text-[#687E76]">Transaction ID</span>
                <span className="font-semibold font-mono text-[#11221B] text-right">
                  {receipt.transactionId}
                </span>
              </div>
            )}
            <div className="flex justify-between gap-3">
              <span className="text-[#687E76]">তারিখ</span>
              <span className="font-medium text-[#11221B] font-mono text-right">
                {receipt.dateLabel}
              </span>
            </div>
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

          <div className="grid grid-cols-2 gap-2.5 no-print">
            <button
              type="button"
              onClick={handleCopy}
              className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl text-sm font-semibold bg-[#E3F2EC] text-[#0B533E] hover:bg-[#D4EAE1] transition-colors cursor-pointer"
            >
              <Copy className="w-4 h-4" />
              {copied ? 'কপি হয়েছে' : 'কপি করুন'}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl text-sm font-bold bg-[#0F6B50] text-white hover:bg-[#0B533E] transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              প্রিন্ট / PDF
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
