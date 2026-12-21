/**
 * Bilingual Language System (বাংলা & English) for BatchFee.
 * Provides typed translations for core views/controls AND a lossless,
 * reversible DOM phrase translator for secondary views and modals so every
 * screen, button, menu, notification, report, calendar, and popup switches
 * instantaneously between বাংলা and English without modifying stored user data.
 */

import type { AppLanguage } from '../types';
import {
  BN_FULL_MONTHS,
  BN_SHORT_MONTHS,
  EN_FULL_MONTHS,
  EN_SHORT_MONTHS,
  fromBnDigits,
} from './dateSystem';

export const CORE_COPY = {
  bn: {
    appTitle: 'BatchFee',
    appSubtitle: 'Smart Fee Management',
    navHome: 'হোম',
    navStudents: 'শিক্ষার্থী',
    navBatches: 'ব্যাচ',
    navAccounts: 'হিসাব',
    navMore: 'আরও',
    offline: 'অফলাইন',
    desktopMenu: 'ডেস্কটপ মেনু',
    mainNav: 'প্রধান নেভিগেশন',
    offlineAccounting: 'অফলাইন হিসাব ব্যবস্থাপনা',
    notificationsAria: (n: number) => `নোটিফিকেশন সেন্টার (${n}টি)`,
    monthlyCollection: 'মাসিক আদায়',
    totalDue: 'মোট বকেয়া',
    activeStudents: 'সক্রিয় শিক্ষার্থী',
    netCashProfit: 'নিট ক্যাশ / মুনাফা',
    tuition: 'বেতন',
    other: 'অন্যান্য',
    fee: 'ফি',
    today: 'আজ',
    expense: 'খরচ',
    sixMonthIncome: '৬ মাসের আয়',
    yearlyIncome: 'বাৎসরিক আয়',
    allTimeCollected: 'সর্বমোট আদায়',
    potential: 'সম্ভাব্য',
    totalLabel: 'মোট',
    batchLabel: 'ব্যাচ',
    batchesLabel: 'ব্যাচ',
    personUnit: 'জন',
    transactionsUnit: 'টি লেনদেন',
    quickCollectFee: 'পেমেন্ট গ্রহণ',
    quickAddStudent: 'নতুন শিক্ষার্থী',
    quickAddExpense: 'খরচ এন্ট্রি',
    quickAttendance: 'হাজিরা নিন',
    dueStudentsTitle: 'বকেয়া শিক্ষার্থী',
    viewAll: 'সব দেখুন',
    noStudentsYet: 'এখনো কোনো শিক্ষার্থী যোগ করা হয়নি',
    noStudentsHint: 'শুরু করতে প্রথমে ক্লাস ও ব্যাচ তৈরি করে শিক্ষার্থী ভর্তি করুন।',
    allPaidCongrats: 'অভিনন্দন! এই মাসে কোনো শিক্ষার্থীর বকেয়া নেই।',
    partialDue: 'আংশিক বাকি',
    due: 'বকেয়া',
    activeBatchesTitle: 'সক্রিয় ব্যাচ',
    manage: 'পরিচালনা',
    noBatchesYet: 'এখনো কোনো ব্যাচ নেই',
    noOpenBatches: 'কোনো চালু ব্যাচ নেই',
    createBatchHint: '"পরিচালনা" বাটনে ক্লিক করে নতুন ক্লাস ও ব্যাচ তৈরি বা চালু করুন।',
    recentPaymentsTitle: 'সাম্প্রতিক পেমেন্ট',
    noPaymentsYet: 'এখনো কোনো পেমেন্ট এন্ট্রি নেই।',
    monthSummaryHint: (label: string) => `${label}-এর হিসাব দেখছেন`,
    goToCurrentMonth: 'চলতি মাসে ফিরুন',
    prevMonth: 'আগের মাস',
    nextMonth: 'পরের মাস',
    prevYear: 'আগের বছর',
    nextYear: 'পরের বছর',
    selectMonthYear: 'মাস ও বছর নির্বাচন',
    currentMonthBadge: 'চলতি মাস',
    pastMonthBadge: 'পুরোনো মাস',
    futureMonthBadge: 'ভবিষ্যৎ মাস',
    timezoneLabel: 'টাইমজোন',
    // Selected month financial breakdown
    selectedMonthIncome: 'এই মাসের আয়',
    selectedMonthExpense: 'এই মাসের ব্যয়',
    selectedMonthRefund: 'রিফান্ড',
    selectedMonthProfit: 'নিট মুনাফা',
    selectedMonthTxCount: (n: number) => `${n}টি পেমেন্ট`,
    // Language & Theme settings
    languageThemeTitle: 'ভাষা ও থিম সেটিংস',
    languageThemeDesc:
      'ভাষা বা থিম পরিবর্তন করলে কোনো তথ্য, হিসাব বা সেটিংস মুছে যাবে না এবং পছন্দ সংরক্ষিত থাকবে।',
    languageLabel: 'অ্যাপের ভাষা',
    languageBn: 'বাংলা',
    languageEn: 'English',
    themeLabel: 'অ্যাপের থিম',
    themeLight: 'লাইট মোড',
    themeLightDesc: 'পরিষ্কার ও উজ্জ্বল ইন্টারফেস',
    themeDark: 'ডার্ক মোড',
    themeDarkDesc: 'চোখের জন্য আরামদায়ক ডার্ক',
    themeSystem: 'সিস্টেম ডিফল্ট',
    themeSystemDesc: 'মোবাইলের থিম অনুসরণ করবে',
    languageChangedToast: 'ভাষা বাংলায় পরিবর্তন করা হয়েছে',
    themeChangedLight: 'লাইট মোড চালু হয়েছে',
    themeChangedDark: 'ডার্ক মোড চালু হয়েছে',
    themeChangedSystem: 'সিস্টেম ডিফল্ট থিম চালু হয়েছে',
    yearSummaryTitle: (y: string) => `${y} সালের বাৎসরিক সারাংশ`,
    monthSummaryTitle: (m: string) => `${m}-এর মাসিক সারাংশ`,
    tuitionCollected: 'বেতন আদায়',
    otherFeeCollected: 'অন্যান্য ফি',
    extraIncome: 'অন্যান্য আয়',
    totalIncome: 'মোট আয়',
    totalExpense: 'মোট ব্যয়',
    totalRefund: 'মোট রিফান্ড',
    netProfit: 'নিট মুনাফা',
    noEntriesForMonth: 'এই মাসে কোনো লেনদেন পাওয়া যায়নি।',
    noEntriesForYear: 'এই বছরে কোনো লেনদেন পাওয়া যায়নি।',
    monthViewTitle: 'মাসিক ও বার্ষিক ক্যালেন্ডার রিপোর্ট',
    monthViewDesc: 'যেকোনো পুরোনো, চলতি বা ভবিষ্যৎ মাস ও বছরের হিসাব দেখুন।',
    rolloverTitle: 'নতুন মাস শুরু',
    rolloverButton: 'নতুন মাস চালু করুন',
    monthlyTab: 'মাসিক',
    yearlyTab: 'বার্ষিক',
    teacherSalary: 'শিক্ষক সম্মানী',
    refund: 'রিফান্ড',
  },
  en: {
    appTitle: 'BatchFee',
    appSubtitle: 'Smart Fee Management',
    navHome: 'Home',
    navStudents: 'Students',
    navBatches: 'Batches',
    navAccounts: 'Accounts',
    navMore: 'More',
    offline: 'Offline',
    desktopMenu: 'Desktop Menu',
    mainNav: 'Main Navigation',
    offlineAccounting: 'Offline Coaching Accounting',
    notificationsAria: (n: number) => `Notification Center (${n})`,
    monthlyCollection: 'Monthly Collection',
    totalDue: 'Total Due',
    activeStudents: 'Active Students',
    netCashProfit: 'Net Cash / Profit',
    tuition: 'Tuition',
    other: 'Other',
    fee: 'Fee',
    today: 'Today',
    expense: 'Expense',
    sixMonthIncome: '6-Month Income',
    yearlyIncome: 'Yearly Income',
    allTimeCollected: 'Total Collected',
    potential: 'Potential',
    totalLabel: 'Total',
    batchLabel: 'Batch',
    batchesLabel: 'Batches',
    personUnit: '',
    transactionsUnit: ' transactions',
    quickCollectFee: 'Collect Fee',
    quickAddStudent: 'Add Student',
    quickAddExpense: 'Add Expense',
    quickAttendance: 'Attendance',
    dueStudentsTitle: 'Due Students',
    viewAll: 'View All',
    noStudentsYet: 'No students added yet',
    noStudentsHint: 'Start by creating a class and batch, then enroll students.',
    allPaidCongrats: 'Great! No student has dues for this month.',
    partialDue: 'Partial Due',
    due: 'Due',
    activeBatchesTitle: 'Active Batches',
    manage: 'Manage',
    noBatchesYet: 'No batches yet',
    noOpenBatches: 'No open batches',
    createBatchHint: 'Tap "Manage" to create or activate a class and batch.',
    recentPaymentsTitle: 'Recent Payments',
    noPaymentsYet: 'No payment entries yet.',
    monthSummaryHint: (label: string) => `Viewing records for ${label}`,
    goToCurrentMonth: 'Current Month',
    prevMonth: 'Previous Month',
    nextMonth: 'Next Month',
    prevYear: 'Previous Year',
    nextYear: 'Next Year',
    selectMonthYear: 'Select Month & Year',
    currentMonthBadge: 'Current Month',
    pastMonthBadge: 'Past Month',
    futureMonthBadge: 'Future Month',
    timezoneLabel: 'Timezone',
    selectedMonthIncome: 'Income This Month',
    selectedMonthExpense: 'Expense This Month',
    selectedMonthRefund: 'Refund',
    selectedMonthProfit: 'Net Profit',
    selectedMonthTxCount: (n: number) => `${n} payments`,
    languageThemeTitle: 'Language & Theme Settings',
    languageThemeDesc:
      'Changing language or theme never deletes any data, accounts, or settings. Your preference is saved automatically.',
    languageLabel: 'App Language',
    languageBn: 'বাংলা',
    languageEn: 'English',
    themeLabel: 'Appearance',
    themeLight: 'Light Mode',
    themeLightDesc: 'Clean and bright interface',
    themeDark: 'Dark Mode',
    themeDarkDesc: 'Comfortable low-glare dark UI',
    themeSystem: 'System Default',
    themeSystemDesc: 'Follows your device theme',
    languageChangedToast: 'Language switched to English',
    themeChangedLight: 'Light Mode enabled',
    themeChangedDark: 'Dark Mode enabled',
    themeChangedSystem: 'System Default theme enabled',
    yearSummaryTitle: (y: string) => `Annual Summary for ${y}`,
    monthSummaryTitle: (m: string) => `Monthly Summary for ${m}`,
    tuitionCollected: 'Tuition Paid',
    otherFeeCollected: 'Other Fees',
    extraIncome: 'Extra Income',
    totalIncome: 'Total Income',
    totalExpense: 'Total Expense',
    totalRefund: 'Total Refund',
    netProfit: 'Net Profit',
    noEntriesForMonth: 'No transactions found for this month.',
    noEntriesForYear: 'No transactions found for this year.',
    monthViewTitle: 'Monthly & Yearly Calendar Reports',
    monthViewDesc: 'Inspect any past, current, or future month and year.',
    rolloverTitle: 'Start New Month (Billing Rollover)',
    rolloverButton: 'Activate Selected Month',
    monthlyTab: 'Monthly',
    yearlyTab: 'Yearly',
    teacherSalary: 'Teacher Salary',
    refund: 'Refund',
  },
} as const;

