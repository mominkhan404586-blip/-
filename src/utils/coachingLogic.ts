import {
  AVATAR_TONES,
  CURRENT_DATA_VERSION,
  DEFAULT_SMS_TEMPLATE,
  createEmptyAppData,
  formatMonthLabelBn,
  getCurrentMonthKey,
  parseMonthLabelToKey,
  shiftMonthKey,
} from '../data/coachingData';
import {
  DEFAULT_PREFERRED_TIMEZONE,
  capturePaymentTimestamp,
  formatDateLocalized,
  getLocalDateISO,
  getLocalDateTimeISO,
} from './dateSystem';
import { generateUniqueTransactionId } from './security';
import type {
  AcademicYearRecord,
  AppData,
  AssignScope,
  AuditLogEntry,
  BalanceResetOffsets,
  Batch,
  BatchScheduleChange,
  BatchSummary,
  BatchTransferRecord,
  ClassSummary,
  CoachingClass,
  CreditLedgerEntry,
  CustomReminder,
  DashboardSummary,
  FeeDiscount,
  ExpenseCategory,
  IncomeCategory,
  IncomeRecord,
  MobileProvider,
  MonthlyIncomePoint,
  NotificationItem,
  NotificationKind,
  OtherFeeCategory,
  OtherFeeItem,
  PaymentInput,
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
  RecordStatus,
  RefundReason,
  RefundRecord,
  SecuritySettings,
  Student,
  StudentBatchEnrollment,
  StudentLedgerSummary,
  StudentMonthEntry,
  StudentMonthlyTracking,
  StudentOtherFeeDue,
  TeacherSalaryPayment,
  TeacherStaff,
} from '../types';

function isActiveRec(record?: { status?: RecordStatus } | null): boolean {
  return Boolean(record && record.status !== 'voided');
}

function calcDiscountForFee(
  baseFee: number,
  discount?: FeeDiscount | null,
  monthKey?: string
): number {
  const safeBase = Math.max(0, Math.round(Number(baseFee) || 0));
  if (!discount || !Number.isFinite(discount.value) || discount.value <= 0) return 0;
  if (
    monthKey &&
    discount.effectiveFromMonthKey &&
    /^\d{4}-\d{2}$/.test(discount.effectiveFromMonthKey) &&
    monthKey < discount.effectiveFromMonthKey
  ) {
    return 0;
  }
  if (discount.type === 'percent') {
    const pct = Math.min(100, Math.max(0, discount.value));
    return Math.min(safeBase, Math.round((safeBase * pct) / 100));
  }
  return Math.min(safeBase, Math.round(discount.value));
}

function calcBaseFeeForMonth(student: Student, monthKey?: string): number {
  const currentBase = Math.max(0, Math.round(Number(student.monthlyFee) || 0));
  if (!monthKey || !/^\d{4}-\d{2}$/.test(monthKey)) return currentBase;
  const effectiveChanges = (student.feeHistory || [])
    .filter((h) => h.effectiveFromMonthKey && /^\d{4}-\d{2}$/.test(h.effectiveFromMonthKey))
    .sort((a, b) => (a.effectiveFromMonthKey || '').localeCompare(b.effectiveFromMonthKey || ''));
  for (const ch of effectiveChanges) {
    if ((ch.effectiveFromMonthKey || '') > monthKey) {
      return Math.max(0, Math.round(Number(ch.oldFee) || 0));
    }
  }
  return currentBase;
}

const BN_MONTHS = [
  'জানু',
  'ফেব্রু',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টে',
  'অক্টো',
  'নভে',
  'ডিসে',
];

export function getTodayISO(): string {
  return getLocalDateISO();
}

export function formatDateBn(iso: string): string {
  return formatDateLocalized(iso, 'bn');
}

export function formatCurrency(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const sign = safe < 0 ? '-' : '';
  return `${sign}৳ ${Math.abs(safe).toLocaleString('en-US')}`;
}

export function getInitials(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return 'শি';
  return Array.from(trimmed).slice(0, 2).join('');
}

export function getMethodDisplayBn(
  method: PaymentMethod,
  mobileProvider?: MobileProvider
): string {
  if (method === 'cash') return 'Cash (নগদ)';
  if (mobileProvider) return `Mobile Banking · ${mobileProvider}`;
  return 'Mobile Banking';
}

export function getShortMethodBn(
  method: PaymentMethod,
  mobileProvider?: MobileProvider
): string {
  if (method === 'cash') return 'নগদ';
  if (mobileProvider === 'bKash') return 'bKash';
  if (mobileProvider === 'Nagad') return 'Nagad';
  if (mobileProvider === 'Rocket') return 'Rocket';
  if (mobileProvider === 'Other') return 'মোবাইল ব্যাংকিং';
  return 'মোবাইল ব্যাংকিং';
}

export function isBatchActive(batch: Batch): boolean {
  return batch.active !== false;
}

export function getBatchName(batches: Batch[], batchId: string): string {
  return batches.find((b) => b.id === batchId)?.name || 'নির্ধারিত নয়';
}

export function getClassName(classes: CoachingClass[], classId: string, fallback = 'নির্ধারিত নয়'): string {
  return classes.find((c) => c.id === classId)?.name || fallback;
}

export function normalizeEnrollments(
  enrollments: StudentBatchEnrollment[],
  fallbackJoinedDate?: string
): StudentBatchEnrollment[] {
  const seen = new Set<string>();
  const out: StudentBatchEnrollment[] = [];
  for (const e of enrollments) {
    if (!e || !e.batchId || seen.has(e.batchId)) continue;
    seen.add(e.batchId);
    out.push({
      batchId: e.batchId,
      monthlyFee: Math.max(0, Math.round(Number(e.monthlyFee) || 0)),
      joinedDate: e.joinedDate || fallbackJoinedDate,
    });
  }
  return out;
}

export function getStudentEnrollments(student: Student): StudentBatchEnrollment[] {
  if (Array.isArray(student.batchEnrollments) && student.batchEnrollments.length > 0) {
    const normalized = normalizeEnrollments(student.batchEnrollments, student.joinedDate);
    if (normalized.length > 0) return normalized;
  }
  return [
    {
      batchId: student.batchId,
      monthlyFee: Math.max(0, Math.round(Number(student.monthlyFee) || 0)),
      joinedDate: student.joinedDate,
    },
  ];
}

export function isStudentInBatch(student: Student, batchId: string): boolean {
  return getStudentEnrollments(student).some((e) => e.batchId === batchId);
}

export function getStudentBatchFee(student: Student, batchId: string): number {
  const found = getStudentEnrollments(student).find((e) => e.batchId === batchId);
  return found ? found.monthlyFee : 0;
}

export function sumEnrollmentFees(enrollments: StudentBatchEnrollment[]): number {
  return enrollments.reduce((sum, e) => sum + Math.max(0, Math.round(Number(e.monthlyFee) || 0)), 0);
}

export function getStudentBatchNames(batches: Batch[], student: Student): string {
  const names = getStudentEnrollments(student)
    .map((e) => batches.find((b) => b.id === e.batchId)?.name)
    .filter((n): n is string => Boolean(n));
  if (names.length === 0) return 'নির্ধারিত নয়';
  return names.join(', ');
}

export function getStudentCurrentMonthTuitionDue(
  student: Student,
  activeMonthKey?: string
): number {
  if (
    activeMonthKey &&
    student.tuitionWaivedThroughMonthKey &&
    student.tuitionWaivedThroughMonthKey >= activeMonthKey
  ) {
    return 0;
  }
  const baseFee = calcBaseFeeForMonth(student, activeMonthKey);
  const discount = calcDiscountForFee(baseFee, student.feeDiscount, activeMonthKey);
  const effectiveFee = Math.max(0, baseFee - discount);
  return Math.max(0, effectiveFee - student.paidThisMonth);
}

export function getStudentTuitionDue(
  student: Student,
  activeMonthKey?: string
): number {
  const currentDue = getStudentCurrentMonthTuitionDue(student, activeMonthKey);
  return currentDue + Math.max(0, student.previousDue);
}

export function getStudentOtherFeeDetails(
  studentId: string,
  otherFeeItems: OtherFeeItem[]
): StudentOtherFeeDue[] {
  const details: StudentOtherFeeDue[] = [];
  for (const item of otherFeeItems) {
    if (!item.studentIds.includes(studentId)) continue;
    const paid = Math.max(0, item.paidByStudent[studentId] || 0);
    const due = Math.max(0, item.amount - paid);
    details.push({
      feeItem: item,
      totalAmount: item.amount,
      paidAmount: paid,
      dueAmount: due,
    });
  }
  return details;
}

export function getStudentOtherFeeDue(
  studentId: string,
  otherFeeItems: OtherFeeItem[]
): number {
  return getStudentOtherFeeDetails(studentId, otherFeeItems).reduce(
    (sum, item) => sum + item.dueAmount,
    0
  );
}

/** Combined due (tuition due + assigned other fee due) */
export function getStudentDue(
  student: Student,
  otherFeeItems: OtherFeeItem[] = [],
  activeMonthKey?: string
): number {
  return (
    getStudentTuitionDue(student, activeMonthKey) +
    getStudentOtherFeeDue(student.id, otherFeeItems)
  );
}

export function getStudentStatus(
  student: Student,
  otherFeeItems: OtherFeeItem[] = [],
  activeMonthKey?: string
): PaymentStatus {
  const totalDue = getStudentDue(student, otherFeeItems, activeMonthKey);
  if (totalDue === 0) return 'paid';
  const otherPaid = getStudentOtherFeeDetails(student.id, otherFeeItems).reduce(
    (s, d) => s + d.paidAmount,
    0
  );
  if (student.paidThisMonth > 0 || otherPaid > 0) return 'partial';
  return 'due';
}

export function getStatusLabelBn(status: PaymentStatus): string {
  if (status === 'paid') return 'পরিশোধিত';
  if (status === 'partial') return 'আংশিক';
  return 'বকেয়া';
}

export function computeStudentLedgerSummary(
  data: AppData,
  student: Student
): StudentLedgerSummary {
  const activeMonthKey =
    data.settings.activeMonthKey ||
    parseMonthLabelToKey(data.settings.activeMonthLabel) ||
    getCurrentMonthKey();
  const discountAmount = calcDiscountForFee(student.monthlyFee, student.feeDiscount, activeMonthKey);
  const effectiveMonthlyFee = Math.max(0, student.monthlyFee - discountAmount);
  const previousTuitionDue = Math.max(0, student.previousDue);
  const historicalDue = Math.max(0, student.historicalDue || 0);
  const creditBalance = Math.max(0, Math.round(student.creditBalance || 0));
  const currentMonthTuitionPaid = Math.max(0, student.paidThisMonth);
  const currentMonthTuitionDue = getStudentCurrentMonthTuitionDue(student, activeMonthKey);
  const totalTuitionDue = previousTuitionDue + currentMonthTuitionDue;

  const activeStudentPayments = data.payments.filter(
    (p) => p.studentId === student.id && isActiveRec(p)
  );
  const totalTuitionPaid = activeStudentPayments
    .filter((p) => p.feeType === 'tuition')
    .reduce((sum, p) => sum + p.amount, 0);

  const otherFeeDetails = getStudentOtherFeeDetails(student.id, data.otherFeeItems);
  const otherFeesAssignedTotal = otherFeeDetails.reduce((s, d) => s + d.totalAmount, 0);
  const otherFeesDue = otherFeeDetails.reduce((s, d) => s + d.dueAmount, 0);
  const otherFeesPaid = activeStudentPayments
    .filter((p) => p.feeType === 'other')
    .reduce((sum, p) => sum + p.amount, 0);

  const totalRefunded = (data.refunds || [])
    .filter((r) => r.studentId === student.id && isActiveRec(r))
    .reduce((sum, r) => sum + r.amount, 0);

  const totalPaidAll = totalTuitionPaid + otherFeesPaid;
  const totalDueAll = totalTuitionDue + otherFeesDue;

  return {
    monthlyFee: student.monthlyFee,
    effectiveMonthlyFee,
    discountAmount,
    previousTuitionDue,
    historicalDue,
    currentMonthTuitionPaid,
    currentMonthTuitionDue,
    totalTuitionDue,
    totalTuitionPaid,
    creditBalance,
    otherFeesAssignedTotal,
    otherFeesPaid,
    otherFeesDue,
    totalRefunded,
    totalPaidAll,
    totalDueAll,
    otherFeeDetails,
    status: getStudentStatus(student, data.otherFeeItems, activeMonthKey),
  };
}

export function getStudentAttendanceStats(
  studentId: string,
  attendance: AppData['attendance']
): { present: number; absent: number; total: number; pct: number } {
  let present = 0;
  let absent = 0;
  for (const session of attendance) {
    if (session.presentStudentIds.includes(studentId)) present += 1;
    else if (session.absentStudentIds.includes(studentId)) absent += 1;
  }
  const total = present + absent;
  const pct = total > 0 ? Math.round((present / total) * 100) : 100;
  return { present, absent, total, pct };
}

