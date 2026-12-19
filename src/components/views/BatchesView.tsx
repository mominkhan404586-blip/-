import {
  Check,
  Edit3,
  Layers,
  Plus,
  Power,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
  AppData,
  Batch,
  BatchSummary,
  ClassSummary,
  CoachingClass,
} from '../../types';
import {
  formatCurrency,
  getStudentBatchFee,
  getTodayISO,
  isBatchActive,
  isStudentInBatch,
} from '../../utils/coachingLogic';
import { ConfirmDialog } from '../common/ConfirmDialog';

interface BatchesViewProps {
  data: AppData;
  classSummaries: ClassSummary[];
  batchSummaries: BatchSummary[];
  onSaveClass: (cls: Omit<CoachingClass, 'id'>, editId?: string) => void;
  onDeleteClass: (classId: string) => void;
  onSaveBatch: (batch: Omit<Batch, 'id'>, editId?: string) => void;
  onToggleBatchActive: (batchId: string) => void;
  onDeleteBatch: (batchId: string) => void;
  onSaveAttendance: (
    batchId: string,
    dateISO: string,
    presentIds: string[],
    absentIds: string[]
  ) => void;
  onSelectStudent: (studentId: string) => void;
}

export function BatchesView({
  data,
  classSummaries,
  batchSummaries,
  onSaveClass,
  onDeleteClass,
  onSaveBatch,
  onToggleBatchActive,
  onDeleteBatch,
  onSaveAttendance,
  onSelectStudent,
}: BatchesViewProps) {
  const [subTab, setSubTab] = useState<'batches' | 'classes'>('batches');
  const [batchStatusFilter, setBatchStatusFilter] = useState<'all' | 'active' | 'closed'>('all');
  const [membersBatchId, setMembersBatchId] = useState<string | null>(null);

  // Class modal state
  const [classFormOpen, setClassFormOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<CoachingClass | null>(null);
  const [clsName, setClsName] = useState('');
  const [clsDesc, setClsDesc] = useState('');
  const [clsError, setClsError] = useState<string | null>(null);
  const [confirmDeleteClass, setConfirmDeleteClass] = useState<CoachingClass | null>(null);

  // Batch modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingBatch, setEditingBatch] = useState<Batch | null>(null);
  const [confirmDeleteBatch, setConfirmDeleteBatch] = useState<Batch | null>(null);
  const [attendanceBatchId, setAttendanceBatchId] = useState<string | null>(null);
  const [attendanceDate, setAttendanceDate] = useState(getTodayISO());
  const [presentMap, setPresentMap] = useState<Record<string, boolean>>({});

  // Batch form fields
  const [name, setName] = useState('');
  const [subject, setSubject] = useState('');
  const [classId, setClassId] = useState(data.classes[0]?.id || '');
  const [schedule, setSchedule] = useState('');
  const [time, setTime] = useState('');
  const [room, setRoom] = useState('');
  const [monthlyFee, setMonthlyFee] = useState('1500');
  const [formError, setFormError] = useState<string | null>(null);

  const openCreateClass = () => {
    setEditingClass(null);
    setClsName('');
    setClsDesc('');
    setClsError(null);
    setClassFormOpen(true);
  };

  const openEditClass = (cls: CoachingClass) => {
    setEditingClass(cls);
    setClsName(cls.name);
    setClsDesc(cls.description || '');
    setClsError(null);
    setClassFormOpen(true);
  };

  const handleClassSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clsName.trim()) {
      setClsError('ক্লাসের নাম লিখুন।');
      return;
    }
    onSaveClass(
      {
        name: clsName.trim(),
        description: clsDesc.trim() || undefined,
      },
      editingClass?.id
    );
    setClassFormOpen(false);
  };

  const openCreateForm = () => {
    setEditingBatch(null);
    setName('');
    setSubject('');
    setClassId(data.classes[0]?.id || '');
    setSchedule('শনি · সোম · বুধ');
    setTime('সকাল ৮:০০');
    setRoom('রুম ১০১');
    setMonthlyFee('1500');
    setFormError(null);
    setFormOpen(true);
  };

  const openEditForm = (b: Batch) => {
    setEditingBatch(b);
    setName(b.name);
    setSubject(b.subject);
    setClassId(b.classId);
    setSchedule(b.schedule);
    setTime(b.time);
    setRoom(b.room);
    setMonthlyFee(String(b.monthlyFee));
    setFormError(null);
    setFormOpen(true);
  };

  const handleBatchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('ব্যাচের নাম লিখুন।');
      return;
    }
    const fee = Number(monthlyFee);
    if (!Number.isFinite(fee) || fee <= 0) {
      setFormError('সঠিক মাসিক বেতন দিন।');
      return;
    }
    const selectedClass = data.classes.find((c) => c.id === classId) || data.classes[0];
    if (!selectedClass) {
      setFormError('আগে অন্তত একটি ক্লাস তৈরি করুন।');
      return;
    }
    onSaveBatch(
      {
        classId: selectedClass.id,
        className: selectedClass.name,
        name: name.trim(),
        subject: subject.trim() || 'সাধারণ বিষয়',
        schedule: schedule.trim() || 'প্রতিদিন',
        time: time.trim() || 'বিকাল ৪:০০',
        room: room.trim() || 'রুম ১',
        monthlyFee: Math.round(fee),
        active: editingBatch ? isBatchActive(editingBatch) : true,
      },
      editingBatch?.id
    );
    setFormOpen(false);
  };

  const openAttendanceSheet = (batchId: string, date = attendanceDate) => {
    setAttendanceBatchId(batchId);
    setAttendanceDate(date);
    const members = data.students.filter((s) => s.active && isStudentInBatch(s, batchId));
    const existing = data.attendance.find(
      (a) => a.batchId === batchId && a.dateISO === date
    );
    const map: Record<string, boolean> = {};
    for (const m of members) {
      map[m.id] = existing ? existing.presentStudentIds.includes(m.id) : true;
    }
    setPresentMap(map);
  };

  const attendanceMembers = useMemo(() => {
    if (!attendanceBatchId) return [];
    return data.students.filter((s) => s.active && isStudentInBatch(s, attendanceBatchId));
  }, [attendanceBatchId, data.students]);

  const membersBatch = data.batches.find((b) => b.id === membersBatchId) || null;
  const membersBatchStudents = useMemo(() => {
    if (!membersBatchId) return [];
    return data.students
      .filter((s) => isStudentInBatch(s, membersBatchId))
      .sort((a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name));
  }, [membersBatchId, data.students]);

  const visibleBatchSummaries = useMemo(() => {
    if (batchStatusFilter === 'active') {
      return batchSummaries.filter((bs) => isBatchActive(bs.batch));
    }
    if (batchStatusFilter === 'closed') {
      return batchSummaries.filter((bs) => !isBatchActive(bs.batch));
    }
    return batchSummaries;
  }, [batchSummaries, batchStatusFilter]);

  const activeBatchCount = batchSummaries.filter((bs) => isBatchActive(bs.batch)).length;
  const closedBatchCount = batchSummaries.length - activeBatchCount;

  const handleConfirmAttendance = () => {
    if (!attendanceBatchId) return;
    const presentIds: string[] = [];
    const absentIds: string[] = [];
    for (const m of attendanceMembers) {
      if (presentMap[m.id]) presentIds.push(m.id);
      else absentIds.push(m.id);
    }
    onSaveAttendance(attendanceBatchId, attendanceDate, presentIds, absentIds);
    setAttendanceBatchId(null);
  };

  const activeAttendanceBatch = data.batches.find((b) => b.id === attendanceBatchId);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#11221B]">ক্লাস, ব্যাচ ও হাজিরা</h1>
          <p className="text-xs text-[#687E76] mt-0.5">
            {data.classes.length}টি ক্লাস · মোট {data.batches.length}টি ব্যাচ (চালু {activeBatchCount} · বন্ধ {closedBatchCount})
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="grid grid-cols-2 gap-1 p-1 bg-white rounded-xl border border-[#DCE6E1]">
            <button
              type="button"
              onClick={() => setSubTab('batches')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                subTab === 'batches'
                  ? 'bg-[#0F6B50] text-white'
                  : 'text-[#445C53] hover:bg-[#EAF2EE]'
              }`}
            >
              ব্যাচ সমূহ
            </button>
            <button
              type="button"
              onClick={() => setSubTab('classes')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                subTab === 'classes'
                  ? 'bg-[#0F6B50] text-white'
                  : 'text-[#445C53] hover:bg-[#EAF2EE]'
              }`}
            >
              ক্লাস সমূহ
            </button>
          </div>

          <button
            type="button"
            onClick={subTab === 'classes' ? openCreateClass : openCreateForm}
            className="min-h-[42px] px-3.5 rounded-xl bg-[#0F6B50] text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 hover:bg-[#0B533E] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            {subTab === 'classes' ? 'নতুন ক্লাস' : 'নতুন ব্যাচ'}
          </button>
        </div>
      </div>

      {/* Sub-tab 1: Batches */}
      {subTab === 'batches' && (
        <div className="space-y-3">
          {batchSummaries.length > 0 && (
            <div className="flex items-center gap-1.5">
              {[
                { id: 'all' as const, label: `সব (${batchSummaries.length})` },
                { id: 'active' as const, label: `চালু (${activeBatchCount})` },
                { id: 'closed' as const, label: `বন্ধ (${closedBatchCount})` },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setBatchStatusFilter(opt.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                    batchStatusFilter === opt.id
                      ? 'bg-[#E3F2EC] text-[#0B533E]'
                      : 'bg-white border border-[#DCE6E1] text-[#687E76] hover:text-[#11221B]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          {visibleBatchSummaries.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#DCE6E1] p-8 text-center space-y-2">
              <p className="text-base font-bold text-[#11221B]">
                {batchSummaries.length === 0
                  ? 'এখনো কোনো ব্যাচ তৈরি করা হয়নি'
                  : 'এই তালিকায় কোনো ব্যাচ নেই'}
              </p>
              <p className="text-xs text-[#687E76]">
                {batchSummaries.length === 0
                  ? '"নতুন ব্যাচ" বাটনে ক্লিক করে প্রথম ব্যাচ যোগ করুন।'
                  : 'অন্য ফিল্টার বেছে নিন অথবা নতুন ব্যাচ তৈরি করুন।'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {visibleBatchSummaries.map(({ batch, studentCount, collected, totalDue, collectionRate }) => {
                const open = isBatchActive(batch);
                return (
                  <article
                    key={batch.id}
                    className={`p-4 rounded-2xl bg-white border border-[#DCE6E1] flex flex-col gap-3 ${
                      open ? '' : 'opacity-80'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h2 className="text-base font-bold text-[#11221B] truncate">
                            {batch.name}
                          </h2>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              open
                                ? 'bg-[#E3F2EC] text-[#0B533E]'
                                : 'bg-[#EAF2EE] text-[#687E76]'
                            }`}
                          >
                            {open ? 'চালু' : 'বন্ধ'}
                          </span>
                        </div>
                        <p className="text-xs text-[#445C53] mt-0.5">
                          {batch.className} · {batch.subject}
                        </p>
                        <p className="text-xs text-[#687E76] mt-0.5">
                          {batch.schedule} · {batch.time} · {batch.room}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onToggleBatchActive(batch.id)}
                          aria-label={open ? `${batch.name} বন্ধ করুন` : `${batch.name} চালু করুন`}
                          title={open ? 'ব্যাচ বন্ধ করুন' : 'ব্যাচ পুনরায় চালু করুন'}
                          className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer transition-colors ${
                            open
                              ? 'text-[#687E76] hover:bg-[#FEF3E2] hover:text-[#B45309]'
                              : 'text-[#0F6B50] bg-[#E3F2EC] hover:bg-[#D5EBE2]'
                          }`}
                        >
                          <Power className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditForm(batch)}
                          aria-label={`${batch.name} সম্পাদনা`}
                          className="w-8 h-8 rounded-lg text-[#445C53] hover:bg-[#EAF2EE] flex items-center justify-center cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteBatch(batch)}
                          aria-label={`${batch.name} মুছুন`}
                          className="w-8 h-8 rounded-lg text-[#687E76] hover:bg-[#FEECEC] hover:text-[#B91C1C] flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#EAF2EE] text-xs">
                      <div>
                        <p className="text-[#687E76]">শিক্ষার্থী</p>
                        <p className="font-bold font-mono text-[#11221B] flex items-center gap-1 mt-0.5">
                          <Users className="w-3.5 h-3.5 text-[#0F6B50]" />
                          {studentCount} জন
                        </p>
                      </div>
                      <div>
                        <p className="text-[#687E76]">আদায়</p>
                        <p className="font-bold font-mono text-[#0F6B50] mt-0.5">
                          {formatCurrency(collected)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[#687E76]">মোট বকেয়া</p>
                        <p className="font-bold font-mono text-[#B91C1C] mt-0.5">
                          {formatCurrency(totalDue)}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] text-[#687E76]">
                        <span>বেতন: {formatCurrency(batch.monthlyFee)}/মাস</span>
                        <span className="font-mono font-semibold text-[#0F6B50]">
                          {collectionRate}%
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-[#EAF2EE] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#0F6B50] rounded-full"
                          style={{ width: `${collectionRate}%` }}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setMembersBatchId(batch.id)}
                        className="w-full min-h-[42px] px-2 rounded-xl bg-[#F4F7F5] border border-[#DCE6E1] text-[#11221B] hover:bg-[#EAF2EE] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Users className="w-3.5 h-3.5 text-[#0F6B50] shrink-0" />
                        তালিকা ({studentCount})
                      </button>
                      <button
                        type="button"
                        onClick={() => openAttendanceSheet(batch.id)}
                        disabled={studentCount === 0 || !open}
                        className="w-full min-h-[42px] px-2 rounded-xl bg-[#E3F2EC] text-[#0B533E] hover:bg-[#D5EBE2] disabled:opacity-50 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <UserCheck className="w-3.5 h-3.5 shrink-0" />
                        হাজিরা নিন
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Sub-tab 2: Classes */}
      {subTab === 'classes' && (
        classSummaries.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#DCE6E1] p-8 text-center space-y-2">
            <p className="text-base font-bold text-[#11221B]">এখনো কোনো ক্লাস তৈরি করা হয়নি</p>
            <p className="text-xs text-[#687E76]">
              "নতুন ক্লাস" বাটনে ক্লিক করে আপনার প্রথম ক্লাস যোগ করুন।
            </p>
          </div>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {classSummaries.map(
            ({ coachingClass, batchCount, studentCount, tuitionDue, otherFeeDue, collectionRate }) => (
              <article
                key={coachingClass.id}
                className="p-4 rounded-2xl bg-white border border-[#DCE6E1] space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="w-10 h-10 rounded-xl bg-[#E3F2EC] text-[#0B533E] flex items-center justify-center shrink-0">
                      <Layers className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-base font-bold text-[#11221B] truncate">
                        {coachingClass.name}
                      </h2>
                      {coachingClass.description && (
                        <p className="text-xs text-[#687E76] mt-0.5">
                          {coachingClass.description}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditClass(coachingClass)}
                      aria-label={`${coachingClass.name} সম্পাদনা`}
                      className="w-8 h-8 rounded-lg text-[#445C53] hover:bg-[#EAF2EE] flex items-center justify-center cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteClass(coachingClass)}
                      aria-label={`${coachingClass.name} মুছুন`}
                      className="w-8 h-8 rounded-lg text-[#687E76] hover:bg-[#FEECEC] hover:text-[#B91C1C] flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#EAF2EE] text-xs">
                  <div>
                    <p className="text-[#687E76]">ব্যাচ / শিক্ষার্থী</p>
                    <p className="font-bold font-mono text-[#11221B] mt-0.5">
                      {batchCount} ব্যাচ · {studentCount} জন
                    </p>
                  </div>
                  <div>
                    <p className="text-[#687E76]">বেতন বকেয়া</p>
                    <p className="font-bold font-mono text-[#B91C1C] mt-0.5">
                      {formatCurrency(tuitionDue)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#687E76]">অন্যান্য ফি বাকি</p>
                    <p className="font-bold font-mono text-[#B45309] mt-0.5">
                      {formatCurrency(otherFeeDue)}
                    </p>
                  </div>
                </div>

                <div className="w-full h-1.5 bg-[#EAF2EE] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#0F6B50] rounded-full"
                    style={{ width: `${collectionRate}%` }}
                  />
                </div>
              </article>
            )
          )}
        </div>
        )
      )}

      {/* Add / Edit Class Modal */}
      {classFormOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#11221B]/45 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleClassSubmit}
            className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl border border-[#DCE6E1] shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-[#EAF2EE] flex items-center justify-between">
              <h2 className="text-base font-bold text-[#11221B]">
                {editingClass ? 'ক্লাস সম্পাদনা' : 'নতুন ক্লাস তৈরি'}
              </h2>
              <button
                type="button"
                onClick={() => setClassFormOpen(false)}
                aria-label="বন্ধ করুন"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#687E76] hover:bg-[#EAF2EE] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3">
              {clsError && (
                <p role="alert" className="px-3 py-2 rounded-xl bg-[#FEECEC] text-[#B91C1C] text-xs font-semibold">
                  {clsError}
                </p>
              )}
              <div className="space-y-1">
                <label htmlFor="cls-name" className="text-xs font-semibold text-[#445C53]">
                  ক্লাসের নাম *
                </label>
                <input
                  id="cls-name"
                  type="text"
                  value={clsName}
                  onChange={(e) => setClsName(e.target.value)}
                  placeholder="যেমন: অষ্টম শ্রেণি বা SSC ২০২৭"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm outline-none focus:border-[#0F6B50]"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="cls-desc" className="text-xs font-semibold text-[#445C53]">
                  বিবরণ (ঐচ্ছিক)
                </label>
                <input
                  id="cls-desc"
                  type="text"
                  value={clsDesc}
                  onChange={(e) => setClsDesc(e.target.value)}
                  placeholder="যেমন: বিজ্ঞান ও গণিত স্পেশাল"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm outline-none focus:border-[#0F6B50]"
                />
              </div>
            </div>
            <div className="p-4 border-t border-[#EAF2EE] grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setClassFormOpen(false)}
                className="min-h-[44px] rounded-xl text-sm font-semibold bg-[#EAF2EE] text-[#11221B] cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="submit"
                className="min-h-[44px] rounded-xl text-sm font-bold bg-[#0F6B50] text-white cursor-pointer"
              >
                সংরক্ষণ করুন
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add / Edit Batch Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#11221B]/45 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleBatchSubmit}
            className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl border border-[#DCE6E1] shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-[#EAF2EE] flex items-center justify-between">
              <h2 className="text-base font-bold text-[#11221B]">
                {editingBatch ? 'ব্যাচ সম্পাদনা' : 'নতুন ব্যাচ তৈরি'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                aria-label="বন্ধ করুন"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#687E76] hover:bg-[#EAF2EE] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3">
              {formError && (
                <p role="alert" className="px-3 py-2 rounded-xl bg-[#FEECEC] text-[#B91C1C] text-xs font-semibold">
                  {formError}
                </p>
              )}
              <div className="space-y-1">
                <label htmlFor="batch-cls" className="text-xs font-semibold text-[#445C53]">
                  ক্লাস নির্বাচন *
                </label>
                <select
                  id="batch-cls"
                  value={classId}
                  onChange={(e) => setClassId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm bg-white outline-none focus:border-[#0F6B50]"
                >
                  {data.classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor="batch-name" className="text-xs font-semibold text-[#445C53]">
                  ব্যাচের নাম *
                </label>
                <input
                  id="batch-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="যেমন: সকাল ব্যাচ (A)"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm outline-none focus:border-[#0F6B50]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="batch-subj" className="text-xs font-semibold text-[#445C53]">
                    বিষয়
                  </label>
                  <input
                    id="batch-subj"
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="গণিত ও বিজ্ঞান"
                    className="w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm outline-none focus:border-[#0F6B50]"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="batch-fee" className="text-xs font-semibold text-[#445C53]">
                    মাসিক ফি (৳) *
                  </label>
                  <input
                    id="batch-fee"
                    type="number"
                    inputMode="numeric"
                    value={monthlyFee}
                    onChange={(e) => setMonthlyFee(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm font-mono font-semibold outline-none focus:border-[#0F6B50]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="batch-sched" className="text-xs font-semibold text-[#445C53]">
                    বার
                  </label>
                  <input
                    id="batch-sched"
                    type="text"
                    value={schedule}
                    onChange={(e) => setSchedule(e.target.value)}
                    placeholder="শনি · সোম · বুধ"
                    className="w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm outline-none focus:border-[#0F6B50]"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="batch-time" className="text-xs font-semibold text-[#445C53]">
                    সময়
                  </label>
                  <input
                    id="batch-time"
                    type="text"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    placeholder="সকাল ৭:৩০"
                    className="w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm outline-none focus:border-[#0F6B50]"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label htmlFor="batch-room" className="text-xs font-semibold text-[#445C53]">
                  রুম
                </label>
                <input
                  id="batch-room"
                  type="text"
                  value={room}
                  onChange={(e) => setRoom(e.target.value)}
                  placeholder="রুম ১০১"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm outline-none focus:border-[#0F6B50]"
                />
              </div>
            </div>

            <div className="p-4 border-t border-[#EAF2EE] grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="min-h-[44px] rounded-xl text-sm font-semibold bg-[#EAF2EE] text-[#11221B] cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="submit"
                className="min-h-[44px] rounded-xl text-sm font-bold bg-[#0F6B50] text-white cursor-pointer"
              >
                সংরক্ষণ করুন
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Attendance Modal Sheet */}
      {activeAttendanceBatch && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#11221B]/45 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-md max-h-[85dvh] flex flex-col bg-white rounded-t-3xl sm:rounded-2xl border border-[#DCE6E1] shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#EAF2EE] flex items-center justify-between shrink-0">
              <div>
                <h2 className="text-base font-bold text-[#11221B]">
                  হাজিরা: {activeAttendanceBatch.name}
                </h2>
                <p className="text-xs text-[#687E76]">
                  উপস্থিত বা অনুপস্থিত ট্যাপ করে সংরক্ষণ করুন
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAttendanceBatchId(null)}
                aria-label="বন্ধ করুন"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#687E76] hover:bg-[#EAF2EE] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 py-3 border-b border-[#EAF2EE] flex items-center justify-between gap-3 shrink-0">
              <label htmlFor="att-date" className="text-xs font-semibold text-[#445C53]">
                তারিখ:
              </label>
              <input
                id="att-date"
                type="date"
                value={attendanceDate}
                onChange={(e) =>
                  openAttendanceSheet(activeAttendanceBatch.id, e.target.value)
                }
                className="px-3 py-1.5 rounded-lg border border-[#DCE6E1] text-xs font-mono outline-none focus:border-[#0F6B50]"
              />
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-[#EAF2EE]">
              {attendanceMembers.map((st) => {
                const isPresent = Boolean(presentMap[st.id]);
                return (
                  <div
                    key={st.id}
                    className="px-5 py-3 flex items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setAttendanceBatchId(null);
                        onSelectStudent(st.id);
                      }}
                      className="text-left min-w-0 cursor-pointer"
                    >
                      <p className="text-sm font-bold text-[#11221B] truncate">
                        {st.name}
                      </p>
                      <p className="text-xs text-[#687E76]">{st.className}</p>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPresentMap((prev) => ({ ...prev, [st.id]: !isPresent }))
                      }
                      className={`min-h-[38px] px-3.5 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                        isPresent
                          ? 'bg-[#E3F2EC] text-[#0B533E]'
                          : 'bg-[#FEECEC] text-[#B91C1C]'
                      }`}
                    >
                      {isPresent ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          উপস্থিত
                        </>
                      ) : (
                        <>
                          <X className="w-3.5 h-3.5" />
                          অনুপস্থিত
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="p-4 border-t border-[#EAF2EE] grid grid-cols-2 gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setAttendanceBatchId(null)}
                className="min-h-[44px] rounded-xl text-sm font-semibold bg-[#EAF2EE] text-[#11221B] cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={handleConfirmAttendance}
                className="min-h-[44px] rounded-xl text-sm font-bold bg-[#0F6B50] text-white cursor-pointer"
              >
                হাজিরা সংরক্ষণ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Batch Members Roster Modal */}
      {membersBatch && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#11221B]/45 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setMembersBatchId(null)}
        >
          <div
            className="w-full sm:max-w-md max-h-[85dvh] flex flex-col bg-white rounded-t-3xl sm:rounded-2xl border border-[#DCE6E1] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-[#EAF2EE] flex items-center justify-between shrink-0">
              <div className="min-w-0">
                <h2 className="text-base font-bold text-[#11221B] truncate">
                  {membersBatch.name} — শিক্ষার্থী তালিকা
                </h2>
                <p className="text-xs text-[#687E76]">
                  মোট {membersBatchStudents.length} জন (সক্রিয় {membersBatchStudents.filter((s) => s.active).length} জন)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMembersBatchId(null)}
                aria-label="বন্ধ করুন"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#687E76] hover:bg-[#EAF2EE] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-[#EAF2EE]">
              {membersBatchStudents.length === 0 ? (
                <p className="p-8 text-center text-sm text-[#687E76]">
                  এই ব্যাচে এখনো কোনো শিক্ষার্থী নেই।
                </p>
              ) : (
                membersBatchStudents.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      setMembersBatchId(null);
                      onSelectStudent(st.id);
                    }}
                    className={`w-full px-5 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#F8FBFA] cursor-pointer ${
                      st.active ? '' : 'opacity-65'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold leading-none shrink-0"
                        style={{
                          backgroundColor: `${st.avatarTone}1A`,
                          color: st.avatarTone,
                        }}
                      >
                        {st.initials}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#11221B] truncate">
                          {st.name}
                          {!st.active && (
                            <span className="ml-1.5 text-[10px] font-semibold text-[#687E76]">
                              (নিষ্ক্রিয়)
                            </span>
                          )}
                        </p>
                        <p className="text-[11px] font-mono text-[#687E76] truncate">
                          {st.phone}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-bold font-mono text-[#0F6B50] shrink-0">
                      {formatCurrency(getStudentBatchFee(st, membersBatch.id))}/মাস
                    </span>
                  </button>
                ))
              )}
            </div>

            <div className="p-4 border-t border-[#EAF2EE] shrink-0">
              <button
                type="button"
                onClick={() => setMembersBatchId(null)}
                className="w-full min-h-[42px] rounded-xl bg-[#EAF2EE] text-[#11221B] text-xs font-bold cursor-pointer"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmDeleteBatch && (
        <ConfirmDialog
          title="ব্যাচ মুছে ফেলবেন?"
          description={`"${confirmDeleteBatch.name}" ব্যাচটি তালিকা থেকে মুছে ফেলা হবে। তবে পূর্ববর্তী বেতন লেনদেনের ইতিহাস সম্পূর্ণ সংরক্ষিত থাকবে।`}
          confirmLabel="মুছে ফেলুন"
          onConfirm={() => {
            onDeleteBatch(confirmDeleteBatch.id);
            setConfirmDeleteBatch(null);
          }}
          onCancel={() => setConfirmDeleteBatch(null)}
        />
      )}

      {confirmDeleteClass && (
        <ConfirmDialog
          title="ক্লাস মুছে ফেলবেন?"
          description={`"${confirmDeleteClass.name}" ক্লাসটি মুছে ফেলবেন? এর অধীনে থাকা ব্যাচগুলো অক্ষত থাকবে।`}
          confirmLabel="মুছে ফেলুন"
          onConfirm={() => {
            onDeleteClass(confirmDeleteClass.id);
            setConfirmDeleteClass(null);
          }}
          onCancel={() => setConfirmDeleteClass(null)}
        />
      )}
    </div>
  );
}
