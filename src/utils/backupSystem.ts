/**
 * Complete Local Backup & Restore System for BatchFee.
 * Provides versioned backup envelopes, SHA-256 integrity checksums,
 * optional AES-256-GCM password encryption, record deduplication,
 * account compatibility checks, Backup History tracking, and
 * recoverable pre-restore Safety Snapshots. 100% offline.
 */

import { APP_VERSION, CURRENT_DATA_VERSION } from '../data/coachingData';
import type { AppData } from '../types';
import {
  type EncryptedBlobPayload,
  decryptPayloadWithPassword,
  encryptPayloadWithPassword,
  sha256Hex,
  utf8ByteLength,
} from './backupCrypto';
import { computeDashboardSummary, parseAndValidateBackup } from './coachingLogic';

export const BACKUP_APP_ID = 'com.hishabi.app';
export const BACKUP_FORMAT_MAGIC = 'batchfee-backup-envelope';
export const BACKUP_SCHEMA_VERSION = 3;
export const MAX_SUPPORTED_BACKUP_SCHEMA_VERSION = 3;
export const MAX_BACKUP_HISTORY_ENTRIES = 30;
export const MAX_BACKUP_FILE_BYTES = 25 * 1024 * 1024; // 25 MB

export const BACKUP_HISTORY_KEY_PREFIX = 'batchfee_backup_history_v1__';
export const SAFETY_SNAPSHOT_KEY_PREFIX = 'batchfee_safety_snapshot_v1__';

export interface BackupIntegrityMetadata {
  dataVersion: number;
  classesCount: number;
  batchesCount: number;
  studentsCount: number;
  otherFeeItemsCount: number;
  paymentsCount: number;
  incomesCount: number;
  expensesCount: number;
  teachersCount: number;
  teacherSalariesCount: number;
  refundsCount: number;
  attendanceCount: number;
  auditLogsCount: number;
  customRemindersCount: number;
  totalCollected: number;
  totalDue: number;
  hasLogo: boolean;
  hasDeveloperPhoto: boolean;
}

export interface BackupEnvelope {
  format: typeof BACKUP_FORMAT_MAGIC;
  applicationId: string;
  appVersion: string;
  backupSchemaVersion: number;
  createdAtISO: string;
  accountId: string;
  accountName: string;
  encrypted: false;
  integrityMetadata: BackupIntegrityMetadata;
  checksumSha256: string;
  payloadJson: string;
}

export interface EncryptedBackupEnvelope {
  format: typeof BACKUP_FORMAT_MAGIC;
  applicationId: string;
  appVersion: string;
  backupSchemaVersion: number;
  createdAtISO: string;
  accountId: string;
  accountName: string;
  encrypted: true;
  integrityMetadata: BackupIntegrityMetadata;
  checksumSha256: string; // SHA-256 of the plaintext payloadJson before encryption
  encryption: EncryptedBlobPayload;
}

export type AnyBackupEnvelope = BackupEnvelope | EncryptedBackupEnvelope;

export type BackupFileKind = 'encrypted' | 'versioned' | 'legacy' | 'invalid';

export interface InspectedBackupInfo {
  kind: BackupFileKind;
  applicationId?: string;
  appVersion?: string;
  backupSchemaVersion?: number;
  createdAtISO?: string;
  accountId?: string;
  accountName?: string;
  encrypted: boolean;
  integrityMetadata?: BackupIntegrityMetadata;
  errorCode?: 'empty' | 'invalid_json' | 'too_large' | 'unsupported_app' | 'unsupported_version' | 'incomplete_structure';
  errorMessageBn?: string;
  errorMessageEn?: string;
}

export type AccountCompatibility = 'same' | 'different' | 'unknown';

export interface VerifiedBackupResult {
  valid: boolean;
  kind: BackupFileKind;
  data?: AppData;
  encrypted: boolean;
  applicationId?: string;
  appVersion?: string;
  backupSchemaVersion?: number;
  createdAtISO?: string;
  accountId?: string;
  accountName?: string;
  accountCompatibility: AccountCompatibility;
  integrityMetadata?: BackupIntegrityMetadata;
  checksumVerified: boolean;
  duplicatesRemoved: number;
  errorCode?:
    | 'empty'
    | 'invalid_json'
    | 'too_large'
    | 'unsupported_app'
    | 'unsupported_version'
    | 'password_required'
    | 'wrong_password'
    | 'checksum_mismatch'
    | 'metadata_mismatch'
    | 'incomplete_structure';
  errorMessageBn?: string;
  errorMessageEn?: string;
}

