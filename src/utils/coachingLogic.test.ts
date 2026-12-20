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
  addExpenseRecord,
  addIncomeRecord,
  addRefundRecord,
  addTeacherStaff,
  computeTeacherPayrollSummary,
  editPayment,
  editTeacherSalaryPayment,
  findDuplicatePaymentIds,
  recordTeacherSalaryPayment,
  updateIncomeRecord,
  voidExpenseRecord,
  voidIncomeRecord,
  voidPayment,
  voidRefundRecord,
  voidTeacherSalaryPayment,
} from './financeOperations';
import {
  addStudent,
  applyAutoMonthlyRolloverIfNeeded,
  buildGuardianReminderMessage,
  buildNotifications,
  clearAllDues,
  clearAllFinancials,
  clearCollectionsAndExpenses,
  computeBatchSummaries,
  computeClassSummaries,
  computeDashboardSummary,
  computeMonthlyIncomeBreakdown,
  computeStudentLedgerSummary,
  computeStudentMonthlyTracking,
  createOtherFeeItem,
  deleteStudent,
  exportLedgerCSV,
  exportStudentsCSV,
  filterStudents,
  getDueStudentsByFilter,
  getPaymentsByPeriod,
  getStudentBatchFee,
  getStudentBatchNames,
  getStudentEnrollments,
  isBatchActive,
  isStudentInBatch,
  parseAndValidateBackup,
  recordPayment,
  resetAllAppData,
  resetMonthlyBillingCycle,
  resetMonthlyIncomeCounter,
  resetNetBalanceCounter,
  resetTotalIncomeCounter,
  resetYearlyIncomeCounter,
  reversePayment,
  serializeBackup,
  summarizePayments,
  toggleBatchActive,
  toggleStudentActive,
  transferStudentBatch,
  updateStudent,
} from './coachingLogic';
import {
  DEFAULT_TEACHER_ID,
  addTeacherAccount,
  createDefaultTeacherRegistry,
  getTeacherStorageKey,
  renameTeacherAccount,
} from './teacherAccounts';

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