export function computeDashboardSummary(
  data: AppData,
  referenceDateISO = getTodayISO()
): DashboardSummary {
  const activeStudents = data.students.filter((s) => s.active);
  const inactiveStudents = data.students.filter((s) => !s.active).length;

  let monthlyExpectedTuition = 0;
  let tuitionDueTotal = 0;
  let otherFeeDueTotal = 0;
  let paidCount = 0;
  let partialCount = 0;
  let dueCount = 0;

  const activeMonthKey =
    data.settings.activeMonthKey ||
    parseMonthLabelToKey(data.settings.activeMonthLabel) ||
    referenceDateISO.slice(0, 7);

  for (const s of activeStudents) {
    monthlyExpectedTuition += s.monthlyFee;
    tuitionDueTotal += getStudentTuitionDue(s, activeMonthKey);
    otherFeeDueTotal += getStudentOtherFeeDue(s.id, data.otherFeeItems);
    const status = getStudentStatus(s, data.otherFeeItems, activeMonthKey);
    if (status === 'paid') paidCount += 1;
    else if (status === 'partial') partialCount += 1;
    else dueCount += 1;
  }

  let tuitionCollected = 0;
  let otherFeeCollected = 0;
  let extraIncomeTotal = 0;
  let dailyIncome = 0;
  let dailyExtraIncome = 0;
  let monthlyIncome = 0;
  let monthlyTuitionIncome = 0;
  let monthlyOtherIncome = 0;
  let monthlyExtraIncome = 0;
  let sixMonthIncome = 0;
  let yearlyIncome = 0;
  let yearlyExtraIncome = 0;

  let totalExpense = 0;
  let dailyExpense = 0;
  let monthlyExpense = 0;
  let yearlyExpense = 0;

  let totalRefunds = 0;
  let dailyRefund = 0;
  let monthlyRefund = 0;
  let yearlyRefund = 0;

  const refYear = referenceDateISO.slice(0, 4);
  const refMonth = referenceDateISO.slice(0, 7);
  const sixMonthStartKey = shiftMonthKey(refMonth, -5);

  for (const p of data.payments) {
    if (!isActiveRec(p)) continue;
    if (p.feeType === 'tuition') tuitionCollected += p.amount;
    else otherFeeCollected += p.amount;

    const pMonthKey = p.dateISO.slice(0, 7);
    if (p.dateISO === referenceDateISO) dailyIncome += p.amount;
    if (pMonthKey === refMonth) {
      monthlyIncome += p.amount;
      if (p.feeType === 'tuition') monthlyTuitionIncome += p.amount;
      else monthlyOtherIncome += p.amount;
    }
    if (pMonthKey >= sixMonthStartKey && pMonthKey <= refMonth) {
      sixMonthIncome += p.amount;
    }
    if (p.dateISO.slice(0, 4) === refYear) yearlyIncome += p.amount;
  }

  for (const inc of data.incomes || []) {
    if (!isActiveRec(inc)) continue;
    extraIncomeTotal += inc.amount;
    const iMonthKey = inc.dateISO.slice(0, 7);
    if (inc.dateISO === referenceDateISO) {
      dailyExtraIncome += inc.amount;
      dailyIncome += inc.amount;
    }
    if (iMonthKey === refMonth) {
      monthlyExtraIncome += inc.amount;
      monthlyIncome += inc.amount;
    }
    if (iMonthKey >= sixMonthStartKey && iMonthKey <= refMonth) {
      sixMonthIncome += inc.amount;
    }
    if (inc.dateISO.slice(0, 4) === refYear) {
      yearlyExtraIncome += inc.amount;
      yearlyIncome += inc.amount;
    }
  }

  // Active expenses ONLY (linked teacher salaries are ALREADY included here ONCE)
  for (const e of data.expenses) {
    if (!isActiveRec(e)) continue;
    totalExpense += e.amount;
    if (e.dateISO === referenceDateISO) dailyExpense += e.amount;
    if (e.dateISO.slice(0, 7) === refMonth) monthlyExpense += e.amount;
    if (e.dateISO.slice(0, 4) === refYear) yearlyExpense += e.amount;
  }

  for (const rf of data.refunds || []) {
    if (!isActiveRec(rf)) continue;
    totalRefunds += rf.amount;
    if (rf.dateISO === referenceDateISO) dailyRefund += rf.amount;
    if (rf.dateISO.slice(0, 7) === refMonth) monthlyRefund += rf.amount;
    if (rf.dateISO.slice(0, 4) === refYear) yearlyRefund += rf.amount;
  }

  // Teacher salary metrics (subset of expenses; NOT added again to totalExpense!)
  const activeSalaries = (data.teacherSalaries || []).filter(isActiveRec);
  const totalTeacherSalaryPaid = activeSalaries.reduce((sum, sp) => sum + sp.amount, 0);
  const totalTeacherSalaryDue = (data.teachers || [])
    .filter((t) => t.active)
    .reduce((sum, t) => {
      const paidThisMonth = activeSalaries
        .filter((sp) => sp.teacherId === t.id && sp.monthKey === activeMonthKey)
        .reduce((s, sp) => s + sp.amount, 0);
      return sum + Math.max(0, t.monthlySalary - paidThisMonth);
    }, 0);

  const grossIncomeRaw = tuitionCollected + otherFeeCollected + extraIncomeTotal;
  const rawNetBalance = grossIncomeRaw - totalExpense - totalRefunds;

  const resets = data.settings.balanceResets;
  const monthlyOffsetActive = resets?.monthlyResetMonthKey === refMonth;
  const yearlyOffsetActive = resets?.yearlyResetYearKey === refYear;

  const adjTuitionCollected = Math.max(
    0,
    tuitionCollected - (resets?.totalTuitionOffset || 0)
  );
  const adjOtherCollected = Math.max(
    0,
    otherFeeCollected - (resets?.totalOtherOffset || 0)
  );
  const adjTotalCollected = Math.max(
    0,
    grossIncomeRaw - (resets?.totalIncomeOffset || 0)
  );
  const adjMonthlyIncome = Math.max(
    0,
    monthlyIncome - (monthlyOffsetActive ? resets?.monthlyIncomeOffset || 0 : 0)
  );
  const adjMonthlyTuition = Math.max(
    0,
    monthlyTuitionIncome - (monthlyOffsetActive ? resets?.monthlyTuitionOffset || 0 : 0)
  );
  const adjMonthlyOther = Math.max(
    0,
    monthlyOtherIncome - (monthlyOffsetActive ? resets?.monthlyOtherOffset || 0 : 0)
  );
  const adjYearlyIncome = Math.max(
    0,
    yearlyIncome - (yearlyOffsetActive ? resets?.yearlyIncomeOffset || 0 : 0)
  );
  const adjNetBalance = rawNetBalance - (resets?.netBalanceOffset || 0);

  const currentMonthTuitionPaid = activeStudents.reduce(
    (sum, s) => sum + Math.min(s.monthlyFee, s.paidThisMonth),
    0
  );
  const collectionRate =
    monthlyExpectedTuition > 0
      ? Math.min(100, Math.round((currentMonthTuitionPaid / monthlyExpectedTuition) * 100))
      : 0;

  return {
    totalStudents: activeStudents.length,
    allStudentsCount: data.students.length,
    inactiveStudents,
    totalClasses: data.classes.length,
    activeBatches: data.batches.filter(isBatchActive).length,
    totalBatches: data.batches.length,
    monthlyExpectedTuition,
    tuitionCollected: adjTuitionCollected,
    otherFeeCollected: adjOtherCollected,
    extraIncomeTotal,
    totalCollected: adjTotalCollected,
    grossIncomeRaw,
    dailyIncome,
    dailyExtraIncome,
    dailyExpense,
    dailyRefund,
    dailyProfit: dailyIncome - dailyExpense - dailyRefund,
    monthlyIncome: adjMonthlyIncome,
    monthlyTuitionIncome: adjMonthlyTuition,
    monthlyOtherIncome: adjMonthlyOther,
    monthlyExtraIncome,
    monthlyExpense,
    monthlyRefund,
    monthlyProfit: monthlyIncome - monthlyExpense - monthlyRefund,
    sixMonthIncome,
    sixMonthPotentialIncome: monthlyExpectedTuition * 6,
    yearlyIncome: adjYearlyIncome,
    yearlyExtraIncome,
    yearlyExpense,
    yearlyRefund,
    yearlyProfit: yearlyIncome - yearlyExpense - yearlyRefund,
    yearlyPotentialIncome: monthlyExpectedTuition * 12,
    totalExpense,
    totalRefunds,
    totalTeacherSalaryPaid,
    totalTeacherSalaryDue,
    netBalance: adjNetBalance,
    tuitionDueTotal,
    otherFeeDueTotal,
    totalDue: tuitionDueTotal + otherFeeDueTotal,
    collectionRate,
    paidCount,
    partialCount,
    dueCount,
  };
}

export function computeBatchSummaries(data: AppData): BatchSummary[] {
  const activeMonthKey =
    data.settings.activeMonthKey ||
    parseMonthLabelToKey(data.settings.activeMonthLabel) ||
    getCurrentMonthKey();
  return data.batches.map((batch) => {
    const members = data.students.filter((s) => s.active && isStudentInBatch(s, batch.id));
    const expected = members.reduce((sum, s) => sum + getStudentBatchFee(s, batch.id), 0);
    const collected = members.reduce((sum, s) => {
      const batchFee = getStudentBatchFee(s, batch.id);
      if (s.monthlyFee <= 0 || batchFee <= 0) return sum;
      const ratio = batchFee / s.monthlyFee;
      return sum + Math.round(Math.min(s.monthlyFee, s.paidThisMonth) * ratio);
    }, 0);
    const tuitionDue = members.reduce((sum, s) => {
      const fullDue = getStudentTuitionDue(s, activeMonthKey);
      const batchFee = getStudentBatchFee(s, batch.id);
      if (s.monthlyFee <= 0 || getStudentEnrollments(s).length === 1) return sum + fullDue;
      return sum + Math.round(fullDue * (batchFee / s.monthlyFee));
    }, 0);
    const otherFeeDue = members.reduce(
      (sum, s) => sum + getStudentOtherFeeDue(s.id, data.otherFeeItems),
      0
    );
    const dueStudents = members.filter(
      (s) => getStudentDue(s, data.otherFeeItems, activeMonthKey) > 0
    ).length;
    const collectionRate =
      expected > 0 ? Math.min(100, Math.round((collected / expected) * 100)) : 0;

    return {
      batch,
      studentCount: members.length,
      expected,
      collected,
      tuitionDue,
      otherFeeDue,
      totalDue: tuitionDue + otherFeeDue,
      collectionRate,
      dueStudents,
    };
  });
}

export function computeClassSummaries(data: AppData): ClassSummary[] {
  const activeMonthKey =
    data.settings.activeMonthKey ||
    parseMonthLabelToKey(data.settings.activeMonthLabel) ||
    getCurrentMonthKey();
  return data.classes.map((cls) => {
    const classBatches = data.batches.filter((b) => b.classId === cls.id);
    const classBatchIds = new Set(classBatches.map((b) => b.id));
    const members = data.students.filter(
      (s) =>
        s.active &&
        (s.classId === cls.id ||
          getStudentEnrollments(s).some((e) => classBatchIds.has(e.batchId)))
    );
    const expected = members.reduce((sum, s) => sum + s.monthlyFee, 0);
    const collected = members.reduce(
      (sum, s) => sum + Math.min(s.monthlyFee, s.paidThisMonth),
      0
    );
    const tuitionDue = members.reduce(
      (sum, s) => sum + getStudentTuitionDue(s, activeMonthKey),
      0
    );
    const otherFeeDue = members.reduce(
      (sum, s) => sum + getStudentOtherFeeDue(s.id, data.otherFeeItems),
      0
    );
    const collectionRate =
      expected > 0 ? Math.min(100, Math.round((collected / expected) * 100)) : 0;

    return {
      coachingClass: cls,
      batchCount: classBatches.length,
      studentCount: members.length,
      expected,
      collected,
      tuitionDue,
      otherFeeDue,
      totalDue: tuitionDue + otherFeeDue,
      collectionRate,
    };
  });
}

export function filterStudents(
  students: Student[],
  batches: Batch[],
  otherFeeItems: OtherFeeItem[],
  query: string,
  statusFilter: 'all' | PaymentStatus,
  batchFilter: string,
  activeFilter: 'active' | 'inactive' | 'all' = 'active',
  activeMonthKey?: string
): Student[] {
  const q = query.trim().toLowerCase();
  return students.filter((s) => {
    if (activeFilter === 'active' && !s.active) return false;
    if (activeFilter === 'inactive' && s.active) return false;
    if (
      statusFilter !== 'all' &&
      getStudentStatus(s, otherFeeItems, activeMonthKey) !== statusFilter
    ) {
      return false;
    }
    if (batchFilter !== 'all' && !isStudentInBatch(s, batchFilter)) return false;
    if (!q) return true;
    const batchName = getStudentBatchNames(batches, s).toLowerCase();
    return (
      s.name.toLowerCase().includes(q) ||
      s.className.toLowerCase().includes(q) ||
      s.phone.toLowerCase().includes(q) ||
      (s.studentPhone || '').toLowerCase().includes(q) ||
      (s.fatherName || '').toLowerCase().includes(q) ||
      s.guardianName.toLowerCase().includes(q) ||
      batchName.includes(q)
    );
  });
}

export function validatePaymentInput(
  input: PaymentInput,
  student?: Student
): { valid: boolean; parsedAmount: number; error?: string } {
  if (!student) {
    return { valid: false, parsedAmount: 0, error: 'অনুগ্রহ করে একজন শিক্ষার্থী নির্বাচন করুন।' };
  }
  if (input.feeType === 'other' && !input.otherFeeId) {
    return { valid: false, parsedAmount: 0, error: 'অনুগ্রহ করে একটি নির্ধারিত অন্যান্য ফি নির্বাচন করুন।' };
  }
  if (input.method === 'mobile_banking' && !input.mobileProvider) {
    return { valid: false, parsedAmount: 0, error: 'মোবাইল ব্যাংকিং মাধ্যম (bKash/Nagad/Rocket/Other) নির্বাচন করুন।' };
  }
  const cleaned = input.amount.replace(/[৳,\s]/g, '').trim();
  if (!cleaned) {
    return { valid: false, parsedAmount: 0, error: 'টাকার পরিমাণ লিখুন।' };
  }
  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return { valid: false, parsedAmount: 0, error: 'সঠিক ধনাত্মক টাকার পরিমাণ দিন।' };
  }
  if (parsed > 500000) {
    return { valid: false, parsedAmount: 0, error: 'সর্বোচ্চ ৳ 500,000 পর্যন্ত এন্ট্রি করা যাবে।' };
  }
  return { valid: true, parsedAmount: Math.round(parsed) };
}

/**
 * Strictly separates Tuition Fee and Other Fees allocations.
 * - Tuition payment ONLY touches student.previousDue -> student.paidThisMonth
 * - Other Fee payment ONLY touches otherFeeItem.paidByStudent[studentId]
 */
