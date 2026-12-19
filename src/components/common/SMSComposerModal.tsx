import { Copy, MessageSquare, Phone, X } from 'lucide-react';
import { useState } from 'react';
import type { AppData, Student } from '../../types';
import {
  buildGuardianReminderMessage,
  computeStudentLedgerSummary,
  formatCurrency,
} from '../../utils/coachingLogic';

interface SMSComposerModalProps {
  data: AppData;
  student: Student;
  onToast: (message: string) => void;
  onClose: () => void;
}

export function SMSComposerModal({
  data,
  student,
  onToast,
  onClose,
}: SMSComposerModalProps) {
  const ledger = computeStudentLedgerSummary(data, student);
  const [message, setMessage] = useState(() =>
    buildGuardianReminderMessage(data, student)
  );
  const smsHref = `sms:${student.phone}?body=${encodeURIComponent(message)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      onToast('SMS বার্তা কপি হয়েছে');
    } catch {
      onToast('কপি করা যায়নি');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#11221B]/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sms-composer-title"
    >
      <div className="w-full sm:max-w-md max-h-[90dvh] flex flex-col bg-white rounded-t-3xl sm:rounded-2xl border border-[#DCE6E1] shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#EAF2EE] flex items-center justify-between shrink-0">
          <div className="min-w-0">
            <h2 id="sms-composer-title" className="text-base font-bold text-[#11221B] truncate">
              অভিভাবককে SMS পাঠান
            </h2>
            <p className="text-xs text-[#687E76] truncate">
              {student.guardianName || student.fatherName || 'অভিভাবক'} ({student.guardianRelation}) · {student.phone}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#687E76] hover:bg-[#EAF2EE] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3.5 overflow-y-auto flex-1">
          {/* Separate Due Breakdown */}
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2.5 rounded-xl bg-[#F4F7F5] border border-[#DCE6E1]">
              <p className="text-[#687E76]">পূর্বের বকেয়া</p>
              <p className="font-bold font-mono text-[#B91C1C] mt-0.5">
                {formatCurrency(ledger.previousTuitionDue)}
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-[#F4F7F5] border border-[#DCE6E1]">
              <p className="text-[#687E76]">চলতি মাসের বেতন বাকি</p>
              <p className="font-bold font-mono text-[#B91C1C] mt-0.5">
                {formatCurrency(ledger.currentMonthTuitionDue)}
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-[#F4F7F5] border border-[#DCE6E1]">
              <p className="text-[#687E76]">অন্যান্য ফি বাকি</p>
              <p className="font-bold font-mono text-[#B45309] mt-0.5">
                {formatCurrency(ledger.otherFeesDue)}
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-[#E3F2EC] border border-[#0F6B50]/20">
              <p className="text-[#0B533E]">মোট পরিশোধযোগ্য</p>
              <p className="font-bold font-mono text-[#0B533E] mt-0.5">
                {formatCurrency(ledger.totalDueAll)}
              </p>
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="sms-body-input" className="text-xs font-semibold text-[#445C53]">
              মেসেজ (পাঠানোর আগে ইচ্ছামতো সম্পাদনা করুন)
            </label>
            <textarea
              id="sms-body-input"
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full p-3 rounded-xl border border-[#DCE6E1] text-sm leading-relaxed text-[#11221B] outline-none focus:border-[#0F6B50]"
            />
          </div>
        </div>

        <div className="p-4 border-t border-[#EAF2EE] grid grid-cols-3 gap-2 shrink-0 bg-white">
          <a
            href={`tel:${student.phone}`}
            className="min-h-[44px] rounded-xl bg-[#EAF2EE] text-[#11221B] text-xs font-semibold flex items-center justify-center gap-1"
          >
            <Phone className="w-4 h-4 shrink-0" />
            কল
          </a>
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[44px] rounded-xl bg-white border border-[#DCE6E1] text-[#445C53] text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
          >
            <Copy className="w-4 h-4 shrink-0" />
            কপি
          </button>
          <a
            href={smsHref}
            onClick={() => {
              onToast('SMS অ্যাপ খোলা হচ্ছে...');
              onClose();
            }}
            className="min-h-[44px] rounded-xl bg-[#0F6B50] text-white text-xs font-bold flex items-center justify-center gap-1"
          >
            <MessageSquare className="w-4 h-4 shrink-0" />
            পাঠান
          </a>
        </div>
      </div>
    </div>
  );
}