export type BackupHistoryStatus =
  | 'available'
  | 'missing'
  | 'downloaded'
  | 'unverified'
  | 'failed';

export interface BackupHistoryEntry {
  id: string;
  filename: string;
  createdAtISO: string;
  sizeBytes: number;
  encrypted: boolean;
  locationLabel: string;
  uri?: string;
  persistablePermission?: boolean;
  status: BackupHistoryStatus;
  accountId: string;
  appVersion: string;
  backupSchemaVersion: number;
  checksumShort: string;
  recordsSummary: {
    students: number;
    batches: number;
    payments: number;
  };
  lastCheckedAtISO?: string;
}

export interface SafetySnapshot {
  createdAtISO: string;
  reason: 'before_restore';
  accountId: string;
  recordsSummary: {
    students: number;
    batches: number;
    payments: number;
  };
  checksumSha256: string;
  rawJson: string;
}

function safeStorageKey(prefix: string, accountId: string): string {
  const safe = (accountId || 'teacher-default').replace(/[^a-zA-Z0-9_-]/g, '_');
  return `${prefix}${safe}`;
}

/**
 * Sanitizes user-supplied backup filenames for Android SAF and web downloads.
 * Removes path traversal sequences and illegal filesystem characters.
 */
export function sanitizeBackupFilename(rawName: string, encrypted: boolean, fallbackDateISO?: string): string {
  const datePart = (fallbackDateISO || new Date().toISOString().slice(0, 10)).replace(/[^0-9-]/g, '');
  const baseDefault = `batchfee-backup-${datePart || 'local'}`;
  const cleanedInput = String(rawName || '')
    .trim()
    .replace(/\.\.+/g, '_')
    .replace(/[\\/:*?"<>|\u0000-\u001F]/g, '_')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[-_.]+|[-_.]+$/g, '');

  // Strip any existing json/bfbak suffix so we normalize cleanly
  const withoutExt = cleanedInput
    .replace(/\.bfbak\.json$/i, '')
    .replace(/\.bfbak$/i, '')
    .replace(/\.json$/i, '')
    .slice(0, 64);

  const stem = withoutExt || baseDefault;
  return encrypted ? `${stem}.bfbak.json` : `${stem}.json`;
}

/**
 * Deduplicates all array collections inside AppData by `id` while preserving the latest unique record.
 */
export function deduplicateAppData(data: AppData): { data: AppData; removed: number } {
  let removed = 0;

  const dedupeById = <T extends { id?: string }>(items?: T[]): T[] | undefined => {
    if (!items) return items;
    const seen = new Set<string>();
    const out: T[] = [];
    for (const item of items) {
      if (!item || typeof item !== 'object') continue;
      const key = typeof item.id === 'string' && item.id.trim() ? item.id : '';
      if (!key) {
        out.push(item);
        continue;
      }
      if (seen.has(key)) {
        removed += 1;
        continue;
      }
      seen.add(key);
      out.push(item);
    }
    return out;
  };

  const cleaned: AppData = {
    ...data,
    classes: dedupeById(data.classes) || [],
    batches: dedupeById(data.batches) || [],
    students: dedupeById(data.students) || [],
    otherFeeItems: dedupeById(data.otherFeeItems) || [],
    payments: dedupeById(data.payments) || [],
    incomes: dedupeById(data.incomes),
    expenses: dedupeById(data.expenses) || [],
    teachers: dedupeById(data.teachers),
    teacherSalaries: dedupeById(data.teacherSalaries),
    refunds: dedupeById(data.refunds),
    auditLogs: dedupeById(data.auditLogs),
    attendance: dedupeById(data.attendance) || [],
    customReminders: dedupeById(data.customReminders),
  };

  return { data: cleaned, removed };
}

/**
 * Computes consistent record counts and financial integrity totals from a snapshot.
 */
export function computeIntegrityMetadata(data: AppData): BackupIntegrityMetadata {
  const summary = computeDashboardSummary(data);
  return {
    dataVersion: data.version || CURRENT_DATA_VERSION,
    classesCount: data.classes?.length || 0,
    batchesCount: data.batches?.length || 0,
    studentsCount: data.students?.length || 0,
    otherFeeItemsCount: data.otherFeeItems?.length || 0,
    paymentsCount: data.payments?.length || 0,
    incomesCount: data.incomes?.length || 0,
    expensesCount: data.expenses?.length || 0,
    teachersCount: data.teachers?.length || 0,
    teacherSalariesCount: data.teacherSalaries?.length || 0,
    refundsCount: data.refunds?.length || 0,
    attendanceCount: data.attendance?.length || 0,
    auditLogsCount: data.auditLogs?.length || 0,
    customRemindersCount: data.customReminders?.length || 0,
    totalCollected: Math.round(summary.totalCollected * 100) / 100,
    totalDue: Math.round(summary.totalDue * 100) / 100,
    hasLogo: Boolean(data.settings?.logoDataUrl),
    hasDeveloperPhoto: Boolean(data.settings?.developerPhotoDataUrl),
  };
}

/**
 * Builds a complete, versioned, integrity-verified backup payload (optionally AES-256-GCM encrypted).
 */
export async function createBackupPayload(params: {
  data: AppData;
  accountId: string;
  accountName?: string;
  appVersion?: string;
  password?: string;
  createdAtISO?: string;
}): Promise<{
  serialized: string;
  envelope: AnyBackupEnvelope;
  sizeBytes: number;
  checksumSha256: string;
  encrypted: boolean;
}> {
  const createdAtISO = params.createdAtISO || new Date().toISOString();
  const appVersion = params.appVersion || APP_VERSION;
  const accountId = params.accountId || 'teacher-default';
  const accountName =
    (params.accountName || params.data.settings.centerName || params.data.settings.directorName || 'BatchFee').trim();

  // Take a clean consistent snapshot without mutating live state
  const { data: cleanData } = deduplicateAppData({
    ...params.data,
    version: CURRENT_DATA_VERSION,
    settings: {
      ...params.data.settings,
      lastBackupAt: createdAtISO,
    },
  });

  const payloadJson = JSON.stringify(cleanData);
  const checksumSha256 = await sha256Hex(payloadJson);
  const integrityMetadata = computeIntegrityMetadata(cleanData);

  let envelope: AnyBackupEnvelope;
  const pwd = (params.password || '').trim();

  if (pwd.length > 0) {
    const encryption = await encryptPayloadWithPassword(payloadJson, pwd);
    envelope = {
      format: BACKUP_FORMAT_MAGIC,
      applicationId: BACKUP_APP_ID,
      appVersion,
      backupSchemaVersion: BACKUP_SCHEMA_VERSION,
      createdAtISO,
      accountId,
      accountName,
      encrypted: true,
      integrityMetadata,
      checksumSha256,
      encryption,
    };
  } else {
    envelope = {
      format: BACKUP_FORMAT_MAGIC,
      applicationId: BACKUP_APP_ID,
      appVersion,
      backupSchemaVersion: BACKUP_SCHEMA_VERSION,
      createdAtISO,
      accountId,
      accountName,
      encrypted: false,
      integrityMetadata,
      checksumSha256,
      payloadJson,
    };
  }

  const serialized = JSON.stringify(envelope, null, 2);
  const sizeBytes = utf8ByteLength(serialized);
  return {
    serialized,
    envelope,
    sizeBytes,
    checksumSha256,
    encrypted: envelope.encrypted,
  };
}

/**
 * Inspects a raw backup file synchronously without requiring a password.
 * Detects encrypted envelopes, versioned envelopes, legacy v1/v2 JSON, or corrupted files.
 */
export function inspectBackupFile(raw: string): InspectedBackupInfo {
  if (!raw || !raw.trim()) {
    return {
      kind: 'invalid',
      encrypted: false,
      errorCode: 'empty',
      errorMessageBn: 'নির্বাচিত ব্যাকআপ ফাইলটি খালি।',
      errorMessageEn: 'The selected backup file is empty.',
    };
  }

  if (utf8ByteLength(raw) > MAX_BACKUP_FILE_BYTES) {
    return {
      kind: 'invalid',
      encrypted: false,
      errorCode: 'too_large',
      errorMessageBn: 'ব্যাকআপ ফাইলটি অতিরিক্ত বড় (সর্বোচ্চ ২৫ এমবি)।',
      errorMessageEn: 'Backup file is too large (max 25 MB).',
    };
  }

  let parsed: Record<string, unknown>;
  try {
    const value = JSON.parse(raw);
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new Error('not_object');
    }
    parsed = value as Record<string, unknown>;
  } catch {
    return {
      kind: 'invalid',
      encrypted: false,
      errorCode: 'invalid_json',
      errorMessageBn: 'ফাইলটি ক্ষতিগ্রস্ত বা সঠিক JSON ব্যাকআপ নয়।',
      errorMessageEn: 'The file is corrupted or not a valid JSON backup.',
    };
  }

  // Case 1: Versioned BatchFee Backup Envelope (encrypted or plain)
  if (parsed.format === BACKUP_FORMAT_MAGIC) {
    if (parsed.applicationId !== BACKUP_APP_ID) {
      return {
        kind: 'invalid',
        encrypted: false,
        errorCode: 'unsupported_app',
        errorMessageBn: 'এই ব্যাকআপ ফাইলটি BatchFee অ্যাপের নয়।',
        errorMessageEn: 'This backup file does not belong to BatchFee.',
      };
    }

    const schemaVersion = Number(parsed.backupSchemaVersion);
    if (
      !Number.isFinite(schemaVersion) ||
      schemaVersion < 1 ||
      schemaVersion > MAX_SUPPORTED_BACKUP_SCHEMA_VERSION
    ) {
      return {
        kind: 'invalid',
        encrypted: Boolean(parsed.encrypted),
        errorCode: 'unsupported_version',
        errorMessageBn: 'এই ব্যাকআপ সংস্করণটি বর্তমান অ্যাপের সাথে সামঞ্জস্যপূর্ণ নয়। অ্যাপ আপডেট করুন।',
        errorMessageEn: 'This backup schema version is not supported. Please update the app.',
      };
    }

    const encrypted = Boolean(parsed.encrypted);
    return {
      kind: encrypted ? 'encrypted' : 'versioned',
      applicationId: String(parsed.applicationId),
      appVersion: typeof parsed.appVersion === 'string' ? parsed.appVersion : undefined,
      backupSchemaVersion: schemaVersion,
      createdAtISO: typeof parsed.createdAtISO === 'string' ? parsed.createdAtISO : undefined,
      accountId: typeof parsed.accountId === 'string' ? parsed.accountId : undefined,
      accountName: typeof parsed.accountName === 'string' ? parsed.accountName : undefined,
      encrypted,
      integrityMetadata:
        parsed.integrityMetadata && typeof parsed.integrityMetadata === 'object'
          ? (parsed.integrityMetadata as BackupIntegrityMetadata)
          : undefined,
    };
  }

  // Case 2: Legacy BatchFee v1/v2 raw AppData JSON
  const legacyCheck = parseAndValidateBackup(raw);
  if (legacyCheck.valid && legacyCheck.data) {
    return {
      kind: 'legacy',
      encrypted: false,
      backupSchemaVersion: legacyCheck.data.version || 2,
      createdAtISO: legacyCheck.data.settings.lastBackupAt,
      accountName: legacyCheck.data.settings.centerName,
      integrityMetadata: computeIntegrityMetadata(legacyCheck.data),
    };
  }

  return {
    kind: 'invalid',
    encrypted: false,
    errorCode: 'incomplete_structure',
    errorMessageBn: 'ব্যাকআপ ফাইলের কাঠামো অসম্পূর্ণ বা সঠিক BatchFee ফাইল নয়।',
    errorMessageEn: 'Incomplete backup structure or invalid BatchFee backup file.',
  };
}

/**
 * Full verification, optional decryption, SHA-256 checksum check,
 * record deduplication, and account compatibility analysis.
 */
export async function verifyAndDecodeBackup(params: {
  raw: string;
  password?: string;
  currentAccountId?: string;
}): Promise<VerifiedBackupResult> {
  const info = inspectBackupFile(params.raw);
  if (info.kind === 'invalid') {
    return {
      valid: false,
      kind: 'invalid',
      encrypted: info.encrypted,
      accountCompatibility: 'unknown',
      checksumVerified: false,
      duplicatesRemoved: 0,
      errorCode: info.errorCode,
      errorMessageBn: info.errorMessageBn,
      errorMessageEn: info.errorMessageEn,
    };
  }

  // Legacy unencrypted backup
  if (info.kind === 'legacy') {
    const legacy = parseAndValidateBackup(params.raw);
    if (!legacy.valid || !legacy.data) {
      return {
        valid: false,
        kind: 'invalid',
        encrypted: false,
        accountCompatibility: 'unknown',
        checksumVerified: false,
        duplicatesRemoved: 0,
        errorCode: 'incomplete_structure',
        errorMessageBn: legacy.error || 'ব্যাকআপ ফাইলটি সঠিক নয়।',
        errorMessageEn: 'Invalid legacy backup file.',
      };
    }
    const { data: deduped, removed } = deduplicateAppData(legacy.data);
    return {
      valid: true,
      kind: 'legacy',
      data: deduped,
      encrypted: false,
      backupSchemaVersion: deduped.version || 2,
      createdAtISO: deduped.settings.lastBackupAt,
      accountName: deduped.settings.centerName,
      accountCompatibility: 'unknown',
      integrityMetadata: computeIntegrityMetadata(deduped),
      checksumVerified: false,
      duplicatesRemoved: removed,
    };
  }

  // Versioned envelope (plain or encrypted)
  const parsed = JSON.parse(params.raw) as AnyBackupEnvelope;
  let payloadJson: string;

  if (parsed.encrypted) {
    const pwd = (params.password || '').trim();
    if (!pwd) {
      return {
        valid: false,
        kind: 'encrypted',
        encrypted: true,
        applicationId: info.applicationId,
        appVersion: info.appVersion,
        backupSchemaVersion: info.backupSchemaVersion,
        createdAtISO: info.createdAtISO,
        accountId: info.accountId,
        accountName: info.accountName,
        accountCompatibility: evaluateAccountCompatibility(info.accountId, params.currentAccountId),
        integrityMetadata: info.integrityMetadata,
        checksumVerified: false,
        duplicatesRemoved: 0,
        errorCode: 'password_required',
        errorMessageBn: 'এই ব্যাকআপ ফাইলটি পাসওয়ার্ড দিয়ে সুরক্ষিত। অনুগ্রহ করে পাসওয়ার্ড দিন।',
        errorMessageEn: 'This backup file is password-protected. Please enter the password.',
      };
    }

    try {
      payloadJson = await decryptPayloadWithPassword(parsed.encryption, pwd);
    } catch {
      return {
        valid: false,
        kind: 'encrypted',
        encrypted: true,
        applicationId: info.applicationId,
        appVersion: info.appVersion,
        backupSchemaVersion: info.backupSchemaVersion,
        createdAtISO: info.createdAtISO,
        accountId: info.accountId,
        accountName: info.accountName,
        accountCompatibility: evaluateAccountCompatibility(info.accountId, params.currentAccountId),
        integrityMetadata: info.integrityMetadata,
        checksumVerified: false,
        duplicatesRemoved: 0,
        errorCode: 'wrong_password',
        errorMessageBn: 'ভুল পাসওয়ার্ড অথবা ব্যাকআপ ফাইলটি ক্ষতিগ্রস্ত। অনুগ্রহ করে সঠিক পাসওয়ার্ড দিন।',
        errorMessageEn: 'Incorrect password or corrupted backup file. Please try again.',
      };
    }
  } else {
    payloadJson = typeof parsed.payloadJson === 'string' ? parsed.payloadJson : '';
  }

  // Verify SHA-256 checksum
  const expectedChecksum = typeof parsed.checksumSha256 === 'string' ? parsed.checksumSha256 : '';
  if (!payloadJson || !expectedChecksum) {
    return {
      valid: false,
      kind: info.kind,
      encrypted: info.encrypted,
      accountCompatibility: evaluateAccountCompatibility(info.accountId, params.currentAccountId),
      checksumVerified: false,
      duplicatesRemoved: 0,
      errorCode: 'checksum_mismatch',
      errorMessageBn: 'ব্যাকআপ ফাইলের অখণ্ডতা (Checksum) তথ্য অনুপস্থিত।',
      errorMessageEn: 'Backup integrity checksum metadata is missing.',
    };
  }

  const actualChecksum = await sha256Hex(payloadJson);
  if (actualChecksum !== expectedChecksum.toLowerCase()) {
    return {
      valid: false,
      kind: info.kind,
      encrypted: info.encrypted,
      accountCompatibility: evaluateAccountCompatibility(info.accountId, params.currentAccountId),
      checksumVerified: false,
      duplicatesRemoved: 0,
      errorCode: 'checksum_mismatch',
      errorMessageBn:
        'ব্যাকআপ ফাইলটি পরিবর্তিত বা ক্ষতিগ্রস্ত হয়েছে (Checksum মিলেনি)। নিরাপত্তার জন্য রিস্টোর বাতিল করা হয়েছে।',
      errorMessageEn:
        'Backup integrity check failed (checksum mismatch). Restore cancelled for safety.',
    };
  }

  const validated = parseAndValidateBackup(payloadJson);
  if (!validated.valid || !validated.data) {
    return {
      valid: false,
      kind: info.kind,
      encrypted: info.encrypted,
      accountCompatibility: evaluateAccountCompatibility(info.accountId, params.currentAccountId),
      checksumVerified: true,
      duplicatesRemoved: 0,
      errorCode: 'incomplete_structure',
      errorMessageBn: validated.error || 'ব্যাকআপের ভেতরের ডেটা অসম্পূর্ণ।',
      errorMessageEn: 'Backup database payload is incomplete or invalid.',
    };
  }

  // Cross-check key integrity metadata counts if present
  if (info.integrityMetadata) {
    const meta = info.integrityMetadata;
    const rawStudents = validated.data.students.length;
    const rawBatches = validated.data.batches.length;
    const rawPayments = validated.data.payments.length;
    if (
      (typeof meta.studentsCount === 'number' && meta.studentsCount !== rawStudents) ||
      (typeof meta.batchesCount === 'number' && meta.batchesCount !== rawBatches) ||
      (typeof meta.paymentsCount === 'number' && meta.paymentsCount !== rawPayments)
    ) {
      return {
        valid: false,
        kind: info.kind,
        encrypted: info.encrypted,
        accountCompatibility: evaluateAccountCompatibility(info.accountId, params.currentAccountId),
        checksumVerified: true,
        duplicatesRemoved: 0,
        errorCode: 'metadata_mismatch',
        errorMessageBn: 'ব্যাকআপ ফাইলের মেটাডেটা ও রেকর্ডের সংখ্যা মিলছে না। ফাইলটি ক্ষতিগ্রস্ত হতে পারে।',
        errorMessageEn: 'Backup record counts do not match integrity metadata.',
      };
    }
  }

  const { data: deduped, removed } = deduplicateAppData(validated.data);
  return {
    valid: true,
    kind: info.kind,
    data: deduped,
    encrypted: info.encrypted,
    applicationId: info.applicationId,
    appVersion: info.appVersion,
    backupSchemaVersion: info.backupSchemaVersion,
    createdAtISO: info.createdAtISO,
    accountId: info.accountId,
    accountName: info.accountName,
    accountCompatibility: evaluateAccountCompatibility(info.accountId, params.currentAccountId),
    integrityMetadata: computeIntegrityMetadata(deduped),
    checksumVerified: true,
    duplicatesRemoved: removed,
  };
}

function evaluateAccountCompatibility(
  backupAccountId?: string,
  currentAccountId?: string
): AccountCompatibility {
  if (!backupAccountId || !currentAccountId) return 'unknown';
  return backupAccountId === currentAccountId ? 'same' : 'different';
}

/* ===========================
 * Safety Snapshot Management
 * =========================== */

export async function createAndVerifySafetySnapshot(
  accountId: string,
  currentData: AppData
): Promise<{ ok: boolean; snapshot?: SafetySnapshot; error?: string }> {
  try {
    if (typeof localStorage === 'undefined') {
      return { ok: false, error: 'localStorage unavailable' };
    }
    const rawJson = JSON.stringify(currentData);
    const checksumSha256 = await sha256Hex(rawJson);
    const snapshot: SafetySnapshot = {
      createdAtISO: new Date().toISOString(),
      reason: 'before_restore',
      accountId: accountId || 'teacher-default',
      recordsSummary: {
        students: currentData.students.length,
        batches: currentData.batches.length,
        payments: currentData.payments.length,
      },
      checksumSha256,
      rawJson,
    };
    const key = safeStorageKey(SAFETY_SNAPSHOT_KEY_PREFIX, accountId);
    const serialized = JSON.stringify(snapshot);
    localStorage.setItem(key, serialized);

    // Read back to verify persistence succeeded cleanly
    const readBack = localStorage.getItem(key);
    if (!readBack || readBack !== serialized) {
      return { ok: false, error: 'Safety snapshot write verification failed.' };
    }
    return { ok: true, snapshot };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to create safety snapshot.',
    };
  }
}

