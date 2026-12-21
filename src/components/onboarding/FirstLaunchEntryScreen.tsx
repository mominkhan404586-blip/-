import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileJson,
  FolderOpen,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Upload,
  UserPlus,
  Users,
} from 'lucide-react';
import { useRef, useState } from 'react';
import type { AppData, AppLanguage, ThemeMode } from '../../types';
import { parseAndValidateBackup } from '../../utils/coachingLogic';
import { PrivacyPolicyModal } from '../common/PrivacyPolicyModal';

interface FirstLaunchEntryScreenProps {
  language: AppLanguage;
  themeMode?: ThemeMode;
  onChangeLanguage: (lang: AppLanguage) => void;
  onStartNewAccount: () => void;
  onRestoreExistingAccount: (restoredData: AppData) => void;
}

export function FirstLaunchEntryScreen({
  language,
  onChangeLanguage,
  onStartNewAccount,
  onRestoreExistingAccount,
}: FirstLaunchEntryScreenProps) {
  const isEn = language === 'en';
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [mode, setMode] = useState<'choice' | 'restore'>('choice');
  const [selectedFileName, setSelectedFileName] = useState<string>('');
  const [previewData, setPreviewData] = useState<AppData | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [reading, setReading] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg('');
    setPreviewData(null);
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setSelectedFileName(file.name);
    setReading(true);

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const raw = typeof reader.result === 'string' ? reader.result : '';
        const res = parseAndValidateBackup(raw);
        if (!res.valid || !res.data) {
          setErrorMsg(
            isEn
              ? res.error || 'This file is not a valid BatchFee backup (.json).'
              : 'এই ফাইলটি সঠিক BatchFee ব্যাকআপ (.json) ফাইল নয়। অনুগ্রহ করে সঠিক ব্যাকআপ ফাইল নির্বাচন করুন।'
          );
          setPreviewData(null);
        } else {
          setPreviewData(res.data);
        }
      } catch {
        setErrorMsg(
          isEn
            ? 'Could not read this backup file. Please choose a valid .json file.'
            : 'ব্যাকআপ ফাইলটি পড়া যায়নি। অনুগ্রহ করে সঠিক .json ফাইল দিন।'
        );
        setPreviewData(null);
      } finally {
        setReading(false);
      }
    };
    reader.onerror = () => {
      setReading(false);
      setErrorMsg(
        isEn
          ? 'Failed to read the selected file. Please try again.'
          : 'ফাইলটি পড়তে সমস্যা হয়েছে। আবার চেষ্টা করুন।'
      );
    };
    reader.readAsText(file, 'utf-8');
  };

  const formatBackupDate = (iso?: string) => {
    if (!iso) return null;
    try {
      const dt = new Date(iso);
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
  };

  return (
    <div className="min-h-screen bg-[#F4F7F5] text-[#11221B] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-[460px] bg-white rounded-3xl border border-[#DCE6E1] shadow-sm overflow-hidden flex flex-col">
        {/* Top Bar with Language Switch */}
        <div className="px-5 pt-4 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0B533E] bg-[#E3F2EC] px-2.5 py-1 rounded-full">
            <ShieldCheck className="w-3.5 h-3.5" />
            {isEn ? '100% Offline-First' : '১০০% অফলাইন ও নিরাপদ'}
          </span>
          <div className="inline-flex rounded-xl bg-[#F4F7F5] border border-[#DCE6E1] p-0.5 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => onChangeLanguage('bn')}
              className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                language === 'bn'
                  ? 'bg-[#0F6B50] text-white'
                  : 'text-[#445C53] hover:text-[#11221B]'
              }`}
            >
              বাংলা
            </button>
            <button
              type="button"
              onClick={() => onChangeLanguage('en')}
              className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                language === 'en'
                  ? 'bg-[#0F6B50] text-white'
                  : 'text-[#445C53] hover:text-[#11221B]'
              }`}
            >
              EN
            </button>
          </div>
        </div>

        {/* Hero Branding */}
        <div className="px-6 pt-5 pb-4 text-center space-y-2">
          <img
            src="./batchfee-logo.png"
            alt="BatchFee"
            className="w-16 h-16 mx-auto rounded-2xl object-contain shadow-sm"
          />
          <div>
            <h1 className="text-2xl font-extrabold text-[#11221B] tracking-tight">
              Batch<span className="text-[#F97316]">Fee</span>
            </h1>
            <p className="text-xs sm:text-sm text-[#687E76] mt-1">
              {mode === 'choice'
                ? isEn
                  ? 'Welcome! Choose how you want to get started.'
                  : 'স্বাগতম! আপনি কীভাবে শুরু করতে চান নির্বাচন করুন।'
                : isEn
                  ? 'Upload your previous .json backup file to restore your account instantly.'
                  : 'আপনার আগের .json ব্যাকআপ ফাইল আপলোড করলেই সাথে সাথে পুরাতন অ্যাকাউন্ট ফিরে পাবেন।'}
            </p>
          </div>
        </div>

        {/* Mode 1: Choice (New Account vs Restore Existing Account) */}
        {mode === 'choice' ? (
          <div className="px-5 pb-5 space-y-3">
            {/* Option 1: New Account */}
            <button
              type="button"
              onClick={onStartNewAccount}
              className="w-full p-4 rounded-2xl bg-[#0F6B50] hover:bg-[#0B533E] text-white text-left flex items-center justify-between gap-3 transition-colors shadow-sm cursor-pointer"
            >
              <div className="flex items-start gap-3 min-w-0">
                <span className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                  <UserPlus className="w-5 h-5 text-white" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm sm:text-base font-bold flex items-center gap-1.5">
                    {isEn ? 'Create New Account' : 'নতুন অ্যাকাউন্ট তৈরি করুন'}
                    <Sparkles className="w-3.5 h-3.5 text-[#FF8A00] shrink-0" />
                  </p>
                  <p className="text-[11px] sm:text-xs text-white/85 mt-0.5 leading-snug">
                    {isEn
                      ? 'Start fresh and enter your profile, batches, and student data step by step.'
                      : 'ধাপে ধাপে সেটআপ সম্পন্ন করে নতুনভাবে ডেটা এন্ট্রি শুরু করুন।'}
                  </p>
                </div>
              </div>
              <ArrowRight className="w-5 h-5 shrink-0 opacity-90" />
            </button>

            {/* Option 2: Restore Existing Account */}
            <button
              type="button"
              onClick={() => {
                setErrorMsg('');
                setPreviewData(null);
                setSelectedFileName('');
                setMode('restore');
              }}
              className="w-full p-4 rounded-2xl bg-[#F4F7F5] hover:bg-[#E3F2EC] border border-[#DCE6E1] text-[#11221B] text-left flex items-center justify-between gap-3 transition-colors cursor-pointer"
            >
              <div className="flex items-start gap-3 min-w-0">
                <span className="w-11 h-11 rounded-xl bg-[#FFF2E6] border border-[#F97316]/30 text-[#EA580C] flex items-center justify-center shrink-0">
                  <RotateCcw className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm sm:text-base font-bold text-[#11221B]">
                    {isEn ? 'Restore Existing Account' : 'পুরাতন অ্যাকাউন্ট সচল করুন'}
                  </p>
                  <p className="text-[11px] sm:text-xs text-[#687E76] mt-0.5 leading-snug">
                    {isEn
                      ? 'Upload your saved backup (.json) file to bring back all previous records.'
                      : 'আপনার সংরক্ষিত ব্যাকআপ (.json) ফাইল আপলোড করে আগের সব তথ্য ফিরিয়ে আনুন।'}
                  </p>
                </div>
              </div>
              <ArrowRight className="w-5 h-5 shrink-0 text-[#0B533E]" />
            </button>
          </div>
        ) : (
          /* Mode 2: Restore Backup Upload & Preview */
          <div className="px-5 pb-5 space-y-3.5">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
              aria-label={isEn ? 'Upload backup JSON file' : 'ব্যাকআপ JSON ফাইল আপলোড করুন'}
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={reading}
              className="w-full p-5 rounded-2xl border-2 border-dashed border-[#0F6B50]/45 bg-[#F4F7F5] hover:bg-[#E3F2EC]/60 text-center space-y-2 transition-colors cursor-pointer"
            >
              <span className="w-12 h-12 mx-auto rounded-2xl bg-[#E3F2EC] text-[#0B533E] flex items-center justify-center">
                {selectedFileName ? (
                  <FileJson className="w-6 h-6" />
                ) : (
                  <Upload className="w-6 h-6" />
                )}
              </span>
              <div>
                <p className="text-sm font-bold text-[#11221B]">
                  {reading
                    ? isEn
                      ? 'Reading backup file...'
                      : 'ব্যাকআপ ফাইল পড়া হচ্ছে...'
                    : selectedFileName
                      ? selectedFileName
                      : isEn
                        ? 'Tap to select backup (.json) file'
                        : 'ব্যাকআপ ফাইল (.json) নির্বাচন করতে ট্যাপ করুন'}
                </p>
                <p className="text-[11px] text-[#687E76] mt-0.5 inline-flex items-center gap-1">
                  <FolderOpen className="w-3.5 h-3.5" />
                  {isEn
                    ? 'Supports BatchFee backups (e.g. batchfee-backup-YYYY-MM-DD.json)'
                    : 'যেমন: batchfee-backup-YYYY-MM-DD.json ফাইল'}
                </p>
              </div>
            </button>

            {errorMsg && (
              <div className="rounded-xl bg-[#FEECEC] border border-[#F5C6C6] px-3 py-2.5 text-xs font-semibold text-[#B91C1C] flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {previewData && (
              <div className="rounded-2xl bg-[#E3F2EC]/70 border border-[#0F6B50]/30 p-3.5 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-[#0B533E]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    {isEn ? 'Valid backup file verified!' : 'সঠিক ব্যাকআপ ফাইল পাওয়া গেছে!'}
                  </span>
                </div>

                <div className="rounded-xl bg-white border border-[#DCE6E1] divide-y divide-[#DCE6E1] text-xs">
                  <div className="px-3 py-2 flex justify-between gap-2">
                    <span className="text-[#687E76]">{isEn ? 'Institution' : 'প্রতিষ্ঠান'}</span>
                    <span className="font-bold text-[#11221B] truncate">
                      {previewData.settings.centerName || 'BatchFee'}
                    </span>
                  </div>
                  <div className="px-3 py-2 flex justify-between gap-2">
                    <span className="text-[#687E76]">{isEn ? 'Teacher' : 'শিক্ষক'}</span>
                    <span className="font-bold text-[#11221B] truncate">
                      {previewData.settings.directorName || '—'}
                    </span>
                  </div>
                  <div className="px-3 py-2 flex items-center justify-between gap-2">
                    <span className="text-[#687E76] inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" />
                      {isEn ? 'Records' : 'সংরক্ষিত তথ্য'}
                    </span>
                    <span className="font-semibold text-[#11221B] tabular-nums">
                      {isEn
                        ? `${previewData.students.length} students · ${previewData.batches.length} batches · ${previewData.payments.length} payments`
                        : `${previewData.students.length} শিক্ষার্থী · ${previewData.batches.length} ব্যাচ · ${previewData.payments.length} পেমেন্ট`}
                    </span>
                  </div>
                  {formatBackupDate(previewData.settings.lastBackupAt) && (
                    <div className="px-3 py-2 flex justify-between gap-2">
                      <span className="text-[#687E76]">
                        {isEn ? 'Backup Date' : 'ব্যাকআপের সময়'}
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-[#11221B]">
                        {formatBackupDate(previewData.settings.lastBackupAt)}
                      </span>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onRestoreExistingAccount(previewData)}
                  className="w-full min-h-[46px] rounded-2xl bg-[#0F6B50] hover:bg-[#0B533E] text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {isEn ? 'Restore & Activate Account' : 'পুরাতন অ্যাকাউন্ট সচল করুন'}
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setErrorMsg('');
                setMode('choice');
              }}
              className="w-full min-h-[40px] rounded-xl bg-[#F4F7F5] hover:bg-[#E7EFEC] border border-[#DCE6E1] text-[#445C53] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {isEn ? 'Back to Options' : 'পূর্বের অপশনে ফিরে যান'}
            </button>
          </div>
        )}

        {/* Footer */}
        <div className="px-5 py-3 border-t border-[#EAF2EE] bg-[#FBFDFC] text-center space-y-1">
          <p className="text-[11px] text-[#687E76]">
            {isEn
              ? 'Your data stays strictly on this device. No cloud or Firebase required.'
              : 'সকল ডেটা শুধু আপনার ডিভাইসেই থাকে—কোনো ক্লাউড বা ফায়ারবেসের প্রয়োজন নেই।'}
          </p>
          <button
            type="button"
            onClick={() => setPrivacyOpen(true)}
            className="text-[11px] font-bold text-[#0F6B50] hover:underline cursor-pointer"
          >
            {isEn ? 'Privacy Policy' : 'গোপনীয়তা নীতি (Privacy Policy)'}
          </button>
        </div>
      </div>

      <PrivacyPolicyModal
        open={privacyOpen}
        language={language}
        onClose={() => setPrivacyOpen(false)}
      />
    </div>
  );
}
