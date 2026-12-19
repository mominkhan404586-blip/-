import { X } from 'lucide-react';
import { useState } from 'react';
import type { Batch, CoachingClass, Student } from '../../types';
import { getTodayISO } from '../../utils/coachingLogic';

interface StudentFormValues {
  name: string;
  classId: string;
  className: string;
  batchId: string;
  monthlyFee: number;
  previousDue: number;
  joinedDate: string;
  studentPhone?: string;
  guardianName: string;
  guardianRelation: string;
  phone: string;
  address?: string;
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
  const defaultBatch = initialStudent
    ? batches.find((b) => b.id === initialStudent.batchId) || batches[0]
    : batches[0];
  const defaultClass = initialStudent
    ? classes.find((c) => c.id === initialStudent.classId) || classes[0]
    : classes.find((c) => c.id === defaultBatch?.classId) || classes[0];

  const [name, setName] = useState(initialStudent?.name || '');
  const [classId, setClassId] = useState(defaultClass?.id || '');
  const [batchId, setBatchId] = useState(defaultBatch?.id || '');
  const [joinedDate, setJoinedDate] = useState(
    initialStudent?.joinedDate || getTodayISO()
  );
  const [monthlyFee, setMonthlyFee] = useState(
    String(initialStudent?.monthlyFee ?? defaultBatch?.monthlyFee ?? 1500)
  );
  const [previousDue, setPreviousDue] = useState(
    String(initialStudent?.previousDue ?? 0)
  );
  const [studentPhone, setStudentPhone] = useState(initialStudent?.studentPhone || '');
  const [guardianName, setGuardianName] = useState(initialStudent?.guardianName || '');
  const [guardianRelation, setGuardianRelation] = useState(
    initialStudent?.guardianRelation || 'বাবা'
  );
  const [phone, setPhone] = useState(initialStudent?.phone || '');
  const [address, setAddress] = useState(initialStudent?.address || '');
  const [error, setError] = useState<string | null>(null);

  const classBatches = batches.filter((b) => b.classId === classId);
  const availableBatches = classBatches.length > 0 ? classBatches : batches;

  const handleClassChange = (nextClassId: string) => {
    setClassId(nextClassId);
    const matching = batches.filter((b) => b.classId === nextClassId);
    if (matching.length > 0) {
      setBatchId(matching[0].id);
      if (!initialStudent) setMonthlyFee(String(matching[0].monthlyFee));
    }
  };

  const handleBatchChange = (nextBatchId: string) => {
    setBatchId(nextBatchId);
    const chosen = batches.find((b) => b.id === nextBatchId);
    if (chosen) {
      setClassId(chosen.classId);
      if (!initialStudent) {
        setMonthlyFee(String(chosen.monthlyFee));
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('শিক্ষার্থীর নাম লিখুন।');
      return;
    }
    if (!batchId) {
      setError('শিক্ষার্থী যোগ করার আগে "ব্যাচ" ট্যাব থেকে একটি ক্লাস ও ব্যাচ তৈরি করুন।');
      return;
    }
    const feeNum = Number(monthlyFee);
    if (!Number.isFinite(feeNum) || feeNum <= 0) {
      setError('সঠিক মাসিক বেতনের পরিমাণ লিখুন।');
      return;
    }
    const dueNum = Number(previousDue || 0);
    if (!Number.isFinite(dueNum) || dueNum < 0) {
      setError('পূর্বের বকেয়া ঋণাত্মক হতে পারবে না।');
      return;
    }
    if (!guardianName.trim()) {
      setError('অভিভাবকের নাম লিখুন।');
      return;
    }
    if (!phone.trim() || phone.trim().length < 8) {
      setError('সঠিক অভিভাবকের মোবাইল নম্বর লিখুন।');
      return;
    }

    const chosenClass = classes.find((c) => c.id === classId);
    const chosenBatch = batches.find((b) => b.id === batchId);

    setError(null);
    onSave({
      name: name.trim(),
      classId: chosenClass?.id || chosenBatch?.classId || classId,
      className: chosenClass?.name || chosenBatch?.className || 'সাধারণ শ্রেণি',
      batchId,
      monthlyFee: Math.round(feeNum),
      previousDue: Math.round(dueNum),
      joinedDate: joinedDate || getTodayISO(),
      studentPhone: studentPhone.trim() || undefined,
      guardianName: guardianName.trim(),
      guardianRelation: guardianRelation.trim() || 'বাবা',
      phone: phone.trim(),
      address: address.trim() || undefined,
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="st-class" className="text-xs font-semibold text-[#445C53]">
                ক্লাস নির্বাচন *
              </label>
              <select
                id="st-class"
                value={classId}
                onChange={(e) => handleClassChange(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm text-[#11221B] bg-white outline-none focus:border-[#0F6B50]"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="st-batch" className="text-xs font-semibold text-[#445C53]">
                ব্যাচ নির্বাচন *
              </label>
              <select
                id="st-batch"
                value={batchId}
                onChange={(e) => handleBatchChange(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm text-[#11221B] bg-white outline-none focus:border-[#0F6B50]"
              >
                {availableBatches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="st-fee" className="text-xs font-semibold text-[#445C53]">
                মাসিক বেতন (৳) *
              </label>
              <input
                id="st-fee"
                type="number"
                inputMode="numeric"
                value={monthlyFee}
                onChange={(e) => setMonthlyFee(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm font-mono font-semibold text-[#11221B] outline-none focus:border-[#0F6B50]"
              />
            </div>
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
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2 space-y-1">
              <label htmlFor="st-guardian" className="text-xs font-semibold text-[#445C53]">
                অভিভাবকের নাম *
              </label>
              <input
                id="st-guardian"
                type="text"
                value={guardianName}
                onChange={(e) => setGuardianName(e.target.value)}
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="st-phone" className="text-xs font-semibold text-[#445C53]">
                অভিভাবকের মোবাইল *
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
                শিক্ষার্থীর মোবাইল (ঐচ্ছিক)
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
