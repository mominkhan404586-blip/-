import React, { useMemo, useState } from 'react';
import { Ban, Pencil, Plus, RotateCcw, X } from 'lucide-react';
import {
  MOBILE_PROVIDERS,
  REFUND_REASONS,
  fromBnDigits,
  toBnDigits,
} from '../../../data/coachingData';
import type {
  AppData,
  DashboardSummary,
  MobileProvider,
  PaymentMethod,
  RefundReason,
  RefundRecord,
} from '../../../types';
import {
  formatCurrency,
  getShortMethodBn,
  getTodayISO,
} from '../../../utils/coachingLogic';
import { isActiveRecord } from '../../../utils/financeOperations';
import { VoidReasonDialog } from '../../common/VoidReasonDialog';

interface RefundsTabProps {
  data: AppData;
  summary: DashboardSummary;
  onAddRefund: (payload: {
    studentId: string;
    studentNameSnapshot?: string;
    amount: number;
    dateISO: string;
    reason: RefundReason;
    relatedPaymentId?: string;
    method: PaymentMethod;
    mobileProvider?: MobileProvider;
    note?: string;
  }) => void;
  onUpdateRefund: (
    refundId: string,
    payload: {
      amount: number;
      dateISO: string;
      reason: RefundReason;
      method: PaymentMethod;
      mobileProvider?: MobileProvider;
      note?: string;
    },
    editReason?: string
  ) => void;
  onVoidRefund: (refundId: string, reason: string) => void;
  onRequireTxPin?: (title: string, action: () => void) => void;
}