test('createEmptyAppData initializes BatchFee with zero demo/sample records', () => {
  const empty = createEmptyAppData();
  assert.equal(APP_NAME_BN, 'BatchFee');
  assert.equal(APP_NAME_EN, 'BatchFee');
  assert.equal(empty.settings.centerName, 'BatchFee');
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

test('clearCollectionsAndExpenses, clearAllDues, clearAllFinancials, and resetAllAppData zero balances cleanly', () => {
  const data = makeTestFixture();
  data.settings.activeMonthKey = '2026-12';
  data.expenses = [
    {
      id: 'exp-1',
      title: 'রুম ভাড়া',
      category: 'রুম ভাড়া',
      amount: 1000,
      dateISO: '2026-12-10',
      dateLabel: '10 ডিসে 2026',
      method: 'cash',
    },
  ];

  // 1. Clear collections & expenses only
  const noCash = clearCollectionsAndExpenses(data);
  const sNoCash = computeDashboardSummary(noCash, '2026-12-12');
  assert.equal(sNoCash.netBalance, 0);
  assert.equal(sNoCash.dailyIncome, 0);
  assert.equal(sNoCash.monthlyIncome, 0);
  assert.equal(sNoCash.sixMonthIncome, 0);
  assert.equal(sNoCash.yearlyIncome, 0);
  assert.equal(sNoCash.totalCollected, 0);
  assert.equal(sNoCash.totalExpense, 0);
  assert.equal(noCash.students.length, 3);
  assert.ok(sNoCash.totalDue > 0); // dues remain intact

  // 2. Clear dues only (preserves payments & expenses)
  const noDues = clearAllDues(data);
  const sNoDues = computeDashboardSummary(noDues, '2026-12-12');
  assert.equal(sNoDues.totalDue, 0);
  assert.equal(sNoDues.tuitionDueTotal, 0);
  assert.equal(sNoDues.otherFeeDueTotal, 0);
  assert.equal(sNoDues.totalCollected, 2900);
  assert.equal(sNoDues.netBalance, 1900);
  assert.equal(buildNotifications(noDues).length, 0);
  assert.equal(
    computeStudentMonthlyTracking(noDues, noDues.students[0], '2026-12').dueMonthsCount,
    0
  );

  // Backup round-trip keeps tuitionWaivedThroughMonthKey
  const restored = parseAndValidateBackup(serializeBackup(noDues));
  assert.equal(restored.valid, true);
  assert.equal(
    restored.data!.students[0].tuitionWaivedThroughMonthKey,
    '2026-12'
  );

  // Next month rollover resumes normal tuition fee without carrying over waived Dec due
  const rolledJan = applyAutoMonthlyRolloverIfNeeded(
    noDues,
    new Date(2027, 0, 2, 10, 0, 0)
  );
  assert.equal(rolledJan.rolledOver, true);
  const st1Jan = rolledJan.data.students.find((s) => s.id === 'st-1')!;
  assert.equal(st1Jan.previousDue, 0);
  assert.equal(computeDashboardSummary(rolledJan.data, '2027-01-02').tuitionDueTotal, 1800 + 1800 + 1500);

  // 3. Clear ALL financials & dues at once (keeps students, classes, batches)
  const zeroAll = clearAllFinancials(data);
  const sZeroAll = computeDashboardSummary(zeroAll, '2026-12-12');
  assert.equal(sZeroAll.netBalance, 0);
  assert.equal(sZeroAll.dailyIncome, 0);
  assert.equal(sZeroAll.monthlyIncome, 0);
  assert.equal(sZeroAll.sixMonthIncome, 0);
  assert.equal(sZeroAll.yearlyIncome, 0);
  assert.equal(sZeroAll.totalCollected, 0);
  assert.equal(sZeroAll.totalExpense, 0);
  assert.equal(sZeroAll.totalDue, 0);
  assert.equal(sZeroAll.totalStudents, 3);
  assert.equal(sZeroAll.activeBatches, 2);
  assert.equal(buildNotifications(zeroAll).length, 0);

  // 4. Factory reset clears everything while keeping center branding
  const factory = resetAllAppData(data, new Date(2026, 11, 18));
  assert.equal(factory.settings.centerName, 'টেস্ট একাডেমি');
  assert.equal(factory.students.length, 0);
  assert.equal(factory.batches.length, 0);
  assert.equal(factory.classes.length, 0);
  assert.equal(factory.payments.length, 0);
  assert.equal(factory.expenses.length, 0);
  assert.equal(factory.otherFeeItems.length, 0);
});

test('independent monthly/yearly/total/net resets, auto year rollover, and deleteStudent cleanup work cleanly', () => {
  const data = makeTestFixture();
  data.settings.activeMonthKey = '2026-12';
  data.expenses = [
    {
      id: 'exp-net',
      title: 'শিট',
      category: 'প্রিন্ট ও শিট',
      amount: 400,
      dateISO: '2026-12-12',
      dateLabel: '12 ডিসে 2026',
      method: 'cash',
    },
  ];
  // Base values on 2026-12-12: monthly=2900, yearly=2900, total=2900, expense=400, net=2500

  // 1. Reset ONLY monthly income
  const mZero = resetMonthlyIncomeCounter(data, '2026-12-12');
  const sm = computeDashboardSummary(mZero, '2026-12-12');
  assert.equal(sm.monthlyIncome, 0);
  assert.equal(sm.yearlyIncome, 2900);
  assert.equal(sm.totalCollected, 2900);
  assert.equal(sm.netBalance, 2500);
  assert.equal(mZero.payments.length, 3); // receipts preserved

  // 2. Reset ONLY net profit/cash
  const nZero = resetNetBalanceCounter(mZero);
  const sn = computeDashboardSummary(nZero, '2026-12-12');
  assert.equal(sn.netBalance, 0);
  assert.equal(sn.totalCollected, 2900);

  // 3. Reset ONLY total income
  const tZero = resetTotalIncomeCounter(nZero);
  const st = computeDashboardSummary(tZero, '2026-12-12');
  assert.equal(st.totalCollected, 0);
  assert.equal(st.netBalance, 0); // unaffected by total offset

  // 4. Reset ONLY yearly income
  const yZero = resetYearlyIncomeCounter(tZero, '2026-12-12');
  const sy = computeDashboardSummary(yZero, '2026-12-12');
  assert.equal(sy.yearlyIncome, 0);

  // New payment after all 4 resets counts cleanly from 0!
  const afterPay = recordPayment(yZero, {
    studentId: 'st-1',
    amount: '500',
    feeType: 'tuition',
    monthLabel: 'ডিসেম্বর ২০২৬',
    forMonthKey: '2026-12',
    method: 'cash',
    dateISO: '2026-12-18',
  }).nextData;
  const sAfter = computeDashboardSummary(afterPay, '2026-12-18');
  assert.equal(sAfter.monthlyIncome, 500);
  assert.equal(sAfter.yearlyIncome, 500);
  assert.equal(sAfter.totalCollected, 500);
  assert.equal(sAfter.netBalance, 500);

  // Backup round-trip keeps balanceResets intact
  const restored = parseAndValidateBackup(serializeBackup(afterPay));
  assert.equal(restored.valid, true);
  assert.equal(restored.data!.settings.balanceResets?.netBalanceOffset, 2500);

  // Year rollover (Dec 2026 -> Jan 2027) expires monthly & yearly offsets and sets yearRolledOver=true
  const ny = applyAutoMonthlyRolloverIfNeeded(
    afterPay,
    new Date(2027, 0, 1, 8, 0, 0)
  );
  assert.equal(ny.rolledOver, true);
  assert.equal(ny.yearRolledOver, true);
  assert.equal(ny.data.settings.balanceResets?.monthlyResetMonthKey, undefined);
  assert.equal(ny.data.settings.balanceResets?.yearlyResetYearKey, undefined);
  const sNY = computeDashboardSummary(ny.data, '2027-01-01');
  assert.equal(sNY.monthlyIncome, 0);
  assert.equal(sNY.yearlyIncome, 0);

  // deleteStudent removes student from both students list and otherFeeItems.studentIds
  const deleted = deleteStudent(data, 'st-1');
  assert.equal(deleted.students.some((s) => s.id === 'st-1'), false);
  assert.equal(
    deleted.otherFeeItems.find((f) => f.id === 'fee-1')!.studentIds.includes('st-1'),
    false
  );
});

test('multi-batch enrollments, per-batch fees, optional fatherName, batch close/reopen, transfer, and teacher isolation', () => {
  const base = makeTestFixture();
  // Add a 3rd batch for targeted transfer testing
  base.batches.push({
    id: 'b-10-eng',
    classId: 'cls-10',
    className: 'দশম শ্রেণি',
    name: 'ইংরেজি ব্যাচ',
    subject: 'ইংরেজি',
    schedule: 'রবি · মঙ্গল',
    time: 'বিকাল ৪:০০',
    room: '১০৩',
    monthlyFee: 1000,
    active: true,
  });

  // 1. Add student enrolled in TWO batches with SEPARATE monthly fees and NO fatherName
  const withMulti = addStudent(base, {
    name: 'নাফিসা তাসনিম',
    classId: 'cls-10',
    className: 'দশম শ্রেণি',
    batchId: 'b-10-sci',
    batchEnrollments: [
      { batchId: 'b-10-sci', monthlyFee: 1600 },
      { batchId: 'b-9-sci', monthlyFee: 1200 },
    ],
    monthlyFee: 2800,
    previousDue: 0,
    phone: '01755667788',
    address: 'মিরপুর',
  });
  const added = withMulti.students.find((s) => s.name === 'নাফিসা তাসনিম')!;
  assert.equal(added.monthlyFee, 2800);
  assert.equal(added.fatherName, undefined);
  assert.equal(added.guardianName, '');
  assert.equal(getStudentEnrollments(added).length, 2);
  assert.equal(isStudentInBatch(added, 'b-10-sci'), true);
  assert.equal(isStudentInBatch(added, 'b-9-sci'), true);
  assert.equal(getStudentBatchFee(added, 'b-10-sci'), 1600);
  assert.equal(getStudentBatchFee(added, 'b-9-sci'), 1200);
  assert.equal(getStudentBatchNames(withMulti.batches, added), 'দশম বিজ্ঞান, নবম বিজ্ঞান');

  // filterStudents matches EITHER enrolled batch
  assert.equal(
    filterStudents(withMulti.students, withMulti.batches, withMulti.otherFeeItems, '', 'all', 'b-9-sci', 'active').some((s) => s.id === added.id),
    true
  );

  // Batch summaries count the multi-batch student in BOTH batches with each batch's own fee
  const bs = computeBatchSummaries(withMulti);
  const b10 = bs.find((b) => b.batch.id === 'b-10-sci')!;
  const b9 = bs.find((b) => b.batch.id === 'b-9-sci')!;
  assert.equal(b10.studentCount, 3); // st-1, st-2, নাফিসা
  assert.equal(b10.expected, 1800 + 1800 + 1600);
  assert.equal(b9.studentCount, 2); // st-3, নাফিসা
  assert.equal(b9.expected, 1500 + 1200);

  // 2. Record payment (Cash) & verify batchNameSnapshot is captured
  const paidRes = recordPayment(withMulti, {
    studentId: added.id,
    amount: '1600',
    feeType: 'tuition',
    monthLabel: 'ডিসেম্বর ২০২৬',
    forMonthKey: '2026-12',
    method: 'cash',
    dateISO: '2026-12-19',
  });
  assert.equal(paidRes.receipt.batchNameSnapshot, 'দশম বিজ্ঞান, নবম বিজ্ঞান');

  // 3. Edit student to update per-batch fee & verify feeHistory recorded
  const edited = updateStudent(paidRes.nextData, added.id, {
    fatherName: 'মো. রফিকুল ইসলাম',
    batchEnrollments: [
      { batchId: 'b-10-sci', monthlyFee: 1800 },
      { batchId: 'b-9-sci', monthlyFee: 1200 },
    ],
  });
  const editedStu = edited.students.find((s) => s.id === added.id)!;
  assert.equal(editedStu.monthlyFee, 3000);
  assert.equal(editedStu.fatherName, 'মো. রফিকুল ইসলাম');
  assert.equal(editedStu.feeHistory.length, 2);

  // 4. Transfer ONLY the second batch (b-9-sci -> b-10-eng) keeping b-10-sci intact!
  const transferred = transferStudentBatch(edited, added.id, 'b-10-eng', true, 'b-9-sci');
  const trStu = transferred.students.find((s) => s.id === added.id)!;
  assert.equal(isStudentInBatch(trStu, 'b-10-sci'), true);
  assert.equal(isStudentInBatch(trStu, 'b-9-sci'), false);
  assert.equal(isStudentInBatch(trStu, 'b-10-eng'), true);
  assert.equal(trStu.monthlyFee, 1800 + 1000);

  // 5. Close batch -> activeBatches drops while totalBatches & payment history stay intact!
  const closed = toggleBatchActive(transferred, 'b-10-eng');
  const closedBatch = closed.batches.find((b) => b.id === 'b-10-eng')!;
  assert.equal(isBatchActive(closedBatch), false);
  const sum = computeDashboardSummary(toggleStudentActive(closed, 'st-3'), '2026-12-19');
  assert.equal(sum.totalStudents, 3); // active students
  assert.equal(sum.allStudentsCount, 4); // active + inactive
  assert.equal(sum.inactiveStudents, 1);
  assert.equal(sum.activeBatches, 2); // open batches only
  assert.equal(sum.totalBatches, 3); // all batches

  // 6. Backup round-trip keeps batchEnrollments, active=false, fatherName, batchNameSnapshot
  const restored = parseAndValidateBackup(serializeBackup(closed));
  assert.equal(restored.valid, true);
  assert.equal(restored.data!.batches.find((b) => b.id === 'b-10-eng')!.active, false);
  const rStu = restored.data!.students.find((s) => s.id === added.id)!;
  assert.equal(rStu.batchEnrollments!.length, 2);
  assert.equal(rStu.fatherName, 'মো. রফিকুল ইসলাম');
  assert.equal(
    restored.data!.payments.find((p) => p.id === paidRes.receipt.id)!.batchNameSnapshot,
    'দশম বিজ্ঞান, নবম বিজ্ঞান'
  );

  // 7. Deleting student preserves payment history
  const afterDel = deleteStudent(restored.data!, added.id);
  assert.equal(afterDel.students.some((s) => s.id === added.id), false);
  assert.equal(afterDel.payments.some((p) => p.id === paidRes.receipt.id), true);

  // 8. Isolated teacher storage keys
  const reg0 = createDefaultTeacherRegistry('কামরুল স্যার');
  assert.equal(getTeacherStorageKey(DEFAULT_TEACHER_ID), 'hishabi_coaching_db_v2');
  const { registry: reg1, created } = addTeacherAccount(reg0, 'ফাতেমা ম্যাম', '01811223344');
  assert.notEqual(getTeacherStorageKey(created.id), getTeacherStorageKey(DEFAULT_TEACHER_ID));
  assert.equal(reg1.activeTeacherId, created.id);
  const reg2 = renameTeacherAccount(reg1, created.id, 'ফাতেমা খাতুন');
  assert.equal(reg2.teachers.find((t) => t.id === created.id)!.name, 'ফাতেমা খাতুন');
});

test('extra income/expense daily-monthly-yearly profit, teacher salary single-expense sync, and voiding work without double-counting', () => {
  let data = makeTestFixture();
  // Baseline fixture on 2026-12-12: payments = 2900, expenses = 0, netBalance = 2900
  const baseSum = computeDashboardSummary(data, '2026-12-12');
  assert.equal(baseSum.grossIncomeRaw, 2900);
  assert.equal(baseSum.netBalance, 2900);

  // 1. Add extra income (500 on 2026-12-12)
  data = addIncomeRecord(
    data,
    {
      title: 'ভর্তি ফর্ম বিক্রি',
      category: 'ভর্তি ফর্ম বিক্রি',
      amount: 500,
      dateISO: '2026-12-12',
      method: 'cash',
    },
    'কামরুল স্যার'
  ).nextData;

  let s = computeDashboardSummary(data, '2026-12-12');
  assert.equal(s.extraIncomeTotal, 500);
  assert.equal(s.dailyExtraIncome, 500);
  assert.equal(s.dailyIncome, 800); // pay-1 (300) + extra (500)
  assert.equal(s.monthlyIncome, 3400); // 2900 + 500
  assert.equal(s.yearlyIncome, 3400);
  assert.equal(s.netBalance, 3400);

  // Edit extra income to 700
  const incId = data.incomes![0].id;
  data = updateIncomeRecord(
    data,
    incId,
    {
      title: 'ভর্তি ফর্ম ও শিট বিক্রি',
      category: 'ভর্তি ফর্ম বিক্রি',
      amount: 700,
      dateISO: '2026-12-12',
      method: 'mobile_banking',
      mobileProvider: 'bKash',
    },
    'সঠিক পরিমাণ সংশোধন',
    'কামরুল স্যার'
  );
  s = computeDashboardSummary(data, '2026-12-12');
  assert.equal(s.extraIncomeTotal, 700);
  assert.equal(s.netBalance, 3600);

  // 2. Add staff teacher & pay salary (1000) -> MUST create EXACTLY 1 linked expense, NO double-counting!
  const tRes = addTeacherStaff(
    data,
    {
      name: 'রফিক স্যার',
      phone: '01799998888',
      subject: 'গণিত',
      monthlySalary: 3000,
    },
    'কামরুল স্যার'
  );
  data = tRes.nextData;

  const salRes = recordTeacherSalaryPayment(
    data,
    {
      teacherId: tRes.teacher.id,
      monthKey: '2026-12',
      amount: 1000,
      dateISO: '2026-12-12',
      method: 'cash',
    },
    'কামরুল স্যার'
  );
  data = salRes.nextData;

  assert.equal(data.expenses.length, 1);
  assert.equal(data.expenses[0].category, 'শিক্ষক সম্মানী');
  assert.equal(data.expenses[0].teacherSalaryPaymentId, salRes.salaryPayment.id);

  s = computeDashboardSummary(data, '2026-12-12');
  assert.equal(s.totalTeacherSalaryPaid, 1000);
  assert.equal(s.totalTeacherSalaryDue, 2000);
  assert.equal(s.totalExpense, 1000); // NOT 2000!
  assert.equal(s.dailyExpense, 1000);
  assert.equal(s.dailyProfit, 1000 - 1000); // (300 + 700) - 1000 = 0
  assert.equal(s.netBalance, 3600 - 1000); // 2600

  // 3. Edit salary payment to 1200 -> linked expense syncs atomically
  data = editTeacherSalaryPayment(
    data,
    salRes.salaryPayment.id,
    {
      monthKey: '2026-12',
      amount: 1200,
      dateISO: '2026-12-12',
      method: 'cash',
    },
    'অগ্রিম ২০০ যোগ',
    'কামরুল স্যার'
  );
  assert.equal(data.expenses[0].amount, 1200);
  const payroll = computeTeacherPayrollSummary(data, '2026-12');
  assert.equal(payroll.totalPaidThisMonth, 1200);
  assert.equal(payroll.totalDueThisMonth, 1800);

  // 4. Add normal expense (200) + refund (300)
  data = addExpenseRecord(
    data,
    {
      title: 'শিট প্রিন্ট',
      category: 'প্রিন্ট ও শিট',
      amount: 200,
      dateISO: '2026-12-12',
      method: 'cash',
    },
    'কামরুল স্যার'
  ).nextData;

  const rfRes = addRefundRecord(
    data,
    {
      studentId: 'st-2',
      amount: 300,
      dateISO: '2026-12-12',
      reason: 'অতিরিক্ত জমা',
      method: 'cash',
    },
    'কামরুল স্যার'
  );
  data = rfRes.nextData;

  s = computeDashboardSummary(data, '2026-12-12');
  assert.equal(s.totalExpense, 1400); // 1200 + 200
  assert.equal(s.totalRefunds, 300);
  assert.equal(s.netBalance, 3600 - 1400 - 300); // 1900
  assert.equal(s.monthlyProfit, 3600 - 1400 - 300);

  // 5. Void salary -> voids linked expense atomically!
  data = voidTeacherSalaryPayment(data, salRes.salaryPayment.id, 'ভুল এন্ট্রি', 'কামরুল স্যার');
  assert.equal(data.expenses.find((e) => e.id === salRes.expense.id)!.status, 'voided');
  s = computeDashboardSummary(data, '2026-12-12');
  assert.equal(s.totalExpense, 200);
  assert.equal(s.totalTeacherSalaryPaid, 0);
  assert.equal(s.totalTeacherSalaryDue, 3000);

  // 6. Void extra income, expense, refund -> all excluded from totals
  data = voidIncomeRecord(data, incId, 'ভুল এন্ট্রি', 'কামরুল স্যার');
  data = voidExpenseRecord(data, data.expenses.find((e) => e.title === 'শিট প্রিন্ট')!.id, 'বাতিল', 'কামরুল স্যার');
  data = voidRefundRecord(data, rfRes.refund.id, 'ফেরত বাতিল', 'কামরুল স্যার');
  s = computeDashboardSummary(data, '2026-12-12');
  assert.equal(s.extraIncomeTotal, 0);
  assert.equal(s.totalExpense, 0);
  assert.equal(s.totalRefunds, 0);
  assert.equal(s.netBalance, 2900);
});

test('payment edit, void, duplicate detection, audit logs, due-day reminders, and backup migration work end-to-end', () => {
  let data = makeTestFixture();
  // Assign paymentDueDay = 5 on st-1 so on 2026-12-12 due date IS reached
  data = {
    ...data,
    settings: { ...data.settings, defaultPaymentDueDay: 10 },
    students: data.students.map((s) =>
      s.id === 'st-1' ? { ...s, paymentDueDay: 5 } : s
    ),
  };

  // Check due-day reminder before payment
  const notifsBefore = buildNotifications(data, '2026-12-12');
  const st1TuitionNotif = notifsBefore.find(
    (n) => n.studentId === 'st-1' && n.kind === 'tuition_due'
  )!;
  assert.ok(st1TuitionNotif);
  assert.equal(st1TuitionNotif.dueDay, 5);
  assert.equal(st1TuitionNotif.isDueDateReached, true);
  assert.ok((st1TuitionNotif.dueMonthsCount || 0) >= 1);

  // Record duplicate-looking payment twice for st-1 on 2026-12-12
  const p1 = recordPayment(data, {
    studentId: 'st-1',
    amount: '1000',
    feeType: 'tuition',
    monthLabel: 'ডিসেম্বর ২০২৬',
    forMonthKey: '2026-12',
    method: 'cash',
    dateISO: '2026-12-12',
  });
  data = p1.nextData;

  const p2 = recordPayment(data, {
    studentId: 'st-1',
    amount: '1000',
    feeType: 'tuition',
    monthLabel: 'ডিসেম্বর ২০২৬',
    forMonthKey: '2026-12',
    method: 'cash',
    dateISO: '2026-12-12',
  });
  data = p2.nextData;

  const dups = findDuplicatePaymentIds(data.payments);
  assert.equal(dups.has(p1.receipt.id), true);
  assert.equal(dups.has(p2.receipt.id), true);

  // Void p2 -> duplicate disappears and st-1 balance restores accurately
  data = voidPayment(data, p2.receipt.id, 'ডুপ্লিকেট এন্ট্রি', 'কামরুল স্যার');
  assert.equal(findDuplicatePaymentIds(data.payments).size, 0);
  assert.equal(data.payments.find((p) => p.id === p2.receipt.id)!.status, 'voided');

  // Edit p1 from 1000 to 2400 (covers st-1's 600 prev due + 1800 current month!)
  data = editPayment(
    data,
    p1.receipt.id,
    {
      amount: 2400,
      dateISO: '2026-12-12',
      forMonthKey: '2026-12',
      method: 'mobile_banking',
      mobileProvider: 'Nagad',
      note: 'সংশোধিত পেমেন্ট',
    },
    'পুরো বেতন সমন্বয়',
    'কামরুল স্যার'
  ).nextData;

  const st1After = data.students.find((s) => s.id === 'st-1')!;
  assert.equal(st1After.previousDue, 0);
  assert.equal(st1After.paidThisMonth, 1800);

  // Auto-update reminder: st-1 tuition reminder should now be gone!
  const notifsAfter = buildNotifications(data, '2026-12-12');
  assert.equal(
    notifsAfter.some((n) => n.studentId === 'st-1' && (n.kind === 'tuition_due' || n.kind === 'overdue')),
    false
  );

  // Audit log captured void + edit with before/after snapshots and actor
  assert.ok((data.auditLogs || []).length >= 2);
  const editLog = data.auditLogs!.find((l) => l.action === 'edit' && l.entityId === p1.receipt.id)!;
  assert.equal(editLog.performedBy, 'কামরুল স্যার');
  assert.ok(editLog.beforeSnapshot && editLog.afterSnapshot);
  assert.equal(editLog.reason, 'পুরো বেতন সমন্বয়');

  // Backup round-trip preserves voided status, auditLogs, paymentDueDay, defaultPaymentDueDay
  const restored = parseAndValidateBackup(serializeBackup(data));
  assert.equal(restored.valid, true);
  assert.equal(restored.data!.settings.defaultPaymentDueDay, 10);
  assert.equal(restored.data!.students.find((s) => s.id === 'st-1')!.paymentDueDay, 5);
  assert.equal(restored.data!.payments.find((p) => p.id === p2.receipt.id)!.status, 'voided');
  assert.ok((restored.data!.auditLogs || []).length >= 2);
});





