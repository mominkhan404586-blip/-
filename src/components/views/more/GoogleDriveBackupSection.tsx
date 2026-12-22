import type { User } from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  CloudDownload,
  CloudOff,
  CloudUpload,
  Loader2,
  Lock,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { APP_VERSION } from '../../../data/coachingData';
import type { AppData, AppLanguage } from '../../../types';
import {
  createBackupPayload,
  inspectBackupFile,
  verifyAndDecodeBackup,
} from '../../../utils/backupSystem';
import {
  clearGoogleDriveAccessToken,
  initGoogleDriveAuth,
  signInWithGoogleForDrive,
  signOutGoogleDrive,
} from '../../../utils/googleAuth';
import {
  DriveAuthExpiredError,
  buildDriveBackupFilename,
  deleteDriveBackup,
  downloadDriveBackup,
  listDriveBackups,
  loadLocalCloudBackupMeta,
  saveLocalCloudBackupMeta,
  updateDriveBackup,
  uploadNewDriveBackup,
  type DriveBackupFile,
  type LocalCloudBackupMeta,
} from '../../../utils/googleDriveBackup';
import { GoogleSignInButton } from '../../common/GoogleSignInButton';

interface GoogleDriveBackupSectionProps {
  data: AppData;
  language?: AppLanguage;
  activeTeacherId: string;
  accountName: string;
  onRestoreVerifiedData: (
    restored: AppData,
    meta: { backupCreatedAt?: string; isSafetyRollback?: boolean }
  ) => Promise<{ ok: boolean; error?: string }>;
  onMarkBackupDone: (iso?: string) => void;
  onToast: (message: string) => void;
}

interface PendingRestorePreview {
  file: DriveBackupFile;
  rawContent: string;
  encrypted: boolean;
  decoded?: AppData;
  checksumVerified?: boolean;
  backupDateISO?: string;
}

