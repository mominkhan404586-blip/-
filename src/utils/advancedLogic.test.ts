import test from 'node:test';
import assert from 'node:assert/strict';
import { createEmptyAppData } from '../data/coachingData';
import type { AppData, SecuritySettings } from '../types';
import {
  addStudent,
  computeStudentLedgerSummary,
  recordPayment,
  resetMonthlyBillingCycle,
  updateStudent,
} from './coachingLogic';
import {
  computeDailyPeriodSummary,
  computeDiscountAmount,
  computeSmartStudentSearch,
  computeWeeklyPeriodSummary,
  exportMonthlyReportCSV,
  getEffectiveMonthlyFee,
  promoteStudentsAcademicYear,
  transferStudentBatchWithHistory,
  updateBatchWithScheduleHistory,
  buildWhatsAppUrl,
  applyCreditToStudentMonth,
} from './advancedLogic';
import { addRefundRecord, voidPayment, voidRefundRecord } from './financeOperations';
import {
  hashSecretSync,
  verifySecretSync,
  registerFailedTxPinAttempt,
  isTransactionPinLocked,
  clearTxPinFailures,
  generateUniqueTransactionId,
} from './security';

function makeFixture() {
  const base = createEmptyAppData(new Date('2026-01-15T10:00:00'));
  const cls = { id: 'cls-10', name: 'Class 10' };
  const batchA = {
    id: 'b-a',
    classId: 'cls-10',
    className: 'Class 10',
    name: 'Morning Math',
    subject: 'গণিত',
    schedule: 'শনি, সোম, বুধ',
    daysPerWeek: 3,
    time: '07:00 - 08:30',
    room: '101',
    monthlyFee: 500,
    academicYear: 2026,
    active: true,
  };
  const batchB = {
    id: 'b-b',
    classId: 'cls-10',
    className: 'Class 10',
    name: 'Evening Science',
    subject: 'বিজ্ঞান',
    schedule: 'রবি, মঙ্গল, বৃহঃ',
    daysPerWeek: 3,
    time: '17:00 - 18:30',
    room: '102',
    monthlyFee: 800,
    academicYear: 2026,
    active: true,
  };
  let data: AppData = {
    ...base,
    settings: {
      ...base.settings,
      activeMonthKey: '2026-01',
      activeMonthLabel: 'জানুয়ারি ২০২৬',
      currentAcademicYear: 2026,
    },
    classes: [cls],
    batches: [batchA, batchB],
  };
  data = addStudent(data, {
    name: 'রাফি আহমেদ',
    nameEn: 'Rafi Ahmed',
    classId: 'cls-10',
    className: 'Class 10',
    batchId: 'b-a',
    monthlyFee: 500,
    previousDue: 0,
    phone: '01711112222',
    joinedDate: '2026-01-01',
  });
  data = addStudent(data, {
    name: 'রাফি আহমেদ',
    nameEn: 'Rafi Ahmed Jr',
    classId: 'cls-10',
    className: 'Class 10',
    batchId: 'b-b',
    monthlyFee: 800,
    previousDue: 0,
    phone: '01833334444',
    joinedDate: '2026-01-01',
  });
  return data;
}

test('overpayment creates credit balance and auto-adjusts next month (500 fee, 600 paid -> 100 credit -> Feb 400 due)', () => {
  const data0 = makeFixture();
  const rafi = data0.students.find((s) => s.phone === '01711112222')!;
  const { nextData: data1, receipt } = recordPayment(data0, {
    studentId: rafi.id,
    amount: '600',
    feeType: 'tuition',
    monthLabel: 'জানুয়ারি ২০২৬',
    forMonthKey: '2026-01',
    method: 'cash',
    dateISO: '2026-01-10',
    idempotencyKey: 'idem-1',
    pinVerified: true,
  });
  assert.equal(receipt.creditAdded, 100);
  assert.ok(receipt.systemTransactionId?.startsWith('BF-20260110-'));
  const rafiAfterJan = data1.students.find((s) => s.id === rafi.id)!;
  assert.equal(rafiAfterJan.creditBalance, 100);
  assert.equal(rafiAfterJan.paidThisMonth, 500);

  // Idempotency prevents duplicate double-submit
  const { nextData: dataDup, receipt: dupReceipt } = recordPayment(data1, {
    studentId: rafi.id,
    amount: '600',
    feeType: 'tuition',
    monthLabel: 'জানুয়ারি ২০২৬',
    forMonthKey: '2026-01',
    method: 'cash',
    dateISO: '2026-01-10',
    idempotencyKey: 'idem-1',
  });
  assert.equal(dataDup.payments.length, data1.payments.length);
  assert.equal(dupReceipt.id, receipt.id);

  // Rollover to Feb 2026 auto-applies 100 credit
  const dataFeb = resetMonthlyBillingCycle(data1, 'ফেব্রুয়ারি ২০২৬', '2026-02');
  const rafiFeb = dataFeb.students.find((s) => s.id === rafi.id)!;
  assert.equal(rafiFeb.creditBalance, 0);
  assert.equal(rafiFeb.paidThisMonth, 100);
  const ledgerFeb = computeStudentLedgerSummary(dataFeb, rafiFeb);
  assert.equal(ledgerFeb.currentMonthTuitionDue, 400);

  // Second rollover doesn't double-apply credit
  const dataMar = resetMonthlyBillingCycle(dataFeb, 'মার্চ ২০২৬', '2026-03');
  const rafiMar = dataMar.students.find((s) => s.id === rafi.id)!;
  assert.equal(rafiMar.creditBalance, 0);
  assert.equal(rafiMar.paidThisMonth, 0);
});

