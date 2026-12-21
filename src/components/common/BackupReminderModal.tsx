import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  HardDrive,
  RotateCcw,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type { AppLanguage } from '../../types';

interface BackupReminderModalProps {
  open: boolean;
  language?: AppLanguage;
  reason: 'first_account' | 'interval_due' | 'none';
  lastBackupAt?: string;
  daysSinceLastBackup?: number;
  onDownloadBackup: () => void;
  onSkip: () => void;
  onOpenBackupSettings: () => void;
}

export function BackupReminderModal({
  open,
  language = 'bn',
  reason,
  lastBackupAt,
  daysSinceLastBackup,
  onDownloadBackup,
  onSkip,
  onOpenBackupSettings,
}: BackupReminderModalProps) {
  const [downloaded, setDownloaded] = useState(false);

  if (!open) return null;

  const isEn = language === 'en';
  const isFirst = reason === 'first_account';

  const formattedLastBackup = (() => {
    if (!lastBackupAt) return null;
    try {
      const dt = new Date(lastBackupAt);
      if (Number.isNaN(dt.getTime())) return null;
      return dt.toLocaleString(isEn ? 'en-GB' : 'bn-BD', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return null;
    }
  })();

  const handleDownloadClick = () => {
    onDownloadBackup();
    setDownloaded(true);
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-[#11221B]/50 backdrop-blur-[2px] no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="backup-reminder-title"
      onClick={onSkip}
    >
      <div
        className="w-full max-w-md bg-white rounded-3xl border border-[#DCE6E1] shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Warning Header */}
        <div className="px-5 pt-5 pb-4 bg-[#FEF3E2] border-b border-amber-200 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <span className="w-11 h-11 rounded-2xl bg-[#F97316] text-white flex items-center justify-center shrink-0 shadow-sm">
              <ShieldAlert className="w-6 h-6" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-[#9A3412] uppercase tracking-wide flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 shrink-0" />
                {isFirst
                  ? isEn
                    ? 'New Account · Important Notice'
                    : 'নতুন অ্যাকাউন্ট · গুরুত্বপূর্ণ সতর্কতা'
                  : isEn
                    ? '7-Day Backup Reminder'
                    : '৭ দিনের ব্যাকআপ রিমাইন্ডার'}
              </p>
              <h2
                id="backup-reminder-title"
                className="text-base sm:text-lg font-extrabold text-[#11221B] leading-snug mt-0.5"
              >
                {isEn
                  ? 'Save Your Data Backup Before Uninstalling'
                  : 'ডেটা নিরাপদ রাখতে নিয়মিত ব্যাকআপ নিন'}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onSkip}
            aria-label={isEn ? 'Close reminder' : 'রিমাইন্ডার বন্ধ করুন'}
            className="w-8 h-8 rounded-xl hover:bg-white/70 text-[#9A3412] flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Polished Body Content */}
        <div className="p-5 space-y-3.5 text-xs sm:text-sm text-[#445C53] leading-relaxed">
          <p className="text-[#11221B] font-medium">
            {isEn
              ? 'All of your students, batches, fee records, and accounts are saved strictly on this device storage (offline). There is no separate cloud or automatic online backup.'
              : 'আপনার সকল শিক্ষার্থী, ব্যাচ, বেতন ও হিসাবের তথ্য শুধুমাত্র আপনার এই মোবাইলের/ডিভাইসের নিজস্ব স্টোরেজে (অফলাইনে) সংরক্ষিত থাকে। এর কোনো আলাদা ক্লাউড বা অনলাইন ব্যাকআপ নেই।'}
          </p>

          <div className="rounded-2xl bg-[#F4F7F5] border border-[#DCE6E1] p-3.5 space-y-2.5">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
              <p className="text-xs text-[#11221B]">
                {isEn ? (
                  <>
                    <strong>Before uninstalling or clearing app data:</strong> download a backup
                    first. Otherwise, all previous records will be permanently lost and cannot be
                    recovered.
                  </>
                ) : (
                  <>
                    <strong>আনইনস্টল করার পূর্বে অবশ্যই ব্যাকআপ নিন:</strong> অ্যাপটি আনইনস্টল করলে,
                    ক্যাশ/ডেটা মুছলে বা ফোন পরিবর্তন করলে পূর্বের সব ডেটা স্থায়ীভাবে মুছে যাবে এবং
                    পরে আর ফিরে পাবেন না।
                  </>
                )}
              </p>
            </div>

            <div className="flex items-start gap-2.5">
              <RotateCcw className="w-4 h-4 text-[#0F6B50] shrink-0 mt-0.5" />
              <p className="text-xs text-[#11221B]">
                {isEn ? (
                  <>
                    <strong>Easy recovery anytime:</strong> keep your downloaded{' '}
                    <span className="font-mono">.json</span> file safe and restore all data anytime
                    from <strong>More → Backup &amp; Restore</strong>.
                  </>
                ) : (
                  <>
                    <strong>যেভাবে ডেটা ফিরে পাবেন:</strong> ব্যাকআপ ফাইলটি (
                    <span className="font-mono">.json</span>) ডাউনলোড করে নিরাপদে রাখলে যেকোনো সময়{' '}
                    <strong>আরও → ব্যাকআপ ও রিস্টোর</strong> অপশন থেকে আপনার সব তথ্য হুবহু ফিরে
                    পাবেন।
                  </>
                )}
              </p>
            </div>

            <div className="flex items-start gap-2.5">
              <HardDrive className="w-4 h-4 text-[#0B533E] shrink-0 mt-0.5" />
              <p className="text-xs text-[#445C53]">
                {formattedLastBackup ? (
                  isEn ? (
                    <>
                      Last backup: <strong className="text-[#11221B]">{formattedLastBackup}</strong>
                      {typeof daysSinceLastBackup === 'number' && daysSinceLastBackup > 0
                        ? ` (${daysSinceLastBackup} days ago)`
                        : ''}
                    </>
                  ) : (
                    <>
                      সর্বশেষ ব্যাকআপ:{' '}
                      <strong className="text-[#11221B]">{formattedLastBackup}</strong>
                      {typeof daysSinceLastBackup === 'number' && daysSinceLastBackup > 0
                        ? ` (${daysSinceLastBackup} দিন আগে)`
                        : ''}
                    </>
                  )
                ) : isEn ? (
                  'No backup downloaded yet. This reminder will reappear every 7 days.'
                ) : (
                  'এখনো কোনো ব্যাকআপ ডাউনলোড করা হয়নি। এই সতর্কতা প্রতি ৭ দিন পর পর মনে করিয়ে দেওয়া হবে।'
                )}
              </p>
            </div>
          </div>

          {downloaded && (
            <div className="rounded-xl bg-[#E3F2EC] border border-[#0F6B50]/25 px-3 py-2 text-xs font-bold text-[#0B533E] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                {isEn
                  ? 'Backup file downloaded! Keep it safe so you can restore anytime.'
                  : 'ব্যাকআপ ফাইল ডাউনলোড হয়েছে! নিরাপদে সংরক্ষণ করুন যাতে পরে ফিরে পাওয়া যায়।'}
              </span>
            </div>
          )}
        </div>

        {/* Action Footer */}
        <div className="px-5 py-4 border-t border-[#EAF2EE] bg-[#FBFDFC] space-y-2">
          <button
            type="button"
            onClick={handleDownloadClick}
            className="w-full min-h-[46px] px-4 rounded-2xl bg-[#0F6B50] hover:bg-[#0B533E] text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer"
          >
            <Download className="w-4 h-4" />
            {downloaded
              ? isEn
                ? 'Download Backup Again'
                : 'আবার ব্যাকআপ ডাউনলোড করুন'
              : isEn
                ? 'Download Backup Now'
                : 'এখনই ব্যাকআপ ডাউনলোড করুন'}
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onSkip}
              className="min-h-[40px] px-3 rounded-xl bg-[#F4F7F5] hover:bg-[#E7EFEC] border border-[#DCE6E1] text-[#445C53] text-xs font-bold cursor-pointer"
            >
              {downloaded
                ? isEn
                  ? 'Done'
                  : 'সম্পন্ন'
                : isEn
                  ? 'Skip (Remind in 7 Days)'
                  : 'স্কিপ করুন (৭ দিন পর)'}
            </button>
            <button
              type="button"
              onClick={onOpenBackupSettings}
              className="min-h-[40px] px-3 rounded-xl bg-white hover:bg-[#EAF2EE] border border-[#DCE6E1] text-[#0B533E] text-xs font-bold cursor-pointer"
            >
              {isEn ? 'Backup & Restore' : 'ব্যাকআপ ও রিস্টোর'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