function formatSize(bytes?: number): string {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDateTime(iso: string | undefined, isEn: boolean): string {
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
}

export function GoogleDriveBackupSection({
  data,
  language = 'bn',
  activeTeacherId,
  accountName,
  onRestoreVerifiedData,
  onMarkBackupDone,
  onToast,
}: GoogleDriveBackupSectionProps) {
  const isEn = language === 'en';

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [needsReconnect, setNeedsReconnect] = useState(false);

  const [signingIn, setSigningIn] = useState(false);
  const [loadingList, setLoadingList] = useState(false);
  const [busyAction, setBusyAction] = useState<'upload' | 'restore' | 'delete' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [driveFiles, setDriveFiles] = useState<DriveBackupFile[]>([]);
  const [localMeta, setLocalMeta] = useState<LocalCloudBackupMeta>(() =>
    loadLocalCloudBackupMeta(activeTeacherId)
  );

  // Explicit confirmation modals (no silent overwrites or deletes)
  const [uploadConfirmOpen, setUploadConfirmOpen] = useState(false);
  const [uploadPassword, setUploadPassword] = useState('');
  const [uploadEncrypt, setUploadEncrypt] = useState(false);

  const [restorePreview, setRestorePreview] = useState<PendingRestorePreview | null>(null);
  const [restorePassword, setRestorePassword] = useState('');
  const [restoreError, setRestoreError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<DriveBackupFile | null>(null);

  useEffect(() => {
    setLocalMeta(loadLocalCloudBackupMeta(activeTeacherId));
  }, [activeTeacherId]);

  const fetchBackups = useCallback(
    async (token: string) => {
      setLoadingList(true);
      setErrorMsg(null);
      try {
        const files = await listDriveBackups(token);
        setDriveFiles(files);
      } catch (err) {
        if (err instanceof DriveAuthExpiredError) {
          clearGoogleDriveAccessToken();
          setAccessToken(null);
          setNeedsReconnect(true);
          setErrorMsg(
            isEn
              ? 'Your Google Drive session expired. Please reconnect to access cloud backups.'
              : 'আপনার Google Drive সেশনের মেয়াদ শেষ হয়েছে। আবার সংযোগ করতে নিচের বাটনে ট্যাপ করুন।'
          );
        } else {
          setErrorMsg(
            err instanceof Error
              ? err.message
              : isEn
                ? 'Could not load Google Drive backups.'
                : 'Google Drive ব্যাকআপ তালিকা লোড করা যায়নি।'
          );
        }
      } finally {
        setLoadingList(false);
      }
    },
    [isEn]
  );

  useEffect(() => {
    let mounted = true;
    let unsubscribe: (() => void) | undefined;
    try {
      unsubscribe = initGoogleDriveAuth((snap) => {
        if (!mounted) return;
        setUser(snap.user);
        setAccessToken(snap.accessToken);
        setNeedsReconnect(snap.needsReconnect);
        setCheckingAuth(false);
        if (snap.accessToken) {
          void fetchBackups(snap.accessToken);
        }
      });
    } catch {
      if (mounted) {
        setCheckingAuth(false);
      }
    }
    return () => {
      mounted = false;
      if (unsubscribe) unsubscribe();
    };
  }, [fetchBackups]);

  const handleSignIn = async () => {
    setSigningIn(true);
    setErrorMsg(null);
    try {
      const res = await signInWithGoogleForDrive();
      setUser(res.user);
      setAccessToken(res.accessToken);
      setNeedsReconnect(false);
      await fetchBackups(res.accessToken);
      onToast(
        isEn
          ? 'Connected to Google Drive securely'
          : 'Google Drive নিরাপদে সংযুক্ত হয়েছে'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      const lower = msg.toLowerCase();
      if (lower.includes('popup-closed') || lower.includes('cancelled')) {
        setErrorMsg(
          isEn
            ? 'Google Sign-In was cancelled.'
            : 'Google সাইন-ইন বাতিল করা হয়েছে।'
        );
      } else if (lower.includes('popup-blocked')) {
        setErrorMsg(
          isEn
            ? 'Pop-up was blocked by the browser. Please allow pop-ups and try again.'
            : 'ব্রাউজার পপ-আপ ব্লক করেছে। পপ-আপ অনুমতি দিয়ে আবার চেষ্টা করুন।'
        );
      } else {
        setErrorMsg(
          msg ||
            (isEn
              ? 'Could not connect to Google Drive. Please try again.'
              : 'Google Drive-এ সংযোগ করা যায়নি। আবার চেষ্টা করুন।')
        );
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleDisconnect = async () => {
    try {
      await signOutGoogleDrive();
    } catch {
      clearGoogleDriveAccessToken();
    }
    setUser(null);
    setAccessToken(null);
    setNeedsReconnect(false);
    setDriveFiles([]);
    setErrorMsg(null);
    onToast(isEn ? 'Disconnected from Google Drive' : 'Google Drive বিচ্ছিন্ন করা হয়েছে');
  };

  const existingMatchForTeacher = driveFiles.find(
    (f) => f.appProperties?.teacherId === activeTeacherId
  );

  const performCloudUpload = async (mode: 'new' | 'overwrite') => {
    if (!accessToken) {
      setNeedsReconnect(true);
      setUploadConfirmOpen(false);
      return;
    }
    if (uploadEncrypt && uploadPassword.trim().length < 4) {
      setErrorMsg(
        isEn
          ? 'Encryption password must be at least 4 characters.'
          : 'এনক্রিপশন পাসওয়ার্ড কমপক্ষে ৪ অক্ষরের হতে হবে।'
      );
      return;
    }

    setBusyAction('upload');
    setErrorMsg(null);
    try {
      const createdAtISO = new Date().toISOString();
      const built = await createBackupPayload({
        data,
        accountId: activeTeacherId,
        accountName,
        appVersion: APP_VERSION,
        password: uploadEncrypt ? uploadPassword.trim() : undefined,
        createdAtISO,
      });

      const filename = buildDriveBackupFilename(activeTeacherId, createdAtISO);
      const appProperties: Record<string, string> = {
        accountName: accountName.slice(0, 100),
        teacherId: activeTeacherId.slice(0, 100),
        appVersion: APP_VERSION,
        studentsCount: String(data.students.length),
        batchesCount: String(data.batches.length),
        paymentsCount: String(data.payments.length),
        encrypted: built.encrypted ? 'true' : 'false',
        checksumShort: built.checksumSha256.slice(0, 16),
      };

      const savedFile =
        mode === 'overwrite' && existingMatchForTeacher
          ? await updateDriveBackup(accessToken, {
              fileId: existingMatchForTeacher.id,
              filename,
              jsonContent: built.serialized,
              appProperties,
            })
          : await uploadNewDriveBackup(accessToken, {
              filename,
              jsonContent: built.serialized,
              appProperties,
            });

      const nextMeta: LocalCloudBackupMeta = {
        ...localMeta,
        lastSyncedAtISO: createdAtISO,
        lastFileId: savedFile.id,
        lastFileName: savedFile.name,
        lastSizeBytes: savedFile.sizeBytes || built.sizeBytes,
        lastAccountEmail: user?.email || undefined,
        studentsCount: data.students.length,
        batchesCount: data.batches.length,
        paymentsCount: data.payments.length,
      };
      saveLocalCloudBackupMeta(activeTeacherId, nextMeta);
      setLocalMeta(nextMeta);
      onMarkBackupDone(createdAtISO);

      setUploadConfirmOpen(false);
      setUploadPassword('');
      setUploadEncrypt(false);
      await fetchBackups(accessToken);

      onToast(
        isEn
          ? 'Cloud backup saved to Google Drive!'
          : 'Google Drive-এ ক্লাউড ব্যাকআপ সফলভাবে সংরক্ষিত হয়েছে!'
      );
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        clearGoogleDriveAccessToken();
        setAccessToken(null);
        setNeedsReconnect(true);
        setUploadConfirmOpen(false);
      }
      setErrorMsg(
        err instanceof Error
          ? err.message
          : isEn
            ? 'Cloud backup failed. Please try again.'
            : 'ক্লাউড ব্যাকআপ সংরক্ষণ ব্যর্থ হয়েছে।'
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handlePrepareRestore = async (file: DriveBackupFile) => {
    if (!accessToken) {
      setNeedsReconnect(true);
      return;
    }
    setBusyAction('restore');
    setErrorMsg(null);
    setRestoreError(null);
    setRestorePassword('');
    try {
      const rawContent = await downloadDriveBackup(accessToken, file.id);
      const inspected = inspectBackupFile(rawContent);
      if (inspected.kind === 'invalid') {
        setErrorMsg(
          (isEn ? inspected.errorMessageEn : inspected.errorMessageBn) ||
            (isEn
              ? 'This cloud backup file is invalid or corrupted.'
              : 'এই ক্লাউড ব্যাকআপ ফাইলটি সঠিক নয় বা ক্ষতিগ্রস্ত।')
        );
        return;
      }

      if (inspected.kind === 'encrypted') {
        setRestorePreview({
          file,
          rawContent,
          encrypted: true,
        });
        return;
      }

      const verified = await verifyAndDecodeBackup({ raw: rawContent });
      if (!verified.valid || !verified.data) {
        setErrorMsg(
          (isEn ? verified.errorMessageEn : verified.errorMessageBn) ||
            (isEn ? 'Backup verification failed.' : 'ব্যাকআপ যাচাই ব্যর্থ হয়েছে।')
        );
        return;
      }

      setRestorePreview({
        file,
        rawContent,
        encrypted: false,
        decoded: verified.data,
        checksumVerified: verified.checksumVerified,
        backupDateISO: verified.createdAtISO || file.modifiedTime,
      });
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        clearGoogleDriveAccessToken();
        setAccessToken(null);
        setNeedsReconnect(true);
      }
      setErrorMsg(
        err instanceof Error
          ? err.message
          : isEn
            ? 'Could not download cloud backup.'
            : 'ক্লাউড ব্যাকআপ ডাউনলোড করা যায়নি।'
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleUnlockRestorePreview = async () => {
    if (!restorePreview) return;
    if (!restorePassword.trim()) {
      setRestoreError(
        isEn ? 'Please enter your backup password.' : 'ব্যাকআপ পাসওয়ার্ড লিখুন।'
      );
      return;
    }
    setRestoreError(null);
    const verified = await verifyAndDecodeBackup({
      raw: restorePreview.rawContent,
      password: restorePassword.trim(),
    });
    if (!verified.valid || !verified.data) {
      setRestoreError(
        (isEn ? verified.errorMessageEn : verified.errorMessageBn) ||
          (isEn ? 'Wrong password or corrupted file.' : 'ভুল পাসওয়ার্ড বা ক্ষতিগ্রস্ত ফাইল।')
      );
      return;
    }
    setRestorePreview({
      ...restorePreview,
      decoded: verified.data,
      checksumVerified: verified.checksumVerified,
      backupDateISO: verified.createdAtISO || restorePreview.file.modifiedTime,
    });
  };

  const handleConfirmRestore = async () => {
    if (!restorePreview?.decoded) return;
    setBusyAction('restore');
    setRestoreError(null);
    try {
      const result = await onRestoreVerifiedData(restorePreview.decoded, {
        backupCreatedAt: restorePreview.backupDateISO,
      });
      if (!result.ok) {
        setRestoreError(
          result.error ||
            (isEn ? 'Restore failed. Local data unchanged.' : 'রিস্টোর ব্যর্থ হয়েছে।')
        );
        return;
      }
      setRestorePreview(null);
      setRestorePassword('');
      onToast(
        isEn
          ? 'Cloud backup restored safely (Safety Snapshot created)!'
          : 'Google Drive ব্যাকআপ নিরাপদে রিস্টোর হয়েছে!'
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !accessToken) return;
    setBusyAction('delete');
    setErrorMsg(null);
    try {
      await deleteDriveBackup(accessToken, deleteTarget.id);
      setDriveFiles((prev) => prev.filter((f) => f.id !== deleteTarget.id));
      setDeleteTarget(null);
      onToast(
        isEn
          ? 'Cloud backup deleted from Google Drive'
          : 'Google Drive থেকে ব্যাকআপটি মুছে ফেলা হয়েছে'
      );
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        clearGoogleDriveAccessToken();
        setAccessToken(null);
        setNeedsReconnect(true);
        setDeleteTarget(null);
      }
      setErrorMsg(
        err instanceof Error
          ? err.message
          : isEn
            ? 'Could not delete cloud backup.'
            : 'ক্লাউড ব্যাকআপ মুছে ফেলা যায়নি।'
      );
    } finally {
      setBusyAction(null);
    }
  };

  const isConnected = Boolean(user && accessToken && !needsReconnect);

  return (
    <section
      id="google-drive-backup-section"
      data-no-i18n="true"
      aria-label={isEn ? 'Google Drive Cloud Backup' : 'Google Drive ক্লাউড ব্যাকআপ'}
      className="bg-white rounded-2xl border border-[#DCE6E1] p-4 sm:p-5 space-y-4 scroll-mt-20"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <span className="w-10 h-10 rounded-xl bg-[#E3F2EC] text-[#0B533E] flex items-center justify-center shrink-0">
            <Cloud className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm sm:text-base font-bold text-[#11221B]">
                {isEn ? 'Google Drive Cloud Backup' : 'Google Drive ক্লাউড ব্যাকআপ'}
              </h3>
              {isConnected ? (
                <span className="px-2 py-0.5 rounded-md bg-[#E3F2EC] text-[#0B533E] text-[10px] font-bold">
                  {isEn ? 'Connected' : 'সংযুক্ত'}
                </span>
              ) : needsReconnect ? (
                <span className="px-2 py-0.5 rounded-md bg-[#FEF3E2] text-[#B45309] text-[10px] font-bold">
                  {isEn ? 'Reconnect Needed' : 'পুনঃসংযোগ প্রয়োজন'}
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-md bg-[#F4F7F5] text-[#687E76] text-[10px] font-bold">
                  {isEn ? 'Optional' : 'ঐচ্ছিক'}
                </span>
              )}
            </div>
            <p className="text-xs text-[#687E76] mt-0.5 leading-relaxed">
              {isEn
                ? 'Back up your data privately to your own Google Drive app folder. Sign in with the same Google account on any new phone to bring everything back.'
                : 'আপনার নিজস্ব Google Drive-এর গোপন অ্যাপ ফোল্ডারে সব ডেটা নিরাপদে ব্যাকআপ রাখুন। নতুন ফোনে সেই Gmail দিয়ে সাইন-ইন করলেই সব ফিরে পাবেন।'}
            </p>
          </div>
        </div>
      </div>

      {/* Auth Checking State */}
      {checkingAuth && (
        <div className="rounded-xl bg-[#F4F7F5] border border-[#DCE6E1] p-4 flex items-center gap-2.5 text-xs text-[#445C53]">
          <Loader2 className="w-4 h-4 animate-spin text-[#0F6B50]" />
          <span>{isEn ? 'Checking Google account status...' : 'Google অ্যাকাউন্ট যাচাই হচ্ছে...'}</span>
        </div>
      )}

      {/* Disconnected / Reconnect State */}
      {!checkingAuth && !isConnected && (
        <div className="rounded-xl bg-[#F4F7F5] border border-[#DCE6E1] p-4 space-y-3">
          {needsReconnect && user?.email ? (
            <div className="text-xs text-[#445C53] space-y-1">
              <p className="font-bold text-[#11221B] flex items-center gap-1.5">
                <CloudOff className="w-4 h-4 text-[#B45309]" />
                {user.email}
              </p>
              <p className="leading-relaxed">
                {isEn
                  ? 'Please sign in again to refresh your Google Drive access for this session.'
                  : 'এই সেশনে Google Drive ব্যবহার করতে অনুগ্রহ করে আবার সাইন-ইন করুন।'}
              </p>
            </div>
          ) : (
            <ul className="text-xs text-[#445C53] space-y-1.5">
              <li className="flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-[#0F6B50] shrink-0 mt-0.5" />
                <span>
                  {isEn
                    ? 'Private app space only — BatchFee cannot see or touch your personal Drive files.'
                    : 'শুধু অ্যাপের নিজস্ব গোপন ফোল্ডার ব্যবহার করে—আপনার ব্যক্তিগত Drive ফাইল কখনো দেখতে পারে না।'}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#0F6B50] shrink-0 mt-0.5" />
                <span>
                  {isEn
                    ? 'Offline local storage continues working even when disconnected.'
                    : 'সংযুক্ত না থাকলেও অ্যাপ আগের মতোই ১০০% অফলাইনে চলবে।'}
                </span>
              </li>
            </ul>
          )}

          {localMeta.lastSyncedAtISO && (
            <p className="text-[11px] text-[#687E76]">
              {isEn ? 'Last cloud sync' : 'সর্বশেষ ক্লাউড ব্যাকআপ'}:{' '}
              <span className="font-mono font-semibold text-[#11221B]">
                {formatDateTime(localMeta.lastSyncedAtISO, isEn)}
              </span>
              {localMeta.lastAccountEmail ? ` · ${localMeta.lastAccountEmail}` : ''}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <GoogleSignInButton
              label={
                needsReconnect
                  ? isEn
                    ? 'Reconnect Google Drive'
                    : 'Google Drive পুনঃসংযোগ করুন'
                  : isEn
                    ? 'Sign in with Google'
                    : 'Google দিয়ে সাইন-ইন করুন'
              }
              loading={signingIn}
              onClick={() => void handleSignIn()}
            />
            {needsReconnect && (
              <button
                type="button"
                onClick={() => void handleDisconnect()}
                className="min-h-[44px] px-3 rounded-xl border border-[#DCE6E1] bg-white text-xs font-bold text-[#445C53] hover:bg-[#EAF2EE] cursor-pointer"
              >
                {isEn ? 'Sign Out' : 'সাইন আউট'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Connected State */}
      {!checkingAuth && isConnected && user && (
        <div className="space-y-3">
          {/* Account Info Strip */}
          <div className="rounded-xl bg-[#F4F7F5] border border-[#DCE6E1] p-3 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || user.email || 'Google'}
                  className="w-9 h-9 rounded-full object-cover border border-[#DCE6E1] shrink-0"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span className="w-9 h-9 rounded-full bg-[#0F6B50] text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {(user.displayName || user.email || 'G').slice(0, 1).toUpperCase()}
                </span>
              )}
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#11221B] truncate">
                  {user.displayName || (isEn ? 'Google Account' : 'Google অ্যাকাউন্ট')}
                </p>
                <p className="text-[11px] text-[#687E76] truncate">{user.email}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleDisconnect()}
              className="min-h-[34px] px-2.5 rounded-lg bg-white border border-[#DCE6E1] hover:bg-[#FEECEC] hover:text-[#B91C1B] text-[#445C53] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              {isEn ? 'Disconnect' : 'বিচ্ছিন্ন করুন'}
            </button>
          </div>

          {/* Primary Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                setErrorMsg(null);
                setUploadConfirmOpen(true);
              }}
              disabled={busyAction !== null}
              className="min-h-[44px] px-4 rounded-xl bg-[#0F6B50] hover:bg-[#0B533E] text-white text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              <CloudUpload className="w-4 h-4 shrink-0" />
              {isEn ? 'Back Up to Google Drive' : 'Google Drive-এ ব্যাকআপ নিন'}
            </button>
            <button
              type="button"
              onClick={() => accessToken && void fetchBackups(accessToken)}
              disabled={loadingList || busyAction !== null}
              className="min-h-[44px] px-4 rounded-xl bg-[#EAF2EE] hover:bg-[#DCE6E1] border border-[#DCE6E1] text-[#11221B] text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 text-[#0F6B50] ${loadingList ? 'animate-spin' : ''}`} />
              {isEn ? 'Refresh Cloud Backups' : 'ব্যাকআপ তালিকা রিফ্রেশ করুন'}
            </button>
          </div>

          {/* Live Drive Backups List */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-[#445C53]">
              {isEn ? 'Saved in Google Drive' : 'Google Drive-এ সংরক্ষিত ব্যাকআপ'} (
              {driveFiles.length})
            </p>

            {loadingList ? (
              <div className="space-y-2">
                {[0, 1].map((i) => (
                  <div
                    key={i}
                    className="h-16 rounded-xl bg-[#F4F7F5] border border-[#DCE6E1] animate-pulse"
                  />
                ))}
              </div>
            ) : driveFiles.length === 0 ? (
              <div className="rounded-xl bg-[#F4F7F5] border border-dashed border-[#B9CCC4] p-4 text-center text-xs text-[#687E76] space-y-1">
                <p className="font-bold text-[#11221B]">
                  {isEn ? 'No Google Drive backup yet' : 'এখনো কোনো ক্লাউড ব্যাকআপ নেই'}
                </p>
                <p>
                  {isEn
                    ? 'Tap "Back Up to Google Drive" above to save your first cloud snapshot.'
                    : 'প্রথম ক্লাউড ব্যাকআপ রাখতে উপরের "Google Drive-এ ব্যাকআপ নিন" বাটনে ট্যাপ করুন।'}
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {driveFiles.map((file) => {
                  const isEncrypted = file.appProperties?.encrypted === 'true';
                  const students = file.appProperties?.studentsCount;
                  const batches = file.appProperties?.batchesCount;
                  const payments = file.appProperties?.paymentsCount;
                  return (
                    <div
                      key={file.id}
                      className="rounded-xl bg-[#F4F7F5] border border-[#DCE6E1] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="text-xs font-bold text-[#11221B] truncate">
                            {file.appProperties?.accountName || file.name}
                          </p>
                          {isEncrypted && (
                            <span className="px-1.5 py-0.5 rounded bg-[#E3F2EC] text-[#0B533E] text-[10px] font-bold inline-flex items-center gap-0.5">
                              <Lock className="w-2.5 h-2.5" />
                              {isEn ? 'Encrypted' : 'এনক্রিপ্টেড'}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#445C53] tabular-nums">
                          {formatDateTime(file.modifiedTime || file.createdTime, isEn)} ·{' '}
                          <span className="font-mono">{formatSize(file.sizeBytes)}</span>
                        </p>
                        {(students || batches || payments) && (
                          <p className="text-[11px] text-[#687E76] inline-flex items-center gap-1 tabular-nums">
                            <Users className="w-3 h-3 shrink-0" />
                            {isEn
                              ? `${students || 0} students · ${batches || 0} batches · ${payments || 0} payments`
                              : `${students || 0} শিক্ষার্থী · ${batches || 0} ব্যাচ · ${payments || 0} পেমেন্ট`}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => void handlePrepareRestore(file)}
                          disabled={busyAction !== null}
                          className="min-h-[34px] px-3 rounded-lg bg-[#0F6B50] hover:bg-[#0B533E] text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
                        >
                          <CloudDownload className="w-3.5 h-3.5" />
                          {isEn ? 'Restore' : 'রিস্টোর'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(file)}
                          disabled={busyAction !== null}
                          aria-label={isEn ? 'Delete cloud backup' : 'ক্লাউড ব্যাকআপ মুছুন'}
                          className="min-h-[34px] w-[34px] rounded-lg bg-white border border-[#DCE6E1] hover:bg-[#FEECEC] text-[#B91C1B] flex items-center justify-center disabled:opacity-60 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Error Message */}
      {errorMsg && (
        <div className="rounded-xl bg-[#FEECEC] border border-[#F5C6C6] p-3 text-xs font-semibold text-[#B91C1B] flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <p className="leading-relaxed">{errorMsg}</p>
        </div>
      )}

      {/* Explicit Upload Confirmation Modal (Overwrite vs New Snapshot) */}
      {uploadConfirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-[#11221B]/60 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-[#DCE6E1] p-5 space-y-4 shadow-xl">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-0.5">
                <h4 className="text-base font-bold text-[#11221B]">
                  {isEn ? 'Confirm Google Drive Backup' : 'Google Drive ব্যাকআপ নিশ্চিত করুন'}
                </h4>
                <p className="text-xs text-[#687E76]">
                  {isEn
                    ? `${data.students.length} students · ${data.batches.length} batches · ${data.payments.length} payments will be uploaded.`
                    : `${data.students.length} শিক্ষার্থী · ${data.batches.length} ব্যাচ · ${data.payments.length} পেমেন্ট আপলোড হবে।`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setUploadConfirmOpen(false)}
                className="w-8 h-8 rounded-lg hover:bg-[#F4F7F5] flex items-center justify-center text-[#687E76] cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {existingMatchForTeacher && (
              <div className="rounded-xl bg-[#FFF2E6] border border-[#F97316]/40 p-3 text-xs text-[#9A3412]">
                {isEn
                  ? `An existing cloud backup (${formatDateTime(existingMatchForTeacher.modifiedTime, isEn)}) was found. You can update it or save a separate new snapshot.`
                  : `ইতিমধ্যে একটি ক্লাউড ব্যাকআপ (${formatDateTime(existingMatchForTeacher.modifiedTime, isEn)}) পাওয়া গেছে। চাইলে সেটি আপডেট করুন অথবা নতুন আলাদা কপি হিসেবে রাখুন।`}
              </div>
            )}

            <label className="flex items-start gap-2 text-xs text-[#11221B] cursor-pointer">
              <input
                type="checkbox"
                checked={uploadEncrypt}
                onChange={(e) => setUploadEncrypt(e.target.checked)}
                className="mt-0.5 accent-[#0F6B50]"
              />
              <span>
                <strong>
                  {isEn ? 'Protect with AES-256 Password' : 'AES-256 পাসওয়ার্ড দিয়ে সুরক্ষিত করুন'}
                </strong>
                <span className="block text-[11px] text-[#687E76]">
                  {isEn
                    ? 'Optional extra lock. You will need this password when restoring.'
                    : 'ঐচ্ছিক অতিরিক্ত নিরাপত্তা। রিস্টোর করার সময় এই পাসওয়ার্ড লাগবে।'}
                </span>
              </span>
            </label>

            {uploadEncrypt && (
              <input
                type="password"
                value={uploadPassword}
                onChange={(e) => setUploadPassword(e.target.value)}
                placeholder={isEn ? 'Enter password (min 4 chars)' : 'পাসওয়ার্ড লিখুন (কমপক্ষে ৪ অক্ষর)'}
                className="w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm outline-none focus:border-[#0F6B50]"
              />
            )}

            <div className="flex flex-col sm:flex-row gap-2">
              {existingMatchForTeacher ? (
                <>
                  <button
                    type="button"
                    disabled={busyAction === 'upload'}
                    onClick={() => void performCloudUpload('overwrite')}
                    className="flex-1 min-h-[42px] px-3 rounded-xl bg-[#0F6B50] hover:bg-[#0B533E] text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
                  >
                    {busyAction === 'upload'
                      ? isEn
                        ? 'Uploading...'
                        : 'আপলোড হচ্ছে...'
                      : isEn
                        ? 'Update Existing Backup'
                        : 'আগের ব্যাকআপ আপডেট করুন'}
                  </button>
                  <button
                    type="button"
                    disabled={busyAction === 'upload'}
                    onClick={() => void performCloudUpload('new')}
                    className="flex-1 min-h-[42px] px-3 rounded-xl bg-[#EAF2EE] hover:bg-[#DCE6E1] text-[#11221B] text-xs font-bold disabled:opacity-60 cursor-pointer"
                  >
                    {isEn ? 'Save New Copy' : 'নতুন কপি রাখুন'}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  disabled={busyAction === 'upload'}
                  onClick={() => void performCloudUpload('new')}
                  className="flex-1 min-h-[42px] px-4 rounded-xl bg-[#0F6B50] hover:bg-[#0B533E] text-white text-xs sm:text-sm font-bold disabled:opacity-60 cursor-pointer"
                >
                  {busyAction === 'upload'
                    ? isEn
                      ? 'Uploading...'
                      : 'আপলোড হচ্ছে...'
                    : isEn
                      ? 'Confirm & Back Up'
                      : 'নিশ্চিত করে ব্যাকআপ নিন'}
                </button>
              )}
              <button
                type="button"
                disabled={busyAction === 'upload'}
                onClick={() => setUploadConfirmOpen(false)}
                className="min-h-[42px] px-4 rounded-xl border border-[#DCE6E1] text-xs font-bold text-[#445C53] cursor-pointer"
              >
                {isEn ? 'Cancel' : 'বাতিল'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Explicit Restore Confirmation Modal */}
      {restorePreview && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-[#11221B]/60 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-[#DCE6E1] p-5 space-y-4 shadow-xl">
            <div className="flex items-start justify-between gap-2">
              <h4 className="text-base font-bold text-[#11221B]">
                {isEn ? 'Restore from Google Drive?' : 'Google Drive থেকে রিস্টোর করবেন?'}
              </h4>
              <button
                type="button"
                onClick={() => setRestorePreview(null)}
                className="w-8 h-8 rounded-lg hover:bg-[#F4F7F5] flex items-center justify-center text-[#687E76] cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {restorePreview.encrypted && !restorePreview.decoded ? (
              <div className="space-y-2.5">
                <p className="text-xs text-[#445C53]">
                  {isEn
                    ? 'This cloud backup is AES-256 encrypted. Enter your password to unlock and verify it.'
                    : 'এই ক্লাউড ব্যাকআপটি পাসওয়ার্ড দিয়ে সুরক্ষিত। যাচাই করতে পাসওয়ার্ড দিন।'}
                </p>
                <input
                  type="password"
                  value={restorePassword}
                  onChange={(e) => setRestorePassword(e.target.value)}
                  placeholder={isEn ? 'Backup password' : 'ব্যাকআপ পাসওয়ার্ড'}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm outline-none focus:border-[#0F6B50]"
                />
                {restoreError && (
                  <p className="text-xs font-semibold text-[#B91C1B]">{restoreError}</p>
                )}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => void handleUnlockRestorePreview()}
                    className="flex-1 min-h-[40px] rounded-xl bg-[#0F6B50] text-white text-xs font-bold cursor-pointer"
                  >
                    {isEn ? 'Unlock & Verify' : 'আনলক ও যাচাই করুন'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setRestorePreview(null)}
                    className="min-h-[40px] px-4 rounded-xl border border-[#DCE6E1] text-xs font-bold text-[#445C53] cursor-pointer"
                  >
                    {isEn ? 'Cancel' : 'বাতিল'}
                  </button>
                </div>
              </div>
            ) : (
              restorePreview.decoded && (
                <div className="space-y-3">
                  <div className="rounded-xl bg-[#E3F2EC]/70 border border-[#0F6B50]/25 p-3 text-xs text-[#0B533E] flex items-center gap-2 font-semibold">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>
                      {restorePreview.checksumVerified
                        ? isEn
                          ? 'Integrity checksum verified. A Safety Snapshot of your current data will be created first.'
                          : 'ব্যাকআপ অখণ্ডতা যাচাই সফল। বর্তমান তথ্যের Safety Snapshot নিয়ে তবেই রিস্টোর করা হবে।'
                        : isEn
                          ? 'Valid backup verified. A Safety Snapshot will be created before restoring.'
                          : 'সঠিক ব্যাকআপ পাওয়া গেছে। রিস্টোরের আগে বর্তমান তথ্যের Safety Snapshot নেওয়া হবে।'}
                    </span>
                  </div>

                  <div className="rounded-xl bg-[#F4F7F5] border border-[#DCE6E1] divide-y divide-[#DCE6E1] text-xs">
                    <div className="px-3 py-2 flex justify-between gap-2">
                      <span className="text-[#687E76]">{isEn ? 'Institution' : 'প্রতিষ্ঠান'}</span>
                      <span className="font-bold text-[#11221B] truncate">
                        {restorePreview.decoded.settings.centerName || 'BatchFee'}
                      </span>
                    </div>
                    <div className="px-3 py-2 flex justify-between gap-2">
                      <span className="text-[#687E76]">{isEn ? 'Teacher' : 'শিক্ষক'}</span>
                      <span className="font-bold text-[#11221B] truncate">
                        {restorePreview.decoded.settings.directorName || '—'}
                      </span>
                    </div>
                    <div className="px-3 py-2 flex justify-between gap-2">
                      <span className="text-[#687E76]">{isEn ? 'Records' : 'তথ্যসংখ্যা'}</span>
                      <span className="font-bold text-[#11221B] tabular-nums">
                        {isEn
                          ? `${restorePreview.decoded.students.length} students · ${restorePreview.decoded.batches.length} batches · ${restorePreview.decoded.payments.length} payments`
                          : `${restorePreview.decoded.students.length} শিক্ষার্থী · ${restorePreview.decoded.batches.length} ব্যাচ · ${restorePreview.decoded.payments.length} পেমেন্ট`}
                      </span>
                    </div>
                  </div>

                  {restoreError && (
                    <p className="text-xs font-semibold text-[#B91C1B]">{restoreError}</p>
                  )}

                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={busyAction === 'restore'}
                      onClick={() => void handleConfirmRestore()}
                      className="flex-1 min-h-[42px] rounded-xl bg-[#0F6B50] hover:bg-[#0B533E] text-white text-xs sm:text-sm font-bold disabled:opacity-60 cursor-pointer"
                    >
                      {busyAction === 'restore'
                        ? isEn
                          ? 'Restoring...'
                          : 'রিস্টোর হচ্ছে...'
                        : isEn
                          ? 'Confirm & Restore'
                          : 'নিশ্চিত করে রিস্টোর করুন'}
                    </button>
                    <button
                      type="button"
                      disabled={busyAction === 'restore'}
                      onClick={() => setRestorePreview(null)}
                      className="min-h-[42px] px-4 rounded-xl border border-[#DCE6E1] text-xs font-bold text-[#445C53] cursor-pointer"
                    >
                      {isEn ? 'Cancel' : 'বাতিল'}
                    </button>
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      )}

      {/* Explicit Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-[#11221B]/60 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white border border-[#F5C6C6] p-5 space-y-3.5 shadow-xl">
            <h4 className="text-base font-bold text-[#B91C1B]">
              {isEn ? 'Delete cloud backup?' : 'ক্লাউড ব্যাকআপ মুছবেন?'}
            </h4>
            <p className="text-xs text-[#445C53] leading-relaxed">
              {isEn
                ? `This will permanently delete "${deleteTarget.appProperties?.accountName || deleteTarget.name}" (${formatDateTime(deleteTarget.modifiedTime, isEn)}) from your Google Drive. Your local phone data will not be affected.`
                : `"${deleteTarget.appProperties?.accountName || deleteTarget.name}" (${formatDateTime(deleteTarget.modifiedTime, isEn)}) ব্যাকআপটি আপনার Google Drive থেকে স্থায়ীভাবে মুছে যাবে। ফোনের লোকাল ডেটা অক্ষত থাকবে।`}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={busyAction === 'delete'}
                onClick={() => void handleConfirmDelete()}
                className="flex-1 min-h-[40px] rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
              >
                {busyAction === 'delete'
                  ? isEn
                    ? 'Deleting...'
                    : 'মুছে ফেলা হচ্ছে...'
                  : isEn
                    ? 'Delete Backup'
                    : 'হ্যাঁ, মুছে ফেলুন'}
              </button>
              <button
                type="button"
                disabled={busyAction === 'delete'}
                onClick={() => setDeleteTarget(null)}
                className="min-h-[40px] px-4 rounded-xl border border-[#DCE6E1] text-xs font-bold text-[#445C53] cursor-pointer"
              >
                {isEn ? 'Cancel' : 'বাতিল'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
