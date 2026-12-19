import assert from 'node:assert/strict';
import test from 'node:test';
import {
  APP_NAME_BN,
  APP_NAME_EN,
  CURRENT_DATA_VERSION,
  DEFAULT_SMS_TEMPLATE,
  createEmptyAppData,
  formatMonthLabelBn,
  parseMonthLabelToKey,
  shiftMonthKey,
} from '../data/coachingData';
import type { AppData } from '../types';
import {
  addStudent,
  applyAutoMonthlyRolloverIfNeeded,
  buildGuardianReminderMessage,
  buildNotifications,
  computeClassSummaries,
  computeDashboardSummary,
  computeMonthlyIncomeBreakdown,
  computeStudentLedgerSummary,
  computeStudentMonthlyTracking,
  createOtherFeeItem,
  exportLedgerCSV,
  exportStudentsCSV,
  getDueStudentsByFilter,
  getPaymentsByPeriod,
  parseAndValidateBackup,
  recordPayment,
  resetMonthlyBillingCycle,
  reversePayment,
  serializeBackup,
  summarizePayments,
  toggleStudentActive,
  transferStudentBatch,
  updateStudent,
} from './coachingLogic';

function makeTestFixture(): AppData {
  return {
    version: CURRENT_DATA_VERSION,
    settings: {
      centerName: 'টেস্ট একাডেমি',
      directorName: 'শিক্ষক',
      phone: '01700000000',
      address: 'ঢাকা',
      activeMonthLabel: 'ডিসেম্বর ২০২৬',
      receiptNote: 'ধন্যবাদ',
      smsTemplate: DEFAULT_SMS_TEMPLATE,
    },
    classes: [
      { id: 'cls-9', name: 'নবম শ্রেণি' },
      { id: 'cls-10', name: 'দশম শ্রেণি' },
      { id: 'cls-12', name: 'দ্বাদশ শ্রেণি' },
    ],
    batches: [
      {
        id: 'b-10-sci',
        classId: 'cls-10',
        className: 'দশম শ্রেণি',
        name: 'দশম বিজ্ঞান',
        subject: 'গণিত',
        schedule: 'শনি · সোম · বুধ',
        time: 'সকাল ৭:৩০',
        room: 'রুম ১০১',
        monthlyFee: 1800,
      },
      {
        id: 'b-9-sci',
        classId: 'cls-9',
        className: 'নবম শ্রেণি',
        name: 'নবম বিজ্ঞান',
        subject: 'রসায়ন',
        schedule: 'রবি · মঙ্গল',
        time: 'বিকাল ৪:০০',
        room: 'রুম ১০২',
        monthlyFee: 1500,
      },
    ],
    students: [
      {
        id: 'st-1',
        name: 'শিক্ষার্থী ক',
        initials: 'শি',
        classId: 'cls-10',
        className: 'দশম শ্রেণি',
        batchId: 'b-10-sci',
        monthlyFee: 1800,
        paidThisMonth: 0,
        previousDue: 600,
        guardianName: 'অভিভাবক ক',
        guardianRelation: 'বাবা',
        phone: '01711111111',
        joinedDate: '2026-01-12',
        avatarTone: '#0F6B50',
        active: true,
        feeHistory: [],
      },
      {
        id: 'st-2',
        name: 'শিক্ষার্থী খ',
        initials: 'শি',
        classId: 'cls-10',
        className: 'দশম শ্রেণি',
        batchId: 'b-10-sci',
        monthlyFee: 1800,
        paidThisMonth: 1800,
        previousDue: 0,
        guardianName: 'অভিভাবক খ',
        guardianRelation: 'মা',
        phone: '01811111111',
        joinedDate: '2026-01-05',
        avatarTone: '#1D4ED8',
        active: true,
        feeHistory: [],
      },
      {
        id: 'st-3',
        name: 'শিক্ষার্থী গ',
        initials: 'শি',
        classId: 'cls-9',
        className: 'নবম শ্রেণি',
        batchId: 'b-9-sci',
        monthlyFee: 1500,
        paidThisMonth: 800,
        previousDue: 0,
        guardianName: 'অভিভাবক গ',
        guardianRelation: 'বাবা',
        phone: '01911111111',
        joinedDate: '2026-02-01',
        avatarTone: '#B45309',
        active: true,
        feeHistory: [],
      },
    ],
    otherFeeItems: [
      {
        id: 'fee-1',
        title: 'মডেল টেস্ট ফি',
        category: 'মাসিক টেস্ট ফি',
        amount: 300,
        assignedScope: 'batch',
        targetId: 'b-10-sci',
        studentIds: ['st-1', 'st-2'],
        createdAtISO: '2026-12-01',
        paidByStudent: { 'st-2': 300 },
      },
      {
        id: 'fee-2',
        title: 'লেকচার শিট ফি',
        category: 'শিট ফি',
        amount: 250,
        assignedScope: 'batch',
        targetId: 'b-9-sci',
        studentIds: ['st-3'],
        createdAtISO: '2026-12-02',
        paidByStudent: {},
      },
    ],
    payments: [
      {
        id: 'pay-1',
        studentId: 'st-2',
        studentNameSnapshot: 'শিক্ষার্থী খ',
        amount: 300,
        dateISO: '2026-12-12',
        dateLabel: '12 ডিসে 2026',
        monthLabel: 'ডিসেম্বর ২০২৬',
        feeType: 'other',
        categoryLabel: 'মডেল টেস্ট ফি',
        otherFeeId: 'fee-1',
        method: 'cash',
        receiptNo: 'REC-01',
        appliedToPreviousDue: 0,
        appliedToCurrentMonth: 0,
      },
      {
        id: 'pay-2',
        studentId: 'st-2',
        studentNameSnapshot: 'শিক্ষার্থী খ',
        amount: 1800,
        dateISO: '2026-12-03',
        dateLabel: '03 ডিসে 2026',
        monthLabel: 'ডিসেম্বর ২০২৬',
        feeType: 'tuition',
        categoryLabel: 'মাসিক বেতন',
        method: 'mobile_banking',
        mobileProvider: 'bKash',
        transactionId: 'BK111222',
        receiptNo: 'REC-02',
        appliedToPreviousDue: 0,
        appliedToCurrentMonth: 1800,
      },
      {
        id: 'pay-3',
        studentId: 'st-3',
        studentNameSnapshot: 'শিক্ষার্থী গ',
        amount: 800,
        dateISO: '2026-12-07',
        dateLabel: '07 ডিসে 2026',
        monthLabel: 'ডিসেম্বর ২০২৬',
        feeType: 'tuition',
        categoryLabel: 'মাসিক বেতন',
        method: 'mobile_banking',
        mobileProvider: 'Nagad',
        transactionId: 'NG333444',
        receiptNo: 'REC-03',
        appliedToPreviousDue: 0,
        appliedToCurrentMonth: 800,
      },
    ],
    expenses: [],
    attendance: [],
  };
}

