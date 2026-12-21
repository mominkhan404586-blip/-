import { formatMonthLabelBn, getCurrentMonthKey, parseMonthLabelToKey } from '../data/coachingData';
import type {
  AcademicYearRecord,
  AppData,
  Batch,
  BatchScheduleChange,
  BatchTransferRecord,
  CreditLedgerEntry,
  CustomReminder,
  FeeDiscount,
  PaymentRecord,
  ReminderType,
  Student,
  StudentBatchEnrollment,
} from '../types';
import {
  computeStudentLedgerSummary,
  computeStudentMonthlyTracking,
  formatCurrency,
  getStudentAttendanceStats,
  getStudentBatchNames,
  getStudentEnrollments,
  getTodayISO,
  isStudentInBatch,
  normalizeEnrollments,
  sumEnrollmentFees,
} from './coachingLogic';
import type { PeriodFinancialSummary } from './coachingLogic';
import {
  formatDateDDMMYYYY,
  formatPaymentTimestampDisplay,
  getWeekdayNames,
} from './dateSystem';

function isActiveRec(record?: { status?: string } | null): boolean {
  return Boolean(record && record.status !== 'voided');
}

function shiftLocalISODate(dateISO: string, deltaDays: number): string {
  const parts = dateISO.split('-').map((n) => Number(n));
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return dateISO;
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  dt.setDate(dt.getDate() + deltaDays);
  const y = String(dt.getFullYear());
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function computeDiscountAmount(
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

/**
 * Resolves the base monthly fee for a student in a specific month (YYYY-MM),
 * honoring feeHistory entries that specify effectiveFromMonthKey so fee changes
 * NEVER retroactively alter past months or prior receipts.
 */
export function resolveBaseFeeForMonth(student: Student, monthKey?: string): number {
  const currentBase = Math.max(0, Math.round(Number(student.monthlyFee) || 0));
  if (!monthKey || !/^\d{4}-\d{2}$/.test(monthKey)) return currentBase;
  const history = student.feeHistory || [];
  const effectiveChanges = history
    .filter((h) => h.effectiveFromMonthKey && /^\d{4}-\d{2}$/.test(h.effectiveFromMonthKey))
    .sort((a, b) => (a.effectiveFromMonthKey || '').localeCompare(b.effectiveFromMonthKey || ''));

  if (effectiveChanges.length === 0) return currentBase;

  // Find the first change strictly AFTER monthKey — its oldFee is what applied in monthKey
  for (const ch of effectiveChanges) {
    if ((ch.effectiveFromMonthKey || '') > monthKey) {
      return Math.max(0, Math.round(Number(ch.oldFee) || 0));
    }
  }
  return currentBase;
}

export function getEffectiveMonthlyFee(student: Student, monthKey?: string): number {
  const base = resolveBaseFeeForMonth(student, monthKey);
  const disc = computeDiscountAmount(base, student.feeDiscount, monthKey);
  return Math.max(0, base - disc);
}

/**
 * Returns total credit applied to a given month from creditHistory.
 */
export function getCreditAppliedForMonth(student: Student, monthKey: string): number {
  return (student.creditHistory || [])
    .filter((c) => c.type === 'credit_applied' && c.monthKey === monthKey)
    .reduce((sum, c) => sum + Math.max(0, c.amount), 0);
}

/**
 * Manually applies available student.creditBalance toward the active month's due
 * (or a specified monthKey). Updates paidThisMonth if targeting active month.
 */
export function applyCreditToStudentMonth(
  data: AppData,
  studentId: string,
  monthKey?: string,
  requestedAmount?: number,
  note?: string
): { nextData: AppData; appliedAmount: number } {
  const student = data.students.find((s) => s.id === studentId);
  if (!student) return { nextData: data, appliedAmount: 0 };

  const activeMonthKey =
    data.settings.activeMonthKey ||
    parseMonthLabelToKey(data.settings.activeMonthLabel) ||
    getCurrentMonthKey();
  const targetMonthKey =
    monthKey && /^\d{4}-\d{2}$/.test(monthKey) ? monthKey : activeMonthKey;

  const availableCredit = Math.max(0, Math.round(student.creditBalance || 0));
  if (availableCredit <= 0) return { nextData: data, appliedAmount: 0 };

  const effectiveFee = getEffectiveMonthlyFee(student, targetMonthKey);
  let targetDue = 0;
  if (targetMonthKey === activeMonthKey) {
    targetDue = Math.max(0, effectiveFee - student.paidThisMonth) + Math.max(0, student.previousDue);
  } else {
    targetDue = effectiveFee;
  }
  const desired =
    requestedAmount !== undefined && Number.isFinite(requestedAmount) && requestedAmount > 0
      ? Math.round(requestedAmount)
      : Math.min(availableCredit, targetDue);
  const appliedAmount = Math.min(availableCredit, Math.max(0, desired));
  if (appliedAmount <= 0) return { nextData: data, appliedAmount: 0 };

  const dateISO = getTodayISO();
  const entry: CreditLedgerEntry = {
    id: `crd-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    type: 'credit_applied',
    amount: appliedAmount,
    monthKey: targetMonthKey,
    dateISO,
    note: note?.trim() || `${formatMonthLabelBn(targetMonthKey)} মাসের বেতনে সমন্বয়`,
  };

  const nextStudents = data.students.map((s) => {
    if (s.id !== studentId) return s;
    let nextPrevDue = s.previousDue;
    let nextPaidThisMonth = s.paidThisMonth;
    if (targetMonthKey === activeMonthKey) {
      let rem = appliedAmount;
      if (nextPrevDue > 0) {
        const usedPrev = Math.min(nextPrevDue, rem);
        nextPrevDue -= usedPrev;
        rem -= usedPrev;
      }
      nextPaidThisMonth += rem;
    }
    return {
      ...s,
      previousDue: nextPrevDue,
      paidThisMonth: nextPaidThisMonth,
      creditBalance: Math.max(0, availableCredit - appliedAmount),
      creditHistory: [entry, ...(s.creditHistory || [])],
    };
  });

  return {
    nextData: { ...data, students: nextStudents },
    appliedAmount,
  };
}

/**
 * Manual credit balance adjustment (positive to add, negative to deduct).
 */
export function adjustStudentCreditBalance(
  data: AppData,
  studentId: string,
  deltaAmount: number,
  note: string
): AppData {
  const delta = Math.round(deltaAmount);
  if (delta === 0) return data;
  const dateISO = getTodayISO();
  return {
    ...data,
    students: data.students.map((s) => {
      if (s.id !== studentId) return s;
      const current = Math.max(0, Math.round(s.creditBalance || 0));
      const nextBalance = Math.max(0, current + delta);
      const actualChange = nextBalance - current;
      if (actualChange === 0) return s;
      const entry: CreditLedgerEntry = {
        id: `crd-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        type: 'credit_adjusted',
        amount: Math.abs(actualChange),
        dateISO,
        note:
          note.trim() ||
          (actualChange > 0 ? 'ম্যানুয়াল ক্রেডিট যোগ' : 'ম্যানুয়াল ক্রেডিট কর্তন'),
      };
      return {
        ...s,
        creditBalance: nextBalance,
        creditHistory: [entry, ...(s.creditHistory || [])],
      };
    }),
  };
}

