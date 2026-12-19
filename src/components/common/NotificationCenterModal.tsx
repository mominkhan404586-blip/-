import { Bell, CreditCard, MessageSquare, Phone, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { AppData, FeeType, NotificationKind, Student } from '../../types';
import { buildNotifications, formatCurrency, formatDateBn } from '../../utils/coachingLogic';

interface NotificationCenterModalProps {
  data: AppData;
  onOpenSMSComposer: (student: Student) => void;
  onPayNow: (studentId: string, feeType: FeeType, otherFeeId?: string) => void;
  onSelectStudent: (studentId: string) => void;
  onClose: () => void;
}

const FILTER_TABS: { id: 'all' | NotificationKind; label: string }[] = [
  { id: 'all', label: 'সব' },
  { id: 'overdue', label: 'মেয়াদোত্তীর্ণ' },
  { id: 'tuition_due', label: 'বেতন বাকি' },
  { id: 'exam_fee', label: 'পরীক্ষার ফি' },
  { id: 'sheet_fee', label: 'শিট ফি' },
  { id: 'other_fee', label: 'অন্যান্য ফি' },
];

const KIND_STYLE: Record<NotificationKind, { bg: string; text: string; label: string }> = {
  overdue: { bg: 'bg-[#FEECEC]', text: 'text-[#B91C1C]', label: 'মেয়াদোত্তীর্ণ' },
  tuition_due: { bg: 'bg-[#FEF3E2]', text: 'text-[#B45309]', label: 'বেতন বাকি' },
  exam_fee: { bg: 'bg-[#E3F2EC]', text: 'text-[#0B533E]', label: 'পরীক্ষার ফি' },
  sheet_fee: { bg: 'bg-[#EAF2EE]', text: 'text-[#445C53]', label: 'শিট ফি' },
  other_fee: { bg: 'bg-[#EAF2EE]', text: 'text-[#445C53]', label: 'অন্যান্য ফি' },
};

export function NotificationCenterModal({
  data,
  onOpenSMSComposer,
  onPayNow,
  onSelectStudent,
  onClose,
}: NotificationCenterModalProps) {
  const [filter, setFilter] = useState<'all' | NotificationKind>('all');

  const allNotifications = useMemo(() => buildNotifications(data), [data]);
  const filtered = useMemo(
    () =>
      filter === 'all'
        ? allNotifications
        : allNotifications.filter((n) => n.kind === filter),
    [allNotifications, filter]
  );

  const countByKind = useMemo(() => {
    const counts: Record<string, number> = { all: allNotifications.length };
    for (const n of allNotifications) {
      counts[n.kind] = (counts[n.kind] || 0) + 1;
    }
    return counts;
  }, [allNotifications]);

  const totalFilteredDue = useMemo(
    () => filtered.reduce((sum, n) => sum + n.amount, 0),
    [filtered]
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#11221B]/45 backdrop-blur-xs no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="notification-center-title"
    >
      <div className="w-full sm:max-w-xl max-h-[90dvh] flex flex-col bg-[#F4F7F5] rounded-t-3xl sm:rounded-2xl border border-[#DCE6E1] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-white px-5 py-4 border-b border-[#DCE6E1] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[#E3F2EC] text-[#0B533E] flex items-center justify-center shrink-0">
              <Bell className="w-4.5 h-4.5" />
            </span>
            <div className="min-w-0">
              <h2
                id="notification-center-title"
                className="text-base font-bold text-[#11221B] truncate"
              >
                নোটিফিকেশন ও রিমাইন্ডার
              </h2>
              <p className="text-xs text-[#687E76] font-mono tabular-nums">
                {filtered.length}টি নোটিফিকেশন · মোট {formatCurrency(totalFilteredDue)}
              </p>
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

        {/* Scrollable Filter Chips */}
        <div className="bg-white px-4 py-2.5 border-b border-[#EAF2EE] flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
          {FILTER_TABS.map((tab) => {
            const active = filter === tab.id;
            const count = countByKind[tab.id] || 0;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                  active
                    ? 'bg-[#0F6B50] text-white'
                    : 'bg-[#EAF2EE] text-[#445C53] hover:bg-[#DCE6E1]'
                }`}
              >
                {tab.label} ({count})
              </button>
            );
          })}
        </div>

        {/* Notification List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {filtered.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#DCE6E1] p-8 text-center">
              <p className="text-sm font-semibold text-[#11221B]">
                এই বিভাগে কোনো বকেয়া নোটিফিকেশন নেই
              </p>
              <p className="text-xs text-[#687E76] mt-1">
                সব শিক্ষার্থীর সংশ্লিষ্ট ফি পরিশোধ করা আছে।
              </p>
            </div>
          ) : (
            filtered.map((item) => {
              const badge = KIND_STYLE[item.kind];
              const studentObj = data.students.find((s) => s.id === item.studentId);
              const feeType: FeeType =
                item.kind === 'overdue' || item.kind === 'tuition_due' ? 'tuition' : 'other';

              return (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl border border-[#DCE6E1] p-3.5 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${badge.bg} ${badge.text}`}
                        >
                          {badge.label}
                        </span>
                        {item.dueDay && (
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              item.isDueDateReached
                                ? 'bg-[#FEECEC] text-[#B91C1C]'
                                : 'bg-[#EAF2EE] text-[#445C53]'
                            }`}
                          >
                            {item.isDueDateReached
                              ? `তারিখ পার (${item.dueDay} তারিখ)`
                              : `নির্ধারিত তারিখ: প্রতি মাসের ${item.dueDay}`}
                          </span>
                        )}
                        {item.dueDateISO && !item.dueDay && (
                          <span className="text-[11px] text-[#687E76] font-mono">
                            শেষ তারিখ: {formatDateBn(item.dueDateISO)}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectStudent(item.studentId);
                          onClose();
                        }}
                        className="text-sm font-bold text-[#11221B] hover:text-[#0F6B50] mt-1.5 text-left block truncate cursor-pointer"
                      >
                        {item.studentName}
                      </button>
                      <p className="text-xs text-[#687E76] truncate">
                        {item.title} · {item.subtitle}
                      </p>
                      {(item.dueMonthsCount || 0) > 0 && item.dueMonthLabels && item.dueMonthLabels.length > 0 && (
                        <p className="text-[11px] text-[#B45309] font-semibold mt-1">
                          বকেয়া মাস ({item.dueMonthsCount}টি): {item.dueMonthLabels.slice(0, 4).join(', ')}
                          {item.dueMonthLabels.length > 4 ? '...' : ''}
                        </p>
                      )}
                    </div>
                    <p className="text-sm font-bold font-mono tabular-nums text-[#B91C1C] shrink-0">
                      {formatCurrency(item.amount)}
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1 border-t border-[#EAF2EE]">
                    <a
                      href={`tel:${item.phone}`}
                      className="min-h-[38px] rounded-xl bg-[#EAF2EE] text-[#11221B] text-xs font-semibold flex items-center justify-center gap-1 hover:bg-[#DCE6E1] transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5 shrink-0" />
                      কল
                    </a>
                    <button
                      type="button"
                      disabled={!studentObj}
                      onClick={() => {
                        if (studentObj) {
                          onOpenSMSComposer(studentObj);
                        }
                      }}
                      className="min-h-[38px] rounded-xl bg-white border border-[#DCE6E1] text-[#445C53] text-xs font-semibold flex items-center justify-center gap-1 hover:bg-[#F4F7F5] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                      SMS লিখুন
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onPayNow(item.studentId, feeType, item.otherFeeId);
                        onClose();
                      }}
                      className="min-h-[38px] rounded-xl bg-[#0F6B50] text-white text-xs font-bold flex items-center justify-center gap-1 hover:bg-[#0B533E] transition-colors cursor-pointer"
                    >
                      <CreditCard className="w-3.5 h-3.5 shrink-0" />
                      পেমেন্ট
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
