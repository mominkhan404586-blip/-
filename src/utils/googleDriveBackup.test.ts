import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DRIVE_BACKUP_PREFIX,
  GOOGLE_DRIVE_SCOPES,
  buildDriveBackupFilename,
  buildDriveMultipartBody,
  extractDriveErrorMessage,
  isDriveBackupFilename,
  isValidDriveFileId,
  parseDriveFileItem,
  sanitizeCloudBackupMeta,
  sortDriveBackupsNewestFirst,
} from './googleDriveBackup.ts';

test('GOOGLE_DRIVE_SCOPES enforces least-privilege drive.appdata scope only', () => {
  assert.deepEqual([...GOOGLE_DRIVE_SCOPES], [
    'https://www.googleapis.com/auth/drive.appdata',
  ]);
});

test('buildDriveBackupFilename generates sanitized portable filenames', () => {
  const filename = buildDriveBackupFilename(
    'Momin Coaching #1',
    '2026-12-22T14:05:09.000Z'
  );
  assert.equal(filename.startsWith(DRIVE_BACKUP_PREFIX), true);
  assert.equal(filename.endsWith('.bfbak.json'), true);
  assert.equal(filename.includes('momin-coaching-1-2026-12-22-140509'), true);
  assert.equal(isDriveBackupFilename(filename), true);
  assert.equal(isDriveBackupFilename('random-photo.jpg'), false);
});

test('isValidDriveFileId rejects path traversal and malformed IDs', () => {
  assert.equal(isValidDriveFileId('1aBcDeFgHiJkLmNoP_12345-678'), true);
  assert.equal(isValidDriveFileId('../secret'), false);
  assert.equal(isValidDriveFileId('abc/def'), false);
  assert.equal(isValidDriveFileId('a b c d'), false);
  assert.equal(isValidDriveFileId(''), false);
});

test('parseDriveFileItem and sortDriveBackupsNewestFirst handle valid metadata cleanly', () => {
  const older = parseDriveFileItem({
    id: 'file_older_12345',
    name: `${DRIVE_BACKUP_PREFIX}a.bfbak.json`,
    modifiedTime: '2026-12-20T10:00:00.000Z',
    size: '4096',
    appProperties: { accountName: 'BatchFee', studentsCount: '12' },
  });
  const newer = parseDriveFileItem({
    id: 'file_newer_12345',
    name: `${DRIVE_BACKUP_PREFIX}b.bfbak.json`,
    modifiedTime: '2026-12-22T12:00:00.000Z',
    size: 8192,
  });
  const invalid = parseDriveFileItem({ id: '../bad', name: 'bad.json' });

  assert.ok(older);
  assert.ok(newer);
  assert.equal(invalid, null);
  assert.equal(older?.sizeBytes, 4096);
  assert.equal(newer?.sizeBytes, 8192);

  const sorted = sortDriveBackupsNewestFirst([older!, newer!]);
  assert.equal(sorted[0].id, 'file_newer_12345');
  assert.equal(sorted[1].id, 'file_older_12345');
});

test('buildDriveMultipartBody builds RFC-compliant multipart/related payload', () => {
  const body = buildDriveMultipartBody({
    metadata: { name: 'test.bfbak.json', parents: ['appDataFolder'] },
    jsonContent: '{"hello":"world"}',
    boundary: 'b123',
  });
  assert.equal(body.includes('--b123\r\n'), true);
  assert.equal(body.includes('Content-Type: application/json; charset=UTF-8'), true);
  assert.equal(body.includes('"parents":["appDataFolder"]'), true);
  assert.equal(body.includes('{"hello":"world"}'), true);
  assert.equal(body.includes('--b123--\r\n'), true);
});

test('extractDriveErrorMessage maps HTTP status codes and JSON messages', () => {
  assert.equal(
    extractDriveErrorMessage(401, JSON.stringify({ error: { message: 'Invalid Credentials' } })),
    'Invalid Credentials'
  );
  assert.equal(
    extractDriveErrorMessage(401, 'not json'),
    'Google Drive session expired. Please reconnect.'
  );
  assert.equal(
    extractDriveErrorMessage(403, ''),
    'Google Drive access denied or storage quota exceeded.'
  );
  assert.equal(
    extractDriveErrorMessage(404, ''),
    'Selected cloud backup file was not found.'
  );
});

test('sanitizeCloudBackupMeta strips tokens and untrusted file IDs before storage', () => {
  const cleaned = sanitizeCloudBackupMeta({
    lastSyncedAtISO: '2026-12-22T10:00:00.000Z',
    lastFileId: '../evil',
    lastAccountEmail: 'teacher@example.com',
    studentsCount: 45,
    accessToken: 'ya29.MUST_NOT_PERSIST',
    refreshToken: '1//MUST_NOT_PERSIST',
  });
  assert.equal(cleaned.lastFileId, undefined);
  assert.equal(cleaned.lastAccountEmail, 'teacher@example.com');
  assert.equal(cleaned.studentsCount, 45);
  assert.equal('accessToken' in cleaned, false);
  assert.equal('refreshToken' in cleaned, false);
  assert.equal(cleaned.reminderEnabled, true);
});
