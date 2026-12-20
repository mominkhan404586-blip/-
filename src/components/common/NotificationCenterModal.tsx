import {
  Bell,
  Clock,
  CreditCard,
  MessageCircle,
  MessageSquare,
  Phone,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
  AppData,
  FeeType,
  NotificationKind,
  ReminderType,
  Student,
} from '../../types';
import {
  buildNotifications,
  formatCurrency,
  formatDateBn,
  getTodayISO,
} from '../../utils/coachingLogic';
import {
  buildWhatsAppUrl,
  getDueCustomReminders,
  getReminderTypeLabelBn,
} from '../../utils/advancedLogic';

interface NotificationCenterModalProps {
  data: AppData;
  onOpenSMSComposer: (student: Student) => void;
  onPayNow: (studentId: string, feeType: FeeType, otherFeeId?: string) => void;
  onSelectStudent: (studentId: string) => void;
  onAddCustomReminder?: (payload: {
    type: ReminderType;
    title: string;
    message: string;
    targetScope: 'all' | 'batch' | 'student';
    targetId?: string;
    scheduledDateISO: string;
    scheduledTime: string;
  }) => void;
  onToggleCustomReminder?: (reminderId: string) => void;
  onDeleteCustomReminder?: (reminderId: string) => void;
  onClose: () => void;
}

const FILTER_TABS: { id: 'all' | 'reminders' | NotificationKind; label: string }[] = [
  { id: 'all', label: 'সব' },
  { id: 'reminders', label: 'রিমাইন্ডার' },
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
  payment_reminder: { bg: 'bg-[#E0E7FF]', text: 'text-[#3730A3]', label: 'পেমেন্ট রিমাইন্ডার' },
  collection_reminder: { bg: 'bg-[#E3F2EC]', text: 'text-[#0B533E]', label: 'কালেকশন রিমাইন্ডার' },
};

