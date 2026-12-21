import { formatMonthLabelBn, getCurrentMonthKey, toBnDigits } from '../data/coachingData';
import type {
  AppData,
  AuditAction,
  AuditEntityType,
  AuditLogEntry,
  ExpenseCategory,
  ExpenseRecord,
  FeeType,
  IncomeCategory,
  IncomeRecord,
  MobileProvider,
  PaymentMethod,
  PaymentRecord,
  RecordStatus,
  RefundReason,
  RefundRecord,
  TeacherSalaryPayment,
  TeacherStaff,
} from '../types';
import { formatCurrency, formatDateBn, getShortMethodBn, getTodayISO } from './coachingLogic';
import {
  formatDateDDMMYYYY,
  getWeekdayNames,
  resolveEffectiveTimeZone,
} from './dateSystem';

export function isActiveRecord(record?: { status?: RecordStatus } | null): boolean {
  return Boolean(record && record.status !== 'voided');
}

export function getLocalTimestampISO(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  return `${y}-${m}-${d}T${hh}:${mm}:${ss}`;
}

export function getLocalTimestampLabel(iso: string): string {
  const [datePart, timePart] = iso.split('T');
  const dateLabel = formatDateBn(datePart || getTodayISO());
  if (!timePart) return dateLabel;
  const [hhStr, mmStr] = timePart.split(':');
  const hh = Number(hhStr);
  const mm = Number(mmStr);
  if (!Number.isFinite(hh) || !Number.isFinite(mm)) return dateLabel;
  const period = hh >= 12 ? 'বিকাল/রাত' : 'সকাল';
  const hour12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${dateLabel}, ${period} ${toBnDigits(hour12)}:${toBnDigits(String(mm).padStart(2, '0'))}`;
}

function makeUid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

export function appendAuditLog(
  data: AppData,
  entry: {
    entityType: AuditEntityType;
    entityId: string;
    action: AuditAction;
    summary: string;
    beforeSnapshot?: string;
    afterSnapshot?: string;
    reason?: string;
    performedBy?: string;
  },
  now = new Date()
): AuditLogEntry[] {
  const timestampISO = getLocalTimestampISO(now);
  const actor =
    entry.performedBy?.trim() || data.settings.directorName?.trim() || 'প্রধান শিক্ষক';
  const log: AuditLogEntry = {
    id: makeUid('aud'),
    entityType: entry.entityType,
    entityId: entry.entityId,
    action: entry.action,
    summary: entry.summary,
    beforeSnapshot: entry.beforeSnapshot,
    afterSnapshot: entry.afterSnapshot,
    reason: entry.reason?.trim() || undefined,
    performedBy: actor,
    timestampISO,
    timestampLabel: getLocalTimestampLabel(timestampISO),
  };
  return [log, ...(data.auditLogs || [])];
}

function formatPaymentSnapshot(p: PaymentRecord): string {
  const parts = [
    p.studentNameSnapshot || 'শিক্ষার্থী',
    p.feeType === 'tuition' ? `বেতন (${p.monthLabel})` : p.categoryLabel,
    formatCurrency(p.amount),
    getShortMethodBn(p.method, p.mobileProvider),
    p.dateLabel,
  ];
  if (p.status === 'voided') parts.push('বাতিল (Void)');
  if (p.note) parts.push(`নোট: ${p.note}`);
  return parts.join(' · ');
}

function formatIncomeSnapshot(inc: IncomeRecord): string {
  const parts = [
    inc.title,
    inc.category,
    formatCurrency(inc.amount),
    getShortMethodBn(inc.method, inc.mobileProvider),
    inc.dateLabel,
  ];
  if (inc.status === 'voided') parts.push('বাতিল (Void)');
  if (inc.note) parts.push(`নোট: ${inc.note}`);
  return parts.join(' · ');
}

function formatExpenseSnapshot(exp: ExpenseRecord): string {
  const parts = [
    exp.title,
    exp.category,
    formatCurrency(exp.amount),
    getShortMethodBn(exp.method, exp.mobileProvider),
    exp.dateLabel,
  ];
  if (exp.status === 'voided') parts.push('বাতিল (Void)');
  if (exp.note) parts.push(`নোট: ${exp.note}`);
  return parts.join(' · ');
}

function formatSalarySnapshot(sp: TeacherSalaryPayment): string {
  const parts = [
    sp.teacherNameSnapshot,
    sp.monthLabel,
    formatCurrency(sp.amount),
    getShortMethodBn(sp.method, sp.mobileProvider),
    sp.dateLabel,
  ];
  if (sp.status === 'voided') parts.push('বাতিল (Void)');
  if (sp.note) parts.push(`নোট: ${sp.note}`);
  return parts.join(' · ');
}

function formatRefundSnapshot(rf: RefundRecord): string {
  const parts = [
    rf.studentNameSnapshot,
    rf.reason,
    formatCurrency(rf.amount),
    getShortMethodBn(rf.method, rf.mobileProvider),
    rf.dateLabel,
  ];
  if (rf.status === 'voided') parts.push('বাতিল (Void)');
  if (rf.note) parts.push(`নোট: ${rf.note}`);
  return parts.join(' · ');
}

// ============================================================
// 1. INCOME MANAGEMENT (EXTRA / NON-TUITION INCOME)
// ============================================================

export function addIncomeRecord(
  data: AppData,
  payload: {
    title: string;
    category: IncomeCategory;
    amount: number;
    dateISO?: string;
    method: PaymentMethod;
    mobileProvider?: MobileProvider;
    note?: string;
  },
  performedBy?: string
): { nextData: AppData; record: IncomeRecord } {
  const amount = Math.round(Number(payload.amount) || 0);
  if (amount <= 0) throw new Error('সঠিক আয়ের পরিমাণ লিখুন।');
  const title = payload.title.trim();
  if (!title) throw new Error('আয়ের বিবরণ বা শিরোনাম লিখুন।');

  const dateISO = payload.dateISO?.trim() || getTodayISO();
  const record: IncomeRecord = {
    id: makeUid('inc'),
    title,
    category: payload.category,
    amount,
    dateISO,
    dateLabel: formatDateBn(dateISO),
    method: payload.method,
    mobileProvider: payload.method === 'mobile_banking' ? payload.mobileProvider || 'bKash' : undefined,
    note: payload.note?.trim() || undefined,
    status: 'active',
  };

  return {
    nextData: {
      ...data,
      incomes: [record, ...(data.incomes || [])],
      auditLogs: appendAuditLog(data, {
        entityType: 'income',
        entityId: record.id,
        action: 'create',
        summary: `অন্যান্য আয় যোগ: ${record.title} (${formatCurrency(record.amount)})`,
        afterSnapshot: formatIncomeSnapshot(record),
        performedBy,
      }),
    },
    record,
  };
}

export function updateIncomeRecord(
  data: AppData,
  incomeId: string,
  updates: {
    title: string;
    category: IncomeCategory;
    amount: number;
    dateISO: string;
    method: PaymentMethod;
    mobileProvider?: MobileProvider;
    note?: string;
  },
  reason?: string,
  performedBy?: string
): AppData {
  const existing = (data.incomes || []).find((i) => i.id === incomeId);
  if (!existing) throw new Error('আয়ের এন্ট্রি খুঁজে পাওয়া যায়নি।');
  if (!isActiveRecord(existing)) throw new Error('বাতিলকৃত আয় সম্পাদনা করা যাবে না।');

  const amount = Math.round(Number(updates.amount) || 0);
  if (amount <= 0) throw new Error('সঠিক আয়ের পরিমাণ লিখুন।');
  const title = updates.title.trim();
  if (!title) throw new Error('আয়ের বিবরণ লিখুন।');

  const dateISO = updates.dateISO.trim() || existing.dateISO;
  const updated: IncomeRecord = {
    ...existing,
    title,
    category: updates.category,
    amount,
    dateISO,
    dateLabel: formatDateBn(dateISO),
    method: updates.method,
    mobileProvider: updates.method === 'mobile_banking' ? updates.mobileProvider || 'bKash' : undefined,
    note: updates.note?.trim() || undefined,
    updatedAtISO: getLocalTimestampISO(),
  };

  return {
    ...data,
    incomes: (data.incomes || []).map((i) => (i.id === incomeId ? updated : i)),
    auditLogs: appendAuditLog(data, {
      entityType: 'income',
      entityId: incomeId,
      action: 'edit',
      summary: `অন্যান্য আয় সংশোধন: ${updated.title} (${formatCurrency(updated.amount)})`,
      beforeSnapshot: formatIncomeSnapshot(existing),
      afterSnapshot: formatIncomeSnapshot(updated),
      reason,
      performedBy,
    }),
  };
}

export function voidIncomeRecord(
  data: AppData,
  incomeId: string,
  reason?: string,
  performedBy?: string
): AppData {
  const existing = (data.incomes || []).find((i) => i.id === incomeId);
  if (!existing || !isActiveRecord(existing)) return data;

  const voided: IncomeRecord = {
    ...existing,
    status: 'voided',
    voidReason: reason?.trim() || 'বাতিল করা হয়েছে',
    voidedAtISO: getLocalTimestampISO(),
  };

  return {
    ...data,
    incomes: (data.incomes || []).map((i) => (i.id === incomeId ? voided : i)),
    auditLogs: appendAuditLog(data, {
      entityType: 'income',
      entityId: incomeId,
      action: 'void',
      summary: `অন্যান্য আয় বাতিল (Void): ${existing.title} (${formatCurrency(existing.amount)})`,
      beforeSnapshot: formatIncomeSnapshot(existing),
      afterSnapshot: formatIncomeSnapshot(voided),
      reason,
      performedBy,
    }),
  };
}

// ============================================================
// 2. EXPENSE MANAGEMENT (WITH ATOMIC TEACHER SALARY SYNC)
// ============================================================

export function addExpenseRecord(
  data: AppData,
  payload: {
    title: string;
    category: ExpenseCategory;
    amount: number;
    dateISO?: string;
    method: PaymentMethod;
    mobileProvider?: MobileProvider;
    note?: string;
  },
  performedBy?: string
): { nextData: AppData; record: ExpenseRecord } {
  const amount = Math.round(Number(payload.amount) || 0);
  if (amount <= 0) throw new Error('সঠিক খরচের পরিমাণ লিখুন।');
  const title = payload.title.trim();
  if (!title) throw new Error('খরচের বিবরণ লিখুন।');

  const dateISO = payload.dateISO?.trim() || getTodayISO();
  const record: ExpenseRecord = {
    id: makeUid('exp'),
    title,
    category: payload.category,
    amount,
    dateISO,
    dateLabel: formatDateBn(dateISO),
    method: payload.method,
    mobileProvider: payload.method === 'mobile_banking' ? payload.mobileProvider || 'bKash' : undefined,
    note: payload.note?.trim() || undefined,
    status: 'active',
  };

  return {
    nextData: {
      ...data,
      expenses: [record, ...data.expenses],
      auditLogs: appendAuditLog(data, {
        entityType: 'expense',
        entityId: record.id,
        action: 'create',
        summary: `খরচ যোগ: ${record.title} (${formatCurrency(record.amount)})`,
        afterSnapshot: formatExpenseSnapshot(record),
        performedBy,
      }),
    },
    record,
  };
}

export function updateExpenseRecord(
  data: AppData,
  expenseId: string,
  updates: {
    title: string;
    category: ExpenseCategory;
    amount: number;
    dateISO: string;
    method: PaymentMethod;
    mobileProvider?: MobileProvider;
    note?: string;
  },
  reason?: string,
  performedBy?: string
): AppData {
  const existing = data.expenses.find((e) => e.id === expenseId);
  if (!existing) throw new Error('খরচের এন্ট্রি খুঁজে পাওয়া যায়নি।');
  if (!isActiveRecord(existing)) throw new Error('বাতিলকৃত খরচ সম্পাদনা করা যাবে না।');

  const amount = Math.round(Number(updates.amount) || 0);
  if (amount <= 0) throw new Error('সঠিক খরচের পরিমাণ লিখুন।');
  const title = updates.title.trim();
  if (!title) throw new Error('খরচের বিবরণ লিখুন।');

  const dateISO = updates.dateISO.trim() || existing.dateISO;
  const nowISO = getLocalTimestampISO();
  const updated: ExpenseRecord = {
    ...existing,
    title,
    category: updates.category,
    amount,
    dateISO,
    dateLabel: formatDateBn(dateISO),
    method: updates.method,
    mobileProvider: updates.method === 'mobile_banking' ? updates.mobileProvider || 'bKash' : undefined,
    note: updates.note?.trim() || undefined,
    updatedAtISO: nowISO,
  };

  // Keep linked TeacherSalaryPayment synchronized atomically
  let nextSalaries = data.teacherSalaries || [];
  if (existing.teacherSalaryPaymentId) {
    nextSalaries = nextSalaries.map((sp) =>
      sp.id === existing.teacherSalaryPaymentId
        ? {
            ...sp,
            amount,
            dateISO,
            dateLabel: formatDateBn(dateISO),
            method: updated.method,
            mobileProvider: updated.mobileProvider,
            note: updated.note,
            updatedAtISO: nowISO,
          }
        : sp
    );
  }

  return {
    ...data,
    expenses: data.expenses.map((e) => (e.id === expenseId ? updated : e)),
    teacherSalaries: nextSalaries,
    auditLogs: appendAuditLog(data, {
      entityType: existing.teacherSalaryPaymentId ? 'teacher_salary' : 'expense',
      entityId: existing.teacherSalaryPaymentId || expenseId,
      action: 'edit',
      summary: `খরচ সংশোধন: ${updated.title} (${formatCurrency(updated.amount)})`,
      beforeSnapshot: formatExpenseSnapshot(existing),
      afterSnapshot: formatExpenseSnapshot(updated),
      reason,
      performedBy,
    }),
  };
}

export function voidExpenseRecord(
  data: AppData,
  expenseId: string,
  reason?: string,
  performedBy?: string
): AppData {
  const existing = data.expenses.find((e) => e.id === expenseId);
  if (!existing || !isActiveRecord(existing)) return data;

  const nowISO = getLocalTimestampISO();
  const voidReason = reason?.trim() || 'বাতিল করা হয়েছে';
  const voided: ExpenseRecord = {
    ...existing,
    status: 'voided',
    voidReason,
    voidedAtISO: nowISO,
  };

  // Keep linked TeacherSalaryPayment voided atomically
  let nextSalaries = data.teacherSalaries || [];
  if (existing.teacherSalaryPaymentId) {
    nextSalaries = nextSalaries.map((sp) =>
      sp.id === existing.teacherSalaryPaymentId
        ? {
            ...sp,
            status: 'voided',
            voidReason,
            voidedAtISO: nowISO,
          }
        : sp
    );
  }

  return {
    ...data,
    expenses: data.expenses.map((e) => (e.id === expenseId ? voided : e)),
    teacherSalaries: nextSalaries,
    auditLogs: appendAuditLog(data, {
      entityType: existing.teacherSalaryPaymentId ? 'teacher_salary' : 'expense',
      entityId: existing.teacherSalaryPaymentId || expenseId,
      action: 'void',
      summary: `খরচ বাতিল (Void): ${existing.title} (${formatCurrency(existing.amount)})`,
      beforeSnapshot: formatExpenseSnapshot(existing),
      afterSnapshot: formatExpenseSnapshot(voided),
      reason: voidReason,
      performedBy,
    }),
  };
}

// ============================================================
// 3. TEACHER STAFF & PAYROLL MANAGEMENT
// ============================================================

export function addTeacherStaff(
  data: AppData,
  payload: {
    name: string;
    phone: string;
    subject?: string;
    address?: string;
    joinedDate?: string;
    monthlySalary: number;
    note?: string;
  },
  performedBy?: string
): { nextData: AppData; teacher: TeacherStaff } {
  const name = payload.name.trim();
  if (!name) throw new Error('শিক্ষকের নাম লিখুন।');
  const phone = payload.phone.trim();
  const monthlySalary = Math.max(0, Math.round(Number(payload.monthlySalary) || 0));

  const teacher: TeacherStaff = {
    id: makeUid('tchr'),
    name,
    phone,
    subject: payload.subject?.trim() || undefined,
    address: payload.address?.trim() || undefined,
    joinedDate: payload.joinedDate?.trim() || getTodayISO(),
    monthlySalary,
    active: true,
    note: payload.note?.trim() || undefined,
  };

  return {
    nextData: {
      ...data,
      teachers: [teacher, ...(data.teachers || [])],
      auditLogs: appendAuditLog(data, {
        entityType: 'teacher',
        entityId: teacher.id,
        action: 'create',
        summary: `নতুন শিক্ষক যোগ: ${teacher.name} (মাসিক বেতন ${formatCurrency(teacher.monthlySalary)})`,
        afterSnapshot: `${teacher.name} · ${teacher.subject || 'সাধারণ'} · ${formatCurrency(teacher.monthlySalary)}`,
        performedBy,
      }),
    },
    teacher,
  };
}

export function updateTeacherStaff(
  data: AppData,
  teacherId: string,
  updates: {
    name: string;
    phone: string;
    subject?: string;
    address?: string;
    joinedDate?: string;
    monthlySalary: number;
    note?: string;
  },
  performedBy?: string
): AppData {
  const existing = (data.teachers || []).find((t) => t.id === teacherId);
  if (!existing) throw new Error('শিক্ষক খুঁজে পাওয়া যায়নি।');
  const name = updates.name.trim();
  if (!name) throw new Error('শিক্ষকের নাম লিখুন।');

  const updated: TeacherStaff = {
    ...existing,
    name,
    phone: updates.phone.trim(),
    subject: updates.subject?.trim() || undefined,
    address: updates.address?.trim() || undefined,
    joinedDate: updates.joinedDate?.trim() || existing.joinedDate,
    monthlySalary: Math.max(0, Math.round(Number(updates.monthlySalary) || 0)),
    note: updates.note?.trim() || undefined,
  };

  return {
    ...data,
    teachers: (data.teachers || []).map((t) => (t.id === teacherId ? updated : t)),
    auditLogs: appendAuditLog(data, {
      entityType: 'teacher',
      entityId: teacherId,
      action: 'edit',
      summary: `শিক্ষকের তথ্য হালনাগাদ: ${updated.name}`,
      beforeSnapshot: `${existing.name} · ${existing.subject || 'সাধারণ'} · ${formatCurrency(existing.monthlySalary)}`,
      afterSnapshot: `${updated.name} · ${updated.subject || 'সাধারণ'} · ${formatCurrency(updated.monthlySalary)}`,
      performedBy,
    }),
  };
}

export function toggleTeacherStaffActive(
  data: AppData,
  teacherId: string,
  performedBy?: string
): AppData {
  const existing = (data.teachers || []).find((t) => t.id === teacherId);
  if (!existing) return data;
  const nextActive = !existing.active;

  return {
    ...data,
    teachers: (data.teachers || []).map((t) =>
      t.id === teacherId ? { ...t, active: nextActive } : t
    ),
    auditLogs: appendAuditLog(data, {
      entityType: 'teacher',
      entityId: teacherId,
      action: 'edit',
      summary: `${existing.name}-কে ${nextActive ? 'সক্রিয়' : 'নিষ্ক্রিয়'} করা হয়েছে`,
      performedBy,
    }),
  };
}

/**
 * Removes teacher from roster while preserving past salary payments and linked expenses.
 */
export function deleteTeacherStaff(
  data: AppData,
  teacherId: string,
  performedBy?: string
): AppData {
  const existing = (data.teachers || []).find((t) => t.id === teacherId);
  if (!existing) return data;
  return {
    ...data,
    teachers: (data.teachers || []).filter((t) => t.id !== teacherId),
    auditLogs: appendAuditLog(data, {
      entityType: 'teacher',
      entityId: teacherId,
      action: 'void',
      summary: `শিক্ষক তালিকা থেকে অপসারণ: ${existing.name} (পূর্বের বেতন ইতিহাস সংরক্ষিত)`,
      beforeSnapshot: `${existing.name} · ${formatCurrency(existing.monthlySalary)}`,
      performedBy,
    }),
  };
}

/**
 * Records a TeacherSalaryPayment AND creates exactly ONE linked ExpenseRecord
 * (category: 'শিক্ষক সম্মানী', teacherSalaryPaymentId: sp.id).
 * Financial totals sum active expenses ONLY, preventing double-counting.
 */
export function recordTeacherSalaryPayment(
  data: AppData,
  payload: {
    teacherId: string;
    monthKey?: string;
    amount: number;
    dateISO?: string;
    method: PaymentMethod;
    mobileProvider?: MobileProvider;
    note?: string;
  },
  performedBy?: string
): { nextData: AppData; salaryPayment: TeacherSalaryPayment; expense: ExpenseRecord } {
  const teacher = (data.teachers || []).find((t) => t.id === payload.teacherId);
  if (!teacher) throw new Error('নির্বাচিত শিক্ষক খুঁজে পাওয়া যায়নি।');

  const amount = Math.round(Number(payload.amount) || 0);
  if (amount <= 0) throw new Error('সঠিক বেতনের পরিমাণ লিখুন।');

  const dateISO = payload.dateISO?.trim() || getTodayISO();
  const monthKey =
    payload.monthKey && /^\d{4}-\d{2}$/.test(payload.monthKey)
      ? payload.monthKey
      : data.settings.activeMonthKey || getCurrentMonthKey();
  const monthLabel = formatMonthLabelBn(monthKey);

  const salaryId = makeUid('sal');
  const expenseId = makeUid('exp');
  const provider =
    payload.method === 'mobile_banking' ? payload.mobileProvider || 'bKash' : undefined;

  const salaryPayment: TeacherSalaryPayment = {
    id: salaryId,
    teacherId: teacher.id,
    teacherNameSnapshot: teacher.name,
    monthKey,
    monthLabel,
    amount,
    dateISO,
    dateLabel: formatDateBn(dateISO),
    method: payload.method,
    mobileProvider: provider,
    note: payload.note?.trim() || undefined,
    expenseId,
    status: 'active',
  };

  const expense: ExpenseRecord = {
    id: expenseId,
    title: `শিক্ষক সম্মানী — ${teacher.name} (${monthLabel})`,
    category: 'শিক্ষক সম্মানী',
    amount,
    dateISO,
    dateLabel: formatDateBn(dateISO),
    method: payload.method,
    mobileProvider: provider,
    note: payload.note?.trim() || undefined,
    teacherSalaryPaymentId: salaryId,
    status: 'active',
  };

  return {
    nextData: {
      ...data,
      teacherSalaries: [salaryPayment, ...(data.teacherSalaries || [])],
      expenses: [expense, ...data.expenses],
      auditLogs: appendAuditLog(data, {
        entityType: 'teacher_salary',
        entityId: salaryId,
        action: 'create',
        summary: `শিক্ষক সম্মানী প্রদান: ${teacher.name} · ${monthLabel} (${formatCurrency(amount)})`,
        afterSnapshot: formatSalarySnapshot(salaryPayment),
        performedBy,
      }),
    },
    salaryPayment,
    expense,
  };
}

export function editTeacherSalaryPayment(
  data: AppData,
  salaryId: string,
  updates: {
    monthKey: string;
    amount: number;
    dateISO: string;
    method: PaymentMethod;
    mobileProvider?: MobileProvider;
    note?: string;
  },
  reason?: string,
  performedBy?: string
): AppData {
  const existing = (data.teacherSalaries || []).find((sp) => sp.id === salaryId);
  if (!existing) throw new Error('সম্মানী এন্ট্রি খুঁজে পাওয়া যায়নি।');
  if (!isActiveRecord(existing)) throw new Error('বাতিলকৃত সম্মানী সম্পাদনা করা যাবে না।');

  const amount = Math.round(Number(updates.amount) || 0);
  if (amount <= 0) throw new Error('সঠিক বেতনের পরিমাণ লিখুন।');

  const dateISO = updates.dateISO.trim() || existing.dateISO;
  const monthKey = /^\d{4}-\d{2}$/.test(updates.monthKey) ? updates.monthKey : existing.monthKey;
  const monthLabel = formatMonthLabelBn(monthKey);
  const provider =
    updates.method === 'mobile_banking' ? updates.mobileProvider || 'bKash' : undefined;
  const nowISO = getLocalTimestampISO();

  const updatedSalary: TeacherSalaryPayment = {
    ...existing,
    monthKey,
    monthLabel,
    amount,
    dateISO,
    dateLabel: formatDateBn(dateISO),
    method: updates.method,
    mobileProvider: provider,
    note: updates.note?.trim() || undefined,
    updatedAtISO: nowISO,
  };

  const nextExpenses = data.expenses.map((exp) =>
    exp.id === existing.expenseId || exp.teacherSalaryPaymentId === salaryId
      ? {
          ...exp,
          title: `শিক্ষক সম্মানী — ${existing.teacherNameSnapshot} (${monthLabel})`,
          amount,
          dateISO,
          dateLabel: formatDateBn(dateISO),
          method: updates.method,
          mobileProvider: provider,
          note: updates.note?.trim() || undefined,
          updatedAtISO: nowISO,
        }
      : exp
  );

  return {
    ...data,
    teacherSalaries: (data.teacherSalaries || []).map((sp) =>
      sp.id === salaryId ? updatedSalary : sp
    ),
    expenses: nextExpenses,
    auditLogs: appendAuditLog(data, {
      entityType: 'teacher_salary',
      entityId: salaryId,
      action: 'edit',
      summary: `শিক্ষক সম্মানী সংশোধন: ${existing.teacherNameSnapshot} · ${monthLabel} (${formatCurrency(amount)})`,
      beforeSnapshot: formatSalarySnapshot(existing),
      afterSnapshot: formatSalarySnapshot(updatedSalary),
      reason,
      performedBy,
    }),
  };
}

export function voidTeacherSalaryPayment(
  data: AppData,
  salaryId: string,
  reason?: string,
  performedBy?: string
): AppData {
  const existing = (data.teacherSalaries || []).find((sp) => sp.id === salaryId);
  if (!existing || !isActiveRecord(existing)) return data;

  const nowISO = getLocalTimestampISO();
  const voidReason = reason?.trim() || 'বাতিল করা হয়েছে';
  const voidedSalary: TeacherSalaryPayment = {
    ...existing,
    status: 'voided',
    voidReason,
    voidedAtISO: nowISO,
  };

  const nextExpenses = data.expenses.map((exp) =>
    exp.id === existing.expenseId || exp.teacherSalaryPaymentId === salaryId
      ? {
          ...exp,
          status: 'voided' as RecordStatus,
          voidReason,
          voidedAtISO: nowISO,
        }
      : exp
  );

  return {
    ...data,
    teacherSalaries: (data.teacherSalaries || []).map((sp) =>
      sp.id === salaryId ? voidedSalary : sp
    ),
    expenses: nextExpenses,
    auditLogs: appendAuditLog(data, {
      entityType: 'teacher_salary',
      entityId: salaryId,
      action: 'void',
      summary: `শিক্ষক সম্মানী বাতিল (Void): ${existing.teacherNameSnapshot} (${formatCurrency(existing.amount)})`,
      beforeSnapshot: formatSalarySnapshot(existing),
      afterSnapshot: formatSalarySnapshot(voidedSalary),
      reason: voidReason,
      performedBy,
    }),
  };
}

export interface TeacherPayrollRow {
  teacher: TeacherStaff;
  paidThisMonth: number;
  dueThisMonth: number;
  totalPaidAllTime: number;
  paymentCountThisMonth: number;
}

export function computeTeacherPayrollSummary(
  data: AppData,
  monthKey?: string
): {
  monthKey: string;
  monthLabel: string;
  rows: TeacherPayrollRow[];
  totalMonthlySalaryExpected: number;
  totalPaidThisMonth: number;
  totalDueThisMonth: number;
  totalPaidAllTime: number;
} {
  const targetMonthKey =
    monthKey && /^\d{4}-\d{2}$/.test(monthKey)
      ? monthKey
      : data.settings.activeMonthKey || getCurrentMonthKey();

  const activeSalaries = (data.teacherSalaries || []).filter(isActiveRecord);
  const teachers = data.teachers || [];

  let totalMonthlySalaryExpected = 0;
  let totalPaidThisMonth = 0;
  let totalDueThisMonth = 0;

  const rows: TeacherPayrollRow[] = teachers.map((teacher) => {
    const teacherPayments = activeSalaries.filter((sp) => sp.teacherId === teacher.id);
    const monthPayments = teacherPayments.filter((sp) => sp.monthKey === targetMonthKey);
    const paidThisMonth = monthPayments.reduce((s, p) => s + p.amount, 0);
    const totalPaidAllTime = teacherPayments.reduce((s, p) => s + p.amount, 0);
    const dueThisMonth = teacher.active
      ? Math.max(0, teacher.monthlySalary - paidThisMonth)
      : 0;

    if (teacher.active) {
      totalMonthlySalaryExpected += teacher.monthlySalary;
      totalDueThisMonth += dueThisMonth;
    }
    totalPaidThisMonth += paidThisMonth;

    return {
      teacher,
      paidThisMonth,
      dueThisMonth,
      totalPaidAllTime,
      paymentCountThisMonth: monthPayments.length,
    };
  });

  const totalPaidAllTime = activeSalaries.reduce((s, p) => s + p.amount, 0);

  return {
    monthKey: targetMonthKey,
    monthLabel: formatMonthLabelBn(targetMonthKey),
    rows,
    totalMonthlySalaryExpected,
    totalPaidThisMonth,
    totalDueThisMonth,
    totalPaidAllTime,
  };
}

// ============================================================
// 4. REFUND MANAGEMENT
// ============================================================

export function addRefundRecord(
  data: AppData,
  payload: {
    studentId: string;
    studentNameSnapshot?: string;
    amount: number;
    dateISO?: string;
    reason: RefundReason;
    feeType?: FeeType;
    relatedPaymentId?: string;
    method: PaymentMethod;
    mobileProvider?: MobileProvider;
    note?: string;
  },
  performedBy?: string
): { nextData: AppData; refund: RefundRecord } {
  const amount = Math.round(Number(payload.amount) || 0);
  if (amount <= 0) throw new Error('সঠিক রিফান্ডের পরিমাণ লিখুন।');

  const student = data.students.find((s) => s.id === payload.studentId);
  const studentName = student?.name || payload.studentNameSnapshot?.trim() || 'শিক্ষার্থী';
  if (!student && !payload.studentNameSnapshot?.trim()) {
    throw new Error('শিক্ষার্থী নির্বাচন করুন।');
  }

  const dateISO = payload.dateISO?.trim() || getTodayISO();
  const refund: RefundRecord = {
    id: makeUid('ref'),
    studentId: payload.studentId,
    studentNameSnapshot: studentName,
    amount,
    dateISO,
    dateLabel: formatDateBn(dateISO),
    reason: payload.reason,
    feeType: payload.feeType,
    relatedPaymentId: payload.relatedPaymentId || undefined,
    method: payload.method,
    mobileProvider: payload.method === 'mobile_banking' ? payload.mobileProvider || 'bKash' : undefined,
    note: payload.note?.trim() || undefined,
    status: 'active',
  };

  // If refunding excess deposit ('অতিরিক্ত জমা'), deduct from student.creditBalance
  const nextStudents =
    payload.reason === 'অতিরিক্ত জমা' && student
      ? data.students.map((s) => {
          if (s.id !== student.id) return s;
          const avail = Math.max(0, Math.round(s.creditBalance || 0));
          const deduct = Math.min(avail, amount);
          if (deduct <= 0) return s;
          return {
            ...s,
            creditBalance: Math.max(0, avail - deduct),
            creditHistory: [
              {
                id: makeUid('crd'),
                type: 'credit_refunded' as const,
                amount: deduct,
                refundId: refund.id,
                dateISO,
                note: `অতিরিক্ত জমা রিফান্ড (${formatCurrency(deduct)})`,
              },
              ...(s.creditHistory || []),
            ],
          };
        })
      : data.students;

  return {
    nextData: {
      ...data,
      students: nextStudents,
      refunds: [refund, ...(data.refunds || [])],
      auditLogs: appendAuditLog(data, {
        entityType: 'refund',
        entityId: refund.id,
        action: 'create',
        summary: `রিফান্ড প্রদান: ${refund.studentNameSnapshot} · ${refund.reason} (${formatCurrency(refund.amount)})`,
        afterSnapshot: formatRefundSnapshot(refund),
        reason: refund.reason,
        performedBy,
      }),
    },
    refund,
  };
}

export function updateRefundRecord(
  data: AppData,
  refundId: string,
  updates: {
    amount: number;
    dateISO: string;
    reason: RefundReason;
    method: PaymentMethod;
    mobileProvider?: MobileProvider;
    note?: string;
  },
  editReason?: string,
  performedBy?: string
): AppData {
  const existing = (data.refunds || []).find((r) => r.id === refundId);
  if (!existing) throw new Error('রিফান্ড এন্ট্রি খুঁজে পাওয়া যায়নি।');
  if (!isActiveRecord(existing)) throw new Error('বাতিলকৃত রিফান্ড সম্পাদনা করা যাবে না।');

  const amount = Math.round(Number(updates.amount) || 0);
  if (amount <= 0) throw new Error('সঠিক রিফান্ডের পরিমাণ লিখুন।');
  const dateISO = updates.dateISO.trim() || existing.dateISO;

  const updated: RefundRecord = {
    ...existing,
    amount,
    dateISO,
    dateLabel: formatDateBn(dateISO),
    reason: updates.reason,
    method: updates.method,
    mobileProvider: updates.method === 'mobile_banking' ? updates.mobileProvider || 'bKash' : undefined,
    note: updates.note?.trim() || undefined,
    updatedAtISO: getLocalTimestampISO(),
  };

  return {
    ...data,
    refunds: (data.refunds || []).map((r) => (r.id === refundId ? updated : r)),
    auditLogs: appendAuditLog(data, {
      entityType: 'refund',
      entityId: refundId,
      action: 'edit',
      summary: `রিফান্ড সংশোধন: ${existing.studentNameSnapshot} (${formatCurrency(updated.amount)})`,
      beforeSnapshot: formatRefundSnapshot(existing),
      afterSnapshot: formatRefundSnapshot(updated),
      reason: editReason,
      performedBy,
    }),
  };
}

export function voidRefundRecord(
  data: AppData,
  refundId: string,
  reason?: string,
  performedBy?: string
): AppData {
  const existing = (data.refunds || []).find((r) => r.id === refundId);
  if (!existing || !isActiveRecord(existing)) return data;

  const voidReason = reason?.trim() || 'বাতিল করা হয়েছে';
  const voided: RefundRecord = {
    ...existing,
    status: 'voided',
    voidReason,
    voidedAtISO: getLocalTimestampISO(),
  };

  // Restore creditBalance if this refund originally deducted from creditHistory
  const nextStudents = data.students.map((s) => {
    if (s.id !== existing.studentId) return s;
    const refundedEntry = (s.creditHistory || []).find(
      (c) => c.type === 'credit_refunded' && c.refundId === refundId
    );
    if (!refundedEntry) return s;
    return {
      ...s,
      creditBalance: Math.max(0, Math.round((s.creditBalance || 0) + refundedEntry.amount)),
      creditHistory: (s.creditHistory || []).filter((c) => c.refundId !== refundId),
    };
  });

  return {
    ...data,
    students: nextStudents,
    refunds: (data.refunds || []).map((r) => (r.id === refundId ? voided : r)),
    auditLogs: appendAuditLog(data, {
      entityType: 'refund',
      entityId: refundId,
      action: 'void',
      summary: `রিফান্ড বাতিল (Void): ${existing.studentNameSnapshot} (${formatCurrency(existing.amount)})`,
      beforeSnapshot: formatRefundSnapshot(existing),
      afterSnapshot: formatRefundSnapshot(voided),
      reason: voidReason,
      performedBy,
    }),
  };
}

// ============================================================
// 5. PAYMENT EDIT, VOID (NON-DESTRUCTIVE) & DUPLICATE DETECTION
// ============================================================

export function findDuplicatePaymentIds(payments: PaymentRecord[]): Set<string> {
  const buckets = new Map<string, string[]>();
  for (const p of payments) {
    if (!isActiveRecord(p)) continue;
    const key = [
      p.studentId || p.studentNameSnapshot,
      Math.round(p.amount),
      p.dateISO,
      p.feeType,
      p.otherFeeId || '',
    ].join('|');
    const arr = buckets.get(key);
    if (arr) arr.push(p.id);
    else buckets.set(key, [p.id]);
  }
  const dupIds = new Set<string>();
  for (const ids of buckets.values()) {
    if (ids.length > 1) {
      for (const id of ids) dupIds.add(id);
    }
  }
  return dupIds;
}

/**
 * Transactional payment edit:
 * 1) Reverses old payment's allocation on student / otherFeeItem
 * 2) Re-applies updated amount & month allocation
 * 3) Updates PaymentRecord with updatedAtISO
 * 4) Logs before/after snapshot in auditLogs
 */
export function editPayment(
  data: AppData,
  paymentId: string,
  updates: {
    amount: number;
    dateISO: string;
    forMonthKey?: string;
    method: PaymentMethod;
    mobileProvider?: MobileProvider;
    transactionId?: string;
    note?: string;
  },
  reason?: string,
  performedBy?: string
): { nextData: AppData; updatedPayment: PaymentRecord } {
  const existing = data.payments.find((p) => p.id === paymentId);
  if (!existing) throw new Error('পেমেন্ট রশিদ খুঁজে পাওয়া যায়নি।');
  if (!isActiveRecord(existing)) throw new Error('বাতিলকৃত পেমেন্ট সম্পাদনা করা যাবে না।');

  const newAmount = Math.round(Number(updates.amount) || 0);
  if (newAmount <= 0) throw new Error('সঠিক পেমেন্ট পরিমাণ লিখুন।');

  const dateISO = updates.dateISO.trim() || existing.dateISO;
  const activeMonthKey =
    data.settings.activeMonthKey || dateISO.slice(0, 7) || getCurrentMonthKey();
  const resolvedMonthKey =
    updates.forMonthKey && /^\d{4}-\d{2}$/.test(updates.forMonthKey)
      ? updates.forMonthKey
      : existing.forMonthKey || existing.dateISO.slice(0, 7);
  const resolvedMonthLabel =
    existing.feeType === 'tuition' ? formatMonthLabelBn(resolvedMonthKey) : existing.monthLabel;

  let nextStudents = data.students;
  let nextOtherFeeItems = data.otherFeeItems;
  let nextAppliedPrev = 0;
  let nextAppliedCurr = 0;

  if (existing.feeType === 'tuition') {
    nextStudents = data.students.map((s) => {
      if (s.id !== existing.studentId) return s;
      // Step 1: Restore old allocation
      let nextPrevDue = Math.max(0, s.previousDue + existing.appliedToPreviousDue);
      let nextPaidThisMonth = Math.max(0, s.paidThisMonth - existing.appliedToCurrentMonth);

      // Step 2: Re-apply new amount according to target month
      if (resolvedMonthKey < activeMonthKey) {
        nextAppliedPrev = Math.min(nextPrevDue, newAmount);
        nextPrevDue -= nextAppliedPrev;
        nextAppliedCurr = 0;
      } else if (resolvedMonthKey > activeMonthKey) {
        nextAppliedPrev = 0;
        nextAppliedCurr = 0;
      } else {
        let remaining = newAmount;
        if (nextPrevDue > 0) {
          nextAppliedPrev = Math.min(nextPrevDue, remaining);
          nextPrevDue -= nextAppliedPrev;
          remaining -= nextAppliedPrev;
        }
        nextAppliedCurr = remaining;
        nextPaidThisMonth += remaining;
      }

      return {
        ...s,
        previousDue: nextPrevDue,
        paidThisMonth: nextPaidThisMonth,
      };
    });
  } else if (existing.otherFeeId) {
    nextOtherFeeItems = data.otherFeeItems.map((f) => {
      if (f.id !== existing.otherFeeId) return f;
      const oldPaid = f.paidByStudent[existing.studentId] || 0;
      const reverted = Math.max(0, oldPaid - existing.amount);
      return {
        ...f,
        paidByStudent: {
          ...f.paidByStudent,
          [existing.studentId]: reverted + newAmount,
        },
      };
    });
  }

  const provider =
    updates.method === 'mobile_banking' ? updates.mobileProvider || 'bKash' : undefined;
  const nowISO = new Date().toISOString();
  const effectiveTz = resolveEffectiveTimeZone(
    existing.recordedTimeZone || data.settings.timeZone
  );
  const dateChanged = dateISO !== existing.dateISO;
  const nextWeekday = dateChanged ? getWeekdayNames(dateISO, effectiveTz) : null;
  const correctionEntry = {
    id: `corr-${Date.now()}`,
    correctedAtISO: nowISO,
    correctedTimeZone: effectiveTz,
    previousDateISO: existing.actualPaymentDateISO || existing.dateISO,
    newDateISO: dateISO,
    previousAmount: existing.amount,
    newAmount,
    reason: reason?.trim() || undefined,
    performedBy: performedBy || data.settings.directorName || 'শিক্ষক',
  };
  const updatedPayment: PaymentRecord = {
    ...existing,
    amount: newAmount,
    dateISO,
    dateLabel: formatDateBn(dateISO),
    paymentDateFormatted: formatDateDDMMYYYY(dateISO),
    paymentWeekdayEn: nextWeekday ? nextWeekday.weekdayEn : existing.paymentWeekdayEn,
    paymentWeekdayBn: nextWeekday ? nextWeekday.weekdayBn : existing.paymentWeekdayBn,
    // NEVER overwrite original recordedAtISO or original paymentTimestampISO!
    recordedAtISO: existing.recordedAtISO || existing.paymentTimestampISO,
    paymentTimestampISO: existing.paymentTimestampISO,
    actualPaymentDateISO: dateChanged ? dateISO : existing.actualPaymentDateISO,
    isHistoricalEntry: dateChanged ? true : existing.isHistoricalEntry,
    correctionHistory: [correctionEntry, ...(existing.correctionHistory || [])],
    forMonthKey: resolvedMonthKey,
    monthLabel: resolvedMonthLabel,
    method: updates.method,
    mobileProvider: provider,
    transactionId:
      updates.method === 'mobile_banking'
        ? updates.transactionId?.trim() || undefined
        : undefined,
    note: updates.note?.trim() || undefined,
    appliedToPreviousDue: nextAppliedPrev,
    appliedToCurrentMonth: nextAppliedCurr,
    updatedAtISO: getLocalTimestampISO(),
  };

  return {
    nextData: {
      ...data,
      students: nextStudents,
      otherFeeItems: nextOtherFeeItems,
      payments: data.payments.map((p) => (p.id === paymentId ? updatedPayment : p)),
      auditLogs: appendAuditLog(data, {
        entityType: 'payment',
        entityId: paymentId,
        action: 'edit',
        summary: `পেমেন্ট সংশোধন: ${existing.studentNameSnapshot} (${formatCurrency(existing.amount)} → ${formatCurrency(newAmount)}${dateChanged ? ` · তারিখ ${formatDateDDMMYYYY(existing.dateISO)} → ${formatDateDDMMYYYY(dateISO)}` : ''})`,
        beforeSnapshot: formatPaymentSnapshot(existing),
        afterSnapshot: formatPaymentSnapshot(updatedPayment),
        reason,
        performedBy,
      }),
    },
    updatedPayment,
  };
}

/**
 * Cancels/Voids a student payment without deleting history:
 * - Restores student's previousDue/paidThisMonth or otherFeeItem.paidByStudent
 * - Marks PaymentRecord status: 'voided'
 * - Appends audit log entry with reason & before/after snapshots
 */
export function voidPayment(
  data: AppData,
  paymentId: string,
  reason?: string,
  performedBy?: string
): AppData {
  const target = data.payments.find((p) => p.id === paymentId);
  if (!target || !isActiveRecord(target)) return data;

  let nextStudents = data.students;
  let nextOtherFeeItems = data.otherFeeItems;

  if (target.feeType === 'tuition') {
    nextStudents = data.students.map((s) => {
      if (s.id !== target.studentId) return s;
      const creditReverse = Math.max(0, Math.round(target.creditAdded || 0));
      return {
        ...s,
        previousDue: Math.max(0, s.previousDue + target.appliedToPreviousDue),
        paidThisMonth: Math.max(0, s.paidThisMonth - target.appliedToCurrentMonth),
        creditBalance: Math.max(0, Math.round((s.creditBalance || 0) - creditReverse)),
        creditHistory:
          creditReverse > 0
            ? (s.creditHistory || []).filter((c) => c.sourcePaymentId !== target.id)
            : s.creditHistory,
      };
    });
  } else if (target.otherFeeId) {
    nextOtherFeeItems = data.otherFeeItems.map((f) => {
      if (f.id !== target.otherFeeId) return f;
      const prevPaid = f.paidByStudent[target.studentId] || 0;
      return {
        ...f,
        paidByStudent: {
          ...f.paidByStudent,
          [target.studentId]: Math.max(0, prevPaid - target.amount),
        },
      };
    });
  }

  const voidReason = reason?.trim() || 'বাতিল করা হয়েছে';
  const voidedPayment: PaymentRecord = {
    ...target,
    status: 'voided',
    voidReason,
    voidedAtISO: getLocalTimestampISO(),
  };

  return {
    ...data,
    students: nextStudents,
    otherFeeItems: nextOtherFeeItems,
    payments: data.payments.map((p) => (p.id === paymentId ? voidedPayment : p)),
    auditLogs: appendAuditLog(data, {
      entityType: 'payment',
      entityId: paymentId,
      action: 'void',
      summary: `পেমেন্ট বাতিল (Void): ${target.studentNameSnapshot} (${formatCurrency(target.amount)})`,
      beforeSnapshot: formatPaymentSnapshot(target),
      afterSnapshot: formatPaymentSnapshot(voidedPayment),
      reason: voidReason,
      performedBy,
    }),
  };
}

// ============================================================
// 6. CSV EXPORTS
// ============================================================

function csvCell(v: string | number): string {
  return `"${String(v ?? '').replace(/"/g, '""')}"`;
}

