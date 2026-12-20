export type NavTab = 'home' | 'students' | 'batches' | 'accounts' | 'more';

export type AccountsSubTab =
  | 'collect'
  | 'other_fees'
  | 'ledger'
  | 'expenses'
  | 'teachers'
  | 'refunds'
  | 'audit'
  | 'reports';

export type PaymentStatus = 'paid' | 'partial' | 'due';

// Revised Payment Method specification: Cash or Mobile Banking (record-keeping only)
export type PaymentMethod = 'cash' | 'mobile_banking';

export type MobileProvider = 'bKash' | 'Nagad' | 'Rocket' | 'Other';

export type FeeType = 'tuition' | 'other';

export type RecordStatus = 'active' | 'voided';

export type OtherFeeCategory =
  | 'ভর্তি ফি'
  | 'পরীক্ষার ফি'
  | 'মাসিক টেস্ট ফি'
  | 'অর্ধ-বার্ষিক পরীক্ষা ফি'
  | 'বার্ষিক পরীক্ষা ফি'
  | 'শিট ফি'
  | 'স্টাডি ম্যাটেরিয়াল ফি'
  | 'স্পেশাল ক্লাস ফি'
  | 'কাস্টম ফি';

export type ExpenseCategory =
  | 'রুম ভাড়া'
  | 'শিক্ষক সম্মানী'
  | 'বিদ্যুৎ ও ইন্টারনেট'
  | 'প্রিন্ট ও শিট'
  | 'আপ্যায়ন ও অন্যান্য';

export type IncomeCategory =
  | 'অন্যান্য আয়'
  | 'ভর্তি ফর্ম বিক্রি'
  | 'বই ও নোট বিক্রি'
  | 'বিশেষ ব্যাচ / কোচিং'
  | 'অনুদান ও অন্যান্য';

export type RefundReason =
  | 'অতিরিক্ত জমা'
  | 'ভর্তি বাতিল'
  | 'ভুল পেমেন্ট'
  | 'ব্যাচ বন্ধ'
  | 'অন্যান্য';

export type AuditEntityType =
  | 'payment'
  | 'income'
  | 'expense'
  | 'refund'
  | 'teacher_salary'
  | 'teacher'
  | 'student';

export type AuditAction = 'create' | 'edit' | 'void' | 'restore';

export type AssignScope = 'student' | 'batch' | 'class';

export type NotificationKind =
  | 'tuition_due'
  | 'overdue'
  | 'exam_fee'
  | 'sheet_fee'
  | 'other_fee';

export interface BalanceResetOffsets {
  monthlyIncomeOffset?: number;
  monthlyTuitionOffset?: number;
  monthlyOtherOffset?: number;
  monthlyResetMonthKey?: string; // YYYY-MM; auto-clears when month changes

  yearlyIncomeOffset?: number;
  yearlyResetYearKey?: string; // YYYY; auto-clears when calendar year changes

  totalIncomeOffset?: number;
  totalTuitionOffset?: number;
  totalOtherOffset?: number;

  netBalanceOffset?: number;

  lastMonthlyResetAt?: string;
  lastYearlyResetAt?: string;
  lastTotalResetAt?: string;
  lastNetResetAt?: string;
}

export type AppLanguage = 'bn' | 'en';

export type ThemeMode = 'light' | 'dark' | 'system';

export interface CenterSettings {
  centerName: string;
  directorName: string; // শিক্ষক / পরিচালকের নাম
  phone: string;
  address: string;
  activeMonthLabel: string;
  activeMonthKey?: string; // YYYY-MM in device local timezone for auto monthly reset
  defaultPaymentDueDay?: number; // 1–31 default monthly tuition due day
  lastAutoRolloverAt?: string; // local ISO timestamp of last auto month reset
  language?: AppLanguage; // 'bn' | 'en' (default 'bn')
  themeMode?: ThemeMode; // 'light' | 'dark' | 'system' (default 'light')
  receiptNote: string;
  smsTemplate: string;
  logoDataUrl?: string;
  lastBackupAt?: string;
  balanceResets?: BalanceResetOffsets;
}

export interface CoachingClass {
  id: string;
  name: string;
  description?: string;
}

export interface TeacherAccount {
  id: string;
  name: string;
  phone?: string;
  createdAtISO: string;
}

export interface TeacherStaff {
  id: string;
  name: string;
  phone: string;
  subject?: string;
  address?: string;
  joinedDate: string;
  monthlySalary: number;
  active: boolean;
  note?: string;
}

export interface TeacherSalaryPayment {
  id: string;
  teacherId: string;
  teacherNameSnapshot: string;
  monthKey: string; // YYYY-MM
  monthLabel: string;
  amount: number;
  dateISO: string;
  dateLabel: string;
  method: PaymentMethod;
  mobileProvider?: MobileProvider;
  note?: string;
  expenseId?: string; // linked ExpenseRecord so salary is never double-counted
  status?: RecordStatus;
  voidReason?: string;
  voidedAtISO?: string;
  updatedAtISO?: string;
}