export function recordPayment(
  data: AppData,
  input: PaymentInput
): { nextData: AppData; receipt: PaymentRecord } {
  const student = data.students.find((s) => s.id === input.studentId);
  const validation = validatePaymentInput(input, student);
  if (!validation.valid || !student) {
    throw new Error(validation.error || 'অবৈধ পেমেন্ট তথ্য');
  }

  // Prevent duplicate double-submit via idempotencyKey
  if (input.idempotencyKey) {
    const existing = data.payments.find(
      (p) => p.idempotencyKey === input.idempotencyKey && isActiveRec(p)
    );
    if (existing) {
      return { nextData: data, receipt: existing };
    }
  }

  const activeMonthKey =
    data.settings.activeMonthKey ||
    parseMonthLabelToKey(data.settings.activeMonthLabel) ||
    input.dateISO.slice(0, 7) ||
    getCurrentMonthKey();

  const rawMultiKeys =
    Array.isArray(input.forMonthKeys) && input.forMonthKeys.length > 0
      ? Array.from(
          new Set(input.forMonthKeys.filter((k) => typeof k === 'string' && /^\d{4}-\d{2}$/.test(k)))
        ).sort()
      : [];

  const resolvedMonthKey =
    rawMultiKeys[0] ||
    input.forMonthKey ||
    parseMonthLabelToKey(input.monthLabel) ||
    activeMonthKey;

  const resolvedMonthKeys = rawMultiKeys.length > 0 ? rawMultiKeys : [resolvedMonthKey];
  const resolvedMonthLabel =
    resolvedMonthKeys.length > 1
      ? resolvedMonthKeys.map((k) => formatMonthLabelBn(k)).join(', ')
      : input.forMonthKey || parseMonthLabelToKey(input.monthLabel)
        ? formatMonthLabelBn(resolvedMonthKey)
        : input.monthLabel;

  const amount = validation.parsedAmount;
  let appliedToPreviousDue = 0;
  let appliedToCurrentMonth = 0;
  let creditAdded = 0;
  let categoryLabel = 'মাসিক বেতন';
  let monthAllocations: { monthKey: string; amount: number }[] | undefined;

  let nextStudents = data.students;
  let nextOtherFeeItems = data.otherFeeItems;
  const seq = String(data.payments.length + 1).padStart(2, '0');
  const yymm = input.dateISO.slice(2, 7).replace('-', '') || '2612';
  const paymentId = `pay-${Date.now()}-${seq}`;
  const systemTransactionId = generateUniqueTransactionId(input.dateISO);

  if (input.feeType === 'tuition') {
    let nextPrevDue = student.previousDue;
    let nextPaidThisMonth = student.paidThisMonth;
    let nextCreditBalance = Math.max(0, Math.round(student.creditBalance || 0));
    const nextCreditHistory: CreditLedgerEntry[] = [...(student.creditHistory || [])];

    if (resolvedMonthKeys.length > 1) {
      // Multi-month allocation in chronological order
      let remaining = amount;
      const allocs: { monthKey: string; amount: number }[] = [];
      for (let idx = 0; idx < resolvedMonthKeys.length && remaining > 0; idx += 1) {
        const mKey = resolvedMonthKeys[idx];
        const baseFee = calcBaseFeeForMonth(student, mKey);
        const effFee = Math.max(0, baseFee - calcDiscountForFee(baseFee, student.feeDiscount, mKey));
        let monthNeed = effFee;
        if (mKey === activeMonthKey) {
          monthNeed = Math.max(0, effFee - nextPaidThisMonth);
        } else if (mKey < activeMonthKey && nextPrevDue > 0) {
          monthNeed = Math.min(nextPrevDue, effFee > 0 ? effFee : nextPrevDue);
        }
        const take =
          monthNeed > 0 ? Math.min(remaining, monthNeed) : idx === resolvedMonthKeys.length - 1 ? 0 : 0;
        if (take > 0) {
          allocs.push({ monthKey: mKey, amount: take });
          remaining -= take;
          if (mKey < activeMonthKey) {
            const prevUsed = Math.min(nextPrevDue, take);
            nextPrevDue -= prevUsed;
            appliedToPreviousDue += prevUsed;
          } else if (mKey === activeMonthKey) {
            nextPaidThisMonth += take;
            appliedToCurrentMonth += take;
          }
        }
      }
      if (remaining > 0) {
        // Excess overpayment goes to student Credit Balance (never lost or silently dropped!)
        creditAdded = remaining;
        nextCreditBalance += creditAdded;
        nextCreditHistory.unshift({
          id: `crd-${Date.now()}-${seq}`,
          type: 'credit_added',
          amount: creditAdded,
          sourcePaymentId: paymentId,
          dateISO: input.dateISO,
          note: `${resolvedMonthLabel} অতিরিক্ত জমা (Credit Balance)`,
        });
      }
      monthAllocations = allocs;
    } else if (resolvedMonthKey < activeMonthKey) {
      // Past-month payment settles previous due without altering current month's paid amount
      appliedToPreviousDue = Math.min(nextPrevDue, amount);
      nextPrevDue -= appliedToPreviousDue;
      const excess = amount - appliedToPreviousDue;
      if (excess > 0) {
        const baseFee = calcBaseFeeForMonth(student, resolvedMonthKey);
        const effFee = Math.max(0, baseFee - calcDiscountForFee(baseFee, student.feeDiscount, resolvedMonthKey));
        if (effFee > 0 && excess > effFee) {
          creditAdded = excess - effFee;
          nextCreditBalance += creditAdded;
          nextCreditHistory.unshift({
            id: `crd-${Date.now()}-${seq}`,
            type: 'credit_added',
            amount: creditAdded,
            sourcePaymentId: paymentId,
            dateISO: input.dateISO,
            note: `${resolvedMonthLabel} অতিরিক্ত জমা (Credit Balance)`,
          });
        }
      }
      monthAllocations = [{ monthKey: resolvedMonthKey, amount: amount - creditAdded }];
    } else if (resolvedMonthKey > activeMonthKey) {
      // Advance payment for a future month
      const baseFee = calcBaseFeeForMonth(student, resolvedMonthKey);
      const effFee = Math.max(0, baseFee - calcDiscountForFee(baseFee, student.feeDiscount, resolvedMonthKey));
      if (effFee > 0 && amount > effFee) {
        creditAdded = amount - effFee;
        nextCreditBalance += creditAdded;
        nextCreditHistory.unshift({
          id: `crd-${Date.now()}-${seq}`,
          type: 'credit_added',
          amount: creditAdded,
          sourcePaymentId: paymentId,
          dateISO: input.dateISO,
          note: `${resolvedMonthLabel} অতিরিক্ত জমা (Credit Balance)`,
        });
        monthAllocations = [{ monthKey: resolvedMonthKey, amount: effFee }];
      } else {
        monthAllocations = [{ monthKey: resolvedMonthKey, amount }];
      }
    } else {
      // Current month: settle previousDue first, then current month fee; excess -> creditBalance!
      const baseFee = calcBaseFeeForMonth(student, activeMonthKey);
      const effFee = Math.max(0, baseFee - calcDiscountForFee(baseFee, student.feeDiscount, activeMonthKey));
      let remaining = amount;
      if (nextPrevDue > 0) {
        appliedToPreviousDue = Math.min(nextPrevDue, remaining);
        nextPrevDue -= appliedToPreviousDue;
        remaining -= appliedToPreviousDue;
      }
      const currentMonthNeed = Math.max(0, effFee - nextPaidThisMonth);
      if (effFee > 0 && remaining > currentMonthNeed) {
        appliedToCurrentMonth = currentMonthNeed;
        nextPaidThisMonth += currentMonthNeed;
        creditAdded = remaining - currentMonthNeed;
        nextCreditBalance += creditAdded;
        nextCreditHistory.unshift({
          id: `crd-${Date.now()}-${seq}`,
          type: 'credit_added',
          amount: creditAdded,
          sourcePaymentId: paymentId,
          dateISO: input.dateISO,
          note: `${resolvedMonthLabel} অতিরিক্ত জমা (Credit Balance)`,
        });
      } else {
        appliedToCurrentMonth = remaining;
        nextPaidThisMonth += remaining;
      }
      if (appliedToCurrentMonth > 0) {
        monthAllocations = [{ monthKey: resolvedMonthKey, amount: appliedToCurrentMonth }];
      }
    }

    nextStudents = data.students.map((s) =>
      s.id === student.id
        ? {
            ...s,
            previousDue: nextPrevDue,
            paidThisMonth: nextPaidThisMonth,
            creditBalance: nextCreditBalance,
            creditHistory: nextCreditHistory,
          }
        : s
    );
  } else {
    const feeItem = data.otherFeeItems.find((f) => f.id === input.otherFeeId);
    if (!feeItem) {
      throw new Error('নির্বাচিত অন্যান্য ফি খুঁজে পাওয়া যায়নি।');
    }
    categoryLabel = feeItem.title;
    nextOtherFeeItems = data.otherFeeItems.map((f) => {
      if (f.id !== feeItem.id) return f;
      const alreadyPaid = f.paidByStudent[student.id] || 0;
      const ensuredStudents = f.studentIds.includes(student.id)
        ? f.studentIds
        : [...f.studentIds, student.id];
      return {
        ...f,
        studentIds: ensuredStudents,
        paidByStudent: {
          ...f.paidByStudent,
          [student.id]: alreadyPaid + amount,
        },
      };
    });
  }

  const isHistorical = Boolean(input.isHistoricalEntry);
  const preferredTz = data.settings.timeZone || DEFAULT_PREFERRED_TIMEZONE;
  const captured = capturePaymentTimestamp(
    new Date(),
    preferredTz,
    isHistorical
      ? input.actualPaymentDateISO || input.dateISO
      : input.dateISO || undefined
  );
  const effectiveDateISO = captured.dateISO;

  const receipt: PaymentRecord = {
    id: paymentId,
    systemTransactionId,
    idempotencyKey: input.idempotencyKey || undefined,
    studentId: student.id,
    studentNameSnapshot: student.name,
    batchNameSnapshot: getStudentBatchNames(data.batches, student),
    amount,
    dateISO: effectiveDateISO,
    dateLabel: formatDateBn(effectiveDateISO),
    paymentDateFormatted: captured.paymentDateFormatted,
    paymentTimeLabel: captured.paymentTimeLabel,
    paymentTime24: captured.paymentTime24,
    paymentWeekdayEn: captured.paymentWeekdayEn,
    paymentWeekdayBn: captured.paymentWeekdayBn,
    paymentTimestampISO: captured.paymentTimestampISO,
    recordedAtISO: captured.recordedAtISO,
    recordedTimeZone: captured.recordedTimeZone,
    isHistoricalEntry: isHistorical || undefined,
    actualPaymentDateISO: isHistorical
      ? input.actualPaymentDateISO || effectiveDateISO
      : undefined,
    monthLabel: resolvedMonthLabel,
    forMonthKey: resolvedMonthKey,
    forMonthKeys: resolvedMonthKeys.length > 1 ? resolvedMonthKeys : undefined,
    monthAllocations,
    creditAdded: creditAdded > 0 ? creditAdded : undefined,
    pinVerified: input.pinVerified ? true : undefined,
    feeType: input.feeType,
    categoryLabel,
    otherFeeId: input.feeType === 'other' ? input.otherFeeId : undefined,
    method: input.method,
    mobileProvider:
      input.method === 'mobile_banking' ? input.mobileProvider : undefined,
    transactionId:
      input.method === 'mobile_banking' ? input.transactionId?.trim() || undefined : undefined,
    receiptNo: `REC-${yymm}-${seq}`,
    note: input.note?.trim() || undefined,
    appliedToPreviousDue,
    appliedToCurrentMonth,
    syncStatus: 'local_only',
  };

  return {
    nextData: {
      ...data,
      students: nextStudents,
      otherFeeItems: nextOtherFeeItems,
      payments: [receipt, ...data.payments],
    },
    receipt,
  };
}

export function reversePayment(data: AppData, paymentId: string): AppData {
  const target = data.payments.find((p) => p.id === paymentId);
  if (!target) return data;

  let nextStudents = data.students;
  let nextOtherFeeItems = data.otherFeeItems;

  if (target.feeType === 'tuition') {
    nextStudents = data.students.map((s) => {
      if (s.id !== target.studentId) return s;
      return {
        ...s,
        previousDue: Math.max(0, s.previousDue + target.appliedToPreviousDue),
        paidThisMonth: Math.max(0, s.paidThisMonth - target.appliedToCurrentMonth),
      };
    });
  } else if (target.otherFeeId) {
    nextOtherFeeItems = data.otherFeeItems.map((f) => {
      if (f.id !== target.otherFeeId) return f;
      const prevPaid = f.paidByStudent[target.studentId] || 0;
      const updatedPaid = Math.max(0, prevPaid - target.amount);
      return {
        ...f,
        paidByStudent: {
          ...f.paidByStudent,
          [target.studentId]: updatedPaid,
        },
      };
    });
  }

  return {
    ...data,
    students: nextStudents,
    otherFeeItems: nextOtherFeeItems,
    payments: data.payments.filter((p) => p.id !== paymentId),
  };
}

export function addStudent(
  data: AppData,
  payload: {
    name: string;
    nameEn?: string;
    classId: string;
    className: string;
    academicYear?: number;
    batchId: string;
    batchEnrollments?: StudentBatchEnrollment[];
    monthlyFee: number;
    feeDiscount?: FeeDiscount;
    autoCreditAdjust?: boolean;
    previousDue: number;
    paymentDueDay?: number;
    fatherName?: string;
    studentPhone?: string;
    guardianName?: string;
    guardianRelation?: string;
    phone: string;
    address?: string;
    joinedDate?: string;
  }
): AppData {
  const joined = payload.joinedDate?.trim() || getTodayISO();
  const rawEnrollments =
    payload.batchEnrollments && payload.batchEnrollments.length > 0
      ? payload.batchEnrollments
      : [{ batchId: payload.batchId, monthlyFee: payload.monthlyFee, joinedDate: joined }];
  const enrollments = normalizeEnrollments(rawEnrollments, joined);
  const primaryBatchId = enrollments[0]?.batchId || payload.batchId;
  const primaryBatch = data.batches.find((b) => b.id === primaryBatchId);
  const fee =
    enrollments.length > 0
      ? sumEnrollmentFees(enrollments)
      : Math.max(0, Math.round(payload.monthlyFee));
  const resolvedFatherName = payload.fatherName?.trim() || undefined;
  const resolvedGuardianName = (payload.guardianName?.trim() || resolvedFatherName || '').trim();
  const clampedDueDay =
    payload.paymentDueDay !== undefined && Number.isFinite(payload.paymentDueDay)
      ? Math.min(31, Math.max(1, Math.round(payload.paymentDueDay)))
      : undefined;

  const uniq = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  const newStudent: Student = {
    id: `st-${uniq}`,
    name: payload.name.trim(),
    nameEn: payload.nameEn?.trim() || undefined,
    initials: getInitials(payload.name),
    classId: payload.classId || primaryBatch?.classId || '',
    className: (payload.className || primaryBatch?.className || 'সাধারণ শ্রেণি').trim(),
    academicYear:
      payload.academicYear ||
      primaryBatch?.academicYear ||
      data.settings.currentAcademicYear ||
      new Date().getFullYear(),
    batchId: primaryBatchId,
    batchEnrollments: enrollments,
    monthlyFee: fee,
    feeDiscount: payload.feeDiscount,
    paidThisMonth: 0,
    previousDue: Math.max(0, Math.round(payload.previousDue)),
    historicalDue: 0,
    creditBalance: 0,
    autoCreditAdjust: payload.autoCreditAdjust !== false,
    creditHistory: [],
    transferHistory: [],
    academicHistory: [],
    paymentDueDay: clampedDueDay,
    fatherName: resolvedFatherName,
    studentPhone: payload.studentPhone?.trim() || undefined,
    guardianName: resolvedGuardianName,
    guardianRelation: payload.guardianRelation?.trim() || 'বাবা',
    phone: payload.phone.trim(),
    address: payload.address?.trim() || undefined,
    joinedDate: joined,
    avatarTone: AVATAR_TONES[data.students.length % AVATAR_TONES.length],
    active: true,
    feeHistory: [
      {
        id: `fh-${Date.now()}`,
        dateISO: joined,
        effectiveFromMonthKey: joined.slice(0, 7),
        oldFee: 0,
        newFee: fee,
        reason:
          enrollments.length > 1
            ? `ভর্তির সময় নির্ধারিত (${enrollments.length}টি ব্যাচ)`
            : 'ভর্তির সময় নির্ধারিত',
      },
    ],
  };
  return {
    ...data,
    students: [newStudent, ...data.students],
  };
}

