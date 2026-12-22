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
  | 'other_fee'
  | 'payment_reminder'
  | 'collection_reminder';

export type ReminderType = 'due_reminder' | 'payment_reminder' | 'collection_reminder';

export type SyncStatus = 'local_only' | 'pending' | 'synced';

export type AppLockMethod = 'pin' | 'password' | 'pattern' | 'biometric';

export interface SecuritySettings {
  appLockEnabled: boolean;
  appLockMethods: AppLockMethod[];
  pinHash?: string; // salt:sha256hex (NEVER plaintext)
  passwordHash?: string; // salt:sha256hex (NEVER plaintext)
  patternHash?: string; // salt:sha256hex of joined node indices
  biometricEnabled?: boolean;
  biometricCredentialId?: string;
  autoLockMinutes: number; // 0 = immediate on hide, 1, 5, 15, 30
  transactionPinEnabled: boolean;
  transactionPinHash?: string; // separate salt:sha256hex from App Lock
  txFailedAttempts?: number;
  txLockedUntilMs?: number;
}

export interface CustomReminder {
  id: string;
  type: ReminderType;
  title: string;
  message: string;
  targetScope: 'all' | 'batch' | 'student';
  targetId?: string;
  scheduledDateISO: string; // YYYY-MM-DD
  scheduledTime: string; // HH:mm
  enabled: boolean;
  createdAtISO: string;
  lastSentAtISO?: string;
}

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

export type TimeFormat = '12h' | '24h';

export type LogoShape = 'circle' | 'square' | 'rounded' | 'rectangle' | 'original';

export interface LogoTransform {
  x: number; // percentage offset -50 to 50
  y: number; // percentage offset -50 to 50
  scale: number; // zoom 1 to 2.5
}

export interface SetupWizardState {
  completed: boolean;
  completedAtISO?: string;
  currentStep: number;
  skippedOptionalSteps: number[];
  draftUpdatedAtISO?: string;
  schemaVersion: number;
  autoCompletedFromExistingData?: boolean;
  draftTeacherName?: string;
  draftTeacherPhone?: string;
  draftTeacherBio?: string;
  draftSubjects?: string[];
  draftClassFrom?: string;
  draftClassTo?: string;
  draftClassesTaught?: string[];
  draftCenterName?: string;
  draftCenterAddress?: string;
  draftCenterPhone?: string;
  draftLogoDataUrl?: string;
  draftLogoShape?: LogoShape;
  draftLogoTransform?: LogoTransform;
  draftTimeZone?: string;
  draftTimeFormat?: TimeFormat;
  draftLanguage?: AppLanguage;
  draftThemeMode?: ThemeMode;
  draftSecurityConfigured?: boolean;
}

export interface AppUpdateState {
  lastCheckedAtISO?: string;
  status: 'idle' | 'checking' | 'up_to_date' | 'update_available' | 'error';
  installedVersion: string;
  installedBuild: number;
  latestVersion?: string;
  latestBuild?: number;
  releaseNotes?: string;
  releaseUrl?: string;
  downloadUrl?: string;
  expectedSha256?: string;
  apkSizeLabel?: string;
  publishedAtISO?: string;
  dismissedVersion?: string;
  errorMessage?: string;
  hasUpdate: boolean;
}

export interface PaymentCorrectionEntry {
  id: string;
  correctedAtISO: string;
  correctedTimeZone?: string;
  previousDateISO: string;
  newDateISO: string;
  previousAmount: number;
  newAmount: number;
  reason?: string;
  performedBy: string;
}

