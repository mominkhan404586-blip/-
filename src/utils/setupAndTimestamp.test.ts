import assert from 'node:assert/strict';
import test from 'node:test';
import { createEmptyAppData } from '../data/coachingData';
import type { AppData } from '../types';
import {
  compareVersions,
  extractVersionFromRelease,
  isNewerReleaseAvailable,
} from './appUpdate';
import { exportMonthlyReportCSV } from './advancedLogic';
import { addStudent, recordPayment } from './coachingLogic';
import {
  capturePaymentTimestamp,
  formatDateDDMMYYYY,
  formatPaymentTimestampDisplay,
  getWeekdayNames,
} from './dateSystem';
import { editPayment } from './financeOperations';
import {
  createInitialSetupState,
  detectAndResolveSetupState,
  runSafeDataMigrationWithBackup,
} from './setupAndMigration';

function seedOneStudent(): { data: AppData; studentId: string } {
  let data: AppData = createEmptyAppData();
  data.settings.timeZone = 'Asia/Dhaka';
  data.classes = [{ id: 'cls-1', name: 'দশম শ্রেণি' }];
  data.batches = [
    {
      id: 'batch-1',
      classId: 'cls-1',
      className: 'দশম শ্রেণি',
      name: 'Morning Science',
      subject: 'গণিত',
      schedule: 'শনি, সোম, বুধ',
      time: '8:00 AM',
      room: 'Room 1',
      monthlyFee: 1000,
    },
  ];
  data = addStudent(data, {
    name: 'রাফি আহমেদ',
    classId: 'cls-1',
    className: 'দশম শ্রেণি',
    batchId: 'batch-1',
    monthlyFee: 1000,
    previousDue: 0,
    guardianName: 'করিম আহমেদ',
    guardianRelation: 'বাবা',
    phone: '01711111111',
  });
  return { data, studentId: data.students[0].id };
}

test('formatDateDDMMYYYY & getWeekdayNames produce accurate calendar values', () => {
  assert.equal(formatDateDDMMYYYY('2026-12-21'), '21-12-2026');
  const wk = getWeekdayNames('2026-12-21');
  assert.equal(wk.weekdayEn, 'Monday');
  assert.equal(wk.weekdayBn, 'সোমবার');
});

test('capturePaymentTimestamp captures Asia/Dhaka date, 12h/24h time, weekday & ISO', () => {
  // 2026-12-21T09:30:15Z === 2026-12-21 15:30:15 in Asia/Dhaka (UTC+6)
  const fixedNow = new Date('2026-12-21T09:30:15.000Z');
  const cap = capturePaymentTimestamp(fixedNow, 'Asia/Dhaka');
  assert.equal(cap.dateISO, '2026-12-21');
  assert.equal(cap.paymentDateFormatted, '21-12-2026');
  assert.equal(cap.paymentTimeLabel, '03:30 PM');
  assert.equal(cap.paymentTime24, '15:30:15');
  assert.equal(cap.paymentWeekdayEn, 'Monday');
  assert.equal(cap.paymentWeekdayBn, 'সোমবার');
  assert.equal(cap.recordedTimeZone, 'Asia/Dhaka');
  assert.equal(cap.recordedAtISO, fixedNow.toISOString());
});

test('formatPaymentTimestampDisplay gracefully supports legacy payments without time', () => {
  const display = formatPaymentTimestampDisplay(
    { dateISO: '2026-11-10', dateLabel: '১০ নভে ২০২৬' },
    'bn',
    '12h'
  );
  assert.equal(display.dateText, '10-11-2026');
  assert.equal(display.weekdayText, 'মঙ্গলবার');
  assert.equal(display.hasExactTime, false);
  assert.equal(display.fullText, '10-11-2026 · মঙ্গলবার');
});

test('recordPayment auto-captures timestamp and respects idempotency without overwriting', () => {
  const { data, studentId } = seedOneStudent();
  const res1 = recordPayment(data, {
    studentId,
    amount: '1000',
    feeType: 'tuition',
    monthLabel: 'ডিসেম্বর ২০২৬',
    forMonthKey: '2026-12',
    method: 'cash',
    dateISO: '2026-12-21',
    idempotencyKey: 'idem-abc-123',
  });
  const receipt = res1.receipt;
  assert.equal(receipt.paymentDateFormatted, '21-12-2026');
  assert.ok(receipt.paymentTimeLabel);
  assert.ok(receipt.paymentTime24);
  assert.equal(receipt.paymentWeekdayEn, 'Monday');
  assert.equal(receipt.paymentWeekdayBn, 'সোমবার');
  assert.ok(receipt.recordedAtISO);
  assert.equal(receipt.recordedTimeZone, 'Asia/Dhaka');

  const res2 = recordPayment(res1.nextData, {
    studentId,
    amount: '1000',
    feeType: 'tuition',
    monthLabel: 'ডিসেম্বর ২০২৬',
    forMonthKey: '2026-12',
    method: 'cash',
    dateISO: '2026-12-22',
    idempotencyKey: 'idem-abc-123',
  });
  assert.equal(res2.nextData.payments.length, 1);
  assert.equal(res2.receipt.recordedAtISO, receipt.recordedAtISO);
});