export function updateStudent(
  data: AppData,
  studentId: string,
  updates: Partial<
    Pick<
      Student,
      | 'name'
      | 'nameEn'
      | 'classId'
      | 'className'
      | 'academicYear'
      | 'batchId'
      | 'batchEnrollments'
      | 'monthlyFee'
      | 'feeDiscount'
      | 'autoCreditAdjust'
      | 'previousDue'
      | 'paymentDueDay'
      | 'fatherName'
      | 'studentPhone'
      | 'guardianName'
      | 'guardianRelation'
      | 'phone'
      | 'address'
      | 'joinedDate'
    >
  >,
  feeChangeReason?: string,
  effectiveFromMonthKey?: string
): AppData {
  return {
    ...data,
    students: data.students.map((s) => {
      if (s.id !== studentId) return s;

      const joinedFallback = updates.joinedDate || s.joinedDate;
      let nextEnrollments: StudentBatchEnrollment[];
      if (updates.batchEnrollments && updates.batchEnrollments.length > 0) {
        nextEnrollments = normalizeEnrollments(updates.batchEnrollments, joinedFallback);
      } else if (updates.batchId && updates.batchId !== s.batchId) {
        const existing = getStudentEnrollments(s);
        const nextFeeVal =
          updates.monthlyFee !== undefined
            ? Math.max(0, Math.round(updates.monthlyFee))
            : s.monthlyFee;
        nextEnrollments =
          existing.length <= 1
            ? [{ batchId: updates.batchId, monthlyFee: nextFeeVal, joinedDate: joinedFallback }]
            : existing;
      } else {
        const existing = getStudentEnrollments(s);
        if (existing.length === 1 && updates.monthlyFee !== undefined) {
          nextEnrollments = [
            {
              ...existing[0],
              monthlyFee: Math.max(0, Math.round(updates.monthlyFee)),
            },
          ];
        } else {
          nextEnrollments = existing;
        }
      }

      const nextBatchId = nextEnrollments[0]?.batchId || updates.batchId || s.batchId;
      const primaryBatch = data.batches.find((b) => b.id === nextBatchId);
      const nextFee =
        updates.batchEnrollments && updates.batchEnrollments.length > 0
          ? sumEnrollmentFees(nextEnrollments)
          : updates.monthlyFee !== undefined
            ? Math.max(0, Math.round(updates.monthlyFee))
            : s.monthlyFee;
      const feeChanged = nextFee !== s.monthlyFee;
      const effMonth =
        effectiveFromMonthKey && /^\d{4}-\d{2}$/.test(effectiveFromMonthKey)
          ? effectiveFromMonthKey
          : data.settings.activeMonthKey || getTodayISO().slice(0, 7);
      const nextHistory = feeChanged
        ? [
            {
              id: `fh-${Date.now()}`,
              dateISO: getTodayISO(),
              effectiveFromMonthKey: effMonth,
              oldFee: s.monthlyFee,
              newFee: nextFee,
              reason: feeChangeReason || 'প্রোফাইল থেকে বেতন পরিবর্তন',
            },
            ...(s.feeHistory || []),
          ]
        : s.feeHistory || [];

      const nextFatherName =
        updates.fatherName !== undefined ? updates.fatherName.trim() || undefined : s.fatherName;
      const nextGuardianName =
        updates.guardianName !== undefined
          ? updates.guardianName.trim() || nextFatherName || ''
          : s.guardianName;

      return {
        ...s,
        ...updates,
        nameEn: updates.nameEn !== undefined ? updates.nameEn.trim() || undefined : s.nameEn,
        classId: updates.classId || primaryBatch?.classId || s.classId,
        className: updates.className || primaryBatch?.className || s.className,
        batchId: nextBatchId,
        batchEnrollments: nextEnrollments,
        monthlyFee: nextFee,
        fatherName: nextFatherName,
        guardianName: nextGuardianName,
        initials: updates.name ? getInitials(updates.name) : s.initials,
        feeHistory: nextHistory,
      };
    }),
  };
}

export function toggleStudentActive(data: AppData, studentId: string): AppData {
  return {
    ...data,
    students: data.students.map((s) =>
      s.id === studentId ? { ...s, active: !s.active } : s
    ),
  };
}

export function toggleBatchActive(data: AppData, batchId: string): AppData {
  return {
    ...data,
    batches: data.batches.map((b) =>
      b.id === batchId ? { ...b, active: !isBatchActive(b) } : b
    ),
  };
}

export function transferStudentBatch(
  data: AppData,
  studentId: string,
  targetBatchId: string,
  updateFeeToBatchDefault: boolean,
  sourceBatchId?: string
): AppData {
  const targetBatch = data.batches.find((b) => b.id === targetBatchId);
  if (!targetBatch) return data;

  return {
    ...data,
    students: data.students.map((s) => {
      if (s.id !== studentId) return s;
      const existing = getStudentEnrollments(s);
      const fromId = sourceBatchId || existing[0]?.batchId || s.batchId;
      if (fromId === targetBatch.id) return s;

      const sourceEntry = existing.find((e) => e.batchId === fromId) || existing[0];
      const alreadyInTarget = existing.some((e) => e.batchId === targetBatch.id);

      let nextEnrollments: StudentBatchEnrollment[];
      if (alreadyInTarget) {
        // Remove the source enrollment to prevent duplicates; optionally update target fee
        nextEnrollments = existing
          .filter((e) => e.batchId !== fromId)
          .map((e) =>
            e.batchId === targetBatch.id && updateFeeToBatchDefault
              ? { ...e, monthlyFee: targetBatch.monthlyFee }
              : e
          );
      } else {
        nextEnrollments = existing.map((e) =>
          e.batchId === fromId
            ? {
                batchId: targetBatch.id,
                monthlyFee: updateFeeToBatchDefault
                  ? targetBatch.monthlyFee
                  : sourceEntry?.monthlyFee ?? targetBatch.monthlyFee,
                joinedDate: e.joinedDate,
              }
            : e
        );
      }

      const normalized = normalizeEnrollments(nextEnrollments, s.joinedDate);
      const primaryId = normalized[0]?.batchId || targetBatch.id;
      const primaryBatch = data.batches.find((b) => b.id === primaryId) || targetBatch;
      const nextFee = sumEnrollmentFees(normalized);
      const feeChanged = nextFee !== s.monthlyFee;
      const nextHistory = feeChanged
        ? [
            {
              id: `fh-${Date.now()}`,
              dateISO: getTodayISO(),
              oldFee: s.monthlyFee,
              newFee: nextFee,
              reason: `ব্যাচ পরিবর্তন (${targetBatch.name})`,
            },
            ...(s.feeHistory || []),
          ]
        : s.feeHistory || [];

      return {
        ...s,
        batchId: primaryId,
        batchEnrollments: normalized,
        classId: primaryBatch.classId,
        className: primaryBatch.className,
        monthlyFee: nextFee,
        feeHistory: nextHistory,
      };
    }),
  };
}

export function deleteStudent(data: AppData, studentId: string): AppData {
  return {
    ...data,
    students: data.students.filter((s) => s.id !== studentId),
    otherFeeItems: data.otherFeeItems.map((item) =>
      item.studentIds.includes(studentId)
        ? {
            ...item,
            studentIds: item.studentIds.filter((id) => id !== studentId),
          }
        : item
    ),
  };
}

export function createOtherFeeItem(
  data: AppData,
  payload: {
    title: string;
    category: OtherFeeCategory;
    amount: number;
    assignedScope: AssignScope;
    targetId: string;
    dueDateISO?: string;
    note?: string;
  }
): AppData {
  const activeStudents = data.students.filter((s) => s.active);
  let studentIds: string[] = [];
  if (payload.assignedScope === 'student') {
    studentIds = [payload.targetId];
  } else if (payload.assignedScope === 'batch') {
    studentIds = activeStudents
      .filter((s) => isStudentInBatch(s, payload.targetId))
      .map((s) => s.id);
  } else {
    studentIds = activeStudents
      .filter((s) => s.classId === payload.targetId)
      .map((s) => s.id);
  }

  const nextItem: OtherFeeItem = {
    id: `fee-${Date.now()}`,
    title: payload.title.trim(),
    category: payload.category,
    amount: Math.max(0, Math.round(payload.amount)),
    assignedScope: payload.assignedScope,
    targetId: payload.targetId,
    studentIds,
    dueDateISO: payload.dueDateISO || undefined,
    createdAtISO: getTodayISO(),
    note: payload.note?.trim() || undefined,
    paidByStudent: {},
  };

  return {
    ...data,
    otherFeeItems: [nextItem, ...data.otherFeeItems],
  };
}

export function deleteOtherFeeItem(data: AppData, feeId: string): AppData {
  return {
    ...data,
    otherFeeItems: data.otherFeeItems.filter((f) => f.id !== feeId),
  };
}

export function saveExpense(
  data: AppData,
  payload: {
    title: string;
    category: ExpenseCategory;
    amount: number;
    method: PaymentMethod;
    mobileProvider?: MobileProvider;
    dateISO: string;
    note?: string;
  }
): AppData {
  return {
    ...data,
    expenses: [
      {
        id: `exp-${Date.now()}`,
        title: payload.title.trim(),
        category: payload.category,
        amount: Math.max(0, Math.round(payload.amount)),
        method: payload.method,
        mobileProvider:
          payload.method === 'mobile_banking' ? payload.mobileProvider : undefined,
        dateISO: payload.dateISO,
        dateLabel: formatDateBn(payload.dateISO),
        note: payload.note?.trim() || undefined,
      },
      ...data.expenses,
    ],
  };
}

export function deleteExpense(data: AppData, expenseId: string): AppData {
  return {
    ...data,
    expenses: data.expenses.filter((e) => e.id !== expenseId),
  };
}

export function saveBatchAttendance(
  data: AppData,
  batchId: string,
  dateISO: string,
  presentStudentIds: string[],
  absentStudentIds: string[]
): AppData {
  const existingIdx = data.attendance.findIndex(
    (a) => a.batchId === batchId && a.dateISO === dateISO
  );
  const record = {
    id: existingIdx >= 0 ? data.attendance[existingIdx].id : `att-${Date.now()}`,
    batchId,
    dateISO,
    presentStudentIds: Array.from(new Set(presentStudentIds)),
    absentStudentIds: Array.from(new Set(absentStudentIds)),
  };
  if (existingIdx >= 0) {
    const next = [...data.attendance];
    next[existingIdx] = record;
    return { ...data, attendance: next };
  }
  return {
    ...data,
    attendance: [record, ...data.attendance],
  };
}

export function buildGuardianReminderMessage(
  data: AppData,
  student: Student
): string {
  const ledger = computeStudentLedgerSummary(data, student);
  const batchName = getStudentBatchNames(data.batches, student);
  const template = data.settings.smsTemplate?.trim() || DEFAULT_SMS_TEMPLATE;
  const guardianLabel = student.guardianName || student.fatherName || 'অভিভাবক';

  return template
    .split('{guardianName}').join(guardianLabel)
    .split('{studentName}').join(student.name)
    .split('{className}').join(student.className)
    .split('{batchName}').join(batchName)
    .split('{centerName}').join(data.settings.centerName)
    .split('{month}').join(data.settings.activeMonthLabel)
    .split('{previousDue}').join(formatCurrency(ledger.previousTuitionDue))
    .split('{currentTuitionDue}').join(formatCurrency(ledger.currentMonthTuitionDue))
    .split('{otherFeeDue}').join(formatCurrency(ledger.otherFeesDue))
    .split('{totalDue}').join(formatCurrency(ledger.totalDueAll))
    .split('{phone}').join(data.settings.phone);
}

export function buildNotifications(
  data: AppData,
  referenceDateISO = getTodayISO()
): NotificationItem[] {
  const items: NotificationItem[] = [];
  const activeStudents = data.students.filter((s) => s.active);

  const activeMonthKey =
    data.settings.activeMonthKey ||
    parseMonthLabelToKey(data.settings.activeMonthLabel) ||
    getCurrentMonthKey();

  const defaultDueDay = Math.min(
    31,
    Math.max(1, Math.round(data.settings.defaultPaymentDueDay || 10))
  );
  const todayDay = Number(referenceDateISO.slice(8, 10)) || new Date().getDate();
  const refMonth = referenceDateISO.slice(0, 7);

  for (const s of activeStudents) {
    const batchName = getStudentBatchNames(data.batches, s);
    const currentDue = getStudentCurrentMonthTuitionDue(s, activeMonthKey);
    const dueDay = Math.min(31, Math.max(1, Math.round(s.paymentDueDay || defaultDueDay)));
    const tracking = computeStudentMonthlyTracking(data, s, activeMonthKey);
    const dueMonthEntries = tracking.months.filter((m) => !m.isAdvance && m.due > 0);
    const dueMonthLabels = dueMonthEntries.map((m) => m.label);
    const dueMonthsCount = dueMonthLabels.length;
    const isDueDateReached =
      activeMonthKey < refMonth || (activeMonthKey === refMonth && todayDay >= dueDay);
    const dueDateISO = `${activeMonthKey}-${String(dueDay).padStart(2, '0')}`;

    if (s.previousDue > 0) {
      items.push({
        id: `n-overdue-${s.id}`,
        kind: 'overdue',
        studentId: s.id,
        studentName: s.name,
        className: s.className,
        batchName,
        guardianName: s.guardianName,
        phone: s.phone,
        title: 'মেয়াদোত্তীর্ণ পূর্বের বকেয়া বেতন',
        subtitle: `${s.className} · ${batchName}`,
        amount: s.previousDue,
        dueDay,
        dueDateISO,
        isDueDateReached: true,
        dueMonthsCount: Math.max(1, dueMonthsCount),
        dueMonthLabels,
      });
    }

    if (currentDue > 0) {
      items.push({
        id: `n-tuition-${s.id}`,
        kind: 'tuition_due',
        studentId: s.id,
        studentName: s.name,
        className: s.className,
        batchName,
        guardianName: s.guardianName,
        phone: s.phone,
        title: isDueDateReached
          ? `${data.settings.activeMonthLabel} মাসের বেতন পরিশোধের সময় হয়েছে`
          : `${data.settings.activeMonthLabel} মাসের বেতন বাকি`,
        subtitle: `${s.className} · ${batchName}`,
        amount: currentDue,
        dueDay,
        dueDateISO,
        isDueDateReached,
        dueMonthsCount: Math.max(1, dueMonthsCount),
        dueMonthLabels: dueMonthLabels.length > 0 ? dueMonthLabels : [data.settings.activeMonthLabel],
      });
    }

    for (const fee of data.otherFeeItems) {
      if (!fee.studentIds.includes(s.id)) continue;
      const paid = fee.paidByStudent[s.id] || 0;
      const due = Math.max(0, fee.amount - paid);
      if (due <= 0) continue;

      let kind: NotificationKind = 'other_fee';
      if (
        fee.category === 'পরীক্ষার ফি' ||
        fee.category === 'মাসিক টেস্ট ফি' ||
        fee.category === 'অর্ধ-বার্ষিক পরীক্ষা ফি' ||
        fee.category === 'বার্ষিক পরীক্ষা ফি'
      ) {
        kind = 'exam_fee';
      } else if (fee.category === 'শিট ফি' || fee.category === 'স্টাডি ম্যাটেরিয়াল ফি') {
        kind = 'sheet_fee';
      }

      items.push({
        id: `n-other-${fee.id}-${s.id}`,
        kind,
        studentId: s.id,
        studentName: s.name,
        className: s.className,
        batchName,
        guardianName: s.guardianName,
        phone: s.phone,
        title: fee.title,
        subtitle: `${fee.category} · ${batchName}`,
        amount: due,
        dueDateISO: fee.dueDateISO,
        isDueDateReached: fee.dueDateISO ? fee.dueDateISO <= referenceDateISO : false,
        otherFeeId: fee.id,
      });
    }
  }

  // Sort: due-date reached & overdue items first, then higher amounts
  return items.sort((a, b) => {
    const aUrgent = a.kind === 'overdue' || a.isDueDateReached ? 1 : 0;
    const bUrgent = b.kind === 'overdue' || b.isDueDateReached ? 1 : 0;
    if (aUrgent !== bUrgent) return bUrgent - aUrgent;
    return b.amount - a.amount;
  });
}

