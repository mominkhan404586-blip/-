import {
  ArrowUpRight,
  BookOpen,
  CreditCard,
  Plus,
  Receipt,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import type { AppData, BatchSummary, DashboardSummary } from '../../types';
import {
  formatCurrency,
  getShortMethodBn,
  getStudentBatchNames,
  getStudentDue,
  getStudentStatus,
  isBatchActive,
  type CollectionPeriod,
} from '../../utils/coachingLogic';

import type { DashboardDetailMode } from '../common/DashboardDetailModal';

interface DashboardViewProps {
  data: AppData;
  summary: DashboardSummary;
  batchSummaries: BatchSummary[];
  onCollectFee: () => void;
  onAddStudent: () => void;
  onAddExpense: () => void;
  onViewDueList: () => void;
  onViewBatches: () => void;
  onSelectStudent: (studentId: string) => void;
  onOpenReceipt: (paymentId: string) => void;
  onOpenDetail: (mode: DashboardDetailMode, initialPeriod?: CollectionPeriod) => void;
}

export function DashboardView({
  data,
  summary,
  batchSummaries,
  onCollectFee,
  onAddStudent,
  onAddExpense,
  onViewDueList,
  onViewBatches,
  onSelectStudent,
  onOpenReceipt,
  onOpenDetail,
}: DashboardViewProps) {
  const activeMonthKey = data.settings.activeMonthKey;
  const dueStudents = data.students
    .filter((s) => s.active && getStudentDue(s, data.otherFeeItems, activeMonthKey) > 0)
    .sort(
      (a, b) =>
        getStudentDue(b, data.otherFeeItems, activeMonthKey) -
        getStudentDue(a, data.otherFeeItems, activeMonthKey)
    )
    .slice(0, 5);

  const recentPayments = data.payments.slice(0, 4);
  const activeBatchSummaries = batchSummaries.filter((item) => isBatchActive(item.batch));

  return (
    <div className="space-y-5">
      {/* 2x2 KPI Grid — exact Design 01 Emerald Clean hierarchy */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => onOpenDetail('collection', 'month')}
          aria-label="এই মাসের আদায়ের বিস্তারিত দেখুন"
          className="p-4 rounded-2xl bg-[#0F6B50] hover:bg-[#0B533E] text-white text-left transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0F6B50]/40 focus:ring-offset-1"
        >
          <div className="flex items-center justify-between gap-1">
            <p className="text-xs opacity-85 truncate">
              মাসিক আদায়
              <span className="hidden sm:inline"> ({data.settings.activeMonthLabel})</span>
            </p>
            <ArrowUpRight className="w-3.5 h-3.5 opacity-80 shrink-0" />
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums mt-1">
            {formatCurrency(summary.monthlyIncome)}
          </p>
          <div className="w-full h-1.5 rounded-full bg-white/20 mt-2.5 overflow-hidden">
            <div
              className="h-full rounded-full bg-white transition-all"
              style={{ width: `${summary.collectionRate}%` }}
            />
          </div>
          <p className="text-[11px] opacity-85 mt-1.5 truncate">
            বেতন {formatCurrency(summary.monthlyTuitionIncome)} · অন্যান্য{' '}
            {formatCurrency(summary.monthlyOtherIncome)}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onOpenDetail('due')}
          aria-label="মোট বকেয়ার বিস্তারিত দেখুন"
          className="p-4 rounded-2xl bg-white border border-[#DCE6E1] text-left hover:bg-[#FAFDFB] hover:border-[#B91C1C]/30 transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#B91C1C]/25 focus:ring-offset-1"
        >
          <div className="flex items-center justify-between gap-1">
            <p className="text-xs text-[#687E76] truncate">মোট বকেয়া</p>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#687E76] shrink-0" />
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#B91C1C] mt-1">
            {formatCurrency(summary.totalDue)}
          </p>
          <p className="text-[11px] text-[#445C53] mt-2 truncate">
            বেতন {formatCurrency(summary.tuitionDueTotal)} · ফি{' '}
            {formatCurrency(summary.otherFeeDueTotal)}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onOpenDetail('students')}
          aria-label="শিক্ষার্থী ও ব্যাচ ভিত্তিক সংখ্যা দেখুন"
          className="p-4 rounded-2xl bg-white border border-[#DCE6E1] hover:bg-[#FAFDFB] hover:border-[#0F6B50]/35 flex items-center gap-2.5 sm:gap-3 text-left transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0F6B50]/30 focus:ring-offset-1"
        >
          <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#E3F2EC] text-[#0B533E] flex items-center justify-center shrink-0">
            <Users className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1">
              <p className="text-xs text-[#687E76] truncate">সক্রিয় শিক্ষার্থী</p>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#687E76] shrink-0" />
            </div>
            <p className="text-lg sm:text-xl font-bold font-mono tabular-nums text-[#11221B]">
              {summary.totalStudents} জন
            </p>
            <p className="text-[11px] text-[#0F6B50] font-medium truncate">
              মোট {summary.allStudentsCount} জন · {summary.totalBatches} ব্যাচ
            </p>
          </div>
        </button>

        <div className="p-4 rounded-2xl bg-white border border-[#DCE6E1] flex items-center gap-2.5 sm:gap-3">
          <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#EAF2EE] text-[#445C53] flex items-center justify-center shrink-0">
            <Wallet className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs text-[#687E76] truncate">নিট ক্যাশ / মুনাফা</p>
            <p className="text-lg sm:text-xl font-bold font-mono tabular-nums text-[#11221B]">
              {formatCurrency(summary.netBalance)}
            </p>
            <p className="text-[11px] text-[#687E76] truncate">
              <span className="hidden sm:inline">আজ {formatCurrency(summary.dailyIncome)} · </span>
              খরচ {formatCurrency(summary.totalExpense)}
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
          <p className="text-[11px] text-[#687E76] truncate">৬ মাসের আয়</p>
          <p className="text-sm sm:text-base font-bold font-mono tabular-nums text-[#0F6B50] mt-0.5 truncate">
            {formatCurrency(summary.sixMonthIncome)}
          </p>
          <p className="text-[10px] sm:text-[11px] text-[#445C53] mt-0.5 truncate">
            সম্ভাব্য {formatCurrency(summary.sixMonthPotentialIncome)}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onOpenDetail('collection', 'year')}
          className="p-3 rounded-2xl bg-white border border-[#DCE6E1] hover:border-[#0F6B50]/40 text-left transition-colors cursor-pointer"
        >
          <p className="text-[11px] text-[#687E76] truncate">বাৎসরিক আয়</p>
          <p className="text-sm sm:text-base font-bold font-mono tabular-nums text-[#11221B] mt-0.5 truncate">
            {formatCurrency(summary.yearlyIncome)}
          </p>
          <p className="text-[10px] sm:text-[11px] text-[#445C53] mt-0.5 truncate">
            সম্ভাব্য {formatCurrency(summary.yearlyPotentialIncome)}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onOpenDetail('collection', 'all')}
          className="p-3 rounded-2xl bg-white border border-[#DCE6E1] hover:border-[#0F6B50]/40 text-left transition-colors cursor-pointer"
        >
          <p className="text-[11px] text-[#687E76] truncate">সর্বমোট আদায়</p>
          <p className="text-sm sm:text-base font-bold font-mono tabular-nums text-[#0B533E] mt-0.5 truncate">
            {formatCurrency(summary.totalCollected)}
          </p>
          <p className="text-[10px] sm:text-[11px] text-[#687E76] mt-0.5 truncate">
            মোট {data.payments.length}টি লেনদেন
          </p>
        </button>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <button
          type="button"
          onClick={onCollectFee}
          className="min-h-[46px] px-3 rounded-xl bg-[#E3F2EC] text-[#0B533E] hover:bg-[#D5EBE2] text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
        >
          <CreditCard className="w-4 h-4 shrink-0" />
          পেমেন্ট গ্রহণ
        </button>
        <button
          type="button"
          onClick={onAddStudent}
          className="min-h-[46px] px-3 rounded-xl bg-white border border-[#DCE6E1] text-[#11221B] hover:bg-[#EAF2EE] text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
        >
          <UserPlus className="w-4 h-4 shrink-0" />
          নতুন শিক্ষার্থী
        </button>
        <button
          type="button"
          onClick={onAddExpense}
          className="min-h-[46px] px-3 rounded-xl bg-white border border-[#DCE6E1] text-[#11221B] hover:bg-[#EAF2EE] text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4 shrink-0" />
          খরচ এন্ট্রি
        </button>
        <button
          type="button"
          onClick={onViewBatches}
          className="min-h-[46px] px-3 rounded-xl bg-white border border-[#DCE6E1] text-[#11221B] hover:bg-[#EAF2EE] text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
        >
          <BookOpen className="w-4 h-4 shrink-0" />
          হাজিরা নিন
        </button>
      </div>

      {/* Main 2-column content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Due Students Queue */}
        <section className="lg:col-span-7 space-y-2.5">
          <div className="flex items-center justify-between px-0.5">
            <h3 className="text-base font-bold text-[#11221B]">বকেয়া শিক্ষার্থী</h3>
            <button
              type="button"
              onClick={onViewDueList}
              className="text-xs font-semibold text-[#0F6B50] hover:underline flex items-center gap-0.5 cursor-pointer"
            >
              সব দেখুন
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-[#DCE6E1] divide-y divide-[#EAF2EE] overflow-hidden">
            {data.students.length === 0 ? (
              <div className="p-6 text-center space-y-2">
                <p className="text-sm font-semibold text-[#11221B]">
                  এখনো কোনো শিক্ষার্থী যোগ করা হয়নি
                </p>
                <p className="text-xs text-[#687E76]">
                  শুরু করতে প্রথমে ক্লাস ও ব্যাচ তৈরি করে শিক্ষার্থী ভর্তি করুন।
                </p>
              </div>
            ) : dueStudents.length === 0 ? (
              <p className="p-6 text-center text-sm text-[#0F6B50] font-medium">
                অভিনন্দন! এই মাসে কোনো শিক্ষার্থীর বকেয়া নেই।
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
                        <p className="text-sm font-bold text-[#11221B] truncate">
                          {st.name}
                        </p>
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
                        {formatCurrency(due)}
                      </p>
                      <p className="text-[11px] text-[#687E76]">
                        {status === 'partial' ? 'আংশিক বাকি' : 'বকেয়া'}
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
            <h3 className="text-base font-bold text-[#11221B]">সক্রিয় ব্যাচ</h3>
            <button
              type="button"
              onClick={onViewBatches}
              className="text-xs font-semibold text-[#0F6B50] hover:underline cursor-pointer"
            >
              পরিচালনা
            </button>
          </div>
          <div className="space-y-2">
            {activeBatchSummaries.length === 0 ? (
              <div className="p-6 rounded-2xl bg-white border border-[#DCE6E1] text-center space-y-1.5">
                <p className="text-sm font-semibold text-[#11221B]">
                  {batchSummaries.length === 0 ? 'এখনো কোনো ব্যাচ নেই' : 'কোনো চালু ব্যাচ নেই'}
                </p>
                <p className="text-xs text-[#687E76]">
                  "পরিচালনা" বাটনে ক্লিক করে নতুন ক্লাস ও ব্যাচ তৈরি বা চালু করুন।
                </p>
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
                    <p className="text-sm font-bold text-[#11221B] truncate">
                      {item.batch.name}
                    </p>
                    <span className="text-xs font-bold font-mono text-[#0F6B50] shrink-0">
                      {item.studentCount} জন
                    </span>
                  </div>
                  <p className="text-xs text-[#687E76] mt-0.5 truncate">
                    {item.batch.className} · {item.batch.schedule} · {item.batch.time}
                  </p>
                  <div className="w-full h-1.5 bg-[#EAF2EE] rounded-full mt-2 overflow-hidden">
                    <div
                      className="h-full bg-[#0F6B50] rounded-full transition-all"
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
        <h3 className="text-base font-bold text-[#11221B] px-0.5">
          সাম্প্রতিক পেমেন্ট
        </h3>
        {recentPayments.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#DCE6E1] p-5 text-center text-xs text-[#687E76]">
            এখনো কোনো পেমেন্ট এন্ট্রি নেই।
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
                  +{formatCurrency(pay.amount)}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
