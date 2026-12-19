import type {
  AppData,
  ExpenseCategory,
  IncomeCategory,
  MobileProvider,
  OtherFeeCategory,
  RefundReason,
} from '../types';

export const APP_NAME_BN = 'হিসাবি';
export const APP_NAME_EN = 'Hishabi';
export const APP_VERSION = '1.0.0';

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
  '#0F6B50',
  '#1D4ED8',
  '#B45309',
  '#0E5A6D',
  '#3730A3',
  '#047857',
  '#B91C1C',
];

export const BN_FULL_MONTHS = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
];

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBnDigits(num: number | string): string {
  return String(num).replace(/\d/g, (d) => BN_DIGITS[Number(d)] || d);
}

export function fromBnDigits(input: string): string {
  return input.replace(/[০-৯]/g, (ch) => {
    const idx = BN_DIGITS.indexOf(ch);
    return idx >= 0 ? String(idx) : ch;
  });
}

export function getDeviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local';
  } catch {
    return 'Local';
  }
}

export function getCurrentMonthKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function formatMonthLabelBn(monthKey: string): string {
  const m = /^(\d{4})-(\d{2})$/.exec(monthKey.trim());
  if (!m) return monthKey;
  const year = Number(m[1]);
  const monthIdx = Number(m[2]) - 1;
  const monthName = BN_FULL_MONTHS[monthIdx];
  if (!monthName) return monthKey;
  return `${monthName} ${toBnDigits(year)}`;
}

export function parseMonthLabelToKey(label?: string): string | undefined {
  if (!label) return undefined;
  const trimmed = label.trim();
  if (/^\d{4}-\d{2}$/.test(trimmed)) return trimmed;
  const normalized = fromBnDigits(trimmed);
  const yearMatch = /(\d{4})/.exec(normalized);
  if (!yearMatch) return undefined;
  const year = yearMatch[1];
  const monthIdx = BN_FULL_MONTHS.findIndex((bnName) => normalized.includes(bnName));
  if (monthIdx < 0) return undefined;
  return `${year}-${String(monthIdx + 1).padStart(2, '0')}`;
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const m = /^(\d{4})-(\d{2})$/.exec(monthKey.trim());
  if (!m) return monthKey;
  const d = new Date(Number(m[1]), Number(m[2]) - 1 + deltaMonths, 1);
  return getCurrentMonthKey(d);
}

export function buildMonthKeyOptions(
  referenceMonthKey = getCurrentMonthKey(),
  pastMonths = 11,
  futureMonths = 3
): { key: string; label: string }[] {
  const options: { key: string; label: string }[] = [];
  for (let offset = -pastMonths; offset <= futureMonths; offset += 1) {
    const key = shiftMonthKey(referenceMonthKey, offset);
    options.push({ key, label: formatMonthLabelBn(key) });
  }
  return options;
}

export function getCurrentMonthLabelBn(date = new Date()): string {
  const monthName = BN_FULL_MONTHS[date.getMonth()] || BN_FULL_MONTHS[0];
  return `${monthName} ${toBnDigits(date.getFullYear())}`;
}

export function buildMonthOptions(baseDate = new Date()): string[] {
  const options: string[] = [];
  for (let offset = -11; offset <= 3; offset += 1) {
    const d = new Date(baseDate.getFullYear(), baseDate.getMonth() + offset, 1);
    options.push(getCurrentMonthLabelBn(d));
  }
  return options;
}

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
      activeMonthKey,
      activeMonthLabel: formatMonthLabelBn(activeMonthKey),
      defaultPaymentDueDay: 10,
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
  };
}