function escapeCSVCell(v: string | number): string {
  return `"${String(v).replace(/"/g, '""')}"`;
}

export function exportStudentsCSV(data: AppData): string {
  const headers = [
    'শিক্ষার্থীর নাম',
    'ক্লাস',
    'ব্যাচ',
    'ভর্তির তারিখ',
    'শিক্ষার্থীর মোবাইল',
    'অভিভাবক',
    'অভিভাবকের মোবাইল',
    'অবস্থা',
    'মাসিক ফি',
    'বেতন বকেয়া',
    'অন্যান্য ফি বকেয়া',
    'মোট বকেয়া',
  ];
  const rows = data.students.map((s) => {
    const ledger = computeStudentLedgerSummary(data, s);
    return [
      s.name,
      s.className,
      getStudentBatchNames(data.batches, s),
      s.joinedDate,
      s.studentPhone || '',
      s.guardianName || s.fatherName
        ? `${s.guardianName || s.fatherName} (${s.guardianRelation})`
        : '',
      s.phone,
      s.active ? 'সক্রিয়' : 'নিষ্ক্রিয়',
      s.monthlyFee,
      ledger.totalTuitionDue,
      ledger.otherFeesDue,
      ledger.totalDueAll,
    ];
  });
  return '\uFEFF' + [headers, ...rows].map((r) => r.map(escapeCSVCell).join(',')).join('\n');
}

export function exportLedgerCSV(data: AppData): string {
  const headers = [
    'রশিদ নং',
    'সিস্টেম TXN ID',
    'তারিখ',
    'শিক্ষার্থীর নাম',
    'লেজার ধরন',
    'খাত / ফি বিবরণ',
    'মাস',
    'পরিমাণ (৳)',
    'অতিরিক্ত ক্রেডিট (৳)',
    'মাধ্যম',
    'প্রোভাইডার',
    'বাহ্যিক TrxID',
    'অবস্থা',
    'নোট / রেফারেন্স',
  ];
  const rows = data.payments.map((p) => [
    p.receiptNo,
    p.systemTransactionId || '',
    p.dateISO,
    p.studentNameSnapshot,
    p.feeType === 'tuition' ? 'মাসিক বেতন' : 'অন্যান্য ফি',
    p.categoryLabel,
    p.monthLabel,
    p.amount,
    p.creditAdded || 0,
    p.method === 'cash' ? 'Cash' : 'Mobile Banking',
    p.mobileProvider || '',
    p.transactionId || '',
    p.status === 'voided' ? 'বাতিল (Void)' : 'সক্রিয়',
    p.note || '',
  ]);
  return '\uFEFF' + [headers, ...rows].map((r) => r.map(escapeCSVCell).join(',')).join('\n');
}

export function serializeBackup(data: AppData): string {
  const payload: AppData = {
    ...data,
    version: CURRENT_DATA_VERSION,
    settings: {
      ...data.settings,
      lastBackupAt: new Date().toISOString(),
    },
  };
  return JSON.stringify(payload, null, 2);
}

/**
 * Validates and migrates both v1 and v2 backup/localStorage payloads cleanly.
 */
