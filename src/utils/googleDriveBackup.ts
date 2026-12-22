/**
 * Google Drive AppData backup helpers and Drive v3 REST client.
 *
 * Uses the least-privilege `drive.appdata` scope so backups stay strictly
 * inside BatchFee's hidden private folder in the user's Google Drive —
 * the app can never browse, read, or modify the user's personal Drive files.
 *
 * OAuth access tokens are NEVER persisted in this module or localStorage.
 */

export const GOOGLE_DRIVE_SCOPES = [
  'https://www.googleapis.com/auth/drive.appdata',
] as const;

export const DRIVE_BACKUP_PREFIX = 'batchfee-cloud-backup-';
export const DRIVE_BACKUP_MIME = 'application/json';
export const DRIVE_CLOUD_META_KEY_PREFIX = 'batchfee_cloud_backup_meta_v1_';

const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';
const SAFE_DRIVE_FILE_ID_RE = /^[a-zA-Z0-9_-]{4,200}$/;

export interface DriveBackupFile {
  id: string;
  name: string;
  modifiedTime?: string;
  createdTime?: string;
  sizeBytes?: number;
  appProperties?: {
    accountName?: string;
    teacherId?: string;
    appVersion?: string;
    studentsCount?: string;
    batchesCount?: string;
    paymentsCount?: string;
    encrypted?: string;
    checksumShort?: string;
  };
}

export interface LocalCloudBackupMeta {
  lastSyncedAtISO?: string;
  lastFileId?: string;
  lastFileName?: string;
  lastSizeBytes?: number;
  lastAccountEmail?: string;
  studentsCount?: number;
  batchesCount?: number;
  paymentsCount?: number;
  reminderEnabled?: boolean;
}

export class DriveAuthExpiredError extends Error {
  constructor(message = 'Google Drive session expired. Please sign in again.') {
    super(message);
    this.name = 'DriveAuthExpiredError';
  }
}

export class DriveApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'DriveApiError';
    this.status = status;
  }
}

export function isValidDriveFileId(fileId?: string): boolean {
  return Boolean(fileId && SAFE_DRIVE_FILE_ID_RE.test(fileId));
}

export function isDriveBackupFilename(name?: string): boolean {
  if (!name) return false;
  return name.startsWith(DRIVE_BACKUP_PREFIX) && name.toLowerCase().endsWith('.json');
}

export function sanitizeSlug(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  return cleaned || 'account';
}

export function buildDriveBackupFilename(
  teacherId: string,
  createdAtISO = new Date().toISOString()
): string {
  const safeId = sanitizeSlug(teacherId);
  const datePart = createdAtISO.slice(0, 10).replace(/[^0-9-]/g, '') || 'backup';
  const timePart = createdAtISO.slice(11, 19).replace(/:/g, '') || '000000';
  return `${DRIVE_BACKUP_PREFIX}${safeId}-${datePart}-${timePart}.bfbak.json`;
}

export function sortDriveBackupsNewestFirst(files: DriveBackupFile[]): DriveBackupFile[] {
  return [...files].sort((a, b) => {
    const tA = new Date(a.modifiedTime || a.createdTime || 0).getTime() || 0;
    const tB = new Date(b.modifiedTime || b.createdTime || 0).getTime() || 0;
    return tB - tA;
  });
}

export function parseDriveFileItem(raw: Record<string, unknown>): DriveBackupFile | null {
  const id = typeof raw.id === 'string' ? raw.id : '';
  const name = typeof raw.name === 'string' ? raw.name : '';
  if (!isValidDriveFileId(id) || !name) return null;
  const sizeNum =
    typeof raw.size === 'string'
      ? Number.parseInt(raw.size, 10)
      : typeof raw.size === 'number'
        ? raw.size
        : undefined;
  const appProps =
    raw.appProperties && typeof raw.appProperties === 'object'
      ? (raw.appProperties as DriveBackupFile['appProperties'])
      : undefined;
  return {
    id,
    name,
    modifiedTime: typeof raw.modifiedTime === 'string' ? raw.modifiedTime : undefined,
    createdTime: typeof raw.createdTime === 'string' ? raw.createdTime : undefined,
    sizeBytes: Number.isFinite(sizeNum) ? sizeNum : undefined,
    appProperties: appProps,
  };
}

