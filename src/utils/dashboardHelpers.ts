import type { AppLanguage, Batch, BatchSummary } from '../types';
import { DIRECT_APK_DOWNLOAD_URL } from './appUpdate';
import { formatCurrency } from './coachingLogic';
import { resolveEffectiveTimeZone } from './dateSystem';
import { GOOGLE_PLAY_STORE_URL } from './distribution';

export const HIDE_BALANCE_STORAGE_KEY = 'batchfee_hide_balance_v1';
export const DEFAULT_SHARED_WEB_APP_URL =
  'https://ais-pre-4e3lrmhby3svfjnddndj4t-330930593587.asia-east1.run.app';

const WEEKDAY_TOKENS: Array<{
  index: number; // 0 = Sun ... 6 = Sat
  bn: string[];
  en: string[];
  labelBn: string;
  labelEn: string;
}> = [
  { index: 0, bn: ['রবি', 'রবিবার'], en: ['sun', 'sunday'], labelBn: 'রবিবার', labelEn: 'Sunday' },
  { index: 1, bn: ['সোম', 'সোমবার'], en: ['mon', 'monday'], labelBn: 'সোমবার', labelEn: 'Monday' },
  { index: 2, bn: ['মঙ্গল', 'মঙ্গলবার'], en: ['tue', 'tues', 'tuesday'], labelBn: 'মঙ্গলবার', labelEn: 'Tuesday' },
  { index: 3, bn: ['বুধ', 'বুধবার'], en: ['wed', 'wednesday'], labelBn: ['বুধবার'][0], labelEn: 'Wednesday' },
  { index: 4, bn: ['বৃহ', 'বৃহস্পতি', 'বৃহঃ', 'বৃহস্পতিবার'], en: ['thu', 'thur', 'thurs', 'thursday'], labelBn: 'বৃহস্পতিবার', labelEn: 'Thursday' },
  { index: 5, bn: ['শুক্র', 'শুক্রবার'], en: ['fri', 'friday'], labelBn: 'শুক্রবার', labelEn: 'Friday' },
  { index: 6, bn: ['শনি', 'শনিবার'], en: ['sat', 'saturday'], labelBn: 'শনিবার', labelEn: 'Saturday' },
];

export function formatMaybeHiddenCurrency(amount: number, hidden: boolean): string {
  if (hidden) return '৳ ••••';
  return formatCurrency(amount);
}

