export type NavTab = 'home' | 'students' | 'batches' | 'accounts' | 'more';

export type AccountsSubTab = 'collect' | 'other_fees' | 'ledger' | 'expenses' | 'reports';

export type PaymentStatus = 'paid' | 'partial' | 'due';

// Revised Payment Method specification: Cash or Mobile Banking (record-keeping only)
export type PaymentMethod = 'cash' | 'mobile_banking';

export type MobileProvider = 'bKash' | 'Nagad' | 'Rocket' | 'Other';

export type FeeType = 'tuition' | 'other';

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

export type AssignScope = 'student' | 'batch' | 'class';

export type NotificationKind =
  | 'tuition_due'
  | 'overdue'
  | 'exam_fee'
  | 'sheet_fee'
  | 'other_fee';

export interface CenterSettings {
  centerName: string;
  directorName: string; // শিক্ষক / পরিচালকের নাম
  phone: string;
  address: string;
  activeMonthLabel: string;
  activeMonthKey?: string; // YYYY-MM in device local timezone for auto monthly reset
  lastAutoRolloverAt?: string; // local ISO timestamp of last auto month reset
  receiptNote: string;
  smsTemplate: string;
  logoDataUrl?: string;
  lastBackupAt?: string;
}

export interface CoachingClass {
  id: string;
  name: string;
  description?: string;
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
  batchId: string;
  monthlyFee: number;
  paidThisMonth: number;
  previousDue: number;
  studentPhone?: string;
  guardianName: string;
  guardianRelation: string;
  phone: string; // Guardian phone
  address?: string;
  joinedDate: string;
  avatarTone: string;
  active: boolean;
  feeHistory: FeeChangeRecord[];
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
  expenses: ExpenseRecord[];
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
  totalStudents: number;
  inactiveStudents: number;
  totalClasses: number;
  activeBatches: number;
  monthlyExpectedTuition: number;
  tuitionCollected: number;
  otherFeeCollected: number;
  totalCollected: number;
  dailyIncome: number;
  monthlyIncome: number;
  monthlyTuitionIncome: number;
  monthlyOtherIncome: number;
  sixMonthIncome: number;
  sixMonthPotentialIncome: number;
  yearlyIncome: number;
  yearlyPotentialIncome: number;
  totalExpense: number;
  netBalance: number;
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
}
