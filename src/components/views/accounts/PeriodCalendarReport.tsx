import { CalendarDays, TrendingDown, TrendingUp, Wallet } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { AppData } from '../../../types';
import {
  computeMonthPeriodSummary,
  computeYearPeriodSummary,
  formatCurrency,
} from '../../../utils/coachingLogic';
import {
  buildDynamicMonthGrid,
  formatMonthLabel,
  formatYearLabel,
  getLocalMonthKey,
  parseMonthKey,
} from '../../../utils/dateSystem';
import { getCopy } from '../../../utils/i18n';
import { CalendarPeriodNavigator } from '../../common/CalendarPeriodNavigator';

interface PeriodCalendarReportProps {
  data: AppData;
}

export function PeriodCalendarReport({ data }: PeriodCalendarReportProps) {
  const lang = data.settings.language || 'bn';
  const copy = getCopy(lang);
  const currentMonthKey = getLocalMonthKey();
  const [selectedMonthKey, setSelectedMonthKey] = useState(currentMonthKey);
  const [viewMode, setViewMode] = useState<'monthly' | 'yearly'>('monthly');

  const parsed = parseMonthKey(selectedMonthKey) || {
    year: new Date().getFullYear(),
    month: new Date().getMonth() + 1,
  };

  const monthSummary = useMemo(
    () => computeMonthPeriodSummary(data, selectedMonthKey),
    [data, selectedMonthKey]
  );

  const yearSummary = useMemo(
    () => computeYearPeriodSummary(data, parsed.year),
    [data, parsed.year]
  );

  const monthlyBars = useMemo(() => {
    const grid = buildDynamicMonthGrid(parsed.year, lang);
    const items = grid.map((m) => {
      const s = computeMonthPeriodSummary(data, m.key);
      return {
        ...m,
        income: s.totalIncome,
        expense: s.totalExpense,
        refund: s.totalRefund,
        profit: s.netProfit,
        txCount: s.paymentCount + s.incomeCount,
      };
    });
    const maxVal = Math.max(1, ...items.map((i) => Math.max(i.income, i.expense)));
    return { items, maxVal };
  }, [data, parsed.year, lang]);

  const activeStats = viewMode === 'monthly' ? monthSummary : yearSummary;
  const heading =
    viewMode === 'monthly'
      ? copy.monthSummaryTitle(formatMonthLabel(selectedMonthKey, lang))
      : copy.yearSummaryTitle(formatYearLabel(parsed.year, lang));

  const hasEntries =
    activeStats.paymentCount +
      activeStats.incomeCount +
      activeStats.expenseCount +
      activeStats.refundCount >
    0;

  return (
    <div className="bg-white rounded-2xl border border-[#DCE6E1] p-4 space-y-4" data-no-i18n="true">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-2.5 min-w-0">
          <span className="w-9 h-9 rounded-xl bg-[#E3F2EC] text-[#0B533E] flex items-center justify-center shrink-0">
            <CalendarDays className="w-4.5 h-4.5" />
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-[#11221B]">{copy.monthViewTitle}</h3>
            <p className="text-xs text-[#687E76]">{copy.monthViewDesc}</p>
          </div>
        </div>

        <div className="inline-flex rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] p-0.5 shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('monthly')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
              viewMode === 'monthly'
                ? 'bg-[#0F6B50] text-white shadow-sm'
                : 'text-[#687E76] hover:text-[#11221B]'
            }`}
          >
            {copy.monthlyTab}
          </button>
          <button
            type="button"
            onClick={() => setViewMode('yearly')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
              viewMode === 'yearly'
                ? 'bg-[#0F6B50] text-white shadow-sm'
                : 'text-[#687E76] hover:text-[#11221B]'
            }`}
          >
            {copy.yearlyTab}
          </button>
        </div>
      </div>

      {/* Dynamic Calendar Navigator */}
      <CalendarPeriodNavigator
        monthKey={selectedMonthKey}
        onChangeMonthKey={setSelectedMonthKey}
        lang={lang}
        compact
      />

      <div className="space-y-3">
        <p className="text-xs font-bold text-[#445C53]">{heading}</p>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="rounded-xl border border-[#DCE6E1] bg-[#E3F2EC]/60 p-3">
            <div className="flex items-center gap-1 text-[11px] font-semibold text-[#0F6B50]">
              <TrendingUp className="w-3.5 h-3.5 shrink-0" />
              {copy.totalIncome}
            </div>
            <p className="text-base font-bold font-mono tabular-nums text-[#11221B] mt-1">
              {formatCurrency(activeStats.totalIncome)}
            </p>
            <p className="text-[10px] text-[#445C53] mt-0.5 truncate">
              {copy.tuition}: {formatCurrency(activeStats.tuitionIncome)} · {copy.other}:{' '}
              {formatCurrency(activeStats.otherFeeIncome + activeStats.extraIncome)}
            </p>
          </div>

          <div className="rounded-xl border border-[#DCE6E1] bg-[#FEE2E2]/45 p-3">
            <div className="flex items-center gap-1 text-[11px] font-semibold text-[#B91C1C]">
              <TrendingDown className="w-3.5 h-3.5 shrink-0" />
              {copy.totalExpense}
            </div>
            <p className="text-base font-bold font-mono tabular-nums text-[#B91C1C] mt-1">
              {formatCurrency(activeStats.totalExpense)}
            </p>
            <p className="text-[10px] text-[#445C53] mt-0.5 truncate">
              {copy.teacherSalary}: {formatCurrency(activeStats.teacherSalaryExpense)}
            </p>
          </div>

          <div className="rounded-xl border border-[#DCE6E1] bg-[#FEF3E2] p-3">
            <p className="text-[11px] font-semibold text-[#B45309]">{copy.totalRefund}</p>
            <p className="text-base font-bold font-mono tabular-nums text-[#B45309] mt-1">
              {formatCurrency(activeStats.totalRefund)}
            </p>
            <p className="text-[10px] text-[#687E76] mt-0.5 truncate">
              {activeStats.refundCount} {lang === 'en' ? 'entries' : 'টি এন্ট্রি'}
            </p>
          </div>

          <div className="rounded-xl bg-[#0F6B50] p-3 text-white">
            <div className="flex items-center gap-1 text-[11px] font-semibold text-white/85">
              <Wallet className="w-3.5 h-3.5 shrink-0" />
              {copy.netProfit}
            </div>
            <p className="text-base font-bold font-mono tabular-nums mt-1">
              {formatCurrency(activeStats.netProfit)}
            </p>
            <p className="text-[10px] text-white/75 mt-0.5 truncate">
              {activeStats.paymentCount + activeStats.incomeCount}{' '}
              {lang === 'en' ? 'income' : 'আয়'} · {activeStats.expenseCount}{' '}
              {lang === 'en' ? 'expense' : 'খরচ'}
            </p>
          </div>
        </div>

        {!hasEntries && (
          <div className="rounded-xl border border-dashed border-[#DCE6E1] bg-[#F4F7F5] py-4 px-3 text-center text-xs text-[#687E76]">
            {viewMode === 'monthly' ? copy.noEntriesForMonth : copy.noEntriesForYear}
          </div>
        )}

        {/* 12-Month Breakdown Grid for Selected Year (past, current, or future) */}
        <div className="pt-2 border-t border-[#EAF2EE]">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-bold text-[#11221B]">
              {formatYearLabel(parsed.year, lang)} —{' '}
              {lang === 'en' ? '12-Month Breakdown' : '১২ মাসের হিসাব চিত্র'}
            </p>
            <div className="flex items-center gap-3 text-[10px] text-[#687E76]">
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#0F6B50]" />
                {copy.totalIncome}
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#B91C1C]" />
                {copy.totalExpense}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-2">
            {monthlyBars.items.map((m) => {
              const incH = m.income > 0 ? Math.max(8, Math.round((m.income / monthlyBars.maxVal) * 100)) : 0;
              const expH =
                m.expense > 0 ? Math.max(8, Math.round((m.expense / monthlyBars.maxVal) * 100)) : 0;
              const isSelected = m.key === selectedMonthKey;
              return (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => {
                    setSelectedMonthKey(m.key);
                    setViewMode('monthly');
                  }}
                  title={`${m.label}: ${formatCurrency(m.income)} / ${formatCurrency(m.expense)}`}
                  className={`rounded-xl p-1.5 flex flex-col items-center gap-1 transition-colors cursor-pointer border ${
                    isSelected
                      ? 'bg-[#E3F2EC] border-[#0F6B50]'
                      : 'bg-[#F4F7F5] border-transparent hover:border-[#DCE6E1]'
                  }`}
                >
                  <div className="w-full h-14 flex items-end justify-center gap-1 px-0.5">
                    <div
                      className="w-2 rounded-t bg-[#0F6B50] transition-all"
                      style={{ height: `${incH}%` }}
                    />
                    <div
                      className="w-2 rounded-t bg-[#B91C1C]/80 transition-all"
                      style={{ height: `${expH}%` }}
                    />
                  </div>
                  <span
                    className={`text-[10px] font-semibold leading-none ${
                      isSelected ? 'text-[#0B533E]' : 'text-[#445C53]'
                    }`}
                  >
                    {m.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
