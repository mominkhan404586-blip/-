import type { AppData } from '../types';
import { getTodayISO, serializeBackup } from './coachingLogic';

export const BACKUP_REMINDER_INTERVAL_DAYS = 7;
export const BACKUP_REMINDER_INTERVAL_MS =
  BACKUP_REMINDER_INTERVAL_DAYS * 24 * 60 * 60 * 1000;
export const BACKUP_REMINDER_KEY_PREFIX = 'batchfee_backup_reminder_v1__';

export interface BackupReminderState {
  lastShownAtISO?: string;
  lastDismissedAtISO?: string;
  lastDownloadedAtISO?: string;
  forceShowOnNextLogin?: boolean;
}

export interface BackupReminderDecision {
  shouldShow: boolean;
  reason: 'first_account' | 'interval_due' | 'none';
  daysSinceLastBackup?: number;
}

function getReminderStorageKey(teacherId: string): string {
  const safeId = (teacherId || 'default').trim() || 'default';
  return `${BACKUP_REMINDER_KEY_PREFIX}${safeId}`;
}

function parseTimestamp(iso?: string): number | null {
  if (!iso || typeof iso !== 'string') return null;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : null;
}

export function loadBackupReminderState(teacherId: string): BackupReminderState {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = localStorage.getItem(getReminderStorageKey(teacherId));
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Partial<BackupReminderState>;
    return {
      lastShownAtISO:
        typeof parsed.lastShownAtISO === 'string' ? parsed.lastShownAtISO : undefined,
      lastDismissedAtISO:
        typeof parsed.lastDismissedAtISO === 'string' ? parsed.lastDismissedAtISO : undefined,
      lastDownloadedAtISO:
        typeof parsed.lastDownloadedAtISO === 'string' ? parsed.lastDownloadedAtISO : undefined,
      forceShowOnNextLogin: Boolean(parsed.forceShowOnNextLogin),
    };
  } catch {
    return {};
  }
}

export function saveBackupReminderState(
  teacherId: string,
  state: BackupReminderState
): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(getReminderStorageKey(teacherId), JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function markBackupReminderForNewAccount(teacherId: string): BackupReminderState {
  const prev = loadBackupReminderState(teacherId);
  const next: BackupReminderState = {
    ...prev,
    forceShowOnNextLogin: true,
  };
  saveBackupReminderState(teacherId, next);
  return next;
}

export function markBackupReminderDismissed(
  teacherId: string,
  nowISO = new Date().toISOString()
): BackupReminderState {
  const prev = loadBackupReminderState(teacherId);
  const next: BackupReminderState = {
    ...prev,
    lastShownAtISO: nowISO,
    lastDismissedAtISO: nowISO,
    forceShowOnNextLogin: false,
  };
  saveBackupReminderState(teacherId, next);
  return next;
}

export function markBackupReminderDownloaded(
  teacherId: string,
  nowISO = new Date().toISOString()
): BackupReminderState {
  const prev = loadBackupReminderState(teacherId);
  const next: BackupReminderState = {
    ...prev,
    lastShownAtISO: nowISO,
    lastDownloadedAtISO: nowISO,
    forceShowOnNextLogin: false,
  };
  saveBackupReminderState(teacherId, next);
  return next;
}

/**
 * Decides whether to display the local-storage backup warning modal.
 * Shows immediately after account creation / first login, and repeats every 7 days
 * after the latest dismissal or backup download.
 */
export function shouldShowBackupReminder(
  state: BackupReminderState,
  lastBackupAtISO?: string,
  nowMs = Date.now()
): BackupReminderDecision {
  const backupMs = parseTimestamp(lastBackupAtISO) ?? parseTimestamp(state.lastDownloadedAtISO);
  const daysSinceLastBackup =
    backupMs !== null && nowMs >= backupMs
      ? Math.floor((nowMs - backupMs) / (24 * 60 * 60 * 1000))
      : undefined;

  if (state.forceShowOnNextLogin) {
    return {
      shouldShow: true,
      reason: 'first_account',
      daysSinceLastBackup,
    };
  }

  const anchors = [
    parseTimestamp(state.lastDismissedAtISO),
    parseTimestamp(state.lastDownloadedAtISO),
    parseTimestamp(lastBackupAtISO),
  ].filter((t): t is number => t !== null);

  if (anchors.length === 0) {
    return {
      shouldShow: true,
      reason: 'first_account',
      daysSinceLastBackup: undefined,
    };
  }

  const latestAnchorMs = Math.max(...anchors);
  if (nowMs - latestAnchorMs >= BACKUP_REMINDER_INTERVAL_MS) {
    return {
      shouldShow: true,
      reason: 'interval_due',
      daysSinceLastBackup,
    };
  }

  return {
    shouldShow: false,
    reason: 'none',
    daysSinceLastBackup,
  };
}

/**
 * Triggers a client-side JSON backup download using the exact same format
 * as MoreView's Backup & Restore tool so files restore seamlessly.
 */
export function downloadAppBackupJson(data: AppData): string {
  const json = serializeBackup(data);
  const fileName = `batchfee-backup-${getTodayISO()}.json`;
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return fileName;
}
