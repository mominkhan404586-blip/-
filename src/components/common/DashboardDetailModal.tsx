import {
  BookOpen,
  CreditCard,
  Layers,
  Receipt,
  Users,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
  AppData,
  BatchSummary,
  ClassSummary,
  DashboardSummary,
  FeeType,
} from '../../types';
import {
  computeStudentLedgerSummary,
  formatCurrency,
  getDueStudentsByFilter,
  getPaymentsByPeriod,
  getShortMethodBn,
  getStudentBatchNames,
  getTodayISO,
  isBatchActive,
  summarizePayments,
  type CollectionPeriod,
  type DueListFilter,
} from '../../utils/coachingLogic';

export type DashboardDetailMode = 'collection' | 'due' | 'students';

interface DashboardDetailModalProps {
  mode: DashboardDetailMode;
  initialPeriod?: CollectionPeriod;
  data: AppData;
  summary: DashboardSummary;
  classSummaries: ClassSummary[];
  batchSummaries: BatchSummary[];
  onClose: () => void;
  onSelectStudent: (studentId: string) => void;
  onPayNow: (studentId: string, feeType: FeeType, otherFeeId?: string) => void;
  onOpenReceipt: (paymentId: string) => void;
  onViewAllStudents: () => void;
  onViewBatches: () => void;
}

const PERIOD_TABS: { id: CollectionPeriod; label: string }[] = [
  { id: 'month', label: 'এই মাসে' },
  { id: 'today', label: 'আজকে' },
  { id: 'week', label: 'এই সপ্তাহে' },
  { id: 'six_months', label: '৬ মাস' },
  { id: 'year', label: 'বাৎসরিক' },
  { id: 'all', label: 'সব আদায়' },
];

const DUE_TABS: { id: DueListFilter; label: string }[] = [
  { id: 'all', label: 'সব বকেয়া' },
  { id: 'due', label: 'সম্পূর্ণ বকেয়া' },
  { id: 'partial', label: 'আংশিক বাকি' },
];

