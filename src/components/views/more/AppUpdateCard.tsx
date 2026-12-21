import {
  AlertCircle,
  CheckCircle2,
  Download,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import type { AppLanguage, AppUpdateState } from '../../../types';
import { formatDateDDMMYYYY, formatTime12h, getLocalDateParts, resolveEffectiveTimeZone } from '../../../utils/dateSystem';

interface AppUpdateCardProps {
  updateState: AppUpdateState;
  checking: boolean;
  language?: AppLanguage;
  timeZone?: string;
  onCheckNow: () => void;
}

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
}: AppUpdateCardProps) {
  const isEn = language === 'en';
  const hasUpdate = updateState.hasUpdate || updateState.status === 'update_available';

  return (
    <section
      aria-label={isEn ? 'App Update' : 'অ্যাপ আপডেট'}
      className={`rounded-2xl border p-4 sm:p-5 space-y-3.5 transition-colors ${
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
                <span className="px-2 py-0.5 rounded-full bg-[#F97316] text-white text-[10px] font-extrabold uppercase tracking-wide">
                  {isEn ? 'Update Available' : 'নতুন আপডেট আছে'}
                </span>
              )}
              {!hasUpdate && updateState.status === 'up_to_date' && (
                <span className="px-2 py-0.5 rounded-full bg-[#E3F2EC] text-[#0B533E] text-[10px] font-bold">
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
                <span className="font-mono text-[#687E76]"> (Build {updateState.installedBuild})</span>
              ) : null}
              {updateState.latestVersion ? (
                <>
                  {' '}· {isEn ? 'Latest' : 'সর্বশেষ'}:{' '}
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
          disabled={checking}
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
                ? 'In-place update keeps existing data safe'
                : 'পুরোনো অ্যাপ না মুছেই আপডেট করুন—সব ডেটা নিরাপদ থাকবে'
              : isEn
                ? 'No new update found'
                : 'সব ডেটা ডিভাইসেই নিরাপদ'}
        </span>
      </div>

      {/* Release Notes / What's New */}
      {updateState.releaseNotes && (
        <div className="rounded-xl bg-white/80 border border-[#DCE6E1] p-3 text-xs text-[#445C53] space-y-1">
          <p className="font-bold text-[#11221B]">
            {isEn ? "What's New / Release Notes" : 'নতুন যা যুক্ত হয়েছে (Release Notes)'}
          </p>
          <p className="whitespace-pre-line leading-relaxed max-h-28 overflow-y-auto">
            {updateState.releaseNotes}
          </p>
        </div>
      )}

      {/* Update Now Action */}
      {hasUpdate && updateState.downloadUrl && (
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={updateState.downloadUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[42px] px-4 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm"
          >
            <Download className="w-4 h-4" />
            {isEn ? 'Update Now (Download APK)' : 'এখনই আপডেট করুন (APK ডাউনলোড)'}
          </a>
        </div>
      )}
    </section>
  );
}
