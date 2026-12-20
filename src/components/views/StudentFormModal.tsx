import { Check, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  FEE_REFERENCE_AMOUNTS,
  buildMonthKeyOptions,
  getCurrentMonthKey,
} from '../../data/coachingData';
import type {
  Batch,
  CoachingClass,
  FeeDiscount,
  Student,
  StudentBatchEnrollment,
} from '../../types';
import {
  formatCurrency,
  getStudentEnrollments,
  getTodayISO,
  isBatchActive,
} from '../../utils/coachingLogic';
import { computeDiscountAmount } from '../../utils/advancedLogic';

export interface StudentFormValues {
  name: string;
  nameEn?: string;
  classId: string;
  className: string;
  academicYear?: number;
  batchId: string;
  batchEnrollments: StudentBatchEnrollment[];
  monthlyFee: number;
  feeDiscount?: FeeDiscount;
  autoCreditAdjust?: boolean;
  previousDue: number;
  paymentDueDay?: number;
  joinedDate: string;
  fatherName?: string;
  studentPhone?: string;
  guardianName: string;
  guardianRelation: string;
  phone: string;
  address?: string;
  effectiveFromMonthKey?: string;
  feeChangeReason?: string;
}

interface StudentFormModalProps {
  classes: CoachingClass[];
  batches: Batch[];
  initialStudent?: Student;
  onSave: (values: StudentFormValues) => void;
  onClose: () => void;
}