export function exportAuditLogsCSV(logs: AuditLogEntry[]): string {
  const headers = ['সময়', 'ধরন', 'কার্যক্রম', 'সারসংক্ষেপ', 'পূর্বের তথ্য', 'নতুন তথ্য', 'কারণ', 'শিক্ষক/ব্যবহারকারী'];
  const rows = logs.map((l) => [
    l.timestampLabel,
    l.entityType,
    l.action,
    l.summary,
    l.beforeSnapshot || '',
    l.afterSnapshot || '',
    l.reason || '',
    l.performedBy,
  ]);
  return [headers, ...rows].map((r) => r.map(csvCell).join(',')).join('\n');
}

export function exportIncomesAndExpensesCSV(data: AppData): string {
  const headers = ['ধরন', 'তারিখ', 'শিরোনাম', 'ক্যাটাগরি', 'মাধ্যম', 'পরিমাণ', 'স্ট্যাটাস', 'কারণ/নোট'];
  const incomeRows = (data.incomes || []).map((i) => [
    'অন্যান্য আয়',
    i.dateISO,
    i.title,
    i.category,
    getShortMethodBn(i.method, i.mobileProvider),
    i.amount,
    isActiveRecord(i) ? 'সক্রিয়' : 'বাতিল (Void)',
    i.status === 'voided' ? i.voidReason || '' : i.note || '',
  ]);
  const expenseRows = data.expenses.map((e) => [
    'ব্যয়',
    e.dateISO,
    e.title,
    e.category,
    getShortMethodBn(e.method, e.mobileProvider),
    e.amount,
    isActiveRecord(e) ? 'সক্রিয়' : 'বাতিল (Void)',
    e.status === 'voided' ? e.voidReason || '' : e.note || '',
  ]);
  return [headers, ...incomeRows, ...expenseRows].map((r) => r.map(csvCell).join(',')).join('\n');
}
