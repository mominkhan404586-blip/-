import test from 'node:test';
import assert from 'node:assert/strict';
import { createEmptyAppData } from '../data/coachingData';
import type { AppData } from '../types';
import {
  BACKUP_APP_ID,
  BACKUP_SCHEMA_VERSION,
  appendBackupHistory,
  createAndVerifySafetySnapshot,
  createBackupPayload,
  decodeSafetySnapshot,
  deduplicateAppData,
  inspectBackupFile,
  loadBackupHistory,
  loadSafetySnapshot,
  removeBackupHistoryEntry,
  sanitizeBackupFilename,
  updateBackupHistoryStatus,
  verifyAndDecodeBackup,
} from './backupSystem';
import { serializeBackup } from './coachingLogic';

function makeMockStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => (map.has(k) ? map.get(k)! : null),
    setItem: (k: string, v: string) => {
      map.set(k, String(v));
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
    clear: () => map.clear(),
  };
}

function makeSampleData(): AppData {
  const base = createEmptyAppData();
  base.settings.centerName = 'Sunrise Coaching';
  base.settings.directorName = 'Mominul Islam';
  base.settings.phone = '01331712797';
  base.settings.logoDataUrl = 'data:image/png;base64,iVBORw0KGgo=';
  base.settings.logoShape = 'circle';
  base.settings.logoTransform = { x: 4, y: -2, scale: 1.3 };
  base.settings.developerPhotoDataUrl = 'data:image/png;base64,AAAA';
  base.classes = [{ id: 'cls-1', name: 'Class 9' }];
  base.batches = [
    {
      id: 'b-1',
      classId: 'cls-1',
      className: 'Class 9',
      name: 'Morning Batch',
      subject: 'Math',
      schedule: 'Sat-Mon-Wed',
      time: '7:00 AM',
      room: '101',
      monthlyFee: 1200,
      active: true,
    },
  ];
  base.students = [
    {
      id: 's-1',
      name: 'Rahim',
      initials: 'R',
      avatarTone: 'bg-[#E3F2EC] text-[#0B533E]',
      classId: 'cls-1',
      className: 'Class 9',
      batchId: 'b-1',
      monthlyFee: 1200,
      feeHistory: [],
      paidThisMonth: 1200,
      previousDue: 0,
      guardianName: 'Karim',
      guardianRelation: 'Father',
      phone: '01711111111',
      joinedDate: '2026-01-01',
      active: true,
    },
  ];
  base.payments = [
    {
      id: 'p-1',
      receiptNo: 'BF-001',
      studentId: 's-1',
      studentNameSnapshot: 'Rahim',
      batchNameSnapshot: 'Morning Batch',
      amount: 1200,
      appliedToPreviousDue: 0,
      appliedToCurrentMonth: 1200,
      feeType: 'tuition',
      categoryLabel: 'Monthly Tuition',
      monthLabel: 'December 2026',
      forMonthKey: '2026-12',
      method: 'cash',
      dateISO: '2026-12-05',
      dateLabel: '05-12-2026',
      status: 'active',
    },
  ];
  return base;
}

test('sanitizeBackupFilename blocks path traversal and normalizes extensions', () => {
  assert.equal(sanitizeBackupFilename('../../etc/passwd', false), 'etc_passwd.json');
  assert.equal(sanitizeBackupFilename('My:Batch*Backup?', true), 'My_Batch_Backup.bfbak.json');
  assert.equal(sanitizeBackupFilename('December 2026.json', false), 'December-2026.json');
  assert.equal(sanitizeBackupFilename('   ', true, '2026-12-21'), 'batchfee-backup-2026-12-21.bfbak.json');
});

test('createBackupPayload & verifyAndDecodeBackup preserve versioned snapshot and verify SHA-256 checksum', async () => {
  const data = makeSampleData();
  const built = await createBackupPayload({
    data,
    accountId: 'teacher-1',
    accountName: 'Sunrise Coaching',
    appVersion: '1.0.2',
  });

  assert.equal(built.encrypted, false);
  assert.equal(built.envelope.applicationId, BACKUP_APP_ID);
  assert.equal(built.envelope.backupSchemaVersion, BACKUP_SCHEMA_VERSION);
  assert.equal(built.envelope.integrityMetadata.studentsCount, 1);
  assert.equal(built.envelope.integrityMetadata.paymentsCount, 1);

  const info = inspectBackupFile(built.serialized);
  assert.equal(info.kind, 'versioned');
  assert.equal(info.encrypted, false);

  const verified = await verifyAndDecodeBackup({
    raw: built.serialized,
    currentAccountId: 'teacher-1',
  });
  assert.equal(verified.valid, true);
  assert.equal(verified.checksumVerified, true);
  assert.equal(verified.accountCompatibility, 'same');
  assert.equal(verified.data?.settings.centerName, 'Sunrise Coaching');
  assert.equal(verified.data?.settings.logoShape, 'circle');
  assert.equal(verified.data?.students.length, 1);
  assert.equal(verified.data?.payments.length, 1);
});