export function parseAndValidateBackup(raw: string): {
  valid: boolean;
  data?: AppData;
  error?: string;
} {
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') {
      return { valid: false, error: 'ফাইলটি সঠিক JSON ব্যাকআপ নয়।' };
    }
    if (
      !parsed.settings ||
      !Array.isArray(parsed.batches) ||
      !Array.isArray(parsed.students) ||
      !Array.isArray(parsed.payments) ||
      !Array.isArray(parsed.expenses)
    ) {
      return {
        valid: false,
        error: 'ব্যাকআপ ফাইলের কাঠামো অসম্পূর্ণ। অনুগ্রহ করে এই অ্যাপ থেকে নেওয়া JSON ফাইল নির্বাচন করুন।',
      };
    }

    const rawSettings = parsed.settings as Record<string, unknown>;
    const rawActiveLabel = String(
      rawSettings.activeMonthLabel || formatMonthLabelBn(getCurrentMonthKey())
    );
    const derivedMonthKey =
      typeof rawSettings.activeMonthKey === 'string' &&
      /^\d{4}-\d{2}$/.test(rawSettings.activeMonthKey)
        ? rawSettings.activeMonthKey
        : parseMonthLabelToKey(rawActiveLabel) || getCurrentMonthKey();

    const settings: AppData['settings'] = {
      centerName: String(rawSettings.centerName || 'কোচিং সেন্টার'),
      directorName: String(rawSettings.directorName || ''),
      phone: String(rawSettings.phone || ''),
      address: String(rawSettings.address || ''),
      activeMonthKey: derivedMonthKey,
      activeMonthLabel: rawActiveLabel,
      defaultPaymentDueDay:
        typeof rawSettings.defaultPaymentDueDay === 'number' &&
        Number.isFinite(rawSettings.defaultPaymentDueDay)
          ? Math.min(31, Math.max(1, Math.round(rawSettings.defaultPaymentDueDay)))
          : 10,
      lastAutoRolloverAt:
        typeof rawSettings.lastAutoRolloverAt === 'string'
          ? rawSettings.lastAutoRolloverAt
          : undefined,
      language: rawSettings.language === 'en' || rawSettings.language === 'bn'
        ? rawSettings.language
        : 'bn',
      themeMode:
        rawSettings.themeMode === 'dark' ||
        rawSettings.themeMode === 'light' ||
        rawSettings.themeMode === 'system'
          ? rawSettings.themeMode
          : 'light',
      timeZone:
        typeof rawSettings.timeZone === 'string' && rawSettings.timeZone.trim()
          ? rawSettings.timeZone.trim()
          : DEFAULT_PREFERRED_TIMEZONE,
      timeFormat: rawSettings.timeFormat === '24h' ? '24h' : '12h',
      receiptNote: String(rawSettings.receiptNote || ''),
      smsTemplate:
        typeof rawSettings.smsTemplate === 'string' && rawSettings.smsTemplate.trim()
          ? rawSettings.smsTemplate
          : DEFAULT_SMS_TEMPLATE,
      logoDataUrl:
        typeof rawSettings.logoDataUrl === 'string' ? rawSettings.logoDataUrl : undefined,
      logoShape:
        rawSettings.logoShape === 'circle' ||
        rawSettings.logoShape === 'square' ||
        rawSettings.logoShape === 'rounded' ||
        rawSettings.logoShape === 'rectangle' ||
        rawSettings.logoShape === 'original'
          ? rawSettings.logoShape
          : undefined,
      logoTransform:
        rawSettings.logoTransform && typeof rawSettings.logoTransform === 'object'
          ? {
              x: Math.max(-50, Math.min(50, Number((rawSettings.logoTransform as Record<string, unknown>).x) || 0)),
              y: Math.max(-50, Math.min(50, Number((rawSettings.logoTransform as Record<string, unknown>).y) || 0)),
              scale: Math.max(1, Math.min(2.5, Number((rawSettings.logoTransform as Record<string, unknown>).scale) || 1)),
            }
          : undefined,
      developerPhotoDataUrl:
        typeof rawSettings.developerPhotoDataUrl === 'string'
          ? rawSettings.developerPhotoDataUrl
          : undefined,
      lastBackupAt:
        typeof rawSettings.lastBackupAt === 'string' ? rawSettings.lastBackupAt : undefined,
      bio: typeof rawSettings.bio === 'string' ? rawSettings.bio : undefined,
      subjects: Array.isArray(rawSettings.subjects)
        ? (rawSettings.subjects as unknown[]).map(String).filter(Boolean)
        : [],
      classFrom: typeof rawSettings.classFrom === 'string' ? rawSettings.classFrom : undefined,
      classTo: typeof rawSettings.classTo === 'string' ? rawSettings.classTo : undefined,
      classesTaught: Array.isArray(rawSettings.classesTaught)
        ? (rawSettings.classesTaught as unknown[]).map(String).filter(Boolean)
        : [],
      currentAcademicYear:
        typeof rawSettings.currentAcademicYear === 'number' &&
        Number.isFinite(rawSettings.currentAcademicYear)
          ? rawSettings.currentAcademicYear
          : new Date().getFullYear(),
      balanceResets:
        rawSettings.balanceResets && typeof rawSettings.balanceResets === 'object'
          ? (rawSettings.balanceResets as BalanceResetOffsets)
          : undefined,
      security:
        rawSettings.security && typeof rawSettings.security === 'object'
          ? (rawSettings.security as SecuritySettings)
          : undefined,
      lastSyncAttemptAt:
        typeof rawSettings.lastSyncAttemptAt === 'string'
          ? rawSettings.lastSyncAttemptAt
          : undefined,
    };

    // Derive Classes if upgrading from v1
    const classMap = new Map<string, CoachingClass>();
    if (Array.isArray(parsed.classes)) {
      for (const c of parsed.classes as CoachingClass[]) {
        if (c && c.id && c.name) classMap.set(c.name, c);
      }
    }
    const rawBatches = parsed.batches as Array<Record<string, unknown>>;
    const batches: Batch[] = rawBatches.map((b, idx) => {
      const cName = String(b.className || 'সাধারণ শ্রেণি');
      let classObj = classMap.get(cName);
      if (!classObj) {
        const existingById = Array.from(classMap.values()).find((x) => x.id === b.classId);
        if (existingById) {
          classObj = existingById;
        } else {
          classObj = {
            id: typeof b.classId === 'string' ? b.classId : `cls-m-${idx + 1}`,
            name: cName,
          };
          classMap.set(cName, classObj);
        }
      }
      return {
        id: String(b.id),
        classId: classObj.id,
        className: classObj.name,
        name: String(b.name || 'ব্যাচ'),
        subject: String(b.subject || 'সাধারণ'),
        schedule: String(b.schedule || ''),
        daysPerWeek:
          typeof b.daysPerWeek === 'number' && Number.isFinite(b.daysPerWeek)
            ? b.daysPerWeek
            : undefined,
        selectedDays: Array.isArray(b.selectedDays)
          ? (b.selectedDays as unknown[]).map(String).filter(Boolean)
          : undefined,
        startTime: typeof b.startTime === 'string' ? b.startTime : undefined,
        endTime: typeof b.endTime === 'string' ? b.endTime : undefined,
        time: String(b.time || ''),
        room: String(b.room || ''),
        monthlyFee: Number(b.monthlyFee) || 0,
        startDateISO: typeof b.startDateISO === 'string' ? b.startDateISO : undefined,
        academicYear:
          typeof b.academicYear === 'number' && Number.isFinite(b.academicYear)
            ? b.academicYear
            : undefined,
        scheduleHistory: Array.isArray(b.scheduleHistory)
          ? (b.scheduleHistory as BatchScheduleChange[])
          : undefined,
        active: typeof b.active === 'boolean' ? b.active : true,
      };
    });

    const classes = Array.from(classMap.values());
    const findBatchClass = (batchId: string, fallbackClassName: string) => {
      const bt = batches.find((x) => x.id === batchId);
      if (bt) return { classId: bt.classId, className: bt.className };
      const existing = classes.find((c) => c.name === fallbackClassName);
      return {
        classId: existing?.id || classes[0]?.id || 'cls-default',
        className: existing?.name || fallbackClassName || 'সাধারণ শ্রেণি',
      };
    };

    const students: Student[] = (parsed.students as Array<Record<string, unknown>>).map(
      (s) => {
        const joinedDate = String(s.joinedDate || getTodayISO());
        const bId = String(s.batchId || batches[0]?.id || '');
        const rawEnrollments = Array.isArray(s.batchEnrollments)
          ? normalizeEnrollments(s.batchEnrollments as StudentBatchEnrollment[], joinedDate)
          : [];
        const enrollments =
          rawEnrollments.length > 0
            ? rawEnrollments
            : [
                {
                  batchId: bId,
                  monthlyFee: Number(s.monthlyFee) || 0,
                  joinedDate,
                },
              ];
        const primaryBatchId = enrollments[0]?.batchId || bId;
        const cls = findBatchClass(primaryBatchId, String(s.className || ''));
        const fatherName = typeof s.fatherName === 'string' && s.fatherName.trim() ? s.fatherName.trim() : undefined;
        const monthlyFee =
          rawEnrollments.length > 0 ? sumEnrollmentFees(enrollments) : Number(s.monthlyFee) || 0;
        return {
          id: String(s.id),
          name: String(s.name || ''),
          nameEn: typeof s.nameEn === 'string' && s.nameEn.trim() ? s.nameEn.trim() : undefined,
          initials: String(s.initials || getInitials(String(s.name || ''))),
          classId: typeof s.classId === 'string' ? s.classId : cls.classId,
          className: String(s.className || cls.className),
          academicYear:
            typeof s.academicYear === 'number' && Number.isFinite(s.academicYear)
              ? s.academicYear
              : undefined,
          academicStatus: s.academicStatus === 'left' ? 'left' : 'active',
          batchId: primaryBatchId,
          batchEnrollments: enrollments,
          monthlyFee,
          feeDiscount:
            s.feeDiscount && typeof s.feeDiscount === 'object'
              ? (s.feeDiscount as FeeDiscount)
              : undefined,
          paidThisMonth: Number(s.paidThisMonth) || 0,
          previousDue: Number(s.previousDue) || 0,
          historicalDue: Number(s.historicalDue) || 0,
          creditBalance: Math.max(0, Number(s.creditBalance) || 0),
          autoCreditAdjust:
            typeof s.autoCreditAdjust === 'boolean' ? s.autoCreditAdjust : true,
          creditHistory: Array.isArray(s.creditHistory)
            ? (s.creditHistory as CreditLedgerEntry[])
            : [],
          transferHistory: Array.isArray(s.transferHistory)
            ? (s.transferHistory as BatchTransferRecord[])
            : [],
          academicHistory: Array.isArray(s.academicHistory)
            ? (s.academicHistory as AcademicYearRecord[])
            : [],
          paymentDueDay:
            typeof s.paymentDueDay === 'number' && Number.isFinite(s.paymentDueDay)
              ? Math.min(31, Math.max(1, Math.round(s.paymentDueDay)))
              : undefined,
          fatherName,
          studentPhone: typeof s.studentPhone === 'string' ? s.studentPhone : undefined,
          guardianName: String(s.guardianName || fatherName || ''),
          guardianRelation: String(s.guardianRelation || 'বাবা'),
          phone: String(s.phone || ''),
          address: typeof s.address === 'string' ? s.address : undefined,
          joinedDate,
          avatarTone: String(s.avatarTone || AVATAR_TONES[0]),
          active: typeof s.active === 'boolean' ? s.active : true,
          feeHistory: Array.isArray(s.feeHistory) ? s.feeHistory : [],
          tuitionWaivedThroughMonthKey:
            typeof s.tuitionWaivedThroughMonthKey === 'string' &&
            /^\d{4}-\d{2}$/.test(s.tuitionWaivedThroughMonthKey)
              ? s.tuitionWaivedThroughMonthKey
              : undefined,
        };
      }
    );

    const migrateMethod = (
      rawMethod: unknown,
      rawProvider: unknown
    ): { method: PaymentMethod; mobileProvider?: MobileProvider } => {
      if (rawMethod === 'cash') return { method: 'cash' };
      if (rawMethod === 'mobile_banking') {
        const p = String(rawProvider || 'Other') as MobileProvider;
        return {
          method: 'mobile_banking',
          mobileProvider: ['bKash', 'Nagad', 'Rocket', 'Other'].includes(p) ? p : 'Other',
        };
      }
      if (rawMethod === 'bkash') return { method: 'mobile_banking', mobileProvider: 'bKash' };
      if (rawMethod === 'nagad') return { method: 'mobile_banking', mobileProvider: 'Nagad' };
      return { method: 'mobile_banking', mobileProvider: 'Other' };
    };

    const payments: PaymentRecord[] = (parsed.payments as Array<Record<string, unknown>>).map(
      (p) => {
        const mm = migrateMethod(p.method, p.mobileProvider);
        const catStr = String(p.categoryLabel || p.category || 'মাসিক বেতন');
        const isTuition =
          p.feeType === 'tuition' || (!p.feeType && catStr === 'মাসিক বেতন');
        return {
          id: String(p.id),
          systemTransactionId:
            typeof p.systemTransactionId === 'string' ? p.systemTransactionId : undefined,
          idempotencyKey:
            typeof p.idempotencyKey === 'string' ? p.idempotencyKey : undefined,
          studentId: String(p.studentId || ''),
          studentNameSnapshot: String(p.studentNameSnapshot || ''),
          batchNameSnapshot:
            typeof p.batchNameSnapshot === 'string' ? p.batchNameSnapshot : undefined,
          amount: Number(p.amount) || 0,
          dateISO: String(p.dateISO || getTodayISO()),
          dateLabel: String(p.dateLabel || formatDateBn(String(p.dateISO || getTodayISO()))),
          paymentDateFormatted:
            typeof p.paymentDateFormatted === 'string' ? p.paymentDateFormatted : undefined,
          paymentTimeLabel:
            typeof p.paymentTimeLabel === 'string' ? p.paymentTimeLabel : undefined,
          paymentTime24: typeof p.paymentTime24 === 'string' ? p.paymentTime24 : undefined,
          paymentWeekdayEn:
            typeof p.paymentWeekdayEn === 'string' ? p.paymentWeekdayEn : undefined,
          paymentWeekdayBn:
            typeof p.paymentWeekdayBn === 'string' ? p.paymentWeekdayBn : undefined,
          paymentTimestampISO:
            typeof p.paymentTimestampISO === 'string' ? p.paymentTimestampISO : undefined,
          recordedAtISO: typeof p.recordedAtISO === 'string' ? p.recordedAtISO : undefined,
          recordedTimeZone:
            typeof p.recordedTimeZone === 'string' ? p.recordedTimeZone : undefined,
          isHistoricalEntry:
            typeof p.isHistoricalEntry === 'boolean' ? p.isHistoricalEntry : undefined,
          actualPaymentDateISO:
            typeof p.actualPaymentDateISO === 'string' ? p.actualPaymentDateISO : undefined,
          correctionHistory: Array.isArray(p.correctionHistory)
            ? (p.correctionHistory as PaymentRecord['correctionHistory'])
            : undefined,
          monthLabel: String(p.monthLabel || settings.activeMonthLabel),
          forMonthKey:
            typeof p.forMonthKey === 'string' && /^\d{4}-\d{2}$/.test(p.forMonthKey)
              ? p.forMonthKey
              : parseMonthLabelToKey(String(p.monthLabel || '')) ||
                String(p.dateISO || getTodayISO()).slice(0, 7),
          forMonthKeys: Array.isArray(p.forMonthKeys)
            ? (p.forMonthKeys as unknown[]).map(String).filter((k) => /^\d{4}-\d{2}$/.test(k))
            : undefined,
          monthAllocations: Array.isArray(p.monthAllocations)
            ? (p.monthAllocations as { monthKey: string; amount: number }[])
            : undefined,
          creditAdded: Number(p.creditAdded) || undefined,
          creditUsed: Number(p.creditUsed) || undefined,
          pinVerified: typeof p.pinVerified === 'boolean' ? p.pinVerified : undefined,
          feeType: isTuition ? 'tuition' : 'other',
          categoryLabel: catStr,
          otherFeeId: typeof p.otherFeeId === 'string' ? p.otherFeeId : undefined,
          method: mm.method,
          mobileProvider: mm.mobileProvider,
          transactionId:
            typeof p.transactionId === 'string' ? p.transactionId : undefined,
          receiptNo: String(p.receiptNo || ''),
          note: typeof p.note === 'string' ? p.note : undefined,
          appliedToPreviousDue: Number(p.appliedToPreviousDue) || 0,
          appliedToCurrentMonth: Number(p.appliedToCurrentMonth) || 0,
          status: p.status === 'voided' ? 'voided' : 'active',
          voidReason: typeof p.voidReason === 'string' ? p.voidReason : undefined,
          voidedAtISO: typeof p.voidedAtISO === 'string' ? p.voidedAtISO : undefined,
          updatedAtISO: typeof p.updatedAtISO === 'string' ? p.updatedAtISO : undefined,
          syncStatus:
            p.syncStatus === 'pending' || p.syncStatus === 'synced' ? p.syncStatus : 'local_only',
        };
      }
    );

    const expenses: AppData['expenses'] = (
      parsed.expenses as Array<Record<string, unknown>>
    ).map((e) => {
      const mm = migrateMethod(e.method, e.mobileProvider);
      return {
        id: String(e.id),
        title: String(e.title || ''),
        category: String(e.category || 'আপ্যায়ন ও অন্যান্য') as ExpenseCategory,
        amount: Number(e.amount) || 0,
        dateISO: String(e.dateISO || getTodayISO()),
        dateLabel: String(e.dateLabel || formatDateBn(String(e.dateISO || getTodayISO()))),
        method: mm.method,
        mobileProvider: mm.mobileProvider,
        note: typeof e.note === 'string' ? e.note : undefined,
        teacherSalaryPaymentId:
          typeof e.teacherSalaryPaymentId === 'string'
            ? e.teacherSalaryPaymentId
            : undefined,
        status: e.status === 'voided' ? 'voided' : 'active',
        voidReason: typeof e.voidReason === 'string' ? e.voidReason : undefined,
        voidedAtISO: typeof e.voidedAtISO === 'string' ? e.voidedAtISO : undefined,
        updatedAtISO: typeof e.updatedAtISO === 'string' ? e.updatedAtISO : undefined,
      };
    });

    const incomes: IncomeRecord[] = Array.isArray(parsed.incomes)
      ? (parsed.incomes as Array<Record<string, unknown>>).map((inc) => {
          const mm = migrateMethod(inc.method, inc.mobileProvider);
          return {
            id: String(inc.id),
            title: String(inc.title || ''),
            category: String(inc.category || 'অন্যান্য আয়') as IncomeCategory,
            amount: Number(inc.amount) || 0,
            dateISO: String(inc.dateISO || getTodayISO()),
            dateLabel: String(inc.dateLabel || formatDateBn(String(inc.dateISO || getTodayISO()))),
            method: mm.method,
            mobileProvider: mm.mobileProvider,
            note: typeof inc.note === 'string' ? inc.note : undefined,
            status: inc.status === 'voided' ? 'voided' : 'active',
            voidReason: typeof inc.voidReason === 'string' ? inc.voidReason : undefined,
            voidedAtISO: typeof inc.voidedAtISO === 'string' ? inc.voidedAtISO : undefined,
            updatedAtISO: typeof inc.updatedAtISO === 'string' ? inc.updatedAtISO : undefined,
          };
        })
      : [];

    const teachers: TeacherStaff[] = Array.isArray(parsed.teachers)
      ? (parsed.teachers as Array<Record<string, unknown>>).map((t) => ({
          id: String(t.id),
          name: String(t.name || ''),
          phone: String(t.phone || ''),
          subject: typeof t.subject === 'string' ? t.subject : undefined,
          address: typeof t.address === 'string' ? t.address : undefined,
          joinedDate: String(t.joinedDate || getTodayISO()),
          monthlySalary: Math.max(0, Number(t.monthlySalary) || 0),
          active: typeof t.active === 'boolean' ? t.active : true,
          note: typeof t.note === 'string' ? t.note : undefined,
        }))
      : [];

    const teacherSalaries: TeacherSalaryPayment[] = Array.isArray(parsed.teacherSalaries)
      ? (parsed.teacherSalaries as Array<Record<string, unknown>>).map((sp) => {
          const mm = migrateMethod(sp.method, sp.mobileProvider);
          const dateISO = String(sp.dateISO || getTodayISO());
          const monthKey =
            typeof sp.monthKey === 'string' && /^\d{4}-\d{2}$/.test(sp.monthKey)
              ? sp.monthKey
              : dateISO.slice(0, 7);
          return {
            id: String(sp.id),
            teacherId: String(sp.teacherId || ''),
            teacherNameSnapshot: String(sp.teacherNameSnapshot || ''),
            monthKey,
            monthLabel: String(sp.monthLabel || formatMonthLabelBn(monthKey)),
            amount: Number(sp.amount) || 0,
            dateISO,
            dateLabel: String(sp.dateLabel || formatDateBn(dateISO)),
            method: mm.method,
            mobileProvider: mm.mobileProvider,
            note: typeof sp.note === 'string' ? sp.note : undefined,
            expenseId: typeof sp.expenseId === 'string' ? sp.expenseId : undefined,
            status: sp.status === 'voided' ? 'voided' : 'active',
            voidReason: typeof sp.voidReason === 'string' ? sp.voidReason : undefined,
            voidedAtISO: typeof sp.voidedAtISO === 'string' ? sp.voidedAtISO : undefined,
            updatedAtISO: typeof sp.updatedAtISO === 'string' ? sp.updatedAtISO : undefined,
          };
        })
      : [];

    const refunds: RefundRecord[] = Array.isArray(parsed.refunds)
      ? (parsed.refunds as Array<Record<string, unknown>>).map((rf) => {
          const mm = migrateMethod(rf.method, rf.mobileProvider);
          const dateISO = String(rf.dateISO || getTodayISO());
          return {
            id: String(rf.id),
            studentId: String(rf.studentId || ''),
            studentNameSnapshot: String(rf.studentNameSnapshot || ''),
            amount: Number(rf.amount) || 0,
            dateISO,
            dateLabel: String(rf.dateLabel || formatDateBn(dateISO)),
            reason: String(rf.reason || 'অন্যান্য') as RefundReason,
            feeType: rf.feeType === 'tuition' || rf.feeType === 'other' ? rf.feeType : undefined,
            relatedPaymentId:
              typeof rf.relatedPaymentId === 'string' ? rf.relatedPaymentId : undefined,
            method: mm.method,
            mobileProvider: mm.mobileProvider,
            note: typeof rf.note === 'string' ? rf.note : undefined,
            status: rf.status === 'voided' ? 'voided' : 'active',
            voidReason: typeof rf.voidReason === 'string' ? rf.voidReason : undefined,
            voidedAtISO: typeof rf.voidedAtISO === 'string' ? rf.voidedAtISO : undefined,
            updatedAtISO: typeof rf.updatedAtISO === 'string' ? rf.updatedAtISO : undefined,
          };
        })
      : [];

    const auditLogs: AuditLogEntry[] = Array.isArray(parsed.auditLogs)
      ? (parsed.auditLogs as AuditLogEntry[])
      : [];

    const otherFeeItems: OtherFeeItem[] = Array.isArray(parsed.otherFeeItems)
      ? (parsed.otherFeeItems as OtherFeeItem[])
      : [];

    const customReminders: CustomReminder[] = Array.isArray(parsed.customReminders)
      ? (parsed.customReminders as CustomReminder[])
      : [];

    return {
      valid: true,
      data: {
        version: CURRENT_DATA_VERSION,
        settings,
        classes,
        batches,
        students,
        otherFeeItems,
        payments,
        incomes,
        expenses,
        teachers,
        teacherSalaries,
        refunds,
        auditLogs,
        attendance: Array.isArray(parsed.attendance) ? parsed.attendance : [],
        customReminders,
      },
    };
  } catch {
    return { valid: false, error: 'ফাইলটি পড়া যায়নি। অনুগ্রহ করে সঠিক ব্যাকআপ ফাইল দিন।' };
  }
}