export function loadHideBalancePreference(): boolean {
  try {
    if (typeof localStorage === 'undefined') return false;
    return localStorage.getItem(HIDE_BALANCE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveHideBalancePreference(hidden: boolean): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(HIDE_BALANCE_STORAGE_KEY, hidden ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
}

export function getWeekdayIndexInTimeZone(date = new Date(), timeZone?: string): number {
  try {
    const tz = resolveEffectiveTimeZone(timeZone);
    const short = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      weekday: 'short',
    })
      .format(date)
      .toLowerCase();
    const match = WEEKDAY_TOKENS.find((w) => w.en.includes(short));
    if (match) return match.index;
  } catch {
    // fallback below
  }
  return date.getDay();
}

export function getWeekdayLabel(index: number, lang: AppLanguage): string {
  const found = WEEKDAY_TOKENS.find((w) => w.index === index) || WEEKDAY_TOKENS[0];
  return lang === 'en' ? found.labelEn : found.labelBn;
}

export function doesBatchMeetOnWeekday(batch: Pick<Batch, 'selectedDays' | 'schedule'>, weekdayIndex: number): boolean {
  const token = WEEKDAY_TOKENS.find((w) => w.index === weekdayIndex);
  if (!token) return false;

  const combinedParts: string[] = [];
  if (Array.isArray(batch.selectedDays) && batch.selectedDays.length > 0) {
    combinedParts.push(batch.selectedDays.join(' '));
  }
  if (typeof batch.schedule === 'string' && batch.schedule.trim()) {
    combinedParts.push(batch.schedule);
  }
  const normalized = combinedParts.join(' ').toLowerCase().trim();
  if (!normalized) return false;

  if (
    normalized.includes('প্রতিদিন') ||
    normalized.includes('daily') ||
    normalized.includes('every day') ||
    normalized.includes('everyday')
  ) {
    return true;
  }

  for (const bnTok of token.bn) {
    if (normalized.includes(bnTok)) return true;
  }

  for (const enTok of token.en) {
    const re = new RegExp(`\\b${enTok}\\b`, 'i');
    if (re.test(normalized)) return true;
  }

  return false;
}

export function getTodayScheduledBatches(
  batchSummaries: BatchSummary[],
  now = new Date(),
  timeZone?: string
): {
  weekdayIndex: number;
  matches: BatchSummary[];
  hasExplicitScheduleMatch: boolean;
} {
  const weekdayIndex = getWeekdayIndexInTimeZone(now, timeZone);
  const openBatches = batchSummaries.filter((item) => item.batch.active !== false);
  const matches = openBatches.filter((item) => doesBatchMeetOnWeekday(item.batch, weekdayIndex));
  if (matches.length > 0) {
    return { weekdayIndex, matches, hasExplicitScheduleMatch: true };
  }
  return {
    weekdayIndex,
    matches: [],
    hasExplicitScheduleMatch: false,
  };
}

export interface BackupFreshnessInfo {
  status: 'fresh' | 'due' | 'never';
  daysAgo?: number;
  labelBn: string;
  labelEn: string;
}

export function computeBackupFreshness(
  lastBackupAtISO?: string,
  now = new Date()
): BackupFreshnessInfo {
  if (!lastBackupAtISO) {
    return {
      status: 'never',
      labelBn: 'এখনো ব্যাকআপ নেওয়া হয়নি',
      labelEn: 'No backup taken yet',
    };
  }
  const dt = new Date(lastBackupAtISO);
  if (Number.isNaN(dt.getTime())) {
    return {
      status: 'never',
      labelBn: 'এখনো ব্যাকআপ নেওয়া হয়নি',
      labelEn: 'No backup taken yet',
    };
  }
  const diffMs = Math.max(0, now.getTime() - dt.getTime());
  const daysAgo = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (daysAgo === 0) {
    return {
      status: 'fresh',
      daysAgo: 0,
      labelBn: 'আজ ব্যাকআপ নেওয়া হয়েছে',
      labelEn: 'Backed up today',
    };
  }
  if (daysAgo === 1) {
    return {
      status: 'fresh',
      daysAgo: 1,
      labelBn: 'গতকাল ব্যাকআপ নেওয়া হয়েছে',
      labelEn: 'Backed up yesterday',
    };
  }
  if (daysAgo <= 7) {
    return {
      status: 'fresh',
      daysAgo,
      labelBn: `${daysAgo} দিন আগে ব্যাকআপ`,
      labelEn: `Backed up ${daysAgo}d ago`,
    };
  }
  return {
    status: 'due',
    daysAgo,
    labelBn: `${daysAgo} দিন আগে ব্যাকআপ — এখনই নিন`,
    labelEn: `${daysAgo}d since backup — back up now`,
  };
}

export interface AppSharePayload {
  title: string;
  message: string;
  webUrl: string;
  apkUrl: string;
  fullText: string;
  whatsappUrl: string;
  facebookUrl: string;
  messengerUrl: string;
  telegramUrl: string;
  emailUrl: string;
}

export function buildAppSharePayload(params: {
  lang: AppLanguage;
  webUrl?: string;
  apkUrl?: string;
  isPlayStore?: boolean;
}): AppSharePayload {
  const { lang, isPlayStore = false } = params;
  const webUrl = (params.webUrl || DEFAULT_SHARED_WEB_APP_URL).trim();
  const apkUrl = (
    params.apkUrl || (isPlayStore ? GOOGLE_PLAY_STORE_URL : DIRECT_APK_DOWNLOAD_URL)
  ).trim();

  const title =
    lang === 'en'
      ? 'BatchFee — Smart Coaching & Fee Management'
      : 'BatchFee — স্মার্ট কোচিং ও ফি ব্যবস্থাপনা';

  const message =
    lang === 'en'
      ? 'Manage students, batches, tuition fees, attendance & accounts easily offline with BatchFee! Optional Google Drive backup & encrypted local backup included.'
      : 'BatchFee দিয়ে সহজেই শিক্ষার্থী, ব্যাচ, টিউশন ফি, হাজিরা ও হিসাব-নিকাশ পরিচালনা করুন অফলাইনে! সাথে রয়েছে Google Drive ও নিরাপদ লোকাল ব্যাকআপ সুবিধা।';

  const downloadLabel = isPlayStore ? 'Google Play Store' : 'Android APK';
  const fullText = `${title}\n${message}\n\n📲 ${downloadLabel}: ${apkUrl}\n🌐 Web App: ${webUrl}`;
  const encodedText = encodeURIComponent(fullText);
  const encodedUrl = encodeURIComponent(apkUrl);
  const encodedQuote = encodeURIComponent(`${title} — ${message}`);

  return {
    title,
    message,
    webUrl,
    apkUrl,
    fullText,
    whatsappUrl: `https://wa.me/?text=${encodedText}`,
    facebookUrl: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedQuote}`,
    messengerUrl: `fb-messenger://share/?link=${encodedUrl}`,
    telegramUrl: `https://t.me/share/url?url=${encodedUrl}&text=${encodeURIComponent(`${title}\n${message}`)}`,
    emailUrl: `mailto:?subject=${encodeURIComponent(title)}&body=${encodedText}`,
  };
}