export function NotificationCenterModal({
  data,
  onOpenSMSComposer,
  onPayNow,
  onSelectStudent,
  onAddCustomReminder,
  onToggleCustomReminder,
  onDeleteCustomReminder,
  onClose,
}: NotificationCenterModalProps) {
  const [filter, setFilter] = useState<'all' | 'reminders' | NotificationKind>('all');
  const [showAddForm, setShowAddForm] = useState(false);
  const [remType, setRemType] = useState<ReminderType>('due_reminder');
  const [remTitle, setRemTitle] = useState('');
  const [remMessage, setRemMessage] = useState('');
  const [remScope, setRemScope] = useState<'all' | 'batch' | 'student'>('all');
  const [remTargetId, setRemTargetId] = useState('');
  const [remDate, setRemDate] = useState(getTodayISO());
  const [remTime, setRemTime] = useState('09:00');

  const allNotifications = useMemo(() => buildNotifications(data), [data]);
  const customReminders = data.customReminders || [];
  const dueReminders = useMemo(() => getDueCustomReminders(data), [data]);

  const filtered = useMemo(() => {
    if (filter === 'reminders') return [];
    return filter === 'all'
      ? allNotifications
      : allNotifications.filter((n) => n.kind === filter);
  }, [allNotifications, filter]);

  const countByKind = useMemo(() => {
    const counts: Record<string, number> = {
      all: allNotifications.length,
      reminders: customReminders.length,
    };
    for (const n of allNotifications) {
      counts[n.kind] = (counts[n.kind] || 0) + 1;
    }
    return counts;
  }, [allNotifications, customReminders.length]);

  const totalFilteredDue = useMemo(
    () => filtered.reduce((sum, n) => sum + n.amount, 0),
    [filtered]
  );

  const handleSaveReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAddCustomReminder) return;
    if (!remTitle.trim() || !remMessage.trim()) return;
    onAddCustomReminder({
      type: remType,
      title: remTitle.trim(),
      message: remMessage.trim(),
      targetScope: remScope,
      targetId: remScope === 'all' ? undefined : remTargetId || undefined,
      scheduledDateISO: remDate || getTodayISO(),
      scheduledTime: remTime || '09:00',
    });
    setRemTitle('');
    setRemMessage('');
    setShowAddForm(false);
  };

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
                {allNotifications.length}টি বকেয়া · {customReminders.length}টি রিমাইন্ডার
                {filter !== 'reminders' && ` · মোট ${formatCurrency(totalFilteredDue)}`}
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

        {/* Content List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {/* Custom Reminders View */}
          {filter === 'reminders' ? (
            <div className="space-y-3">
              {onAddCustomReminder && (
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-[#11221B]">
                    কাস্টম রিমাইন্ডার (বকেয়া / পেমেন্ট / কালেকশন)
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowAddForm((v) => !v)}
                    className="px-3 py-1.5 rounded-xl bg-[#0F6B50] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    নতুন রিমাইন্ডার
                  </button>
                </div>
              )}

              {showAddForm && onAddCustomReminder && (
                <form
                  onSubmit={handleSaveReminder}
                  className="bg-white rounded-2xl border border-[#DCE6E1] p-3.5 space-y-2.5"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <select
                      aria-label="রিমাইন্ডারের ধরন"
                      value={remType}
                      onChange={(e) => setRemType(e.target.value as ReminderType)}
                      className="px-3 py-2 rounded-xl border border-[#DCE6E1] bg-white text-xs font-bold text-[#11221B] outline-none focus:border-[#0F6B50]"
                    >
                      <option value="due_reminder">বকেয়া রিমাইন্ডার (Due Reminder)</option>
                      <option value="payment_reminder">পেমেন্ট রিমাইন্ডার (Payment)</option>
                      <option value="collection_reminder">কালেকশন রিমাইন্ডার (Collection)</option>
                    </select>
                    <input
                      type="text"
                      value={remTitle}
                      onChange={(e) => setRemTitle(e.target.value)}
                      placeholder="শিরোনাম (যেমন: মাসের ১০ তারিখ বেতন)"
                      className="px-3 py-2 rounded-xl border border-[#DCE6E1] text-xs text-[#11221B] outline-none focus:border-[#0F6B50]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      aria-label="রিমাইন্ডার তারিখ"
                      value={remDate}
                      onChange={(e) => setRemDate(e.target.value)}
                      className="px-2.5 py-2 rounded-xl border border-[#DCE6E1] text-xs font-mono text-[#11221B] outline-none focus:border-[#0F6B50]"
                    />
                    <input
                      type="time"
                      aria-label="রিমাইন্ডার সময়"
                      value={remTime}
                      onChange={(e) => setRemTime(e.target.value)}
                      className="px-2.5 py-2 rounded-xl border border-[#DCE6E1] text-xs font-mono text-[#11221B] outline-none focus:border-[#0F6B50]"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <select
                      aria-label="লক্ষ্য"
                      value={remScope}
                      onChange={(e) => {
                        setRemScope(e.target.value as 'all' | 'batch' | 'student');
                        setRemTargetId('');
                      }}
                      className="px-3 py-2 rounded-xl border border-[#DCE6E1] bg-white text-xs text-[#11221B] outline-none focus:border-[#0F6B50]"
                    >
                      <option value="all">সকল শিক্ষার্থী / সাধারণ</option>
                      <option value="batch">নির্দিষ্ট ব্যাচ</option>
                      <option value="student">নির্দিষ্ট শিক্ষার্থী</option>
                    </select>
                    {remScope === 'batch' && (
                      <select
                        value={remTargetId}
                        onChange={(e) => setRemTargetId(e.target.value)}
                        className="px-3 py-2 rounded-xl border border-[#DCE6E1] bg-white text-xs text-[#11221B] outline-none focus:border-[#0F6B50]"
                      >
                        <option value="">ব্যাচ নির্বাচন করুন</option>
                        {data.batches.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name}
                          </option>
                        ))}
                      </select>
                    )}
                    {remScope === 'student' && (
                      <select
                        value={remTargetId}
                        onChange={(e) => setRemTargetId(e.target.value)}
                        className="px-3 py-2 rounded-xl border border-[#DCE6E1] bg-white text-xs text-[#11221B] outline-none focus:border-[#0F6B50]"
                      >
                        <option value="">শিক্ষার্থী নির্বাচন করুন</option>
                        {data.students.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name} ({s.className})
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                  <textarea
                    rows={2}
                    value={remMessage}
                    onChange={(e) => setRemMessage(e.target.value)}
                    placeholder="রিমাইন্ডার বার্তা লিখুন..."
                    className="w-full px-3 py-2 rounded-xl border border-[#DCE6E1] text-xs text-[#11221B] outline-none focus:border-[#0F6B50]"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddForm(false)}
                      className="px-3 py-1.5 rounded-lg bg-[#EAF2EE] text-[#11221B] text-xs font-semibold cursor-pointer"
                    >
                      বাতিল
                    </button>
                    <button
                      type="submit"
                      className="px-3.5 py-1.5 rounded-lg bg-[#0F6B50] text-white text-xs font-bold cursor-pointer"
                    >
                      সংরক্ষণ করুন
                    </button>
                  </div>
                </form>
              )}

              {customReminders.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#DCE6E1] p-8 text-center">
                  <Clock className="w-6 h-6 text-[#687E76] mx-auto" />
                  <p className="text-sm font-semibold text-[#11221B] mt-2">
                    কোনো কাস্টম রিমাইন্ডার নেই
                  </p>
                  <p className="text-xs text-[#687E76] mt-1">
                    উপরের "+ নতুন রিমাইন্ডার" বাটনে ট্যাপ করে বকেয়া, পেমেন্ট বা কালেকশন রিমাইন্ডার সেট করুন।
                  </p>
                </div>
              ) : (
                customReminders.map((rem) => {
                  const isDueNow = dueReminders.some((d) => d.id === rem.id);
                  const targetStudent =
                    rem.targetScope === 'student' && rem.targetId
                      ? data.students.find((s) => s.id === rem.targetId)
                      : undefined;
                  const waUrl = targetStudent
                    ? buildWhatsAppUrl(targetStudent.phone, rem.message)
                    : '';

                  return (
                    <div
                      key={rem.id}
                      className={`bg-white rounded-2xl border p-3.5 space-y-2 ${
                        isDueNow && rem.enabled
                          ? 'border-[#F97316]'
                          : 'border-[#DCE6E1]'
                      } ${!rem.enabled ? 'opacity-60' : ''}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="px-2 py-0.5 rounded-md bg-[#E3F2EC] text-[#0B533E] text-[10px] font-bold">
                              {getReminderTypeLabelBn(rem.type)}
                            </span>
                            {isDueNow && rem.enabled && (
                              <span className="px-2 py-0.5 rounded-md bg-[#FEF3E2] text-[#B45309] text-[10px] font-bold">
                                সময় হয়েছে
                              </span>
                            )}
                            <span className="text-[11px] font-mono text-[#687E76]">
                              {formatDateBn(rem.scheduledDateISO)} · {rem.scheduledTime}
                            </span>
                          </div>
                          <p className="text-sm font-bold text-[#11221B] mt-1">{rem.title}</p>
                          <p className="text-xs text-[#445C53] mt-0.5">{rem.message}</p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {onToggleCustomReminder && (
                            <input
                              type="checkbox"
                              checked={rem.enabled}
                              onChange={() => onToggleCustomReminder(rem.id)}
                              aria-label="রিমাইন্ডার চালু/বন্ধ"
                              className="h-4 w-4 accent-[#0F6B50] cursor-pointer"
                            />
                          )}
                          {onDeleteCustomReminder && (
                            <button
                              type="button"
                              onClick={() => onDeleteCustomReminder(rem.id)}
                              aria-label="রিমাইন্ডার মুছুন"
                              className="p-1.5 rounded-lg text-[#B91C1C] hover:bg-[#FEECEC] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      {targetStudent && waUrl && (
                        <div className="flex items-center gap-2 pt-2 border-t border-[#EAF2EE]">
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-1 min-h-[34px] rounded-lg bg-[#E3F2EC] text-[#0B533E] text-[11px] font-bold flex items-center justify-center gap-1"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            WhatsApp
                          </a>
                          <a
                            href={`sms:${targetStudent.phone}?body=${encodeURIComponent(rem.message)}`}
                            className="flex-1 min-h-[34px] rounded-lg bg-[#F4F7F5] border border-[#DCE6E1] text-[#11221B] text-[11px] font-bold flex items-center justify-center gap-1"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            SMS
                          </a>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          ) : filtered.length === 0 ? (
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
                item.kind === 'overdue' ||
                item.kind === 'tuition_due' ||
                item.kind === 'payment_reminder'
                  ? 'tuition'
                  : 'other';
              const reminderMsg = `সম্মানিত অভিভাবক, ${item.studentName}-এর ${item.title} বাবদ ${formatCurrency(item.amount)} বকেয়া রয়েছে। অনুগ্রহ করে পরিশোধ করুন। — ${data.settings.centerName}`;
              const waUrl = buildWhatsAppUrl(item.phone, reminderMsg);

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

                  <div className="grid grid-cols-4 gap-1.5 pt-1 border-t border-[#EAF2EE]">
                    <a
                      href={`tel:${item.phone}`}
                      className="min-h-[38px] rounded-xl bg-[#EAF2EE] text-[#11221B] text-[11px] font-semibold flex items-center justify-center gap-1 hover:bg-[#DCE6E1] transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5 shrink-0" />
                      কল
                    </a>
                    <button
                      type="button"
                      disabled={!studentObj}
                      onClick={() => {
                        if (studentObj) onOpenSMSComposer(studentObj);
                      }}
                      className="min-h-[38px] rounded-xl bg-white border border-[#DCE6E1] text-[#445C53] text-[11px] font-semibold flex items-center justify-center gap-1 hover:bg-[#F4F7F5] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                      SMS
                    </button>
                    <a
                      href={waUrl || '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[38px] rounded-xl bg-[#E3F2EC] text-[#0B533E] text-[11px] font-bold flex items-center justify-center gap-1 hover:bg-[#D5EBE2] transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                      WA
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        onPayNow(item.studentId, feeType, item.otherFeeId);
                        onClose();
                      }}
                      className="min-h-[38px] rounded-xl bg-[#0F6B50] text-white text-[11px] font-bold flex items-center justify-center gap-1 hover:bg-[#0B533E] transition-colors cursor-pointer"
                    >
                      <CreditCard className="w-3.5 h-3.5 shrink-0" />
                      জমা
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