export interface CenterSettings {
  centerName: string;
  directorName: string; // শিক্ষক / পরিচালকের নাম
  phone: string;
  address: string;
  bio?: string; // শিক্ষকের পরিচয় / যোগ্যতা
  subjects?: string[]; // শিক্ষকের পড়ানোর বিষয়সমূহ
  classFrom?: string; // কোন শ্রেণি থেকে
  classTo?: string; // কোন শ্রেণি পর্যন্ত
  classesTaught?: string[]; // নির্বাচিত শ্রেণিসমূহ
  currentAcademicYear?: number; // e.g., 2026
  activeMonthLabel: string;
  activeMonthKey?: string; // YYYY-MM in device local timezone for auto monthly reset
  defaultPaymentDueDay?: number; // 1–31 default monthly tuition due day
  lastAutoRolloverAt?: string; // local ISO timestamp of last auto month reset
  language?: AppLanguage; // 'bn' | 'en' (default 'bn')
  themeMode?: ThemeMode; // 'light' | 'dark' | 'system' (default 'light')
  timeZone?: string; // IANA timezone e.g. 'Asia/Dhaka' or device default
  timeFormat?: TimeFormat; // '12h' | '24h' (default '12h')
  receiptNote: string;
  smsTemplate: string;
  logoDataUrl?: string;
  logoShape?: LogoShape;
  logoTransform?: LogoTransform;
  developerPhotoDataUrl?: string;
  lastBackupAt?: string;
  balanceResets?: BalanceResetOffsets;
  security?: SecuritySettings;
  lastSyncAttemptAt?: string;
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
  academyName?: string;
  bio?: string;
  subjects?: string[];
  classFrom?: string;
  classTo?: string;
  classesTaught?: string[];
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

export interface BatchScheduleChange {
  id: string;
  changedAtISO: string;
  effectiveDateISO: string;
  oldSchedule: string;
  newSchedule: string;
  oldTime: string;
  newTime: string;
  oldDaysPerWeek?: number;
  newDaysPerWeek?: number;
  note?: string;
}

export interface Batch {
  id: string;
  classId: string;
  className: string;
  name: string;
  subject: string;
  schedule: string;
  daysPerWeek?: number; // 3 | 4 | 5 | 6 (or custom)
  selectedDays?: string[]; // e.g. ['শনি', 'সোম', 'বুধ']
  startTime?: string; // HH:mm or formatted text
  endTime?: string;
  time: string;
  room: string;
  monthlyFee: number;
  startDateISO?: string;
  academicYear?: number; // e.g. 2026
  scheduleHistory?: BatchScheduleChange[];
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
  effectiveFromMonthKey?: string; // YYYY-MM (does not alter earlier months)
  oldFee: number;
  newFee: number;
  reason?: string;
}

export interface FeeDiscount {
  type: 'fixed' | 'percent';
  value: number;
  effectiveFromMonthKey?: string; // YYYY-MM
  note?: string;
}

export interface CreditLedgerEntry {
  id: string;
  type: 'credit_added' | 'credit_applied' | 'credit_refunded' | 'credit_adjusted';
  amount: number; // positive magnitude
  monthKey?: string; // YYYY-MM when applied to a month
  sourcePaymentId?: string;
  refundId?: string;
  dateISO: string;
  note?: string;
}

export interface BatchTransferRecord {
  id: string;
  fromBatchId: string;
  fromBatchName: string;
  toBatchId: string;
  toBatchName: string;
  effectiveDateISO: string;
  reason?: string;
  oldFee: number;
  newFee: number;
}

export interface AcademicYearRecord {
  id: string;
  academicYear: number;
  classId: string;
  className: string;
  batchIds: string[];
  batchNames: string[];
  attendancePct?: number;
  unpaidDueCarried?: number;
  outcome: 'promoted' | 'retained' | 'left';
  resultNote?: string;
  dateISO: string;
}

export interface Student {
  id: string;
  name: string;
  nameEn?: string; // optional English name for bilingual instant search
  initials: string;
  classId: string;
  className: string;
  academicYear?: number;
  academicStatus?: 'active' | 'left'; // প্রতিষ্ঠান ত্যাগী flag
  batchId: string; // primary batch (always kept synced with batchEnrollments[0].batchId)
  batchEnrollments?: StudentBatchEnrollment[]; // supports 1 or multiple batches with separate fees
  monthlyFee: number; // total monthly fee across all enrolled batches (before discount)
  feeDiscount?: FeeDiscount; // optional fixed or percentage discount
  paidThisMonth: number;
  previousDue: number;
  historicalDue?: number; // unpaid balance from prior academic year(s), kept separate
  creditBalance?: number; // advance overpayment credit available for adjustment
  autoCreditAdjust?: boolean; // default true; teacher can turn off for manual adjustment
  creditHistory?: CreditLedgerEntry[];
  transferHistory?: BatchTransferRecord[];
  academicHistory?: AcademicYearRecord[];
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
  systemTransactionId?: string; // unique internal TXN-YYYYMMDD-XXXXXX id
  idempotencyKey?: string; // prevents duplicate double-submit
  studentId: string;
  studentNameSnapshot: string;
  batchNameSnapshot?: string;
  amount: number;
  dateISO: string;
  dateLabel: string;
  paymentDateFormatted?: string; // DD-MM-YYYY
  paymentTimeLabel?: string; // 12-hour formatted time (e.g. 03:45 PM)
  paymentTime24?: string; // 24-hour HH:mm:ss
  paymentWeekdayEn?: string; // e.g. Monday
  paymentWeekdayBn?: string; // e.g. সোমবার
  paymentTimestampISO?: string; // full ISO timestamp of payment event (auto-captured)
  recordedAtISO?: string; // immutable original entry creation ISO timestamp (never overwritten)
  recordedTimeZone?: string; // e.g. Asia/Dhaka or device local timezone
  isHistoricalEntry?: boolean; // true if manually backdated/historical entry
  actualPaymentDateISO?: string; // actual payment date when corrected or backdated
  correctionHistory?: PaymentCorrectionEntry[]; // permanent authorized edit/correction trail
  monthLabel: string; // tuition month(s) or billing period
  forMonthKey?: string; // primary YYYY-MM billing month targeted by this payment
  forMonthKeys?: string[]; // supports multi-month payment in one receipt
  monthAllocations?: { monthKey: string; amount: number }[]; // exact split per month
  creditAdded?: number; // excess amount added to student.creditBalance
  creditUsed?: number; // credit balance consumed alongside this payment
  pinVerified?: boolean; // true when confirmed via Transaction PIN
  feeType: FeeType; // strictly separate ledger: 'tuition' | 'other'
  categoryLabel: string; // e.g. 'মাসিক বেতন' or OtherFeeItem title
  otherFeeId?: string;
  method: PaymentMethod;
  mobileProvider?: MobileProvider; // only when method === 'mobile_banking'
  transactionId?: string; // optional external reference for mobile banking
  receiptNo: string;
  note?: string; // reference/notes
  appliedToPreviousDue: number;
  appliedToCurrentMonth: number;
  status?: RecordStatus; // undefined/'active' = valid, 'voided' = cancelled
  voidReason?: string;
  voidedAtISO?: string;
  updatedAtISO?: string;
  syncStatus?: SyncStatus;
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
  customReminders?: CustomReminder[];
}

export interface StudentOtherFeeDue {
  feeItem: OtherFeeItem;
  totalAmount: number;
  paidAmount: number;
  dueAmount: number;
}

export interface StudentLedgerSummary {
  monthlyFee: number;
  effectiveMonthlyFee: number; // after discount
  discountAmount: number;
  previousTuitionDue: number;
  historicalDue: number;
  currentMonthTuitionPaid: number;
  currentMonthTuitionDue: number;
  totalTuitionDue: number;
  totalTuitionPaid: number;
  creditBalance: number;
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
  creditApplied: number;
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
  forMonthKeys?: string[]; // supports multi-month tuition selection
  idempotencyKey?: string; // prevents duplicate double-submission
  pinVerified?: boolean;
  otherFeeId?: string;
  method: PaymentMethod;
  mobileProvider?: MobileProvider;
  transactionId?: string;
  dateISO: string;
  note?: string;
  isHistoricalEntry?: boolean;
  actualPaymentDateISO?: string;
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