export function toggleStudentAutoCredit(data: AppData, studentId: string): AppData {
  return {
    ...data,
    students: data.students.map((s) => {
      if (s.id !== studentId) return s;
      const currentlyEnabled = s.autoCreditAdjust !== false;
      return { ...s, autoCreditAdjust: !currentlyEnabled };
    }),
  };
}

/**
 * Used during monthly rollover: automatically applies available creditBalance
 * to the new month's fee when autoCreditAdjust !== false.
 */
export function autoApplyCreditForRollover(
  student: Student,
  nextMonthKey: string,
  existingAdvancePaid: number
): {
  nextPaidThisMonth: number;
  nextCreditBalance: number;
  creditEntry?: CreditLedgerEntry;
} {
  const currentCredit = Math.max(0, Math.round(student.creditBalance || 0));
  if (student.autoCreditAdjust === false || currentCredit <= 0) {
    return {
      nextPaidThisMonth: existingAdvancePaid,
      nextCreditBalance: currentCredit,
    };
  }
  const effectiveFee = getEffectiveMonthlyFee(student, nextMonthKey);
  const remainingNeed = Math.max(0, effectiveFee - existingAdvancePaid);
  const used = Math.min(currentCredit, remainingNeed);
  if (used <= 0) {
    return {
      nextPaidThisMonth: existingAdvancePaid,
      nextCreditBalance: currentCredit,
    };
  }
  return {
    nextPaidThisMonth: existingAdvancePaid + used,
    nextCreditBalance: currentCredit - used,
    creditEntry: {
      id: `crd-auto-${nextMonthKey}-${student.id}`,
      type: 'credit_applied',
      amount: used,
      monthKey: nextMonthKey,
      dateISO: getTodayISO(),
      note: `${formatMonthLabelBn(nextMonthKey)} মাসের বেতনে স্বয়ংক্রিয় ক্রেডিট সমন্বয়`,
    },
  };
}

