/**
 * Unified Date, Local Time & Timezone System for BatchFee.
 * Single source of truth for Dashboard, Calendar, Monthly Report, Yearly Report,
 * Billing Rollover, and Transaction timestamps.
 *
 * Zero hardcoded years: always derives today, current month, and current year
 * from the mobile device's system clock and default timezone (e.g., Asia/Dhaka
 * in Bangladesh, or the local timezone in any other country).
 */

export type DateLocale = 'bn' | 'en';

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
] as const;

export const BN_SHORT_MONTHS = [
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
] as const;

export const EN_FULL_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export const EN_SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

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

export function formatNumberForLocale(value: number | string, lang: DateLocale = 'bn'): string {
  return lang === 'bn' ? toBnDigits(value) : String(value);
}

/**
 * Returns the device's default IANA timezone (e.g., "Asia/Dhaka" in Bangladesh,
 * or whatever local timezone the device is configured to use).
 */
export function getDeviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local';
  } catch {
    return 'Local';
  }
}

export interface LocalDateParts {
  year: number;
  month: number; // 1–12
  day: number; // 1–31
  hour: number; // 0–23
  minute: number; // 0–59
  second: number; // 0–59
}

/**
 * Extracts exact local date/time parts for a given Date in the specified
 * timezone (or the device's default local timezone when omitted).
 */
export function getLocalDateParts(date = new Date(), timeZone?: string): LocalDateParts {
  if (!timeZone) {
    return {
      year: date.getFullYear(),
      month: date.getMonth() + 1,
      day: date.getDate(),
      hour: date.getHours(),
      minute: date.getMinutes(),
      second: date.getSeconds(),
    };
  }

  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
    const parts = formatter.formatToParts(date);
    const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
    const hourRaw = get('hour');
    return {
      year: get('year'),
      month: get('month'),
      day: get('day'),
      hour: hourRaw === 24 ? 0 : hourRaw,
      minute: get('minute'),
      second: get('second'),
    };
  } catch {
    return {
      year: date.getFullYear(),
      month: date.getMonth() + 1,
      day: date.getDate(),
      hour: date.getHours(),
      minute: date.getMinutes(),
      second: date.getSeconds(),
    };
  }
}

