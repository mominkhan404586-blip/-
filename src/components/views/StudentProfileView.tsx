import {
  ArrowLeft,
  ArrowRightLeft,
  Calendar,
  CreditCard,
  Edit3,
  History,
  MessageSquare,
  Phone,
  Power,
  Printer,
  Receipt,
  Trash2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type { AppData, FeeType, PaymentRecord, Student } from '../../types';
import {
  computeStudentLedgerSummary,
  computeStudentMonthlyTracking,
  formatCurrency,
  formatDateBn,
  getBatchName,
  getMethodDisplayBn,
  getStatusLabelBn,
  getStudentAttendanceStats,
  getStudentBatchNames,
  getStudentEnrollments,
  isBatchActive,
} from '../../utils/coachingLogic';
import { ConfirmDialog } from '../common/ConfirmDialog';

interface StudentProfileViewProps {
  data: AppData;
  student: Student;
  onBack: () => void;
  onEditStudent: () => void;
  onToggleActive: (studentId: string) => void;
  onTransferBatch: (
    studentId: string,
    targetBatchId: string,
    updateFeeToBatchDefault: boolean,
    sourceBatchId?: string
  ) => void;
  onDeleteStudent: (studentId: string) => void;
  onPayNow: (
    studentId: string,
    feeType: FeeType,
    otherFeeId?: string,
    forMonthKey?: string
  ) => void;
  onOpenSMSComposer: (student: Student) => void;
  onOpenReceipt: (payment: PaymentRecord) => void;
  onReversePayment: (paymentId: string) => void;
}

export function StudentProfileView({
  data,
  student,
  onBack,
  onEditStudent,
  onToggleActive,
  onTransferBatch,
  onDeleteStudent,
  onPayNow,
  onOpenSMSComposer,
  onOpenReceipt,
  onReversePayment,
}: StudentProfileViewProps) {
  const [historyTab, setHistoryTab] = useState<'all' | 'tuition' | 'other'>('all');
  const [confirmDeleteStudent, setConfirmDeleteStudent] = useState(false);
  const [confirmReversePaymentId, setConfirmReversePaymentId] = useState<string | null>(null);
  const [transferOpen, setTransferOpen] = useState(false);
  const enrollments = getStudentEnrollments(student);
  const enrolledBatchIds = new Set(enrollments.map((e) => e.batchId));
  const availableTransferBatches = data.batches.filter(
    (b) => isBatchActive(b) && !enrolledBatchIds.has(b.id)
  );
  const [sourceBatchId, setSourceBatchId] = useState(
    enrollments[0]?.batchId || student.batchId
  );
  const [targetBatchId, setTargetBatchId] = useState(
    availableTransferBatches[0]?.id || ''
  );
  const [updateFee, setUpdateFee] = useState(true);

  const ledger = computeStudentLedgerSummary(data, student);
  const monthTracking = computeStudentMonthlyTracking(data, student);
  const att = getStudentAttendanceStats(student.id, data.attendance);
  const allStudentPayments = data.payments.filter((p) => p.studentId === student.id);
  const visiblePayments =
    historyTab === 'all'
      ? allStudentPayments
      : allStudentPayments.filter((p) => p.feeType === historyTab);

  const statusColor = !student.active
    ? 'bg-[#EAF2EE] text-[#687E76]'
    : ledger.status === 'paid'
      ? 'bg-[#E3F2EC] text-[#0B533E]'
      : ledger.status === 'partial'
        ? 'bg-[#FEF3E2] text-[#B45309]'
        : 'bg-[#FEECEC] text-[#B91C1C]';

  const targetBatch = data.batches.find((b) => b.id === targetBatchId);

  return (
    <div className="space-y-4 max-w-3xl mx-auto">
      {/* Header actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 no-print">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-2 -ml-2 text-sm font-semibold text-[#445C53] hover:text-[#11221B] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          তালিকায় ফিরুন
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => window.print()}
            aria-label="লেজার প্রিন্ট / PDF"
            className="min-h-[38px] px-3 rounded-xl bg-white border border-[#DCE6E1] text-xs font-semibold text-[#11221B] flex items-center gap-1.5 hover:bg-[#EAF2EE] cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            PDF
          </button>
          <button
            type="button"
            onClick={onEditStudent}
            aria-label="তথ্য সম্পাদনা"
            className="min-h-[38px] px-3 rounded-xl bg-white border border-[#DCE6E1] text-xs font-semibold text-[#11221B] flex items-center gap-1.5 hover:bg-[#EAF2EE] cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            সম্পাদনা
          </button>
          <button
            type="button"
            onClick={() => setConfirmDeleteStudent(true)}
            aria-label="শিক্ষার্থী মুছে ফেলুন"
            className="min-h-[38px] w-9 rounded-xl bg-[#FEECEC] text-[#B91C1C] flex items-center justify-center hover:opacity-90 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Profile Card (Print-friendly surface) */}
      <div className="space-y-4 print-surface">
        <section className="p-5 rounded-2xl bg-white border border-[#DCE6E1] space-y-4">
          <div className="flex items-center gap-3.5">
            <span
              className="w-14 h-14 rounded-full flex items-center justify-center text-lg font-bold leading-none whitespace-nowrap shrink-0"
              style={{
                backgroundColor: `${student.avatarTone}1A`,
                color: student.avatarTone,
              }}
            >
              {student.initials}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-[#11221B] truncate">
                  {student.name}
                </h1>
                <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-lg ${statusColor}`}>
                  {student.active ? getStatusLabelBn(ledger.status) : 'নিষ্ক্রিয়'}
                </span>
              </div>
              <p className="text-sm text-[#445C53] mt-0.5">
                {student.className} · {getStudentBatchNames(data.batches, student)}
              </p>
              <p className="text-xs text-[#687E76] mt-0.5">
                ভর্তি: {formatDateBn(student.joinedDate)}
                {student.studentPhone ? ` · শিক্ষার্থী: ${student.studentPhone}` : ''}
                {student.address ? ` · ${student.address}` : ''}
              </p>
            </div>
          </div>

          {/* Guardian Call / Editable SMS + Batch Transfer + Active Toggle */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 no-print">
            <a
              href={`tel:${student.phone}`}
              className="min-h-[42px] rounded-xl bg-[#EAF2EE] text-[#11221B] text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-[#DCE6E1] transition-colors"
            >
              <Phone className="w-4 h-4 shrink-0" />
              কল
            </a>
            <button
              type="button"
              onClick={() => onOpenSMSComposer(student)}
              className="min-h-[42px] rounded-xl bg-[#E3F2EC] text-[#0B533E] text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-[#D5EBE2] transition-colors cursor-pointer"
            >
              <MessageSquare className="w-4 h-4 shrink-0" />
              SMS লিখুন
            </button>
            <button
              type="button"
              onClick={() => {
                const defaultSrc = enrollments[0]?.batchId || student.batchId;
                setSourceBatchId(defaultSrc);
                setTargetBatchId(
                  data.batches.find((b) => isBatchActive(b) && b.id !== defaultSrc)?.id || ''
                );
                setTransferOpen(true);
              }}
              disabled={data.batches.filter(isBatchActive).length < 2 && enrollments.length < 2}
              className="min-h-[42px] rounded-xl bg-white border border-[#DCE6E1] text-[#11221B] text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-[#EAF2EE] disabled:opacity-50 cursor-pointer"
            >
              <ArrowRightLeft className="w-3.5 h-3.5 shrink-0" />
              ব্যাচ বদল
            </button>
            <button
              type="button"
              onClick={() => onToggleActive(student.id)}
              className={`min-h-[42px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                student.active
                  ? 'bg-white border border-[#DCE6E1] text-[#445C53] hover:bg-[#FEECEC] hover:text-[#B91C1C]'
                  : 'bg-[#0F6B50] text-white'
              }`}
            >
              <Power className="w-3.5 h-3.5 shrink-0" />
              {student.active ? 'নিষ্ক্রিয় করুন' : 'সক্রিয় করুন'}
            </button>
          </div>
        </section>

        {/* Guardian / Father Info */}
        <div className="px-4 py-3 rounded-2xl bg-white border border-[#DCE6E1] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-[#687E76]">
              পিতা / অভিভাবক ({student.guardianRelation})
            </p>
            <p className="text-sm font-bold text-[#11221B] truncate">
              {student.guardianName || student.fatherName || 'উল্লেখ করা হয়নি'}
            </p>
          </div>
          <span className="text-sm font-mono font-semibold text-[#445C53] tabular-nums shrink-0">
            {student.phone}
          </span>
        </div>

        {/* Enrolled Batches Breakdown (when enrolled in 1 or more batches) */}
        {enrollments.length > 0 && (
          <section className="p-4 rounded-2xl bg-white border border-[#DCE6E1] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#11221B]">
                ভর্তিকৃত ব্যাচ সমূহ ({enrollments.length}টি)
              </h2>
              <button
                type="button"
                onClick={onEditStudent}
                className="text-xs font-semibold text-[#0F6B50] hover:underline cursor-pointer no-print"
              >
                ব্যাচ যোগ / পরিবর্তন
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {enrollments.map((enr) => {
                const bt = data.batches.find((b) => b.id === enr.batchId);
                return (
                  <div
                    key={enr.batchId}
                    className="px-3.5 py-2.5 rounded-xl bg-[#F4F7F5] border border-[#DCE6E1] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#11221B] truncate">
                        {bt ? bt.name : 'মুছে ফেলা ব্যাচ'}
                        {bt && !isBatchActive(bt) ? ' (বন্ধ)' : ''}
                      </p>
                      <p className="text-[11px] text-[#687E76] truncate">
                        {bt ? `${bt.className} · ${bt.time}` : 'পুরোনো রেকর্ড'}
                      </p>
                    </div>
                    <span className="text-xs font-bold font-mono text-[#0F6B50] shrink-0">
                      {formatCurrency(enr.monthlyFee)}/মাস
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Separate Financial Ledgers: Tuition Fee vs Other Fees */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* Tuition Ledger Card */}
          <section className="p-4 rounded-2xl bg-white border border-[#DCE6E1] space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#11221B]">মাসিক বেতন লেজার</h2>
              <span className="text-[11px] font-bold font-mono text-[#0F6B50]">
                {formatCurrency(ledger.monthlyFee)}/মাস
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div>
                <p className="text-[#687E76]">পূর্বের বকেয়া</p>
                <p className="text-sm font-bold font-mono text-[#B91C1C] mt-0.5">
                  {formatCurrency(ledger.previousTuitionDue)}
                </p>
              </div>
              <div>
                <p className="text-[#687E76]">জমা (চলতি)</p>
                <p className="text-sm font-bold font-mono text-[#0F6B50] mt-0.5">
                  {formatCurrency(ledger.currentMonthTuitionPaid)}
                </p>
              </div>
              <div>
                <p className="text-[#687E76]">বেতন বকেয়া</p>
                <p className="text-sm font-bold font-mono text-[#B91C1C] mt-0.5">
                  {formatCurrency(ledger.totalTuitionDue)}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onPayNow(student.id, 'tuition')}
              className="w-full min-h-[42px] rounded-xl bg-[#0F6B50] text-white text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-[#0B533E] cursor-pointer no-print"
            >
              <CreditCard className="w-4 h-4" />
              মাসিক বেতন রেকর্ড করুন
            </button>
          </section>

          {/* Other Fees Ledger Card */}
          <section className="p-4 rounded-2xl bg-white border border-[#DCE6E1] space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#11221B]">অন্যান্য ফি লেজার</h2>
              <span className="text-[11px] font-bold font-mono text-[#B45309]">
                বকেয়া {formatCurrency(ledger.otherFeesDue)}
              </span>
            </div>

            {ledger.otherFeeDetails.length === 0 ? (
              <p className="text-xs text-[#687E76] py-2">
                কোনো অন্যান্য ফি নির্ধারিত নেই।
              </p>
            ) : (
              <div className="space-y-1.5">
                {ledger.otherFeeDetails.map(({ feeItem, paidAmount, dueAmount }) => (
                  <div
                    key={feeItem.id}
                    className="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-[#EAF2EE] last:border-b-0"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[#11221B] truncate">
                        {feeItem.title}
                      </p>
                      <p className="text-[11px] text-[#687E76]">
                        জমা {formatCurrency(paidAmount)} / {formatCurrency(feeItem.amount)}
                      </p>
                    </div>
                    {dueAmount > 0 ? (
                      <button
                        type="button"
                        onClick={() => onPayNow(student.id, 'other', feeItem.id)}
                        className="px-2.5 py-1 rounded-lg bg-[#FEF3E2] text-[#B45309] font-bold font-mono shrink-0 cursor-pointer no-print"
                      >
                        {formatCurrency(dueAmount)} দিন
                      </button>
                    ) : (
                      <span className="text-[#0F6B50] font-bold shrink-0">পরিশোধিত</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Summary Strip & Attendance */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2 p-4 rounded-2xl bg-[#E3F2EC] border border-[#0F6B50]/15 grid grid-cols-2 gap-3">
            <div>
              <p className="text-xs text-[#0B533E]">সর্বমোট পরিশোধিত (সব খাত)</p>
              <p className="text-xl font-bold font-mono tabular-nums text-[#0B533E] mt-0.5">
                {formatCurrency(ledger.totalPaidAll)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#0B533E]">সর্বমোট বকেয়া (বেতন + অন্যান্য)</p>
              <p
                className={`text-xl font-bold font-mono tabular-nums mt-0.5 ${
                  ledger.totalDueAll > 0 ? 'text-[#B91C1C]' : 'text-[#0B533E]'
                }`}
              >
                {formatCurrency(ledger.totalDueAll)}
              </p>
            </div>
          </div>

          <section className="p-4 rounded-2xl bg-white border border-[#DCE6E1] flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold text-[#11221B]">উপস্থিতি</h2>
              <span className="text-sm font-bold font-mono text-[#0F6B50]">
                {att.pct}%
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-[#EAF2EE] my-2 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#0F6B50]"
                style={{ width: `${att.pct}%` }}
              />
            </div>
            <p className="text-[11px] text-[#687E76]">
              উপস্থিত {att.present} · অনুপস্থিত {att.absent}
            </p>
          </section>
        </div>

        {/* Month-by-Month Tuition Tracking (Paid Months / Due Months / Total) */}
        <section className="p-4 rounded-2xl bg-white border border-[#DCE6E1] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[#11221B]">
              মাসভিত্তিক বেতনের হিসাব ({monthTracking.totalMonthsElapsed} মাস)
            </h2>
            <span className="text-[11px] font-mono text-[#687E76]">
              মোট আদায় {formatCurrency(monthTracking.totalCollectedAllTime)}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div className="p-2.5 rounded-xl bg-[#E3F2EC] border border-[#0F6B50]/15">
              <p className="text-[#0B533E]">পরিশোধিত মাস</p>
              <p className="text-base font-bold font-mono text-[#0B533E] mt-0.5">
                {monthTracking.paidMonthsCount} মাস
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-[#FEECEC] border border-[#B91C1C]/15">
              <p className="text-[#B91C1C]">বাকি মাস</p>
              <p className="text-base font-bold font-mono text-[#B91C1C] mt-0.5">
                {monthTracking.dueMonthsCount} মাস
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-[#F4F7F5] border border-[#DCE6E1]">
              <p className="text-[#687E76]">মোট আদায়</p>
              <p className="text-sm sm:text-base font-bold font-mono text-[#0F6B50] mt-0.5">
                {formatCurrency(monthTracking.totalCollectedAllTime)}
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-[#F4F7F5] border border-[#DCE6E1]">
              <p className="text-[#687E76]">মোট বকেয়া</p>
              <p
                className={`text-sm sm:text-base font-bold font-mono mt-0.5 ${
                  monthTracking.totalDueAll > 0 ? 'text-[#B91C1C]' : 'text-[#0F6B50]'
                }`}
              >
                {formatCurrency(monthTracking.totalDueAll)}
              </p>
            </div>
          </div>

          {monthTracking.months.length > 0 && (
            <div className="divide-y divide-[#EAF2EE] border border-[#EAF2EE] rounded-xl max-h-[260px] overflow-y-auto">
              {monthTracking.months.map((m) => (
                <div
                  key={m.monthKey}
                  className="px-3 py-2.5 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-bold text-[#11221B]">{m.label}</span>
                      {m.isCurrent && (
                        <span className="px-1.5 py-0.5 rounded bg-[#EAF2EE] text-[#0B533E] text-[10px] font-semibold">
                          চলতি
                        </span>
                      )}
                      {m.isAdvance && (
                        <span className="px-1.5 py-0.5 rounded bg-[#E0E7FF] text-[#3730A3] text-[10px] font-semibold">
                          অগ্রিম
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-mono text-[#687E76] mt-0.5">
                      জমা {formatCurrency(m.paid)} / {formatCurrency(m.expected)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {m.status === 'paid' ? (
                      <span className="px-2 py-1 rounded-lg bg-[#E3F2EC] text-[#0B533E] text-[11px] font-bold">
                        পরিশোধিত
                      </span>
                    ) : (
                      <>
                        <span
                          className={`text-[11px] font-bold font-mono ${
                            m.status === 'partial' ? 'text-[#B45309]' : 'text-[#B91C1C]'
                          }`}
                        >
                          বাকি {formatCurrency(m.due)}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onPayNow(student.id, 'tuition', undefined, m.monthKey)
                          }
                          className="px-2.5 py-1 rounded-lg bg-[#0F6B50] text-white text-[11px] font-bold cursor-pointer no-print"
                        >
                          জমা নিন
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Separate Financial History */}
        <section className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
            <h2 className="text-base font-bold text-[#11221B]">
              আর্থিক লেনদেনের ইতিহাস ({visiblePayments.length}টি)
            </h2>
            <div className="flex items-center gap-1 p-0.5 bg-white rounded-xl border border-[#DCE6E1] no-print">
              {[
                { id: 'all' as const, label: 'সব' },
                { id: 'tuition' as const, label: 'মাসিক বেতন' },
                { id: 'other' as const, label: 'অন্যান্য ফি' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setHistoryTab(t.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                    historyTab === t.id
                      ? 'bg-[#0F6B50] text-white'
                      : 'text-[#445C53] hover:bg-[#EAF2EE]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {visiblePayments.length === 0 ? (
            <div className="p-6 rounded-2xl bg-white border border-[#DCE6E1] text-center text-sm text-[#687E76]">
              এই খাতে এখনো কোনো পেমেন্ট রেকর্ড নেই।
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-[#DCE6E1] divide-y divide-[#EAF2EE] overflow-hidden">
              {visiblePayments.map((pay) => (
                <div
                  key={pay.id}
                  className="px-4 py-3 flex items-center justify-between gap-2"
                >
                  <button
                    type="button"
                    onClick={() => onOpenReceipt(pay)}
                    className="flex items-center gap-3 min-w-0 text-left flex-1 cursor-pointer hover:opacity-85"
                  >
                    <span
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        pay.feeType === 'tuition'
                          ? 'bg-[#E3F2EC] text-[#0B533E]'
                          : 'bg-[#FEF3E2] text-[#B45309]'
                      }`}
                    >
                      <Receipt className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#11221B] truncate">
                        {pay.categoryLabel} · {getMethodDisplayBn(pay.method, pay.mobileProvider)}
                      </p>
                      <p className="text-xs text-[#687E76] flex flex-wrap items-center gap-x-1.5 font-mono">
                        <Calendar className="w-3 h-3 shrink-0" />
                        <span>{pay.dateLabel}</span>
                        <span>· {pay.monthLabel}</span>
                        {pay.transactionId && <span>· Trx: {pay.transactionId}</span>}
                      </p>
                    </div>
                  </button>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-sm font-bold font-mono tabular-nums text-[#0F6B50]">
                      +{formatCurrency(pay.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setConfirmReversePaymentId(pay.id)}
                      aria-label={`পেমেন্ট ${pay.receiptNo} বাতিল করুন`}
                      className="w-8 h-8 rounded-lg text-[#687E76] hover:bg-[#FEECEC] hover:text-[#B91C1C] flex items-center justify-center cursor-pointer no-print"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Fee Change History */}
        {student.feeHistory && student.feeHistory.length > 0 && (
          <section className="space-y-2">
            <h2 className="text-sm font-bold text-[#11221B] flex items-center gap-1.5 px-0.5">
              <History className="w-4 h-4 text-[#0F6B50]" />
              বেতন পরিবর্তনের ইতিহাস
            </h2>
            <div className="bg-white rounded-2xl border border-[#DCE6E1] divide-y divide-[#EAF2EE] overflow-hidden">
              {student.feeHistory.map((fh) => (
                <div
                  key={fh.id}
                  className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#11221B]">
                      {fh.oldFee === 0
                        ? `প্রাথমিক নির্ধারণ: ${formatCurrency(fh.newFee)}`
                        : `${formatCurrency(fh.oldFee)} → ${formatCurrency(fh.newFee)}`}
                    </p>
                    {fh.reason && <p className="text-[#687E76]">{fh.reason}</p>}
                  </div>
                  <span className="font-mono text-[#687E76] shrink-0">
                    {formatDateBn(fh.dateISO)}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Batch Transfer Modal */}
      {transferOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#11221B]/45 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm bg-white rounded-2xl border border-[#DCE6E1] shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#EAF2EE] flex items-center justify-between">
              <h2 className="text-base font-bold text-[#11221B]">ব্যাচ পরিবর্তন</h2>
              <button
                type="button"
                onClick={() => setTransferOpen(false)}
                aria-label="বন্ধ করুন"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#687E76] hover:bg-[#EAF2EE] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3.5">
              {enrollments.length > 1 ? (
                <div className="space-y-1">
                  <label htmlFor="source-batch" className="text-xs font-semibold text-[#445C53]">
                    কোন ব্যাচ থেকে স্থানান্তর করবেন
                  </label>
                  <select
                    id="source-batch"
                    value={sourceBatchId}
                    onChange={(e) => {
                      const nextSrc = e.target.value;
                      setSourceBatchId(nextSrc);
                    }}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#DCE6E1] text-sm bg-white outline-none focus:border-[#0F6B50]"
                  >
                    {enrollments.map((enr) => (
                      <option key={enr.batchId} value={enr.batchId}>
                        {getBatchName(data.batches, enr.batchId)} ({formatCurrency(enr.monthlyFee)})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <p className="text-xs text-[#687E76]">
                  বর্তমান ব্যাচ:{' '}
                  <strong className="text-[#11221B]">
                    {getBatchName(data.batches, sourceBatchId)}
                  </strong>
                </p>
              )}
              <div className="space-y-1">
                <label htmlFor="transfer-batch" className="text-xs font-semibold text-[#445C53]">
                  নতুন ব্যাচ নির্বাচন করুন
                </label>
                {availableTransferBatches.length === 0 ? (
                  <p className="p-3 rounded-xl bg-[#F8FBFA] border border-[#DCE6E1] text-xs text-[#687E76]">
                    স্থানান্তরের জন্য অন্য কোনো চালু ব্যাচ নেই। প্রথমে নতুন একটি ব্যাচ তৈরি বা চালু করুন।
                  </p>
                ) : (
                  <select
                    id="transfer-batch"
                    value={targetBatchId}
                    onChange={(e) => setTargetBatchId(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#DCE6E1] text-sm bg-white outline-none focus:border-[#0F6B50]"
                  >
                    {availableTransferBatches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({b.className} · {formatCurrency(b.monthlyFee)})
                      </option>
                    ))}
                  </select>
                )}
              </div>
              {targetBatch && (
                <label className="flex items-start gap-2 text-xs text-[#445C53] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={updateFee}
                    onChange={(e) => setUpdateFee(e.target.checked)}
                    className="mt-0.5 accent-[#0F6B50]"
                  />
                  <span>
                    এই ব্যাচের মাসিক বেতন নতুন ব্যাচের নির্ধারিত ফি ({formatCurrency(targetBatch.monthlyFee)})-এ পরিবর্তন করুন
                  </span>
                </label>
              )}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setTransferOpen(false)}
                  className="min-h-[42px] rounded-xl bg-[#EAF2EE] text-[#11221B] text-xs font-semibold cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="button"
                  disabled={!targetBatchId}
                  onClick={() => {
                    if (!targetBatchId) return;
                    onTransferBatch(student.id, targetBatchId, updateFee, sourceBatchId);
                    setTransferOpen(false);
                  }}
                  className="min-h-[42px] rounded-xl bg-[#0F6B50] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                >
                  স্থানান্তর করুন
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {confirmDeleteStudent && (
        <ConfirmDialog
          title="শিক্ষার্থী মুছে ফেলবেন?"
          description={`${student.name}-কে তালিকা থেকে মুছে ফেলা হবে। পূর্বের পেমেন্ট রশিদগুলো রিপোর্টে সংরক্ষিত থাকবে।`}
          confirmLabel="হ্যাঁ, মুছে ফেলুন"
          onConfirm={() => {
            onDeleteStudent(student.id);
            setConfirmDeleteStudent(false);
          }}
          onCancel={() => setConfirmDeleteStudent(false)}
        />
      )}

      {confirmReversePaymentId && (
        <ConfirmDialog
          title="পেমেন্টটি বাতিল করবেন?"
          description="এই পেমেন্ট মুছে ফেললে সংশ্লিষ্ট বেতন বা অন্যান্য ফি-এর বকেয়া স্বয়ংক্রিয়ভাবে আগের অবস্থায় ফিরে যাবে।"
          confirmLabel="বাতিল করুন"
          onConfirm={() => {
            onReversePayment(confirmReversePaymentId);
            setConfirmReversePaymentId(null);
          }}
          onCancel={() => setConfirmReversePaymentId(null)}
        />
      )}
    </div>
  );
}
