import assert from 'node:assert/strict';
import test from 'node:test';
import { createEmptyAppData } from '../data/coachingData';
import {
  computeMonthPeriodSummary,
  computeYearPeriodSummary,
  parseAndValidateBackup,
  serializeBackup,
} from './coachingLogic';
import {
  buildDynamicMonthGrid,
  formatDateLocalized,
  formatMonthLabel,
  getDaysInMonth,
  getLocalDateISO,
  getLocalMonthKey,
  getMonthDateBounds,
  parseMonthLabelToKey,
  shiftMonthKey,
  shiftYearInMonthKey,
} from './dateSystem';
import { translateBnTextToEn } from './i18n';

test('dateSystem handles unlimited past/future years and leap years dynamically', () => {
  assert.equal(getDaysInMonth(2024, 2), 29);
  assert.equal(getDaysInMonth(2026, 2), 28);
  assert.equal(getDaysInMonth(2028, 2), 29);
  assert.equal(getDaysInMonth(2030, 2), 28);

  assert.equal(shiftMonthKey('2026-12', 1), '2027-01');
  assert.equal(shiftMonthKey('2027-01', -1), '2026-12');
  assert.equal(shiftYearInMonthKey('2026-06', 1), '2027-06');
  assert.equal(shiftYearInMonthKey('2026-06', -3), '2023-06');
  assert.equal(shiftYearInMonthKey('2026-12', 10), '2036-12');

  const bounds = getMonthDateBounds('2028-02');
  assert.equal(bounds.startISO, '2028-02-01');
  assert.equal(bounds.endISO, '2028-02-29');

  const grid2031 = buildDynamicMonthGrid(2031, 'en');
  assert.equal(grid2031.length, 12);
  assert.equal(grid2031[0].key, '2031-01');
  assert.equal(grid2031[11].key, '2031-12');
});

test('dateSystem respects Asia/Dhaka timezone across UTC midnight boundary', () => {
  // 2026-12-31T20:30:00Z is already 2027-01-01 02:30:00 in Asia/Dhaka (+06:00)
  const utcInstant = new Date('2026-12-31T20:30:00.000Z');
  assert.equal(getLocalDateISO(utcInstant, 'UTC'), '2026-12-31');
  assert.equal(getLocalMonthKey(utcInstant, 'UTC'), '2026-12');
  assert.equal(getLocalDateISO(utcInstant, 'Asia/Dhaka'), '2027-01-01');
  assert.equal(getLocalMonthKey(utcInstant, 'Asia/Dhaka'), '2027-01');
  // Another country timezone (America/New_York is -05:00 -> 2026-12-31 15:30:00)
  assert.equal(getLocalDateISO(utcInstant, 'America/New_York'), '2026-12-31');
});

test('bilingual month/date labels and parser support both Bangla and English', () => {
  assert.equal(formatMonthLabel('2027-01', 'bn'), 'জানুয়ারি ২০২৭');
  assert.equal(formatMonthLabel('2027-01', 'en'), 'January 2027');
  assert.equal(formatDateLocalized('2028-02-29', 'en'), '29 Feb 2028');
  assert.equal(formatDateLocalized('2028-02-29', 'bn'), '29 ফেব্রু 2028');

  assert.equal(parseMonthLabelToKey('January 2027'), '2027-01');
  assert.equal(parseMonthLabelToKey('জানুয়ারি ২০২৭'), '2027-01');
  assert.equal(parseMonthLabelToKey('ডিসেম্বর ২০২৯'), '2029-12');
});