export function getCopy(lang: AppLanguage = 'bn') {
  return CORE_COPY[lang] || CORE_COPY.bn;
}

export type TranslationKey = keyof typeof CORE_COPY.en;

const missingTranslationKeys = new Set<string>();

/**
 * Typed translation lookup with fallback and dev-mode missing-key logging.
 */
export function t(key: TranslationKey, lang: AppLanguage = 'bn'): string {
  const dict = CORE_COPY[lang] || CORE_COPY.bn;
  const val = dict[key];
  if (typeof val === 'string') return val;
  const fallback = CORE_COPY.bn[key];
  const sig = `${lang}:${String(key)}`;
  if (!missingTranslationKeys.has(sig)) {
    missingTranslationKeys.add(sig);
    if (typeof process === 'undefined' || process.env?.NODE_ENV !== 'production') {
      console.warn(`[i18n] Missing translation key: ${sig}`);
    }
  }
  return typeof fallback === 'string' ? fallback : String(key);
}

export function getMissingTranslationKeys(): string[] {
  return Array.from(missingTranslationKeys);
}

/**
 * Exact dictionary for translating existing Bengali UI strings across all secondary
 * views, modals, sub-tabs, categories, buttons, notifications, and reports into English.
 * Stored database values are NEVER modified; only rendered DOM text is translated.
 */