test('createEmptyAppData initializes Hishabi with zero demo/sample records', () => {
  const empty = createEmptyAppData();
  assert.equal(APP_NAME_BN, 'হিসাবি');
  assert.equal(APP_NAME_EN, 'Hishabi');
  assert.equal(empty.settings.centerName, 'হিসাবি');
  assert.equal(empty.classes.length, 0);
  assert.equal(empty.batches.length, 0);
  assert.equal(empty.students.length, 0);
  assert.equal(empty.otherFeeItems.length, 0);
  assert.equal(empty.payments.length, 0);
  assert.equal(empty.expenses.length, 0);
  assert.equal(empty.attendance.length, 0);

  const summary = computeDashboardSummary(empty, '2026-12-18');
  assert.equal(summary.totalStudents, 0);
  assert.equal(summary.totalClasses, 0);
  assert.equal(summary.activeBatches, 0);
  assert.equal(summary.totalCollected, 0);
  assert.equal(summary.totalDue, 0);
  assert.equal(summary.netBalance, 0);
});

test('dashboard summary computes tuition, other fees, daily/monthly/yearly income, and separate dues', () => {
  const data = makeTestFixture();
  const s = computeDashboardSummary(data, '2026-12-12');
  assert.equal(s.totalStudents, 3);
  assert.equal(s.totalClasses, 3);
  assert.equal(s.activeBatches, 2);
  assert.equal(s.tuitionCollected, 2600);
  assert.equal(s.otherFeeCollected, 300);
  assert.equal(s.totalCollected, 2900);
  assert.equal(s.dailyIncome, 300);
  assert.equal(s.monthlyIncome, 2900);
  assert.equal(s.yearlyIncome, 2900);
  assert.equal(s.tuitionDueTotal, 3100);
  assert.equal(s.otherFeeDueTotal, 550);
  assert.equal(s.totalDue, 3650);
});

