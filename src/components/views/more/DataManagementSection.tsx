import {
  AlertTriangle,
  CheckCircle2,
  DatabaseBackup,
  Download,
  Eye,
  EyeOff,
  FileJson,
  FolderOpen,
  HardDrive,
  History,
  KeyRound,
  Lock,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { APP_VERSION } from '../../../data/coachingData';
import type { AppData, AppLanguage } from '../../../types';
import {
  type BackupHistoryEntry,
  type InspectedBackupInfo,
  type SafetySnapshot,
  type VerifiedBackupResult,
  appendBackupHistory,
  createBackupPayload,
  decodeSafetySnapshot,
  formatFileSize,
  inspectBackupFile,
  loadBackupHistory,
  loadSafetySnapshot,
  removeBackupHistoryEntry,
  sanitizeBackupFilename,
  updateBackupHistoryStatus,
  verifyAndDecodeBackup,
} from '../../../utils/backupSystem';
import { getTodayISO } from '../../../utils/coachingLogic';
import {
  checkBackupEntryExists,
  isNativeAndroidBackupAvailable,
  openBackupFileWithNativePicker,
  saveBackupFileWithPicker,
} from '../../../utils/nativeBackupBridge';

interface DataManagementSectionProps {
  data: AppData;
  language: AppLanguage;
  activeTeacherId: string;
  accountName: string;
  onRestoreVerifiedData: (
    restored: AppData,
    meta: { backupCreatedAt?: string; isSafetyRollback?: boolean }
  ) => Promise<{ ok: boolean; error?: string }>;
  onMarkBackupDone: (iso: string) => void;
  onToast: (message: string) => void;
}

export function DataManagementSection({
  data,
  language,
  activeTeacherId,
  accountName,
  onRestoreVerifiedData,
  onMarkBackupDone,
  onToast,
}: DataManagementSectionProps) {
  const isEn = language === 'en';
  const isAndroidNative = isNativeAndroidBackupAvailable();
  const webFileInputRef = useRef<HTMLInputElement>(null);

  // Persistent state
  const [history, setHistory] = useState<BackupHistoryEntry[]>(() =>
    loadBackupHistory(activeTeacherId)
  );
  const [safetySnapshot, setSafetySnapshot] = useState<SafetySnapshot | null>(() =>
    loadSafetySnapshot(activeTeacherId)
  );
  const [checkingHistory, setCheckingHistory] = useState(false);

  // Export modal state
  const [exportOpen, setExportOpen] = useState(false);
  const [customFilename, setCustomFilename] = useState(() => `batchfee-backup-${getTodayISO()}`);
  const [enableEncryption, setEnableEncryption] = useState(false);
  const [exportPassword, setExportPassword] = useState('');
  const [exportConfirmPassword, setExportConfirmPassword] = useState('');
  const [showExportPwd, setShowExportPwd] = useState(false);
  const [exportBusy, setExportBusy] = useState(false);
  const [exportError, setExportError] = useState('');

  // Last export outcome banner
  const [lastOutcome, setLastOutcome] = useState<{
    filename: string;
    sizeBytes: number;
    createdAtISO: string;
    locationLabel: string;
    encrypted: boolean;
  } | null>(null);

  // Restore modal state
  const [restoreOpen, setRestoreOpen] = useState(false);
  const [restoreRaw, setRestoreRaw] = useState<string>('');
  const [restoreFileName, setRestoreFileName] = useState<string>('');
  const [restoreInfo, setRestoreInfo] = useState<InspectedBackupInfo | null>(null);
  const [restorePassword, setRestorePassword] = useState('');
  const [showRestorePwd, setShowRestorePwd] = useState(false);
  const [restoreResult, setRestoreResult] = useState<VerifiedBackupResult | null>(null);
  const [restoreBusy, setRestoreBusy] = useState(false);
  const [restoreError, setRestoreError] = useState('');

  // Safety rollback confirm modal
  const [rollbackConfirmOpen, setRollbackConfirmOpen] = useState(false);
  const [rollbackBusy, setRollbackBusy] = useState(false);

  useEffect(() => {
    setHistory(loadBackupHistory(activeTeacherId));
    setSafetySnapshot(loadSafetySnapshot(activeTeacherId));
  }, [activeTeacherId]);

  const formatDateTime = (iso?: string) => {
    if (!iso) return '—';
    try {
      const dt = new Date(iso);
      if (Number.isNaN(dt.getTime())) return iso;
      return dt.toLocaleString(isEn ? 'en-GB' : 'bn-BD', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  const previewFilename = sanitizeBackupFilename(
    customFilename,
    enableEncryption,
    getTodayISO()
  );

  const openExportModal = () => {
    setCustomFilename(`batchfee-backup-${getTodayISO()}`);
    setEnableEncryption(false);
    setExportPassword('');
    setExportConfirmPassword('');
    setShowExportPwd(false);
    setExportError('');
    setExportOpen(true);
  };

  const handleConfirmExport = async (e: React.FormEvent) => {
    e.preventDefault();
    setExportError('');

    if (enableEncryption) {
      if (exportPassword.trim().length < 4) {
        setExportError(
          isEn
            ? 'Please enter a password of at least 4 characters.'
            : 'কমপক্ষে ৪ অক্ষরের একটি পাসওয়ার্ড দিন।'
        );
        return;
      }
      if (exportPassword.trim() !== exportConfirmPassword.trim()) {
        setExportError(
          isEn
            ? 'Passwords do not match. Please re-enter carefully.'
            : 'দুইবার দেওয়া পাসওয়ার্ড মিলছে না। অনুগ্রহ করে আবার লিখুন।'
        );
        return;
      }
    }

    setExportBusy(true);
    try {
      const createdAtISO = new Date().toISOString();
      const built = await createBackupPayload({
        data,
        accountId: activeTeacherId,
        accountName,
        appVersion: APP_VERSION,
        password: enableEncryption ? exportPassword.trim() : undefined,
        createdAtISO,
      });

      const outcome = await saveBackupFileWithPicker({
        filename: previewFilename,
        content: built.serialized,
      });

      if (outcome.cancelled) {
        setExportBusy(false);
        return;
      }

      if (!outcome.saved) {
        const failEntry: BackupHistoryEntry = {
          id: `bk-${Date.now()}`,
          filename: outcome.filename,
          createdAtISO,
          sizeBytes: built.sizeBytes,
          encrypted: built.encrypted,
          locationLabel: isEn ? 'Save failed' : 'সংরক্ষণ ব্যর্থ',
          status: 'failed',
          accountId: activeTeacherId,
          appVersion: APP_VERSION,
          backupSchemaVersion: built.envelope.backupSchemaVersion,
          checksumShort: built.checksumSha256.slice(0, 12),
          recordsSummary: {
            students: built.envelope.integrityMetadata.studentsCount,
            batches: built.envelope.integrityMetadata.batchesCount,
            payments: built.envelope.integrityMetadata.paymentsCount,
          },
        };
        setHistory(appendBackupHistory(activeTeacherId, failEntry));
        setExportError(
          outcome.error ||
            (isEn
              ? 'Could not save the backup file to the selected location.'
              : 'নির্বাচিত ফোল্ডারে ব্যাকআপ ফাইল সংরক্ষণ করা যায়নি।')
        );
        setExportBusy(false);
        return;
      }

      const newEntry: BackupHistoryEntry = {
        id: `bk-${Date.now()}`,
        filename: outcome.filename,
        createdAtISO,
        sizeBytes: outcome.sizeBytes || built.sizeBytes,
        encrypted: built.encrypted,
        locationLabel: outcome.locationLabel || (isEn ? 'Selected Folder' : 'নির্বাচিত ফোল্ডার'),
        uri: outcome.uri,
        persistablePermission: outcome.persistablePermission,
        status: outcome.status,
        accountId: activeTeacherId,
        appVersion: APP_VERSION,
        backupSchemaVersion: built.envelope.backupSchemaVersion,
        checksumShort: built.checksumSha256.slice(0, 12),
        recordsSummary: {
          students: built.envelope.integrityMetadata.studentsCount,
          batches: built.envelope.integrityMetadata.batchesCount,
          payments: built.envelope.integrityMetadata.paymentsCount,
        },
        lastCheckedAtISO: createdAtISO,
      };

      const nextHistory = appendBackupHistory(activeTeacherId, newEntry);
      setHistory(nextHistory);
      setLastOutcome({
        filename: newEntry.filename,
        sizeBytes: newEntry.sizeBytes,
        createdAtISO: newEntry.createdAtISO,
        locationLabel: newEntry.locationLabel,
        encrypted: newEntry.encrypted,
      });
      onMarkBackupDone(createdAtISO);
      setExportOpen(false);
      onToast(
        isEn
          ? `Backup saved: ${newEntry.filename}`
          : `ব্যাকআপ সংরক্ষিত হয়েছে: ${newEntry.filename}`
      );
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : isEn
            ? 'Failed to create backup snapshot.'
            : 'ব্যাকআপ তৈরি করতে সমস্যা হয়েছে।'
      );
    } finally {
      setExportBusy(false);
    }
  };

  const resetRestoreState = () => {
    setRestoreRaw('');
    setRestoreFileName('');
    setRestoreInfo(null);
    setRestorePassword('');
    setShowRestorePwd(false);
    setRestoreResult(null);
    setRestoreError('');
    setRestoreOpen(false);
  };

  const processLoadedRawBackup = async (raw: string, filename: string) => {
    setRestoreError('');
    setRestoreResult(null);
    setRestorePassword('');
    setRestoreFileName(filename);
    setRestoreRaw(raw);

    const info = inspectBackupFile(raw);
    setRestoreInfo(info);
    setRestoreOpen(true);

    if (info.kind === 'invalid') {
      setRestoreError(
        (isEn ? info.errorMessageEn : info.errorMessageBn) ||
          (isEn ? 'Invalid backup file.' : 'ব্যাকআপ ফাইলটি সঠিক নয়।')
      );
      return;
    }

    if (info.kind === 'encrypted') {
      // Wait for user password before decrypting & verifying checksum
      return;
    }

    setRestoreBusy(true);
    try {
      const verified = await verifyAndDecodeBackup({
        raw,
        currentAccountId: activeTeacherId,
      });
      if (!verified.valid) {
        setRestoreError(
          (isEn ? verified.errorMessageEn : verified.errorMessageBn) ||
            (isEn ? 'Backup verification failed.' : 'ব্যাকআপ যাচাই ব্যর্থ হয়েছে।')
        );
      } else {
        setRestoreResult(verified);
      }
    } finally {
      setRestoreBusy(false);
    }
  };

  const handleTriggerRestorePicker = async () => {
    if (isAndroidNative) {
      const picked = await openBackupFileWithNativePicker();
      if (picked.cancelled) return;
      if (!picked.ok || typeof picked.content !== 'string') {
        onToast(
          picked.error ||
            (isEn ? 'Failed to open backup file.' : 'ব্যাকআপ ফাইল খুলতে সমস্যা হয়েছে।')
        );
        return;
      }
      await processLoadedRawBackup(picked.content, picked.filename || 'backup.json');
      return;
    }
    webFileInputRef.current?.click();
  };

  const handleWebFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      await processLoadedRawBackup(text, file.name);
    } catch {
      setRestoreFileName(file.name);
      setRestoreOpen(true);
      setRestoreError(
        isEn
          ? 'Could not read the selected file. Please try again.'
          : 'নির্বাচিত ফাইলটি পড়া যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।'
      );
    }
  };

  const handleUnlockEncryptedBackup = async (e: React.FormEvent) => {
    e.preventDefault();
    setRestoreError('');
    if (!restorePassword.trim()) {
      setRestoreError(
        isEn ? 'Please enter the backup password.' : 'অনুগ্রহ করে ব্যাকআপের পাসওয়ার্ড দিন।'
      );
      return;
    }
    setRestoreBusy(true);
    try {
      const verified = await verifyAndDecodeBackup({
        raw: restoreRaw,
        password: restorePassword.trim(),
        currentAccountId: activeTeacherId,
      });
      if (!verified.valid) {
        setRestoreError(
          (isEn ? verified.errorMessageEn : verified.errorMessageBn) ||
            (isEn ? 'Incorrect password or corrupted file.' : 'ভুল পাসওয়ার্ড বা ক্ষতিগ্রস্ত ফাইল।')
        );
        return;
      }
      setRestoreResult(verified);
    } finally {
      setRestoreBusy(false);
    }
  };

  const handleConfirmRestore = async () => {
    if (!restoreResult?.valid || !restoreResult.data) return;
    setRestoreBusy(true);
    setRestoreError('');
    try {
      const outcome = await onRestoreVerifiedData(restoreResult.data, {
        backupCreatedAt: restoreResult.createdAtISO,
      });
      if (!outcome.ok) {
        setRestoreError(
          outcome.error ||
            (isEn
              ? 'Restore failed. Your previous database has been safely preserved.'
              : 'রিস্টোর ব্যর্থ হয়েছে। আপনার পূর্বের সকল তথ্য নিরাপদে অক্ষত আছে।')
        );
        return;
      }
      setSafetySnapshot(loadSafetySnapshot(activeTeacherId));
      resetRestoreState();
      onToast(
        isEn
          ? 'Backup restored successfully. A safety snapshot was saved first.'
          : 'ব্যাকআপ সফলভাবে রিস্টোর হয়েছে। পূর্বের তথ্যের একটি Safety Snapshot রাখা হয়েছে।'
      );
    } finally {
      setRestoreBusy(false);
    }
  };

  const handleVerifyHistoryFiles = async () => {
    setCheckingHistory(true);
    try {
      let currentList = loadBackupHistory(activeTeacherId);
      const checkedAt = new Date().toISOString();
      for (const entry of currentList) {
        if (!entry.uri) continue;
        const result = await checkBackupEntryExists(entry);
        currentList = updateBackupHistoryStatus(activeTeacherId, entry.id, {
          status: result.status,
          sizeBytes: result.sizeBytes,
          locationLabel: result.locationLabel,
          lastCheckedAtISO: checkedAt,
        });
      }
      setHistory(currentList);
      onToast(
        isEn
          ? isAndroidNative
            ? 'Backup file locations verified.'
            : 'History updated (direct file existence check works inside the Android APK).'
          : isAndroidNative
            ? 'ব্যাকআপ ফাইলগুলোর অবস্থান যাচাই করা হয়েছে।'
            : 'ইতিহাস আপডেট হয়েছে (সরাসরি ফাইল অস্তিত্ব যাচাই Android APK-তে কাজ করে)।'
      );
    } finally {
      setCheckingHistory(false);
    }
  };

  const handleConfirmRollback = async () => {
    if (!safetySnapshot) return;
    setRollbackBusy(true);
    try {
      const decoded = await decodeSafetySnapshot(safetySnapshot);
      if (!decoded.ok || !decoded.data) {
        onToast(
          isEn
            ? 'Safety snapshot could not be read or failed integrity check.'
            : 'Safety Snapshot পড়া যায়নি বা অখণ্ডতা যাচাই ব্যর্থ হয়েছে।'
        );
        return;
      }
      const outcome = await onRestoreVerifiedData(decoded.data, {
        backupCreatedAt: safetySnapshot.createdAtISO,
        isSafetyRollback: true,
      });
      if (outcome.ok) {
        setRollbackConfirmOpen(false);
        onToast(
          isEn
            ? 'Previous data restored from Safety Snapshot.'
            : 'Safety Snapshot থেকে পূর্বের তথ্য ফিরিয়ে আনা হয়েছে।'
        );
      } else {
        onToast(
          outcome.error ||
            (isEn ? 'Rollback failed.' : 'পূর্বের তথ্যে ফেরা সম্ভব হয়নি।')
        );
      }
    } finally {
      setRollbackBusy(false);
    }
  };

  const statusBadge = (status: BackupHistoryEntry['status']) => {
    switch (status) {
      case 'available':
        return {
          label: isEn ? 'Available' : 'বিদ্যমান',
          cls: 'bg-[#E3F2EC] text-[#0B533E] border-[#0F6B50]/25',
        };
      case 'missing':
        return {
          label: isEn ? 'Missing / Moved' : 'মুছে ফেলা / সরানো',
          cls: 'bg-[#FEECEC] text-[#B91C1C] border-[#F5C6C6]',
        };
      case 'downloaded':
        return {
          label: isEn ? 'Downloaded' : 'ডাউনলোড হয়েছে',
          cls: 'bg-[#E0E7FF] text-[#3730A3] border-[#3730A3]/20',
        };
      case 'failed':
        return {
          label: isEn ? 'Failed' : 'ব্যর্থ',
          cls: 'bg-[#FEECEC] text-[#B91C1C] border-[#F5C6C6]',
        };
      default:
        return {
          label: isEn ? 'Saved' : 'সংরক্ষিত',
          cls: 'bg-[#F4F7F5] text-[#445C53] border-[#DCE6E1]',
        };
    }
  };

  return (
    <section
      id="data-management-section"
      className="bg-white rounded-2xl border border-[#DCE6E1] p-4 sm:p-5 space-y-4 scroll-mt-20"
      data-no-i18n="true"
    >
      {/* Hidden Web File Input Fallback */}
      <input
        ref={webFileInputRef}
        type="file"
        accept=".json,.bfbak,application/json,application/octet-stream"
        onChange={handleWebFileSelected}
        className="hidden"
        aria-label={isEn ? 'Select backup file' : 'ব্যাকআপ ফাইল নির্বাচন করুন'}
      />

      {/* Section Header */}
      <div className="flex items-start gap-3">
        <span className="w-10 h-10 rounded-xl bg-[#E3F2EC] text-[#0B533E] flex items-center justify-center shrink-0">
          <DatabaseBackup className="w-5 h-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm sm:text-base font-bold text-[#11221B]">
            {isEn
              ? 'Local Backup & Data Management'
              : 'লোকাল ব্যাকআপ ও ডেটা ব্যবস্থাপনা'}
          </h3>
          <p className="text-xs text-[#687E76] mt-0.5 leading-relaxed">
            {isEn
              ? 'Full offline backup & restore system with versioned snapshots, integrity checksums, custom save folder selection, and optional AES-256 encryption.'
              : 'সম্পূর্ণ অফলাইন ব্যাকআপ ও রিস্টোর ব্যবস্থা — নিজস্ব ফোল্ডার নির্বাচন, Integrity Checksum, Safety Snapshot এবং ঐচ্ছিক পাসওয়ার্ড এনক্রিপশনসহ।'}
          </p>
        </div>
      </div>

      {/* Important Android Uninstall Warning */}
      <div className="rounded-xl bg-[#FEF3E2] border border-[#B45309]/30 p-3 flex items-start gap-2.5 text-xs text-[#92400E]">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          {isEn
            ? 'Uninstalling this app removes its internal local storage. Save regular backups to a folder of your choice (Downloads, Documents, SD Card, or a custom folder) so you can always restore your data later.'
            : 'অ্যাপটি Uninstall করলে ফোনের নিজস্ব Local Storage মুছে যাবে। তাই নিয়মিত আপনার পছন্দের ফোল্ডারে (Downloads, Documents, SD Card বা নিজস্ব ফোল্ডার) আলাদা ব্যাকআপ সংরক্ষণ করুন।'}
        </p>
      </div>

      {/* Primary Action Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={openExportModal}
          className="min-h-[46px] px-4 rounded-xl bg-[#0F6B50] hover:bg-[#0B533E] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Download className="w-4 h-4 shrink-0" />
          {isEn ? 'Backup Now' : 'এখনই ব্যাকআপ নিন'}
        </button>
        <button
          type="button"
          onClick={() => void handleTriggerRestorePicker()}
          className="min-h-[46px] px-4 rounded-xl bg-[#EAF2EE] hover:bg-[#DCE6E1] text-[#11221B] border border-[#DCE6E1] text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Upload className="w-4 h-4 shrink-0 text-[#0F6B50]" />
          {isEn ? 'Restore Backup' : 'ব্যাকআপ রিস্টোর করুন'}
        </button>
      </div>

      {/* Quick Last-Backup Summary */}
      {(() => {
        const latestSaved =
          lastOutcome ||
          history.find((h) => h.status !== 'failed') ||
          null;
        if (!latestSaved && !data.settings.lastBackupAt) return null;
        return (
          <div className="rounded-xl bg-[#F4F7F5] border border-[#DCE6E1] p-3 text-xs space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-[#11221B] inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#0F6B50]" />
                {isEn ? 'Latest Saved Backup' : 'সর্বশেষ সংরক্ষিত ব্যাকআপ'}
              </span>
              {latestSaved?.encrypted && (
                <span className="px-2 py-0.5 rounded-md bg-[#E3F2EC] text-[#0B533E] text-[10px] font-bold inline-flex items-center gap-1">
                  <Lock className="w-3 h-3" />
                  {isEn ? 'Encrypted' : 'এনক্রিপ্টেড'}
                </span>
              )}
            </div>
            {latestSaved ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px] text-[#445C53] pt-0.5">
                <p className="truncate">
                  <strong>{isEn ? 'File:' : 'ফাইল:'}</strong>{' '}
                  <span className="font-mono">{latestSaved.filename}</span>
                </p>
                <p>
                  <strong>{isEn ? 'Size:' : 'আকার:'}</strong>{' '}
                  <span className="font-mono">{formatFileSize(latestSaved.sizeBytes)}</span>
                </p>
                <p>
                  <strong>{isEn ? 'Saved:' : 'সময়:'}</strong>{' '}
                  {formatDateTime(latestSaved.createdAtISO)}
                </p>
                <p className="truncate">
                  <strong>{isEn ? 'Location:' : 'অবস্থান:'}</strong> {latestSaved.locationLabel}
                </p>
              </div>
            ) : (
              <p className="text-[11px] text-[#687E76] font-mono">
                {formatDateTime(data.settings.lastBackupAt)}
              </p>
            )}
          </div>
        );
      })()}

      {/* Automatic Safety Snapshot Card */}
      {safetySnapshot && (
        <div className="rounded-xl bg-[#E3F2EC]/60 border border-[#0F6B50]/25 p-3 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 space-y-0.5">
            <p className="text-xs font-bold text-[#0B533E] inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              {isEn ? 'Safety Snapshot Available' : 'Safety Snapshot সংরক্ষিত আছে'}
            </p>
            <p className="text-[11px] text-[#445C53]">
              {isEn
                ? `Saved ${formatDateTime(safetySnapshot.createdAtISO)} · ${safetySnapshot.recordsSummary.students} students, ${safetySnapshot.recordsSummary.batches} batches, ${safetySnapshot.recordsSummary.payments} payments`
                : `সময়: ${formatDateTime(safetySnapshot.createdAtISO)} · ${safetySnapshot.recordsSummary.students} শিক্ষার্থী, ${safetySnapshot.recordsSummary.batches} ব্যাচ, ${safetySnapshot.recordsSummary.payments} পেমেন্ট`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setRollbackConfirmOpen(true)}
            className="min-h-[36px] px-3 rounded-xl bg-white border border-[#0F6B50]/30 text-[#0B533E] hover:bg-[#EAF2EE] text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {isEn ? 'Restore Previous Data' : 'পূর্বের তথ্য ফেরান'}
          </button>
        </div>
      )}

      {/* Backup History Section */}
      <div className="pt-2 border-t border-[#EAF2EE] space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-bold text-[#11221B] inline-flex items-center gap-1.5">
            <History className="w-4 h-4 text-[#0F6B50]" />
            {isEn ? `Backup History (${history.length})` : `ব্যাকআপ ইতিহাস (${history.length})`}
          </p>
          {history.length > 0 && (
            <button
              type="button"
              disabled={checkingHistory}
              onClick={() => void handleVerifyHistoryFiles()}
              className="px-2.5 py-1 rounded-lg bg-[#F4F7F5] hover:bg-[#EAF2EE] border border-[#DCE6E1] text-[11px] font-bold text-[#445C53] inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3 h-3 ${checkingHistory ? 'animate-spin' : ''}`} />
              {isEn ? 'Verify Files' : 'অবস্থান যাচাই'}
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <div className="rounded-xl bg-[#F4F7F5] border border-dashed border-[#DCE6E1] p-4 text-center text-xs text-[#687E76]">
            {isEn
              ? 'No backups recorded yet. Tap "Backup Now" to save a versioned backup to your chosen folder.'
              : 'এখনো কোনো ব্যাকআপ ইতিহাস নেই। পছন্দের ফোল্ডারে প্রথম ব্যাকআপ সংরক্ষণ করতে "এখনই ব্যাকআপ নিন" বাটনে ট্যাপ করুন।'}
          </div>
        ) : (
          <ul className="space-y-2 max-h-64 overflow-y-auto pr-0.5">
            {history.map((entry) => {
              const badge = statusBadge(entry.status);
              return (
                <li
                  key={entry.id}
                  className="rounded-xl bg-[#F8FBFA] border border-[#DCE6E1] p-3 flex items-start justify-between gap-2.5"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <FileJson className="w-3.5 h-3.5 text-[#0F6B50] shrink-0" />
                      <span className="text-xs font-bold text-[#11221B] font-mono truncate max-w-full sm:max-w-[380px]">
                        {entry.filename}
                      </span>
                      {entry.encrypted && (
                        <span className="px-1.5 py-0.5 rounded bg-[#E3F2EC] text-[#0B533E] text-[10px] font-bold inline-flex items-center gap-0.5">
                          <Lock className="w-2.5 h-2.5" />
                          AES
                        </span>
                      )}
                      <span
                        className={`px-1.5 py-0.5 rounded border text-[10px] font-bold ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-[#687E76]">
                      <span>{formatDateTime(entry.createdAtISO)}</span>
                      <span className="font-mono">{formatFileSize(entry.sizeBytes)}</span>
                      <span className="inline-flex items-center gap-1">
                        <FolderOpen className="w-3 h-3 shrink-0" />
                        {entry.locationLabel}
                      </span>
                    </div>
                    <p className="text-[10px] text-[#687E76] tabular-nums">
                      {isEn
                        ? `${entry.recordsSummary.students} students · ${entry.recordsSummary.batches} batches · ${entry.recordsSummary.payments} payments · v${entry.backupSchemaVersion}`
                        : `${entry.recordsSummary.students} শিক্ষার্থী · ${entry.recordsSummary.batches} ব্যাচ · ${entry.recordsSummary.payments} পেমেন্ট · v${entry.backupSchemaVersion}`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setHistory(removeBackupHistoryEntry(activeTeacherId, entry.id))}
                    aria-label={isEn ? 'Remove history entry' : 'ইতিহাস থেকে সরান'}
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-[#687E76] hover:bg-[#FEECEC] hover:text-[#B91C1C] shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Platform Info Footer */}
      <div className="rounded-xl bg-[#F4F7F5] border border-[#DCE6E1] px-3 py-2 flex items-center gap-2 text-[11px] text-[#445C53]">
        <HardDrive className="w-3.5 h-3.5 text-[#0F6B50] shrink-0" />
        <span>
          {isAndroidNative
            ? isEn
              ? 'Android File Picker active: supports Internal Storage, Downloads, Documents, SD Card, and custom folders offline.'
              : 'Android File Picker সক্রিয়: Internal Storage, Downloads, Documents, SD Card ও নতুন ফোল্ডারে অফলাইনে সেভ করা যাবে।'
            : isEn
              ? 'Web mode: uses folder save picker when supported by your browser, or downloads directly offline. Full SAF & SD Card access activates automatically inside the Android APK.'
              : 'ওয়েব মোড: ব্রাউজার সমর্থন করলে ফোল্ডার পিকার, অন্যথায় সরাসরি ডাউনলোড হবে। পূর্ণ Android SAF ও SD Card সুবিধা Android APK-তে স্বয়ংক্রিয়ভাবে চালু থাকে।'}
        </span>
      </div>

      {/* ====================== EXPORT BACKUP MODAL ====================== */}
      {exportOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#11221B]/50 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={isEn ? 'Create Local Backup' : 'লোকাল ব্যাকআপ তৈরি করুন'}
        >
          <form
            onSubmit={(e) => void handleConfirmExport(e)}
            className="w-full sm:max-w-md max-h-[92dvh] flex flex-col bg-white rounded-t-3xl sm:rounded-2xl border border-[#DCE6E1] shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-[#EAF2EE] flex items-center justify-between">
              <h3 className="text-base font-bold text-[#11221B] inline-flex items-center gap-2">
                <Download className="w-4 h-4 text-[#0F6B50]" />
                {isEn ? 'Create Manual Backup' : 'ম্যানুয়াল ব্যাকআপ তৈরি করুন'}
              </h3>
              <button
                type="button"
                onClick={() => setExportOpen(false)}
                aria-label={isEn ? 'Close' : 'বন্ধ করুন'}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#687E76] hover:bg-[#EAF2EE] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {/* Live Snapshot Count Summary */}
              <div className="rounded-xl bg-[#F4F7F5] border border-[#DCE6E1] p-3 grid grid-cols-3 gap-2 text-center text-xs">
                <div>
                  <p className="text-[10px] text-[#687E76]">{isEn ? 'Students' : 'শিক্ষার্থী'}</p>
                  <p className="font-bold text-[#11221B] tabular-nums">{data.students.length}</p>
                </div>
                <div>
                  <p className="text-[10px] text-[#687E76]">{isEn ? 'Batches' : 'ব্যাচ'}</p>
                  <p className="font-bold text-[#11221B] tabular-nums">{data.batches.length}</p>
                </div>
                <div>
                  <p className="text-[10px] text-[#687E76]">{isEn ? 'Payments' : 'পেমেন্ট'}</p>
                  <p className="font-bold text-[#11221B] tabular-nums">{data.payments.length}</p>
                </div>
              </div>

              {/* Custom Filename */}
              <div className="space-y-1">
                <label htmlFor="bk-filename" className="text-xs font-bold text-[#11221B]">
                  {isEn ? 'Backup Filename' : 'ব্যাকআপ ফাইলের নাম'}
                </label>
                <input
                  id="bk-filename"
                  type="text"
                  value={customFilename}
                  onChange={(e) => setCustomFilename(e.target.value)}
                  placeholder="batchfee-backup-2026-12-21"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm font-mono outline-none focus:border-[#0F6B50]"
                />
                <p className="text-[11px] text-[#687E76]">
                  {isEn ? 'Will be saved as:' : 'সংরক্ষিত ফাইলের নাম:'}{' '}
                  <strong className="font-mono text-[#11221B]">{previewFilename}</strong>
                </p>
              </div>

              {/* Optional Password Encryption */}
              <div className="rounded-xl border border-[#DCE6E1] p-3.5 space-y-3 bg-[#F8FBFA]">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enableEncryption}
                    onChange={(e) => {
                      setEnableEncryption(e.target.checked);
                      setExportError('');
                    }}
                    className="mt-0.5 h-4 w-4 accent-[#0F6B50]"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#11221B] inline-flex items-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5 text-[#0F6B50]" />
                      {isEn
                        ? 'Protect Backup with Password (AES-256 Encryption)'
                        : 'পাসওয়ার্ড দিয়ে ব্যাকআপ এনক্রিপ্ট করুন (ঐচ্ছিক)'}
                    </p>
                    <p className="text-[11px] text-[#687E76] mt-0.5">
                      {isEn
                        ? 'Recommended if storing backups on shared folders or external SD Cards.'
                        : 'নিরাপত্তার জন্য ব্যাকআপটি এনক্রিপ্ট করে সংরক্ষণ করতে পারেন।'}
                    </p>
                  </div>
                </label>

                {enableEncryption && (
                  <div className="space-y-2.5 pt-1">
                    <div className="rounded-lg bg-[#FEF3E2] border border-[#B45309]/30 px-3 py-2 text-[11px] text-[#92400E] flex items-start gap-2">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>
                        {isEn
                          ? 'Warning: If you lose this password, the encrypted backup CANNOT be recovered. Write it down safely.'
                          : 'সতর্কতা: পাসওয়ার্ড ভুলে গেলে বা হারালে এই এনক্রিপ্টেড ব্যাকআপ পুনরুদ্ধার করা সম্ভব হবে না। নিরাপদে সংরক্ষণ করুন।'}
                      </span>
                    </div>
                    <div className="relative">
                      <input
                        type={showExportPwd ? 'text' : 'password'}
                        value={exportPassword}
                        onChange={(e) => setExportPassword(e.target.value)}
                        placeholder={isEn ? 'Enter backup password (min 4 chars)' : 'ব্যাকআপ পাসওয়ার্ড (কমপক্ষে ৪ অক্ষর)'}
                        aria-label={isEn ? 'Backup password' : 'ব্যাকআপ পাসওয়ার্ড'}
                        className="w-full px-3 py-2.5 pr-10 rounded-xl border border-[#DCE6E1] text-sm outline-none focus:border-[#0F6B50]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowExportPwd((v) => !v)}
                        aria-label={showExportPwd ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#687E76] cursor-pointer"
                      >
                        {showExportPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    <input
                      type={showExportPwd ? 'text' : 'password'}
                      value={exportConfirmPassword}
                      onChange={(e) => setExportConfirmPassword(e.target.value)}
                      placeholder={isEn ? 'Confirm backup password' : 'পাসওয়ার্ড আবার লিখুন'}
                      aria-label={isEn ? 'Confirm backup password' : 'পাসওয়ার্ড নিশ্চিত করুন'}
                      className="w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm outline-none focus:border-[#0F6B50]"
                    />
                  </div>
                )}
              </div>

              {exportError && (
                <div className="rounded-xl bg-[#FEECEC] border border-[#F5C6C6] px-3 py-2 text-xs font-semibold text-[#B91C1C]">
                  {exportError}
                </div>
              )}
            </div>

            <div className="p-4 border-t border-[#EAF2EE] grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setExportOpen(false)}
                className="min-h-[44px] rounded-xl bg-[#EAF2EE] text-[#11221B] text-sm font-semibold cursor-pointer"
              >
                {isEn ? 'Cancel' : 'বাতিল'}
              </button>
              <button
                type="submit"
                disabled={exportBusy}
                className="min-h-[44px] rounded-xl bg-[#0F6B50] hover:bg-[#0B533E] text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <FolderOpen className="w-4 h-4" />
                {exportBusy
                  ? isEn
                    ? 'Saving...'
                    : 'সংরক্ষণ হচ্ছে...'
                  : isEn
                    ? 'Choose Folder & Save'
                    : 'ফোল্ডার বেছে সেভ করুন'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ====================== RESTORE VERIFICATION MODAL ====================== */}
      {restoreOpen && (
        <div
          className="fixed inset-0 z-[75] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#11221B]/50 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={isEn ? 'Verify & Restore Backup' : 'ব্যাকআপ যাচাই ও রিস্টোর'}
        >
          <div className="w-full sm:max-w-md max-h-[92dvh] flex flex-col bg-white rounded-t-3xl sm:rounded-2xl border border-[#DCE6E1] shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#EAF2EE] flex items-center justify-between">
              <h3 className="text-base font-bold text-[#11221B] inline-flex items-center gap-2">
                <Upload className="w-4 h-4 text-[#0F6B50]" />
                {isEn ? 'Verify & Restore Backup' : 'ব্যাকআপ যাচাই ও রিস্টোর'}
              </h3>
              <button
                type="button"
                onClick={resetRestoreState}
                aria-label={isEn ? 'Close' : 'বন্ধ করুন'}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#687E76] hover:bg-[#EAF2EE] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3.5">
              <div className="rounded-xl bg-[#F4F7F5] border border-[#DCE6E1] px-3 py-2 text-xs flex items-center gap-2">
                <FileJson className="w-4 h-4 text-[#0F6B50] shrink-0" />
                <span className="font-mono font-bold text-[#11221B] truncate">
                  {restoreFileName}
                </span>
              </div>

              {/* Password Prompt when Encrypted and Not Yet Verified */}
              {restoreInfo?.kind === 'encrypted' && !restoreResult && (
                <form onSubmit={(e) => void handleUnlockEncryptedBackup(e)} className="space-y-3">
                  <div className="rounded-xl bg-[#E3F2EC]/60 border border-[#0F6B50]/25 p-3 text-xs text-[#0B533E] flex items-start gap-2">
                    <Lock className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">
                        {isEn ? 'Password-Protected Backup' : 'পাসওয়ার্ড-সুরক্ষিত ব্যাকআপ'}
                      </p>
                      <p className="text-[11px] mt-0.5">
                        {isEn
                          ? 'Enter the password used when creating this backup to decrypt and verify integrity.'
                          : 'ফাইলটি আনলক ও যাচাই করতে ব্যাকআপ নেওয়ার সময় ব্যবহৃত পাসওয়ার্ডটি দিন।'}
                      </p>
                    </div>
                  </div>

                  <div className="relative">
                    <input
                      type={showRestorePwd ? 'text' : 'password'}
                      value={restorePassword}
                      onChange={(e) => setRestorePassword(e.target.value)}
                      placeholder={isEn ? 'Enter backup password' : 'ব্যাকআপ পাসওয়ার্ড লিখুন'}
                      aria-label={isEn ? 'Enter backup password' : 'ব্যাকআপ পাসওয়ার্ড লিখুন'}
                      autoFocus
                      className="w-full px-3 py-2.5 pr-10 rounded-xl border border-[#DCE6E1] text-sm outline-none focus:border-[#0F6B50]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowRestorePwd((v) => !v)}
                      aria-label={showRestorePwd ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#687E76] cursor-pointer"
                    >
                      {showRestorePwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={restoreBusy}
                    className="w-full min-h-[42px] rounded-xl bg-[#0F6B50] text-white text-sm font-bold cursor-pointer disabled:opacity-60"
                  >
                    {restoreBusy
                      ? isEn
                        ? 'Decrypting & Verifying...'
                        : 'আনলক ও যাচাই হচ্ছে...'
                      : isEn
                        ? 'Unlock & Verify Backup'
                        : 'আনলক ও যাচাই করুন'}
                  </button>
                </form>
              )}

              {restoreError && (
                <div className="rounded-xl bg-[#FEECEC] border border-[#F5C6C6] px-3 py-2.5 text-xs font-semibold text-[#B91C1C] flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{restoreError}</span>
                </div>
              )}

              {/* Verified Preview Details */}
              {restoreResult?.valid && restoreResult.data && (
                <div className="space-y-3">
                  <div className="rounded-xl bg-[#E3F2EC]/70 border border-[#0F6B50]/30 p-3 flex items-start gap-2 text-xs text-[#0B533E]">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">
                        {restoreResult.checksumVerified
                          ? isEn
                            ? 'Backup Integrity & Checksum Verified'
                            : 'ব্যাকআপের অখণ্ডতা ও Checksum যাচাই সফল'
                          : isEn
                            ? 'Legacy Backup Format Verified'
                            : 'পুরোনো সংস্করণের ব্যাকআপ ফাইল যাচাই সফল'}
                      </p>
                      {restoreResult.duplicatesRemoved > 0 && (
                        <p className="text-[11px] mt-0.5">
                          {isEn
                            ? `${restoreResult.duplicatesRemoved} duplicate records automatically prevented.`
                            : `${restoreResult.duplicatesRemoved}টি ডুপ্লিকেট রেকর্ড স্বয়ংক্রিয়ভাবে বাদ দেওয়া হয়েছে।`}
                        </p>
                      )}
                    </div>
                  </div>

                  {restoreResult.accountCompatibility === 'different' && (
                    <div className="rounded-xl bg-[#FEF3E2] border border-[#B45309]/30 p-3 text-xs text-[#92400E] flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>
                        {isEn
                          ? `This backup appears to be from a different account (${restoreResult.accountName || restoreResult.accountId}). Confirm only if you intend to replace the current account's data.`
                          : `এই ব্যাকআপটি ভিন্ন অ্যাকাউন্ট (${restoreResult.accountName || restoreResult.accountId}) থেকে নেওয়া হয়েছে। নিশ্চিত হয়েই কেবল রিস্টোর করুন।`}
                      </span>
                    </div>
                  )}

                  <div className="rounded-xl bg-[#F8FBFA] border border-[#DCE6E1] divide-y divide-[#EAF2EE] text-xs">
                    <div className="px-3 py-2 flex justify-between gap-2">
                      <span className="text-[#687E76]">{isEn ? 'Institution' : 'প্রতিষ্ঠান'}</span>
                      <span className="font-bold text-[#11221B] truncate">
                        {restoreResult.data.settings.centerName || 'BatchFee'}
                      </span>
                    </div>
                    <div className="px-3 py-2 flex justify-between gap-2">
                      <span className="text-[#687E76]">{isEn ? 'Teacher' : 'শিক্ষক'}</span>
                      <span className="font-bold text-[#11221B] truncate">
                        {restoreResult.data.settings.directorName || '—'}
                      </span>
                    </div>
                    <div className="px-3 py-2 flex justify-between gap-2">
                      <span className="text-[#687E76]">{isEn ? 'Backup Date' : 'ব্যাকআপের সময়'}</span>
                      <span className="font-mono text-[11px] font-semibold text-[#11221B]">
                        {formatDateTime(restoreResult.createdAtISO)}
                      </span>
                    </div>
                    <div className="px-3 py-2 flex justify-between gap-2">
                      <span className="text-[#687E76]">{isEn ? 'Schema / Format' : 'ফরম্যাট / সংস্করণ'}</span>
                      <span className="font-semibold text-[#11221B]">
                        {restoreResult.kind === 'legacy'
                          ? isEn
                            ? 'Legacy JSON'
                            : 'পুরোনো JSON'
                          : `v${restoreResult.backupSchemaVersion}${restoreResult.encrypted ? ' · AES-256' : ''}`}
                      </span>
                    </div>
                    <div className="px-3 py-2 flex justify-between gap-2">
                      <span className="text-[#687E76]">{isEn ? 'Records' : 'মোট তথ্য'}</span>
                      <span className="font-bold text-[#11221B] tabular-nums">
                        {isEn
                          ? `${restoreResult.data.students.length} students · ${restoreResult.data.batches.length} batches · ${restoreResult.data.payments.length} payments`
                          : `${restoreResult.data.students.length} শিক্ষার্থী · ${restoreResult.data.batches.length} ব্যাচ · ${restoreResult.data.payments.length} পেমেন্ট`}
                      </span>
                    </div>
                  </div>

                  <p className="text-[11px] text-[#445C53] leading-relaxed">
                    {isEn
                      ? 'Before replacing your current data, BatchFee will automatically save a verified Safety Snapshot so you can roll back if needed.'
                      : 'বর্তমান তথ্য পরিবর্তনের আগে BatchFee স্বয়ংক্রিয়ভাবে একটি Safety Snapshot সংরক্ষণ করবে, যাতে প্রয়োজনে আগের অবস্থায় ফিরে যাওয়া যায়।'}
                  </p>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-[#EAF2EE] grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={resetRestoreState}
                className="min-h-[44px] rounded-xl bg-[#EAF2EE] text-[#11221B] text-sm font-semibold cursor-pointer"
              >
                {isEn ? 'Cancel' : 'বাতিল'}
              </button>
              <button
                type="button"
                disabled={!restoreResult?.valid || restoreBusy}
                onClick={() => void handleConfirmRestore()}
                className="min-h-[44px] rounded-xl bg-[#0F6B50] hover:bg-[#0B533E] text-white text-sm font-bold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {restoreBusy
                  ? isEn
                    ? 'Restoring...'
                    : 'রিস্টোর হচ্ছে...'
                  : isEn
                    ? 'Confirm Restore'
                    : 'রিস্টোর নিশ্চিত করুন'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================== SAFETY ROLLBACK CONFIRM MODAL ====================== */}
      {rollbackConfirmOpen && safetySnapshot && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={isEn ? 'Restore Previous Data' : 'পূর্বের তথ্য ফেরান'}
        >
          <div className="w-full max-w-sm rounded-2xl bg-white border border-[#DCE6E1] p-5 shadow-2xl space-y-3.5">
            <h3 className="text-base font-bold text-[#11221B]">
              {isEn ? 'Restore Safety Snapshot?' : 'Safety Snapshot ফিরিয়ে আনবেন?'}
            </h3>
            <p className="text-xs text-[#687E76] leading-relaxed">
              {isEn
                ? `This will roll back your database to the snapshot saved on ${formatDateTime(safetySnapshot.createdAtISO)} (${safetySnapshot.recordsSummary.students} students, ${safetySnapshot.recordsSummary.batches} batches, ${safetySnapshot.recordsSummary.payments} payments).`
                : `এটি আপনার ডাটাবেজকে ${formatDateTime(safetySnapshot.createdAtISO)} তারিখের Snapshot-এ ফিরিয়ে নেবে (${safetySnapshot.recordsSummary.students} শিক্ষার্থী, ${safetySnapshot.recordsSummary.batches} ব্যাচ, ${safetySnapshot.recordsSummary.payments} পেমেন্ট)।`}
            </p>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setRollbackConfirmOpen(false)}
                className="min-h-[42px] rounded-xl bg-[#EAF2EE] text-[#11221B] text-xs font-bold cursor-pointer"
              >
                {isEn ? 'Cancel' : 'বাতিল'}
              </button>
              <button
                type="button"
                disabled={rollbackBusy}
                onClick={() => void handleConfirmRollback()}
                className="min-h-[42px] rounded-xl bg-[#0F6B50] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {isEn ? 'Rollback Now' : 'এখনই ফেরান'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
