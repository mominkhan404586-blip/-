import React, { useEffect, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface VoidReasonDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  reasonPlaceholder?: string;
  onCancel: () => void;
  onConfirm: (reason: string) => void;
}

export const VoidReasonDialog: React.FC<VoidReasonDialogProps> = ({
  open,
  title,
  description,
  confirmLabel = 'বাতিল (Void) নিশ্চিত করুন',
  reasonPlaceholder = 'বাতিলের কারণ লিখুন (ঐচ্ছিক, যেমন: ভুল এন্ট্রি / ডুপ্লিকেট)...',
  onCancel,
  onConfirm,
}) => {
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (open) setReason('');
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl border border-[#DCE6E1]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FEE2E2] text-[#B91C1C]">
              <AlertTriangle size={20} />
            </div>
            <div>
              <h3 className="text-[16px] font-bold text-[#11221B]">{title}</h3>
              <p className="mt-1 text-[13px] leading-relaxed text-[#687E76]">{description}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg p-1.5 text-[#687E76] hover:bg-[#F4F7F5]"
            aria-label="বন্ধ করুন"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mt-4">
          <label className="mb-1.5 block text-[12px] font-semibold text-[#11221B]">
            বাতিলের কারণ (ঐচ্ছিক)
          </label>
          <textarea
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={reasonPlaceholder}
            className="w-full rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] px-3 py-2.5 text-[13px] text-[#11221B] outline-none focus:border-[#0F6B50] focus:bg-white"
          />
          <p className="mt-1.5 text-[11px] text-[#687E76]">
            রেকর্ডটি সম্পূর্ণ মুছে ফেলা হবে না—ইতিহাস ও অডিট লগে &quot;বাতিল (Void)&quot; হিসেবে সংরক্ষিত থাকবে এবং হিসাব থেকে বাদ যাবে।
          </p>
        </div>

        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-[#DCE6E1] bg-white px-4 py-2.5 text-[13px] font-semibold text-[#11221B] hover:bg-[#F4F7F5]"
          >
            ফিরে যান
          </button>
          <button
            type="button"
            onClick={() => onConfirm(reason.trim())}
            className="rounded-xl bg-[#B91C1C] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[#991B1B]"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