test('strict separation: tuition payment never changes other fees and other fee never changes tuition', () => {
  const data = makeTestFixture();
  const st1Before = computeStudentLedgerSummary(data, data.students.find((s) => s.id === 'st-1')!);
  assert.equal(st1Before.totalTuitionDue, 2400);
  assert.equal(st1Before.otherFeesDue, 300);

  const r1 = recordPayment(data, {
    studentId: 'st-1',
    amount: '1000',
    feeType: 'tuition',
    monthLabel: 'ডিসেম্বর ২০২৬',
    method: 'mobile_banking',
    mobileProvider: 'bKash',
    transactionId: 'BK12345',
    dateISO: '2026-12-18',
    note: 'আংশিক পরিশোধ',
  });
  const st1AfterTuition = computeStudentLedgerSummary(
    r1.nextData,
    r1.nextData.students.find((s) => s.id === 'st-1')!
  );
  assert.equal(st1AfterTuition.previousTuitionDue, 0);
  assert.equal(st1AfterTuition.currentMonthTuitionPaid, 400);
  assert.equal(st1AfterTuition.totalTuitionDue, 1400);
  assert.equal(st1AfterTuition.otherFeesDue, 300);

  const r2 = recordPayment(r1.nextData, {
    studentId: 'st-1',
    amount: '150',
    feeType: 'other',
    otherFeeId: 'fee-1',
    monthLabel: 'ডিসেম্বর ২০২৬',
    method: 'cash',
    dateISO: '2026-12-18',
  });
  const st1AfterOther = computeStudentLedgerSummary(
    r2.nextData,
    r2.nextData.students.find((s) => s.id === 'st-1')!
  );
  assert.equal(st1AfterOther.totalTuitionDue, 1400);
  assert.equal(st1AfterOther.otherFeesDue, 150);

  const reversed = reversePayment(r2.nextData, r2.receipt.id);
  const st1Reversed = computeStudentLedgerSummary(
    reversed,
    reversed.students.find((s) => s.id === 'st-1')!
  );
  assert.equal(st1Reversed.otherFeesDue, 300);
  assert.equal(st1Reversed.totalTuitionDue, 1400);
});

test('other fee creation assigns accurately by class', () => {
  const data = makeTestFixture();
  const byClass = createOtherFeeItem(data, {
    title: 'বার্ষিক পরীক্ষা ফি',
    category: 'বার্ষিক পরীক্ষা ফি',
    amount: 500,
    assignedScope: 'class',
    targetId: 'cls-10',
  });
  assert.deepEqual(byClass.otherFeeItems[0].studentIds.sort(), ['st-1', 'st-2']);
});

test('student fee change history, active/inactive toggle, and batch transfer work cleanly', () => {
  const data = makeTestFixture();
  const updated = updateStudent(data, 'st-3', { monthlyFee: 1700 }, 'নতুন সিলেবাস');
  assert.equal(updated.students.find((s) => s.id === 'st-3')!.monthlyFee, 1700);
  assert.equal(updated.students.find((s) => s.id === 'st-3')!.feeHistory[0].newFee, 1700);

  const transferred = transferStudentBatch(updated, 'st-3', 'b-10-sci', true);
  assert.equal(transferred.students.find((s) => s.id === 'st-3')!.batchId, 'b-10-sci');
  assert.equal(transferred.students.find((s) => s.id === 'st-3')!.monthlyFee, 1800);

  const toggled = toggleStudentActive(transferred, 'st-3');
  assert.equal(toggled.students.find((s) => s.id === 'st-3')!.active, false);
});

