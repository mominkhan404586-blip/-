import {
  ArrowLeft,
  ArrowRightLeft,
  Ban,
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
  Wallet,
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
  getTodayISO,
  isBatchActive,
} from '../../utils/coachingLogic';
import { isActiveRecord } from '../../utils/financeOperations';
import { formatPaymentTimestampDisplay } from '../../utils/dateSystem';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { VoidReasonDialog } from '../common/VoidReasonDialog';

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
    sourceBatchId?: string,
    effectiveDateISO?: string,
    reason?: string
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
  onReversePayment: (paymentId: string, reason?: string) => void;
  onToggleAutoCredit?: (studentId: string) => void;
  onApplyCredit?: (studentId: string) => void;
  onAdjustCredit?: (studentId: string, deltaAmount: number, note: string) => void;
  onRequireTxPin?: (title: string, action: () => void) => void;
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
  onToggleAutoCredit,
  onApplyCredit,
  onAdjustCredit,
  onRequireTxPin,
}: StudentProfileViewProps) {
  const [historyTab, setHistoryTab] = useState<'all' | 'tuition' | 'other'>('all');
  const [confirmDeleteStudent, setConfirmDeleteStudent] = useState(false);
  const [voidTargetPayment, setVoidTargetPayment] = useState<PaymentRecord | null>(null);
  const [transferOpen, setTransferOpen] = useState(false);
  const [transferDateISO, setTransferDateISO] = useState(getTodayISO());
  const [transferReason, setTransferReason] = useState('');
  const [creditAdjOpen, setCreditAdjOpen] = useState(false);
  const [creditAdjAmount, setCreditAdjAmount] = useState('');
  const [creditAdjSign, setCreditAdjSign] = useState<1 | -1>(1);
  const [creditAdjNote, setCreditAdjNote] = useState('');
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
                  {student.academicStatus === 'left'
                    ? 'প্রতিষ্ঠান ত্যাগী'
                    : student.active
                      ? getStatusLabelBn(ledger.status)
                      : 'নিষ্ক্রিয়'}
                </span>
                {ledger.discountAmount > 0 && (
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-[#E0E7FF] text-[#3730A3]">
                    ছাড়:{' '}
                    {student.feeDiscount?.type === 'percent'
                      ? `${student.feeDiscount.value}%`
                      : formatCurrency(ledger.discountAmount)}
                  </span>
                )}
              </div>
              {student.nameEn && (
                <p className="text-xs font-medium text-[#687E76]">{student.nameEn}</p>
              )}
              <p className="text-sm text-[#445C53] mt-0.5">
                {student.className}
                {student.academicYear ? ` (${student.academicYear})` : ''} ·{' '}
                {getStudentBatchNames(data.batches, student)}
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
                {ledger.discountAmount > 0 ? (
                  <>
                    <span className="line-through text-[#687E76] mr-1">
                      {formatCurrency(ledger.monthlyFee)}
                    </span>
                    {formatCurrency(ledger.effectiveMonthlyFee)}/মাস
                  </>
                ) : (
                  `${formatCurrency(ledger.monthlyFee)}/মাস`
                )}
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

        {/* Credit Balance & Historical Due Strip */}
        <section className="p-4 rounded-2xl bg-white border border-[#DCE6E1] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-[#E3F2EC] text-[#0B533E] flex items-center justify-center shrink-0">
                <Wallet className="w-4 h-4" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-[#11221B]">
                  ক্রেডিট ব্যালেন্স (অগ্রিম জমা)
                </h2>
                <p className="text-[11px] text-[#687E76]">
                  অতিরিক্ত পেমেন্ট পরবর্তী মাসের বেতনে সমন্বয় হয়
                </p>
              </div>
            </div>
            <span className="text-lg font-extrabold font-mono text-[#0F6B50]">
              {formatCurrency(ledger.creditBalance)}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[#EAF2EE] no-print">
            {onToggleAutoCredit && (
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#445C53] cursor-pointer mr-auto">
                <input
                  type="checkbox"
                  checked={student.autoCreditAdjust !== false}
                  onChange={() => onToggleAutoCredit(student.id)}
                  className="h-4 w-4 accent-[#0F6B50]"
                />
                স্বয়ংক্রিয় সমন্বয়
              </label>
            )}
            {onApplyCredit && ledger.creditBalance > 0 && ledger.totalTuitionDue > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (onRequireTxPin) {
                    onRequireTxPin('ক্রেডিট ব্যালেন্স সমন্বয়', () => onApplyCredit(student.id));
                  } else {
                    onApplyCredit(student.id);
                  }
                }}
                className="px-3 py-1.5 rounded-xl bg-[#0F6B50] text-white text-xs font-bold cursor-pointer"
              >
                মাসে সমন্বয় করুন
              </button>
            )}
            {onAdjustCredit && (
              <button
                type="button"
                onClick={() => setCreditAdjOpen((v) => !v)}
                className="px-3 py-1.5 rounded-xl bg-[#EAF2EE] text-[#0B533E] text-xs font-bold cursor-pointer"
              >
                সমন্বয় / এডিট
              </button>
            )}
          </div>

          {creditAdjOpen && onAdjustCredit && (
            <div className="p-3 rounded-xl bg-[#F4F7F5] border border-[#DCE6E1] space-y-2 no-print">
              <div className="grid grid-cols-3 gap-2">
                <select
                  aria-label="যোগ বা বিয়োগ"
                  value={creditAdjSign}
                  onChange={(e) => setCreditAdjSign(Number(e.target.value) as 1 | -1)}
                  className="px-2 py-2 rounded-lg border border-[#DCE6E1] bg-white text-xs font-bold"
                >
                  <option value={1}>+ যোগ</option>
                  <option value={-1}>− কর্তন</option>
                </select>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  value={creditAdjAmount}
                  onChange={(e) => setCreditAdjAmount(e.target.value)}
                  placeholder="টাকা (৳)"
                  className="col-span-2 px-3 py-2 rounded-lg border border-[#DCE6E1] bg-white text-xs font-mono font-bold"
                />
              </div>
              <input
                type="text"
                value={creditAdjNote}
                onChange={(e) => setCreditAdjNote(e.target.value)}
                placeholder="সমন্বয়ের কারণ / নোট"
                className="w-full px-3 py-2 rounded-lg border border-[#DCE6E1] bg-white text-xs"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCreditAdjOpen(false)}
                  className="px-3 py-1.5 rounded-lg bg-white border border-[#DCE6E1] text-xs font-semibold"
                >
                  বাতিল
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const num = Number(creditAdjAmount);
                    if (!Number.isFinite(num) || num <= 0) return;
                    const run = () => {
                      onAdjustCredit(student.id, creditAdjSign * num, creditAdjNote);
                      setCreditAdjAmount('');
                      setCreditAdjNote('');
                      setCreditAdjOpen(false);
                    };
                    if (onRequireTxPin) {
                      onRequireTxPin('ক্রেডিট ব্যালেন্স পরিবর্তন', run);
                    } else {
                      run();
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#0F6B50] text-white text-xs font-bold"
                >
                  সংরক্ষণ
                </button>
              </div>
            </div>
          )}

          {ledger.historicalDue > 0 && (
            <div className="px-3 py-2 rounded-xl bg-[#FEECEC] border border-[#B91C1C]/20 flex items-center justify-between text-xs">
              <span className="font-semibold text-[#B91C1C]">
                পূর্ববর্তী শিক্ষাবর্ষের বকেয়া (আলাদা সংরক্ষিত)
              </span>
              <span className="font-bold font-mono text-[#B91C1C]">
                {formatCurrency(ledger.historicalDue)}
              </span>
            </div>
          )}

          {student.creditHistory && student.creditHistory.length > 0 && (
            <div className="space-y-1 max-h-[140px] overflow-y-auto pt-1 border-t border-[#EAF2EE]">
              {student.creditHistory.slice(0, 6).map((ch) => (
                <div key={ch.id} className="flex items-center justify-between text-[11px]">
                  <span className="text-[#445C53] truncate pr-2">
                    {formatDateBn(ch.dateISO)} · {ch.note || ch.type}
                  </span>
                  <span
                    className={`font-mono font-bold shrink-0 ${
                      ch.type === 'credit_added' ? 'text-[#0F6B50]' : 'text-[#B45309]'
                    }`}
                  >
                    {ch.type === 'credit_added' ? '+' : '−'}
                    {formatCurrency(ch.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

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
                      {m.creditApplied > 0 && (
                        <span className="ml-1.5 text-[#0F6B50] font-bold">
                          (ক্রেডিট {formatCurrency(m.creditApplied)})
                        </span>
                      )}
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
              {visiblePayments.map((pay) => {
                const isVoided = !isActiveRecord(pay);
                return (
                  <div
                    key={pay.id}
                    className={`px-4 py-3 flex items-center justify-between gap-2 ${
                      isVoided ? 'bg-[#F4F7F5]/75 opacity-75' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onOpenReceipt(pay)}
                      className="flex items-center gap-3 min-w-0 text-left flex-1 cursor-pointer hover:opacity-85"
                    >
                      <span
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          isVoided
                            ? 'bg-[#E5E7EB] text-[#4B5563]'
                            : pay.feeType === 'tuition'
                              ? 'bg-[#E3F2EC] text-[#0B533E]'
                              : 'bg-[#FEF3E2] text-[#B45309]'
                        }`}
                      >
                        <Receipt className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="text-sm font-bold text-[#11221B] truncate">
                            {pay.categoryLabel} · {getMethodDisplayBn(pay.method, pay.mobileProvider)}
                          </p>
                          {isVoided && (
                            <span className="px-1.5 py-0.5 rounded bg-[#E5E7EB] text-[#4B5563] text-[10px] font-bold">
                              বাতিল (Void)
                            </span>
                          )}
                          {pay.creditAdded && pay.creditAdded > 0 && !isVoided && (
                            <span className="px-1.5 py-0.5 rounded bg-[#E3F2EC] text-[#0B533E] text-[10px] font-bold">
                              +{formatCurrency(pay.creditAdded)} ক্রেডিট
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#687E76] flex flex-wrap items-center gap-x-1.5 font-mono">
                          <Calendar className="w-3 h-3 shrink-0" />
                          <span>
                            {
                              formatPaymentTimestampDisplay(
                                pay,
                                data.settings.language === 'en' ? 'en' : 'bn',
                                data.settings.timeFormat === '24h' ? '24h' : '12h'
                              ).fullText
                            }
                          </span>
                          {pay.isHistoricalEntry && (
                            <span className="px-1 py-0.5 rounded bg-[#FFF2E6] text-[#9A3412] text-[9px] font-bold">
                              ঐতিহাসিক/সংশোধিত
                            </span>
                          )}
                          <span>· {pay.monthLabel}</span>
                          {pay.systemTransactionId && (
                            <span className="font-bold text-[#0B533E]">· {pay.systemTransactionId}</span>
                          )}
                          {pay.transactionId && <span>· Trx: {pay.transactionId}</span>}
                        </p>
                        {pay.note && (
                          <p className="text-[11px] text-[#445C53] truncate">নোট: {pay.note}</p>
                        )}
                        {isVoided && pay.voidReason && (
                          <p className="text-[11px] text-[#B91C1C]">কারণ: {pay.voidReason}</p>
                        )}
                      </div>
                    </button>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-sm font-bold font-mono tabular-nums ${
                          isVoided ? 'line-through text-[#687E76]' : 'text-[#0F6B50]'
                        }`}
                      >
                        +{formatCurrency(pay.amount)}
                      </span>
                      {!isVoided && (
                        <button
                          type="button"
                          onClick={() => setVoidTargetPayment(pay)}
                          aria-label={`পেমেন্ট ${pay.receiptNo} বাতিল (Void) করুন`}
                          title="বাতিল (Void — ইতিহাস মুছবে না)"
                          className="w-8 h-8 rounded-lg text-[#687E76] hover:bg-[#FEECEC] hover:text-[#B91C1C] flex items-center justify-center cursor-pointer no-print"
                        >
                          <Ban className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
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

        {/* Batch Transfer History */}
        {student.transferHistory && student.transferHistory.length > 0 && (
          <section className="space-y-2">
            <h2 className="text-sm font-bold text-[#11221B] flex items-center gap-1.5 px-0.5">
              <ArrowRightLeft className="w-4 h-4 text-[#0F6B50]" />
              ব্যাচ স্থানান্তরের ইতিহাস
            </h2>
            <div className="bg-white rounded-2xl border border-[#DCE6E1] divide-y divide-[#EAF2EE] overflow-hidden">
              {student.transferHistory.map((tr) => (
                <div
                  key={tr.id}
                  className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#11221B]">
                      {tr.fromBatchName} → {tr.toBatchName}
                    </p>
                    <p className="text-[#687E76]">
                      ফি: {formatCurrency(tr.oldFee)} → {formatCurrency(tr.newFee)}
                      {tr.reason ? ` · ${tr.reason}` : ''}
                    </p>
                  </div>
                  <span className="font-mono text-[#687E76] shrink-0">
                    {formatDateBn(tr.effectiveDateISO)}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Academic Year History */}
        {student.academicHistory && student.academicHistory.length > 0 && (
          <section className="space-y-2">
            <h2 className="text-sm font-bold text-[#11221B] flex items-center gap-1.5 px-0.5">
              <History className="w-4 h-4 text-[#0F6B50]" />
              শিক্ষাবর্ষের ইতিহাস (Academic History)
            </h2>
            <div className="bg-white rounded-2xl border border-[#DCE6E1] divide-y divide-[#EAF2EE] overflow-hidden">
              {student.academicHistory.map((ah) => (
                <div
                  key={ah.id}
                  className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#11221B]">
                      {ah.academicYear} · {ah.className} (
                      {ah.outcome === 'promoted'
                        ? 'উত্তীর্ণ'
                        : ah.outcome === 'retained'
                          ? 'পুনরায়'
                          : 'ত্যাগী'}
                      )
                    </p>
                    <p className="text-[#687E76]">
                      উপস্থিতি {ah.attendancePct ?? 0}%
                      {(ah.unpaidDueCarried || 0) > 0
                        ? ` · বকেয়া সংরক্ষিত: ${formatCurrency(ah.unpaidDueCarried || 0)}`
                        : ''}
                      {ah.resultNote ? ` · ${ah.resultNote}` : ''}
                    </p>
                  </div>
                  <span className="font-mono text-[#687E76] shrink-0">
                    {formatDateBn(ah.dateISO)}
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
              <div className="grid grid-cols-1 gap-2">
                <div className="space-y-1">
                  <label htmlFor="transfer-date" className="text-xs font-semibold text-[#445C53]">
                    কার্যকর তারিখ
                  </label>
                  <input
                    id="transfer-date"
                    type="date"
                    value={transferDateISO}
                    onChange={(e) => setTransferDateISO(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-xl border border-[#DCE6E1] text-xs font-mono outline-none focus:border-[#0F6B50]"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="transfer-reason" className="text-xs font-semibold text-[#445C53]">
                    কারণ (ঐচ্ছিক)
                  </label>
                  <input
                    id="transfer-reason"
                    type="text"
                    value={transferReason}
                    onChange={(e) => setTransferReason(e.target.value)}
                    placeholder="যেমন: সময় পরিবর্তন"
                    className="w-full min-h-[40px] px-3 rounded-xl border border-[#DCE6E1] text-xs outline-none focus:border-[#0F6B50]"
                  />
                </div>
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
                    onTransferBatch(
                      student.id,
                      targetBatchId,
                      updateFee,
                      sourceBatchId,
                      transferDateISO,
                      transferReason
                    );
                    setTransferReason('');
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

      <VoidReasonDialog
        open={Boolean(voidTargetPayment)}
        title="পেমেন্ট বাতিল (Void)"
        description={
          voidTargetPayment
            ? `রশিদ ${voidTargetPayment.receiptNo} (${formatCurrency(voidTargetPayment.amount)}) স্থায়ীভাবে মুছবে না; বাতিল চিহ্নিত হয়ে অডিট ইতিহাসে সংরক্ষিত থাকবে এবং বকেয়া পুনরায় হিসাব হবে।`
            : ''
        }
        onCancel={() => setVoidTargetPayment(null)}
        onConfirm={(reason) => {
          const target = voidTargetPayment;
          setVoidTargetPayment(null);
          if (!target) return;
          const run = () => onReversePayment(target.id, reason);
          if (onRequireTxPin) {
            onRequireTxPin(`পেমেন্ট বাতিল (${target.receiptNo})`, run);
          } else {
            run();
          }
        }}
      />
    </div>
  );
}