test('excess credit refund deducts creditBalance and voiding restores it', () => {
  const data0 = makeFixture();
  const rafi = data0.students.find((s) => s.phone === '01711112222')!;
  const { nextData: data1, receipt } = recordPayment(data0, {
    studentId: rafi.id,
    amount: '650',
    feeType: 'tuition',
    monthLabel: 'জানুয়ারি ২০২৬',
    forMonthKey: '2026-01',
    method: 'cash',
    dateISO: '2026-01-10',
  });
  assert.equal(data1.students.find((s) => s.id === rafi.id)!.creditBalance, 150);

  const { nextData: data2, refund } = addRefundRecord(data1, {
    studentId: rafi.id,
    amount: 100,
    dateISO: '2026-01-12',
    reason: 'অতিরিক্ত জমা',
    method: 'cash',
  });
  assert.equal(data2.students.find((s) => s.id === rafi.id)!.creditBalance, 50);

  const data3 = voidRefundRecord(data2, refund.id, 'ভুল এন্ট্রি');
  assert.equal(data3.students.find((s) => s.id === rafi.id)!.creditBalance, 150);

  // Voiding original payment reverses its creditAdded too
  const data4 = voidPayment(data3, receipt.id, 'বাতিল');
  assert.equal(data4.students.find((s) => s.id === rafi.id)!.creditBalance, 0);
});

test('fee discount and effective-date fee modification never alter past months', () => {
  let data: AppData = makeFixture();
  const rafi = data.students.find((s) => s.phone === '01711112222')!;
  data = updateStudent(
    data,
    rafi.id,
    {
      monthlyFee: 1000,
      feeDiscount: { type: 'percent', value: 20, effectiveFromMonthKey: '2026-03' },
    },
    'বেতন বৃদ্ধি',
    '2026-03'
  );
  const updated = data.students.find((s) => s.id === rafi.id)!;
  assert.equal(getEffectiveMonthlyFee(updated, '2026-01'), 500);
  assert.equal(getEffectiveMonthlyFee(updated, '2026-02'), 500);
  assert.equal(getEffectiveMonthlyFee(updated, '2026-03'), 800);
  assert.equal(computeDiscountAmount(1000, { type: 'fixed', value: 250 }), 250);
});

test('multi-month tuition payment splits allocations cleanly and logs excess', () => {
  const data0 = makeFixture();
  const rafi = data0.students.find((s) => s.phone === '01711112222')!;
  const { nextData, receipt } = recordPayment(data0, {
    studentId: rafi.id,
    amount: '1600',
    feeType: 'tuition',
    monthLabel: 'জানুয়ারি ২০২৬',
    forMonthKeys: ['2026-01', '2026-02', '2026-03'],
    method: 'cash',
    dateISO: '2026-01-10',
  });
  assert.equal(receipt.forMonthKeys?.length, 3);
  assert.equal(receipt.monthAllocations?.length, 3);
  assert.equal(receipt.creditAdded, 100);
  assert.equal(nextData.students.find((s) => s.id === rafi.id)!.creditBalance, 100);
});

test('manual credit application reduces due and records creditHistory', () => {
  let data = makeFixture();
  const rafi = data.students.find((s) => s.phone === '01711112222')!;
  data = {
    ...data,
    students: data.students.map((s) =>
      s.id === rafi.id ? { ...s, creditBalance: 200, autoCreditAdjust: false } : s
    ),
  };
  const { nextData, appliedAmount } = applyCreditToStudentMonth(data, rafi.id, '2026-01');
  assert.equal(appliedAmount, 200);
  const after = nextData.students.find((s) => s.id === rafi.id)!;
  assert.equal(after.creditBalance, 0);
  assert.equal(after.paidThisMonth, 200);
  assert.equal(after.creditHistory?.[0]?.type, 'credit_applied');
});

test('smart student search supports Bengali, English, phone, and disambiguates duplicates', () => {
  const data = makeFixture();
  const byBn = computeSmartStudentSearch(data, 'রাফি');
  assert.equal(byBn.length, 2);
  assert.notEqual(byBn[0].disambiguationTag, byBn[1].disambiguationTag);

  const byEn = computeSmartStudentSearch(data, 'rafi ahmed jr');
  assert.equal(byEn.length, 1);
  assert.equal(byEn[0].phoneLast4, '4444');

  const byPhone = computeSmartStudentSearch(data, '2222');
  assert.equal(byPhone.length, 1);
  assert.equal(byPhone[0].student.phone, '01711112222');
});