export function getLocalDateISO(date = new Date(), timeZone?: string): string {
  const { year, month, day } = getLocalDateParts(date, timeZone);
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function getLocalDateTimeISO(date = new Date(), timeZone?: string): string {
  const { year, month, day, hour, minute, second } = getLocalDateParts(date, timeZone);
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}T${String(
    hour
  ).padStart(2, '0')}:${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}`;
}

export function getLocalMonthKey(date = new Date(), timeZone?: string): string {
  const { year, month } = getLocalDateParts(date, timeZone);
  return `${year}-${String(month).padStart(2, '0')}`;
}

export function getLocalYear(date = new Date(), timeZone?: string): number {
  return getLocalDateParts(date, timeZone).year;
}

export function isValidMonthKey(monthKey?: string): boolean {
  if (!monthKey) return false;
  const m = /^(\d{4})-(\d{2})$/.exec(monthKey.trim());
  if (!m) return false;
  const month = Number(m[2]);
  return month >= 1 && month <= 12;
}

export function parseMonthKey(monthKey: string): { year: number; month: number } | null {
  const m = /^(\d{4})-(\d{2})$/.exec(monthKey.trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  if (month < 1 || month > 12 || year < 1900 || year > 2999) return null;
  return { year, month };
}

export function makeMonthKey(year: number, month: number): string {
  const safeYear = Math.min(2999, Math.max(1900, Math.round(year)));
  const d = new Date(safeYear, month - 1, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const parsed = parseMonthKey(monthKey);
  if (!parsed) return monthKey;
  const d = new Date(parsed.year, parsed.month - 1 + deltaMonths, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function shiftYearInMonthKey(monthKey: string, deltaYears: number): string {
  return shiftMonthKey(monthKey, deltaYears * 12);
}

export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

export function getMonthDateBounds(monthKey: string): { startISO: string; endISO: string } {
  const parsed = parseMonthKey(monthKey);
  if (!parsed) {
    const fallback = getLocalMonthKey();
    return getMonthDateBounds(fallback);
  }
  const mm = String(parsed.month).padStart(2, '0');
  const days = getDaysInMonth(parsed.year, parsed.month);
  return {
    startISO: `${parsed.year}-${mm}-01`,
    endISO: `${parsed.year}-${mm}-${String(days).padStart(2, '0')}`,
  };
}

export function getYearDateBounds(year: number): { startISO: string; endISO: string } {
  return {
    startISO: `${year}-01-01`,
    endISO: `${year}-12-31`,
  };
}

export function formatMonthLabel(monthKey: string, lang: DateLocale = 'bn'): string {
  const parsed = parseMonthKey(monthKey);
  if (!parsed) return monthKey;
  const monthIdx = parsed.month - 1;
  if (lang === 'en') {
    const monthName = EN_FULL_MONTHS[monthIdx];
    return monthName ? `${monthName} ${parsed.year}` : monthKey;
  }
  const monthName = BN_FULL_MONTHS[monthIdx];
  return monthName ? `${monthName} ${toBnDigits(parsed.year)}` : monthKey;
}

export function formatShortMonthLabel(monthKey: string, lang: DateLocale = 'bn'): string {
  const parsed = parseMonthKey(monthKey);
  if (!parsed) return monthKey;
  const monthIdx = parsed.month - 1;
  if (lang === 'en') {
    return `${EN_SHORT_MONTHS[monthIdx]} ${parsed.year}`;
  }
  return `${BN_SHORT_MONTHS[monthIdx]} ${toBnDigits(parsed.year)}`;
}

export function formatYearLabel(year: number | string, lang: DateLocale = 'bn'): string {
  return lang === 'en' ? String(year) : toBnDigits(year);
}

export function formatDateLocalized(iso: string, lang: DateLocale = 'bn'): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  const year = parts[0];
  const monthIdx = Number(parts[1]) - 1;
  const day = parts[2];
  if (lang === 'en') {
    const monthName = EN_SHORT_MONTHS[monthIdx] || parts[1];
    return `${day} ${monthName} ${year}`;
  }
  const monthName = BN_SHORT_MONTHS[monthIdx] || parts[1];
  return `${day} ${monthName} ${year}`;
}

export function formatTodayHeaderLabel(
  date = new Date(),
  lang: DateLocale = 'bn',
  timeZone?: string
): string {
  const parts = getLocalDateParts(date, timeZone);
  const monthIdx = parts.month - 1;
  if (lang === 'en') {
    return `${String(parts.day).padStart(2, '0')} ${EN_SHORT_MONTHS[monthIdx]} ${parts.year}`;
  }
  return `${toBnDigits(String(parts.day).padStart(2, '0'))} ${BN_SHORT_MONTHS[monthIdx]} ${toBnDigits(
    parts.year
  )}`;
}

export function parseMonthLabelToKey(label?: string): string | undefined {
  if (!label) return undefined;
  const trimmed = label.trim();
  if (/^\d{4}-\d{2}$/.test(trimmed)) return trimmed;
  const normalized = fromBnDigits(trimmed);
  const yearMatch = /(\d{4})/.exec(normalized);
  if (!yearMatch) return undefined;
  const year = yearMatch[1];

  const bnIdx = BN_FULL_MONTHS.findIndex((bnName) => normalized.includes(bnName));
  if (bnIdx >= 0) return `${year}-${String(bnIdx + 1).padStart(2, '0')}`;

  const lower = normalized.toLowerCase();
  const enIdx = EN_FULL_MONTHS.findIndex((enName) => lower.includes(enName.toLowerCase()));
  if (enIdx >= 0) return `${year}-${String(enIdx + 1).padStart(2, '0')}`;

  const enShortIdx = EN_SHORT_MONTHS.findIndex((enShort) =>
    lower.includes(enShort.toLowerCase())
  );
  if (enShortIdx >= 0) return `${year}-${String(enShortIdx + 1).padStart(2, '0')}`;

  return undefined;
}

export function buildDynamicMonthGrid(
  year: number,
  lang: DateLocale = 'bn'
): { key: string; month: number; label: string; shortLabel: string }[] {
  return Array.from({ length: 12 }, (_, idx) => {
    const month = idx + 1;
    const key = `${year}-${String(month).padStart(2, '0')}`;
    return {
      key,
      month,
      label: lang === 'en' ? EN_FULL_MONTHS[idx] : BN_FULL_MONTHS[idx],
      shortLabel: lang === 'en' ? EN_SHORT_MONTHS[idx] : BN_SHORT_MONTHS[idx],
    };
  });
}

export function buildDynamicMonthKeyOptions(
  referenceMonthKey = getLocalMonthKey(),
  pastMonths = 12,
  futureMonths = 12,
  lang: DateLocale = 'bn'
): { key: string; label: string }[] {
  const options: { key: string; label: string }[] = [];
  for (let offset = -pastMonths; offset <= futureMonths; offset += 1) {
    const key = shiftMonthKey(referenceMonthKey, offset);
    options.push({ key, label: formatMonthLabel(key, lang) });
  }
  return options;
}

export function compareMonthKeys(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

export function getMonthRelationLabel(
  viewedMonthKey: string,
  currentMonthKey: string,
  lang: DateLocale = 'bn'
): 'past' | 'current' | 'future' {
  if (viewedMonthKey === currentMonthKey) return 'current';
  return viewedMonthKey < currentMonthKey ? 'past' : 'future';
}

export function getMonthRelationText(
  relation: 'past' | 'current' | 'future',
  lang: DateLocale = 'bn'
): string {
  if (lang === 'en') {
    if (relation === 'current') return 'Current Month';
    if (relation === 'future') return 'Future Month';
    return 'Past Month';
  }
  if (relation === 'current') return 'চলতি মাস';
  if (relation === 'future') return 'ভবিষ্যৎ মাস';
  return 'পুরোনো মাস';
}
