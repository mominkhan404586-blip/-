import { ChevronDown, Search, Trash2, UserPlus, X } from 'lucide-react';
import { useState } from 'react';
import type { AppData, PaymentStatus, Student } from '../../types';
import {
  filterStudents,
  formatCurrency,
  getStatusLabelBn,
  getStudentBatchNames,
  getStudentDue,
  getStudentStatus,
} from '../../utils/coachingLogic';
import { ConfirmDialog } from '../common/ConfirmDialog';

interface StudentsViewProps {
  data: AppData;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  statusFilter: 'all' | PaymentStatus;
  onStatusFilterChange: (f: 'all' | PaymentStatus) => void;
  batchFilter: string;
  onBatchFilterChange: (b: string) => void;
  activeFilter: 'active' | 'inactive' | 'all';
  onActiveFilterChange: (a: 'active' | 'inactive' | 'all') => void;
  onSelectStudent: (studentId: string) => void;
  onOpenAddStudent: () => void;
  onDeleteStudent: (studentId: string) => void;
}

const STATUS_TABS: { id: 'all' | PaymentStatus; label: string }[] = [
  { id: 'all', label: 'সকল' },
  { id: 'due', label: 'বকেয়া' },
  { id: 'partial', label: 'আংশিক' },
  { id: 'paid', label: 'পরিশোধিত' },
];

