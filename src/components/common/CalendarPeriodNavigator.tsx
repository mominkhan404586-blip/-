import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Globe,
  RotateCcw,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { AppLanguage } from '../../types';
import {
  buildDynamicMonthGrid,
  formatMonthLabel,
  formatYearLabel,
  getDeviceTimeZone,
  getLocalMonthKey,
  getMonthRelationLabel,
  getMonthRelationText,
  parseMonthKey,
  resolveEffectiveTimeZone,
  shiftMonthKey,
  shiftYearInMonthKey,
} from '../../utils/dateSystem';
import { getCopy } from '../../utils/i18n';

interface CalendarPeriodNavigatorProps {
  monthKey: string;
  onChangeMonthKey: (nextMonthKey: string) => void;
  lang?: AppLanguage;
  preferredTimeZone?: string;
  showTimezone?: boolean;
  compact?: boolean;
  label?: string;
}

/**
 * Dynamic unlimited Month & Year navigator for Dashboard, Reports, and Rollover.
 * Supports Previous/Next Month, Previous/Next Year, interactive 12-month grid
 * for ANY past or future year, and instant jump to the device's real current month.
 */
export function CalendarPeriodNavigator({
  monthKey,
  onChangeMonthKey,
  lang = 'bn',
  preferredTimeZone,
  showTimezone = true,
  compact = false,
  label,
}: CalendarPeriodNavigatorProps) {
  const copy = getCopy(lang);
  const currentMonthKey = getLocalMonthKey();
  const parsed = parseMonthKey(monthKey) || {
    year: new Date().getFullYear(),
    month: new Date().getMonth() + 1,
  };
  const relation = getMonthRelationLabel(monthKey, currentMonthKey, lang);
  const relationText = getMonthRelationText(relation, lang);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState(parsed.year);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setPickerYear(parsed.year);
  }, [parsed.year]);

  useEffect(() => {
    if (!pickerOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setPickerOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [pickerOpen]);

  const monthGrid = buildDynamicMonthGrid(pickerYear, lang);
  const timeZone = preferredTimeZone
    ? resolveEffectiveTimeZone(preferredTimeZone)
    : getDeviceTimeZone();

  return (
    <div ref={containerRef} className="relative" data-no-i18n="true">
      <div
        className={`rounded-2xl bg-white border border-[#DCE6E1] ${
          compact ? 'px-2.5 py-2' : 'p-3'
        } flex flex-wrap items-center justify-between gap-2`}
      >
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onChangeMonthKey(shiftYearInMonthKey(monthKey, -1))}
            aria-label={copy.prevYear}
            title={copy.prevYear}
            className="w-8 h-8 rounded-lg border border-[#DCE6E1] bg-[#F4F7F5] hover:bg-[#E3F2EC] text-[#445C53] hover:text-[#0B533E] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <ChevronsLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onChangeMonthKey(shiftMonthKey(monthKey, -1))}
            aria-label={copy.prevMonth}
            title={copy.prevMonth}
            className="w-8 h-8 rounded-lg border border-[#DCE6E1] bg-[#F4F7F5] hover:bg-[#E3F2EC] text-[#445C53] hover:text-[#0B533E] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setPickerOpen((prev) => !prev)}
          aria-expanded={pickerOpen}
          aria-label={copy.selectMonthYear}
          className="flex-1 min-w-[140px] flex items-center justify-center gap-2 px-3 py-1.5 rounded-xl hover:bg-[#EAF2EE] transition-colors cursor-pointer"
        >
          <Calendar className="w-4 h-4 text-[#0F6B50] shrink-0" />
          <div className="text-center min-w-0">
            {label && (
              <p className="text-[10px] font-medium text-[#687E76] leading-none mb-0.5 truncate">
                {label}
              </p>
            )}
            <div className="flex items-center justify-center gap-1.5 flex-wrap">
              <span className="text-sm font-bold text-[#11221B] whitespace-nowrap">
                {formatMonthLabel(monthKey, lang)}
              </span>
              <span
                className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md whitespace-nowrap ${
                  relation === 'current'
                    ? 'bg-[#E3F2EC] text-[#0B533E]'
                    : relation === 'future'
                    ? 'bg-blue-50 text-blue-700'
                    : 'bg-[#FEF3E2] text-[#B45309]'
                }`}
              >
                {relationText}
              </span>
            </div>
          </div>
        </button>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onChangeMonthKey(shiftMonthKey(monthKey, 1))}
            aria-label={copy.nextMonth}
            title={copy.nextMonth}
            className="w-8 h-8 rounded-lg border border-[#DCE6E1] bg-[#F4F7F5] hover:bg-[#E3F2EC] text-[#445C53] hover:text-[#0B533E] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onChangeMonthKey(shiftYearInMonthKey(monthKey, 1))}
            aria-label={copy.nextYear}
            title={copy.nextYear}
            className="w-8 h-8 rounded-lg border border-[#DCE6E1] bg-[#F4F7F5] hover:bg-[#E3F2EC] text-[#445C53] hover:text-[#0B533E] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <ChevronsRight className="w-4 h-4" />
          </button>
        </div>

        {(relation !== 'current' || showTimezone) && (
          <div className="w-full pt-1.5 border-t border-[#EAF2EE] flex flex-wrap items-center justify-between gap-2 text-[11px]">
            {showTimezone ? (
              <span className="inline-flex items-center gap-1 text-[#687E76] font-mono">
                <Globe className="w-3 h-3 shrink-0" />
                {timeZone}
              </span>
            ) : (
              <span />
            )}
            {relation !== 'current' && (
              <button
                type="button"
                onClick={() => {
                  onChangeMonthKey(currentMonthKey);
                  setPickerOpen(false);
                }}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#E3F2EC] text-[#0B533E] font-bold hover:bg-[#D5EBE2] transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" />
                {copy.goToCurrentMonth}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Interactive Year & 12-Month Grid Picker */}
      {pickerOpen && (
        <div
          role="dialog"
          aria-label={copy.selectMonthYear}
          className="absolute left-0 right-0 sm:left-1/2 sm:-translate-x-1/2 sm:w-80 top-full mt-2 z-40 rounded-2xl bg-white border border-[#DCE6E1] shadow-xl p-3 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setPickerYear((y) => Math.max(1900, y - 1))}
              aria-label={copy.prevYear}
              className="w-9 h-9 rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] hover:bg-[#E3F2EC] text-[#11221B] flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2">
              <input
                type="number"
                aria-label="Year"
                min={1900}
                max={2999}
                value={pickerYear}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  if (Number.isFinite(n) && n >= 1900 && n <= 2999) {
                    setPickerYear(Math.round(n));
                  }
                }}
                className="w-24 text-center font-mono font-bold text-sm px-2 py-1.5 rounded-xl border border-[#DCE6E1] outline-none focus:border-[#0F6B50]"
              />
              <span className="text-xs font-semibold text-[#687E76]">
                ({formatYearLabel(pickerYear, lang)})
              </span>
            </div>
            <button
              type="button"
              onClick={() => setPickerYear((y) => Math.min(2999, y + 1))}
              aria-label={copy.nextYear}
              className="w-9 h-9 rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] hover:bg-[#E3F2EC] text-[#11221B] flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {monthGrid.map((m) => {
              const isSelected = m.key === monthKey;
              const isCurrent = m.key === currentMonthKey;
              return (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => {
                    onChangeMonthKey(m.key);
                    setPickerOpen(false);
                  }}
                  className={`py-2 px-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'bg-[#0F6B50] text-white font-bold shadow-sm'
                      : isCurrent
                      ? 'bg-[#E3F2EC] text-[#0B533E] border border-[#0F6B50]/30'
                      : 'bg-[#F4F7F5] text-[#445C53] hover:bg-[#E3F2EC] hover:text-[#0B533E]'
                  }`}
                >
                  {m.shortLabel}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-1.5 border-t border-[#EAF2EE]">
            <button
              type="button"
              onClick={() => {
                onChangeMonthKey(currentMonthKey);
                setPickerYear(Number(currentMonthKey.slice(0, 4)));
                setPickerOpen(false);
              }}
              className="text-xs font-bold text-[#0F6B50] hover:underline cursor-pointer"
            >
              {copy.goToCurrentMonth} ({formatMonthLabel(currentMonthKey, lang)})
            </button>
            <button
              type="button"
              onClick={() => setPickerOpen(false)}
              className="text-xs font-semibold text-[#687E76] hover:text-[#11221B] cursor-pointer"
            >
              {lang === 'en' ? 'Close' : 'বন্ধ'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