export function buildDriveMultipartBody(params: {
  metadata: Record<string, unknown>;
  jsonContent: string;
  boundary: string;
}): string {
  const { metadata, jsonContent, boundary } = params;
  return [
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    JSON.stringify(metadata),
    `--${boundary}`,
    `Content-Type: ${DRIVE_BACKUP_MIME}; charset=UTF-8`,
    '',
    jsonContent,
    `--${boundary}--`,
    '',
  ].join('\r\n');
}

export function extractDriveErrorMessage(status: number, bodyText: string): string {
  try {
    const parsed = JSON.parse(bodyText) as { error?: { message?: string } };
    if (parsed?.error?.message) return parsed.error.message;
  } catch {
    // fallback to friendly status text
  }
  if (status === 401) return 'Google Drive session expired. Please reconnect.';
  if (status === 403) return 'Google Drive access denied or storage quota exceeded.';
  if (status === 404) return 'Selected cloud backup file was not found.';
  return `Google Drive request failed (HTTP ${status}).`;
}

export function sanitizeCloudBackupMeta(
  raw: Record<string, unknown>
): LocalCloudBackupMeta {
  // Explicitly pick non-sensitive display metadata only — never persist OAuth tokens.
  return {
    lastSyncedAtISO: typeof raw.lastSyncedAtISO === 'string' ? raw.lastSyncedAtISO : undefined,
    lastFileId:
      typeof raw.lastFileId === 'string' && isValidDriveFileId(raw.lastFileId)
        ? raw.lastFileId
        : undefined,
    lastFileName: typeof raw.lastFileName === 'string' ? raw.lastFileName : undefined,
    lastSizeBytes:
      typeof raw.lastSizeBytes === 'number' && Number.isFinite(raw.lastSizeBytes)
        ? raw.lastSizeBytes
        : undefined,
    lastAccountEmail:
      typeof raw.lastAccountEmail === 'string' ? raw.lastAccountEmail : undefined,
    studentsCount:
      typeof raw.studentsCount === 'number' && Number.isFinite(raw.studentsCount)
        ? raw.studentsCount
        : undefined,
    batchesCount:
      typeof raw.batchesCount === 'number' && Number.isFinite(raw.batchesCount)
        ? raw.batchesCount
        : undefined,
    paymentsCount:
      typeof raw.paymentsCount === 'number' && Number.isFinite(raw.paymentsCount)
        ? raw.paymentsCount
        : undefined,
    reminderEnabled: typeof raw.reminderEnabled === 'boolean' ? raw.reminderEnabled : true,
  };
}

export function loadLocalCloudBackupMeta(teacherId: string): LocalCloudBackupMeta {
  try {
    if (typeof localStorage === 'undefined') return { reminderEnabled: true };
    const raw = localStorage.getItem(`${DRIVE_CLOUD_META_KEY_PREFIX}${teacherId}`);
    if (!raw) return { reminderEnabled: true };
    return sanitizeCloudBackupMeta(JSON.parse(raw) as Record<string, unknown>);
  } catch {
    return { reminderEnabled: true };
  }
}

export function saveLocalCloudBackupMeta(
  teacherId: string,
  meta: LocalCloudBackupMeta
): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const safe = sanitizeCloudBackupMeta(meta as Record<string, unknown>);
    localStorage.setItem(`${DRIVE_CLOUD_META_KEY_PREFIX}${teacherId}`, JSON.stringify(safe));
  } catch {
    // ignore storage quota errors
  }
}

async function handleDriveResponse(res: Response): Promise<void> {
  if (res.ok) return;
  const text = await res.text().catch(() => '');
  if (res.status === 401) {
    throw new DriveAuthExpiredError(extractDriveErrorMessage(401, text));
  }
  throw new DriveApiError(res.status, extractDriveErrorMessage(res.status, text));
}

