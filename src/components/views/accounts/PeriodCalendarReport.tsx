import { CalendarDays, FileSpreadsheet, Printer, TrendingDown, TrendingUp, Wallet } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { AppData } from '../../../types';
import {
  computeMonthPeriodSummary,
  computeYearPeriodSummary,
  formatCurrency,
  formatDateBn,
  getTodayISO,
} from '../../../utils/coachingLogic';
import {
  computeDailyPeriodSummary,
  computeWeeklyPeriodSummary,
  exportMonthlyReportCSV,
} from '../../../utils/advancedLogic';
import {
  buildDynamicMonthGrid,
  formatMonthLabel,
  formatPaymentTimestampDisplay,
  formatYearLabel,
  getLocalMonthKey,
  parseMonthKey,
} from '../../../utils/dateSystem';
import { getCopy } from '../../../utils/i18n';
import { CalendarPeriodNavigator } from '../../common/CalendarPeriodNavigator';

interface PeriodCalendarReportProps {
  data: AppData;
  onToast?: (msg: string) => void;
}

function downloadCsvFile(content: string, filename: string) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function PeriodCalendarReport({ data, onToast }: PeriodCalendarReportProps) {
  const lang = data.settings.language || 'bn';
  const copy = getCopy(lang);
  const currentMonthKey = getLocalMonthKey();
  const [selectedMonthKey, setSelectedMonthKey] = useState(currentMonthKey);
  const [selectedDateISO, setSelectedDateISO] = useState(getTodayISO());
  const [viewMode, setViewMode] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>('monthly');

  const parsed = parseMonthKey(selectedMonthKey) || {
    year: new Date().getFullYear(),
    month: new Date().getMonth() + 1,
  };

  const dailySummary = useMemo(
    () => computeDailyPeriodSummary(data, selectedDateISO),
    [data, selectedDateISO]
  );

  const weeklySummary = useMemo(
    () => computeWeeklyPeriodSummary(data, selectedDateISO),
    [data, selectedDateISO]
  );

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

  const activeStats =
    viewMode === 'daily'
      ? dailySummary
      : viewMode === 'weekly'
        ? weeklySummary
        : viewMode === 'monthly'
          ? monthSummary
          : yearSummary;

  const heading =
    viewMode === 'daily'
      ? `দৈনিক হিসাব: ${formatDateBn(selectedDateISO)}`
      : viewMode === 'weekly'
        ? `সাপ্তাহিক হিসাব: ${formatDateBn(weeklySummary.startDateISO)} – ${formatDateBn(weeklySummary.endDateISO)}`
        : viewMode === 'monthly'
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

        <div className="flex flex-wrap items-center gap-2 no-print">
          <div className="inline-flex rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] p-0.5 shrink-0">
            {(
              [
                { id: 'daily', label: lang === 'en' ? 'Daily' : 'দৈনিক' },
                { id: 'weekly', label: lang === 'en' ? 'Weekly' : 'সাপ্তাহিক' },
                { id: 'monthly', label: copy.monthlyTab },
                { id: 'yearly', label: copy.yearlyTab },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setViewMode(t.id)}
                className={`rounded-lg px-2.5 py-1.5 text-[11px] sm:text-xs font-semibold transition cursor-pointer ${
                  viewMode === t.id
                    ? 'bg-[#0F6B50] text-white shadow-sm'
                    : 'text-[#687E76] hover:text-[#11221B]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              downloadCsvFile(
                exportMonthlyReportCSV(data, selectedMonthKey),
                `batchfee-report-${selectedMonthKey}.csv`
              );
              onToast?.(`মাসিক Excel CSV ডাউনলোড হয়েছে (${selectedMonthKey})`);
            }}
            className="min-h-[34px] px-2.5 rounded-xl bg-[#E3F2EC] text-[#0B533E] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            মাসিক CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[34px] px-2.5 rounded-xl bg-[#0F6B50] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            PDF
          </button>
        </div>
      </div>

      {/* Date Picker for Daily/Weekly OR Dynamic Calendar Navigator for Monthly/Yearly */}
      {viewMode === 'daily' || viewMode === 'weekly' ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl bg-[#F4F7F5] border border-[#DCE6E1] px-3 py-2 no-print">
          <label htmlFor="report-date-iso" className="text-xs font-semibold text-[#445C53]">
            {viewMode === 'daily' ? 'তারিখ নির্বাচন করুন:' : 'সপ্তাহের শেষ তারিখ:'}
          </label>
          <input
            id="report-date-iso"
            type="date"
            value={selectedDateISO}
            onChange={(e) => setSelectedDateISO(e.target.value || getTodayISO())}
            className="px-2.5 py-1.5 rounded-lg border border-[#DCE6E1] bg-white text-xs font-mono font-bold text-[#11221B] outline-none focus:border-[#0F6B50]"
          />
          <button
            type="button"
            onClick={() => setSelectedDateISO(getTodayISO())}
            className="px-2.5 py-1.5 rounded-lg bg-[#E3F2EC] text-[#0B533E] text-[11px] font-bold cursor-pointer"
          >
            আজ
          </button>
        </div>
      ) : (
        <CalendarPeriodNavigator
          monthKey={selectedMonthKey}
          onChangeMonthKey={setSelectedMonthKey}
          lang={lang}
          compact
        />
      )}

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

        {/* Timestamped Fee Collection List for Selected Period */}
        {(() => {
          const timeFmt = data.settings.timeFormat === '24h' ? '24h' : '12h';
          const periodPayments = data.payments
            .filter((p) => {
              if (p.status === 'voided') return false;
              if (viewMode === 'daily') return p.dateISO === selectedDateISO;
              if (viewMode === 'weekly') {
                return (
                  p.dateISO >= weeklySummary.startDateISO &&
                  p.dateISO <= weeklySummary.endDateISO
                );
              }
              if (viewMode === 'monthly') return p.dateISO.slice(0, 7) === selectedMonthKey;
              return p.dateISO.slice(0, 4) === String(parsed.year);
            })
            .slice()
            .sort((a, b) =>
              `${b.dateISO}T${b.paymentTime24 || '00:00:00'}`.localeCompare(
                `${a.dateISO}T${a.paymentTime24 || '00:00:00'}`
              )
            );
          if (periodPayments.length === 0) return null;
          return (
            <div className="rounded-xl border border-[#DCE6E1] bg-[#FBFDFC] p-3 space-y-2">
              <p className="text-xs font-bold text-[#11221B]">
                {lang === 'en'
                  ? `Fee Collection Records (${periodPayments.length})`
                  : `ফি আদায়ের বিস্তারিত তালিকা (${periodPayments.length}টি)`}
              </p>
              <div className="max-h-56 overflow-y-auto divide-y divide-[#EAF2EE]">
                {periodPayments.map((p) => {
                  const ts = formatPaymentTimestampDisplay(p, lang, timeFmt);
                  return (
                    <div
                      key={p.id}
                      className="py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-[#11221B] truncate">
                          {p.studentNameSnapshot} · {p.categoryLabel}
                        </p>
                        <p className="text-[11px] font-mono text-[#687E76] truncate">
                          {ts.fullText}
                          {p.systemTransactionId ? ` · ${p.systemTransactionId}` : ''}
                        </p>
                      </div>
                      <span className="font-mono font-bold text-[#0F6B50] shrink-0">
                        +{formatCurrency(p.amount)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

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