export function loadSafetySnapshot(accountId: string): SafetySnapshot | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(safeStorageKey(SAFETY_SNAPSHOT_KEY_PREFIX, accountId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SafetySnapshot;
    if (!parsed || typeof parsed.rawJson !== 'string' || !parsed.checksumSha256) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function decodeSafetySnapshot(
  snapshot: SafetySnapshot
): Promise<{ ok: boolean; data?: AppData; error?: string }> {
  try {
    const actual = await sha256Hex(snapshot.rawJson);
    if (actual !== snapshot.checksumSha256) {
      return { ok: false, error: 'Safety snapshot checksum mismatch.' };
    }
    const parsed = parseAndValidateBackup(snapshot.rawJson);
    if (!parsed.valid || !parsed.data) {
      return { ok: false, error: 'Safety snapshot data is corrupted.' };
    }
    return { ok: true, data: parsed.data };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to read safety snapshot.',
    };
  }
}

export function clearSafetySnapshot(accountId: string): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.removeItem(safeStorageKey(SAFETY_SNAPSHOT_KEY_PREFIX, accountId));
  } catch {
    // ignore
  }
}

/* ===========================
 * Backup History Management
 * =========================== */

export function loadBackupHistory(accountId: string): BackupHistoryEntry[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(safeStorageKey(BACKUP_HISTORY_KEY_PREFIX, accountId));
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr.filter((e): e is BackupHistoryEntry => Boolean(e && typeof e.id === 'string' && typeof e.filename === 'string'));
  } catch {
    return [];
  }
}

