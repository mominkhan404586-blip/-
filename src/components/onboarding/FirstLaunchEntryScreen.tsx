import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Cloud,
  Eye,
  EyeOff,
  FileJson,
  FolderOpen,
  Loader2,
  Lock,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Upload,
  UserPlus,
  Users,
} from 'lucide-react';
import { useRef, useState } from 'react';
import type { AppData, AppLanguage, ThemeMode } from '../../types';
import {
  type InspectedBackupInfo,
  inspectBackupFile,
  verifyAndDecodeBackup,
} from '../../utils/backupSystem';
import { signInWithGoogleForDrive } from '../../utils/googleAuth';
import {
  type DriveBackupFile,
  downloadDriveBackup,
  listDriveBackups,
} from '../../utils/googleDriveBackup';
import {
  isNativeAndroidBackupAvailable,
  openBackupFileWithNativePicker,
} from '../../utils/nativeBackupBridge';
import { GoogleSignInButton } from '../common/GoogleSignInButton';
import { PrivacyPolicyModal } from '../common/PrivacyPolicyModal';
import { ThemeModeToggle } from '../common/ThemeModeToggle';

interface FirstLaunchEntryScreenProps {
  language: AppLanguage;
  themeMode?: ThemeMode;
  onChangeLanguage: (lang: AppLanguage) => void;
  onChangeThemeMode?: (mode: ThemeMode) => void;
  onStartNewAccount: () => void;
  onRestoreExistingAccount: (restoredData: AppData) => void;
}