const BN_TO_EN_EXACT: Record<string, string> = {
  // Navigation & Accounts Sub-tabs
  'হোম': 'Home',
  'শিক্ষার্থী': 'Students',
  'ব্যাচ': 'Batches',
  'হিসাব': 'Accounts',
  'আরও': 'More',
  'পেমেন্ট': 'Payments',
  'অন্যান্য ফি': 'Other Fees',
  'লেজার': 'Ledger',
  'আয়-ব্যয়': 'Income & Expense',
  'শিক্ষক সম্মানী': 'Teacher Payroll',
  'রিফান্ড': 'Refunds',
  'অডিট হিস্ট্রি': 'Audit History',
  'রিপোর্ট': 'Reports',
  'ডেস্কটপ মেনু': 'Desktop Menu',
  'প্রধান নেভিগেশন': 'Main Navigation',
  'অফলাইন': 'Offline',
  'অফলাইন হিসাব ব্যবস্থাপনা': 'Offline Accounting',

  // Common actions & labels
  'সংরক্ষণ': 'Save',
  'সংরক্ষণ করুন': 'Save',
  'সেটিংস সংরক্ষণ করুন': 'Save Settings',
  'বাতিল': 'Cancel',
  'বাতিল করুন': 'Cancel',
  'বন্ধ করুন': 'Close',
  'মুছে ফেলুন': 'Delete',
  'মুছুন': 'Remove',
  'সম্পাদনা': 'Edit',
  'বিস্তারিত': 'Details',
  'পরিবর্তন': 'Change',
  'যোগ করুন': 'Add',
  'তৈরি করুন': 'Create',
  'তৈরি ও চালু করুন': 'Create & Switch',
  'নিশ্চিত করুন': 'Confirm',
  'হ্যাঁ, নিশ্চিত': 'Yes, Confirm',
  'সব দেখুন': 'View All',
  'সব': 'All',
  'সক্রিয়': 'Active',
  'নিষ্ক্রিয়': 'Inactive',
  'বন্ধ': 'Closed',
  'চালু': 'Open',
  'চালু করুন': 'Activate',
  'বন্ধ রাখুন': 'Close Batch',
  'পুনরায় সক্রিয় করুন': 'Reactivate',
  'রশিদ': 'Receipt',
  'প্রিন্ট': 'Print',
  'প্রিন্ট / PDF': 'Print / PDF',
  'ডাউনলোড': 'Download',
  'রপ্তানি': 'Export',
  'খুঁজুন': 'Search',
  'ফিল্টার': 'Filter',
  'পরিচালনা': 'Manage',
  'পরিশোধ': 'Paid',
  'পরিশোধিত': 'Paid',
  'আংশিক': 'Partial',
  'আংশিক বাকি': 'Partial Due',
  'বকেয়া': 'Due',
  'পূর্ণ পরিশোধ': 'Fully Paid',
  'নগদ': 'Cash',
  'Cash (নগদ)': 'Cash',
  'মোবাইল ব্যাংকিং': 'Mobile Banking',
  'Mobile Banking': 'Mobile Banking',
  'আজ': 'Today',
  'সপ্তাহ': 'Week',
  'এই সপ্তাহে': 'This Week',
  'মাস': 'Month',
  'মাসিক': 'Monthly',
  'দৈনিক': 'Daily',
  'বার্ষিক': 'Yearly',
  'বাৎসরিক': 'Yearly',
  '৬ মাস': '6 Months',
  'সর্বমোট': 'All-Time',
  'তারিখ': 'Date',
  'মাস নির্বাচন': 'Select Month',
  'বছর': 'Year',
  'পরিমাণ': 'Amount',
  'নোট': 'Note',
  'মন্তব্য': 'Note',
  'বিবরণ': 'Description',
  'ক্যাটাগরি': 'Category',
  'সব ক্যাটাগরি': 'All Categories',
  'মাধ্যম': 'Method',
  'অবস্থা': 'Status',
  'কারণ': 'Reason',
  'বাতিল (Void)': 'Voided',
  'সংশোধিত': 'Edited',
  'ডুপ্লিকেট সতর্কতা': 'Duplicate Alert',
  'সম্ভাব্য ডুপ্লিকেট': 'Possible Duplicate',
  'শিক্ষক সম্মানী লিংকড': 'Linked to Payroll',
  'নতুন': 'New',
  'ফিরে যান': 'Go Back',
  'রিসেট': 'Reset',
  'জিরো করুন': 'Reset to 0',
  'ক্লিয়ার করুন': 'Clear',
  'ইনস্টল': 'Install',

  // Income, Expense, Refund & Fee Categories
  'মাসিক বেতন': 'Monthly Tuition',
  'মাসিক বেতন (Tuition)': 'Monthly Tuition',
  'অন্যান্য ফি (Other Fee)': 'Other Fee',
  'ভর্তি ফি': 'Admission Fee',
  'পরীক্ষার ফি': 'Exam Fee',
  'মাসিক টেস্ট ফি': 'Monthly Test Fee',
  'অর্ধ-বার্ষিক পরীক্ষা ফি': 'Half-Yearly Exam Fee',
  'বার্ষিক পরীক্ষা ফি': 'Annual Exam Fee',
  'শিট ফি': 'Sheet Fee',
  'স্টাডি ম্যাটেরিয়াল ফি': 'Study Material Fee',
  'স্পেশাল ক্লাস ফি': 'Special Class Fee',
  'কাস্টম ফি': 'Custom Fee',
  'রুম ভাড়া': 'Room Rent',
  'বিদ্যুৎ ও ইন্টারনেট': 'Electricity & Internet',
  'প্রিন্ট ও শিট': 'Printing & Sheets',
  'আপ্যায়ন ও অন্যান্য': 'Refreshments & Other',
  'অন্যান্য আয়': 'Other Income',
  'ভর্তি ফর্ম বিক্রি': 'Admission Form Sales',
  'বই ও নোট বিক্রি': 'Book & Note Sales',
  'বিশেষ ব্যাচ / কোচিং': 'Special Batch / Coaching',
  'অনুদান ও অন্যান্য': 'Donations & Other',
  'অতিরিক্ত জমা': 'Overpayment',
  'ভর্তি বাতিল': 'Admission Cancelled',
  'ভুল পেমেন্ট': 'Wrong Payment',
  'ব্যাচ বন্ধ': 'Batch Closed',
  'অন্যান্য': 'Other',
  'বেতন': 'Tuition',
  'আয়': 'Income',
  'ব্যয়': 'Expense',
  'খরচ': 'Expense',
  'বিক্রি': 'Sales',

  // Dashboard & Payments
  'পেমেন্ট গ্রহণ ও রেকর্ড': 'Record & Collect Payment',
  'শুধু হিসাব সংরক্ষণের জন্য — কোনো অনলাইন গেটওয়ে নয়।': 'For offline record-keeping only — no online gateway.',
  'শিক্ষার্থীর নাম': 'Student Name',
  'বেতন বাকি': 'Tuition Due',
  'অন্যান্য ফি বাকি': 'Other Fee Due',
  'মোট বকেয়া': 'Total Due',
  'ফি-এর ধরন (আলাদা লেজার)': 'Fee Type (Separate Ledger)',
  'কোন মাসের বেতন জমা নিচ্ছেন': 'Select Tuition Month',
  'টাকার পরিমাণ (৳)': 'Amount (৳)',
  'পেমেন্ট মাধ্যম': 'Payment Method',
  'রেফারেন্স / নোট (ঐচ্ছিক)': 'Reference / Note (Optional)',
  'পেমেন্ট সংরক্ষণ ও রশিদ তৈরি করুন': 'Save Payment & Generate Receipt',
  'সাম্প্রতিক রশিদ সমূহ': 'Recent Receipts',
  'পূর্ণ লেজার দেখুন': 'View Full Ledger',
  'পেমেন্ট সংশোধন করুন': 'Edit Payment',
  'পেমেন্ট বাতিল করুন': 'Void Payment',
  'বকেয়া রিমাইন্ডার': 'Due Reminder',

  // Income & Expense Tab
  'আয়-ব্যয় ও নিট মুনাফা': 'Income, Expense & Net Profit',
  'টিউশন, অন্যান্য আয়, খরচ ও রিফান্ডসহ সমন্বিত হিসাব': 'Combined view of tuition, extra income, expenses & refunds',
  'মোট আয়': 'Total Income',
  'মোট ব্যয়': 'Total Expense',
  'বর্তমান ব্যালেন্স': 'Current Balance',
  'মোট আয় − ব্যয় − রিফান্ড': 'Total Income − Expense − Refund',
  'আয় যোগ': 'Add Income',
  'খরচ যোগ': 'Add Expense',
  'অন্যান্য আয় যোগ': 'Add Extra Income',
  'খরচ যোগ করুন': 'Add Expense',
  'নতুন আয় যোগ করুন': 'Add New Income',
  'নতুন খরচ যোগ করুন': 'Add New Expense',
  'আয়ের তথ্য সম্পাদনা': 'Edit Income Entry',
  'খরচের তথ্য সম্পাদনা': 'Edit Expense Entry',
  'লেনদেনের বিস্তারিত': 'Transaction Details',
  'আয়-ব্যয়ের কোনো রেকর্ড নেই': 'No income or expense records found',
  'এই ফিল্টারে কোনো লেনদেন পাওয়া যায়নি।': 'No entries match this filter.',
  'সঠিক টাকার পরিমাণ লিখুন।': 'Please enter a valid amount.',
  'আয়ের বিবরণ লিখুন।': 'Please enter an income title.',
  'খরচের বিবরণ লিখুন।': 'Please enter an expense title.',

  // Teacher Payroll Tab
  'শিক্ষক / স্টাফ ব্যবস্থাপনা ও সম্মানী': 'Teacher / Staff Management & Payroll',
  'নতুন শিক্ষক যোগ': 'Add Teacher',
  'শিক্ষকের নাম': 'Teacher Name',
  'বিষয়': 'Subject',
  'মাসিক বেতন (৳)': 'Monthly Salary (৳)',
  'মাসিক সম্মানী': 'Monthly Salary',
  'প্রদত্ত সম্মানী': 'Paid Salary',
  'বকেয়া সম্মানী': 'Due Salary',
  'সম্মানী প্রদান': 'Pay Salary',
  'মোট শিক্ষক': 'Total Teachers',
  'সক্রিয় শিক্ষক': 'Active Teachers',
  'এখনো কোনো শিক্ষক যোগ করা হয়নি': 'No teachers added yet',
  'সম্মানী প্রদানের ইতিহাস': 'Salary Payment History',
  'এখনো কোনো সম্মানী প্রদান করা হয়নি': 'No salary payments recorded yet',
  'প্রতিটি সম্মানী পেমেন্ট স্বয়ংক্রিয়ভাবে খরচে যুক্ত হয় (ডাবল-কাউন্ট ছাড়াই)।':
    'Every salary payment syncs once to Expenses (zero double-counting).',

  // Refunds Tab
  'শিক্ষার্থী রিফান্ড ব্যবস্থাপনা': 'Student Refund Management',
  'রিফান্ড যোগ করুন': 'Add Refund',
  'নতুন রিফান্ড রেকর্ড': 'New Refund Record',
  'মোট রিফান্ড': 'Total Refunded',
  'রিফান্ডের কারণ': 'Refund Reason',
  'রিফান্ডের তারিখ': 'Refund Date',
  'এখনো কোনো রিফান্ড রেকর্ড নেই': 'No refund records yet',
  'সক্রিয় রিফান্ড স্বয়ংক্রিয়ভাবে নিট মুনাফা ও বর্তমান ব্যালেন্স থেকে বিয়োগ হয়।':
    'Active refunds automatically reduce net profit and current balance.',

  // Audit History Tab
  'অডিট হিস্ট্রি ও ত্রুটি সংশোধন': 'Audit History & Corrections',
  'পরিবর্তন, বাতিল (Void) ও সংশোধনের সম্পূর্ণ রেকর্ড': 'Full trail of creations, edits, and voided entries',
  'সব কার্যক্রম': 'All Actions',
  'তৈরি': 'Created',
  'সংশোধন': 'Edited',
  'পূর্বে': 'Before',
  'পরে': 'After',
  'কার্যক্রমকারী': 'Performed By',
  'সময়': 'Timestamp',
  'সম্ভাব্য ডুপ্লিকেট পেমেন্ট সতর্কতা': 'Possible Duplicate Payment Warning',
  'কোনো অডিট লগ পাওয়া যায়নি': 'No audit logs found',
  'লেনদেনের সব তৈরি, সম্পাদনা ও বাতিল এখানে স্বয়ংক্রিয়ভাবে সংরক্ষিত হবে।':
    'All financial creations, edits, and voids are logged here automatically.',
  'সকল': 'All',
  'শিক্ষক সম্মানী রেকর্ড': 'Salary Records',

  // Notifications & Reminders
  'নোটিফিকেশন ও রিমাইন্ডার সেন্টার': 'Notification & Reminder Center',
  'বকেয়া বেতন, পরীক্ষার ফি ও শিট ফি-এর রিমাইন্ডার পাঠান':
    'Send reminders for due tuition, exam fees, and sheet fees',
  'তারিখ পার': 'Overdue',
  'নির্ধারিত তারিখ': 'Due Date',
  'বকেয়া মাস': 'Due Months',
  'কোনো বকেয়া রিমাইন্ডার নেই': 'No due reminders right now',
  'সব শিক্ষার্থীর বেতন ও অন্যান্য ফি পরিশোধিত।': 'All student tuition and fees are paid.',
  'SMS পাঠান': 'Send SMS',

  // Students & Batches
  'শিক্ষার্থী তালিকা': 'Student Directory',
  'নতুন শিক্ষার্থী ভর্তি': 'Enroll New Student',
  'শিক্ষার্থীর তথ্য সম্পাদনা': 'Edit Student Profile',
  'পিতার নাম (ঐচ্ছিক)': "Father's Name (Optional)",
  'অভিভাবকের নাম': 'Guardian Name',
  'সম্পর্ক': 'Relation',
  'মোবাইল নম্বর': 'Mobile Number',
  'শিক্ষার্থীর মোবাইল (ঐচ্ছিক)': 'Student Mobile (Optional)',
  'ঠিকানা': 'Address',
  'ভর্তির তারিখ': 'Joining Date',
  'বেতন দেওয়ার নির্ধারিত তারিখ (১–৩১)': 'Monthly Due Day (1–31)',
  'ক্লাস': 'Class',
  'ক্লাস ও ব্যাচ': 'Class & Batch',
  'ক্লাস নির্বাচন': 'Select Class',
  'ব্যাচ নির্বাচন': 'Select Batch',
  'নতুন ক্লাস': 'New Class',
  'নতুন ব্যাচ': 'New Batch',
  'ক্লাস তৈরি করুন': 'Create Class',
  'ব্যাচ তৈরি করুন': 'Create Batch',
  'হাজিরা': 'Attendance',
  'উপস্থিত': 'Present',
  'অনুপস্থিত': 'Absent',
  'হাজিরা সংরক্ষণ করুন': 'Save Attendance',
  'ব্যাচ স্থানান্তর': 'Transfer Batch',
  'প্রোফাইল দেখুন': 'View Profile',

  // Settings / MoreView
  'শিক্ষক অ্যাকাউন্ট': 'Teacher Accounts',
  'প্রত্যেক শিক্ষকের শিক্ষার্থী, ব্যাচ ও বেতন হিসাব আলাদাভাবে সংরক্ষিত থাকে।':
    "Each teacher's students, batches, and accounts are stored separately.",
  'নতুন শিক্ষক': 'New Teacher',
  'সক্রিয় অ্যাকাউন্ট': 'Active Account',
  'সুইচ করতে ট্যাপ করুন': 'Tap to switch',
  'প্রতিষ্ঠান ও সেটিংস': 'Center & Settings',
  'সেন্টারের লোগো (অফলাইন)': 'Center Logo (Offline)',
  'রশিদ ও অ্যাপ হেডারে প্রদর্শিত হবে। ফোনেই সংরক্ষিত থাকে।':
    'Shown on receipts and app header. Stored offline on device.',
  'লোগো পরিবর্তন': 'Change Logo',
  'লোগো আপলোড': 'Upload Logo',
  'কোচিং সেন্টারের নাম': 'Coaching Center Name',
  'শিক্ষক / পরিচালকের নাম': 'Teacher / Director Name',
  'ডিফল্ট বেতন দেওয়ার তারিখ (১–৩১)': 'Default Monthly Due Day (1–31)',
  'রশিদের নিচের বার্তা': 'Receipt Footer Note',
  'SMS রিমাইন্ডার টেমপ্লেট': 'SMS Reminder Template',
  'ডিফল্ট টেমপ্লেট': 'Default Template',
  'অভিভাবক': 'Guardian',
  'সেন্টার': 'Center',
  'পূর্বের বকেয়া': 'Previous Due',
  'চলতি বেতন': 'Current Tuition',
  'মোট পরিশোধযোগ্য': 'Total Payable',
  'মোবাইল': 'Mobile',
  'নতুন মাস শুরু (Billing Rollover)': 'Start New Month (Billing Rollover)',
  'নতুন মাস চালু করুন': 'Activate Selected Month',
  'ডিভাইস টাইমজোন:': 'Device Timezone:',
  'মাসিক ও বাৎসরিক অটো রিসেট চালু আছে': 'Auto monthly & yearly reset active',
  'ব্যাকআপ ও রিস্টোর': 'Backup & Restore',
  'JSON ব্যাকআপ ডাউনলোড': 'Download JSON Backup',
  'ব্যাকআপ রিস্টোর করুন': 'Restore Backup',
  'হিসাব রিসেট ও ক্লিয়ার': 'Reset & Clear Accounts',
  'মাসিক আয় জিরো করুন': 'Reset Monthly Income',
  'বাৎসরিক আয় জিরো করুন': 'Reset Yearly Income',
  'মোট আয় জিরো করুন': 'Reset Total Income',
  'নিট ক্যাশ জিরো করুন': 'Reset Net Cash',
  'আদায় ও খরচ মুছুন': 'Clear Collections & Expenses',
  'সব বকেয়া মওকুফ করুন': 'Clear All Dues',
  'সব আর্থিক হিসাব মুছুন': 'Clear All Financials',
  'সম্পূর্ণ অ্যাপ রিসেট': 'Factory Reset App',
  'অ্যাপ সম্পর্কে': 'About App',
  'সংস্করণ': 'Version',

  // Reports & Exports
  'আয় ও খরচের রিপোর্ট': 'Income & Expense Report',
  'মাসিক আয়ের গ্রাফ': 'Monthly Income Chart',
  'ব্যাচ ভিত্তিক রিপোর্ট': 'Batch Summary Report',
  'ক্লাস ভিত্তিক রিপোর্ট': 'Class Summary Report',
  'শিক্ষার্থী তালিকা CSV': 'Export Students CSV',
  'লেজার CSV': 'Export Ledger CSV',
  'আয়-ব্যয় CSV': 'Export Income & Expense CSV',
  'অডিট CSV': 'Export Audit CSV',

  // Void / Edit Dialogs
  'বাতিল করার কারণ (ঐচ্ছিক)': 'Void Reason (Optional)',
  'সংশোধনের কারণ (ঐচ্ছিক)': 'Edit Reason (Optional)',
  'পেমেন্ট সংশোধন': 'Edit Payment',
  'বাতিল নিশ্চিত করুন': 'Confirm Void',
  'সংরক্ষণ ও অডিট লগ': 'Save & Log Audit',

  // Additional Reports, Payments & Settings strings
  'আর্থিক ও একাডেমিক রিপোর্ট': 'Financial & Academic Reports',
  'শিক্ষার্থী CSV': 'Students CSV',
  'PDF / প্রিন্ট': 'PDF / Print',
  'আজকের আয়': "Today's Income",
  'মাসিক আয়': 'Monthly Income',
  '৬ মাসের আয়': '6-Month Income',
  'বাৎসরিক আয়': 'Yearly Income',
  'মাস শেষে স্বয়ংক্রিয়ভাবে ০ হবে': 'Auto-resets to 0 at month end',
  'গত ৬ মাসের মাসভিত্তিক আয়ের হিসাব': 'Last 6 Months Income Breakdown',
  'মোট খরচ (সম্মানীসহ)': 'Total Expense (incl. Salary)',
  'বর্তমান নিট ব্যালেন্স': 'Current Net Balance',
  'বেতন আদায়': 'Tuition Collected',
  'অন্যান্য ফি আদায়': 'Other Fees Collected',
  'বেতন বকেয়া': 'Tuition Due',
  'অন্যান্য ফি বকেয়া': 'Other Fees Due',
  'শিক্ষার্থী ভিত্তিক বকেয়া ও লেজার রিপোর্ট': 'Student Due & Ledger Report',
  'অফলাইন ব্যাকআপ ও রিস্টোর (JSON)': 'Offline Backup & Restore (JSON)',
  'এক ফোন থেকে অন্য ফোনে সব ক্লাস, ব্যাচ, শিক্ষার্থী, অন্যান্য ফি ও লেনদেন স্থানান্তর করতে JSON ব্যাকআপ ব্যবহার করুন।':
    'Use JSON backup to transfer all classes, batches, students, fees, and transactions between devices.',
  'ব্যাকআপ ডাউনলোড': 'Download Backup',
  'ব্যাকআপ রিস্টোর': 'Restore Backup',
  'হিসাব ক্লিয়ার ও ব্যালেন্স জিরো (০)': 'Clear Accounts & Reset Balance (0)',
  'ক্লিয়ার করার আগে চাইলে উপরের ব্যাকআপ ডাউনলোড করে সংরক্ষণ করতে পারেন।':
    'Tip: download a backup above before clearing records.',
  'নিট মুনাফা / ক্যাশ': 'Net Profit / Cash',
  'মোট আয় / সংগ্রহ': 'Total Income / Collected',
  'নির্দিষ্ট হিসাব আলাদাভাবে ০ করুন (রশিদ ও ইতিহাস মুছবে না)':
    'Reset specific counters to 0 (keeps receipts & history)',
  'মাসিক আয় ০ করুন': 'Reset Monthly Income',
  'বাৎসরিক আয় ০ করুন': 'Reset Yearly Income',
  'মোট আয় ০ করুন': 'Reset Total Income',
  'নেট মুনাফা / ক্যাশ ০ করুন': 'Reset Net Profit / Cash',
  'স্থায়ীভাবে রেকর্ড মুছে ০ করুন': 'Permanently clear records',
  'আয়, খরচ ও সংগ্রহ ০ করুন': 'Clear Income, Expense & Receipts',
  'সকল বকেয়া ০ করুন': 'Clear All Dues',
  'সব হিসাব ও বকেয়া ০ করুন': 'Clear All Accounts & Dues',
  'সম্পূর্ণ অ্যাপ রিসেট (সব মুছুন)': 'Factory Reset App (Delete All)',
  'সকল তথ্য আপনার ডিভাইসেই নিরাপদে সংরক্ষিত থাকে।':
    'All data stays safely stored offline on your device.',
  'মোবাইলের ডিফল্ট টাইমজোন': "your device's local timezone",
  'বর্তমান মাস': 'Current month',
  'প্রধান শিক্ষক': 'Head Teacher',
  'ধন্যবাদ': 'Thank you',

  // Audited missing strings across Teacher Profile, Security, Batches, Students, Accounts & Modals
  'পড়ানোর বিষয়সমূহ': 'Subjects Taught',
  'এখনো বিষয় নির্বাচন করা হয়নি': 'No subjects selected yet',
  'শ্রেণির পরিসর': 'Class Range',
  'অ্যাপ নিরাপত্তা (App Security)': 'App Security',
  'অ্যাপ নিরাপত্তা': 'App Security',
  'অ্যাপ লক পদ্ধতি': 'App Lock Methods',
  'শিক্ষক প্রোফাইল (Teacher Profile)': 'Teacher Profile',
  'শিক্ষক প্রোফাইল': 'Teacher Profile',
  'বিষয় ও শ্রেণি ব্যবস্থাপনা (Subjects)': 'Subjects & Classes',
  'বিষয় ও শ্রেণি ব্যবস্থাপনা': 'Subjects & Classes',
  'শিক্ষক প্রোফাইল সম্পাদনা (Edit Profile)': 'Edit Teacher Profile',
  'শিক্ষক প্রোফাইল সম্পাদনা': 'Edit Teacher Profile',
  'সংরক্ষণ অবস্থা: সম্পূর্ণ অফলাইন (Device Storage)': 'Storage Status: Offline (Device Storage)',
  'সংরক্ষণ অবস্থা: সম্পূর্ণ অফলাইন (ডিভাইস স্টোরেজ)': 'Storage Status: Offline (Device Storage)',
  'তাৎক্ষণিক': 'Immediate',
  '১ মিনিট': '1 minute',
  '৫ মিনিট': '5 minutes',
  '১৫ মিনিট': '15 minutes',
  '৩০ মিনিট': '30 minutes',
  'কোন কোন বিষয় পড়ান (একাধিক নির্বাচন করুন)': 'Subjects taught (select multiple)',
  'কোন শ্রেণি থেকে কোন শ্রেণি পর্যন্ত পড়ান': 'Class range taught',
  'একাধিক শ্রেণি নির্বাচন করুন:': 'Select multiple classes:',
  'যেমন: মোমিন খান': 'e.g., Momin Khan',
  'যেমন: বি.এস.সি (গণিত), ৮ বছরের অভিজ্ঞতা': 'e.g., B.Sc (Math), 8 years experience',
  'অন্য বিষয় ম্যানুয়ালি লিখুন': 'Enter another subject manually',
  'কাস্টম বিষয়': 'Custom Subject',
  'আবার লিখুন (নিশ্চিত করুন)': 'Re-enter (Confirm)',
  'একাডেমি / প্রতিষ্ঠানের নাম': 'Academy / Institution Name',
  'পরিচয় / যোগ্যতা': 'Bio / Qualifications',
  'শ্রেণি থেকে': 'Class From',
  'শ্রেণি পর্যন্ত': 'Class To',
  'নিষ্ক্রিয় থাকলে স্বয়ংক্রিয় লক': 'Auto-lock when inactive',
  'আলাদা ট্রানজেকশন PIN (লেনদেন সুরক্ষা)': 'Separate Transaction PIN',
  'আলাদা Transaction PIN (লেনদেন সুরক্ষা)': 'Separate Transaction PIN',
  'PIN পরিবর্তন': 'Change PIN',
  'Transaction PIN সেট': 'Set Transaction PIN',
  'ট্রানজেকশন PIN সেট': 'Set Transaction PIN',
  'শিক্ষকের নাম *': 'Teacher Name *',
  'নতুন শিক্ষকের নাম': 'New Teacher Name',
  'মোবাইল নম্বর (ঐচ্ছিক)': 'Mobile Number (Optional)',
  'নতুন শিক্ষকের মোবাইল নম্বর': 'New Teacher Mobile',
  'আপনার প্রতিষ্ঠানের নাম লিখুন': 'Enter your institution name',
  'শিক্ষক বা পরিচালকের নাম': 'Teacher or director name',
  'প্রতিষ্ঠানের ঠিকানা': 'Institution address',
  'ব্যাকআপ রিস্টোর করবেন?': 'Restore Backup?',
  'মাসিক আয় ০ করবেন?': 'Reset Monthly Income to 0?',
  'বাৎসরিক আয় ০ করবেন?': 'Reset Yearly Income to 0?',
  'মোট আয় ০ করবেন?': 'Reset Total Income to 0?',
  'নেট মুনাফা / ক্যাশ ০ করবেন?': 'Reset Net Profit / Cash to 0?',
  'আয়, খরচ ও সংগ্রহ ০ করবেন?': 'Clear Income, Expense & Receipts?',
  'সকল বকেয়া ০ করবেন?': 'Clear All Dues?',
  'সব হিসাব ও বকেয়া ০ করবেন?': 'Clear All Accounts & Dues?',
  'সম্পূর্ণ অ্যাপ রিসেট করবেন?': 'Factory Reset App?',
  'হ্যাঁ, চালু করুন': 'Yes, Activate',
  'রিস্টোর করুন': 'Restore',
  'হ্যাঁ, ০ করুন': 'Yes, Reset to 0',
  'হ্যাঁ, বকেয়া ০ করুন': 'Yes, Clear Dues',
  'হ্যাঁ, সব ০ করুন': 'Yes, Clear All',
  'হ্যাঁ, সব মুছে ফেলুন': 'Yes, Delete Everything',
  'নতুন মাস শুরু': 'Start New Month',
  'ক্লাস, ব্যাচ ও হাজিরা': 'Classes, Batches & Attendance',
  'আদায়': 'Collected',
  'এখনো কোনো ক্লাস তৈরি করা হয়নি': 'No classes created yet',
  'ব্যাচ / শিক্ষার্থী': 'Batch / Student',
  'সপ্তাহে কত দিন ক্লাস': 'Classes per week',
  'বার নির্বাচন করুন:': 'Select days:',
  'পূর্বের সময়সূচি পরিবর্তন:': 'Previous schedule changes:',
  'যেমন: অষ্টম শ্রেণি বা SSC ২০২৭': 'e.g., Class 8 or SSC 2027',
  'যেমন: বিজ্ঞান ও গণিত স্পেশাল': 'e.g., Science & Math Special',
  'অথবা কাস্টম ক্লাস লিখুন': 'Or enter a custom class',
  'কাস্টম ক্লাস নাম': 'Custom Class Name',
  'যেমন: সকাল ব্যাচ (A)': 'e.g., Morning Batch (A)',
  'গণিত / বিজ্ঞান': 'Math / Science',
  'কাস্টম পরিমাণ লিখুন': 'Enter custom amount',
  'রুম ১০১': 'Room 101',
  'কার্যকর তারিখ': 'Effective Date',
  'পরিবর্তনের কারণ/মন্তব্য': 'Reason / Note for change',
  'সময়সূচি পরিবর্তনের মন্তব্য': 'Schedule change note',
  'ব্যাচ মুছে ফেলবেন?': 'Delete Batch?',
  'ক্লাস মুছে ফেলবেন?': 'Delete Class?',
  'সকল ব্যাচ': 'All Batches',
  'কোনো শিক্ষার্থী পাওয়া যায়নি': 'No students found',
  'নাম, ক্লাস, ব্যাচ, অভিভাবক বা ফোন দিয়ে খুঁজুন...': 'Search by name, class, batch, guardian, or phone...',
  'শিক্ষার্থী খুঁজুন': 'Search students',
  'সার্চ মুছুন': 'Clear search',
  'ব্যাচ অনুযায়ী ফিল্টার': 'Filter by batch',
  'শিক্ষার্থী মুছুন': 'Delete student',
  'ফি ছাড় (Discount — ঐচ্ছিক)': 'Fee Discount (Optional)',
  'ফি ছাড় (ঐচ্ছিক)': 'Fee Discount (Optional)',
  'বাবা': 'Father',
  'মা': 'Mother',
  'যেমন: তানজিম রহমান': 'e.g., Tanzim Rahman',
  'কার্যকর মাস': 'Effective Month',
  'কারণ (ঐচ্ছিক)': 'Reason (Optional)',
  'ছাড়ের পরিমাণ': 'Discount Amount',
  'ছাড় কার্যকর মাস': 'Discount Effective Month',
  'মন্তব্য (যেমন: ভাই-বোন)': 'Note (e.g., Sibling)',
  'যেমন: 10': 'e.g., 10',
  'যেমন: মো. করিম': 'e.g., Md. Karim',
  'এলাকা / গ্রাম': 'Area / Village',
  'বকেয়া রিমাইন্ডার (Due Reminder)': 'Due Reminder',
  'পেমেন্ট রিমাইন্ডার (Payment)': 'Payment Reminder',
  'কালেকশন রিমাইন্ডার (Collection)': 'Collection Reminder',
  'সকল শিক্ষার্থী / সাধারণ': 'All Students / General',
  'নির্দিষ্ট ব্যাচ': 'Specific Batch',
  'নির্দিষ্ট শিক্ষার্থী': 'Specific Student',
  'ব্যাচ নির্বাচন করুন': 'Select Batch',
  'শিক্ষার্থী নির্বাচন করুন': 'Select Student',
  'রিমাইন্ডারের ধরন': 'Reminder Type',
  'শিরোনাম (যেমন: মাসের ১০ তারিখ বেতন)': 'Title (e.g., Tuition due on day 10)',
  'রিমাইন্ডার তারিখ': 'Reminder Date',
  'রিমাইন্ডার সময়': 'Reminder Time',
  'লক্ষ্য': 'Target',
  'রিমাইন্ডার বার্তা লিখুন...': 'Write reminder message...',
  'রিমাইন্ডার চালু/বন্ধ': 'Toggle reminder',
  'রিমাইন্ডার মুছুন': 'Delete reminder',
  'চলতি মাসের বেতন বাকি': 'Current month tuition due',
  'অতিরিক্ত ভুল চেষ্টার কারণে লক হয়েছে': 'Locked due to too many failed attempts',
  'কোনো অন্যান্য ফি তৈরি করা নেই।': 'No other fees created yet.',
  'নতুন অন্যান্য ফি তৈরি ও Assign': 'Create & Assign Other Fee',
  'কাদের জন্য প্রযোজ্য (Assign)': 'Assign To',
  'জনপ্রতি': 'Per Student',
  '(নিষ্ক্রিয়)': '(Inactive)',
  'যেমন: 1500': 'e.g., 1500',
  'যেমন: BKX90821A': 'e.g., BKX90821A',
  'টার্গেট নির্বাচন': 'Select Target',
  'সংক্ষিপ্ত তথ্য': 'Quick Info',
  'নাম, রশিদ নং, খাত বা Transaction ID দিয়ে খুঁজুন...': 'Search by name, receipt no, category, or Transaction ID...',
  'পেমেন্ট বাতিল (Void)': 'Void Payment',
  'কোনো আয় বা ব্যয়ের এন্ট্রি নেই': 'No income or expense entries yet',
  'শিরোনাম': 'Title',
  'স্ট্যাটাস': 'Status',
  'বিবরণ / নোট': 'Description / Note',
  'বাতিলের কারণ': 'Void Reason',
  'অতিরিক্ত বিবরণ লিখুন...': 'Add extra details...',
  'যেমন: ভুল পরিমাণ ঠিক করা হলো': 'e.g., Corrected wrong amount',
  'শিক্ষক / স্যার ব্যবস্থাপনা ও সম্মানী': 'Teacher Management & Payroll',
  'মোট মাসিক বেতন': 'Total Monthly Salary',
  'এখনও কোনো শিক্ষক যোগ করা হয়নি': 'No teachers added yet',
  'নাম *': 'Name *',
  'তালিকা থেকে মুছুন': 'Remove from list',
  'যেমন: মো. করিম স্যার': 'e.g., Md. Karim Sir',
  'যেমন: গণিত': 'e.g., Mathematics',
  'যেমন: 8000': 'e.g., 8000',
  'শিক্ষক সম্মানী বাতিল (Void)': 'Void Teacher Salary',
  'শিক্ষক তালিকা থেকে অপসারণ': 'Remove Teacher',
  'রিফান্ড (টাকা ফেরত) ব্যবস্থাপনা': 'Refund Management',
  'এই মাসে রিফান্ড': 'Refunds This Month',
  'কোনো রিফান্ড রেকর্ড নেই': 'No refund records yet',
  'নির্বাচন করুন (ঐচ্ছিক)': 'Select (Optional)',
  'যেমন: 500': 'e.g., 500',
  'রিফান্ড সংক্রান্ত বিবরণ...': 'Refund details...',
  'রিফান্ড বাতিল (Void)': 'Void Refund',
  'অডিট হিস্ট্রি ও সংশোধন লগ': 'Audit History & Correction Log',
  'সব রেকর্ড ধরন': 'All Record Types',
  'কোনো অডিট লগ নেই': 'No audit logs yet',
  'পূর্বে:': 'Before:',
  'পরে:': 'After:',
  'মূল রেকর্ড সময় (অপরিবর্তনীয়):': 'Original Recorded Time (Immutable):',
  'রেফারেন্স': 'Reference',
  'অতিরিক্ত তথ্য...': 'Additional info...',
  'যেমন: ভুল অঙ্ক সংশোধন / মাধ্যম পরিবর্তন': 'e.g., Fixed amount / changed method',
  'শিক্ষাবর্ষ ও শ্রেণি উন্নয়ন': 'Academic Year & Promotion',
  'সব সক্রিয় শিক্ষার্থী': 'All Active Students',
  'বর্তমান ব্যাচেই রাখুন': 'Keep in Current Batch',
  'দিয়েছেন': 'Paid',
  'বেতন / অন্যান্য': 'Tuition / Other',
  'মোট আদায়': 'Total Collected',
  'মাসিক বেতন লেজার': 'Monthly Tuition Ledger',
  'জমা (চলতি)': 'Paid (Current)',
  'অন্যান্য ফি লেজার': 'Other Fees Ledger',
  'সর্বমোট পরিশোধিত (সব খাত)': 'Total Paid (All)',
  'সর্বমোট বকেয়া (বেতন + অন্যান্য)': 'Total Due (Tuition + Other)',
  'উপস্থিতি': 'Attendance',
  '+ যোগ': '+ Add',
  '− কর্তন': '− Deduct',
  'পরিশোধিত মাস': 'Paid Months',
  'বাকি মাস': 'Due Months',
  'ব্যাচ পরিবর্তন': 'Change Batch',
  'লেজার প্রিন্ট / PDF': 'Print Ledger / PDF',
  'তথ্য সম্পাদনা': 'Edit Profile',
  'শিক্ষার্থী মুছে ফেলুন': 'Delete Student',
  'যোগ বা বিয়োগ': 'Add or Deduct',
  'টাকা (৳)': 'Amount (৳)',
  'সমন্বয়ের কারণ / নোট': 'Adjustment Reason / Note',
  'বাতিল (Void — ইতিহাস মুছবে না)': 'Void (keeps history)',
  'যেমন: সময় পরিবর্তন': 'e.g., Schedule changed',
  'শিক্ষার্থী মুছে ফেলবেন?': 'Delete Student?',
  'ক্লাস / ব্যাচ': 'Class / Batch',
  'কোন মাসের জন্য': 'For Month',
  'মাসভিত্তিক বণ্টন:': 'Monthly Allocation:',
  'অতিরিক্ত ক্রেডিট জমা': 'Overpayment Credit Added',
  'ক্রেডিট সমন্বয়': 'Credit Applied',
  'তারিখ ও বার': 'Date & Day',
  'এন্ট্রি রেকর্ড সময়': 'Entry Recorded At',
  'রেফারেন্স / নোট': 'Reference / Note',
  'অবশিষ্ট ক্রেডিট ব্যালেন্স': 'Remaining Credit Balance',
  'লগআউট': 'Log Out',
};

