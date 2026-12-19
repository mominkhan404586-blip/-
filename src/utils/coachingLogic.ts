import {
  AVATAR_TONES,
  CURRENT_DATA_VERSION,
  DEFAULT_SMS_TEMPLATE,
  formatMonthLabelBn,
  getCurrentMonthKey,
  parseMonthLabelToKey,
  shiftMonthKey,
} from '../data/coachingData';
import type {
  AppData,
  AssignScope,
  Batch,
  BatchSummary,
  ClassSummary,
  CoachingClass,
  DashboardSummary,
  ExpenseCategory,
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
  Student,
  StudentLedgerSummary,
  StudentMonthEntry,
  StudentMonthlyTracking,
  StudentOtherFeeDue,
} from '../types';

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
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDateBn(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  const year = parts[0];
  const monthIdx = Number(parts[1]) - 1;
  const day = parts[2];
  const monthName = BN_MONTHS[monthIdx] || parts[1];
  return `${day} ${monthName} ${year}`;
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

export function getBatchName(batches: Batch[], batchId: string): string {
  return batches.find((b) => b.id === batchId)?.name || 'নির্ধারিত নয়';
}

export function getClassName(classes: CoachingClass[], classId: string, fallback = 'নির্ধারিত নয়'): string {
  return classes.find((c) => c.id === classId)?.name || fallback;
}

export function getStudentTuitionDue(student: Student): number {
  const currentDue = Math.max(0, student.monthlyFee - student.paidThisMonth);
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
  otherFeeItems: OtherFeeItem[] = []
): number {
  return (
    getStudentTuitionDue(student) +
    getStudentOtherFeeDue(student.id, otherFeeItems)
  );
}

export function getStudentStatus(
  student: Student,
  otherFeeItems: OtherFeeItem[] = []
): PaymentStatus {
  const totalDue = getStudentDue(student, otherFeeItems);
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
  const previousTuitionDue = Math.max(0, student.previousDue);
  const currentMonthTuitionPaid = Math.max(0, student.paidThisMonth);
  const currentMonthTuitionDue = Math.max(0, student.monthlyFee - currentMonthTuitionPaid);
  const totalTuitionDue = previousTuitionDue + currentMonthTuitionDue;

  const totalTuitionPaid = data.payments
    .filter((p) => p.studentId === student.id && p.feeType === 'tuition')
    .reduce((sum, p) => sum + p.amount, 0);

  const otherFeeDetails = getStudentOtherFeeDetails(student.id, data.otherFeeItems);
  const otherFeesAssignedTotal = otherFeeDetails.reduce((s, d) => s + d.totalAmount, 0);
  const otherFeesDue = otherFeeDetails.reduce((s, d) => s + d.dueAmount, 0);
  const otherFeesPaid = data.payments
    .filter((p) => p.studentId === student.id && p.feeType === 'other')
    .reduce((sum, p) => sum + p.amount, 0);

  const totalPaidAll = totalTuitionPaid + otherFeesPaid;
  const totalDueAll = totalTuitionDue + otherFeesDue;

  return {
    monthlyFee: student.monthlyFee,
    previousTuitionDue,
    currentMonthTuitionPaid,
    currentMonthTuitionDue,
    totalTuitionDue,
    totalTuitionPaid,
    otherFeesAssignedTotal,
    otherFeesPaid,
    otherFeesDue,
    totalPaidAll,
    totalDueAll,
    otherFeeDetails,
    status: getStudentStatus(student, data.otherFeeItems),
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

  for (const s of activeStudents) {
    monthlyExpectedTuition += s.monthlyFee;
    tuitionDueTotal += getStudentTuitionDue(s);
    otherFeeDueTotal += getStudentOtherFeeDue(s.id, data.otherFeeItems);
    const status = getStudentStatus(s, data.otherFeeItems);
    if (status === 'paid') paidCount += 1;
    else if (status === 'partial') partialCount += 1;
    else dueCount += 1;
  }

  let tuitionCollected = 0;
  let otherFeeCollected = 0;
  let dailyIncome = 0;
  let monthlyIncome = 0;
  let monthlyTuitionIncome = 0;
  let monthlyOtherIncome = 0;
  let sixMonthIncome = 0;
  let yearlyIncome = 0;

  const refYear = referenceDateISO.slice(0, 4);
  const refMonth = referenceDateISO.slice(0, 7);
  const sixMonthStartKey = shiftMonthKey(refMonth, -5);

  for (const p of data.payments) {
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

  const totalCollected = tuitionCollected + otherFeeCollected;
  const totalExpense = data.expenses.reduce((sum, e) => sum + e.amount, 0);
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
    inactiveStudents,
    totalClasses: data.classes.length,
    activeBatches: data.batches.length,
    monthlyExpectedTuition,
    tuitionCollected,
    otherFeeCollected,
    totalCollected,
    dailyIncome,
    monthlyIncome,
    monthlyTuitionIncome,
    monthlyOtherIncome,
    sixMonthIncome,
    sixMonthPotentialIncome: monthlyExpectedTuition * 6,
    yearlyIncome,
    yearlyPotentialIncome: monthlyExpectedTuition * 12,
    totalExpense,
    netBalance: totalCollected - totalExpense,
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
  return data.batches.map((batch) => {
    const members = data.students.filter((s) => s.active && s.batchId === batch.id);
    const expected = members.reduce((sum, s) => sum + s.monthlyFee, 0);
    const collected = members.reduce(
      (sum, s) => sum + Math.min(s.monthlyFee, s.paidThisMonth),
      0
    );
    const tuitionDue = members.reduce((sum, s) => sum + getStudentTuitionDue(s), 0);
    const otherFeeDue = members.reduce(
      (sum, s) => sum + getStudentOtherFeeDue(s.id, data.otherFeeItems),
      0
    );
    const dueStudents = members.filter(
      (s) => getStudentDue(s, data.otherFeeItems) > 0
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
  return data.classes.map((cls) => {
    const classBatches = data.batches.filter((b) => b.classId === cls.id);
    const members = data.students.filter((s) => s.active && s.classId === cls.id);
    const expected = members.reduce((sum, s) => sum + s.monthlyFee, 0);
    const collected = members.reduce(
      (sum, s) => sum + Math.min(s.monthlyFee, s.paidThisMonth),
      0
    );
    const tuitionDue = members.reduce((sum, s) => sum + getStudentTuitionDue(s), 0);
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
  activeFilter: 'active' | 'inactive' | 'all' = 'active'
): Student[] {
  const q = query.trim().toLowerCase();
  return students.filter((s) => {
    if (activeFilter === 'active' && !s.active) return false;
    if (activeFilter === 'inactive' && s.active) return false;
    if (
      statusFilter !== 'all' &&
      getStudentStatus(s, otherFeeItems) !== statusFilter
    ) {
      return false;
    }
    if (batchFilter !== 'all' && s.batchId !== batchFilter) return false;
    if (!q) return true;
    const batchName = getBatchName(batches, s.batchId).toLowerCase();
    return (
      s.name.toLowerCase().includes(q) ||
      s.className.toLowerCase().includes(q) ||
      s.phone.toLowerCase().includes(q) ||
      (s.studentPhone || '').toLowerCase().includes(q) ||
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

  const activeMonthKey =
    data.settings.activeMonthKey ||
    parseMonthLabelToKey(data.settings.activeMonthLabel) ||
    input.dateISO.slice(0, 7) ||
    getCurrentMonthKey();

  const resolvedMonthKey =
    input.forMonthKey ||
    parseMonthLabelToKey(input.monthLabel) ||
    activeMonthKey;
  const resolvedMonthLabel =
    input.forMonthKey || parseMonthLabelToKey(input.monthLabel)
      ? formatMonthLabelBn(resolvedMonthKey)
      : input.monthLabel;

  const amount = validation.parsedAmount;
  let appliedToPreviousDue = 0;
  let appliedToCurrentMonth = 0;
  let categoryLabel = 'মাসিক বেতন';

  let nextStudents = data.students;
  let nextOtherFeeItems = data.otherFeeItems;

  if (input.feeType === 'tuition') {
    let nextPrevDue = student.previousDue;
    let nextPaidThisMonth = student.paidThisMonth;

    if (resolvedMonthKey < activeMonthKey) {
      // Past-month payment settles previous due without altering current month's paid amount
      appliedToPreviousDue = Math.min(nextPrevDue, amount);
      nextPrevDue -= appliedToPreviousDue;
      appliedToCurrentMonth = 0;
    } else if (resolvedMonthKey > activeMonthKey) {
      // Advance payment for a future month is preserved in payment history & month tracking
      appliedToPreviousDue = 0;
      appliedToCurrentMonth = 0;
    } else {
      // Current month: settle previousDue first, then credit current month paidThisMonth
      let remaining = amount;
      if (nextPrevDue > 0) {
        appliedToPreviousDue = Math.min(nextPrevDue, remaining);
        nextPrevDue -= appliedToPreviousDue;
        remaining -= appliedToPreviousDue;
      }
      appliedToCurrentMonth = remaining;
      nextPaidThisMonth += remaining;
    }

    nextStudents = data.students.map((s) =>
      s.id === student.id
        ? {
            ...s,
            previousDue: nextPrevDue,
            paidThisMonth: nextPaidThisMonth,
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

  const seq = String(data.payments.length + 1).padStart(2, '0');
  const yymm = input.dateISO.slice(2, 7).replace('-', '') || '2612';
  const receipt: PaymentRecord = {
    id: `pay-${Date.now()}-${seq}`,
    studentId: student.id,
    studentNameSnapshot: student.name,
    amount,
    dateISO: input.dateISO,
    dateLabel: formatDateBn(input.dateISO),
    monthLabel: resolvedMonthLabel,
    forMonthKey: resolvedMonthKey,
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
    classId: string;
    className: string;
    batchId: string;
    monthlyFee: number;
    previousDue: number;
    studentPhone?: string;
    guardianName: string;
    guardianRelation: string;
    phone: string;
    address?: string;
    joinedDate?: string;
  }
): AppData {
  const joined = payload.joinedDate?.trim() || getTodayISO();
  const fee = Math.max(0, Math.round(payload.monthlyFee));
  const newStudent: Student = {
    id: `st-${Date.now()}`,
    name: payload.name.trim(),
    initials: getInitials(payload.name),
    classId: payload.classId,
    className: payload.className.trim(),
    batchId: payload.batchId,
    monthlyFee: fee,
    paidThisMonth: 0,
    previousDue: Math.max(0, Math.round(payload.previousDue)),
    studentPhone: payload.studentPhone?.trim() || undefined,
    guardianName: payload.guardianName.trim(),
    guardianRelation: payload.guardianRelation.trim() || 'বাবা',
    phone: payload.phone.trim(),
    address: payload.address?.trim() || undefined,
    joinedDate: joined,
    avatarTone: AVATAR_TONES[data.students.length % AVATAR_TONES.length],
    active: true,
    feeHistory: [
      {
        id: `fh-${Date.now()}`,
        dateISO: joined,
        oldFee: 0,
        newFee: fee,
        reason: 'ভর্তির সময় নির্ধারিত',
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
      | 'classId'
      | 'className'
      | 'batchId'
      | 'monthlyFee'
      | 'previousDue'
      | 'studentPhone'
      | 'guardianName'
      | 'guardianRelation'
      | 'phone'
      | 'address'
      | 'joinedDate'
    >
  >,
  feeChangeReason?: string
): AppData {
  return {
    ...data,
    students: data.students.map((s) => {
      if (s.id !== studentId) return s;
      const nextFee =
        updates.monthlyFee !== undefined
          ? Math.max(0, Math.round(updates.monthlyFee))
          : s.monthlyFee;
      const feeChanged = nextFee !== s.monthlyFee;
      const nextHistory = feeChanged
        ? [
            {
              id: `fh-${Date.now()}`,
              dateISO: getTodayISO(),
              oldFee: s.monthlyFee,
              newFee: nextFee,
              reason: feeChangeReason || 'প্রোফাইল থেকে বেতন পরিবর্তন',
            },
            ...(s.feeHistory || []),
          ]
        : s.feeHistory || [];

      return {
        ...s,
        ...updates,
        monthlyFee: nextFee,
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

export function transferStudentBatch(
  data: AppData,
  studentId: string,
  targetBatchId: string,
  updateFeeToBatchDefault: boolean
): AppData {
  const targetBatch = data.batches.find((b) => b.id === targetBatchId);
  if (!targetBatch) return data;

  return {
    ...data,
    students: data.students.map((s) => {
      if (s.id !== studentId) return s;
      const nextFee = updateFeeToBatchDefault ? targetBatch.monthlyFee : s.monthlyFee;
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
        batchId: targetBatch.id,
        classId: targetBatch.classId,
        className: targetBatch.className,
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
      .filter((s) => s.batchId === payload.targetId)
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
  const batchName = getBatchName(data.batches, student.batchId);
  const template = data.settings.smsTemplate?.trim() || DEFAULT_SMS_TEMPLATE;

  return template
    .replaceAll('{guardianName}', student.guardianName)
    .replaceAll('{studentName}', student.name)
    .replaceAll('{className}', student.className)
    .replaceAll('{batchName}', batchName)
    .replaceAll('{centerName}', data.settings.centerName)
    .replaceAll('{month}', data.settings.activeMonthLabel)
    .replaceAll('{previousDue}', formatCurrency(ledger.previousTuitionDue))
    .replaceAll('{currentTuitionDue}', formatCurrency(ledger.currentMonthTuitionDue))
    .replaceAll('{otherFeeDue}', formatCurrency(ledger.otherFeesDue))
    .replaceAll('{totalDue}', formatCurrency(ledger.totalDueAll))
    .replaceAll('{phone}', data.settings.phone);
}

export function buildNotifications(data: AppData): NotificationItem[] {
  const items: NotificationItem[] = [];
  const activeStudents = data.students.filter((s) => s.active);

  for (const s of activeStudents) {
    const batchName = getBatchName(data.batches, s.batchId);
    const currentDue = Math.max(0, s.monthlyFee - s.paidThisMonth);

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
        title: `${data.settings.activeMonthLabel} মাসের বেতন বাকি`,
        subtitle: `${s.className} · ${batchName}`,
        amount: currentDue,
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
        otherFeeId: fee.id,
      });
    }
  }

  return items;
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
      getBatchName(data.batches, s.batchId),
      s.joinedDate,
      s.studentPhone || '',
      `${s.guardianName} (${s.guardianRelation})`,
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
    'তারিখ',
    'শিক্ষার্থীর নাম',
    'লেজার ধরন',
    'খাত / ফি বিবরণ',
    'মাস',
    'পরিমাণ (৳)',
    'মাধ্যম',
    'প্রোভাইডার',
    'Transaction ID',
    'নোট / রেফারেন্স',
  ];
  const rows = data.payments.map((p) => [
    p.receiptNo,
    p.dateISO,
    p.studentNameSnapshot,
    p.feeType === 'tuition' ? 'মাসিক বেতন' : 'অন্যান্য ফি',
    p.categoryLabel,
    p.monthLabel,
    p.amount,
    p.method === 'cash' ? 'Cash' : 'Mobile Banking',
    p.mobileProvider || '',
    p.transactionId || '',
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
      lastAutoRolloverAt:
        typeof rawSettings.lastAutoRolloverAt === 'string'
          ? rawSettings.lastAutoRolloverAt
          : undefined,
      receiptNote: String(rawSettings.receiptNote || ''),
      smsTemplate:
        typeof rawSettings.smsTemplate === 'string' && rawSettings.smsTemplate.trim()
          ? rawSettings.smsTemplate
          : DEFAULT_SMS_TEMPLATE,
      logoDataUrl:
        typeof rawSettings.logoDataUrl === 'string' ? rawSettings.logoDataUrl : undefined,
      lastBackupAt:
        typeof rawSettings.lastBackupAt === 'string' ? rawSettings.lastBackupAt : undefined,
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
        time: String(b.time || ''),
        room: String(b.room || ''),
        monthlyFee: Number(b.monthlyFee) || 0,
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
        const bId = String(s.batchId || batches[0]?.id || '');
        const cls = findBatchClass(bId, String(s.className || ''));
        return {
          id: String(s.id),
          name: String(s.name || ''),
          initials: String(s.initials || getInitials(String(s.name || ''))),
          classId: typeof s.classId === 'string' ? s.classId : cls.classId,
          className: String(s.className || cls.className),
          batchId: bId,
          monthlyFee: Number(s.monthlyFee) || 0,
          paidThisMonth: Number(s.paidThisMonth) || 0,
          previousDue: Number(s.previousDue) || 0,
          studentPhone: typeof s.studentPhone === 'string' ? s.studentPhone : undefined,
          guardianName: String(s.guardianName || ''),
          guardianRelation: String(s.guardianRelation || 'বাবা'),
          phone: String(s.phone || ''),
          address: typeof s.address === 'string' ? s.address : undefined,
          joinedDate: String(s.joinedDate || getTodayISO()),
          avatarTone: String(s.avatarTone || AVATAR_TONES[0]),
          active: typeof s.active === 'boolean' ? s.active : true,
          feeHistory: Array.isArray(s.feeHistory) ? s.feeHistory : [],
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
          studentId: String(p.studentId || ''),
          studentNameSnapshot: String(p.studentNameSnapshot || ''),
          amount: Number(p.amount) || 0,
          dateISO: String(p.dateISO || getTodayISO()),
          dateLabel: String(p.dateLabel || formatDateBn(String(p.dateISO || getTodayISO()))),
          monthLabel: String(p.monthLabel || settings.activeMonthLabel),
          forMonthKey:
            typeof p.forMonthKey === 'string' && /^\d{4}-\d{2}$/.test(p.forMonthKey)
              ? p.forMonthKey
              : parseMonthLabelToKey(String(p.monthLabel || '')) ||
                String(p.dateISO || getTodayISO()).slice(0, 7),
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
      };
    });

    const otherFeeItems: OtherFeeItem[] = Array.isArray(parsed.otherFeeItems)
      ? (parsed.otherFeeItems as OtherFeeItem[])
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
        expenses,
        attendance: Array.isArray(parsed.attendance) ? parsed.attendance : [],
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

  const nextStudents = data.students.map((s) => {
    if (!s.active) return s;
    const unpaidCurrent = Math.max(0, s.monthlyFee - s.paidThisMonth);
    const advanceForNext = data.payments
      .filter((p) => {
        if (p.studentId !== s.id || p.feeType !== 'tuition') return false;
        const pKey = p.forMonthKey || parseMonthLabelToKey(p.monthLabel);
        return pKey === resolvedKey;
      })
      .reduce((sum, p) => sum + p.amount, 0);
    return {
      ...s,
      previousDue: s.previousDue + unpaidCurrent,
      paidThisMonth: advanceForNext,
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
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  return `${y}-${m}-${d}T${hh}:${mm}:${ss}`;
}

export interface AutoRolloverResult {
  data: AppData;
  rolledOver: boolean;
  monthsAdvanced: number;
  fromMonthLabel?: string;
  toMonthLabel?: string;
}

/**
 * Automatically rolls over monthly tuition counters when the device's local
 * calendar month advances past settings.activeMonthKey.
 * Past payment records are NEVER deleted, so 6-month and yearly reports remain complete.
 */
export function applyAutoMonthlyRolloverIfNeeded(
  data: AppData,
  now = new Date()
): AutoRolloverResult {
  const currentMonthKey = getCurrentMonthKey(now);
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
        monthsAdvanced: 0,
      };
    }
    return { data, rolledOver: false, monthsAdvanced: 0 };
  }

  // If device clock moved backward relative to storedMonthKey, never wipe data
  if (storedMonthKey > currentMonthKey) {
    return { data, rolledOver: false, monthsAdvanced: 0 };
  }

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

  // Ensure settings reflect exact device local month key
  const finalData: AppData = {
    ...working,
    settings: {
      ...working.settings,
      activeMonthKey: currentMonthKey,
      activeMonthLabel: formatMonthLabelBn(currentMonthKey),
      lastAutoRolloverAt: getLocalDateTimeString(now),
    },
  };

  return {
    data: finalData,
    rolledOver: true,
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
  referenceDateISO = getTodayISO()
): PaymentRecord[] {
  const sorted = [...payments].sort((a, b) => b.dateISO.localeCompare(a.dateISO));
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
  referenceDateISO = getTodayISO()
): MonthlyIncomePoint[] {
  const refMonth = referenceDateISO.slice(0, 7);
  const points: MonthlyIncomePoint[] = [];

  for (let offset = -(monthsCount - 1); offset <= 0; offset += 1) {
    const monthKey = shiftMonthKey(refMonth, offset);
    let tuitionIncome = 0;
    let otherIncome = 0;
    let count = 0;
    for (const p of payments) {
      if (p.dateISO.slice(0, 7) !== monthKey) continue;
      count += 1;
      if (p.feeType === 'tuition') tuitionIncome += p.amount;
      else otherIncome += p.amount;
    }
    points.push({
      monthKey,
      label: formatMonthLabelBn(monthKey),
      tuitionIncome,
      otherIncome,
      totalIncome: tuitionIncome + otherIncome,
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

  const studentPayments = data.payments.filter((p) => p.studentId === student.id);
  const tuitionPaidByMonth = new Map<string, number>();
  let totalTuitionCollected = 0;
  let totalOtherCollected = 0;
  let earliestPaidKey = joinedKey;
  let latestAdvanceKey = currentMonthKey;

  for (const p of studentPayments) {
    if (p.feeType === 'tuition') {
      totalTuitionCollected += p.amount;
      const mKey = resolvePaymentMonthKey(p);
      tuitionPaidByMonth.set(mKey, (tuitionPaidByMonth.get(mKey) || 0) + p.amount);
      if (mKey < earliestPaidKey) earliestPaidKey = mKey;
      if (mKey > latestAdvanceKey) latestAdvanceKey = mKey;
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

    // Fallback for current month if legacy data recorded paidThisMonth directly
    if (isCurrent && student.paidThisMonth > paid) {
      paid = student.paidThisMonth;
    }

    const expected = student.monthlyFee;
    const due = Math.max(0, expected - paid);
    const status: PaymentStatus =
      expected === 0 || paid >= expected
        ? 'paid'
        : paid > 0
          ? 'partial'
          : 'due';

    if (!isAdvance) {
      totalMonthsElapsed += 1;
      if (status === 'paid') paidMonthsCount += 1;
      else if (status === 'partial') {
        partialMonthsCount += 1;
        dueMonthsCount += 1;
      } else {
        dueMonthsCount += 1;
      }
    } else if (paid > 0) {
      advanceMonthsCount += 1;
      if (status === 'paid') paidMonthsCount += 1;
    }

    // Include all elapsed months, plus future advance months only if money was actually paid
    if (!isAdvance || paid > 0) {
      months.push({
        monthKey: cursor,
        label: formatMonthLabelBn(cursor),
        expected,
        paid,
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
  return data.students
    .filter((s) => {
      if (!s.active) return false;
      const due = getStudentDue(s, data.otherFeeItems);
      if (due <= 0) return false;
      if (filter === 'all') return true;
      return getStudentStatus(s, data.otherFeeItems) === filter;
    })
    .sort(
      (a, b) =>
        getStudentDue(b, data.otherFeeItems) - getStudentDue(a, data.otherFeeItems)
    );
}