test('recordPayment supports historical entry with dual dates', () => {
  const { data, studentId } = seedOneStudent();
  const res = recordPayment(data, {
    studentId,
    amount: '1000',
    feeType: 'tuition',
    monthLabel: 'নভেম্বর ২০২৬',
    forMonthKey: '2026-11',
    method: 'cash',
    dateISO: '2026-11-15',
    isHistoricalEntry: true,
    actualPaymentDateISO: '2026-11-15',
  });
  assert.equal(res.receipt.isHistoricalEntry, true);
  assert.equal(res.receipt.actualPaymentDateISO, '2026-11-15');
  assert.equal(res.receipt.paymentDateFormatted, '15-11-2026');
  assert.ok(res.receipt.recordedAtISO);
});

test('editPayment preserves original recordedAtISO and logs correctionHistory & audit trail', () => {
  const { data, studentId } = seedOneStudent();
  const rec = recordPayment(data, {
    studentId,
    amount: '1000',
    feeType: 'tuition',
    monthLabel: 'ডিসেম্বর ২০২৬',
    forMonthKey: '2026-12',
    method: 'cash',
    dateISO: '2026-12-21',
  });
  const originalRecordedAt = rec.receipt.recordedAtISO;
  const edited = editPayment(
    rec.nextData,
    rec.receipt.id,
    {
      amount: 900,
      dateISO: '2026-12-20',
      forMonthKey: '2026-12',
      method: 'cash',
      note: 'Historical date fix',
    },
    'ছাড় সমন্বয়',
    'মোমিন স্যার'
  );
  assert.equal(edited.updatedPayment.recordedAtISO, originalRecordedAt);
  assert.equal(edited.updatedPayment.actualPaymentDateISO, '2026-12-20');
  assert.equal(edited.updatedPayment.paymentDateFormatted, '20-12-2026');
  assert.equal(edited.updatedPayment.paymentWeekdayEn, 'Sunday');
  assert.equal(edited.updatedPayment.correctionHistory?.length, 1);
  assert.equal(edited.updatedPayment.correctionHistory?.[0].previousAmount, 1000);
  assert.equal(edited.updatedPayment.correctionHistory?.[0].newAmount, 900);
  assert.equal(edited.nextData.auditLogs?.length, 1);
  assert.equal(edited.nextData.auditLogs?.[0].action, 'edit');
});

test('exportMonthlyReportCSV includes DD-MM-YYYY, weekday, time, and entry time', () => {
  const { data, studentId } = seedOneStudent();
  const rec = recordPayment(data, {
    studentId,
    amount: '1000',
    feeType: 'tuition',
    monthLabel: 'ডিসেম্বর ২০২৬',
    forMonthKey: '2026-12',
    method: 'cash',
    dateISO: '2026-12-21',
  });
  const csv = exportMonthlyReportCSV(rec.nextData, '2026-12');
  assert.ok(csv.includes('তারিখ (DD-MM-YYYY)'));
  assert.ok(csv.includes('বার'));
  assert.ok(csv.includes('সময়'));
  assert.ok(csv.includes('এন্ট্রি সময়'));
  assert.ok(csv.includes('21-12-2026'));
  assert.ok(csv.includes('সোমবার'));
});

test('detectAndResolveSetupState differentiates fresh install vs existing data', () => {
  const empty = createEmptyAppData();
  const fresh = detectAndResolveSetupState(empty, createInitialSetupState());
  assert.equal(fresh.isFirstTimeInstall, true);

  const { data } = seedOneStudent();
  const existing = detectAndResolveSetupState(data, createInitialSetupState());
  assert.equal(existing.isFirstTimeInstall, false);
  assert.equal(existing.resolvedState.completed, true);
  assert.equal(existing.resolvedState.autoCompletedFromExistingData, true);
});

test('runSafeDataMigrationWithBackup creates verified snapshot before upgrading schema', () => {
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
  };
  const prevGlobal = (globalThis as { localStorage?: unknown }).localStorage;
  (globalThis as { localStorage?: unknown }).localStorage = mockStorage;
  try {
    const { data } = seedOneStudent();
    const v1Payload = JSON.stringify({ ...data, version: 1 });
    const res = runSafeDataMigrationWithBackup(v1Payload, 2, 'test_db_key');
    assert.equal(res.migrated, true);
    assert.equal(res.backupVerified, true);
    assert.equal(res.fromVersion, 1);
    assert.equal(res.toVersion, 2);
    assert.equal(store.get('batchfee_pre_migration_backup_v1'), v1Payload);
    assert.equal(res.data?.students.length, 1);
  } finally {
    (globalThis as { localStorage?: unknown }).localStorage = prevGlobal;
  }
});

test('app update version comparison parses semver and build code accurately', () => {
  assert.equal(compareVersions('1.0.3', '1.0.2'), 1);
  assert.equal(compareVersions('1.0.2', '1.0.2'), 0);
  assert.equal(compareVersions('1.0.1', '1.0.2'), -1);

  const extracted = extractVersionFromRelease(
    'v1.0.3',
    'BatchFee v1.0.3',
    'versionCode: 4\nBug fixes & setup wizard'
  );
  assert.equal(extracted.version, '1.0.3');
  assert.equal(extracted.build, 4);

  assert.equal(
    isNewerReleaseAvailable({
      installedVersion: '1.0.2',
      installedBuild: 3,
      latestVersion: '1.0.3',
      latestBuild: 4,
    }),
    true
  );
  assert.equal(
    isNewerReleaseAvailable({
      installedVersion: '1.0.2',
      installedBuild: 3,
      latestVersion: '1.0.2',
      latestBuild: 4,
    }),
    true
  );
  assert.equal(
    isNewerReleaseAvailable({
      installedVersion: '1.0.2',
      installedBuild: 3,
      latestVersion: '1.0.2',
      latestBuild: 3,
    }),
    false
  );
});