export function resetMonthlyBillingCycle(
  data: AppData,
  nextMonthLabel: string,
  nextMonthKey?: string
): AppData {
  const resolvedKey =
    nextMonthKey || parseMonthLabelToKey(nextMonthLabel) || getCurrentMonthKey();

  const prevMonthKey = shiftMonthKey(resolvedKey, -1);
  const nextStudents = data.students.map((s) => {
    if (!s.active) return s;
    const unpaidCurrent = getStudentCurrentMonthTuitionDue(s, prevMonthKey);
    const advanceForNext = data.payments
      .filter((p) => {
        if (!isActiveRec(p) || p.studentId !== s.id || p.feeType !== 'tuition') return false;
        if (p.monthAllocations && p.monthAllocations.length > 0) {
          return p.monthAllocations.some((a) => a.monthKey === resolvedKey);
        }
        const pKey = p.forMonthKey || parseMonthLabelToKey(p.monthLabel);
        return pKey === resolvedKey;
      })
      .reduce((sum, p) => {
        if (p.monthAllocations && p.monthAllocations.length > 0) {
          const hit = p.monthAllocations.find((a) => a.monthKey === resolvedKey);
          return sum + (hit ? hit.amount : 0);
        }
        return sum + Math.max(0, p.amount - (p.creditAdded || 0));
      }, 0);

    // Auto-apply available credit balance when autoCreditAdjust !== false
    let nextPaidThisMonth = advanceForNext;
    let nextCreditBalance = Math.max(0, Math.round(s.creditBalance || 0));
    const nextCreditHistory: CreditLedgerEntry[] = [...(s.creditHistory || [])];

    if (s.autoCreditAdjust !== false && nextCreditBalance > 0) {
      const nextBaseFee = calcBaseFeeForMonth(s, resolvedKey);
      const nextEffectiveFee = Math.max(
        0,
        nextBaseFee - calcDiscountForFee(nextBaseFee, s.feeDiscount, resolvedKey)
      );
      const alreadyAppliedThisMonth = nextCreditHistory.some(
        (c) => c.type === 'credit_applied' && c.monthKey === resolvedKey
      );
      if (!alreadyAppliedThisMonth && nextEffectiveFee > nextPaidThisMonth) {
        const autoUsed = Math.min(nextCreditBalance, nextEffectiveFee - nextPaidThisMonth);
        if (autoUsed > 0) {
          nextPaidThisMonth += autoUsed;
          nextCreditBalance -= autoUsed;
          nextCreditHistory.unshift({
            id: `crd-auto-${resolvedKey}-${s.id}`,
            type: 'credit_applied',
            amount: autoUsed,
            monthKey: resolvedKey,
            dateISO: getTodayISO(),
            note: `${formatMonthLabelBn(resolvedKey)} মাসের বেতনে স্বয়ংক্রিয় ক্রেডিট সমন্বয়`,
          });
        }
      }
    }

    return {
      ...s,
      previousDue: s.previousDue + unpaidCurrent,
      paidThisMonth: nextPaidThisMonth,
      creditBalance: nextCreditBalance,
      creditHistory: nextCreditHistory,
    };
  });

  return {
    ...data,
    settings: {
      ...data.settings,
      activeMonthKey: resolvedKey,
      activeMonthLabel: formatMonthLabelBn(resolvedKey) || nextMonthLabel,
    },
    students: nextStudents,
  };
}

function getLocalDateTimeString(now = new Date()): string {
  return getLocalDateTimeISO(now);
}

export interface PeriodFinancialSummary {
  periodKey: string; // YYYY-MM or YYYY
  tuitionIncome: number;
  otherFeeIncome: number;
  extraIncome: number;
  totalIncome: number;
  totalExpense: number;
  teacherSalaryExpense: number;
  totalRefund: number;
  netProfit: number;
  paymentCount: number;
  expenseCount: number;
  incomeCount: number;
  refundCount: number;
}

/**
 * Computes exact financial totals for ANY specific month (past, current, or future)
 * using each transaction's real stored dateISO (YYYY-MM prefix), ensuring months
 * never bleed into one another during navigation or month rollover.
 */
export function computeMonthPeriodSummary(
  data: AppData,
  monthKey: string
): PeriodFinancialSummary {
  let tuitionIncome = 0;
  let otherFeeIncome = 0;
  let paymentCount = 0;

  for (const p of data.payments) {
    if (!isActiveRec(p)) continue;
    if (p.dateISO.slice(0, 7) !== monthKey) continue;
    paymentCount += 1;
    if (p.feeType === 'other') otherFeeIncome += p.amount;
    else tuitionIncome += p.amount;
  }

  let extraIncome = 0;
  let incomeCount = 0;
  for (const inc of data.incomes || []) {
    if (!isActiveRec(inc)) continue;
    if (inc.dateISO.slice(0, 7) !== monthKey) continue;
    incomeCount += 1;
    extraIncome += inc.amount;
  }

  let totalExpense = 0;
  let teacherSalaryExpense = 0;
  let expenseCount = 0;
  for (const exp of data.expenses) {
    if (!isActiveRec(exp)) continue;
    if (exp.dateISO.slice(0, 7) !== monthKey) continue;
    expenseCount += 1;
    totalExpense += exp.amount;
    if (exp.teacherSalaryPaymentId || exp.category === 'শিক্ষক সম্মানী') {
      teacherSalaryExpense += exp.amount;
    }
  }

  let totalRefund = 0;
  let refundCount = 0;
  for (const rf of data.refunds || []) {
    if (!isActiveRec(rf)) continue;
    if (rf.dateISO.slice(0, 7) !== monthKey) continue;
    refundCount += 1;
    totalRefund += rf.amount;
  }

  const totalIncome = tuitionIncome + otherFeeIncome + extraIncome;
  return {
    periodKey: monthKey,
    tuitionIncome,
    otherFeeIncome,
    extraIncome,
    totalIncome,
    totalExpense,
    teacherSalaryExpense,
    totalRefund,
    netProfit: totalIncome - totalExpense - totalRefund,
    paymentCount,
    expenseCount,
    incomeCount,
    refundCount,
  };
}

/**
 * Computes exact financial totals for ANY calendar year (past, current, or future)
 * using each transaction's real stored dateISO (YYYY prefix).
 */
export function computeYearPeriodSummary(
  data: AppData,
  year: number | string
): PeriodFinancialSummary {
  const yearStr = String(year).slice(0, 4);
  let tuitionIncome = 0;
  let otherFeeIncome = 0;
  let paymentCount = 0;

  for (const p of data.payments) {
    if (!isActiveRec(p)) continue;
    if (p.dateISO.slice(0, 4) !== yearStr) continue;
    paymentCount += 1;
    if (p.feeType === 'other') otherFeeIncome += p.amount;
    else tuitionIncome += p.amount;
  }

  let extraIncome = 0;
  let incomeCount = 0;
  for (const inc of data.incomes || []) {
    if (!isActiveRec(inc)) continue;
    if (inc.dateISO.slice(0, 4) !== yearStr) continue;
    incomeCount += 1;
    extraIncome += inc.amount;
  }

  let totalExpense = 0;
  let teacherSalaryExpense = 0;
  let expenseCount = 0;
  for (const exp of data.expenses) {
    if (!isActiveRec(exp)) continue;
    if (exp.dateISO.slice(0, 4) !== yearStr) continue;
    expenseCount += 1;
    totalExpense += exp.amount;
    if (exp.teacherSalaryPaymentId || exp.category === 'শিক্ষক সম্মানী') {
      teacherSalaryExpense += exp.amount;
    }
  }

  let totalRefund = 0;
  let refundCount = 0;
  for (const rf of data.refunds || []) {
    if (!isActiveRec(rf)) continue;
    if (rf.dateISO.slice(0, 4) !== yearStr) continue;
    refundCount += 1;
    totalRefund += rf.amount;
  }

  const totalIncome = tuitionIncome + otherFeeIncome + extraIncome;
  return {
    periodKey: yearStr,
    tuitionIncome,
    otherFeeIncome,
    extraIncome,
    totalIncome,
    totalExpense,
    teacherSalaryExpense,
    totalRefund,
    netProfit: totalIncome - totalExpense - totalRefund,
    paymentCount,
    expenseCount,
    incomeCount,
    refundCount,
  };
}

export interface AutoRolloverResult {
  data: AppData;
  rolledOver: boolean;
  yearRolledOver: boolean;
  monthsAdvanced: number;
  fromMonthLabel?: string;
  toMonthLabel?: string;
}

/**
 * Automatically rolls over monthly tuition counters when the device's local
 * calendar month advances past settings.activeMonthKey, and automatically clears
 * expired monthly / yearly manual reset offsets on new month / new year boundaries.
 * Past payment records are NEVER deleted, so 6-month and yearly reports remain complete.
 */
export function applyAutoMonthlyRolloverIfNeeded(
  data: AppData,
  now = new Date()
): AutoRolloverResult {
  const currentMonthKey = getCurrentMonthKey(now);
  const currentYear = currentMonthKey.slice(0, 4);
  const storedMonthKey =
    data.settings.activeMonthKey && /^\d{4}-\d{2}$/.test(data.settings.activeMonthKey)
      ? data.settings.activeMonthKey
      : parseMonthLabelToKey(data.settings.activeMonthLabel) || currentMonthKey;

  if (storedMonthKey === currentMonthKey) {
    if (data.settings.activeMonthKey !== currentMonthKey) {
      return {
        data: {
          ...data,
          settings: {
            ...data.settings,
            activeMonthKey: currentMonthKey,
            activeMonthLabel: formatMonthLabelBn(currentMonthKey),
          },
        },
        rolledOver: false,
        yearRolledOver: false,
        monthsAdvanced: 0,
      };
    }
    return { data, rolledOver: false, yearRolledOver: false, monthsAdvanced: 0 };
  }

  // If device clock moved backward relative to storedMonthKey, never wipe data
  if (storedMonthKey > currentMonthKey) {
    return { data, rolledOver: false, yearRolledOver: false, monthsAdvanced: 0 };
  }

  const storedYear = storedMonthKey.slice(0, 4);
  const yearRolledOver = currentYear > storedYear;
  const fromMonthLabel = data.settings.activeMonthLabel || formatMonthLabelBn(storedMonthKey);
  let cursor = storedMonthKey;
  let working = data;
  let monthsAdvanced = 0;

  // Step forward month-by-month (safety cap at 24 months)
  while (cursor < currentMonthKey && monthsAdvanced < 24) {
    const nextKey = shiftMonthKey(cursor, 1);
    working = resetMonthlyBillingCycle(working, formatMonthLabelBn(nextKey), nextKey);
    cursor = nextKey;
    monthsAdvanced += 1;
  }

  // Expire monthly (and yearly if new calendar year) manual reset offsets automatically
  const prevResets = working.settings.balanceResets;
  const nextResets: BalanceResetOffsets | undefined = prevResets
    ? {
        ...prevResets,
        monthlyIncomeOffset: undefined,
        monthlyTuitionOffset: undefined,
        monthlyOtherOffset: undefined,
        monthlyResetMonthKey: undefined,
        ...(yearRolledOver
          ? {
              yearlyIncomeOffset: undefined,
              yearlyResetYearKey: undefined,
            }
          : {}),
      }
    : undefined;

  // Ensure settings reflect exact device local month key
  const finalData: AppData = {
    ...working,
    settings: {
      ...working.settings,
      activeMonthKey: currentMonthKey,
      activeMonthLabel: formatMonthLabelBn(currentMonthKey),
      lastAutoRolloverAt: getLocalDateTimeString(now),
      balanceResets: nextResets,
    },
  };

  return {
    data: finalData,
    rolledOver: true,
    yearRolledOver,
    monthsAdvanced,
    fromMonthLabel,
    toMonthLabel: finalData.settings.activeMonthLabel,
  };
}

export type CollectionPeriod = 'all' | 'today' | 'week' | 'month' | 'six_months' | 'year';
export type DueListFilter = 'all' | 'due' | 'partial';

function shiftLocalISODate(dateISO: string, deltaDays: number): string {
  const parts = dateISO.split('-').map((n) => Number(n));
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return dateISO;
  }
  const [y, m, d] = parts;
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  const yy = String(dt.getFullYear());
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function getPaymentsByPeriod(
  payments: PaymentRecord[],
  period: CollectionPeriod,
  referenceDateISO = getTodayISO(),
  includeVoided = false
): PaymentRecord[] {
  const base = includeVoided ? payments : payments.filter(isActiveRec);
  const sorted = [...base].sort((a, b) => b.dateISO.localeCompare(a.dateISO));
  if (period === 'all') return sorted;
  if (period === 'today') {
    return sorted.filter((p) => p.dateISO === referenceDateISO);
  }
  if (period === 'week') {
    // Inclusive 7-day window ending on referenceDateISO using local calendar arithmetic
    const weekStartISO = shiftLocalISODate(referenceDateISO, -6);
    return sorted.filter(
      (p) => p.dateISO >= weekStartISO && p.dateISO <= referenceDateISO
    );
  }
  const refMonth = referenceDateISO.slice(0, 7);
  if (period === 'month') {
    return sorted.filter((p) => p.dateISO.slice(0, 7) === refMonth);
  }
  if (period === 'six_months') {
    const startMonth = shiftMonthKey(refMonth, -5);
    return sorted.filter((p) => {
      const pm = p.dateISO.slice(0, 7);
      return pm >= startMonth && pm <= refMonth;
    });
  }
  const refYear = referenceDateISO.slice(0, 4);
  return sorted.filter((p) => p.dateISO.slice(0, 4) === refYear);
}

export interface PaymentSummaryStats {
  count: number;
  uniquePayers: number;
  tuitionTotal: number;
  otherTotal: number;
  totalAmount: number;
}

export function summarizePayments(payments: PaymentRecord[]): PaymentSummaryStats {
  const payerKeys = new Set<string>();
  let tuitionTotal = 0;
  let otherTotal = 0;

  for (const p of payments) {
    payerKeys.add(p.studentId || p.studentNameSnapshot);
    if (p.feeType === 'tuition') {
      tuitionTotal += p.amount;
    } else {
      otherTotal += p.amount;
    }
  }

  return {
    count: payments.length,
    uniquePayers: payerKeys.size,
    tuitionTotal,
    otherTotal,
    totalAmount: tuitionTotal + otherTotal,
  };
}

export function computeMonthlyIncomeBreakdown(
  payments: PaymentRecord[],
  monthsCount = 6,
  referenceDateISO = getTodayISO(),
  incomes: IncomeRecord[] = []
): MonthlyIncomePoint[] {
  const refMonth = referenceDateISO.slice(0, 7);
  const points: MonthlyIncomePoint[] = [];

  for (let offset = -(monthsCount - 1); offset <= 0; offset += 1) {
    const monthKey = shiftMonthKey(refMonth, offset);
    let tuitionIncome = 0;
    let otherIncome = 0;
    let extraIncome = 0;
    let count = 0;
    for (const p of payments) {
      if (!isActiveRec(p) || p.dateISO.slice(0, 7) !== monthKey) continue;
      count += 1;
      if (p.feeType === 'tuition') tuitionIncome += p.amount;
      else otherIncome += p.amount;
    }
    for (const inc of incomes) {
      if (!isActiveRec(inc) || inc.dateISO.slice(0, 7) !== monthKey) continue;
      count += 1;
      extraIncome += inc.amount;
    }
    points.push({
      monthKey,
      label: formatMonthLabelBn(monthKey),
      tuitionIncome,
      otherIncome,
      extraIncome,
      totalIncome: tuitionIncome + otherIncome + extraIncome,
      count,
    });
  }

  return points.reverse(); // newest month first for clean mobile reading
}