test('notifications, editable SMS template, class summaries, and CSV exports have no Student IDs', () => {
  const data = makeTestFixture();
  const notifs = buildNotifications(data);
  assert.ok(notifs.some((n) => n.kind === 'overdue'));
  assert.ok(notifs.some((n) => n.kind === 'tuition_due'));
  assert.ok(notifs.some((n) => n.kind === 'exam_fee'));
  assert.ok(notifs.some((n) => n.kind === 'sheet_fee'));

  const sms = buildGuardianReminderMessage(data, data.students[0]);
  assert.ok(sms.includes('শিক্ষার্থী ক'));
  assert.ok(sms.includes('৳ 2,700'));

  assert.equal(computeClassSummaries(data).length, 3);

  const stCSV = exportStudentsCSV(data);
  assert.ok(stCSV.startsWith('\uFEFF'));
  assert.ok(!stCSV.includes('st-1'));

  const ledCSV = exportLedgerCSV(data);
  assert.ok(ledCSV.startsWith('\uFEFF'));
  assert.ok(ledCSV.includes('bKash'));
});

test('v1 legacy backup migrates cleanly into v2 schema', () => {
  const v1 = JSON.stringify({
    version: 1,
    settings: {
      centerName: 'পুরাতন একাডেমি',
      directorName: 'শিক্ষক',
      phone: '01700000000',
      address: 'ঢাকা',
      activeMonthLabel: 'ডিসেম্বর ২০২৬',
      receiptNote: 'ধন্যবাদ',
    },
    batches: [
      {
        id: 'b-old',
        name: 'ব্যাচ ১',
        subject: 'গণিত',
        className: 'নবম শ্রেণি',
        schedule: 'শনি',
        time: 'সকাল ৮টা',
        room: '১০১',
        monthlyFee: 1000,
      },
    ],
    students: [
      {
        id: 's-old',
        name: 'রহিম',
        initials: 'র',
        batchId: 'b-old',
        className: 'নবম শ্রেণি',
        monthlyFee: 1000,
        paidThisMonth: 500,
        previousDue: 0,
        guardianName: 'করিম',
        guardianRelation: 'বাবা',
        phone: '01711111111',
        joinedDate: '2026-01-01',
        avatarTone: '#0F6B50',
        active: true,
      },
    ],
    payments: [
      {
        id: 'p-old',
        studentId: 's-old',
        studentNameSnapshot: 'রহিম',
        amount: 500,
        dateISO: '2026-12-01',
        dateLabel: '01 ডিসে 2026',
        monthLabel: 'ডিসেম্বর ২০২৬',
        category: 'মাসিক বেতন',
        method: 'bkash',
        receiptNo: 'REC-01',
        appliedToPreviousDue: 0,
        appliedToCurrentMonth: 500,
      },
    ],
    expenses: [],
    attendance: [],
  });

  const res = parseAndValidateBackup(v1);
  assert.equal(res.valid, true);
  assert.equal(res.data!.version, 2);
  assert.equal(res.data!.payments[0].method, 'mobile_banking');
  assert.equal(res.data!.payments[0].mobileProvider, 'bKash');

  const res2 = parseAndValidateBackup(serializeBackup(res.data!));
  assert.equal(res2.valid, true);
  assert.equal(res2.data!.students.length, 1);
});

test('addStudent and monthly billing rollover work accurately', () => {
  const data = makeTestFixture();
  const added = addStudent(data, {
    name: 'নতুন শিক্ষার্থী',
    classId: 'cls-10',
    className: 'দশম শ্রেণি',
    batchId: 'b-10-sci',
    monthlyFee: 1800,
    previousDue: 0,
    guardianName: 'অভিভাবক',
    guardianRelation: 'বাবা',
    phone: '01722223333',
  });
  assert.equal(added.students.length, 4);

  const rolled = resetMonthlyBillingCycle(added, 'জানুয়ারি ২০২৭');
  assert.equal(rolled.settings.activeMonthLabel, 'জানুয়ারি ২০২৭');
  assert.equal(rolled.students[0].previousDue, 1800);
});