/**
 * Reverse dictionary so any remaining hardcoded English UI labels are cleanly
 * rendered in Bengali when language === 'bn'. User-entered names/data are untouched.
 */
const EN_TO_BN_EXACT: Record<string, string> = {
  'Edit Profile': 'প্রোফাইল সম্পাদনা',
  'Teacher Profile': 'শিক্ষক প্রোফাইল',
  'Subjects': 'বিষয়সমূহ',
  'App Security': 'অ্যাপ নিরাপত্তা',
  'Device Storage': 'ডিভাইস স্টোরেজ',
  'Billing Rollover': 'নতুন মাস শুরু',
  'Light Mode': 'লাইট মোড',
  'Dark Mode': 'ডার্ক মোড',
  'System Default': 'সিস্টেম ডিফল্ট',
  'Appearance': 'অ্যাপের থিম',
  'App Language': 'অ্যাপের ভাষা',
  '12-Hour (AM/PM)': '১২-ঘণ্টা (AM/PM)',
  '24-Hour': '২৪-ঘণ্টা',
  '12-Hour': '১২-ঘণ্টা',
  'Due Reminder': 'বকেয়া রিমাইন্ডার',
  'Payment Reminder': 'পেমেন্ট রিমাইন্ডার',
  'Collection Reminder': 'কালেকশন রিমাইন্ডার',
  'Transaction PIN': 'ট্রানজেকশন PIN',
  'Biometric': 'বায়োমেট্রিক',
  'Password': 'পাসওয়ার্ড',
  'Pattern': 'প্যাটার্ন',
  'Assign': 'বরাদ্দ',
  'Discount': 'ছাড়',
  'Void': 'বাতিল',
  'Voided': 'বাতিল',
  'Save': 'সংরক্ষণ করুন',
  'Cancel': 'বাতিল',
  'Close': 'বন্ধ করুন',
  'Delete': 'মুছে ফেলুন',
  'Edit': 'সম্পাদনা',
  'Update': 'আপডেট',
  'Settings': 'সেটিংস',
  'Search': 'খুঁজুন',
  'Filter': 'ফিল্টার',
  'Reset': 'রিসেট',
  'Add': 'যোগ করুন',
  'Back': 'পেছনে',
  'Next': 'পরবর্তী',
  'Skip': 'এড়িয়ে যান',
  'Privacy Policy': 'গোপনীয়তা নীতি',
  'About App': 'অ্যাপ সম্পর্কে',
  'Developed By': 'অ্যাপ নির্মাতা',
  'Developer Information': 'নির্মাতার পরিচিতি',
  'Version': 'সংস্করণ',
  'Contact': 'যোগাযোগ',
  'Offline': 'অফলাইন',
  'NEW': 'নতুন',
};