export function resolvePaymentMonthKey(payment: PaymentRecord): string {
  if (payment.forMonthKey && /^\d{4}-\d{2}$/.test(payment.forMonthKey)) {
    return payment.forMonthKey;
  }
  const parsed = parseMonthLabelToKey(payment.monthLabel);
  if (parsed) return parsed;
  return payment.dateISO.slice(0, 7);
}

/**
 * Computes month-by-month tuition payment status for a single student:
 * - how many months paid (including advance months)
 * - how many elapsed months remain due or partially paid
 * - total collected all-time (tuition + other fees) & total due now
 */
export function computeStudentMonthlyTracking(
  data: AppData,
  student: Student,
  referenceMonthKey?: string
): StudentMonthlyTracking {
  const currentMonthKey =
    referenceMonthKey ||
    data.settings.activeMonthKey ||
    parseMonthLabelToKey(data.settings.activeMonthLabel) ||
    getCurrentMonthKey();

  const joinedKey =
    student.joinedDate && /^\d{4}-\d{2}/.test(student.joinedDate)
      ? student.joinedDate.slice(0, 7)
      : currentMonthKey;

  const studentPayments = data.payments.filter(
    (p) => p.studentId === student.id && isActiveRec(p)
  );
  const tuitionPaidByMonth = new Map<string, number>();
  let totalTuitionCollected = 0;
  let totalOtherCollected = 0;
  let earliestPaidKey = joinedKey;
  let latestAdvanceKey = currentMonthKey;

  for (const p of studentPayments) {
    if (p.feeType === 'tuition') {
      totalTuitionCollected += p.amount;
      if (p.monthAllocations && p.monthAllocations.length > 0) {
        for (const alloc of p.monthAllocations) {
          tuitionPaidByMonth.set(
            alloc.monthKey,
            (tuitionPaidByMonth.get(alloc.monthKey) || 0) + alloc.amount
          );
          if (alloc.monthKey < earliestPaidKey) earliestPaidKey = alloc.monthKey;
          if (alloc.monthKey > latestAdvanceKey) latestAdvanceKey = alloc.monthKey;
        }
      } else {
        const mKey = resolvePaymentMonthKey(p);
        const netForMonth = Math.max(0, p.amount - (p.creditAdded || 0));
        tuitionPaidByMonth.set(mKey, (tuitionPaidByMonth.get(mKey) || 0) + netForMonth);
        if (mKey < earliestPaidKey) earliestPaidKey = mKey;
        if (mKey > latestAdvanceKey) latestAdvanceKey = mKey;
      }
    } else {
      totalOtherCollected += p.amount;
    }
  }

  const startMonthKey = earliestPaidKey <= currentMonthKey ? earliestPaidKey : currentMonthKey;
  const months: StudentMonthEntry[] = [];

  let cursor = startMonthKey;
  let guard = 0;
  let totalMonthsElapsed = 0;
  let paidMonthsCount = 0;
  let partialMonthsCount = 0;
  let dueMonthsCount = 0;
  let advanceMonthsCount = 0;

  while (cursor <= latestAdvanceKey && guard < 36) {
    const isCurrent = cursor === currentMonthKey;
    const isAdvance = cursor > currentMonthKey;
    let paid = tuitionPaidByMonth.get(cursor) || 0;
    const creditApplied = (student.creditHistory || [])
      .filter((c) => c.type === 'credit_applied' && c.monthKey === cursor)
      .reduce((sum, c) => sum + Math.max(0, c.amount), 0);

    // Fallback for current month if legacy data recorded paidThisMonth directly
    if (isCurrent && student.paidThisMonth > paid + creditApplied) {
      paid = student.paidThisMonth - creditApplied;
    }

    const totalCovered = paid + creditApplied;
    const isWaived = Boolean(
      student.tuitionWaivedThroughMonthKey &&
        cursor <= student.tuitionWaivedThroughMonthKey &&
        totalCovered === 0
    );
    const baseExpected = calcBaseFeeForMonth(student, cursor);
    const expected = Math.max(
      0,
      baseExpected - calcDiscountForFee(baseExpected, student.feeDiscount, cursor)
    );
    const due = isWaived ? 0 : Math.max(0, expected - totalCovered);
    const status: PaymentStatus =
      isWaived || expected === 0 || totalCovered >= expected
        ? 'paid'
        : totalCovered > 0
          ? 'partial'
          : 'due';

    if (!isAdvance) {
      if (!isWaived) {
        totalMonthsElapsed += 1;
        if (status === 'paid') paidMonthsCount += 1;
        else if (status === 'partial') {
          partialMonthsCount += 1;
          dueMonthsCount += 1;
        } else {
          dueMonthsCount += 1;
        }
      }
    } else if (totalCovered > 0) {
      advanceMonthsCount += 1;
      if (status === 'paid') paidMonthsCount += 1;
    }

    // Include elapsed non-waived months, plus future advance months only if money/credit applied
    if ((!isAdvance && !isWaived) || totalCovered > 0) {
      months.push({
        monthKey: cursor,
        label: formatMonthLabelBn(cursor),
        expected,
        paid,
        creditApplied,
        due,
        status,
        isCurrent,
        isAdvance,
      });
    }

    cursor = shiftMonthKey(cursor, 1);
    guard += 1;
  }

  const ledger = computeStudentLedgerSummary(data, student);

  return {
    startMonthKey,
    currentMonthKey,
    totalMonthsElapsed,
    paidMonthsCount,
    partialMonthsCount,
    dueMonthsCount,
    advanceMonthsCount,
    totalTuitionCollected,
    totalOtherCollected,
    totalCollectedAllTime: totalTuitionCollected + totalOtherCollected,
    totalDueAll: ledger.totalDueAll,
    months: months.reverse(), // newest month first
  };
}

export function getDueStudentsByFilter(
  data: AppData,
  filter: DueListFilter
): Student[] {
  const activeMonthKey =
    data.settings.activeMonthKey ||
    parseMonthLabelToKey(data.settings.activeMonthLabel) ||
    getCurrentMonthKey();
  return data.students
    .filter((s) => {
      if (!s.active) return false;
      const due = getStudentDue(s, data.otherFeeItems, activeMonthKey);
      if (due <= 0) return false;
      if (filter === 'all') return true;
      return getStudentStatus(s, data.otherFeeItems, activeMonthKey) === filter;
    })
    .sort(
      (a, b) =>
        getStudentDue(b, data.otherFeeItems, activeMonthKey) -
        getStudentDue(a, data.otherFeeItems, activeMonthKey)
    );
}

/**
 * Clears all income/collection payments and expenses, resetting net cash,
 * daily/monthly/6-month/yearly income and total collected to 0.
 * Keeps classes, batches, students, and fee definitions.
 */
export function clearCollectionsAndExpenses(data: AppData): AppData {
  return {
    ...data,
    settings: {
      ...data.settings,
      balanceResets: undefined,
    },
    payments: [],
    incomes: [],
    expenses: [],
    teacherSalaries: [],
    refunds: [],
    students: data.students.map((s) => ({
      ...s,
      paidThisMonth: 0,
    })),
    otherFeeItems: data.otherFeeItems.map((item) => ({
      ...item,
      paidByStudent: {},
    })),
  };
}

/**
 * Clears all outstanding dues (previous tuition due, current month tuition due,
 * and unpaid other fee balances) while keeping collected payment/expense history.
 * Future months resume normal monthly tuition billing automatically.
 */
export function clearAllDues(data: AppData): AppData {
  const activeMonthKey =
    data.settings.activeMonthKey ||
    parseMonthLabelToKey(data.settings.activeMonthLabel) ||
    getCurrentMonthKey();

  const nextOtherFeeItems: OtherFeeItem[] = data.otherFeeItems
    .map((item) => {
      const paidStudentIds = item.studentIds.filter(
        (id) => (item.paidByStudent[id] || 0) > 0
      );
      if (paidStudentIds.length === 0) return null;
      const adjustedAmount = Math.min(
        item.amount,
        ...paidStudentIds.map((id) => item.paidByStudent[id] || 0)
      );
      return {
        ...item,
        amount: adjustedAmount,
        studentIds: paidStudentIds,
      };
    })
    .filter((item): item is OtherFeeItem => item !== null);

  return {
    ...data,
    students: data.students.map((s) => ({
      ...s,
      previousDue: 0,
      tuitionWaivedThroughMonthKey: activeMonthKey,
    })),
    otherFeeItems: nextOtherFeeItems,
  };
}

/**
 * Clears ALL financial records and balances (net cash, monthly/6-month/yearly income,
 * all payments/collections, expenses, other fees, and all student dues -> 0)
 * while keeping classes, batches, students, and center settings intact.
 */
export function clearAllFinancials(data: AppData): AppData {
  const activeMonthKey =
    data.settings.activeMonthKey ||
    parseMonthLabelToKey(data.settings.activeMonthLabel) ||
    getCurrentMonthKey();

  return {
    ...data,
    settings: {
      ...data.settings,
      balanceResets: undefined,
    },
    payments: [],
    incomes: [],
    expenses: [],
    teacherSalaries: [],
    refunds: [],
    otherFeeItems: [],
    students: data.students.map((s) => ({
      ...s,
      previousDue: 0,
      paidThisMonth: 0,
      tuitionWaivedThroughMonthKey: activeMonthKey,
    })),
  };
}

/**
 * Non-destructively resets ONLY the current month's displayed income counters to 0.
 * Payment receipts remain intact for 6-month/yearly reports and student ledgers.
 * Offset automatically expires at the start of the next local calendar month.
 */
export function resetMonthlyIncomeCounter(
  data: AppData,
  referenceDateISO = getTodayISO()
): AppData {
  const refMonth = referenceDateISO.slice(0, 7);
  let monthlyIncome = 0;
  let monthlyTuition = 0;
  let monthlyOther = 0;
  for (const p of data.payments) {
    if (!isActiveRec(p) || p.dateISO.slice(0, 7) !== refMonth) continue;
    monthlyIncome += p.amount;
    if (p.feeType === 'tuition') monthlyTuition += p.amount;
    else monthlyOther += p.amount;
  }
  for (const inc of data.incomes || []) {
    if (!isActiveRec(inc) || inc.dateISO.slice(0, 7) !== refMonth) continue;
    monthlyIncome += inc.amount;
  }

  return {
    ...data,
    settings: {
      ...data.settings,
      balanceResets: {
        ...data.settings.balanceResets,
        monthlyIncomeOffset: monthlyIncome,
        monthlyTuitionOffset: monthlyTuition,
        monthlyOtherOffset: monthlyOther,
        monthlyResetMonthKey: refMonth,
        lastMonthlyResetAt: getLocalDateTimeString(new Date()),
      },
    },
  };
}

/**
 * Non-destructively resets ONLY the current year's displayed income counter to 0.
 * Payment receipts remain intact; offset automatically expires on Jan 1 next year.
 */
export function resetYearlyIncomeCounter(
  data: AppData,
  referenceDateISO = getTodayISO()
): AppData {
  const refYear = referenceDateISO.slice(0, 4);
  const paymentYear = data.payments
    .filter((p) => isActiveRec(p) && p.dateISO.slice(0, 4) === refYear)
    .reduce((sum, p) => sum + p.amount, 0);
  const extraYear = (data.incomes || [])
    .filter((i) => isActiveRec(i) && i.dateISO.slice(0, 4) === refYear)
    .reduce((sum, i) => sum + i.amount, 0);
  const yearlyIncome = paymentYear + extraYear;

  return {
    ...data,
    settings: {
      ...data.settings,
      balanceResets: {
        ...data.settings.balanceResets,
        yearlyIncomeOffset: yearlyIncome,
        yearlyResetYearKey: refYear,
        lastYearlyResetAt: getLocalDateTimeString(new Date()),
      },
    },
  };
}

/**
 * Non-destructively resets ONLY the displayed all-time total income (totalCollected) to 0.
 * Past payment receipts and student ledgers remain completely intact.
 */
export function resetTotalIncomeCounter(data: AppData): AppData {
  let tuitionCollected = 0;
  let otherFeeCollected = 0;
  for (const p of data.payments) {
    if (!isActiveRec(p)) continue;
    if (p.feeType === 'tuition') tuitionCollected += p.amount;
    else otherFeeCollected += p.amount;
  }
  const extraTotal = (data.incomes || [])
    .filter(isActiveRec)
    .reduce((sum, i) => sum + i.amount, 0);

  return {
    ...data,
    settings: {
      ...data.settings,
      balanceResets: {
        ...data.settings.balanceResets,
        totalIncomeOffset: tuitionCollected + otherFeeCollected + extraTotal,
        totalTuitionOffset: tuitionCollected,
        totalOtherOffset: otherFeeCollected,
        lastTotalResetAt: getLocalDateTimeString(new Date()),
      },
    },
  };
}

/**
 * Non-destructively resets ONLY the displayed net cash / net profit (netBalance) to 0.
 * Future collections increase and expenses/refunds decrease it normally from 0.
 */
export function resetNetBalanceCounter(data: AppData): AppData {
  const rawCollected = data.payments
    .filter(isActiveRec)
    .reduce((sum, p) => sum + p.amount, 0);
  const rawExtra = (data.incomes || [])
    .filter(isActiveRec)
    .reduce((sum, i) => sum + i.amount, 0);
  const rawExpense = data.expenses
    .filter(isActiveRec)
    .reduce((sum, e) => sum + e.amount, 0);
  const rawRefunds = (data.refunds || [])
    .filter(isActiveRec)
    .reduce((sum, r) => sum + r.amount, 0);
  const rawNet = rawCollected + rawExtra - rawExpense - rawRefunds;

  return {
    ...data,
    settings: {
      ...data.settings,
      balanceResets: {
        ...data.settings.balanceResets,
        netBalanceOffset: rawNet,
        lastNetResetAt: getLocalDateTimeString(new Date()),
      },
    },
  };
}

/**
 * Factory resets all app data (classes, batches, students, attendance, payments,
 * expenses, other fees) while preserving center profile branding & SMS template.
 */
export function resetAllAppData(data: AppData, now = new Date()): AppData {
  const empty = createEmptyAppData(now);
  return {
    ...empty,
    settings: {
      ...empty.settings,
      centerName: data.settings.centerName,
      directorName: data.settings.directorName,
      phone: data.settings.phone,
      address: data.settings.address,
      receiptNote: data.settings.receiptNote,
      smsTemplate: data.settings.smsTemplate,
      logoDataUrl: data.settings.logoDataUrl,
    },
  };
}