export function DashboardDetailModal({
  mode,
  initialPeriod = 'month',
  data,
  summary,
  classSummaries,
  batchSummaries,
  onClose,
  onSelectStudent,
  onPayNow,
  onOpenReceipt,
  onViewAllStudents,
  onViewBatches,
}: DashboardDetailModalProps) {
  const [period, setPeriod] = useState<CollectionPeriod>(initialPeriod);
  const [dueFilter, setDueFilter] = useState<DueListFilter>('all');
  const todayISO = getTodayISO();

  const paymentsByPeriod = useMemo(
    () => ({
      all: getPaymentsByPeriod(data.payments, 'all', todayISO),
      today: getPaymentsByPeriod(data.payments, 'today', todayISO),
      week: getPaymentsByPeriod(data.payments, 'week', todayISO),
      month: getPaymentsByPeriod(data.payments, 'month', todayISO),
      six_months: getPaymentsByPeriod(data.payments, 'six_months', todayISO),
      year: getPaymentsByPeriod(data.payments, 'year', todayISO),
    }),
    [data.payments, todayISO]
  );

  const visiblePayments = paymentsByPeriod[period];
  const paymentStats = useMemo(
    () => summarizePayments(visiblePayments),
    [visiblePayments]
  );

  const allDueStudents = useMemo(
    () => getDueStudentsByFilter(data, 'all'),
    [data]
  );
  const onlyDueStudents = useMemo(
    () => getDueStudentsByFilter(data, 'due'),
    [data]
  );
  const partialStudents = useMemo(
    () => getDueStudentsByFilter(data, 'partial'),
    [data]
  );

  const visibleDueStudents =
    dueFilter === 'due'
      ? onlyDueStudents
      : dueFilter === 'partial'
        ? partialStudents
        : allDueStudents;

  const dueStats = useMemo(() => {
    let tuitionDue = 0;
    let otherDue = 0;
    for (const st of visibleDueStudents) {
      const ledger = computeStudentLedgerSummary(data, st);
      tuitionDue += ledger.totalTuitionDue;
      otherDue += ledger.otherFeesDue;
    }
    return { tuitionDue, otherDue };
  }, [data, visibleDueStudents]);

  const title =
    mode === 'collection'
      ? 'আদায়ের বিস্তারিত (কে কে দিয়েছেন)'
      : mode === 'due'
        ? 'বকেয়ার বিস্তারিত (কে কে দেননি)'
        : 'শিক্ষার্থী ও ব্যাচ ভিত্তিক সংখ্যা';

  const subtitle =
    mode === 'collection'
      ? `এই মাসে ${paymentsByPeriod.month.length}টি · ৬ মাসে ${paymentsByPeriod.six_months.length}টি · বাৎসরিক ${paymentsByPeriod.year.length}টি`
      : mode === 'due'
        ? `মোট ${allDueStudents.length} জন শিক্ষার্থীর বকেয়া রয়েছে`
        : `সক্রিয় ${summary.totalStudents} জন · মোট ${summary.allStudentsCount} জন · মোট ${summary.totalBatches}টি ব্যাচ (চালু ${summary.activeBatches})`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#11221B]/45 backdrop-blur-xs no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dashboard-detail-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl max-h-[88dvh] flex flex-col bg-[#F4F7F5] rounded-t-3xl sm:rounded-2xl border border-[#DCE6E1] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-white px-5 py-4 border-b border-[#DCE6E1] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                mode === 'collection'
                  ? 'bg-[#E3F2EC] text-[#0B533E]'
                  : mode === 'due'
                    ? 'bg-[#FEECEC] text-[#B91C1C]'
                    : 'bg-[#E3F2EC] text-[#0B533E]'
              }`}
            >
              {mode === 'collection' ? (
                <Receipt className="w-4.5 h-4.5" />
              ) : mode === 'due' ? (
                <CreditCard className="w-4.5 h-4.5" />
              ) : (
                <Users className="w-4.5 h-4.5" />
              )}
            </span>
            <div className="min-w-0">
              <h2
                id="dashboard-detail-title"
                className="text-base font-bold text-[#11221B] truncate"
              >
                {title}
              </h2>
              <p className="text-xs text-[#687E76] truncate">{subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#687E76] hover:bg-[#EAF2EE] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* ===================== MODE 1: COLLECTION (ALL / TODAY / WEEK) ===================== */}
        {mode === 'collection' && (
          <>
            <div className="bg-white px-4 py-2.5 border-b border-[#EAF2EE] flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
              {PERIOD_TABS.map((t) => {
                const active = period === t.id;
                const cnt = paymentsByPeriod[t.id].length;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setPeriod(t.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                      active
                        ? 'bg-[#0F6B50] text-white'
                        : 'bg-[#EAF2EE] text-[#445C53] hover:bg-[#DCE6E1]'
                    }`}
                  >
                    {t.label} ({cnt})
                  </button>
                );
              })}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {/* Summary Strip */}
              <div className="grid grid-cols-3 gap-2">
                <div className="bg-white rounded-xl border border-[#DCE6E1] p-3">
                  <p className="text-[11px] text-[#687E76]">দিয়েছেন</p>
                  <p className="text-base font-bold font-mono tabular-nums text-[#11221B] mt-0.5">
                    {paymentStats.uniquePayers} জন
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-[#DCE6E1] p-3">
                  <p className="text-[11px] text-[#687E76]">বেতন / অন্যান্য</p>
                  <p className="text-[11px] font-bold font-mono tabular-nums text-[#0F6B50] mt-1 leading-tight">
                    {formatCurrency(paymentStats.tuitionTotal)}
                    <span className="block text-[#B45309]">
                      {formatCurrency(paymentStats.otherTotal)}
                    </span>
                  </p>
                </div>
                <div className="bg-[#0F6B50] text-white rounded-xl p-3">
                  <p className="text-[11px] opacity-85">মোট আদায়</p>
                  <p className="text-base font-bold font-mono tabular-nums mt-0.5">
                    {formatCurrency(paymentStats.totalAmount)}
                  </p>
                </div>
              </div>

              {(period === 'six_months' || period === 'year' || period === 'month') && (
                <div className="px-3.5 py-2.5 rounded-xl bg-[#E3F2EC] border border-[#0F6B50]/15 flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#0B533E] font-medium">
                    {period === 'six_months'
                      ? 'সম্ভাব্য ৬ মাসের আয় (মাসিক বেতন × ৬)'
                      : period === 'year'
                        ? 'সম্ভাব্য বাৎসরিক আয় (মাসিক বেতন × ১২)'
                        : `চলতি মাসের লক্ষ্যমাত্রা (${data.settings.activeMonthLabel})`}
                  </span>
                  <span className="font-bold font-mono tabular-nums text-[#0B533E] shrink-0">
                    {formatCurrency(
                      period === 'six_months'
                        ? summary.sixMonthPotentialIncome
                        : period === 'year'
                          ? summary.yearlyPotentialIncome
                          : summary.monthlyExpectedTuition
                    )}
                  </span>
                </div>
              )}

              {/* Payment Payers List */}
              {visiblePayments.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#DCE6E1] p-8 text-center">
                  <p className="text-sm font-semibold text-[#11221B]">
                    {period === 'today'
                      ? 'আজকে এখনো কেউ পেমেন্ট করেননি'
                      : period === 'week'
                        ? 'গত ৭ দিনে কোনো পেমেন্ট পাওয়া যায়নি'
                        : period === 'month'
                          ? `${data.settings.activeMonthLabel}-এ এখনো কোনো পেমেন্ট এন্ট্রি নেই`
                          : period === 'six_months'
                            ? 'গত ৬ মাসে কোনো পেমেন্ট পাওয়া যায়নি'
                            : period === 'year'
                              ? 'এই বছরে এখনো কোনো পেমেন্ট পাওয়া যায়নি'
                              : 'এখনো কোনো পেমেন্ট এন্ট্রি নেই'}
                  </p>
                  <p className="text-xs text-[#687E76] mt-1">
                    পেমেন্ট গ্রহণ করলে এখানে নাম ও টাকার হিসাব দেখা যাবে।
                  </p>
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-[#DCE6E1] divide-y divide-[#EAF2EE] overflow-hidden">
                  {visiblePayments.map((pay) => {
                    const stu = data.students.find((s) => s.id === pay.studentId);
                    return (
                      <div
                        key={pay.id}
                        className="px-4 py-3 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <button
                              type="button"
                              onClick={() => {
                                if (stu) {
                                  onSelectStudent(stu.id);
                                  onClose();
                                }
                              }}
                              className="text-sm font-bold text-[#11221B] hover:text-[#0F6B50] truncate cursor-pointer text-left"
                            >
                              {pay.studentNameSnapshot}
                            </button>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                pay.feeType === 'tuition'
                                  ? 'bg-[#E3F2EC] text-[#0B533E]'
                                  : 'bg-[#FEF3E2] text-[#B45309]'
                              }`}
                            >
                              {pay.feeType === 'tuition' ? 'বেতন' : 'অন্যান্য ফি'}
                            </span>
                          </div>
                          <p className="text-xs text-[#445C53] mt-0.5 truncate">
                            {pay.categoryLabel} · {pay.monthLabel}
                            {stu
                              ? ` · ${stu.className} · ${getStudentBatchNames(data.batches, stu)}`
                              : pay.batchNameSnapshot
                                ? ` · ${pay.batchNameSnapshot}`
                                : ''}
                          </p>
                          <p className="text-[11px] text-[#687E76] mt-0.5">
                            {getShortMethodBn(pay.method, pay.mobileProvider)} · {pay.dateLabel}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-sm font-bold font-mono tabular-nums text-[#0F6B50]">
                            +{formatCurrency(pay.amount)}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              onOpenReceipt(pay.id);
                              onClose();
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-[#EAF2EE] text-[#0B533E] text-[11px] font-semibold cursor-pointer"
                          >
                            রশিদ
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}

        {/* ===================== MODE 2: DUE STUDENTS ===================== */}
        {mode === 'due' && (
          <>
            <div className="bg-white px-4 py-2.5 border-b border-[#EAF2EE] flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
              {DUE_TABS.map((t) => {
                const active = dueFilter === t.id;
                const cnt =
                  t.id === 'due'
                    ? onlyDueStudents.length
                    : t.id === 'partial'
                      ? partialStudents.length
                      : allDueStudents.length;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setDueFilter(t.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                      active
                        ? 'bg-[#B91C1C] text-white'
                        : 'bg-[#EAF2EE] text-[#445C53] hover:bg-[#DCE6E1]'
                    }`}
                  >
                    {t.label} ({cnt})
                  </button>
                );
              })}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {/* Summary Strip */}
              <div className="grid grid-cols-3 gap-2">
                <div className="bg-white rounded-xl border border-[#DCE6E1] p-3">
                  <p className="text-[11px] text-[#687E76]">বকেয়া শিক্ষার্থী</p>
                  <p className="text-base font-bold font-mono tabular-nums text-[#B91C1C] mt-0.5">
                    {visibleDueStudents.length} জন
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-[#DCE6E1] p-3">
                  <p className="text-[11px] text-[#687E76]">বেতন বাকি</p>
                  <p className="text-sm sm:text-base font-bold font-mono tabular-nums text-[#B91C1C] mt-0.5">
                    {formatCurrency(dueStats.tuitionDue)}
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-[#DCE6E1] p-3">
                  <p className="text-[11px] text-[#687E76]">অন্যান্য ফি বাকি</p>
                  <p className="text-sm sm:text-base font-bold font-mono tabular-nums text-[#B45309] mt-0.5">
                    {formatCurrency(dueStats.otherDue)}
                  </p>
                </div>
              </div>

              {visibleDueStudents.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#DCE6E1] p-8 text-center">
                  <p className="text-sm font-semibold text-[#11221B]">
                    {data.students.length === 0
                      ? 'এখনো কোনো শিক্ষার্থী যোগ করা হয়নি'
                      : 'এই বিভাগে কোনো বকেয়া শিক্ষার্থী নেই'}
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {visibleDueStudents.map((st) => {
                    const ledger = computeStudentLedgerSummary(data, st);
                    const batchName = getStudentBatchNames(data.batches, st);
                    const defaultFeeType: FeeType =
                      ledger.totalTuitionDue > 0 ? 'tuition' : 'other';
                    const defaultOtherFeeId =
                      defaultFeeType === 'other'
                        ? ledger.otherFeeDetails.find((d) => d.dueAmount > 0)?.feeItem.id
                        : undefined;
                    return (
                      <div
                        key={st.id}
                        className="bg-white rounded-2xl border border-[#DCE6E1] p-3.5 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold leading-none whitespace-nowrap shrink-0"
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
                                {st.className} · {batchName}
                              </p>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <p
                              className={`text-sm font-bold font-mono tabular-nums ${
                                ledger.status === 'partial'
                                  ? 'text-[#B45309]'
                                  : 'text-[#B91C1C]'
                              }`}
                            >
                              {formatCurrency(ledger.totalDueAll)}
                            </p>
                            <p className="text-[11px] text-[#687E76]">
                              {ledger.status === 'partial' ? 'আংশিক বাকি' : 'বকেয়া'}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#EAF2EE] text-[11px]">
                          <span className="font-mono text-[#687E76]">
                            বেতন: <strong className="text-[#B91C1C]">{formatCurrency(ledger.totalTuitionDue)}</strong> · ফি:{' '}
                            <strong className="text-[#B45309]">{formatCurrency(ledger.otherFeesDue)}</strong>
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                onSelectStudent(st.id);
                                onClose();
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-[#EAF2EE] text-[#11221B] font-semibold cursor-pointer"
                            >
                              প্রোফাইল
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onPayNow(st.id, defaultFeeType, defaultOtherFeeId);
                                onClose();
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-[#0F6B50] text-white font-bold cursor-pointer"
                            >
                              পেমেন্ট
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}

        {/* ===================== MODE 3: STUDENTS & BATCH BREAKDOWN ===================== */}
        {mode === 'students' && (
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-[#0F6B50] text-white rounded-xl p-3">
                <p className="text-[11px] opacity-85">সক্রিয়</p>
                <p className="text-lg font-bold font-mono tabular-nums mt-0.5">
                  {summary.totalStudents} জন
                </p>
              </div>
              <div className="bg-white rounded-xl border border-[#DCE6E1] p-3">
                <p className="text-[11px] text-[#687E76]">নিষ্ক্রিয়</p>
                <p className="text-lg font-bold font-mono tabular-nums text-[#687E76] mt-0.5">
                  {summary.inactiveStudents} জন
                </p>
              </div>
              <div className="bg-white rounded-xl border border-[#DCE6E1] p-3">
                <p className="text-[11px] text-[#687E76]">মোট</p>
                <p className="text-lg font-bold font-mono tabular-nums text-[#11221B] mt-0.5">
                  {data.students.length} জন
                </p>
              </div>
            </div>

            {/* Batch-wise Student Count */}
            <div className="bg-white rounded-2xl border border-[#DCE6E1] overflow-hidden">
              <div className="px-4 py-3 border-b border-[#EAF2EE] flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[#11221B] flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-[#0F6B50]" />
                  কোন ব্যাচে কতজন শিক্ষার্থী ({batchSummaries.length}টি ব্যাচ)
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    onViewBatches();
                    onClose();
                  }}
                  className="text-xs font-semibold text-[#0F6B50] hover:underline cursor-pointer"
                >
                  ব্যাচ দেখুন
                </button>
              </div>
              {batchSummaries.length === 0 ? (
                <p className="p-6 text-center text-xs text-[#687E76]">
                  এখনো কোনো ব্যাচ তৈরি করা হয়নি।
                </p>
              ) : (
                <div className="divide-y divide-[#EAF2EE]">
                  {batchSummaries.map((bs) => (
                    <div
                      key={bs.batch.id}
                      className="px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#11221B] truncate">
                          {bs.batch.name}
                          {!isBatchActive(bs.batch) && (
                            <span className="ml-1.5 text-[10px] font-semibold text-[#687E76]">
                              (বন্ধ)
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-[#687E76] truncate">
                          {bs.batch.className} · {bs.batch.schedule} · {bs.batch.time}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-[#E3F2EC] text-[#0B533E] text-xs font-bold font-mono shrink-0">
                        {bs.studentCount} জন
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Class-wise Student Count */}
            <div className="bg-white rounded-2xl border border-[#DCE6E1] overflow-hidden">
              <div className="px-4 py-3 border-b border-[#EAF2EE]">
                <h3 className="text-sm font-bold text-[#11221B] flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-[#0F6B50]" />
                  ক্লাস ভিত্তিক শিক্ষার্থী ({classSummaries.length}টি ক্লাস)
                </h3>
              </div>
              {classSummaries.length === 0 ? (
                <p className="p-6 text-center text-xs text-[#687E76]">
                  এখনো কোনো ক্লাস তৈরি করা হয়নি।
                </p>
              ) : (
                <div className="divide-y divide-[#EAF2EE]">
                  {classSummaries.map((cs) => (
                    <div
                      key={cs.coachingClass.id}
                      className="px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#11221B] truncate">
                          {cs.coachingClass.name}
                        </p>
                        <p className="text-xs text-[#687E76]">
                          {cs.batchCount}টি ব্যাচ
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-[#EAF2EE] text-[#11221B] text-xs font-bold font-mono shrink-0">
                        {cs.studentCount} জন
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                onViewAllStudents();
                onClose();
              }}
              className="w-full min-h-[44px] rounded-xl bg-[#0F6B50] hover:bg-[#0B533E] text-white text-sm font-bold cursor-pointer"
            >
              সম্পূর্ণ শিক্ষার্থী তালিকা দেখুন ({data.students.length} জন)
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