export function FirstLaunchEntryScreen({
  language,
  themeMode = 'light',
  onChangeLanguage,
  onChangeThemeMode,
  onStartNewAccount,
  onRestoreExistingAccount,
}: FirstLaunchEntryScreenProps) {
  const isEn = language === 'en';
  const isAndroidNative = isNativeAndroidBackupAvailable();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [mode, setMode] = useState<'choice' | 'restore' | 'google_restore'>('choice');
  const [selectedFileName, setSelectedFileName] = useState<string>('');
  const [rawBackupContent, setRawBackupContent] = useState<string>('');
  const [inspectedInfo, setInspectedInfo] = useState<InspectedBackupInfo | null>(null);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [previewData, setPreviewData] = useState<AppData | null>(null);
  const [checksumVerified, setChecksumVerified] = useState(false);
  const [backupDateISO, setBackupDateISO] = useState<string | undefined>(undefined);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [reading, setReading] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);

  // Google Drive restore state (in-memory token only)
  const [googleSigningIn, setGoogleSigningIn] = useState(false);
  const [googleEmail, setGoogleEmail] = useState<string | null>(null);
  const [googleToken, setGoogleToken] = useState<string | null>(null);
  const [driveFiles, setDriveFiles] = useState<DriveBackupFile[]>([]);
  const [loadingDrive, setLoadingDrive] = useState(false);

  const clearRestoreSelection = () => {
    setSelectedFileName('');
    setRawBackupContent('');
    setInspectedInfo(null);
    setPassword('');
    setShowPassword(false);
    setPreviewData(null);
    setChecksumVerified(false);
    setBackupDateISO(undefined);
    setErrorMsg('');
  };

  const handleRawLoaded = async (raw: string, fileName: string) => {
    clearRestoreSelection();
    setSelectedFileName(fileName);
    setRawBackupContent(raw);
    setReading(true);

    try {
      const info = inspectBackupFile(raw);
      setInspectedInfo(info);

      if (info.kind === 'invalid') {
        setErrorMsg(
          (isEn ? info.errorMessageEn : info.errorMessageBn) ||
            (isEn
              ? 'This file is not a valid BatchFee backup.'
              : 'এই ফাইলটি সঠিক BatchFee ব্যাকআপ ফাইল নয়।')
        );
        return;
      }

      if (info.kind === 'encrypted') {
        return;
      }

      const verified = await verifyAndDecodeBackup({ raw });
      if (!verified.valid || !verified.data) {
        setErrorMsg(
          (isEn ? verified.errorMessageEn : verified.errorMessageBn) ||
            (isEn
              ? 'Backup verification failed. The file may be corrupted.'
              : 'ব্যাকআপ যাচাই ব্যর্থ হয়েছে। ফাইলটি ক্ষতিগ্রস্ত হতে পারে।')
        );
        return;
      }

      setPreviewData(verified.data);
      setChecksumVerified(verified.checksumVerified);
      setBackupDateISO(verified.createdAtISO || verified.data.settings.lastBackupAt);
    } catch {
      setErrorMsg(
        isEn
          ? 'Could not read this backup file. Please choose a valid backup file.'
          : 'ব্যাকআপ ফাইলটি পড়া যায়নি। অনুগ্রহ করে সঠিক ব্যাকআপ ফাইল দিন।'
      );
    } finally {
      setReading(false);
    }
  };

  const handleUnlockEncrypted = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!password.trim()) {
      setErrorMsg(
        isEn ? 'Please enter your backup password.' : 'অনুগ্রহ করে ব্যাকআপ পাসওয়ার্ড দিন।'
      );
      return;
    }
    setReading(true);
    try {
      const verified = await verifyAndDecodeBackup({
        raw: rawBackupContent,
        password: password.trim(),
      });
      if (!verified.valid || !verified.data) {
        setErrorMsg(
          (isEn ? verified.errorMessageEn : verified.errorMessageBn) ||
            (isEn ? 'Incorrect password or corrupted file.' : 'ভুল পাসওয়ার্ড বা ক্ষতিগ্রস্ত ফাইল।')
        );
        return;
      }
      setPreviewData(verified.data);
      setChecksumVerified(verified.checksumVerified);
      setBackupDateISO(verified.createdAtISO || verified.data.settings.lastBackupAt);
    } finally {
      setReading(false);
    }
  };

  const handleSelectBackupClick = async () => {
    if (isAndroidNative) {
      const picked = await openBackupFileWithNativePicker();
      if (picked.cancelled) return;
      if (!picked.ok || typeof picked.content !== 'string') {
        setErrorMsg(
          picked.error ||
            (isEn ? 'Could not open backup file.' : 'ব্যাকআপ ফাইল খুলতে সমস্যা হয়েছে।')
        );
        return;
      }
      await handleRawLoaded(picked.content, picked.filename || 'backup.json');
      return;
    }
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const raw = await file.text();
      await handleRawLoaded(raw, file.name);
    } catch {
      setErrorMsg(
        isEn
          ? 'Failed to read the selected file. Please try again.'
          : 'ফাইলটি পড়তে সমস্যা হয়েছে। আবার চেষ্টা করুন।'
      );
    }
  };

  const handleGoogleSignInRestore = async () => {
    setErrorMsg('');
    setGoogleSigningIn(true);
    clearRestoreSelection();
    try {
      const res = await signInWithGoogleForDrive();
      setGoogleEmail(res.user.email || null);
      setGoogleToken(res.accessToken);
      setLoadingDrive(true);
      const files = await listDriveBackups(res.accessToken);
      setDriveFiles(files);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      const lower = msg.toLowerCase();
      if (lower.includes('popup-closed') || lower.includes('cancelled')) {
        setErrorMsg(isEn ? 'Google Sign-In was cancelled.' : 'Google সাইন-ইন বাতিল হয়েছে।');
      } else {
        setErrorMsg(
          msg ||
            (isEn
              ? 'Could not sign in with Google or load backups.'
              : 'Google সাইন-ইন বা ব্যাকআপ লোড করা যায়নি।')
        );
      }
    } finally {
      setGoogleSigningIn(false);
      setLoadingDrive(false);
    }
  };

  const handlePickDriveFile = async (file: DriveBackupFile) => {
    if (!googleToken) return;
    setReading(true);
    setErrorMsg('');
    try {
      const raw = await downloadDriveBackup(googleToken, file.id);
      await handleRawLoaded(raw, file.appProperties?.accountName || file.name);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : isEn
            ? 'Failed to download backup from Google Drive.'
            : 'Google Drive থেকে ব্যাকআপ ডাউনলোড ব্যর্থ হয়েছে।'
      );
    } finally {
      setReading(false);
    }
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

  const renderVerificationPreview = () => (
    <>
      {inspectedInfo?.kind === 'encrypted' && !previewData && (
        <form onSubmit={(e) => void handleUnlockEncrypted(e)} className="space-y-2.5">
          <div className="rounded-xl bg-[#E3F2EC]/60 border border-[#0F6B50]/25 px-3 py-2 text-xs text-[#0B533E] flex items-start gap-2">
            <Lock className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              {isEn
                ? 'This backup is AES-256 encrypted. Enter your password to unlock and verify.'
                : 'এই ব্যাকআপটি এনক্রিপ্টেড। আনলক ও যাচাই করতে পাসওয়ার্ড দিন।'}
            </span>
          </div>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isEn ? 'Enter backup password' : 'ব্যাকআপ পাসওয়ার্ড লিখুন'}
              aria-label={isEn ? 'Backup password' : 'ব্যাকআপ পাসওয়ার্ড'}
              className="w-full px-3 py-2.5 pr-10 rounded-xl border border-[#DCE6E1] text-sm outline-none focus:border-[#0F6B50]"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#687E76] cursor-pointer"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <button
            type="submit"
            disabled={reading}
            className="w-full min-h-[42px] rounded-xl bg-[#0F6B50] text-white text-xs sm:text-sm font-bold cursor-pointer disabled:opacity-60"
          >
            {isEn ? 'Unlock & Verify' : 'আনলক ও যাচাই করুন'}
          </button>
        </form>
      )}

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
              {checksumVerified
                ? isEn
                  ? 'Backup integrity & checksum verified!'
                  : 'ব্যাকআপের অখণ্ডতা ও Checksum যাচাই সফল!'
                : isEn
                  ? 'Valid backup file verified!'
                  : 'সঠিক ব্যাকআপ ফাইল পাওয়া গেছে!'}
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
            {formatBackupDate(backupDateISO) && (
              <div className="px-3 py-2 flex justify-between gap-2">
                <span className="text-[#687E76]">
                  {isEn ? 'Backup Date' : 'ব্যাকআপের সময়'}
                </span>
                <span className="font-mono text-[11px] font-semibold text-[#11221B]">
                  {formatBackupDate(backupDateISO)}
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
    </>
  );

  return (
    <div className="min-h-screen bg-[#F4F7F5] text-[#11221B] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-[460px] bg-white rounded-3xl border border-[#DCE6E1] shadow-sm overflow-hidden flex flex-col">
        {/* Top Bar with Language Switch */}
        <div className="px-5 pt-4 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0B533E] bg-[#E3F2EC] px-2.5 py-1 rounded-full">
            <ShieldCheck className="w-3.5 h-3.5" />
            {isEn ? 'Offline-First + Drive Backup' : 'অফলাইন-ফার্স্ট ও নিরাপদ'}
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            {onChangeThemeMode && (
              <ThemeModeToggle
                variant="segmented"
                value={themeMode}
                language={language}
                onChange={onChangeThemeMode}
              />
            )}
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
                : mode === 'google_restore'
                  ? isEn
                    ? 'Sign in with your Google account to find and restore your saved cloud backup.'
                    : 'আপনার Google অ্যাকাউন্ট দিয়ে সাইন-ইন করে আগের ক্লাউড ব্যাকআপ ফিরিয়ে আনুন।'
                  : isEn
                    ? 'Select your saved BatchFee backup file (.json or encrypted .bfbak.json) to restore your account.'
                    : 'আপনার সংরক্ষিত ব্যাকআপ ফাইল (.json বা এনক্রিপ্টেড .bfbak.json) নির্বাচন করলেই পুরাতন অ্যাকাউন্ট ফিরে পাবেন।'}
            </p>
          </div>
        </div>

        {/* Mode 1: Choice */}
        {mode === 'choice' && (
          <div className="px-5 pb-5 space-y-3">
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

            <button
              type="button"
              onClick={() => {
                clearRestoreSelection();
                setMode('google_restore');
              }}
              className="w-full p-4 rounded-2xl bg-[#F4F7F5] hover:bg-[#E3F2EC] border border-[#DCE6E1] text-[#11221B] text-left flex items-center justify-between gap-3 transition-colors cursor-pointer"
            >
              <div className="flex items-start gap-3 min-w-0">
                <span className="w-11 h-11 rounded-xl bg-white border border-[#DCE6E1] text-[#0F6B50] flex items-center justify-center shrink-0">
                  <Cloud className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm sm:text-base font-bold text-[#11221B]">
                    {isEn ? 'Restore with Google Drive' : 'Google Drive দিয়ে রিস্টোর করুন'}
                  </p>
                  <p className="text-[11px] sm:text-xs text-[#687E76] mt-0.5 leading-snug">
                    {isEn
                      ? 'Sign in with Google to bring back your previous cloud backup automatically.'
                      : 'আগের Google অ্যাকাউন্ট দিয়ে সাইন-ইন করলেই সংরক্ষিত সব তথ্য ফেরত পাবেন।'}
                  </p>
                </div>
              </div>
              <ArrowRight className="w-5 h-5 shrink-0 text-[#0B533E]" />
            </button>

            <button
              type="button"
              onClick={() => {
                clearRestoreSelection();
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
                    {isEn ? 'Restore from Backup File' : 'ব্যাকআপ ফাইল থেকে সচল করুন'}
                  </p>
                  <p className="text-[11px] sm:text-xs text-[#687E76] mt-0.5 leading-snug">
                    {isEn
                      ? 'Select your saved backup (.json / .bfbak.json) file from phone storage.'
                      : 'ফোন স্টোরেজের সংরক্ষিত (.json / .bfbak.json) ফাইল দিয়ে অ্যাকাউন্ট ফিরে পান।'}
                  </p>
                </div>
              </div>
              <ArrowRight className="w-5 h-5 shrink-0 text-[#0B533E]" />
            </button>
          </div>
        )}

        {/* Mode 2: Google Sign-In & Drive Restore */}
        {mode === 'google_restore' && (
          <div className="px-5 pb-5 space-y-3.5">
            {!googleToken ? (
              <div className="rounded-2xl bg-[#F4F7F5] border border-[#DCE6E1] p-4 space-y-3 text-center">
                <p className="text-xs text-[#445C53] leading-relaxed">
                  {isEn
                    ? 'Connect your Google account to securely look up backups saved inside BatchFee’s private Google Drive app space.'
                    : 'আপনার নিজস্ব Google Drive-এর গোপন অ্যাপ ফোল্ডারে সংরক্ষিত BatchFee ব্যাকআপ খুঁজতে সাইন-ইন করুন।'}
                </p>
                <GoogleSignInButton
                  fullWidth
                  loading={googleSigningIn}
                  label={isEn ? 'Sign in with Google' : 'Google দিয়ে সাইন-ইন করুন'}
                  onClick={() => void handleGoogleSignInRestore()}
                />
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="rounded-xl bg-[#E3F2EC]/60 border border-[#0F6B50]/25 px-3 py-2 flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-[#0B533E] truncate">
                    {googleEmail || (isEn ? 'Connected' : 'সংযুক্ত')}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleGoogleSignInRestore()}
                    className="text-[11px] font-bold text-[#0F6B50] hover:underline shrink-0 cursor-pointer"
                  >
                    {isEn ? 'Switch' : 'পরিবর্তন'}
                  </button>
                </div>

                {loadingDrive ? (
                  <div className="rounded-xl bg-[#F4F7F5] border border-[#DCE6E1] p-4 flex items-center justify-center gap-2 text-xs text-[#445C53]">
                    <Loader2 className="w-4 h-4 animate-spin text-[#0F6B50]" />
                    <span>
                      {isEn ? 'Searching Google Drive backups...' : 'Google Drive ব্যাকআপ খোঁজা হচ্ছে...'}
                    </span>
                  </div>
                ) : driveFiles.length === 0 ? (
                  <div className="rounded-xl bg-[#F4F7F5] border border-dashed border-[#B9CCC4] p-4 text-center text-xs text-[#687E76]">
                    {isEn
                      ? 'No BatchFee backup was found in this Google account.'
                      : 'এই Google অ্যাকাউন্টে কোনো BatchFee ব্যাকআপ পাওয়া যায়নি।'}
                  </div>
                ) : (
                  <div className="space-y-2 max-h-52 overflow-y-auto">
                    {driveFiles.map((file) => (
                      <button
                        key={file.id}
                        type="button"
                        disabled={reading}
                        onClick={() => void handlePickDriveFile(file)}
                        className="w-full p-3 rounded-xl bg-[#F4F7F5] hover:bg-[#E3F2EC] border border-[#DCE6E1] text-left flex items-center justify-between gap-2 cursor-pointer disabled:opacity-60"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#11221B] truncate">
                            {file.appProperties?.accountName || file.name}
                          </p>
                          <p className="text-[11px] text-[#687E76] tabular-nums">
                            {formatBackupDate(file.modifiedTime || file.createdTime) || '—'}
                            {file.appProperties?.studentsCount
                              ? ` · ${file.appProperties.studentsCount} ${isEn ? 'students' : 'শিক্ষার্থী'}`
                              : ''}
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#0F6B50] shrink-0" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {renderVerificationPreview()}

            <button
              type="button"
              onClick={() => {
                clearRestoreSelection();
                setMode('choice');
              }}
              className="w-full min-h-[40px] rounded-xl bg-[#F4F7F5] hover:bg-[#E7EFEC] border border-[#DCE6E1] text-[#445C53] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {isEn ? 'Back to Options' : 'পূর্বের অপশনে ফিরে যান'}
            </button>
          </div>
        )}

        {/* Mode 3: Local File Restore */}
        {mode === 'restore' && (
          <div className="px-5 pb-5 space-y-3.5">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,.bfbak,application/json,application/octet-stream"
              onChange={handleFileChange}
              className="hidden"
              aria-label={isEn ? 'Upload backup file' : 'ব্যাকআপ ফাইল আপলোড করুন'}
            />

            <button
              type="button"
              onClick={() => void handleSelectBackupClick()}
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
                      ? 'Verifying backup file...'
                      : 'ব্যাকআপ ফাইল যাচাই হচ্ছে...'
                    : selectedFileName
                      ? selectedFileName
                      : isEn
                        ? 'Tap to select backup file'
                        : 'ব্যাকআপ ফাইল নির্বাচন করতে ট্যাপ করুন'}
                </p>
                <p className="text-[11px] text-[#687E76] mt-0.5 inline-flex items-center gap-1">
                  <FolderOpen className="w-3.5 h-3.5" />
                  {isEn
                    ? 'Supports plain .json & encrypted .bfbak.json backups'
                    : 'সাধারণ .json ও পাসওয়ার্ড-সুরক্ষিত .bfbak.json উভয়ই সমর্থিত'}
                </p>
              </div>
            </button>

            {renderVerificationPreview()}

            <button
              type="button"
              onClick={() => {
                clearRestoreSelection();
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
              ? 'Local data stays on your device. Google Drive backup is optional and private.'
              : 'সকল ডেটা ডিভাইসে থাকে—Google Drive ব্যাকআপ সম্পূর্ণ ঐচ্ছিক ও ব্যক্তিগত।'}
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
