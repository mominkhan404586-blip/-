import {
  AlertCircle,
  CheckCircle2,
  DatabaseBackup,
  Download,
  ExternalLink,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type { AppLanguage, AppUpdateState } from '../../../types';
import {
  DIRECT_APK_DOWNLOAD_URL,
  formatBytesCompact,
  isAllowedApkDownloadUrl,
} from '../../../utils/appUpdate';
import {
  GOOGLE_PLAY_STORE_URL,
  isPlayStoreDistribution,
} from '../../../utils/distribution';
import {
  formatDateDDMMYYYY,
  formatTime12h,
  getLocalDateParts,
  resolveEffectiveTimeZone,
} from '../../../utils/dateSystem';
import {
  cancelNativeApkDownload,
  cleanupNativeUpdateCache,
  downloadAndVerifyNativeApk,
  isNativeAppUpdaterAvailable,
  launchNativeApkInstaller,
  openInstallUnknownAppsSettings,
  type ApkDownloadProgress,
  type ApkDownloadResult,
} from '../../../utils/nativeUpdaterBridge';

interface AppUpdateCardProps {
  updateState: AppUpdateState;
  checking: boolean;
  language?: AppLanguage;
  timeZone?: string;
  onCheckNow: () => void;
  onBackupFirst?: () => void;
  onToast?: (message: string) => void;
}

type InstallStage =
  | 'idle'
  | 'downloading'
  | 'verifying'
  | 'permission_required'
  | 'ready_to_install'
  | 'installer_launched'
  | 'error';

function formatLastChecked(iso?: string, timeZone?: string, isEn?: boolean): string {
  if (!iso) {
    return isEn ? 'Never checked yet' : 'এখনো যাচাই করা হয়নি';
  }
  try {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return iso;
    const tz = resolveEffectiveTimeZone(timeZone);
    const pts = getLocalDateParts(dt, tz);
    const dStr = formatDateDDMMYYYY(
      `${pts.year}-${String(pts.month).padStart(2, '0')}-${String(pts.day).padStart(2, '0')}`
    );
    const tStr = formatTime12h(pts.hour, pts.minute);
    return `${dStr} · ${tStr}`;
  } catch {
    return iso;
  }
}

export function AppUpdateCard({
  updateState,
  checking,
  language = 'bn',
  timeZone,
  onCheckNow,
  onBackupFirst,
  onToast,
}: AppUpdateCardProps) {
  const isEn = language === 'en';
  const isPlayStore = isPlayStoreDistribution();
  const hasUpdate =
    !isPlayStore && (updateState.hasUpdate || updateState.status === 'update_available');
  const nativeUpdater = !isPlayStore && isNativeAppUpdaterAvailable();
  const safeDownloadUrl = isAllowedApkDownloadUrl(updateState.downloadUrl)
    ? updateState.downloadUrl!
    : DIRECT_APK_DOWNLOAD_URL;

  const [stage, setStage] = useState<InstallStage>('idle');
  const [progress, setProgress] = useState<ApkDownloadProgress | null>(null);
  const [downloadedApk, setDownloadedApk] = useState<ApkDownloadResult | null>(null);
  const [stageError, setStageError] = useState<string | null>(null);

  if (isPlayStore) {
    return (
      <section
        id="app-update-section"
        data-no-i18n="true"
        aria-label={isEn ? 'App Update' : 'অ্যাপ আপডেট'}
        className="rounded-2xl border border-[#DCE6E1] bg-white p-4 sm:p-5 space-y-3 scroll-mt-20"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-[#E3F2EC] text-[#0B533E] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-[#11221B]">
                {isEn ? 'App Update (Google Play)' : 'অ্যাপ আপডেট (Google Play)'}
              </h2>
              <p className="text-xs text-[#687E76] mt-0.5">
                {isEn ? 'Installed' : 'বর্তমান সংস্করণ'}:{' '}
                <span className="font-mono font-bold text-[#11221B]">
                  v{updateState.installedVersion}
                </span>
                {updateState.installedBuild ? (
                  <span className="font-mono text-[#687E76]">
                    {' '}
                    (Build {updateState.installedBuild})
                  </span>
                ) : null}
              </p>
            </div>
          </div>
          <a
            href={GOOGLE_PLAY_STORE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[38px] px-3 rounded-xl bg-[#0F6B50] hover:bg-[#0B533E] text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            {isEn ? 'Open Play Store' : 'Play Store খুলুন'}
          </a>
        </div>
        <p className="text-xs text-[#445C53] leading-relaxed">
          {isEn
            ? 'Updates are delivered securely through the Google Play Store. All your coaching data stays safely on your device during updates.'
            : 'নতুন আপডেট সরাসরি Google Play Store থেকে নিরাপদে ইনস্টল হবে। আপডেট করার সময় আপনার কোনো তথ্য মুছবে না।'}
        </p>
      </section>
    );
  }

  const runInstallStep = async (apk: ApkDownloadResult) => {
    try {
      const res = await launchNativeApkInstaller(apk.filePath);
      if (res.permissionRequired) {
        setStage('permission_required');
        return;
      }
      if (res.launched) {
        setStage('installer_launched');
        onToast?.(
          isEn
            ? 'Opening Android Installer — tap Update to keep all data intact.'
            : 'Android Installer খোলা হচ্ছে — ডেটা অক্ষত রেখে Update ট্যাপ করুন।'
        );
      } else {
        setStage('ready_to_install');
      }
    } catch (err) {
      setStage('error');
      setStageError(
        err instanceof Error
          ? err.message
          : isEn
            ? 'Could not launch Android Package Installer.'
            : 'Android Package Installer চালু করা যায়নি।'
      );
    }
  };

  const handleStartInAppUpdate = async () => {
    if (!nativeUpdater) return;
    setStageError(null);
    setProgress({ downloadedBytes: 0, totalBytes: 0, percent: 0, stage: 'downloading' });
    setStage('downloading');
    try {
      const apk = await downloadAndVerifyNativeApk({
        url: safeDownloadUrl,
        expectedSha256: updateState.expectedSha256,
        version: updateState.latestVersion,
        onProgress: (ev) => {
          setProgress(ev);
          if (ev.stage === 'verifying') {
            setStage('verifying');
          }
        },
      });
      setDownloadedApk(apk);
      setStage('ready_to_install');
      await runInstallStep(apk);
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : '';
      const lower = rawMsg.toLowerCase();
      if (lower.includes('cancel')) {
        setStage('idle');
        setProgress(null);
        return;
      }
      setStage('error');
      if (lower.includes('sha-256') || lower.includes('checksum')) {
        setStageError(
          isEn
            ? 'Security check failed (SHA-256 mismatch). The file was discarded automatically.'
            : 'নিরাপত্তা যাচাই ব্যর্থ (SHA-256 মেলেনি)। আপনার নিরাপত্তার জন্য ফাইলটি মুছে ফেলা হয়েছে।'
        );
      } else if (lower.includes('not allowed') || lower.includes('blocked')) {
        setStageError(
          isEn
            ? 'Download link was blocked because it is not from the official GitHub release.'
            : 'অফিসিয়াল GitHub Release না হওয়ায় ডাউনলোড লিংকটি নিরাপত্তা কারণে ব্লক করা হয়েছে।'
        );
      } else {
        setStageError(
          rawMsg ||
            (isEn
              ? 'Download failed. Please check your internet connection and retry.'
              : 'ডাউনলোড ব্যর্থ হয়েছে। ইন্টারনেট সংযোগ যাচাই করে আবার চেষ্টা করুন।')
        );
      }
    }
  };

  const handleCancelDownload = async () => {
    await cancelNativeApkDownload();
    setStage('idle');
    setProgress(null);
  };

  const handleClearCache = async () => {
    await cleanupNativeUpdateCache();
    setDownloadedApk(null);
    setProgress(null);
    setStageError(null);
    setStage('idle');
    onToast?.(isEn ? 'Cached update file removed' : 'ক্যাশড আপডেট ফাইল মুছে ফেলা হয়েছে');
  };

  const downloadedText = formatBytesCompact(progress?.downloadedBytes);
  const totalText = formatBytesCompact(progress?.totalBytes);
  const hasChecksum = Boolean(updateState.expectedSha256);

  return (
    <section
      id="app-update-section"
      data-no-i18n="true"
      aria-label={isEn ? 'App Update' : 'অ্যাপ আপডেট'}
      className={`rounded-2xl border p-4 sm:p-5 space-y-3.5 transition-colors scroll-mt-20 ${
        hasUpdate
          ? 'bg-[#FFF2E6] border-[#F97316]/50'
          : 'bg-white border-[#DCE6E1]'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <span
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              hasUpdate
                ? 'bg-[#F97316] text-white'
                : 'bg-[#E3F2EC] text-[#0B533E]'
            }`}
          >
            {hasUpdate ? (
              <Sparkles className="w-5 h-5" />
            ) : updateState.status === 'error' ? (
              <AlertCircle className="w-5 h-5 text-[#B45309]" />
            ) : (
              <CheckCircle2 className="w-5 h-5" />
            )}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-[#11221B]">
                {isEn ? 'App Update' : 'অ্যাপ আপডেট'}
              </h2>
              {hasUpdate && (
                <span className="px-2 py-0.5 rounded-md bg-[#F97316] text-white text-[10px] font-extrabold uppercase tracking-wide">
                  {isEn ? 'Update Available' : 'নতুন আপডেট আছে'}
                </span>
              )}
              {!hasUpdate && updateState.status === 'up_to_date' && (
                <span className="px-2 py-0.5 rounded-md bg-[#E3F2EC] text-[#0B533E] text-[10px] font-bold">
                  {isEn ? 'Up to date' : 'সর্বশেষ সংস্করণ'}
                </span>
              )}
            </div>
            <p className="text-xs text-[#687E76] mt-0.5">
              {isEn ? 'Installed' : 'বর্তমান সংস্করণ'}:{' '}
              <span className="font-mono font-bold text-[#11221B]">
                v{updateState.installedVersion}
              </span>
              {updateState.installedBuild ? (
                <span className="font-mono text-[#687E76]">
                  {' '}
                  (Build {updateState.installedBuild})
                </span>
              ) : null}
              {updateState.latestVersion ? (
                <>
                  {' '}
                  · {isEn ? 'Latest' : 'সর্বশেষ'}:{' '}
                  <span
                    className={`font-mono font-bold ${
                      hasUpdate ? 'text-[#9A3412]' : 'text-[#0B533E]'
                    }`}
                  >
                    v{updateState.latestVersion}
                  </span>
                </>
              ) : null}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onCheckNow}
          disabled={checking || stage === 'downloading' || stage === 'verifying'}
          className="min-h-[38px] px-3 rounded-xl bg-white border border-[#DCE6E1] hover:bg-[#EAF2EE] text-[#0B533E] text-xs font-bold inline-flex items-center gap-1.5 shrink-0 disabled:opacity-60 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${checking ? 'animate-spin' : ''}`} />
          {checking
            ? isEn
              ? 'Checking...'
              : 'চেক হচ্ছে...'
            : isEn
              ? 'Check Update'
              : 'চেক করুন'}
        </button>
      </div>

      {/* Integrity & Size Metadata Row */}
      {hasUpdate && (hasChecksum || updateState.apkSizeLabel) && (
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          {updateState.apkSizeLabel && (
            <span className="px-2 py-1 rounded-lg bg-white/80 border border-[#DCE6E1] text-[#11221B] font-mono font-semibold">
              {isEn ? 'Size' : 'সাইজ'}: {updateState.apkSizeLabel}
            </span>
          )}
          {hasChecksum && (
            <span
              className="px-2 py-1 rounded-lg bg-[#E3F2EC] border border-[#0F6B50]/20 text-[#0B533E] font-semibold inline-flex items-center gap-1"
              title={`SHA-256: ${updateState.expectedSha256}`}
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              {isEn ? 'SHA-256 Verified' : 'SHA-256 যাচাইকৃত'}
            </span>
          )}
        </div>
      )}

      {/* Status & Last Checked Timestamp */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#445C53] pt-2 border-t border-[#DCE6E1]/60">
        <span>
          {isEn ? 'Last checked' : 'সর্বশেষ যাচাই'}:{' '}
          <span className="font-mono font-semibold text-[#11221B]">
            {formatLastChecked(updateState.lastCheckedAtISO, timeZone, isEn)}
          </span>
        </span>
        <span className="font-medium">
          {updateState.status === 'error'
            ? isEn
              ? 'Offline or check failed'
              : 'অফলাইন বা যাচাই করা যায়নি'
            : hasUpdate
              ? isEn
                ? 'Update in-place — 100% of your data stays safe'
                : 'আনইনস্টল না করেই আপডেট করুন — সব ডেটা ১০০% নিরাপদ থাকবে'
              : isEn
                ? 'All data is safely stored on this device'
                : 'সব ডেটা ডিভাইসেই নিরাপদ'}
        </span>
      </div>

      {/* Release Notes / What's New */}
      {updateState.releaseNotes && (
        <div className="rounded-xl bg-white/80 border border-[#DCE6E1] p-3 text-xs text-[#445C53] space-y-1">
          <p className="font-bold text-[#11221B]">
            {isEn ? "What's New / Release Notes" : 'নতুন যা যুক্ত হয়েছে (Release Notes)'}
          </p>
          <p className="whitespace-pre-line break-words [overflow-wrap:anywhere] leading-relaxed max-h-36 overflow-y-auto">
            {updateState.releaseNotes}
          </p>
        </div>
      )}

      {/* Native Download Progress */}
      {(stage === 'downloading' || stage === 'verifying') && (
        <div className="rounded-xl bg-white border border-[#DCE6E1] p-3 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-bold text-[#11221B]">
              {stage === 'verifying'
                ? isEn
                  ? 'Verifying SHA-256 checksum...'
                  : 'SHA-256 নিরাপত্তা যাচাই হচ্ছে...'
                : isEn
                  ? 'Downloading verified APK...'
                  : 'নিরাপদ APK ডাউনলোড হচ্ছে...'}
            </span>
            <span className="font-mono font-bold text-[#0B533E]">
              {stage === 'verifying'
                ? '100%'
                : progress && progress.percent >= 0
                  ? `${progress.percent}%`
                  : downloadedText || '...'}
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-[#EAF2EE] overflow-hidden">
            <div
              className="h-full bg-[#0F6B50] transition-all duration-150"
              style={{
                width:
                  stage === 'verifying'
                    ? '100%'
                    : progress && progress.percent >= 0
                      ? `${progress.percent}%`
                      : '45%',
              }}
            />
          </div>
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#687E76]">
            <span className="font-mono">
              {downloadedText && totalText
                ? `${downloadedText} / ${totalText}`
                : downloadedText || ''}
            </span>
            {stage === 'downloading' && (
              <button
                type="button"
                onClick={() => void handleCancelDownload()}
                className="inline-flex items-center gap-1 font-bold text-[#B45309] hover:underline cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                {isEn ? 'Cancel' : 'বাতিল'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Android Unknown Apps Permission Prompt */}
      {stage === 'permission_required' && downloadedApk && (
        <div className="rounded-xl bg-white border border-[#F97316]/50 p-3 space-y-2.5 text-xs">
          <p className="font-bold text-[#11221B]">
            {isEn
              ? 'Allow BatchFee to install this update'
              : 'আপডেট ইনস্টল করতে অনুমতি প্রয়োজন'}
          </p>
          <p className="text-[#445C53] leading-relaxed">
            {isEn
              ? 'Enable "Install unknown apps" for BatchFee in Android Settings, then return and tap Install Now. Your data will remain completely untouched.'
              : 'Android Settings-এ BatchFee-এর জন্য "Install unknown apps" চালু করে ফিরে এসে নিচের বাটনে ট্যাপ করুন। আপনার কোনো ডেটা মুছবে না।'}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void openInstallUnknownAppsSettings()}
              className="min-h-[38px] px-3.5 rounded-xl bg-[#0F6B50] hover:bg-[#0B533E] text-white font-bold cursor-pointer"
            >
              {isEn ? 'Open Permission Settings' : 'অনুমতি সেটিংস খুলুন'}
            </button>
            <button
              type="button"
              onClick={() => void runInstallStep(downloadedApk)}
              className="min-h-[38px] px-3.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white font-bold cursor-pointer"
            >
              {isEn ? 'Install Now' : 'এখনই ইনস্টল করুন'}
            </button>
          </div>
        </div>
      )}

      {/* Error Box */}
      {stage === 'error' && stageError && (
        <div className="rounded-xl bg-[#FEECEC] border border-[#DC2626]/30 p-3 text-xs text-[#991B1B] flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <p className="leading-relaxed">{stageError}</p>
        </div>
      )}

      {/* Update Actions */}
      {hasUpdate && (
        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          {nativeUpdater ? (
            <>
              {(stage === 'idle' || stage === 'error') && (
                <button
                  type="button"
                  onClick={() => void handleStartInAppUpdate()}
                  className="min-h-[42px] px-4 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  {stage === 'error'
                    ? isEn
                      ? 'Retry In-App Update'
                      : 'আবার চেষ্টা করুন'
                    : isEn
                      ? 'Update Now (In-Place)'
                      : 'এখনই আপডেট করুন (সরাসরি ইনস্টল)'}
                </button>
              )}

              {(stage === 'ready_to_install' || stage === 'installer_launched') &&
                downloadedApk && (
                  <>
                    <button
                      type="button"
                      onClick={() => void runInstallStep(downloadedApk)}
                      className="min-h-[42px] px-4 rounded-xl bg-[#0F6B50] hover:bg-[#0B533E] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      {isEn ? 'Install Verified APK' : 'যাচাইকৃত APK ইনস্টল করুন'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleClearCache()}
                      className="min-h-[38px] px-3 rounded-xl bg-white border border-[#DCE6E1] text-[#445C53] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {isEn ? 'Clear Cache' : 'ক্যাশ মুছুন'}
                    </button>
                  </>
                )}

              <a
                href={safeDownloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] px-3 rounded-xl bg-white border border-[#DCE6E1] hover:bg-[#EAF2EE] text-[#445C53] text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                {isEn ? 'Browser Download' : 'ব্রাউজার দিয়ে'}
              </a>
            </>
          ) : (
            <a
              href={safeDownloadUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[42px] px-4 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm"
            >
              <Download className="w-4 h-4" />
              {isEn
                ? `Download APK (v${updateState.latestVersion || ''})`
                : `APK ডাউনলোড করুন (v${updateState.latestVersion || ''})`}
            </a>
          )}

          {onBackupFirst && (
            <button
              type="button"
              onClick={onBackupFirst}
              className="min-h-[40px] px-3 rounded-xl bg-white border border-[#DCE6E1] hover:bg-[#EAF2EE] text-[#0B533E] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <DatabaseBackup className="w-3.5 h-3.5" />
              {isEn ? 'Backup First' : 'আগে ব্যাকআপ নিন'}
            </button>
          )}
        </div>
      )}

      {/* Honest web-mode note when update available */}
      {hasUpdate && !nativeUpdater && (
        <p className="text-[11px] text-[#687E76] leading-relaxed">
          {isEn
            ? 'On the installed Android app, updates download inside the app, verify SHA-256 automatically, and install in-place without losing any data.'
            : 'ইনস্টল করা Android অ্যাপে আপডেট সরাসরি অ্যাপের ভেতর থেকে ডাউনলোড, SHA-256 যাচাই এবং ডেটা না মুছেই ইন-প্লেস ইনস্টল হয়।'}
        </p>
      )}
    </section>
  );
}
