import React, { useMemo, useState } from 'react';
import { ArrowUpRight, GraduationCap, X } from 'lucide-react';
import { CLASS_LEVEL_PRESETS } from '../../../data/coachingData';
import type { AppData } from '../../../types';
import { formatCurrency, isStudentInBatch } from '../../../utils/coachingLogic';
import type { PromotionEntry } from '../../../utils/advancedLogic';

interface AcademicPromotionModalProps {
  open: boolean;
  data: AppData;
  initialBatchId?: string;
  onClose: () => void;
  onPromote: (payload: {
    fromYear: number;
    toYear: number;
    targetClassId?: string;
    targetClassName?: string;
    targetBatchId?: string;
    updateFeeToTargetBatch?: boolean;
    entries: PromotionEntry[];
  }) => void;
}

export const AcademicPromotionModal: React.FC<AcademicPromotionModalProps> = ({
  open,
  data,
  initialBatchId,
  onClose,
  onPromote,
}) => {
  const defaultYear = data.settings.currentAcademicYear || new Date().getFullYear();
  const [fromYear, setFromYear] = useState(defaultYear);
  const [toYear, setToYear] = useState(defaultYear + 1);
  const [sourceBatchId, setSourceBatchId] = useState(initialBatchId || data.batches[0]?.id || 'all');
  const [targetClassName, setTargetClassName] = useState(CLASS_LEVEL_PRESETS[9] || 'Class 10');
  const [targetBatchId, setTargetBatchId] = useState('');
  const [updateFeeToTargetBatch, setUpdateFeeToTargetBatch] = useState(true);
  const [outcomes, setOutcomes] = useState<Record<string, 'promoted' | 'retained' | 'left'>>({});

  const candidates = useMemo(() => {
    const active = data.students.filter((s) => s.active);
    if (!sourceBatchId || sourceBatchId === 'all') return active;
    return active.filter((s) => isStudentInBatch(s, sourceBatchId));
  }, [data.students, sourceBatchId]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (candidates.length === 0) return;
    const entries: PromotionEntry[] = candidates.map((s) => ({
      studentId: s.id,
      outcome: outcomes[s.id] || 'promoted',
    }));
    const existingCls = data.classes.find((c) => c.name === targetClassName);
    onPromote({
      fromYear,
      toYear,
      targetClassId: existingCls?.id,
      targetClassName,
      targetBatchId: targetBatchId || undefined,
      updateFeeToTargetBatch,
      entries,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#11221B]/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="শিক্ষাবর্ষ ও শ্রেণি উন্নয়ন"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full sm:max-w-xl max-h-[90dvh] flex flex-col bg-white rounded-t-3xl sm:rounded-2xl border border-[#DCE6E1] shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-[#EAF2EE] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#E3F2EC] text-[#0B533E] flex items-center justify-center">
              <GraduationCap className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-[#11221B]">শিক্ষাবর্ষ ও শ্রেণি উন্নয়ন</h2>
              <p className="text-[11px] text-[#687E76]">
                পুরোনো বকেয়া আলাদা Historical Due হিসেবে সংরক্ষিত থাকবে
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#687E76] hover:bg-[#EAF2EE] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="pro-from" className="text-xs font-semibold text-[#445C53]">
                বর্তমান শিক্ষাবর্ষ
              </label>
              <input
                id="pro-from"
                type="number"
                value={fromYear}
                onChange={(e) => setFromYear(Number(e.target.value) || defaultYear)}
                className="w-full mt-1 px-3 py-2 rounded-xl border border-[#DCE6E1] text-sm font-mono font-bold outline-none focus:border-[#0F6B50]"
              />
            </div>
            <div>
              <label htmlFor="pro-to" className="text-xs font-semibold text-[#445C53]">
                নতুন শিক্ষাবর্ষ
              </label>
              <input
                id="pro-to"
                type="number"
                value={toYear}
                onChange={(e) => setToYear(Number(e.target.value) || defaultYear + 1)}
                className="w-full mt-1 px-3 py-2 rounded-xl border border-[#DCE6E1] text-sm font-mono font-bold outline-none focus:border-[#0F6B50]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="pro-src" className="text-xs font-semibold text-[#445C53]">
                কোন ব্যাচের শিক্ষার্থী
              </label>
              <select
                id="pro-src"
                value={sourceBatchId}
                onChange={(e) => setSourceBatchId(e.target.value)}
                className="w-full mt-1 px-3 py-2 rounded-xl border border-[#DCE6E1] bg-white text-xs font-semibold outline-none focus:border-[#0F6B50]"
              >
                <option value="all">সব সক্রিয় শিক্ষার্থী</option>
                {data.batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.className})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="pro-cls" className="text-xs font-semibold text-[#445C53]">
                নতুন শ্রেণি (Promoted হলে)
              </label>
              <select
                id="pro-cls"
                value={targetClassName}
                onChange={(e) => setTargetClassName(e.target.value)}
                className="w-full mt-1 px-3 py-2 rounded-xl border border-[#DCE6E1] bg-white text-xs font-semibold outline-none focus:border-[#0F6B50]"
              >
                {Array.from(
                  new Set([...data.classes.map((c) => c.name), ...CLASS_LEVEL_PRESETS])
                ).map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="pro-target-batch" className="text-xs font-semibold text-[#445C53]">
              নতুন ব্যাচ (ঐচ্ছিক)
            </label>
            <select
              id="pro-target-batch"
              value={targetBatchId}
              onChange={(e) => setTargetBatchId(e.target.value)}
              className="w-full mt-1 px-3 py-2 rounded-xl border border-[#DCE6E1] bg-white text-xs font-semibold outline-none focus:border-[#0F6B50]"
            >
              <option value="">বর্তমান ব্যাচেই রাখুন</option>
              {data.batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} · {b.className} ({formatCurrency(b.monthlyFee)})
                </option>
              ))}
            </select>
            {targetBatchId && (
              <label className="mt-2 inline-flex items-center gap-2 text-xs text-[#445C53]">
                <input
                  type="checkbox"
                  checked={updateFeeToTargetBatch}
                  onChange={(e) => setUpdateFeeToTargetBatch(e.target.checked)}
                  className="h-4 w-4 accent-[#0F6B50]"
                />
                নতুন ব্যাচের ডিফল্ট মাসিক ফি প্রয়োগ করুন
              </label>
            )}
          </div>

          <div className="space-y-2 pt-2 border-t border-[#EAF2EE]">
            <p className="text-xs font-bold text-[#11221B]">
              শিক্ষার্থী তালিকা ({candidates.length} জন) — প্রত্যেকের সিদ্ধান্ত নির্ধারণ করুন:
            </p>
            {candidates.length === 0 ? (
              <p className="p-4 text-center text-xs text-[#687E76] bg-[#F4F7F5] rounded-xl">
                এই ফিল্টারে কোনো সক্রিয় শিক্ষার্থী নেই।
              </p>
            ) : (
              <div className="divide-y divide-[#EAF2EE] border border-[#DCE6E1] rounded-xl overflow-hidden">
                {candidates.map((s) => {
                  const val = outcomes[s.id] || 'promoted';
                  return (
                    <div
                      key={s.id}
                      className="p-3 bg-white flex flex-wrap items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#11221B] truncate">{s.name}</p>
                        <p className="text-[11px] text-[#687E76]">
                          {s.className} · বকেয়া: {formatCurrency(s.previousDue)}
                        </p>
                      </div>
                      <div className="flex gap-1">
                        {(
                          [
                            { id: 'promoted' as const, label: 'উত্তীর্ণ' },
                            { id: 'retained' as const, label: 'অপরিবর্তিত' },
                            { id: 'left' as const, label: 'ত্যাগ' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setOutcomes((p) => ({ ...p, [s.id]: opt.id }))}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                              val === opt.id
                                ? opt.id === 'left'
                                  ? 'bg-[#B91C1C] text-white'
                                  : opt.id === 'retained'
                                    ? 'bg-[#B45309] text-white'
                                    : 'bg-[#0F6B50] text-white'
                                : 'bg-[#F4F7F5] text-[#445C53]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="p-4 border-t border-[#EAF2EE] grid grid-cols-2 gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-xl bg-[#EAF2EE] text-[#11221B] text-sm font-semibold cursor-pointer"
          >
            বাতিল
          </button>
          <button
            type="submit"
            disabled={candidates.length === 0}
            className="min-h-[44px] rounded-xl bg-[#0F6B50] text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            <ArrowUpRight className="w-4 h-4" />
            উন্নয়ন সম্পন্ন করুন
          </button>
        </div>
      </form>
    </div>
  );
};