export function translateEnTextToBn(raw: string): string {
  if (!raw) return raw;
  const trimmed = raw.trim();
  if (!trimmed) return raw;
  const exact = EN_TO_BN_EXACT[trimmed];
  if (exact) {
    return raw.replace(trimmed, exact);
  }
  // Clean parenthetical mixed-English suffixes inside Bengali labels
  if (/[\u0980-\u09FF]/.test(trimmed)) {
    let out = trimmed;
    const mixedCleanups: [RegExp, string][] = [
      [/\s*\(Teacher Profile\)/g, ''],
      [/\s*\(Subjects\)/g, ''],
      [/\s*\(App Security\)/g, ''],
      [/\s*\(Edit Profile\)/g, ''],
      [/\s*\(Billing Rollover\)/g, ''],
      [/\s*\(Due Reminder\)/g, ''],
      [/\s*\(Device Storage\)/g, ' (ডিভাইস স্টোরেজ)'],
      [/\s*\(Void\)/g, ''],
      [/\s*\(Language\)/g, ''],
      [/\s*\(Appearance\)/g, ''],
      [/\s*\(Assign\)/g, ''],
      [/\bTransaction PIN\b/g, 'ট্রানজেকশন PIN'],
    ];
    for (const [re, rep] of mixedCleanups) {
      if (re.test(out)) out = out.replace(re, rep);
    }
    if (out !== trimmed) return raw.replace(trimmed, out.trim());
  }
  return raw;
}