export const RefundsTab: React.FC<RefundsTabProps> = ({
  data,
  summary,
  onAddRefund,
  onUpdateRefund,
  onVoidRefund,
  onRequireTxPin,
}) => {
  const [formOpen, setFormOpen] = useState(false);
  const [editingRefund, setEditingRefund] = useState<RefundRecord | null>(null);
  const [studentId, setStudentId] = useState('');
  const [relatedPaymentId, setRelatedPaymentId] = useState('');
  const [reason, setReason] = useState<RefundReason>('অতিরিক্ত জমা');
  const [amount, setAmount] = useState('');
  const [dateISO, setDateISO] = useState(getTodayISO());
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [mobileProvider, setMobileProvider] = useState<MobileProvider>('bKash');
  const [note, setNote] = useState('');
  const [editReason, setEditReason] = useState('');
  const [error, setError] = useState('');
  const [voidTarget, setVoidTarget] = useState<RefundRecord | null>(null);

  const refunds = useMemo(
    () => [...(data.refunds || [])].sort((a, b) => b.dateISO.localeCompare(a.dateISO)),
    [data.refunds]
  );

  const studentPayments = useMemo(() => {
    if (!studentId) return [];
    return data.payments
      .filter((p) => p.studentId === studentId && isActiveRecord(p))
      .sort((a, b) => b.dateISO.localeCompare(a.dateISO));
  }, [data.payments, studentId]);

  const selectedRefundStudent = useMemo(
    () => data.students.find((s) => s.id === studentId),
    [data.students, studentId]
  );
  const selectedCreditBalance = Math.max(0, Math.round(selectedRefundStudent?.creditBalance || 0));

  const openAdd = () => {
    setEditingRefund(null);
    setStudentId(data.students[0]?.id || '');
    setRelatedPaymentId('');
    setReason('অতিরিক্ত জমা');
    setAmount('');
    setDateISO(getTodayISO());
    setMethod('cash');
    setMobileProvider('bKash');
    setNote('');
    setEditReason('');
    setError('');
    setFormOpen(true);
  };

  const openEdit = (rf: RefundRecord) => {
    setEditingRefund(rf);
    setStudentId(rf.studentId);
    setRelatedPaymentId(rf.relatedPaymentId || '');
    setReason(rf.reason);
    setAmount(String(rf.amount));
    setDateISO(rf.dateISO);
    setMethod(rf.method);
    setMobileProvider(rf.mobileProvider || 'bKash');
    setNote(rf.note || '');
    setEditReason('');
    setError('');
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = Number(fromBnDigits(amount).replace(/[^\d.]/g, ''));
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('সঠিক রিফান্ড পরিমাণ লিখুন।');
      return;
    }

    if (editingRefund) {
      const run = () => {
        onUpdateRefund(
          editingRefund.id,
          {
            amount: Math.round(parsedAmount),
            dateISO: dateISO || getTodayISO(),
            reason,
            method,
            mobileProvider: method === 'mobile_banking' ? mobileProvider : undefined,
            note: note.trim() || undefined,
          },
          editReason.trim()
        );
        setFormOpen(false);
      };
      if (onRequireTxPin) onRequireTxPin('রিফান্ড সংশোধন নিশ্চিত করুন', run);
      else run();
    } else {
      if (!studentId) {
        setError('শিক্ষার্থী নির্বাচন করুন।');
        return;
      }
      const st = data.students.find((s) => s.id === studentId);
      const run = () => {
        onAddRefund({
          studentId,
          studentNameSnapshot: st?.name,
          amount: Math.round(parsedAmount),
          dateISO: dateISO || getTodayISO(),
          reason,
          relatedPaymentId: relatedPaymentId || undefined,
          method,
          mobileProvider: method === 'mobile_banking' ? mobileProvider : undefined,
          note: note.trim() || undefined,
        });
        setFormOpen(false);
      };
      if (onRequireTxPin) onRequireTxPin('রিফান্ড নিশ্চিত করুন', run);
      else run();
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#DCE6E1] bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-[15px] font-bold text-[#11221B]">রিফান্ড (টাকা ফেরত) ব্যবস্থাপনা</h3>
            <p className="text-[12px] text-[#687E76]">
              রিফান্ড করলে স্বয়ংক্রিয়ভাবে নিট মুনাফা ও বর্তমান ব্যালেন্স সমন্বয় হয়
            </p>
          </div>
          <button
            type="button"
            onClick={openAdd}
            disabled={data.students.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#B45309] px-3.5 py-2 text-[12px] font-semibold text-white hover:bg-[#92400E] disabled:opacity-50"
          >
            <Plus size={15} />
            রিফান্ড যোগ করুন
          </button>
        </div>

        <div className="mt-3.5 grid grid-cols-3 gap-2.5">
          <div className="rounded-xl border border-[#DCE6E1] bg-[#FEF3C7]/60 p-3">
            <p className="text-[11px] font-semibold text-[#B45309]">মোট রিফান্ড</p>
            <p className="mt-1 text-[16px] font-extrabold text-[#B45309] tabular-nums">
              {formatCurrency(summary.totalRefunds)}
            </p>
          </div>
          <div className="rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] p-3">
            <p className="text-[11px] font-semibold text-[#687E76]">এই মাসে রিফান্ড</p>
            <p className="mt-1 text-[16px] font-extrabold text-[#11221B] tabular-nums">
              {formatCurrency(summary.monthlyRefund)}
            </p>
          </div>
          <div className="rounded-xl border border-[#DCE6E1] bg-[#E3F2EC]/60 p-3">
            <p className="text-[11px] font-semibold text-[#0F6B50]">বর্তমান ব্যালেন্স</p>
            <p className="mt-1 text-[16px] font-extrabold text-[#0F6B50] tabular-nums">
              {formatCurrency(summary.netBalance)}
            </p>
          </div>
        </div>
      </div>

      {/* Refund list */}
      <div className="rounded-2xl border border-[#DCE6E1] bg-white overflow-hidden">
        <div className="border-b border-[#DCE6E1] px-4 py-3">
          <h4 className="text-[14px] font-bold text-[#11221B]">
            রিফান্ড তালিকা ({toBnDigits(refunds.length)})
          </h4>
        </div>
        {refunds.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <RotateCcw size={26} className="mx-auto text-[#687E76]/60" />
            <p className="mt-2 text-[14px] font-semibold text-[#11221B]">কোনো রিফান্ড রেকর্ড নেই</p>
            <p className="mt-1 text-[12px] text-[#687E76]">
              অতিরিক্ত জমা, ভর্তি বাতিল বা ভুল পেমেন্ট ফেরত দিলে এখানে যোগ করুন।
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#DCE6E1]">
            {refunds.map((rf) => {
              const voided = !isActiveRecord(rf);
              return (
                <div
                  key={rf.id}
                  className={`flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between ${
                    voided ? 'bg-[#F4F7F5]/70 opacity-75' : ''
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[14px] font-bold text-[#11221B]">
                        {rf.studentNameSnapshot}
                      </span>
                      <span className="rounded-md bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-bold text-[#B45309]">
                        {rf.reason}
                      </span>
                      {voided && (
                        <span className="rounded-md bg-[#E5E7EB] px-1.5 py-0.5 text-[10px] font-bold text-[#4B5563]">
                          বাতিল (Void)
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[12px] text-[#687E76]">
                      {rf.dateLabel} · {getShortMethodBn(rf.method, rf.mobileProvider)}
                      {rf.note ? ` · ${rf.note}` : ''}
                    </p>
                    {voided && rf.voidReason && (
                      <p className="text-[11px] text-[#B91C1C]">কারণ: {rf.voidReason}</p>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-3 sm:justify-end">
                    <span
                      className={`text-[15px] font-extrabold tabular-nums ${
                        voided ? 'line-through text-[#687E76]' : 'text-[#B45309]'
                      }`}
                    >
                      − {formatCurrency(rf.amount)}
                    </span>
                    {!voided && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(rf)}
                          className="rounded-lg border border-[#DCE6E1] p-1.5 text-[#0F6B50] hover:bg-[#E3F2EC]"
                          title="সম্পাদনা"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setVoidTarget(rf)}
                          className="rounded-lg border border-[#DCE6E1] p-1.5 text-[#B91C1C] hover:bg-[#FEE2E2]"
                          title="বাতিল (Void)"
                        >
                          <Ban size={14} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
          onClick={() => setFormOpen(false)}
        >
          <div
            className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border border-[#DCE6E1] bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#DCE6E1]">
              <h3 className="text-[16px] font-bold text-[#11221B]">
                {editingRefund ? 'রিফান্ড সংশোধন' : 'নতুন রিফান্ড রেকর্ড'}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-1.5 text-[#687E76] hover:bg-[#F4F7F5]"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              {error && (
                <div className="rounded-xl bg-[#FEE2E2] px-3 py-2 text-[12px] font-semibold text-[#B91C1C]">
                  {error}
                </div>
              )}

              {!editingRefund && (
                <>
                  <div>
                    <label className="mb-1 block text-[12px] font-semibold text-[#11221B]">
                      শিক্ষার্থী নির্বাচন করুন *
                    </label>
                    <select
                      value={studentId}
                      onChange={(e) => {
                        setStudentId(e.target.value);
                        setRelatedPaymentId('');
                      }}
                      className="w-full rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] px-3 py-2.5 text-[13px] text-[#11221B] outline-none focus:border-[#0F6B50] focus:bg-white"
                    >
                      {data.students.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.name} ({st.className})
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedRefundStudent && selectedCreditBalance > 0 && (
                    <div className="rounded-xl bg-[#E3F2EC] border border-[#0F6B50]/20 px-3 py-2 flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#0B533E]">
                        উপলব্ধ ক্রেডিট ব্যালেন্স: {formatCurrency(selectedCreditBalance)}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setReason('অতিরিক্ত জমা');
                          setAmount(String(selectedCreditBalance));
                        }}
                        className="px-2 py-1 rounded-lg bg-[#0F6B50] text-white text-[10px] font-bold cursor-pointer"
                      >
                        ব্যবহার করুন
                      </button>
                    </div>
                  )}

                  {studentPayments.length > 0 && (
                    <div>
                      <label className="mb-1 block text-[12px] font-semibold text-[#11221B]">
                        সংশ্লিষ্ট পেমেন্ট (ঐচ্ছিক)
                      </label>
                      <select
                        value={relatedPaymentId}
                        onChange={(e) => setRelatedPaymentId(e.target.value)}
                        className="w-full rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] px-3 py-2.5 text-[13px] text-[#11221B] outline-none focus:border-[#0F6B50] focus:bg-white"
                      >
                        <option value="">নির্বাচন করুন (ঐচ্ছিক)</option>
                        {studentPayments.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.receiptNo} · {formatCurrency(p.amount)} · {p.dateLabel}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-[#11221B]">
                    রিফান্ডের পরিমাণ (৳) *
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="যেমন: 500"
                    className="w-full rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] px-3 py-2.5 text-[13px] font-semibold text-[#11221B] outline-none focus:border-[#0F6B50] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-[#11221B]">
                    তারিখ
                  </label>
                  <input
                    type="date"
                    value={dateISO}
                    onChange={(e) => setDateISO(e.target.value)}
                    className="w-full rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] px-3 py-2.5 text-[13px] text-[#11221B] outline-none focus:border-[#0F6B50] focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-[#11221B]">
                    কারণ
                  </label>
                  <select
                    value={reason}
                    onChange={(e) => setReason(e.target.value as RefundReason)}
                    className="w-full rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] px-3 py-2.5 text-[13px] text-[#11221B] outline-none focus:border-[#0F6B50] focus:bg-white"
                  >
                    {REFUND_REASONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-[#11221B]">
                    মাধ্যম
                  </label>
                  <select
                    value={method}
                    onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                    className="w-full rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] px-3 py-2.5 text-[13px] text-[#11221B] outline-none focus:border-[#0F6B50] focus:bg-white"
                  >
                    <option value="cash">Cash (নগদ)</option>
                    <option value="mobile_banking">Mobile Banking</option>
                  </select>
                </div>
              </div>

              {method === 'mobile_banking' && (
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-[#11221B]">
                    প্রোভাইডার
                  </label>
                  <select
                    value={mobileProvider}
                    onChange={(e) => setMobileProvider(e.target.value as MobileProvider)}
                    className="w-full rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] px-3 py-2.5 text-[13px] text-[#11221B] outline-none focus:border-[#0F6B50] focus:bg-white"
                  >
                    {MOBILE_PROVIDERS.map((mp) => (
                      <option key={mp.id} value={mp.id}>
                        {mp.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="mb-1 block text-[12px] font-semibold text-[#11221B]">
                  নোট (ঐচ্ছিক)
                </label>
                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="রিফান্ড সংক্রান্ত বিবরণ..."
                  className="w-full rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] px-3 py-2 text-[13px] text-[#11221B] outline-none focus:border-[#0F6B50] focus:bg-white"
                />
              </div>

              {editingRefund && (
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-[#11221B]">
                    সংশোধনের কারণ (ঐচ্ছিক)
                  </label>
                  <input
                    type="text"
                    value={editReason}
                    onChange={(e) => setEditReason(e.target.value)}
                    className="w-full rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] px-3 py-2 text-[13px] text-[#11221B] outline-none focus:border-[#0F6B50] focus:bg-white"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-xl border border-[#DCE6E1] px-4 py-2.5 text-[13px] font-semibold text-[#11221B]"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#B45309] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[#92400E]"
                >
                  {editingRefund ? 'সংশোধন সংরক্ষণ' : 'রিফান্ড সংরক্ষণ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <VoidReasonDialog
        open={Boolean(voidTarget)}
        title="রিফান্ড বাতিল (Void)"
        description={`${voidTarget?.studentNameSnapshot || ''}-এর রিফান্ড (${formatCurrency(voidTarget?.amount || 0)}) বাতিল করলে ব্যালেন্সে টাকাটি পুনরায় সমন্বয় হবে।`}
        onCancel={() => setVoidTarget(null)}
        onConfirm={(r) => {
          const target = voidTarget;
          setVoidTarget(null);
          if (!target) return;
          const run = () => onVoidRefund(target.id, r);
          if (onRequireTxPin) onRequireTxPin('রিফান্ড বাতিল (Void)', run);
          else run();
        }}
      />
    </div>
  );
};