test('dashboard KPI drill-down helpers filter payments by all/today/week, summarize totals, and filter due/partial students', () => {
  const data = makeTestFixture();
  // Fixture payments:
  // pay-1: 2026-12-12, st-2, other 300
  // pay-3: 2026-12-07, st-3, tuition 800
  // pay-2: 2026-12-03, st-2, tuition 1800
  const allP = getPaymentsByPeriod(data.payments, 'all', '2026-12-12');
  assert.deepEqual(
    allP.map((p) => p.id),
    ['pay-1', 'pay-3', 'pay-2']
  );

  const todayP = getPaymentsByPeriod(data.payments, 'today', '2026-12-12');
  assert.deepEqual(
    todayP.map((p) => p.id),
    ['pay-1']
  );

  // 7-day inclusive window ending 2026-12-12 is 2026-12-06 .. 2026-12-12
  const weekP = getPaymentsByPeriod(data.payments, 'week', '2026-12-12');
  assert.deepEqual(
    weekP.map((p) => p.id),
    ['pay-1', 'pay-3']
  );

  const allStats = summarizePayments(allP);
  assert.equal(allStats.count, 3);
  assert.equal(allStats.uniquePayers, 2);
  assert.equal(allStats.tuitionTotal, 2600);
  assert.equal(allStats.otherTotal, 300);
  assert.equal(allStats.totalAmount, 2900);

  const weekStats = summarizePayments(weekP);
  assert.equal(weekStats.count, 2);
  assert.equal(weekStats.uniquePayers, 2);
  assert.equal(weekStats.tuitionTotal, 800);
  assert.equal(weekStats.otherTotal, 300);
  assert.equal(weekStats.totalAmount, 1100);

  // Due filters: st-1 has 0 paid (due), st-3 has 800 paid (partial), st-2 is fully paid
  const allDue = getDueStudentsByFilter(data, 'all');
  assert.deepEqual(
    allDue.map((s) => s.id),
    ['st-1', 'st-3']
  );

  const onlyDue = getDueStudentsByFilter(data, 'due');
  assert.deepEqual(
    onlyDue.map((s) => s.id),
    ['st-1']
  );

  const onlyPartial = getDueStudentsByFilter(data, 'partial');
  assert.deepEqual(
    onlyPartial.map((s) => s.id),
    ['st-3']
  );
});

test('auto monthly rollover resets monthly income to 0 while keeping past payments and computing 6-month/yearly income', () => {
  const data = makeTestFixture();
  data.settings.activeMonthKey = '2026-12';
  data.settings.activeMonthLabel = 'ডিসেম্বর ২০২৬';

  // Record an advance payment for Jan 2027 from st-1
  const withAdvance = recordPayment(data, {
    studentId: 'st-1',
    amount: '1800',
    feeType: 'tuition',
    monthLabel: 'জানুয়ারি ২০২৭',
    forMonthKey: '2027-01',
    method: 'cash',
    dateISO: '2026-12-18',
  }).nextData;

  // Ensure advance payment did NOT modify Dec 2026 paidThisMonth or previousDue
  const st1Before = withAdvance.students.find((s) => s.id === 'st-1')!;
  assert.equal(st1Before.paidThisMonth, 0);
  assert.equal(st1Before.previousDue, 600);

  // Device clock advances into January 2027 (local date)
  const janNow = new Date(2027, 0, 2, 9, 30, 0);
  const rolled = applyAutoMonthlyRolloverIfNeeded(withAdvance, janNow);
  assert.equal(rolled.rolledOver, true);
  assert.equal(rolled.monthsAdvanced, 1);
  assert.equal(rolled.data.settings.activeMonthKey, '2027-01');
  assert.equal(rolled.data.settings.activeMonthLabel, 'জানুয়ারি ২০২৭');

  // Unpaid Dec 2026 tuition (1800) moved into st-1's previousDue, and Jan 2027 advance (1800) credited to paidThisMonth!
  const st1After = rolled.data.students.find((s) => s.id === 'st-1')!;
  assert.equal(st1After.previousDue, 2400);
  assert.equal(st1After.paidThisMonth, 1800);

  // st-2 had paid Dec 2026 in full, so in Jan 2027 paidThisMonth resets to 0
  const st2After = rolled.data.students.find((s) => s.id === 'st-2')!;
  assert.equal(st2After.previousDue, 0);
  assert.equal(st2After.paidThisMonth, 0);

  // On Jan 2, 2027, monthly income is 0 (auto-reset!), while 6-month income STILL contains all Dec 2026 payments!
  const summaryJan = computeDashboardSummary(rolled.data, '2027-01-02');
  assert.equal(summaryJan.monthlyIncome, 0);
  assert.equal(summaryJan.sixMonthIncome, 4700); // 2900 + 1800
  assert.equal(summaryJan.yearlyIncome, 0); // no 2027-dated payments yet
  assert.equal(summaryJan.sixMonthPotentialIncome, (1800 + 1800 + 1500) * 6);
  assert.equal(summaryJan.yearlyPotentialIncome, (1800 + 1800 + 1500) * 12);

  // 6-month breakdown returns 6 entries ending with Jan 2027
  const bd = computeMonthlyIncomeBreakdown(rolled.data.payments, 6, '2027-01-02');
  assert.equal(bd.length, 6);
  assert.equal(bd[0].monthKey, '2027-01');
  assert.equal(bd[0].totalIncome, 0);
  assert.equal(bd[1].monthKey, '2026-12');
  assert.equal(bd[1].totalIncome, 4700);

  // Second run in the same month does NOT double-roll
  const noop = applyAutoMonthlyRolloverIfNeeded(rolled.data, janNow);
  assert.equal(noop.rolledOver, false);
  assert.equal(noop.data.students.find((s) => s.id === 'st-1')!.previousDue, 2400);
});