export interface Batch {
  id: string;
  classId: string;
  className: string;
  name: string;
  subject: string;
  schedule: string;
  time: string;
  room: string;
  monthlyFee: number;
  active?: boolean; // undefined/true = সক্রিয়, false = বন্ধ
}

export interface StudentBatchEnrollment {
  batchId: string;
  monthlyFee: number;
  joinedDate?: string;
}

export interface FeeChangeRecord {
  id: string;
  dateISO: string;
  oldFee: number;
  newFee: number;
  reason?: string;
}

export interface Student {
  id: string;
  name: string;
  initials: string;
  classId: string;
  className: string;
  batchId: string; // primary batch (always kept synced with batchEnrollments[0].batchId)
  batchEnrollments?: StudentBatchEnrollment[]; // supports 1 or multiple batches with separate fees
  monthlyFee: number; // total monthly fee across all enrolled batches
  paidThisMonth: number;
  previousDue: number;
  paymentDueDay?: number; // 1–31 monthly due date for reminders
  fatherName?: string; // optional father's name
  studentPhone?: string;
  guardianName: string;
  guardianRelation: string;
  phone: string; // primary mobile / guardian phone
  address?: string;
  joinedDate: string;
  avatarTone: string;
  active: boolean;
  feeHistory: FeeChangeRecord[];
  tuitionWaivedThroughMonthKey?: string; // YYYY-MM; months <= this key have 0 tuition due after clearing dues
}

export interface OtherFeeItem {
  id: string;
  title: string;
  category: OtherFeeCategory;
  amount: number;
  assignedScope: AssignScope;
  targetId: string; // studentId, batchId, or classId
  studentIds: string[]; // resolved snapshot of assigned students
  dueDateISO?: string;
  createdAtISO: string;
  note?: string;
  paidByStudent: Record<string, number>;
}

export interface PaymentRecord {
  id: string;
  studentId: string;
  studentNameSnapshot: string;
  batchNameSnapshot?: string;
  amount: number;
  dateISO: string;
  dateLabel: string;
  monthLabel: string; // tuition month or billing period
  forMonthKey?: string; // YYYY-MM billing month targeted by this payment
  feeType: FeeType; // strictly separate ledger: 'tuition' | 'other'
  categoryLabel: string; // e.g. 'মাসিক বেতন' or OtherFeeItem title
  otherFeeId?: string;
  method: PaymentMethod;
  mobileProvider?: MobileProvider; // only when method === 'mobile_banking'
  transactionId?: string; // optional reference for mobile banking
  receiptNo: string;
  note?: string; // reference/notes
  appliedToPreviousDue: number;
  appliedToCurrentMonth: number;
  status?: RecordStatus; // undefined/'active' = valid, 'voided' = cancelled
  voidReason?: string;
  voidedAtISO?: string;
  updatedAtISO?: string;
}

export interface IncomeRecord {
  id: string;
  title: string;
  category: IncomeCategory;
  amount: number;
  dateISO: string;
  dateLabel: string;
  method: PaymentMethod;
  mobileProvider?: MobileProvider;
  note?: string;
  status?: RecordStatus;
  voidReason?: string;
  voidedAtISO?: string;
  updatedAtISO?: string;
}

export interface ExpenseRecord {
  id: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  dateISO: string;
  dateLabel: string;
  method: PaymentMethod;
  mobileProvider?: MobileProvider;
  note?: string;
  teacherSalaryPaymentId?: string; // links to TeacherSalaryPayment to prevent double-counting
  status?: RecordStatus;
  voidReason?: string;
  voidedAtISO?: string;
  updatedAtISO?: string;
}

export interface RefundRecord {
  id: string;
  studentId: string;
  studentNameSnapshot: string;
  amount: number;
  dateISO: string;
  dateLabel: string;
  reason: RefundReason;
  feeType?: FeeType;
  relatedPaymentId?: string;
  method: PaymentMethod;
  mobileProvider?: MobileProvider;
  note?: string;
  status?: RecordStatus;
  voidReason?: string;
  voidedAtISO?: string;
  updatedAtISO?: string;
}

export interface AuditLogEntry {
  id: string;
  entityType: AuditEntityType;
  entityId: string;
  action: AuditAction;
  summary: string;
  beforeSnapshot?: string;
  afterSnapshot?: string;
  reason?: string;
  performedBy: string;
  timestampISO: string; // local YYYY-MM-DDTHH:mm:ss
  timestampLabel: string;
}

export interface AttendanceSession {
  id: string;
  batchId: string;
  dateISO: string;
  presentStudentIds: string[];
  absentStudentIds: string[];
}

export interface AppData {
  version: number;
  settings: CenterSettings;
  classes: CoachingClass[];
  batches: Batch[];
  students: Student[];
  otherFeeItems: OtherFeeItem[];
  payments: PaymentRecord[];
  incomes?: IncomeRecord[];
  expenses: ExpenseRecord[];
  teachers?: TeacherStaff[];
  teacherSalaries?: TeacherSalaryPayment[];
  refunds?: RefundRecord[];
  auditLogs?: AuditLogEntry[];
  attendance: AttendanceSession[];
}