test('daily/weekly accounting summaries and monthly CSV export work accurately', () => {
  const data0 = makeFixture();
  const rafi = data0.students.find((s) => s.phone === '01711112222')!;
  const { nextData: data1 } = recordPayment(data0, {
    studentId: rafi.id,
    amount: '500',
    feeType: 'tuition',
    monthLabel: 'জানুয়ারি ২০২৬',
    forMonthKey: '2026-01',
    method: 'cash',
    dateISO: '2026-01-15',
  });
  const { nextData: data2 } = recordPayment(data1, {
    studentId: rafi.id,
    amount: '500',
    feeType: 'tuition',
    monthLabel: 'ফেব্রুয়ারি ২০২৬',
    forMonthKey: '2026-02',
    method: 'cash',
    dateISO: '2026-01-10',
  });
  const daily = computeDailyPeriodSummary(data2, '2026-01-15');
  assert.equal(daily.totalIncome, 500);
  assert.equal(daily.paymentCount, 1);

  const weekly = computeWeeklyPeriodSummary(data2, '2026-01-15');
  assert.equal(weekly.totalIncome, 1000);
  assert.equal(weekly.paymentCount, 2);

  const csv = exportMonthlyReportCSV(data2, '2026-01');
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes('রাফি আহমেদ'));
});

test('academic year promotion isolates unpaid prior due into historicalDue', () => {
  let data = makeFixture();
  const rafi = data.students.find((s) => s.phone === '01711112222')!;
  data = {
    ...data,
    students: data.students.map((s) => (s.id === rafi.id ? { ...s, previousDue: 300 } : s)),
  };
  const promoted = promoteStudentsAcademicYear(data, {
    fromYear: 2026,
    toYear: 2027,
    targetClassId: 'cls-11',
    targetClassName: 'Class 11',
    entries: [{ studentId: rafi.id, outcome: 'promoted', resultNote: 'A+' }],
  });
  const after = promoted.students.find((s) => s.id === rafi.id)!;
  assert.equal(after.academicYear, 2027);
  assert.equal(after.className, 'Class 11');
  assert.equal(after.previousDue, 0);
  assert.equal(after.historicalDue, 800); // 300 prev + 500 Jan unpaid
  assert.equal(after.academicHistory?.length, 1);
  assert.equal(after.academicHistory?.[0]?.outcome, 'promoted');
});

test('batch transfer logs history and batch schedule change generates notice', () => {
  const data0 = makeFixture();
  const rafi = data0.students.find((s) => s.phone === '01711112222')!;
  const transferred = transferStudentBatchWithHistory(data0, {
    studentId: rafi.id,
    targetBatchId: 'b-b',
    updateFeeToBatchDefault: true,
    effectiveDateISO: '2026-01-20',
    reason: 'সময় সমস্যা',
  });
  const after = transferred.students.find((s) => s.id === rafi.id)!;
  assert.equal(after.batchId, 'b-b');
  assert.equal(after.monthlyFee, 800);
  assert.equal(after.transferHistory?.length, 1);
  assert.equal(after.transferHistory?.[0]?.reason, 'সময় সমস্যা');

  const { nextData: schData, noticeText } = updateBatchWithScheduleHistory(
    data0,
    'b-a',
    { schedule: 'রবি, মঙ্গল, বৃহঃ', time: '08:00 - 09:30' },
    '2026-02-01',
    'নতুন রুটিন'
  );
  assert.ok(noticeText && noticeText.includes('Morning Math'));
  assert.equal(schData.batches.find((b) => b.id === 'b-a')?.scheduleHistory?.length, 1);
});

test('security hashing, lockout, unique TXN ID, and WhatsApp link work properly', () => {
  const h = hashSecretSync('1234');
  assert.ok(h.includes(':'));
  assert.equal(verifySecretSync('1234', h), true);
  assert.equal(verifySecretSync('9999', h), false);

  let sec: SecuritySettings = {
    appLockEnabled: false,
    appLockMethods: [],
    autoLockMinutes: 5,
    transactionPinEnabled: true,
    transactionPinHash: h,
  };
  for (let i = 0; i < 4; i += 1) {
    sec = registerFailedTxPinAttempt(sec, 1000);
    assert.equal(isTransactionPinLocked(sec, 1000).locked, false);
  }
  sec = registerFailedTxPinAttempt(sec, 1000);
  assert.equal(isTransactionPinLocked(sec, 1000).locked, true);
  const cleared = clearTxPinFailures(sec);
  assert.equal(isTransactionPinLocked(cleared, 1000).locked, false);

  const id1 = generateUniqueTransactionId('2026-01-15');
  const id2 = generateUniqueTransactionId('2026-01-15');
  assert.ok(id1.startsWith('BF-20260115-'));
  assert.notEqual(id1, id2);

  const wa = buildWhatsAppUrl('01711112222', 'বেতন বাকি');
  assert.ok(wa.startsWith('https://wa.me/8801711112222?text='));
});
