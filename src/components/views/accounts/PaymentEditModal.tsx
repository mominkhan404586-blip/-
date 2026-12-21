import React, { useEffect, useState } from 'react';
import { Pencil, X } from 'lucide-react';
import {
  MOBILE_PROVIDERS,
  buildMonthKeyOptions,
  fromBnDigits,
  getCurrentMonthKey,
} from '../../../data/coachingData';
import type { MobileProvider, PaymentMethod, PaymentRecord } from '../../../types';
import { formatCurrency } from '../../../utils/coachingLogic';
import { formatDateDDMMYYYY, formatPaymentTimestampDisplay } from '../../../utils/dateSystem';

interface PaymentEditModalProps {
  open: boolean;
  payment: PaymentRecord | null;
  onClose: () => void;
  onSave: (
    paymentId: string,
    updates: {
      amount: number;
      dateISO: string;
      forMonthKey?: string;
      method: PaymentMethod;
      mobileProvider?: MobileProvider;
      transactionId?: string;
      note?: string;
    },
    reason: string
  ) => void;
}

export const PaymentEditModal: React.FC<PaymentEditModalProps> = ({
  open,
  payment,
  onClose,
  onSave,
}) => {
  const [amount, setAmount] = useState('');
  const [dateISO, setDateISO] = useState('');
  const [forMonthKey, setForMonthKey] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [mobileProvider, setMobileProvider] = useState<MobileProvider>('bKash');
  const [transactionId, setTransactionId] = useState('');
  const [note, setNote] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (payment && open) {
      setAmount(String(payment.amount));
      setDateISO(payment.dateISO);
      setForMonthKey(payment.forMonthKey || payment.dateISO.slice(0, 7) || getCurrentMonthKey());
      setMethod(payment.method);
      setMobileProvider(payment.mobileProvider || 'bKash');
      setTransactionId(payment.transactionId || '');
      setNote(payment.note || '');
      setReason('');
      setError('');
    }
  }, [payment, open]);

  if (!open || !payment) return null;

  const monthOptions = buildMonthKeyOptions(forMonthKey || getCurrentMonthKey(), 11, 4);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = Number(fromBnDigits(amount).replace(/[^\d.]/g, ''));
    if (!Number.isFinite(cleaned) || cleaned <= 0) {
      setError('সঠিক টাকার পরিমাণ লিখুন।');
      return;
    }
    if (!dateISO) {
      setError('তারিখ নির্বাচন করুন।');
      return;
    }
    onSave(
      payment.id,
      {
        amount: Math.round(cleaned),
        dateISO,
        forMonthKey: payment.feeType === 'tuition' ? forMonthKey : payment.forMonthKey,
        method,
        mobileProvider: method === 'mobile_banking' ? mobileProvider : undefined,
        transactionId: method === 'mobile_banking' ? transactionId.trim() || undefined : undefined,
        note: note.trim() || undefined,
      },
      reason.trim()
    );
  };

  return (
    <div
      className="fixed inset-0 z-[125] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl border border-[#DCE6E1]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#DCE6E1]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E3F2EC] text-[#0F6B50]">
              <Pencil size={17} />
            </div>
            <div>
              <h3 className="text-[16px] font-bold text-[#11221B]">পেমেন্ট সংশোধন</h3>
              <p className="text-[12px] text-[#687E76]">
                {payment.studentNameSnapshot} · {payment.receiptNo} (পূর্বের পরিমাণ: {formatCurrency(payment.amount)})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#687E76] hover:bg-[#F4F7F5]"
            aria-label="বন্ধ করুন"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          {error && (
            <div className="rounded-xl bg-[#FEE2E2] px-3 py-2 text-[12px] font-semibold text-[#B91C1C]">
              {error}
            </div>
          )}

          {(() => {
            const ts = formatPaymentTimestampDisplay(payment, 'bn', '12h');
            return (
              <div className="rounded-xl bg-[#F4F7F5] border border-[#DCE6E1] px-3 py-2 text-[11px] space-y-0.5 text-[#445C53]">
                <p>
                  <span className="font-bold text-[#11221B]">মূল রেকর্ড সময় (অপরিবর্তনীয়):</span>{' '}
                  <span className="font-mono">{ts.recordedText || ts.fullText}</span>
                  {payment.recordedTimeZone ? ` (${payment.recordedTimeZone})` : ''}
                </p>
                <p className="text-[10px] text-[#687E76]">
                  তারিখ পরিবর্তন করলে তা "ঐতিহাসিক সংশোধন" হিসেবে অডিট লগে সংরক্ষিত হবে; মূল এন্ট্রির সময় মুছবে না।
                </p>
              </div>
            );
          })()}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[12px] font-semibold text-[#11221B]">
                পরিমাণ (৳) *
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] px-3 py-2.5 text-[14px] font-semibold text-[#11221B] outline-none focus:border-[#0F6B50] focus:bg-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-semibold text-[#11221B]">
                তারিখ *
              </label>
              <input
                type="date"
                value={dateISO}
                onChange={(e) => setDateISO(e.target.value)}
                className="w-full rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] px-3 py-2.5 text-[13px] text-[#11221B] outline-none focus:border-[#0F6B50] focus:bg-white"
              />
            </div>
          </div>

          {payment.feeType === 'tuition' && (
            <div>
              <label className="mb-1 block text-[12px] font-semibold text-[#11221B]">
                কোন মাসের বেতন
              </label>
              <select
                value={forMonthKey}
                onChange={(e) => setForMonthKey(e.target.value)}
                className="w-full rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] px-3 py-2.5 text-[13px] text-[#11221B] outline-none focus:border-[#0F6B50] focus:bg-white"
              >
                {monthOptions.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="mb-1 block text-[12px] font-semibold text-[#11221B]">
              পেমেন্ট মাধ্যম
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMethod('cash')}
                className={`rounded-xl border px-3 py-2.5 text-[13px] font-semibold transition ${
                  method === 'cash'
                    ? 'border-[#0F6B50] bg-[#E3F2EC] text-[#0F6B50]'
                    : 'border-[#DCE6E1] bg-white text-[#687E76]'
                }`}
              >
                Cash (নগদ)
              </button>
              <button
                type="button"
                onClick={() => setMethod('mobile_banking')}
                className={`rounded-xl border px-3 py-2.5 text-[13px] font-semibold transition ${
                  method === 'mobile_banking'
                    ? 'border-[#0F6B50] bg-[#E3F2EC] text-[#0F6B50]'
                    : 'border-[#DCE6E1] bg-white text-[#687E76]'
                }`}
              >
                Mobile Banking
              </button>
            </div>
          </div>

          {method === 'mobile_banking' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-[#11221B]">
                  প্রোভাইডার
                </label>
                <select
                  value={mobileProvider}
                  onChange={(e) => setMobileProvider(e.target.value as MobileProvider)}
                  className="w-full rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] px-3 py-2 text-[13px] text-[#11221B] outline-none focus:border-[#0F6B50] focus:bg-white"
                >
                  {MOBILE_PROVIDERS.map((mp) => (
                    <option key={mp.id} value={mp.id}>
                      {mp.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-[#11221B]">
                  TrxID (ঐচ্ছিক)
                </label>
                <input
                  type="text"
                  value={transactionId}
                  onChange={(e) => setTransactionId(e.target.value)}
                  placeholder="রেফারেন্স"
                  className="w-full rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] px-3 py-2 text-[13px] text-[#11221B] outline-none focus:border-[#0F6B50] focus:bg-white"
                />
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-[12px] font-semibold text-[#11221B]">
              নোট (ঐচ্ছিক)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="অতিরিক্ত তথ্য..."
              className="w-full rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] px-3 py-2 text-[13px] text-[#11221B] outline-none focus:border-[#0F6B50] focus:bg-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-[12px] font-semibold text-[#11221B]">
              সংশোধনের কারণ (অডিট লগে সংরক্ষিত হবে)
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="যেমন: ভুল অঙ্ক সংশোধন / মাধ্যম পরিবর্তন"
              className="w-full rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] px-3 py-2 text-[13px] text-[#11221B] outline-none focus:border-[#0F6B50] focus:bg-white"
            />
          </div>

          {payment.correctionHistory && payment.correctionHistory.length > 0 && (
            <div className="rounded-xl border border-[#DCE6E1] bg-[#FBFDFC] p-2.5 space-y-1.5">
              <p className="text-[11px] font-bold text-[#11221B]">
                পূর্বের সংশোধন ইতিহাস ({payment.correctionHistory.length})
              </p>
              <div className="max-h-24 overflow-y-auto space-y-1 text-[10px] text-[#445C53]">
                {payment.correctionHistory.map((c) => (
                  <div key={c.id} className="border-t border-[#EAF2EE] pt-1 first:border-0 first:pt-0">
                    <span className="font-mono font-bold">
                      {formatCurrency(c.previousAmount)} → {formatCurrency(c.newAmount)}
                    </span>
                    {c.previousDateISO !== c.newDateISO && (
                      <span className="font-mono">
                        {' '}· {formatDateDDMMYYYY(c.previousDateISO)} → {formatDateDDMMYYYY(c.newDateISO)}
                      </span>
                    )}
                    {c.reason ? ` · ${c.reason}` : ''}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#DCE6E1] bg-white px-4 py-2.5 text-[13px] font-semibold text-[#11221B] hover:bg-[#F4F7F5]"
            >
              বাতিল
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#0F6B50] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[#0B533E]"
            >
              সংশোধন সংরক্ষণ
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