export async function listDriveBackups(accessToken: string): Promise<DriveBackupFile[]> {
  if (!accessToken) throw new DriveAuthExpiredError();
  const params = new URLSearchParams({
    spaces: 'appDataFolder',
    q: `trashed = false and name contains '${DRIVE_BACKUP_PREFIX}'`,
    fields: 'files(id,name,modifiedTime,createdTime,size,appProperties)',
    orderBy: 'modifiedTime desc',
    pageSize: '25',
  });
  const res = await fetch(`${DRIVE_API_BASE}/files?${params.toString()}`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  await handleDriveResponse(res);
  const payload = (await res.json()) as { files?: Array<Record<string, unknown>> };
  const parsed = (payload.files || [])
    .map(parseDriveFileItem)
    .filter((item): item is DriveBackupFile => Boolean(item));
  return sortDriveBackupsNewestFirst(parsed);
}

export async function uploadNewDriveBackup(
  accessToken: string,
  params: {
    filename: string;
    jsonContent: string;
    appProperties: Record<string, string>;
  }
): Promise<DriveBackupFile> {
  if (!accessToken) throw new DriveAuthExpiredError();
  const boundary = `batchfee_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  const metadata = {
    name: params.filename,
    parents: ['appDataFolder'],
    mimeType: DRIVE_BACKUP_MIME,
    appProperties: params.appProperties,
  };
  const body = buildDriveMultipartBody({
    metadata,
    jsonContent: params.jsonContent,
    boundary,
  });

  const res = await fetch(
    `${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=id,name,modifiedTime,createdTime,size,appProperties`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body,
    }
  );
  await handleDriveResponse(res);
  const payload = (await res.json()) as Record<string, unknown>;
  const item = parseDriveFileItem(payload);
  if (!item) {
    throw new DriveApiError(500, 'Google Drive returned an invalid backup file record.');
  }
  return item;
}

export async function updateDriveBackup(
  accessToken: string,
  params: {
    fileId: string;
    filename: string;
    jsonContent: string;
    appProperties: Record<string, string>;
  }
): Promise<DriveBackupFile> {
  if (!accessToken) throw new DriveAuthExpiredError();
  if (!isValidDriveFileId(params.fileId)) {
    throw new DriveApiError(400, 'Invalid Google Drive backup file ID.');
  }
  const boundary = `batchfee_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  const metadata = {
    name: params.filename,
    mimeType: DRIVE_BACKUP_MIME,
    appProperties: params.appProperties,
  };
  const body = buildDriveMultipartBody({
    metadata,
    jsonContent: params.jsonContent,
    boundary,
  });

  const res = await fetch(
    `${DRIVE_UPLOAD_BASE}/files/${encodeURIComponent(params.fileId)}?uploadType=multipart&fields=id,name,modifiedTime,createdTime,size,appProperties`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body,
    }
  );
  await handleDriveResponse(res);
  const payload = (await res.json()) as Record<string, unknown>;
  const item = parseDriveFileItem(payload);
  if (!item) {
    throw new DriveApiError(500, 'Google Drive returned an invalid updated backup record.');
  }
  return item;
}

export async function downloadDriveBackup(
  accessToken: string,
  fileId: string
): Promise<string> {
  if (!accessToken) throw new DriveAuthExpiredError();
  if (!isValidDriveFileId(fileId)) {
    throw new DriveApiError(400, 'Invalid Google Drive backup file ID.');
  }
  const res = await fetch(
    `${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}?alt=media`,
    {
      method: 'GET',
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  await handleDriveResponse(res);
  return res.text();
}

export async function deleteDriveBackup(
  accessToken: string,
  fileId: string
): Promise<void> {
  if (!accessToken) throw new DriveAuthExpiredError();
  if (!isValidDriveFileId(fileId)) {
    throw new DriveApiError(400, 'Invalid Google Drive backup file ID.');
  }
  const res = await fetch(`${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  await handleDriveResponse(res);
}