// ============================================================
// SMART OFFLINE STUDENT SEARCH WITH DISAMBIGUATION
// ============================================================

export interface SmartSearchResult {
  student: Student;
  score: number;
  batchNames: string;
  phoneLast4: string;
  totalPaid: number;
  totalDue: number;
  paidMonthsCount: number;
  creditBalance: number;
  attendancePct: number;
  disambiguationTag: string;
}

export function computeSmartStudentSearch(
  data: AppData,
  query: string,
  includeInactive = false,
  limit = 12
): SmartSearchResult[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const qDigits = q.replace(/\D/g, '');
  const pool = includeInactive ? data.students : data.students.filter((s) => s.active);

  const scored: SmartSearchResult[] = [];
  for (const s of pool) {
    const nameBn = s.name.toLowerCase();
    const nameEn = (s.nameEn || '').toLowerCase();
    const phone = s.phone || '';
    const phoneDigits = phone.replace(/\D/g, '');
    const stPhoneDigits = (s.studentPhone || '').replace(/\D/g, '');
    const className = s.className.toLowerCase();
    const batchNames = getStudentBatchNames(data.batches, s);
    const batchLower = batchNames.toLowerCase();
    const guardianLower = (s.guardianName || '').toLowerCase();
    const fatherLower = (s.fatherName || '').toLowerCase();
    const addressLower = (s.address || '').toLowerCase();

    let score = 0;
    if (nameBn === q || nameEn === q) score += 100;
    else if (nameBn.startsWith(q) || nameEn.startsWith(q)) score += 70;
    else if (nameBn.includes(q) || nameEn.includes(q)) score += 45;

    if (qDigits.length >= 3) {
      if (phoneDigits.endsWith(qDigits) || stPhoneDigits.endsWith(qDigits)) score += 65;
      else if (phoneDigits.includes(qDigits) || stPhoneDigits.includes(qDigits)) score += 50;
    }
    if (batchLower.includes(q)) score += 30;
    if (className.includes(q)) score += 25;
    if (guardianLower.includes(q) || fatherLower.includes(q)) score += 20;
    if (addressLower.includes(q)) score += 15;

    if (score <= 0) continue;

    const ledger = computeStudentLedgerSummary(data, s);
    const tracking = computeStudentMonthlyTracking(data, s);
    const att = getStudentAttendanceStats(s.id, data.attendance);
    const phoneLast4 = phoneDigits.length >= 4 ? phoneDigits.slice(-4) : phoneDigits;

    scored.push({
      student: s,
      score,
      batchNames,
      phoneLast4,
      totalPaid: ledger.totalPaidAll,
      totalDue: ledger.totalDueAll,
      paidMonthsCount: tracking.paidMonthsCount,
      creditBalance: ledger.creditBalance,
      attendancePct: att.pct,
      disambiguationTag: [s.className, batchNames, phoneLast4 ? `••${phoneLast4}` : '']
        .filter(Boolean)
        .join(' · '),
    });
  }

  return scored
    .sort((a, b) => b.score - a.score || a.student.name.localeCompare(b.student.name))
    .slice(0, limit);
}

// ============================================================
// DAILY & WEEKLY ACCOUNTING SUMMARIES + MONTHLY EXCEL CSV
// ============================================================

