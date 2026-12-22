import {
  AlertCircle,
  ArrowUpRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  DatabaseBackup,
  Edit3,
  Eye,
  EyeOff,
  Plus,
  Receipt,
  Search,
  Share2,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { AppData, BatchSummary, DashboardSummary } from '../../types';
import {
  computeMonthPeriodSummary,
  getShortMethodBn,
  getStudentBatchNames,
  getStudentDue,
  getStudentStatus,
  isBatchActive,
  type CollectionPeriod,
} from '../../utils/coachingLogic';
import { computeSmartStudentSearch } from '../../utils/advancedLogic';
import {
  computeBackupFreshness,
  formatMaybeHiddenCurrency,
  getTodayScheduledBatches,
  getWeekdayLabel,
  loadHideBalancePreference,
  saveHideBalancePreference,
} from '../../utils/dashboardHelpers';
import { formatMonthLabel, getLocalMonthKey } from '../../utils/dateSystem';
import { getCopy } from '../../utils/i18n';
import { CalendarPeriodNavigator } from '../common/CalendarPeriodNavigator';
import type { DashboardDetailMode } from '../common/DashboardDetailModal';
import { ShareAppModal } from '../common/ShareAppModal';

interface DashboardViewProps {
  data: AppData;
  summary: DashboardSummary;
  batchSummaries: BatchSummary[];
  onCollectFee: (studentId?: string) => void;
  onAddStudent: () => void;
  onEditStudent?: (studentId: string) => void;
  onAddExpense: () => void;
  onViewDueList: () => void;
  onViewBatches: () => void;
  onSelectStudent: (studentId: string) => void;
  onOpenReceipt: (paymentId: string) => void;
  onOpenDetail: (mode: DashboardDetailMode, initialPeriod?: CollectionPeriod) => void;
  onOpenBackupSettings?: () => void;
  onToast?: (message: string) => void;
}

export function DashboardView({
  data,
  summary,
  batchSummaries,
  onCollectFee,
  onAddStudent,
  onEditStudent,
  onAddExpense,
  onViewDueList,
  onViewBatches,
  onSelectStudent,
  onOpenReceipt,
  onOpenDetail,
  onOpenBackupSettings,
  onToast,
}: DashboardViewProps) {
  const lang = data.settings.language || 'bn';
  const isEn = lang === 'en';
  const copy = getCopy(lang);
  const currentMonthKey = getLocalMonthKey();
  const [viewedMonthKey, setViewedMonthKey] = useState(currentMonthKey);
  const [studentQuery, setStudentQuery] = useState('');
  const [hideBalance, setHideBalance] = useState<boolean>(() => loadHideBalancePreference());
  const [shareOpen, setShareOpen] = useState(false);

  const fmtMoney = (amt: number) => formatMaybeHiddenCurrency(amt, hideBalance);

  const toggleHideBalance = () => {
    setHideBalance((prev) => {
      const next = !prev;
      saveHideBalancePreference(next);
      return next;
    });
  };

  const searchResults = useMemo(
    () => (studentQuery.trim() ? computeSmartStudentSearch(data, studentQuery, true, 8) : []),
    [data, studentQuery]
  );

  const isViewingCurrentMonth = viewedMonthKey === currentMonthKey;
  const viewedPeriodStats = computeMonthPeriodSummary(data, viewedMonthKey);
  const viewedMonthLabel = formatMonthLabel(viewedMonthKey, lang);
  const activeMonthKey = data.settings.activeMonthKey || currentMonthKey;

  const displayedMonthlyIncome = isViewingCurrentMonth
    ? summary.monthlyIncome
    : viewedPeriodStats.totalIncome;
  const displayedTuitionIncome = isViewingCurrentMonth
    ? summary.monthlyTuitionIncome
    : viewedPeriodStats.tuitionIncome;
  const displayedOtherIncome = isViewingCurrentMonth
    ? summary.monthlyOtherIncome + summary.monthlyExtraIncome
    : viewedPeriodStats.otherFeeIncome + viewedPeriodStats.extraIncome;

  const dueStudents = data.students
    .filter((s) => s.active && getStudentDue(s, data.otherFeeItems, activeMonthKey) > 0)
    .sort(
      (a, b) =>
        getStudentDue(b, data.otherFeeItems, activeMonthKey) -
        getStudentDue(a, data.otherFeeItems, activeMonthKey)
    )
    .slice(0, 5);

  const recentPayments = (
    isViewingCurrentMonth
      ? data.payments
      : data.payments.filter((p) => p.dateISO.slice(0, 7) === viewedMonthKey)
  ).slice(0, 4);

  const activeBatchSummaries = batchSummaries.filter((item) => isBatchActive(item.batch));

  const displayedCollectionRate = isViewingCurrentMonth
    ? summary.collectionRate
    : summary.monthlyExpectedTuition > 0
      ? Math.min(
          100,
          Math.round((viewedPeriodStats.tuitionIncome / summary.monthlyExpectedTuition) * 100)
        )
      : 0;

  const todaySchedule = useMemo(
    () => getTodayScheduledBatches(batchSummaries, new Date(), data.settings.timeZone),
    [batchSummaries, data.settings.timeZone]
  );
  const todayWeekdayName = getWeekdayLabel(todaySchedule.weekdayIndex, lang);
  const backupFreshness = useMemo(
    () => computeBackupFreshness(data.settings.lastBackupAt),
    [data.settings.lastBackupAt]
  );

  return (
    <div className="space-y-4">
      {/* Top Smart Student Search Bar */}
      <div className="relative">
        <div className="flex items-center gap-2 rounded-2xl border border-[#DCE6E1] bg-white px-3.5 py-2.5 shadow-2xs focus-within:border-[#0F6B50]">
          <Search className="w-4 h-4 text-[#687E76] shrink-0" />
          <input
            type="search"
            value={studentQuery}
            onChange={(e) => setStudentQuery(e.target.value)}
            placeholder={
              isEn
                ? 'Search students... (name, phone, batch, class)'
                : 'শিক্ষার্থী খুঁজুন... (নাম, মোবাইল, ব্যাচ, ক্লাস)'
            }
            aria-label={isEn ? 'Search students' : 'শিক্ষার্থী খুঁজুন'}
            className="w-full bg-transparent text-sm text-[#11221B] placeholder:text-[#687E76] outline-none"
          />
          {studentQuery && (
            <button
              type="button"
              onClick={() => setStudentQuery('')}
              aria-label="সার্চ মুছুন"
              className="p-1 rounded-lg text-[#687E76] hover:bg-[#EAF2EE]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {studentQuery.trim() && (
          <div className="mt-2 rounded-2xl border border-[#DCE6E1] bg-white shadow-lg overflow-hidden divide-y divide-[#EAF2EE]">
            {searchResults.length === 0 ? (
              <p className="p-4 text-center text-xs text-[#687E76]">
                "{studentQuery}" নামে কোনো শিক্ষার্থী পাওয়া যায়নি।
              </p>
            ) : (
              searchResults.map((res) => {
                const latestPay = data.payments.find(
                  (p) => p.studentId === res.student.id && p.status !== 'voided'
                );
                return (
                  <div key={res.student.id} className="p-3.5 space-y-2.5 hover:bg-[#F8FBFA]">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setStudentQuery('');
                          onSelectStudent(res.student.id);
                        }}
                        className="text-left min-w-0 flex-1 cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                            style={{
                              backgroundColor: `${res.student.avatarTone}1A`,
                              color: res.student.avatarTone,
                            }}
                          >
                            {res.student.initials}
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[#11221B] truncate">
                              {res.student.name}
                              {res.student.nameEn ? (
                                <span className="ml-1.5 text-[11px] font-medium text-[#687E76]">
                                  ({res.student.nameEn})
                                </span>
                              ) : null}
                            </p>
                            <p className="text-[11px] text-[#687E76] truncate">
                              {res.disambiguationTag}
                            </p>
                          </div>
                        </div>
                      </button>
                      <div className="text-right shrink-0">
                        <p className="text-xs font-bold font-mono text-[#0F6B50]">
                          জমা: {fmtMoney(res.totalPaid)}
                        </p>
                        <p className="text-[11px] font-bold font-mono text-[#B91C1C]">
                          বকেয়া: {fmtMoney(res.totalDue)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#445C53]">
                      <span>
                        পরিশোধিত মাস: <strong>{res.paidMonthsCount}</strong> · উপস্থিতি:{' '}
                        <strong>{res.attendancePct}%</strong>
                        {res.creditBalance > 0 && (
                          <span className="ml-2 font-bold text-[#0F6B50]">
                            ক্রেডিট: {fmtMoney(res.creditBalance)}
                          </span>
                        )}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setStudentQuery('');
                            onSelectStudent(res.student.id);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#EAF2EE] text-[#0B533E] font-bold cursor-pointer"
                        >
                          প্রোফাইল
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setStudentQuery('');
                            onCollectFee(res.student.id);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#0F6B50] text-white font-bold cursor-pointer"
                        >
                          ফি আদায়
                        </button>
                        {latestPay && (
                          <button
                            type="button"
                            onClick={() => {
                              setStudentQuery('');
                              onOpenReceipt(latestPay.id);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-[#FFF2E6] text-[#9A3412] font-bold cursor-pointer"
                          >
                            রশিদ
                          </button>
                        )}
                        {onEditStudent && (
                          <button
                            type="button"
                            onClick={() => {
                              setStudentQuery('');
                              onEditStudent(res.student.id);
                            }}
                            className="px-2 py-1 rounded-lg border border-[#DCE6E1] text-[#445C53] inline-flex items-center gap-1 font-semibold cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" />
                            এডিট
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* Dynamic Calendar Month & Year Navigator (uses device local timezone) */}
      <CalendarPeriodNavigator
        monthKey={viewedMonthKey}
        onChangeMonthKey={setViewedMonthKey}
        lang={lang}
        preferredTimeZone={data.settings.timeZone}
        compact
      />

      {/* Compact Home Utility Strip: Hide Balance · Backup Status · Share */}
      <div
        data-no-i18n="true"
        className="flex flex-wrap items-center justify-between gap-2 px-0.5"
      >
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={toggleHideBalance}
            aria-pressed={hideBalance}
            aria-label={
              hideBalance
                ? isEn
                  ? 'Show balances'
                  : 'আয় দেখান'
                : isEn
                  ? 'Hide balances'
                  : 'আয় লুকান'
            }
            className="min-h-[34px] px-2.5 rounded-xl bg-white border border-[#DCE6E1] hover:bg-[#EAF2EE] text-[#11221B] text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            {hideBalance ? (
              <Eye className="w-3.5 h-3.5 text-[#0F6B50]" />
            ) : (
              <EyeOff className="w-3.5 h-3.5 text-[#0F6B50]" />
            )}
            <span>
              {hideBalance
                ? isEn
                  ? 'Show'
                  : 'দেখান'
                : isEn
                  ? 'Hide'
                  : 'লুকান'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onOpenBackupSettings?.()}
            className={`min-h-[34px] px-2.5 rounded-xl border text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer min-w-0 max-w-full ${
              backupFreshness.status === 'fresh'
                ? 'bg-[#E3F2EC]/80 border-[#0F6B50]/20 text-[#0B533E]'
                : 'bg-[#FEF3E2] border-[#B45309]/30 text-[#92400E]'
            }`}
          >
            {backupFreshness.status === 'fresh' ? (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            ) : backupFreshness.status === 'never' ? (
              <DatabaseBackup className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="truncate">
              {isEn ? backupFreshness.labelEn : backupFreshness.labelBn}
            </span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShareOpen(true)}
          aria-label={isEn ? 'Share BatchFee' : 'অ্যাপ শেয়ার করুন'}
          className="min-h-[34px] px-2.5 rounded-xl bg-white border border-[#DCE6E1] hover:bg-[#EAF2EE] text-[#0B533E] text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <Share2 className="w-3.5 h-3.5" />
          <span>{isEn ? 'Share' : 'শেয়ার'}</span>
        </button>
      </div>

      {/* 2x2 KPI Grid — exact Design 01 Emerald Clean hierarchy */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => onOpenDetail('collection', 'month')}
          aria-label={copy.monthlyCollection}
          className="p-4 rounded-2xl bg-[#0F6B50] hover:bg-[#0B533E] text-white text-left transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0F6B50]/40 focus:ring-offset-1"
        >
          <div className="flex items-center justify-between gap-1">
            <p className="text-xs opacity-85 truncate">
              {copy.monthlyCollection}
              <span className="hidden sm:inline"> ({viewedMonthLabel})</span>
            </p>
            <ArrowUpRight className="w-3.5 h-3.5 opacity-80 shrink-0" />
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums mt-1">
            {fmtMoney(displayedMonthlyIncome)}
          </p>
          <div className="flex items-center gap-2 mt-2.5">
            <div className="flex-1 h-1.5 rounded-full bg-white/25 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#FF8A00] transition-all"
                style={{ width: `${displayedCollectionRate}%` }}
              />
            </div>
            <span className="text-[11px] font-mono font-bold tabular-nums opacity-95 shrink-0">
              {displayedCollectionRate}%
            </span>
          </div>
          <p className="text-[11px] opacity-85 mt-1.5 truncate">
            {copy.tuition} {fmtMoney(displayedTuitionIncome)} · {copy.other}{' '}
            {fmtMoney(displayedOtherIncome)}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onOpenDetail('due')}
          aria-label={copy.totalDue}
          className="p-4 rounded-2xl bg-white border border-[#DCE6E1] text-left hover:bg-[#FAFDFB] hover:border-[#B91C1C]/30 transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#B91C1C]/25 focus:ring-offset-1"
        >
          <div className="flex items-center justify-between gap-1">
            <p className="text-xs text-[#687E76] truncate">{copy.totalDue}</p>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#687E76] shrink-0" />
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#B91C1C] mt-1">
            {fmtMoney(summary.totalDue)}
          </p>
          <p className="text-[11px] text-[#445C53] mt-2 truncate">
            {copy.tuition} {fmtMoney(summary.tuitionDueTotal)} · {copy.fee}{' '}
            {fmtMoney(summary.otherFeeDueTotal)}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onOpenDetail('students')}
          aria-label={copy.activeStudents}
          className="p-4 rounded-2xl bg-white border border-[#DCE6E1] hover:bg-[#FAFDFB] hover:border-[#0F6B50]/35 flex items-center gap-2.5 sm:gap-3 text-left transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0F6B50]/30 focus:ring-offset-1"
        >
          <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#E3F2EC] text-[#0B533E] flex items-center justify-center shrink-0">
            <Users className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1">
              <p className="text-xs text-[#687E76] truncate">{copy.activeStudents}</p>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#687E76] shrink-0" />
            </div>
            <p className="text-lg sm:text-xl font-bold font-mono tabular-nums text-[#11221B]">
              {summary.totalStudents}
              {copy.personUnit ? ` ${copy.personUnit}` : ''}
            </p>
            <p className="text-[11px] text-[#0F6B50] font-medium truncate">
              {copy.totalLabel} {summary.allStudentsCount}
              {copy.personUnit ? ` ${copy.personUnit}` : ''} · {summary.totalBatches}{' '}
              {copy.batchesLabel}
            </p>
          </div>
        </button>

        <div className="p-4 rounded-2xl bg-white border border-[#DCE6E1] flex items-center gap-2.5 sm:gap-3">
          <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#FFF2E6] text-[#EA580C] flex items-center justify-center shrink-0">
            <Wallet className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs text-[#687E76] truncate">
              {isViewingCurrentMonth ? copy.netCashProfit : copy.selectedMonthProfit}
            </p>
            <p className="text-lg sm:text-xl font-bold font-mono tabular-nums text-[#11221B]">
              {fmtMoney(
                isViewingCurrentMonth ? summary.netBalance : viewedPeriodStats.netProfit
              )}
            </p>
            <p className="text-[11px] text-[#687E76] truncate">
              {isViewingCurrentMonth && (
                <span className="hidden sm:inline">
                  {copy.today} {fmtMoney(summary.dailyIncome)} ·{' '}
                </span>
              )}
              {copy.expense}{' '}
              {fmtMoney(
                isViewingCurrentMonth ? summary.totalExpense : viewedPeriodStats.totalExpense
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Income Period Strip — 6-Month (actual + potential) / Yearly / All-Time */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <button
          type="button"
          onClick={() => onOpenDetail('collection', 'six_months')}
          className="p-3 rounded-2xl bg-white border border-[#DCE6E1] hover:border-[#0F6B50]/40 text-left transition-colors cursor-pointer"
        >
          <p className="text-[11px] text-[#687E76] truncate">{copy.sixMonthIncome}</p>
          <p className="text-sm sm:text-base font-bold font-mono tabular-nums text-[#0F6B50] mt-0.5 truncate">
            {fmtMoney(summary.sixMonthIncome)}
          </p>
          <p className="text-[10px] sm:text-[11px] text-[#445C53] mt-0.5 truncate">
            {copy.potential} {fmtMoney(summary.sixMonthPotentialIncome)}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onOpenDetail('collection', 'year')}
          className="p-3 rounded-2xl bg-white border border-[#DCE6E1] hover:border-[#0F6B50]/40 text-left transition-colors cursor-pointer"
        >
          <p className="text-[11px] text-[#687E76] truncate">{copy.yearlyIncome}</p>
          <p className="text-sm sm:text-base font-bold font-mono tabular-nums text-[#11221B] mt-0.5 truncate">
            {fmtMoney(summary.yearlyIncome)}
          </p>
          <p className="text-[10px] sm:text-[11px] text-[#445C53] mt-0.5 truncate">
            {copy.potential} {fmtMoney(summary.yearlyPotentialIncome)}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onOpenDetail('collection', 'all')}
          className="p-3 rounded-2xl bg-white border border-[#DCE6E1] hover:border-[#0F6B50]/40 text-left transition-colors cursor-pointer"
        >
          <p className="text-[11px] text-[#687E76] truncate">{copy.allTimeCollected}</p>
          <p className="text-sm sm:text-base font-bold font-mono tabular-nums text-[#0B533E] mt-0.5 truncate">
            {fmtMoney(summary.totalCollected)}
          </p>
          <p className="text-[10px] sm:text-[11px] text-[#687E76] mt-0.5 truncate">
            {data.payments.length}
            {copy.transactionsUnit}
          </p>
        </button>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <button
          type="button"
          onClick={() => onCollectFee()}
          className="min-h-[46px] px-3 rounded-xl bg-[#E3F2EC] text-[#0B533E] hover:bg-[#D5EBE2] text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
        >
          <CreditCard className="w-4 h-4 shrink-0" />
          {copy.quickCollectFee}
        </button>
        <button
          type="button"
          onClick={onAddStudent}
          className="min-h-[46px] px-3 rounded-xl bg-white border border-[#DCE6E1] text-[#11221B] hover:bg-[#EAF2EE] text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
        >
          <UserPlus className="w-4 h-4 shrink-0" />
          {copy.quickAddStudent}
        </button>
        <button
          type="button"
          onClick={onAddExpense}
          className="min-h-[46px] px-3 rounded-xl bg-white border border-[#DCE6E1] text-[#11221B] hover:bg-[#EAF2EE] text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4 shrink-0" />
          {copy.quickAddExpense}
        </button>
        <button
          type="button"
          onClick={onViewBatches}
          className="min-h-[46px] px-3 rounded-xl bg-white border border-[#DCE6E1] text-[#11221B] hover:bg-[#EAF2EE] text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
        >
          <BookOpen className="w-4 h-4 shrink-0" />
          {copy.quickAttendance}
        </button>
      </div>

      {/* Today's Scheduled Batches */}
      <section data-no-i18n="true" className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h3 className="text-base font-bold text-[#11221B] inline-flex items-center gap-1.5">
            <CalendarClock className="w-4 h-4 text-[#0F6B50]" />
            {isEn ? `Today's Batches (${todayWeekdayName})` : `আজকের ব্যাচ (${todayWeekdayName})`}
          </h3>
          <button
            type="button"
            onClick={onViewBatches}
            className="text-xs font-semibold text-[#0F6B50] hover:underline cursor-pointer"
          >
            {isEn ? 'All Batches' : 'সব ব্যাচ'}
          </button>
        </div>

        {todaySchedule.matches.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#DCE6E1] px-4 py-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#687E76]">
            <span>
              {activeBatchSummaries.length === 0
                ? isEn
                  ? 'No batches created yet. Create a batch to see today’s schedule here.'
                  : 'এখনো কোনো ব্যাচ নেই। ব্যাচ তৈরি করলে আজকের সময়সূচি এখানে দেখাবে।'
                : isEn
                  ? `No batch scheduled for ${todayWeekdayName}.`
                  : `আজ (${todayWeekdayName}) কোনো নির্ধারিত ব্যাচ নেই।`}
            </span>
            <button
              type="button"
              onClick={onViewBatches}
              className="font-bold text-[#0F6B50] hover:underline cursor-pointer shrink-0"
            >
              {isEn ? 'Set Schedule' : 'সময়সূচি দেখুন'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {todaySchedule.matches.map((item) => (
              <div
                key={item.batch.id}
                className="rounded-2xl bg-white border border-[#DCE6E1] p-3.5 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#11221B] truncate">
                      {item.batch.name}
                    </p>
                    <p className="text-[11px] text-[#687E76] truncate">
                      {item.batch.className} · {item.batch.time || item.batch.schedule}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded-md bg-[#E3F2EC] text-[#0B533E] text-[10px] font-bold font-mono shrink-0">
                    {item.studentCount} {isEn ? 'std' : 'জন'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={onViewBatches}
                    className="min-h-[34px] px-2 rounded-lg bg-[#EAF2EE] hover:bg-[#D5EBE2] text-[#0B533E] text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    {isEn ? 'Attendance' : 'হাজিরা'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onCollectFee()}
                    className="min-h-[34px] px-2 rounded-lg bg-[#0F6B50] hover:bg-[#0B533E] text-white text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    {isEn ? 'Collect' : 'ফি আদায়'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Main 2-column content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Due Students Queue */}
        <section className="lg:col-span-7 space-y-2.5">
          <div className="flex items-center justify-between px-0.5">
            <h3 className="text-base font-bold text-[#11221B]">{copy.dueStudentsTitle}</h3>
            <button
              type="button"
              onClick={onViewDueList}
              className="text-xs font-semibold text-[#0F6B50] hover:underline flex items-center gap-0.5 cursor-pointer"
            >
              {copy.viewAll}
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-[#DCE6E1] divide-y divide-[#EAF2EE] overflow-hidden">
            {data.students.length === 0 ? (
              <div className="p-6 text-center space-y-2">
                <p className="text-sm font-semibold text-[#11221B]">{copy.noStudentsYet}</p>
                <p className="text-xs text-[#687E76]">{copy.noStudentsHint}</p>
              </div>
            ) : dueStudents.length === 0 ? (
              <p className="p-6 text-center text-sm text-[#0F6B50] font-medium">
                {copy.allPaidCongrats}
              </p>
            ) : (
              dueStudents.map((st) => {
                const due = getStudentDue(st, data.otherFeeItems, activeMonthKey);
                const status = getStudentStatus(st, data.otherFeeItems, activeMonthKey);
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => onSelectStudent(st.id)}
                    className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#F8FBFA] transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-11 h-11 rounded-full flex items-center justify-center text-[13px] font-bold leading-none whitespace-nowrap shrink-0"
                        style={{
                          backgroundColor: `${st.avatarTone}1A`,
                          color: st.avatarTone,
                        }}
                      >
                        {st.initials}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#11221B] truncate">{st.name}</p>
                        <p className="text-xs text-[#687E76] truncate">
                          {st.className} · {getStudentBatchNames(data.batches, st)}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p
                        className={`text-sm font-bold font-mono tabular-nums ${
                          status === 'partial' ? 'text-[#B45309]' : 'text-[#B91C1C]'
                        }`}
                      >
                        {fmtMoney(due)}
                      </p>
                      <p className="text-[11px] text-[#687E76]">
                        {status === 'partial' ? copy.partialDue : copy.due}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </section>

        {/* Active Batches */}
        <section className="lg:col-span-5 space-y-2.5">
          <div className="flex items-center justify-between px-0.5">
            <h3 className="text-base font-bold text-[#11221B]">{copy.activeBatchesTitle}</h3>
            <button
              type="button"
              onClick={onViewBatches}
              className="text-xs font-semibold text-[#0F6B50] hover:underline cursor-pointer"
            >
              {copy.manage}
            </button>
          </div>
          <div className="space-y-2">
            {activeBatchSummaries.length === 0 ? (
              <div className="p-6 rounded-2xl bg-white border border-[#DCE6E1] text-center space-y-1.5">
                <p className="text-sm font-semibold text-[#11221B]">
                  {batchSummaries.length === 0 ? copy.noBatchesYet : copy.noOpenBatches}
                </p>
                <p className="text-xs text-[#687E76]">{copy.createBatchHint}</p>
              </div>
            ) : (
              activeBatchSummaries.slice(0, 3).map((item) => (
                <button
                  key={item.batch.id}
                  type="button"
                  onClick={onViewBatches}
                  className="w-full p-3.5 rounded-2xl bg-white border border-[#DCE6E1] text-left hover:bg-[#F8FBFA] transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-[#11221B] truncate">{item.batch.name}</p>
                    <span className="text-xs font-bold font-mono text-[#0F6B50] shrink-0">
                      {item.studentCount}
                      {copy.personUnit ? ` ${copy.personUnit}` : ''}
                    </span>
                  </div>
                  <p className="text-xs text-[#687E76] mt-0.5 truncate">
                    {item.batch.className} · {item.batch.schedule} · {item.batch.time}
                  </p>
                  <div className="w-full h-1.5 bg-[#EAF2EE] rounded-full mt-2 overflow-hidden">
                    <div
                      className="h-full bg-[#F97316] rounded-full transition-all"
                      style={{ width: `${item.collectionRate}%` }}
                    />
                  </div>
                </button>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Recent Payments — balanced full-width 2-column grid */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h3 className="text-base font-bold text-[#11221B]">{copy.recentPaymentsTitle}</h3>
          {!isViewingCurrentMonth && (
            <span className="text-xs font-semibold text-[#687E76]">
              {viewedMonthLabel}
            </span>
          )}
        </div>
        {recentPayments.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#DCE6E1] p-5 text-center text-xs text-[#687E76]">
            {isViewingCurrentMonth ? copy.noPaymentsYet : copy.noEntriesForMonth}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {recentPayments.map((pay) => (
              <button
                key={pay.id}
                type="button"
                onClick={() => onOpenReceipt(pay.id)}
                className="w-full px-4 py-3 rounded-2xl bg-white border border-[#DCE6E1] flex items-center justify-between gap-3 text-left hover:border-[#0F6B50]/40 hover:bg-[#F8FBFA] transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-xl bg-[#EAF2EE] text-[#445C53] flex items-center justify-center shrink-0">
                    <Receipt className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#11221B] truncate">
                      {pay.studentNameSnapshot}
                    </p>
                    <p className="text-xs text-[#687E76] truncate">
                      {pay.categoryLabel} · {getShortMethodBn(pay.method, pay.mobileProvider)} ·{' '}
                      {pay.dateLabel}
                    </p>
                  </div>
                </div>
                <span className="text-sm font-bold font-mono tabular-nums text-[#0F6B50] shrink-0">
                  {hideBalance ? '৳ ••••' : `+${fmtMoney(pay.amount)}`}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      <ShareAppModal
        open={shareOpen}
        language={lang}
        onClose={() => setShareOpen(false)}
        onToast={onToast}
      />
    </div>
  );
}