export interface StudentOtherFeeDue {
  feeItem: OtherFeeItem;
  totalAmount: number;
  paidAmount: number;
  dueAmount: number;
}

export interface StudentLedgerSummary {
  monthlyFee: number;
  previousTuitionDue: number;
  currentMonthTuitionPaid: number;
  currentMonthTuitionDue: number;
  totalTuitionDue: number;
  totalTuitionPaid: number;
  otherFeesAssignedTotal: number;
  otherFeesPaid: number;
  otherFeesDue: number;
  totalRefunded: number;
  totalPaidAll: number;
  totalDueAll: number;
  otherFeeDetails: StudentOtherFeeDue[];
  status: PaymentStatus;
}

export interface MonthlyIncomePoint {
  monthKey: string;
  label: string;
  tuitionIncome: number;
  otherIncome: number;
  extraIncome: number;
  totalIncome: number;
  count: number;
}

export interface StudentMonthEntry {
  monthKey: string;
  label: string;
  expected: number;
  paid: number;
  due: number;
  status: PaymentStatus;
  isCurrent: boolean;
  isAdvance: boolean;
}

export interface StudentMonthlyTracking {
  startMonthKey: string;
  currentMonthKey: string;
  totalMonthsElapsed: number;
  paidMonthsCount: number;
  partialMonthsCount: number;
  dueMonthsCount: number;
  advanceMonthsCount: number;
  totalTuitionCollected: number;
  totalOtherCollected: number;
  totalCollectedAllTime: number;
  totalDueAll: number;
  months: StudentMonthEntry[];
}

export interface DashboardSummary {
  totalStudents: number; // active students count (preserved for backwards compat)
  allStudentsCount: number; // active + inactive total students
  inactiveStudents: number;
  totalClasses: number;
  activeBatches: number; // open/active batches only
  totalBatches: number; // active + closed batches
  monthlyExpectedTuition: number;
  tuitionCollected: number;
  otherFeeCollected: number;
  extraIncomeTotal: number; // active IncomeRecord sum
  totalCollected: number; // tuition + other + extra (after display reset offsets)
  grossIncomeRaw: number; // tuition + other + extra (before offsets)
  dailyIncome: number;
  dailyExtraIncome: number;
  dailyExpense: number;
  dailyRefund: number;
  dailyProfit: number;
  monthlyIncome: number;
  monthlyTuitionIncome: number;
  monthlyOtherIncome: number;
  monthlyExtraIncome: number;
  monthlyExpense: number;
  monthlyRefund: number;
  monthlyProfit: number;
  sixMonthIncome: number;
  sixMonthPotentialIncome: number;
  yearlyIncome: number;
  yearlyExtraIncome: number;
  yearlyExpense: number;
  yearlyRefund: number;
  yearlyProfit: number;
  yearlyPotentialIncome: number;
  totalExpense: number; // active ExpenseRecord sum (includes linked teacher salaries ONCE)
  totalRefunds: number; // active RefundRecord sum
  totalTeacherSalaryPaid: number; // active TeacherSalaryPayment sum (subset of totalExpense)
  totalTeacherSalaryDue: number; // sum of active teachers' unpaid monthly salaries for active month
  netBalance: number; // grossIncomeRaw - totalExpense - totalRefunds - netBalanceOffset
  tuitionDueTotal: number;
  otherFeeDueTotal: number;
  totalDue: number;
  collectionRate: number;
  paidCount: number;
  partialCount: number;
  dueCount: number;
}

export interface PaymentInput {
  studentId: string;
  amount: string;
  feeType: FeeType;
  monthLabel: string;
  forMonthKey?: string;
  otherFeeId?: string;
  method: PaymentMethod;
  mobileProvider?: MobileProvider;
  transactionId?: string;
  dateISO: string;
  note?: string;
}

export interface BatchSummary {
  batch: Batch;
  studentCount: number;
  expected: number;
  collected: number;
  tuitionDue: number;
  otherFeeDue: number;
  totalDue: number;
  collectionRate: number;
  dueStudents: number;
}

export interface ClassSummary {
  coachingClass: CoachingClass;
  batchCount: number;
  studentCount: number;
  expected: number;
  collected: number;
  tuitionDue: number;
  otherFeeDue: number;
  totalDue: number;
  collectionRate: number;
}

export interface NotificationItem {
  id: string;
  kind: NotificationKind;
  studentId: string;
  studentName: string;
  className: string;
  batchName: string;
  guardianName: string;
  phone: string;
  title: string;
  subtitle: string;
  amount: number;
  dueDateISO?: string;
  otherFeeId?: string;
  dueMonthsCount?: number;
  dueMonthLabels?: string[];
  dueDay?: number;
  isDueDateReached?: boolean;
}