test('monthly & yearly summaries isolate transactions strictly by stored dateISO', () => {
  const data = createEmptyAppData(new Date(2026, 11, 19));
  data.payments.push(
    {
      id: 'p1',
      studentId: 's1',
      studentNameSnapshot: 'A',
      amount: 1500,
      dateISO: '2025-11-10',
      dateLabel: '10 নভে 2025',
      monthLabel: 'নভেম্বর ২০২৫',
      forMonthKey: '2025-11',
      feeType: 'tuition',
      categoryLabel: 'মাসিক বেতন',
      method: 'cash',
      receiptNo: 'R1',
      appliedToPreviousDue: 0,
      appliedToCurrentMonth: 1500,
    },
    {
      id: 'p2',
      studentId: 's1',
      studentNameSnapshot: 'A',
      amount: 2000,
      dateISO: '2026-12-19',
      dateLabel: '19 ডিসে 2026',
      monthLabel: 'ডিসেম্বর ২০২৬',
      forMonthKey: '2026-12',
      feeType: 'tuition',
      categoryLabel: 'মাসিক বেতন',
      method: 'cash',
      receiptNo: 'R2',
      appliedToPreviousDue: 0,
      appliedToCurrentMonth: 2000,
    },
    {
      id: 'p3',
      studentId: 's1',
      studentNameSnapshot: 'A',
      amount: 2500,
      dateISO: '2027-01-05',
      dateLabel: '05 জানু 2027',
      monthLabel: 'জানুয়ারি ২০২৭',
      forMonthKey: '2027-01',
      feeType: 'tuition',
      categoryLabel: 'মাসিক বেতন',
      method: 'cash',
      receiptNo: 'R3',
      appliedToPreviousDue: 0,
      appliedToCurrentMonth: 2500,
    },
    {
      id: 'p-void',
      studentId: 's1',
      studentNameSnapshot: 'A',
      amount: 9999,
      dateISO: '2027-01-06',
      dateLabel: '06 জানু 2027',
      monthLabel: 'জানুয়ারি ২০২৭',
      forMonthKey: '2027-01',
      feeType: 'tuition',
      categoryLabel: 'মাসিক বেতন',
      method: 'cash',
      receiptNo: 'R4',
      appliedToPreviousDue: 0,
      appliedToCurrentMonth: 9999,
      status: 'voided',
    }
  );
  data.expenses.push({
    id: 'e1',
    title: 'Rent',
    category: 'রুম ভাড়া',
    amount: 500,
    dateISO: '2027-01-02',
    dateLabel: '02 জানু 2027',
    method: 'cash',
  });
  data.refunds!.push({
    id: 'r1',
    studentId: 's1',
    studentNameSnapshot: 'A',
    amount: 200,
    dateISO: '2027-01-08',
    dateLabel: '08 জানু 2027',
    reason: 'অতিরিক্ত জমা',
    method: 'cash',
  });

  const m2025 = computeMonthPeriodSummary(data, '2025-11');
  assert.equal(m2025.totalIncome, 1500);
  assert.equal(m2025.netProfit, 1500);

  const m2026 = computeMonthPeriodSummary(data, '2026-12');
  assert.equal(m2026.totalIncome, 2000);
  assert.equal(m2026.totalExpense, 0);

  const m2027 = computeMonthPeriodSummary(data, '2027-01');
  assert.equal(m2027.totalIncome, 2500); // voided 9999 excluded
  assert.equal(m2027.totalExpense, 500);
  assert.equal(m2027.totalRefund, 200);
  assert.equal(m2027.netProfit, 1800);

  const y2027 = computeYearPeriodSummary(data, 2027);
  assert.equal(y2027.totalIncome, 2500);
  assert.equal(y2027.netProfit, 1800);
  const y2028 = computeYearPeriodSummary(data, 2028);
  assert.equal(y2028.totalIncome, 0);
  assert.equal(y2028.paymentCount, 0);
});

test('backup preserves language and themeMode safely and defaults legacy backups', () => {
  const data = createEmptyAppData(new Date(2026, 11, 19));
  data.settings.language = 'en';
  data.settings.themeMode = 'dark';
  const parsed = parseAndValidateBackup(serializeBackup(data));
  assert.equal(parsed.valid, true);
  assert.equal(parsed.data?.settings.language, 'en');
  assert.equal(parsed.data?.settings.themeMode, 'dark');

  // Legacy backup missing language/themeMode defaults safely
  const legacyObj = JSON.parse(serializeBackup(data));
  delete legacyObj.settings.language;
  delete legacyObj.settings.themeMode;
  const legacyParsed = parseAndValidateBackup(JSON.stringify(legacyObj));
  assert.equal(legacyParsed.valid, true);
  assert.equal(legacyParsed.data?.settings.language, 'bn');
  assert.equal(legacyParsed.data?.settings.themeMode, 'light');
});

test('i18n translates common Bengali UI labels cleanly without touching English names', () => {
  assert.equal(translateBnTextToEn('হোম'), 'Home');
  assert.equal(translateBnTextToEn('আয়-ব্যয়'), 'Income & Expense');
  assert.equal(translateBnTextToEn('ডিসেম্বর ২০২৬'), 'December 2026');
  assert.equal(translateBnTextToEn('সব (৩)'), 'All (3)');
  assert.equal(translateBnTextToEn('John Doe'), 'John Doe');
  assert.equal(translateBnTextToEn('আর্থিক ও একাডেমিক রিপোর্ট'), 'Financial & Academic Reports');
  assert.equal(translateBnTextToEn('0টি'), '0');
  assert.equal(translateBnTextToEn('ডিসেম্বর ২০২৬ (পরিশোধিত)'), 'December 2026 (Paid)');
  assert.equal(translateBnTextToEn('মে ২০২৬'), 'May 2026');
  assert.ok(!translateBnTextToEn('সকল পেমেন্ট রশিদ').includes('May'));
});