const BN_DIGIT_MAP: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

function bnDigitsToEn(s: string): string {
  return s.replace(/[০-৯]/g, (d) => BN_DIGIT_MAP[d] ?? d);
}

function isBengaliChar(ch: string | undefined): boolean {
  if (!ch) return false;
  const code = ch.charCodeAt(0);
  return code >= 0x0980 && code <= 0x09ff;
}

/**
 * Replaces a Bengali token only when it is not immediately preceded or followed
 * by another Bengali character (equivalent to lookbehind/lookahead without
 * requiring ES2018 regex lookbehind support on older Android WebViews).
 */
function replaceBengaliWord(input: string, token: string, replacement: string): string {
  if (!token || input.indexOf(token) === -1) return input;
  let result = '';
  let pos = 0;
  while (pos < input.length) {
    const idx = input.indexOf(token, pos);
    if (idx === -1) {
      result += input.slice(pos);
      break;
    }
    const prev = idx > 0 ? input[idx - 1] : undefined;
    const next = idx + token.length < input.length ? input[idx + token.length] : undefined;
    result += input.slice(pos, idx);
    if (!isBengaliChar(prev) && !isBengaliChar(next)) {
      result += replacement;
    } else {
      result += token;
    }
    pos = idx + token.length;
  }
  return result;
}