test('month helpers and student monthly tracking compute paid/due months accurately', () => {
  assert.equal(formatMonthLabelBn('2026-12'), 'ডিসেম্বর ২০২৬');
  assert.equal(parseMonthLabelToKey('জানুয়ারি ২০২৭'), '2027-01');
  assert.equal(shiftMonthKey('2026-12', 1), '2027-01');
  assert.equal(shiftMonthKey('2027-01', -1), '2026-12');

  let data = createEmptyAppData(new Date(2026, 11, 18));
  data = {
    ...data,
    classes: [{ id: 'c-1', name: 'দশম শ্রেণি' }],
    batches: [
      {
        id: 'b-1',
        classId: 'c-1',
        className: 'দশম শ্রেণি',
        name: 'বিজ্ঞান ব্যাচ',
        subject: 'গণিত',
        schedule: 'শনি',
        time: 'সকাল ৮টা',
        room: '১০১',
        monthlyFee: 1500,
      },
    ],
    students: [
      {
        id: 's-track',
        name: 'রাফি',
        initials: 'রা',
        classId: 'c-1',
        className: 'দশম শ্রেণি',
        batchId: 'b-1',
        monthlyFee: 1500,
        paidThisMonth: 0,
        previousDue: 0,
        guardianName: 'বাবা',
        guardianRelation: 'বাবা',
        phone: '01700000000',
        joinedDate: '2026-09-05',
        avatarTone: '#0F6B50',
        active: true,
        feeHistory: [],
      },
    ],
  };

  // Pay Sep 2026 (full), Oct 2026 (full), Nov 2026 (partial 700), leave Dec 2026 unpaid
  data = recordPayment(data, {
    studentId: 's-track',
    amount: '1500',
    feeType: 'tuition',
    forMonthKey: '2026-09',
    monthLabel: 'সেপ্টেম্বর ২০২৬',
    method: 'cash',
    dateISO: '2026-09-10',
  }).nextData;
  data = recordPayment(data, {
    studentId: 's-track',
    amount: '1500',
    feeType: 'tuition',
    forMonthKey: '2026-10',
    monthLabel: 'অক্টোবর ২০২৬',
    method: 'cash',
    dateISO: '2026-10-10',
  }).nextData;
  data = recordPayment(data, {
    studentId: 's-track',
    amount: '700',
    feeType: 'tuition',
    forMonthKey: '2026-11',
    monthLabel: 'নভেম্বর ২০২৬',
    method: 'mobile_banking',
    mobileProvider: 'bKash',
    dateISO: '2026-11-12',
  }).nextData;

  const tracking = computeStudentMonthlyTracking(data, data.students[0], '2026-12');
  assert.equal(tracking.totalMonthsElapsed, 4); // Sep, Oct, Nov, Dec
  assert.equal(tracking.paidMonthsCount, 2); // Sep, Oct
  assert.equal(tracking.partialMonthsCount, 1); // Nov
  assert.equal(tracking.dueMonthsCount, 2); // Nov (partial) + Dec (due)
  assert.equal(tracking.totalCollectedAllTime, 3700);
  assert.equal(tracking.months[0].monthKey, '2026-12');
  assert.equal(tracking.months[0].status, 'due');
  assert.equal(tracking.months[1].monthKey, '2026-11');
  assert.equal(tracking.months[1].status, 'partial');
  assert.equal(tracking.months[1].due, 800);
});