export function StudentsView({
  data,
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  batchFilter,
  onBatchFilterChange,
  activeFilter,
  onActiveFilterChange,
  onSelectStudent,
  onOpenAddStudent,
  onDeleteStudent,
}: StudentsViewProps) {
  const [studentToDelete, setStudentToDelete] = useState<Student | null>(null);
  const activeMonthKey = data.settings.activeMonthKey;
  const filtered = filterStudents(
    data.students,
    data.batches,
    data.otherFeeItems,
    searchQuery,
    statusFilter,
    batchFilter,
    activeFilter,
    activeMonthKey
  );

  const activeCount = data.students.filter((s) => s.active).length;
  const inactiveCount = data.students.length - activeCount;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#11221B]">শিক্ষার্থী তালিকা</h1>
          <p className="text-xs text-[#687E76] font-mono tabular-nums mt-0.5">
            {filtered.length} / {data.students.length} জন (সক্রিয় {activeCount} · নিষ্ক্রিয়{' '}
            {inactiveCount})
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenAddStudent}
          className="min-h-[44px] px-4 rounded-xl bg-[#0F6B50] text-white text-sm font-bold flex items-center gap-1.5 hover:bg-[#0B533E] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <UserPlus className="w-4 h-4" />
          নতুন শিক্ষার্থী
        </button>
      </div>

      {/* Search + Batch filter */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div className="sm:col-span-2 relative">
          <Search className="w-4 h-4 text-[#687E76] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="নাম, ক্লাস, ব্যাচ, অভিভাবক বা ফোন দিয়ে খুঁজুন..."
            aria-label="শিক্ষার্থী খুঁজুন"
            className="w-full min-h-[44px] pl-10 pr-10 rounded-xl bg-white border border-[#DCE6E1] text-sm text-[#11221B] outline-none focus:border-[#0F6B50]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="সার্চ মুছুন"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-[#687E76] hover:bg-[#EAF2EE] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="relative">
          <select
            aria-label="ব্যাচ অনুযায়ী ফিল্টার"
            value={batchFilter}
            onChange={(e) => onBatchFilterChange(e.target.value)}
            className="w-full min-h-[44px] pl-3.5 pr-9 rounded-xl bg-white border border-[#DCE6E1] text-sm font-medium text-[#11221B] outline-none focus:border-[#0F6B50] cursor-pointer appearance-none"
          >
            <option value="all">সকল ব্যাচ</option>
            {data.batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 text-[#687E76] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      </div>

      {/* Status + Active/Inactive Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onStatusFilterChange(tab.id)}
                className={`min-h-[38px] px-4 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#0F6B50] text-white'
                    : 'bg-white border border-[#DCE6E1] text-[#445C53] hover:bg-[#EAF2EE]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1 p-0.5 bg-white rounded-xl border border-[#DCE6E1] shrink-0">
          {[
            { id: 'active' as const, label: 'সক্রিয়' },
            { id: 'inactive' as const, label: 'নিষ্ক্রিয়' },
            { id: 'all' as const, label: 'সব' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onActiveFilterChange(opt.id)}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                activeFilter === opt.id
                  ? 'bg-[#E3F2EC] text-[#0B533E]'
                  : 'text-[#687E76] hover:text-[#11221B]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Student Rows */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#DCE6E1] p-8 text-center space-y-2.5">
          <p className="text-base font-bold text-[#11221B]">কোনো শিক্ষার্থী পাওয়া যায়নি</p>
          <p className="text-sm text-[#687E76]">
            সার্চ বা ফিল্টার পরিবর্তন করুন অথবা নতুন শিক্ষার্থী যোগ করুন।
          </p>
          <div className="flex items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                onStatusFilterChange('all');
                onBatchFilterChange('all');
                onActiveFilterChange('active');
              }}
              className="min-h-[42px] px-4 rounded-xl text-xs font-bold bg-[#EAF2EE] text-[#11221B] cursor-pointer"
            >
              ফিল্টার রিসেট
            </button>
            <button
              type="button"
              onClick={onOpenAddStudent}
              className="min-h-[42px] px-4 rounded-xl text-xs font-bold bg-[#0F6B50] text-white cursor-pointer"
            >
              নতুন শিক্ষার্থী
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {filtered.map((st) => {
            const due = getStudentDue(st, data.otherFeeItems, activeMonthKey);
            const status = getStudentStatus(st, data.otherFeeItems, activeMonthKey);
            const statusClass = !st.active
              ? 'text-[#687E76]'
              : status === 'paid'
                ? 'text-[#0F6B50]'
                : status === 'partial'
                  ? 'text-[#B45309]'
                  : 'text-[#B91C1C]';

            return (
              <div
                key={st.id}
                className={`p-3.5 rounded-2xl bg-white border border-[#DCE6E1] flex items-center justify-between gap-2.5 hover:border-[#0F6B50]/50 hover:bg-[#FAFDFB] transition-colors ${
                  st.active ? '' : 'opacity-70'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectStudent(st.id)}
                  className="flex-1 min-w-0 flex items-center justify-between gap-3 text-left cursor-pointer"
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
                      <p className="text-[15px] font-bold text-[#11221B] truncate">
                        {st.name}
                      </p>
                      <p className="text-xs text-[#687E76] truncate">
                        {st.className} · {getStudentBatchNames(data.batches, st)}
                        {!st.active ? ' · নিষ্ক্রিয়' : ''}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p className={`text-sm font-bold font-mono tabular-nums ${statusClass}`}>
                      {due > 0 ? formatCurrency(due) : '৳ 0'}
                    </p>
                    <p className={`text-[11px] font-semibold ${statusClass}`}>
                      {st.active ? getStatusLabelBn(status) : 'নিষ্ক্রিয়'}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setStudentToDelete(st)}
                  aria-label={`${st.name}-কে মুছে ফেলুন`}
                  title="শিক্ষার্থী মুছুন"
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-[#94A39D] hover:text-[#B91C1C] hover:bg-[#FEECEC] transition-colors shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {studentToDelete && (
        <ConfirmDialog
          title={`"${studentToDelete.name}"-কে মুছে ফেলবেন?`}
          description="এই শিক্ষার্থীর তথ্য তালিকা ও অন্যান্য ফি থেকে মুছে যাবে। তবে পূর্ববর্তী পেমেন্ট রশিদের ইতিহাস সংরক্ষিত থাকবে।"
          confirmLabel="হ্যাঁ, মুছে ফেলুন"
          danger={true}
          onConfirm={() => {
            onDeleteStudent(studentToDelete.id);
            setStudentToDelete(null);
          }}
          onCancel={() => setStudentToDelete(null)}
        />
      )}
    </div>
  );
}