/**
 * Translates a single UI text string from Bengali to English when exact or
 * matching known UI patterns. Never touches unrelated text or proper names.
 */
export function translateBnTextToEn(raw: string): string {
  if (!raw) return raw;
  const trimmed = raw.trim();
  if (!trimmed) return raw;

  // Quick bailout if text contains no Bengali characters
  if (!/[\u0980-\u09FF]/.test(trimmed)) return raw;

  // 1. Exact lookup
  const exact = BN_TO_EN_EXACT[trimmed];
  if (exact) {
    return raw.replace(trimmed, exact);
  }

  let out = trimmed;

  // 2. Full & short Bengali months with strict Bengali word boundaries
  //    so substrings like "মে" inside "পেমেন্ট" are NEVER corrupted.
  for (let i = 0; i < BN_FULL_MONTHS.length; i += 1) {
    out = replaceBengaliWord(out, BN_FULL_MONTHS[i], EN_FULL_MONTHS[i]);
  }
  for (let i = 0; i < BN_SHORT_MONTHS.length; i += 1) {
    out = replaceBengaliWord(out, BN_SHORT_MONTHS[i], EN_SHORT_MONTHS[i]);
  }

  // 3. Common composite UI phrases
  const phraseReplacements: [RegExp, string][] = [
    [/^সব\s*\(([\d০-৯]+)\)$/, 'All ($1)'],
    [/^আয়\s*\(([\d০-৯]+)\)$/, 'Income ($1)'],
    [/^খরচ\s*\(([\d০-৯]+)\)$/, 'Expense ($1)'],
    [/^বাতিল\s*\(([\d০-৯]+)\)$/, 'Voided ($1)'],
    [/^([\d০-৯]+)\s*টি$/, '$1'],
    [/^([\d০-৯]+)\s*জন$/, '$1'],
    [/^([\d০-৯]+)\s*মাস$/, '$1 mo'],
    [/^([\d০-৯]+)\s*ব্যাচ$/, '$1 batches'],
    [/^মোট\s*([\d০-৯]+)\s*টি লেনদেন$/, '$1 transactions'],
    [/^মোট\s*([\d০-৯]+)\s*জন$/, 'Total $1'],
    [/^মোট\s+(৳.+)$/, 'Total $1'],
    [/^পূর্ণ বকেয়া\s*\((.+)\)$/, 'Full Due ($1)'],
    [/^নিট মুনাফা\s*\((.+)\)$/, 'Net Profit ($1)'],
    [/^মাসিক আয়\s*\((.+)\)$/, 'Monthly Income ($1)'],
    [/^অন্যান্য আয়:\s*(.+)$/, 'Extra Income: $1'],
    [/^রিফান্ড:\s*(.+)$/, 'Refund: $1'],
    [/^কারণ:\s*(.+)$/, 'Reason: $1'],
    [/^সম্ভাব্য:\s*(.+)$/, 'Potential: $1'],
    [/^আদায়:\s*(.+)$/, 'Collected: $1'],
    [/^মোট বাকি:\s*(.+)$/, 'Due: $1'],
    [/^শিক্ষক সম্মানী:\s*(.+)$/, 'Teacher Salary: $1'],
    [/^মাসিক মুনাফা:\s*(.+)$/, 'Monthly Profit: $1'],
    [/^মোট আদায়:\s*(.*)$/, 'Total Paid: $1'],
    [/^পরিশোধ:\s*([\d০-৯]+)\s*মাস\s*·\s*বাকি:\s*$/, 'Paid: $1 mo · Due: '],
    [/^ডিভাইস টাইমজোন:\s*/, 'Device Timezone: '],
    [/^শিক্ষক সম্মানী\s*—\s*/, 'Teacher Salary — '],
    [/^সংস্করণ\s+([\d.]+)\s*·\s*সম্পূর্ণ অফলাইন কোচিং ও শিক্ষার্থী হিসাব ব্যবস্থাপনা$/, 'Version $1 · Offline coaching & student accounting'],
    [/^-এর মাসিক আদায়$/, ' monthly collection'],
    [/^অনুযায়ী প্রতি মাসের ([\d০-৯]+) তারিখে এবং বাৎসরিক আয় প্রতি বছর ([\d০-৯]+) .+ স্বয়ংক্রিয়ভাবে নতুন ([\d০-৯]+) থেকে শুরু হবে। পুরোনো সব পেমেন্ট রশিদ রিপোর্টে সুরক্ষিত থাকবে।$/, 'auto-resets monthly on day $1 and yearly on Jan $2. All past payment receipts remain safe in reports.'],
    [/\(বকেয়া\)/g, '(Due)'],
    [/\(পরিশোধিত\)/g, '(Paid)'],
    [/\(অগ্রিম\)/g, '(Advance)'],
    [/\(([\d০-৯]+)\s*জন\s*·\s*([\d০-৯]+)\s*ব্যাচ\)/g, '($1 students · $2 batches)'],
    [/\(([\d০-৯]+)\s*জন\)/g, '($1 students)'],
    [/\(([\d০-৯]+)টি\)/g, '($1)'],
    [/^মাসিক হিসাব$/, 'Monthly'],
    [/^দৈনিক হিসাব$/, 'Daily'],
    [/^বার্ষিক হিসাব$/, 'Yearly'],
    [/^প্রতি মাসের\s*([\d০-৯]+)\s*তারিখ$/, 'Day $1 of month'],
    [/^যেমন:\s*বার্ষিক পরীক্ষার ফি\s*([\d০-৯]+)$/, 'e.g., Annual Exam Fee $1'],
    [/^যেমন:\s*বাকি টাকা আগামী সপ্তাহে$/, 'e.g., Balance next week'],
    [/^আপনার প্রতিষ্ঠানের নাম লিখুন$/, 'Enter your coaching center name'],
    [/^শিক্ষক বা পরিচালকের নাম$/, 'Teacher or director name'],
    [/^প্রতিষ্ঠানের ঠিকানা$/, 'Center address'],
    [/^শিক্ষকের নাম \*$/, 'Teacher name *'],
    [/^মোবাইল নম্বর \(ঐচ্ছিক\)$/, 'Mobile number (optional)'],
    [/^সর্বশেষ ব্যাকআপ:/, 'Last backup:'],
    [/^এখনো কোনো ব্যাকআপ নেওয়া হয়নি/, 'No backup created yet'],
  ];

  for (const [regex, replacement] of phraseReplacements) {
    if (regex.test(out)) {
      out = out.replace(regex, replacement);
    }
  }

  // 4. Token-level replacements for common middle-dot metadata strings
  if (out.includes('·')) {
    out = out
      .split('·')
      .map((seg) => {
        const s = seg.trim();
        return BN_TO_EN_EXACT[s] || s;
      })
      .join(' · ');
  }

  // 5. Convert Bengali digits to ASCII digits when string was translated or is a date/number
  if (out !== trimmed) {
    out = bnDigitsToEn(out);
    return raw.replace(trimmed, out);
  }

  return raw;
}

