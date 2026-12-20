import type {
  AppData,
  ExpenseCategory,
  IncomeCategory,
  MobileProvider,
  OtherFeeCategory,
  RefundReason,
} from '../types';
import {
  BN_FULL_MONTHS,
  formatMonthLabel,
  fromBnDigits,
  getDeviceTimeZone,
  getLocalMonthKey,
  parseMonthLabelToKey,
  shiftMonthKey,
  toBnDigits,
} from '../utils/dateSystem';

export const APP_NAME_BN = 'BatchFee';
export const APP_NAME_EN = 'BatchFee';
export const APP_VERSION = '1.0.2';

export const STORAGE_KEY = 'hishabi_coaching_db_v2';
export const LEGACY_STORAGE_KEYS = ['pratyay_coaching_db_v1'];
export const CURRENT_DATA_VERSION = 2;

export const DEFAULT_SMS_TEMPLATE =
  'আসসালামু আলাইকুম {guardianName}। {centerName} থেকে জানানো যাচ্ছে যে, {studentName} ({className}, {batchName})-এর {month} পর্যন্ত পূর্বের বকেয়া {previousDue}, চলতি মাসের বেতন বাকি {currentTuitionDue}, অন্যান্য ফি বাকি {otherFeeDue} এবং মোট পরিশোধযোগ্য {totalDue}। অনুগ্রহ করে সুবিধাজনক সময়ে পরিশোধ করবেন। যোগাযোগ: {phone}';

export const OTHER_FEE_CATEGORIES: OtherFeeCategory[] = [
  'ভর্তি ফি',
  'পরীক্ষার ফি',
  'মাসিক টেস্ট ফি',
  'অর্ধ-বার্ষিক পরীক্ষা ফি',
  'বার্ষিক পরীক্ষা ফি',
  'শিট ফি',
  'স্টাডি ম্যাটেরিয়াল ফি',
  'স্পেশাল ক্লাস ফি',
  'কাস্টম ফি',
];

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'রুম ভাড়া',
  'শিক্ষক সম্মানী',
  'বিদ্যুৎ ও ইন্টারনেট',
  'প্রিন্ট ও শিট',
  'আপ্যায়ন ও অন্যান্য',
];

export const INCOME_CATEGORIES: IncomeCategory[] = [
  'অন্যান্য আয়',
  'ভর্তি ফর্ম বিক্রি',
  'বই ও নোট বিক্রি',
  'বিশেষ ব্যাচ / কোচিং',
  'অনুদান ও অন্যান্য',
];

export const REFUND_REASONS: RefundReason[] = [
  'অতিরিক্ত জমা',
  'ভর্তি বাতিল',
  'ভুল পেমেন্ট',
  'ব্যাচ বন্ধ',
  'অন্যান্য',
];

export const MOBILE_PROVIDERS: { id: MobileProvider; label: string }[] = [
  { id: 'bKash', label: 'bKash (বিকাশ)' },
  { id: 'Nagad', label: 'Nagad (নগদ)' },
  { id: 'Rocket', label: 'Rocket (রকেট)' },
  { id: 'Other', label: 'Other (অন্যান্য)' },
];

export const AVATAR_TONES = [
  '#0B3B8C',
  '#1D4ED8',
  '#B45309',
  '#0E5A6D',
  '#3730A3',
  '#047857',
  '#B91C1C',
];

export {
  BN_FULL_MONTHS,
  fromBnDigits,
  getDeviceTimeZone,
  parseMonthLabelToKey,
  shiftMonthKey,
  toBnDigits,
};

export function getCurrentMonthKey(date = new Date()): string {
  return getLocalMonthKey(date);
}

export function formatMonthLabelBn(monthKey: string): string {
  return formatMonthLabel(monthKey, 'bn');
}

export function buildMonthKeyOptions(
  referenceMonthKey = getCurrentMonthKey(),
  pastMonths = 12,
  futureMonths = 12
): { key: string; label: string }[] {
  const options: { key: string; label: string }[] = [];
  for (let offset = -pastMonths; offset <= futureMonths; offset += 1) {
    const key = shiftMonthKey(referenceMonthKey, offset);
    options.push({ key, label: formatMonthLabelBn(key) });
  }
  return options;
}

export function getCurrentMonthLabelBn(date = new Date()): string {
  return formatMonthLabel(getLocalMonthKey(date), 'bn');
}

export function buildMonthOptions(baseDate = new Date()): string[] {
  const options: string[] = [];
  for (let offset = -12; offset <= 12; offset += 1) {
    const key = shiftMonthKey(getLocalMonthKey(baseDate), offset);
    options.push(formatMonthLabelBn(key));
  }
  return options;
}

export const FEE_REFERENCE_AMOUNTS = [
  300, 500, 700, 800, 1000, 1200, 1500, 1800, 2000, 2500, 3000, 3500, 4000, 4500, 5000,
];

export const DAYS_PER_WEEK_OPTIONS = [3, 4, 5, 6];

export const WEEK_DAYS_BN = ['শনি', 'রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র'];

export const CLASS_LEVEL_PRESETS = [
  'Class 1',
  'Class 2',
  'Class 3',
  'Class 4',
  'Class 5',
  'Class 6',
  'Class 7',
  'Class 8',
  'Class 9',
  'Class 10',
  'SSC',
  'Class 11',
  'Class 12',
  'HSC',
  'Admission',
];

export const SUBJECT_PRESETS = [
  'বাংলা',
  'ইংরেজি',
  'গণিত',
  'উচ্চতর গণিত',
  'বিজ্ঞান',
  'পদার্থবিজ্ঞান',
  'রসায়ন',
  'জীববিজ্ঞান',
  'ICT',
  'হিসাববিজ্ঞান',
  'ফিন্যান্স ও ব্যাংকিং',
  'ব্যবসায় উদ্যোগ',
  'অর্থনীতি',
  'পৌরনীতি',
  'ইতিহাস ও বিশ্বসভ্যতা',
  'ভূগোল',
];

export const MONTH_OPTIONS = buildMonthOptions();

/**
 * Clean empty database structure for first-time launch.
 * Zero demo or sample records are ever seeded automatically.
 */
export function createEmptyAppData(now = new Date()): AppData {
  const activeMonthKey = getCurrentMonthKey(now);
  return {
    version: CURRENT_DATA_VERSION,
    settings: {
      centerName: APP_NAME_BN,
      directorName: '',
      phone: '',
      address: '',
      subjects: [],
      classesTaught: [],
      currentAcademicYear: now.getFullYear(),
      activeMonthKey,
      activeMonthLabel: formatMonthLabelBn(activeMonthKey),
      defaultPaymentDueDay: 10,
      language: 'bn',
      themeMode: 'light',
      receiptNote: 'পেমেন্ট পরিশোধের জন্য ধন্যবাদ। রশিদটি সংরক্ষণ করুন।',
      smsTemplate: DEFAULT_SMS_TEMPLATE,
    },
    classes: [],
    batches: [],
    students: [],
    otherFeeItems: [],
    payments: [],
    incomes: [],
    expenses: [],
    teachers: [],
    teacherSalaries: [],
    refunds: [],
    auditLogs: [],
    attendance: [],
    customReminders: [],
  };
}