export function computeDailyPeriodSummary(
  data: AppData,
  dateISO: string
): PeriodFinancialSummary {
  let tuitionIncome = 0;
  let otherFeeIncome = 0;
  let paymentCount = 0;
  for (const p of data.payments) {
    if (!isActiveRec(p) || p.dateISO !== dateISO) continue;
    paymentCount += 1;
    if (p.feeType === 'other') otherFeeIncome += p.amount;
    else tuitionIncome += p.amount;
  }

  let extraIncome = 0;
  let incomeCount = 0;
  for (const inc of data.incomes || []) {
    if (!isActiveRec(inc) || inc.dateISO !== dateISO) continue;
    incomeCount += 1;
    extraIncome += inc.amount;
  }

  let totalExpense = 0;
  let teacherSalaryExpense = 0;
  let expenseCount = 0;
  for (const exp of data.expenses) {
    if (!isActiveRec(exp) || exp.dateISO !== dateISO) continue;
    expenseCount += 1;
    totalExpense += exp.amount;
    if (exp.teacherSalaryPaymentId || exp.category === 'শিক্ষক সম্মানী') {
      teacherSalaryExpense += exp.amount;
    }
  }

  let totalRefund = 0;
  let refundCount = 0;
  for (const rf of data.refunds || []) {
    if (!isActiveRec(rf) || rf.dateISO !== dateISO) continue;
    refundCount += 1;
    totalRefund += rf.amount;
  }

  const totalIncome = tuitionIncome + otherFeeIncome + extraIncome;
  return {
    periodKey: dateISO,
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

export function computeWeeklyPeriodSummary(
  data: AppData,
  endDateISO: string
): PeriodFinancialSummary & { startDateISO: string; endDateISO: string } {
  const startDateISO = shiftLocalISODate(endDateISO, -6);
  const inRange = (d: string) => d >= startDateISO && d <= endDateISO;

  let tuitionIncome = 0;
  let otherFeeIncome = 0;
  let paymentCount = 0;
  for (const p of data.payments) {
    if (!isActiveRec(p) || !inRange(p.dateISO)) continue;
    paymentCount += 1;
    if (p.feeType === 'other') otherFeeIncome += p.amount;
    else tuitionIncome += p.amount;
  }

  let extraIncome = 0;
  let incomeCount = 0;
  for (const inc of data.incomes || []) {
    if (!isActiveRec(inc) || !inRange(inc.dateISO)) continue;
    incomeCount += 1;
    extraIncome += inc.amount;
  }

  let totalExpense = 0;
  let teacherSalaryExpense = 0;
  let expenseCount = 0;
  for (const exp of data.expenses) {
    if (!isActiveRec(exp) || !inRange(exp.dateISO)) continue;
    expenseCount += 1;
    totalExpense += exp.amount;
    if (exp.teacherSalaryPaymentId || exp.category === 'শিক্ষক সম্মানী') {
      teacherSalaryExpense += exp.amount;
    }
  }

  let totalRefund = 0;
  let refundCount = 0;
  for (const rf of data.refunds || []) {
    if (!isActiveRec(rf) || !inRange(rf.dateISO)) continue;
    refundCount += 1;
    totalRefund += rf.amount;
  }

  const totalIncome = tuitionIncome + otherFeeIncome + extraIncome;
  return {
    periodKey: `${startDateISO}_${endDateISO}`,
    startDateISO,
    endDateISO,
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

function csvCell(v: string | number): string {
  return `"${String(v ?? '').replace(/"/g, '""')}"`;
}

export function exportMonthlyReportCSV(data: AppData, monthKey: string): string {
  const lang = data.settings.language === 'en' ? 'en' : 'bn';
  const tf = data.settings.timeFormat === '24h' ? '24h' : '12h';
  const headers = [
    'তারিখ (DD-MM-YYYY)',
    'বার',
    'সময়',
    'এন্ট্রি সময়',
    'ধরন',
    'TXN ID / রশিদ নং',
    'শিক্ষার্থী / বিবরণ',
    'খাত',
    'মাস',
    'আয় (৳)',
    'ব্যয়/রিফান্ড (৳)',
    'মাধ্যম',
    'নোট',
  ];

  const rows: { sortKey: string; cols: (string | number)[] }[] = [];
  for (const p of data.payments) {
    if (!isActiveRec(p) || p.dateISO.slice(0, 7) !== monthKey) continue;
    const ts = formatPaymentTimestampDisplay(p, lang, tf);
    rows.push({
      sortKey: `${p.dateISO}T${p.paymentTime24 || '00:00:00'}`,
      cols: [
        ts.dateText,
        ts.weekdayText,
        ts.timeText || '-',
        ts.recordedText || '-',
        p.feeType === 'tuition' ? 'বেতন আদায়' : 'অন্যান্য ফি',
        p.systemTransactionId || p.receiptNo,
        p.studentNameSnapshot,
        p.categoryLabel,
        p.monthLabel,
        p.amount,
        0,
        p.method === 'cash' ? 'Cash' : p.mobileProvider || 'Mobile Banking',
        p.note || '',
      ],
    });
  }
  for (const inc of data.incomes || []) {
    if (!isActiveRec(inc) || inc.dateISO.slice(0, 7) !== monthKey) continue;
    const wk = getWeekdayNames(inc.dateISO);
    rows.push({
      sortKey: `${inc.dateISO}T00:00:00`,
      cols: [
        formatDateDDMMYYYY(inc.dateISO),
        lang === 'en' ? wk.weekdayEn : wk.weekdayBn,
        '-',
        '-',
        'অন্যান্য আয়',
        inc.id,
        inc.title,
        inc.category,
        formatMonthLabelBn(monthKey),
        inc.amount,
        0,
        inc.method === 'cash' ? 'Cash' : inc.mobileProvider || 'Mobile Banking',
        inc.note || '',
      ],
    });
  }
  for (const exp of data.expenses) {
    if (!isActiveRec(exp) || exp.dateISO.slice(0, 7) !== monthKey) continue;
    const wk = getWeekdayNames(exp.dateISO);
    rows.push({
      sortKey: `${exp.dateISO}T00:00:00`,
      cols: [
        formatDateDDMMYYYY(exp.dateISO),
        lang === 'en' ? wk.weekdayEn : wk.weekdayBn,
        '-',
        '-',
        'ব্যয়',
        exp.id,
        exp.title,
        exp.category,
        formatMonthLabelBn(monthKey),
        0,
        exp.amount,
        exp.method === 'cash' ? 'Cash' : exp.mobileProvider || 'Mobile Banking',
        exp.note || '',
      ],
    });
  }
  for (const rf of data.refunds || []) {
    if (!isActiveRec(rf) || rf.dateISO.slice(0, 7) !== monthKey) continue;
    const wk = getWeekdayNames(rf.dateISO);
    rows.push({
      sortKey: `${rf.dateISO}T00:00:00`,
      cols: [
        formatDateDDMMYYYY(rf.dateISO),
        lang === 'en' ? wk.weekdayEn : wk.weekdayBn,
        '-',
        '-',
        'রিফান্ড',
        rf.id,
        rf.studentNameSnapshot,
        rf.reason,
        formatMonthLabelBn(monthKey),
        0,
        rf.amount,
        rf.method === 'cash' ? 'Cash' : rf.mobileProvider || 'Mobile Banking',
        rf.note || '',
      ],
    });
  }

  rows.sort((a, b) => a.sortKey.localeCompare(b.sortKey));
  return '\uFEFF' + [headers, ...rows.map((r) => r.cols)].map((r) => r.map(csvCell).join(',')).join('\n');
}

// ============================================================
// ACADEMIC YEAR PROMOTION (ISOLATING HISTORICAL DUE)
// ============================================================

export interface PromotionEntry {
  studentId: string;
  outcome: 'promoted' | 'retained' | 'left';
  resultNote?: string;
}

export function promoteStudentsAcademicYear(
  data: AppData,
  payload: {
    fromYear: number;
    toYear: number;
    targetClassId?: string;
    targetClassName?: string;
    targetBatchId?: string;
    updateFeeToTargetBatch?: boolean;
    entries: PromotionEntry[];
  }
): AppData {
  const entryMap = new Map(payload.entries.map((e) => [e.studentId, e]));
  const targetBatch = payload.targetBatchId
    ? data.batches.find((b) => b.id === payload.targetBatchId)
    : undefined;
  const activeMonthKey =
    data.settings.activeMonthKey ||
    parseMonthLabelToKey(data.settings.activeMonthLabel) ||
    getCurrentMonthKey();
  const dateISO = getTodayISO();

  const nextStudents = data.students.map((s) => {
    const entry = entryMap.get(s.id);
    if (!entry) return s;

    const ledger = computeStudentLedgerSummary(data, s);
    const att = getStudentAttendanceStats(s.id, data.attendance);
    const currentEnrollments = getStudentEnrollments(s);
    const batchNames = currentEnrollments
      .map((e) => data.batches.find((b) => b.id === e.batchId)?.name || e.batchId)
      .filter(Boolean);

    const unpaidCarry = Math.max(0, ledger.totalTuitionDue);
    const record: AcademicYearRecord = {
      id: `ay-${payload.fromYear}-${s.id}-${Date.now()}`,
      academicYear: s.academicYear || payload.fromYear,
      classId: s.classId,
      className: s.className,
      batchIds: currentEnrollments.map((e) => e.batchId),
      batchNames,
      attendancePct: att.pct,
      unpaidDueCarried: unpaidCarry,
      outcome: entry.outcome,
      resultNote: entry.resultNote?.trim() || undefined,
      dateISO,
    };

    const nextHistoricalDue = Math.max(0, (s.historicalDue || 0) + unpaidCarry);
    const nextAcademicHistory = [record, ...(s.academicHistory || [])];

    if (entry.outcome === 'left') {
      return {
        ...s,
        active: false,
        academicStatus: 'left' as const,
        previousDue: 0,
        paidThisMonth: 0,
        historicalDue: nextHistoricalDue,
        tuitionWaivedThroughMonthKey: activeMonthKey,
        academicHistory: nextAcademicHistory,
      };
    }

    if (entry.outcome === 'retained') {
      return {
        ...s,
        academicYear: payload.toYear,
        previousDue: 0,
        paidThisMonth: 0,
        historicalDue: nextHistoricalDue,
        academicHistory: nextAcademicHistory,
      };
    }

    // Promoted
    const nextClassId = targetBatch?.classId || payload.targetClassId || s.classId;
    const nextClassName =
      targetBatch?.className || payload.targetClassName?.trim() || s.className;
    const nextBatchId = targetBatch?.id || s.batchId;
    const nextEnrollments: StudentBatchEnrollment[] = targetBatch
      ? [
          {
            batchId: targetBatch.id,
            monthlyFee:
              payload.updateFeeToTargetBatch !== false ? targetBatch.monthlyFee : s.monthlyFee,
            joinedDate: dateISO,
          },
        ]
      : currentEnrollments;
    const nextFee = sumEnrollmentFees(nextEnrollments);

    return {
      ...s,
      academicYear: payload.toYear,
      classId: nextClassId,
      className: nextClassName,
      batchId: nextBatchId,
      batchEnrollments: nextEnrollments,
      monthlyFee: nextFee,
      previousDue: 0,
      paidThisMonth: 0,
      historicalDue: nextHistoricalDue,
      academicHistory: nextAcademicHistory,
    };
  });

  return {
    ...data,
    settings: {
      ...data.settings,
      currentAcademicYear: Math.max(data.settings.currentAcademicYear || payload.fromYear, payload.toYear),
    },
    students: nextStudents,
  };
}

// ============================================================
// BATCH TRANSFER WITH HISTORY (PRESERVES PAST DATA)
// ============================================================

export function transferStudentBatchWithHistory(
  data: AppData,
  payload: {
    studentId: string;
    targetBatchId: string;
    sourceBatchId?: string;
    updateFeeToBatchDefault: boolean;
    effectiveDateISO?: string;
    reason?: string;
  }
): AppData {
  const targetBatch = data.batches.find((b) => b.id === payload.targetBatchId);
  if (!targetBatch) return data;

  const effectiveDateISO = payload.effectiveDateISO?.trim() || getTodayISO();

  return {
    ...data,
    students: data.students.map((s) => {
      if (s.id !== payload.studentId) return s;
      const existing = getStudentEnrollments(s);
      const fromId = payload.sourceBatchId || existing[0]?.batchId || s.batchId;
      if (fromId === targetBatch.id) return s;

      const sourceBatch = data.batches.find((b) => b.id === fromId);
      const sourceEntry = existing.find((e) => e.batchId === fromId) || existing[0];
      const alreadyInTarget = existing.some((e) => e.batchId === targetBatch.id);

      let nextEnrollments: StudentBatchEnrollment[];
      if (alreadyInTarget) {
        nextEnrollments = existing
          .filter((e) => e.batchId !== fromId)
          .map((e) =>
            e.batchId === targetBatch.id && payload.updateFeeToBatchDefault
              ? { ...e, monthlyFee: targetBatch.monthlyFee }
              : e
          );
      } else {
        nextEnrollments = existing.map((e) =>
          e.batchId === fromId
            ? {
                batchId: targetBatch.id,
                monthlyFee: payload.updateFeeToBatchDefault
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

      const transferRecord: BatchTransferRecord = {
        id: `trf-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        fromBatchId: fromId,
        fromBatchName: sourceBatch?.name || fromId,
        toBatchId: targetBatch.id,
        toBatchName: targetBatch.name,
        effectiveDateISO,
        reason: payload.reason?.trim() || undefined,
        oldFee: s.monthlyFee,
        newFee: nextFee,
      };

      const nextFeeHistory =
        nextFee !== s.monthlyFee
          ? [
              {
                id: `fh-${Date.now()}`,
                dateISO: effectiveDateISO,
                effectiveFromMonthKey: effectiveDateISO.slice(0, 7),
                oldFee: s.monthlyFee,
                newFee: nextFee,
                reason: payload.reason?.trim() || `ব্যাচ পরিবর্তন (${targetBatch.name})`,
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
        feeHistory: nextFeeHistory,
        transferHistory: [transferRecord, ...(s.transferHistory || [])],
      };
    }),
  };
}

// ============================================================
// BATCH SCHEDULE MODIFICATION & NOTICE
// ============================================================

export function updateBatchWithScheduleHistory(
  data: AppData,
  batchId: string,
  updates: Partial<Batch>,
  effectiveDateISO?: string,
  scheduleNote?: string
): { nextData: AppData; noticeText?: string } {
  const existing = data.batches.find((b) => b.id === batchId);
  if (!existing) return { nextData: data };

  const nextSchedule = updates.schedule ?? existing.schedule;
  const nextTime = updates.time ?? existing.time;
  const nextDays = updates.daysPerWeek ?? existing.daysPerWeek;
  const scheduleChanged =
    nextSchedule !== existing.schedule ||
    nextTime !== existing.time ||
    nextDays !== existing.daysPerWeek;

  let nextHistory = existing.scheduleHistory || [];
  let noticeText: string | undefined;

  if (scheduleChanged) {
    const effDate = effectiveDateISO?.trim() || getTodayISO();
    const change: BatchScheduleChange = {
      id: `sch-${Date.now()}`,
      changedAtISO: getTodayISO(),
      effectiveDateISO: effDate,
      oldSchedule: existing.schedule,
      newSchedule: nextSchedule,
      oldTime: existing.time,
      newTime: nextTime,
      oldDaysPerWeek: existing.daysPerWeek,
      newDaysPerWeek: nextDays,
      note: scheduleNote?.trim() || undefined,
    };
    nextHistory = [change, ...nextHistory];
    noticeText = `সম্মানিত শিক্ষার্থী ও অভিভাবক, ${updates.name || existing.name} ব্যাচের ক্লাসের সময়সূচি ${effDate} তারিখ থেকে পরিবর্তন করা হয়েছে। নতুন সময়: ${nextSchedule || 'নির্ধারিত'}, ${nextTime || ''}।${scheduleNote?.trim() ? ` মন্তব্য: ${scheduleNote.trim()}` : ''} — ${data.settings.centerName}`;
  }

  return {
    nextData: {
      ...data,
      batches: data.batches.map((b) =>
        b.id === batchId ? { ...b, ...updates, scheduleHistory: nextHistory } : b
      ),
    },
    noticeText,
  };
}

// ============================================================
// CUSTOM REMINDERS & WHATSAPP
// ============================================================

export function addCustomReminder(
  data: AppData,
  payload: {
    type: ReminderType;
    title: string;
    message: string;
    targetScope: 'all' | 'batch' | 'student';
    targetId?: string;
    scheduledDateISO: string;
    scheduledTime: string;
  }
): AppData {
  const reminder: CustomReminder = {
    id: `rem-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    type: payload.type,
    title: payload.title.trim(),
    message: payload.message.trim(),
    targetScope: payload.targetScope,
    targetId: payload.targetId,
    scheduledDateISO: payload.scheduledDateISO,
    scheduledTime: payload.scheduledTime || '09:00',
    enabled: true,
    createdAtISO: getTodayISO(),
  };
  return {
    ...data,
    customReminders: [reminder, ...(data.customReminders || [])],
  };
}

export function toggleCustomReminder(data: AppData, reminderId: string): AppData {
  return {
    ...data,
    customReminders: (data.customReminders || []).map((r) =>
      r.id === reminderId ? { ...r, enabled: !r.enabled } : r
    ),
  };
}

export function deleteCustomReminder(data: AppData, reminderId: string): AppData {
  return {
    ...data,
    customReminders: (data.customReminders || []).filter((r) => r.id !== reminderId),
  };
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  let digits = (phone || '').replace(/\D/g, '');
  if (!digits) return '';
  // Auto-prepend Bangladesh country code for local 11-digit 01XXXXXXXXX numbers
  if (digits.length === 11 && digits.startsWith('01')) {
    digits = `88${digits}`;
  } else if (digits.length === 10 && digits.startsWith('1')) {
    digits = `880${digits}`;
  }
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function getDueCustomReminders(
  data: AppData,
  now = new Date()
): CustomReminder[] {
  const y = String(now.getFullYear());
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const todayISO = `${y}-${m}-${d}`;
  const nowTime = `${hh}:${mm}`;

  return (data.customReminders || []).filter((r) => {
    if (!r.enabled) return false;
    if (r.scheduledDateISO < todayISO) return true;
    return r.scheduledDateISO === todayISO && r.scheduledTime <= nowTime;
  });
}

export function getReminderTypeLabelBn(type: ReminderType): string {
  if (type === 'due_reminder') return 'বকেয়া রিমাইন্ডার';
  if (type === 'payment_reminder') return 'পেমেন্ট রিমাইন্ডার';
  return 'কালেকশন রিমাইন্ডার';
}

export function buildBatchMembersMessage(data: AppData, batchId: string): Student[] {
  return data.students.filter((s) => s.active && isStudentInBatch(s, batchId));
}

export function formatReceiptText(data: AppData, payment: PaymentRecord): string {
  const lines = [
    `${data.settings.centerName}`,
    data.settings.phone ? `ফোন: ${data.settings.phone}` : '',
    '------------------------------',
    `রশিদ নং: ${payment.receiptNo}`,
    payment.systemTransactionId ? `Transaction ID: ${payment.systemTransactionId}` : '',
    `তারিখ: ${payment.dateLabel}`,
    `শিক্ষার্থী: ${payment.studentNameSnapshot}`,
    payment.batchNameSnapshot ? `ব্যাচ: ${payment.batchNameSnapshot}` : '',
    `খাত: ${payment.categoryLabel}`,
    `মাস: ${payment.monthLabel}`,
    `পরিমাণ: ${formatCurrency(payment.amount)}`,
    payment.creditAdded ? `অতিরিক্ত ক্রেডিট জমা: ${formatCurrency(payment.creditAdded)}` : '',
    payment.creditUsed ? `ক্রেডিট সমন্বয়: ${formatCurrency(payment.creditUsed)}` : '',
    `মাধ্যম: ${payment.method === 'cash' ? 'Cash (নগদ)' : `Mobile Banking (${payment.mobileProvider || ''})`}`,
    payment.note ? `নোট: ${payment.note}` : '',
    '------------------------------',
    data.settings.receiptNote || 'ধন্যবাদ।',
  ].filter(Boolean);
  return lines.join('\n');
}