const textOriginals = new WeakMap<Text, string>();
const attrOriginals = new WeakMap<Element, Map<string, string>>();
const TRANSLATED_ATTRS = ['placeholder', 'aria-label', 'title'] as const;

function applyNodeTranslation(node: Node, lang: AppLanguage) {
  if (node.nodeType === Node.TEXT_NODE) {
    const textNode = node as Text;
    const parent = textNode.parentElement;
    if (!parent) return;
    const tag = parent.tagName;
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'TEXTAREA') return;
    if (parent.closest('[data-no-i18n="true"]')) return;

    const current = textNode.nodeValue ?? '';
    if (lang === 'en') {
      if (!textOriginals.has(textNode) && /[\u0980-\u09FF]/.test(current)) {
        textOriginals.set(textNode, current);
      }
      const orig = textOriginals.get(textNode);
      if (orig !== undefined) {
        const next = translateBnTextToEn(orig);
        if (current !== next) textNode.nodeValue = next;
      }
    } else {
      if (textOriginals.has(textNode)) {
        const orig = textOriginals.get(textNode)!;
        const cleaned = translateEnTextToBn(orig);
        if (current !== cleaned) textNode.nodeValue = cleaned;
        textOriginals.delete(textNode);
      } else {
        const cleaned = translateEnTextToBn(current);
        if (cleaned !== current) {
          textOriginals.set(textNode, current);
          textNode.nodeValue = cleaned;
        }
      }
    }
    return;
  }

  if (node.nodeType === Node.ELEMENT_NODE) {
    const el = node as Element;
    if (el.getAttribute('data-no-i18n') === 'true') return;

    for (const attr of TRANSLATED_ATTRS) {
      const val = el.getAttribute(attr);
      if (val === null) continue;
      if (lang === 'en') {
        let map = attrOriginals.get(el);
        if (!map) {
          map = new Map();
          attrOriginals.set(el, map);
        }
        if (!map.has(attr) && /[\u0980-\u09FF]/.test(val)) {
          map.set(attr, val);
        }
        const orig = map.get(attr);
        if (orig !== undefined) {
          const next = translateBnTextToEn(orig);
          if (val !== next) el.setAttribute(attr, next);
        }
      } else {
        const map = attrOriginals.get(el);
        if (map && map.has(attr)) {
          const orig = map.get(attr)!;
          const cleaned = translateEnTextToBn(orig);
          if (val !== cleaned) el.setAttribute(attr, cleaned);
          map.delete(attr);
        } else {
          const cleaned = translateEnTextToBn(val);
          if (cleaned !== val) el.setAttribute(attr, cleaned);
        }
      }
    }

    for (let i = 0; i < el.childNodes.length; i += 1) {
      applyNodeTranslation(el.childNodes[i], lang);
    }
  }
}

/**
 * Installs a lightweight bidirectional MutationObserver that translates UI text
 * between বাংলা and English instantaneously without modifying React state or stored data.
 */
export function startDOMTranslationObserver(lang: AppLanguage): () => void {
  if (typeof document === 'undefined' || !document.body) {
    return () => {};
  }

  applyNodeTranslation(document.body, lang);

  let scheduled = false;
  const pending = new Set<Node>();

  const flush = () => {
    scheduled = false;
    pending.forEach((n) => {
      if (n.isConnected) applyNodeTranslation(n, lang);
    });
    pending.clear();
  };

  const observer = new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.type === 'childList') {
        m.addedNodes.forEach((node) => pending.add(node));
      } else if (m.type === 'characterData') {
        pending.add(m.target);
      } else if (m.type === 'attributes' && m.target) {
        pending.add(m.target);
      }
    }
    if (!scheduled && pending.size > 0) {
      scheduled = true;
      window.requestAnimationFrame(flush);
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: [...TRANSLATED_ATTRS],
  });

  return () => {
    observer.disconnect();
  };
}