export function saveBackupHistory(accountId: string, entries: BackupHistoryEntry[]): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const trimmed = entries.slice(0, MAX_BACKUP_HISTORY_ENTRIES);
    localStorage.setItem(safeStorageKey(BACKUP_HISTORY_KEY_PREFIX, accountId), JSON.stringify(trimmed));
  } catch {
    // ignore quota issues cleanly
  }
}

export function appendBackupHistory(accountId: string, entry: BackupHistoryEntry): BackupHistoryEntry[] {
  const existing = loadBackupHistory(accountId);
  const next = [entry, ...existing.filter((x) => x.id !== entry.id)].slice(0, MAX_BACKUP_HISTORY_ENTRIES);
  saveBackupHistory(accountId, next);
  return next;
}

export function updateBackupHistoryStatus(
  accountId: string,
  entryId: string,
  patch: Partial<Pick<BackupHistoryEntry, 'status' | 'sizeBytes' | 'locationLabel' | 'lastCheckedAtISO'>>
): BackupHistoryEntry[] {
  const existing = loadBackupHistory(accountId);
  const next = existing.map((item) => (item.id === entryId ? { ...item, ...patch } : item));
  saveBackupHistory(accountId, next);
  return next;
}

export function removeBackupHistoryEntry(accountId: string, entryId: string): BackupHistoryEntry[] {
  const existing = loadBackupHistory(accountId);
  const next = existing.filter((item) => item.id !== entryId);
  saveBackupHistory(accountId, next);
  return next;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