export function StudentFormModal({
  classes,
  batches,
  initialStudent,
  onSave,
  onClose,
}: StudentFormModalProps) {
  const initialEnrollments = useMemo(
    () => (initialStudent ? getStudentEnrollments(initialStudent) : []),
    [initialStudent]
  );
  const initialEnrolledIds = useMemo(
    () => new Set(initialEnrollments.map((e) => e.batchId)),
    [initialEnrollments]
  );

  // Show all active batches, plus any already-enrolled closed batch when editing
  const selectableBatches = useMemo(
    () => batches.filter((b) => isBatchActive(b) || initialEnrolledIds.has(b.id)),
    [batches, initialEnrolledIds]
  );

  const currentMonthKey = getCurrentMonthKey();
  const monthOptions = useMemo(
    () => buildMonthKeyOptions(currentMonthKey, 6, 6),
    [currentMonthKey]
  );

  const [name, setName] = useState(initialStudent?.name || '');
  const [nameEn, setNameEn] = useState(initialStudent?.nameEn || '');
  const [academicYear, setAcademicYear] = useState(
    String(initialStudent?.academicYear || new Date().getFullYear())
  );
  const [joinedDate, setJoinedDate] = useState(
    initialStudent?.joinedDate || getTodayISO()
  );

  // Map of batchId -> fee string for every currently selected batch
  const [selectedBatchFees, setSelectedBatchFees] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    if (initialStudent) {
      for (const e of initialEnrollments) {
        map[e.batchId] = String(e.monthlyFee);
      }
    } else {
      const firstActive = batches.find(isBatchActive);
      if (firstActive) {
        map[firstActive.id] = String(firstActive.monthlyFee);
      }
    }
    return map;
  });

  // Fee Discount (optional fixed or percentage)
  const [discountType, setDiscountType] = useState<'none' | 'fixed' | 'percent'>(
    initialStudent?.feeDiscount && initialStudent.feeDiscount.value > 0
      ? initialStudent.feeDiscount.type
      : 'none'
  );
  const [discountValue, setDiscountValue] = useState(
    initialStudent?.feeDiscount?.value ? String(initialStudent.feeDiscount.value) : ''
  );
  const [discountEffectiveMonth, setDiscountEffectiveMonth] = useState(
    initialStudent?.feeDiscount?.effectiveFromMonthKey || currentMonthKey
  );
  const [discountNote, setDiscountNote] = useState(initialStudent?.feeDiscount?.note || '');

  // Effective month for fee change when editing existing student
  const [effectiveFromMonthKey, setEffectiveFromMonthKey] = useState(currentMonthKey);
  const [feeChangeReason, setFeeChangeReason] = useState('');
  const [autoCreditAdjust, setAutoCreditAdjust] = useState(
    initialStudent ? initialStudent.autoCreditAdjust !== false : true
  );

  const [previousDue, setPreviousDue] = useState(
    String(initialStudent?.previousDue ?? 0)
  );
  const [paymentDueDay, setPaymentDueDay] = useState(
    initialStudent?.paymentDueDay ? String(initialStudent.paymentDueDay) : ''
  );
  const [fatherName, setFatherName] = useState(
    initialStudent?.fatherName || initialStudent?.guardianName || ''
  );
  const [guardianRelation, setGuardianRelation] = useState(
    initialStudent?.guardianRelation || 'বাবা'
  );
  const [phone, setPhone] = useState(initialStudent?.phone || '');
  const [studentPhone, setStudentPhone] = useState(initialStudent?.studentPhone || '');
  const [address, setAddress] = useState(initialStudent?.address || '');
  const [error, setError] = useState<string | null>(null);

  const selectedBatchIds = Object.keys(selectedBatchFees);
  const totalMonthlyFee = selectedBatchIds.reduce((sum, id) => {
    const val = Number(selectedBatchFees[id]);
    return sum + (Number.isFinite(val) && val > 0 ? Math.round(val) : 0);
  }, 0);
  const previewDiscountObj: FeeDiscount | undefined =
    discountType !== 'none' && Number(discountValue) > 0
      ? {
          type: discountType,
          value: Number(discountValue),
          effectiveFromMonthKey: discountEffectiveMonth,
          note: discountNote.trim() || undefined,
        }
      : undefined;
  const previewDiscountAmt = computeDiscountAmount(totalMonthlyFee, previewDiscountObj);
  const netMonthlyFee = Math.max(0, totalMonthlyFee - previewDiscountAmt);
  const feeChangedFromInitial =
    Boolean(initialStudent) && totalMonthlyFee !== initialStudent?.monthlyFee;

  const toggleBatch = (batch: Batch) => {
    setSelectedBatchFees((prev) => {
      if (batch.id in prev) {
        const next = { ...prev };
        delete next[batch.id];
        return next;
      }
      return {
        ...prev,
        [batch.id]: String(batch.monthlyFee),
      };
    });
  };

  const updateBatchFee = (batchId: string, feeStr: string) => {
    setSelectedBatchFees((prev) => ({
      ...prev,
      [batchId]: feeStr,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('শিক্ষার্থীর নাম লিখুন।');
      return;
    }
    if (selectedBatchIds.length === 0) {
      setError('অন্তত একটি ব্যাচ নির্বাচন করুন। ব্যাচ না থাকলে "ব্যাচ" ট্যাব থেকে আগে ব্যাচ তৈরি করুন।');
      return;
    }

    const enrollments: StudentBatchEnrollment[] = [];
    for (const id of selectedBatchIds) {
      const feeNum = Number(selectedBatchFees[id]);
      if (!Number.isFinite(feeNum) || feeNum <= 0) {
        const bName = batches.find((b) => b.id === id)?.name || 'নির্বাচিত ব্যাচ';
        setError(`"${bName}" ব্যাচের জন্য সঠিক মাসিক বেতনের পরিমাণ লিখুন।`);
        return;
      }
      enrollments.push({
        batchId: id,
        monthlyFee: Math.round(feeNum),
        joinedDate:
          initialEnrollments.find((item) => item.batchId === id)?.joinedDate ||
          joinedDate ||
          getTodayISO(),
      });
    }

    const dueNum = Number(previousDue || 0);
    if (!Number.isFinite(dueNum) || dueNum < 0) {
      setError('পূর্বের বকেয়া ঋণাত্মক হতে পারবে না।');
      return;
    }
    if (!phone.trim() || phone.trim().length < 8) {
      setError('সঠিক মোবাইল নম্বর লিখুন।');
      return;
    }

    const primaryBatch = batches.find((b) => b.id === enrollments[0].batchId);
    const chosenClass =
      classes.find((c) => c.id === primaryBatch?.classId) ||
      classes.find((c) => c.id === initialStudent?.classId);
    const cleanFather = fatherName.trim();

    const parsedYear = Number(academicYear);
    const resolvedDiscount: FeeDiscount | undefined =
      discountType !== 'none' && Number.isFinite(Number(discountValue)) && Number(discountValue) > 0
        ? {
            type: discountType,
            value:
              discountType === 'percent'
                ? Math.min(100, Math.max(0, Number(discountValue)))
                : Math.max(0, Math.round(Number(discountValue))),
            effectiveFromMonthKey: discountEffectiveMonth || currentMonthKey,
            note: discountNote.trim() || undefined,
          }
        : undefined;

    setError(null);
    onSave({
      name: name.trim(),
      nameEn: nameEn.trim() || undefined,
      classId: chosenClass?.id || primaryBatch?.classId || '',
      className: chosenClass?.name || primaryBatch?.className || 'সাধারণ শ্রেণি',
      academicYear:
        Number.isFinite(parsedYear) && parsedYear >= 2000 && parsedYear <= 2100
          ? Math.round(parsedYear)
          : new Date().getFullYear(),
      batchId: enrollments[0].batchId,
      batchEnrollments: enrollments,
      monthlyFee: enrollments.reduce((sum, item) => sum + item.monthlyFee, 0),
      feeDiscount: resolvedDiscount,
      autoCreditAdjust,
      previousDue: Math.round(dueNum),
      paymentDueDay:
        paymentDueDay.trim() && Number.isFinite(Number(paymentDueDay))
          ? Math.min(31, Math.max(1, Math.round(Number(paymentDueDay))))
          : undefined,
      joinedDate: joinedDate || getTodayISO(),
      fatherName: cleanFather || undefined,
      guardianName: cleanFather,
      guardianRelation: guardianRelation.trim() || 'বাবা',
      phone: phone.trim(),
      studentPhone: studentPhone.trim() || undefined,
      address: address.trim() || undefined,
      effectiveFromMonthKey: feeChangedFromInitial ? effectiveFromMonthKey : undefined,
      feeChangeReason: feeChangedFromInitial ? feeChangeReason.trim() || undefined : undefined,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#11221B]/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-form-title"
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        className="w-full sm:max-w-lg max-h-[90dvh] flex flex-col bg-white rounded-t-3xl sm:rounded-2xl border border-[#DCE6E1] shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-[#EAF2EE] flex items-center justify-between shrink-0">
          <h2 id="student-form-title" className="text-base font-bold text-[#11221B]">
            {initialStudent ? 'শিক্ষার্থীর তথ্য সম্পাদনা' : 'নতুন শিক্ষার্থী ভর্তি'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#687E76] hover:bg-[#EAF2EE] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3.5 overflow-y-auto flex-1">
          {error && (
            <p
              role="alert"
              className="px-3.5 py-2.5 rounded-xl bg-[#FEECEC] text-[#B91C1C] text-xs font-semibold"
            >
              {error}
            </p>
          )}

          {/* Name, English Name, Admission Date & Academic Year */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2 space-y-1">
              <label htmlFor="st-name" className="text-xs font-semibold text-[#445C53]">
                শিক্ষার্থীর নাম *
              </label>
              <input
                id="st-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="যেমন: তানজিম রহমান"
                className="w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm text-[#11221B] outline-none focus:border-[#0F6B50]"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="st-joined" className="text-xs font-semibold text-[#445C53]">
                ভর্তির তারিখ
              </label>
              <input
                id="st-joined"
                type="date"
                value={joinedDate}
                onChange={(e) => setJoinedDate(e.target.value)}
                className="w-full px-2.5 py-2.5 rounded-xl border border-[#DCE6E1] text-xs font-mono text-[#11221B] outline-none focus:border-[#0F6B50]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2 space-y-1">
              <label htmlFor="st-name-en" className="text-xs font-semibold text-[#445C53]">
                ইংরেজি নাম (ঐচ্ছিক — দ্রুত সার্চের জন্য)
              </label>
              <input
                id="st-name-en"
                type="text"
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                placeholder="e.g. Tanjim Rahman"
                className="w-full px-3 py-2 rounded-xl border border-[#DCE6E1] text-xs text-[#11221B] outline-none focus:border-[#0F6B50]"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="st-year" className="text-xs font-semibold text-[#445C53]">
                শিক্ষাবর্ষ
              </label>
              <input
                id="st-year"
                type="number"
                inputMode="numeric"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl border border-[#DCE6E1] text-xs font-mono font-semibold text-[#11221B] outline-none focus:border-[#0F6B50]"
              />
            </div>
          </div>

          {/* Multi-batch Selection with Per-Batch Monthly Fee */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#445C53]">
                ব্যাচ নির্বাচন ও মাসিক বেতন *
              </span>
              <span className="text-[11px] text-[#0F6B50] font-semibold">
                একাধিক ব্যাচ যোগ করা যাবে
              </span>
            </div>

            {selectableBatches.length === 0 ? (
              <div className="p-3.5 rounded-xl bg-[#FEF3E2] border border-[#B45309]/20 text-xs text-[#92400E] font-medium">
                কোনো চালু ব্যাচ পাওয়া যায়নি। শিক্ষার্থী ভর্তির আগে <strong>ব্যাচ</strong> ট্যাব থেকে অন্তত একটি ব্যাচ তৈরি বা চালু করুন।
              </div>
            ) : (
              <div className="space-y-2 max-h-[220px] overflow-y-auto pr-0.5">
                {selectableBatches.map((batch) => {
                  const isSelected = batch.id in selectedBatchFees;
                  const closed = !isBatchActive(batch);
                  return (
                    <div
                      key={batch.id}
                      className={`p-3 rounded-xl border transition-colors ${
                        isSelected
                          ? 'bg-[#F0F8F4] border-[#0F6B50]'
                          : 'bg-white border-[#DCE6E1] hover:border-[#0F6B50]/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2.5">
                        <button
                          type="button"
                          onClick={() => toggleBatch(batch)}
                          aria-pressed={isSelected}
                          className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <span
                            className={`w-5 h-5 rounded-md flex items-center justify-center border shrink-0 transition-colors ${
                              isSelected
                                ? 'bg-[#0F6B50] border-[#0F6B50] text-white'
                                : 'bg-white border-[#B9CCC4]'
                            }`}
                          >
                            {isSelected && <Check className="w-3.5 h-3.5" />}
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[#11221B] truncate">
                              {batch.name}
                              {closed && (
                                <span className="ml-1.5 text-[10px] font-semibold text-[#687E76]">
                                  (বন্ধ)
                                </span>
                              )}
                            </p>
                            <p className="text-[11px] text-[#687E76] truncate">
                              {batch.className} · {batch.time || 'নির্ধারিত সময়'}
                            </p>
                          </div>
                        </button>

                        {!isSelected ? (
                          <span className="text-xs font-mono font-semibold text-[#687E76] shrink-0">
                            {formatCurrency(batch.monthlyFee)}
                          </span>
                        ) : (
                          <div className="flex flex-col items-end gap-1 shrink-0">
                            <div className="flex items-center gap-1">
                              <label
                                htmlFor={`batch-fee-${batch.id}`}
                                className="text-[11px] font-semibold text-[#0B533E]"
                              >
                                ৳
                              </label>
                              <input
                                id={`batch-fee-${batch.id}`}
                                type="number"
                                inputMode="numeric"
                                aria-label={`${batch.name} ব্যাচের মাসিক বেতন`}
                                value={selectedBatchFees[batch.id]}
                                onChange={(e) => updateBatchFee(batch.id, e.target.value)}
                                className="w-24 px-2 py-1.5 rounded-lg border border-[#0F6B50]/40 bg-white text-sm font-mono font-bold text-[#11221B] text-right outline-none focus:border-[#0F6B50]"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                      {isSelected && (
                        <div className="flex flex-wrap gap-1 mt-2 pt-2 border-t border-[#DCE6E1]/70">
                          {FEE_REFERENCE_AMOUNTS.slice(0, 8).map((amt) => (
                            <button
                              key={amt}
                              type="button"
                              onClick={() => updateBatchFee(batch.id, String(amt))}
                              className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold cursor-pointer border ${
                                Number(selectedBatchFees[batch.id]) === amt
                                  ? 'bg-[#0F6B50] border-[#0F6B50] text-white'
                                  : 'bg-white border-[#DCE6E1] text-[#445C53]'
                              }`}
                            >
                              {amt}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {selectedBatchIds.length > 0 && (
              <div className="px-3.5 py-2.5 rounded-xl bg-[#E3F2EC] border border-[#0F6B50]/15 flex items-center justify-between gap-2 text-xs">
                <span className="text-[#0B533E] font-semibold">
                  মোট মাসিক বেতন ({selectedBatchIds.length}টি ব্যাচ)
                  {previewDiscountAmt > 0 && ` · ছাড় −${formatCurrency(previewDiscountAmt)}`}
                </span>
                <span className="text-sm font-bold font-mono tabular-nums text-[#0B533E]">
                  {formatCurrency(netMonthlyFee)}
                </span>
              </div>
            )}

            {/* Effective Month when editing existing student's monthly fee */}
            {feeChangedFromInitial && (
              <div className="p-3 rounded-xl bg-[#FEF3E2] border border-[#B45309]/25 space-y-2">
                <p className="text-[11px] font-bold text-[#92400E]">
                  বেতন পরিবর্তন কোন মাস থেকে কার্যকর হবে? (পূর্বের মাসের হিসাব বদলাবে না)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <select
                    aria-label="কার্যকর মাস"
                    value={effectiveFromMonthKey}
                    onChange={(e) => setEffectiveFromMonthKey(e.target.value)}
                    className="px-2.5 py-2 rounded-lg border border-[#DCE6E1] bg-white text-xs font-semibold text-[#11221B] outline-none focus:border-[#0F6B50]"
                  >
                    {monthOptions.map((m) => (
                      <option key={m.key} value={m.key}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={feeChangeReason}
                    onChange={(e) => setFeeChangeReason(e.target.value)}
                    placeholder="কারণ (ঐচ্ছিক)"
                    className="px-2.5 py-2 rounded-lg border border-[#DCE6E1] bg-white text-xs text-[#11221B] outline-none focus:border-[#0F6B50]"
                  />
                </div>
              </div>
            )}

            {/* Fee Discount Section */}
            <div className="p-3 rounded-xl bg-[#F4F7F5] border border-[#DCE6E1] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#11221B]">ফি ছাড় (Discount — ঐচ্ছিক)</span>
                <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#445C53] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoCreditAdjust}
                    onChange={(e) => setAutoCreditAdjust(e.target.checked)}
                    className="accent-[#0F6B50]"
                  />
                  স্বয়ংক্রিয় ক্রেডিট সমন্বয়
                </label>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'none', label: 'ছাড় নেই' },
                    { id: 'fixed', label: 'টাকা (৳)' },
                    { id: 'percent', label: 'শতাংশ (%)' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setDiscountType(opt.id);
                      if (opt.id === 'none') setDiscountValue('');
                    }}
                    className={`min-h-[34px] rounded-lg text-[11px] font-bold border cursor-pointer ${
                      discountType === opt.id
                        ? 'bg-[#0F6B50] border-[#0F6B50] text-white'
                        : 'bg-white border-[#DCE6E1] text-[#445C53]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {discountType !== 'none' && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={discountType === 'percent' ? 100 : undefined}
                    value={discountValue}
                    onChange={(e) => setDiscountValue(e.target.value)}
                    placeholder={discountType === 'percent' ? 'যেমন: 20' : 'যেমন: 200'}
                    aria-label="ছাড়ের পরিমাণ"
                    className="px-2.5 py-2 rounded-lg border border-[#DCE6E1] bg-white text-xs font-mono font-bold text-[#11221B] outline-none focus:border-[#0F6B50]"
                  />
                  <select
                    aria-label="ছাড় কার্যকর মাস"
                    value={discountEffectiveMonth}
                    onChange={(e) => setDiscountEffectiveMonth(e.target.value)}
                    className="px-2 py-2 rounded-lg border border-[#DCE6E1] bg-white text-[11px] font-semibold text-[#11221B] outline-none focus:border-[#0F6B50]"
                  >
                    {monthOptions.map((m) => (
                      <option key={m.key} value={m.key}>
                        {m.label} থেকে
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={discountNote}
                    onChange={(e) => setDiscountNote(e.target.value)}
                    placeholder="মন্তব্য (যেমন: ভাই-বোন)"
                    className="col-span-2 sm:col-span-1 px-2.5 py-2 rounded-lg border border-[#DCE6E1] bg-white text-xs text-[#11221B] outline-none focus:border-[#0F6B50]"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Previous Due & Monthly Payment Due Day */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="st-due" className="text-xs font-semibold text-[#445C53]">
                পূর্বের বকেয়া (৳)
              </label>
              <input
                id="st-due"
                type="number"
                inputMode="numeric"
                value={previousDue}
                onChange={(e) => setPreviousDue(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm font-mono font-semibold text-[#11221B] outline-none focus:border-[#0F6B50]"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="st-dueday" className="text-xs font-semibold text-[#445C53]">
                বেতনের তারিখ (১–৩১, ঐচ্ছিক)
              </label>
              <input
                id="st-dueday"
                type="number"
                inputMode="numeric"
                min={1}
                max={31}
                value={paymentDueDay}
                onChange={(e) => setPaymentDueDay(e.target.value)}
                placeholder="যেমন: 10"
                className="w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm font-mono font-semibold text-[#11221B] outline-none focus:border-[#0F6B50]"
              />
            </div>
          </div>

          {/* Optional Father / Guardian Name & Relation */}
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2 space-y-1">
              <label htmlFor="st-guardian" className="text-xs font-semibold text-[#445C53]">
                পিতার / অভিভাবকের নাম (ঐচ্ছিক)
              </label>
              <input
                id="st-guardian"
                type="text"
                value={fatherName}
                onChange={(e) => setFatherName(e.target.value)}
                placeholder="যেমন: মো. করিম"
                className="w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm text-[#11221B] outline-none focus:border-[#0F6B50]"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="st-rel" className="text-xs font-semibold text-[#445C53]">
                সম্পর্ক
              </label>
              <select
                id="st-rel"
                value={guardianRelation}
                onChange={(e) => setGuardianRelation(e.target.value)}
                className="w-full px-2.5 py-2.5 rounded-xl border border-[#DCE6E1] text-sm text-[#11221B] bg-white outline-none focus:border-[#0F6B50]"
              >
                <option value="বাবা">বাবা</option>
                <option value="মা">মা</option>
                <option value="অভিভাবক">অন্যান্য</option>
              </select>
            </div>
          </div>

          {/* Mobile numbers */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="st-phone" className="text-xs font-semibold text-[#445C53]">
                মোবাইল নম্বর *
              </label>
              <input
                id="st-phone"
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="017XXXXXXXX"
                className="w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm font-mono text-[#11221B] outline-none focus:border-[#0F6B50]"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="st-sphone" className="text-xs font-semibold text-[#445C53]">
                বিকল্প মোবাইল (ঐচ্ছিক)
              </label>
              <input
                id="st-sphone"
                type="tel"
                inputMode="tel"
                value={studentPhone}
                onChange={(e) => setStudentPhone(e.target.value)}
                placeholder="017XXXXXXXX"
                className="w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm font-mono text-[#11221B] outline-none focus:border-[#0F6B50]"
              />
            </div>
          </div>

          {/* Optional Address */}
          <div className="space-y-1">
            <label htmlFor="st-addr" className="text-xs font-semibold text-[#445C53]">
              ঠিকানা (ঐচ্ছিক)
            </label>
            <input
              id="st-addr"
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="এলাকা / গ্রাম"
              className="w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm text-[#11221B] outline-none focus:border-[#0F6B50]"
            />
          </div>
        </div>

        <div className="p-4 border-t border-[#EAF2EE] grid grid-cols-2 gap-2.5 shrink-0 bg-white">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[46px] rounded-xl text-sm font-semibold bg-[#EAF2EE] text-[#11221B] hover:bg-[#DCE6E1] transition-colors cursor-pointer"
          >
            বাতিল
          </button>
          <button
            type="submit"
            className="min-h-[46px] rounded-xl text-sm font-bold bg-[#0F6B50] text-white hover:bg-[#0B533E] transition-colors cursor-pointer"
          >
            {initialStudent ? 'পরিবর্তন সংরক্ষণ' : 'শিক্ষার্থী যোগ করুন'}
          </button>
        </div>
      </form>
    </div>
  );
}