test('verifyAndDecodeBackup rejects tampered checksum and corrupted JSON', async () => {
  const built = await createBackupPayload({
    data: makeSampleData(),
    accountId: 'teacher-1',
  });

  // Tamper payloadJson inside envelope
  const parsed = JSON.parse(built.serialized);
  parsed.payloadJson = parsed.payloadJson.replace('Sunrise Coaching', 'Hacked Coaching');
  const tamperedRes = await verifyAndDecodeBackup({ raw: JSON.stringify(parsed) });
  assert.equal(tamperedRes.valid, false);
  assert.equal(tamperedRes.errorCode, 'checksum_mismatch');

  // Corrupted JSON
  const corruptRes = await verifyAndDecodeBackup({ raw: '{broken json' });
  assert.equal(corruptRes.valid, false);
  assert.equal(corruptRes.errorCode, 'invalid_json');

  // Wrong applicationId
  const wrongApp = JSON.parse(built.serialized);
  wrongApp.applicationId = 'com.other.app';
  const wrongAppRes = await verifyAndDecodeBackup({ raw: JSON.stringify(wrongApp) });
  assert.equal(wrongAppRes.valid, false);
  assert.equal(wrongAppRes.errorCode, 'unsupported_app');

  // Unsupported future schema version
  const futureVer = JSON.parse(built.serialized);
  futureVer.backupSchemaVersion = 99;
  const futureRes = await verifyAndDecodeBackup({ raw: JSON.stringify(futureVer) });
  assert.equal(futureRes.valid, false);
  assert.equal(futureRes.errorCode, 'unsupported_version');
});

test('encrypted AES-256-GCM backup round-trips cleanly and rejects missing/wrong password or tampered ciphertext', async () => {
  const built = await createBackupPayload({
    data: makeSampleData(),
    accountId: 'teacher-alpha',
    accountName: 'Alpha Coaching',
    password: 'StrongPassword#2026',
  });

  assert.equal(built.encrypted, true);
  // Plaintext student name must NOT appear inside encrypted file
  assert.equal(built.serialized.includes('Rahim'), false);

  const info = inspectBackupFile(built.serialized);
  assert.equal(info.kind, 'encrypted');
  assert.equal(info.encrypted, true);

  // Missing password
  const noPwd = await verifyAndDecodeBackup({ raw: built.serialized, currentAccountId: 'teacher-alpha' });
  assert.equal(noPwd.valid, false);
  assert.equal(noPwd.errorCode, 'password_required');

  // Wrong password
  const wrongPwd = await verifyAndDecodeBackup({
    raw: built.serialized,
    password: 'WrongPassword',
    currentAccountId: 'teacher-alpha',
  });
  assert.equal(wrongPwd.valid, false);
  assert.equal(wrongPwd.errorCode, 'wrong_password');

  // Correct password + different account compatibility detection
  const ok = await verifyAndDecodeBackup({
    raw: built.serialized,
    password: 'StrongPassword#2026',
    currentAccountId: 'teacher-beta',
  });
  assert.equal(ok.valid, true);
  assert.equal(ok.checksumVerified, true);
  assert.equal(ok.accountCompatibility, 'different');
  assert.equal(ok.data?.students[0].name, 'Rahim');

  // Tampered ciphertext rejected even with correct password
  const tampered = JSON.parse(built.serialized);
  tampered.encryption.ciphertextBase64 = 'AAAA' + tampered.encryption.ciphertextBase64.slice(4);
  const badCipher = await verifyAndDecodeBackup({
    raw: JSON.stringify(tampered),
    password: 'StrongPassword#2026',
  });
  assert.equal(badCipher.valid, false);
  assert.equal(badCipher.errorCode, 'wrong_password');
});

test('deduplicateAppData removes duplicate IDs across collections and legacy backups stay compatible', async () => {
  const data = makeSampleData();
  data.students.push({ ...data.students[0] });
  data.payments.push({ ...data.payments[0] });

  const { data: deduped, removed } = deduplicateAppData(data);
  assert.equal(removed, 2);
  assert.equal(deduped.students.length, 1);
  assert.equal(deduped.payments.length, 1);

  const legacyRaw = serializeBackup(makeSampleData());
  const legacyVerified = await verifyAndDecodeBackup({ raw: legacyRaw });
  assert.equal(legacyVerified.valid, true);
  assert.equal(legacyVerified.kind, 'legacy');
  assert.equal(legacyVerified.data?.settings.centerName, 'Sunrise Coaching');
});

test('Safety Snapshot and Backup History persist, verify checksums, detect corruption, and update status', async () => {
  const prevStorage = (globalThis as { localStorage?: unknown }).localStorage;
  (globalThis as { localStorage?: unknown }).localStorage = makeMockStorage();

  try {
    const sample = makeSampleData();
    const created = await createAndVerifySafetySnapshot('teacher-default', sample);
    assert.equal(created.ok, true);

    const loaded = loadSafetySnapshot('teacher-default');
    assert.ok(loaded);
    const decoded = await decodeSafetySnapshot(loaded!);
    assert.equal(decoded.ok, true);
    assert.equal(decoded.data?.students[0].name, 'Rahim');

    // Corrupt snapshot must fail checksum verification
    const corruptedDecode = await decodeSafetySnapshot({ ...loaded!, rawJson: loaded!.rawJson + ' ' });
    assert.equal(corruptedDecode.ok, false);

    // Backup History lifecycle
    appendBackupHistory('teacher-default', {
      id: 'bk-1',
      filename: 'test.bfbak.json',
      createdAtISO: '2026-12-21T10:00:00.000Z',
      sizeBytes: 2048,
      encrypted: true,
      locationLabel: 'Internal Storage / Backups',
      uri: 'content://mock/1',
      status: 'available',
      accountId: 'teacher-default',
      appVersion: '1.0.2',
      backupSchemaVersion: 3,
      checksumShort: 'abcdef123456',
      recordsSummary: { students: 1, batches: 1, payments: 1 },
    });

    assert.equal(loadBackupHistory('teacher-default').length, 1);

    updateBackupHistoryStatus('teacher-default', 'bk-1', { status: 'missing' });
    assert.equal(loadBackupHistory('teacher-default')[0].status, 'missing');

    removeBackupHistoryEntry('teacher-default', 'bk-1');
    assert.equal(loadBackupHistory('teacher-default').length, 0);
  } finally {
    (globalThis as { localStorage?: unknown }).localStorage = prevStorage;
  }
});
