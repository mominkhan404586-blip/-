import React, { useMemo, useState } from 'react';
import {
  Ban,
  Banknote,
  Pencil,
  Phone,
  Plus,
  Trash2,
  UserCheck,
  UserPlus,
  UserX,
  X,
} from 'lucide-react';
import {
  MOBILE_PROVIDERS,
  buildMonthKeyOptions,
  fromBnDigits,
  getCurrentMonthKey,
  toBnDigits,
} from '../../../data/coachingData';
import type {
  AppData,
  MobileProvider,
  PaymentMethod,
  TeacherSalaryPayment,
  TeacherStaff,
} from '../../../types';
import {
  formatCurrency,
  getShortMethodBn,
  getTodayISO,
} from '../../../utils/coachingLogic';
import {
  computeTeacherPayrollSummary,
  isActiveRecord,
} from '../../../utils/financeOperations';
import { ConfirmDialog } from '../../common/ConfirmDialog';
import { VoidReasonDialog } from '../../common/VoidReasonDialog';

interface TeachersPayrollTabProps {
  data: AppData;
  onAddTeacher: (payload: {
    name: string;
    phone: string;
    subject?: string;
    address?: string;
    joinedDate: string;
    monthlySalary: number;
    note?: string;
  }) => void;
  onUpdateTeacher: (
    teacherId: string,
    payload: {
      name: string;
      phone: string;
      subject?: string;
      address?: string;
      joinedDate: string;
      monthlySalary: number;
      note?: string;
    }
  ) => void;
  onToggleTeacherActive: (teacherId: string) => void;
  onDeleteTeacher: (teacherId: string) => void;
  onPaySalary: (payload: {
    teacherId: string;
    monthKey: string;
    amount: number;
    dateISO: string;
    method: PaymentMethod;
    mobileProvider?: MobileProvider;
    note?: string;
  }) => void;
  onEditSalary: (
    salaryId: string,
    payload: {
      monthKey: string;
      amount: number;
      dateISO: string;
      method: PaymentMethod;
      mobileProvider?: MobileProvider;
      note?: string;
    },
    reason?: string
  ) => void;
  onVoidSalary: (salaryId: string, reason: string) => void;
}

export const TeachersPayrollTab: React.FC<TeachersPayrollTabProps> = ({
  data,
  onAddTeacher,
  onUpdateTeacher,
  onToggleTeacherActive,
  onDeleteTeacher,
  onPaySalary,
  onEditSalary,
  onVoidSalary,
}) => {
  const defaultMonthKey = data.settings.activeMonthKey || getCurrentMonthKey();
  const [selectedMonthKey, setSelectedMonthKey] = useState(defaultMonthKey);
  const monthOptions = useMemo(
    () => buildMonthKeyOptions(defaultMonthKey, 11, 3),
    [defaultMonthKey]
  );

  const payroll = useMemo(
    () => computeTeacherPayrollSummary(data, selectedMonthKey),
    [data, selectedMonthKey]
  );

  // Teacher add/edit modal
  const [teacherModalOpen, setTeacherModalOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<TeacherStaff | null>(null);
  const [tName, setTName] = useState('');
  const [tPhone, setTPhone] = useState('');
  const [tSubject, setTSubject] = useState('');
  const [tAddress, setTAddress] = useState('');
  const [tJoined, setTJoined] = useState(getTodayISO());
  const [tSalary, setTSalary] = useState('');
  const [tNote, setTNote] = useState('');
  const [tError, setTError] = useState('');

  // Salary pay/edit modal
  const [salaryModalOpen, setSalaryModalOpen] = useState(false);
  const [payingTeacher, setPayingTeacher] = useState<TeacherStaff | null>(null);
  const [editingSalary, setEditingSalary] = useState<TeacherSalaryPayment | null>(null);
  const [sMonthKey, setSMonthKey] = useState(defaultMonthKey);
  const [sAmount, setSAmount] = useState('');
  const [sDate, setSDate] = useState(getTodayISO());
  const [sMethod, setSMethod] = useState<PaymentMethod>('cash');
  const [sProvider, setSProvider] = useState<MobileProvider>('bKash');
  const [sNote, setSNote] = useState('');
  const [sReason, setSReason] = useState('');
  const [sError, setSError] = useState('');

  // Void / Delete dialogs
  const [voidSalaryTarget, setVoidSalaryTarget] = useState<TeacherSalaryPayment | null>(null);
  const [deleteTeacherTarget, setDeleteTeacherTarget] = useState<TeacherStaff | null>(null);

  const openAddTeacher = () => {
    setEditingTeacher(null);
    setTName('');
    setTPhone('');
    setTSubject('');
    setTAddress('');
    setTJoined(getTodayISO());
    setTSalary('');
    setTNote('');
    setTError('');
    setTeacherModalOpen(true);
  };

  const openEditTeacher = (t: TeacherStaff) => {
    setEditingTeacher(t);
    setTName(t.name);
    setTPhone(t.phone);
    setTSubject(t.subject || '');
    setTAddress(t.address || '');
    setTJoined(t.joinedDate);
    setTSalary(String(t.monthlySalary));
    setTNote(t.note || '');
    setTError('');
    setTeacherModalOpen(true);
  };

  const handleSaveTeacher = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tName.trim()) {
      setTError('শিক্ষকের নাম লিখুন।');
      return;
    }
    const parsedSalary = Number(fromBnDigits(tSalary).replace(/[^\d.]/g, '')) || 0;
    const payload = {
      name: tName.trim(),
      phone: tPhone.trim(),
      subject: tSubject.trim() || undefined,
      address: tAddress.trim() || undefined,
      joinedDate: tJoined || getTodayISO(),
      monthlySalary: Math.max(0, Math.round(parsedSalary)),
      note: tNote.trim() || undefined,
    };
    if (editingTeacher) {
      onUpdateTeacher(editingTeacher.id, payload);
    } else {
      onAddTeacher(payload);
    }
    setTeacherModalOpen(false);
  };

  const openPaySalary = (t: TeacherStaff, suggestedDue: number) => {
    setEditingSalary(null);
    setPayingTeacher(t);
    setSMonthKey(selectedMonthKey);
    setSAmount(String(suggestedDue > 0 ? suggestedDue : t.monthlySalary || ''));
    setSDate(getTodayISO());
    setSMethod('cash');
    setSProvider('bKash');
    setSNote('');
    setSReason('');
    setSError('');
    setSalaryModalOpen(true);
  };

  const openEditSalary = (sp: TeacherSalaryPayment) => {
    setPayingTeacher(null);
    setEditingSalary(sp);
    setSMonthKey(sp.monthKey);
    setSAmount(String(sp.amount));
    setSDate(sp.dateISO);
    setSMethod(sp.method);
    setSProvider(sp.mobileProvider || 'bKash');
    setSNote(sp.note || '');
    setSReason('');
    setSError('');
    setSalaryModalOpen(true);
  };

  const handleSaveSalary = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = Number(fromBnDigits(sAmount).replace(/[^\d.]/g, ''));
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setSError('সঠিক বেতনের পরিমাণ লিখুন।');
      return;
    }
    if (editingSalary) {
      onEditSalary(
        editingSalary.id,
        {
          monthKey: sMonthKey,
          amount: Math.round(parsedAmount),
          dateISO: sDate || getTodayISO(),
          method: sMethod,
          mobileProvider: sMethod === 'mobile_banking' ? sProvider : undefined,
          note: sNote.trim() || undefined,
        },
        sReason.trim()
      );
    } else if (payingTeacher) {
      onPaySalary({
        teacherId: payingTeacher.id,
        monthKey: sMonthKey,
        amount: Math.round(parsedAmount),
        dateISO: sDate || getTodayISO(),
        method: sMethod,
        mobileProvider: sMethod === 'mobile_banking' ? sProvider : undefined,
        note: sNote.trim() || undefined,
      });
    }
    setSalaryModalOpen(false);
  };

  const allSalaries = useMemo(
    () => [...(data.teacherSalaries || [])].sort((a, b) => b.dateISO.localeCompare(a.dateISO)),
    [data.teacherSalaries]
  );

  return (
    <div className="space-y-4">
      {/* Payroll Overview Card */}
      <div className="rounded-2xl border border-[#DCE6E1] bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-[15px] font-bold text-[#11221B]">শিক্ষক / স্যার ব্যবস্থাপনা ও সম্মানী</h3>
            <p className="text-[12px] text-[#687E76]">
              সম্মানী প্রদান করলে স্বয়ংক্রিয়ভাবে খরচে (&quot;শিক্ষক সম্মানী&quot;) একবারই যুক্ত হয়
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={selectedMonthKey}
              onChange={(e) => setSelectedMonthKey(e.target.value)}
              className="rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] px-2.5 py-2 text-[12px] font-semibold text-[#11221B] outline-none focus:border-[#0F6B50]"
            >
              {monthOptions.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={openAddTeacher}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F6B50] px-3.5 py-2 text-[12px] font-semibold text-white hover:bg-[#0B533E]"
            >
              <UserPlus size={15} />
              শিক্ষক যোগ
            </button>
          </div>
        </div>

        <div className="mt-3.5 grid grid-cols-3 gap-2.5">
          <div className="rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] p-3">
            <p className="text-[11px] font-semibold text-[#687E76]">মোট মাসিক বেতন</p>
            <p className="mt-1 text-[16px] font-extrabold text-[#11221B] tabular-nums">
              {formatCurrency(payroll.totalMonthlySalaryExpected)}
            </p>
          </div>
          <div className="rounded-xl border border-[#DCE6E1] bg-[#E3F2EC]/70 p-3">
            <p className="text-[11px] font-semibold text-[#0F6B50]">পরিশোধিত ({payroll.monthLabel})</p>
            <p className="mt-1 text-[16px] font-extrabold text-[#0F6B50] tabular-nums">
              {formatCurrency(payroll.totalPaidThisMonth)}
            </p>
          </div>
          <div className="rounded-xl border border-[#DCE6E1] bg-[#FEF3C7]/70 p-3">
            <p className="text-[11px] font-semibold text-[#B45309]">বকেয়া সম্মানী</p>
            <p className="mt-1 text-[16px] font-extrabold text-[#B45309] tabular-nums">
              {formatCurrency(payroll.totalDueThisMonth)}
            </p>
          </div>
        </div>
      </div>

      {/* Teachers Roster */}
      <div className="rounded-2xl border border-[#DCE6E1] bg-white overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#DCE6E1] px-4 py-3">
          <h4 className="text-[14px] font-bold text-[#11221B]">
            শিক্ষক তালিকা ({toBnDigits(payroll.rows.length)} জন)
          </h4>
        </div>

        {payroll.rows.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <p className="text-[14px] font-semibold text-[#11221B]">এখনও কোনো শিক্ষক যোগ করা হয়নি</p>
            <p className="mt-1 text-[12px] text-[#687E76]">
              &quot;শিক্ষক যোগ&quot; বোতামে ক্লিক করে স্যার/শিক্ষকদের তথ্য ও মাসিক সম্মানী নির্ধারণ করুন।
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#DCE6E1]">
            {payroll.rows.map(({ teacher, paidThisMonth, dueThisMonth, totalPaidAllTime }) => (
              <div
                key={teacher.id}
                className={`p-4 ${teacher.active ? '' : 'bg-[#F4F7F5]/65 opacity-80'}`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[15px] font-bold text-[#11221B]">{teacher.name}</span>
                      {teacher.subject && (
                        <span className="rounded-md bg-[#E3F2EC] px-2 py-0.5 text-[11px] font-semibold text-[#0F6B50]">
                          {teacher.subject}
                        </span>
                      )}
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                          teacher.active
                            ? 'bg-[#DCFCE7] text-[#166534]'
                            : 'bg-[#E5E7EB] text-[#4B5563]'
                        }`}
                      >
                        {teacher.active ? 'সক্রিয়' : 'নিষ্ক্রিয়'}
                      </span>
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[#687E76]">
                      {teacher.phone && (
                        <span className="inline-flex items-center gap-1">
                          <Phone size={12} /> {teacher.phone}
                        </span>
                      )}
                      <span>মাসিক বেতন: {formatCurrency(teacher.monthlySalary)}</span>
                      <span>মোট প্রদান (সর্বমোট): {formatCurrency(totalPaidAllTime)}</span>
                    </div>
                    {teacher.note && (
                      <p className="mt-1 text-[12px] text-[#687E76]">নোট: {teacher.note}</p>
                    )}

                    <div className="mt-2 flex flex-wrap items-center gap-2 text-[12px]">
                      <span className="rounded-lg bg-[#E3F2EC] px-2.5 py-1 font-semibold text-[#0F6B50]">
                        এই মাসে পরিশোধ: {formatCurrency(paidThisMonth)}
                      </span>
                      {teacher.active && (
                        <span
                          className={`rounded-lg px-2.5 py-1 font-semibold ${
                            dueThisMonth > 0
                              ? 'bg-[#FEF3C7] text-[#B45309]'
                              : 'bg-[#DCFCE7] text-[#166534]'
                          }`}
                        >
                          {dueThisMonth > 0
                            ? `বাকি: ${formatCurrency(dueThisMonth)}`
                            : 'এই মাসের বেতন পরিশোধিত'}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {teacher.active && (
                      <button
                        type="button"
                        onClick={() => openPaySalary(teacher, dueThisMonth)}
                        className="inline-flex items-center gap-1 rounded-xl bg-[#0F6B50] px-3 py-2 text-[12px] font-semibold text-white hover:bg-[#0B533E]"
                      >
                        <Banknote size={14} />
                        বেতন দিন
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditTeacher(teacher)}
                      className="rounded-lg border border-[#DCE6E1] p-2 text-[#0F6B50] hover:bg-[#E3F2EC]"
                      title="সম্পাদনা"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleTeacherActive(teacher.id)}
                      className="rounded-lg border border-[#DCE6E1] p-2 text-[#687E76] hover:bg-[#F4F7F5]"
                      title={teacher.active ? 'নিষ্ক্রিয় করুন' : 'পুনরায় সক্রিয় করুন'}
                    >
                      {teacher.active ? <UserX size={14} /> : <UserCheck size={14} />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTeacherTarget(teacher)}
                      className="rounded-lg border border-[#DCE6E1] p-2 text-[#B91C1C] hover:bg-[#FEE2E2]"
                      title="তালিকা থেকে মুছুন"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Salary Payment History */}
      <div className="rounded-2xl border border-[#DCE6E1] bg-white overflow-hidden">
        <div className="border-b border-[#DCE6E1] px-4 py-3">
          <h4 className="text-[14px] font-bold text-[#11221B]">
            সম্মানী প্রদানের ইতিহাস ({toBnDigits(allSalaries.length)})
          </h4>
        </div>
        {allSalaries.length === 0 ? (
          <div className="px-4 py-8 text-center text-[13px] text-[#687E76]">
            এখনও কোনো শিক্ষক সম্মানী প্রদান রেকর্ড নেই।
          </div>
        ) : (
          <div className="divide-y divide-[#DCE6E1]">
            {allSalaries.map((sp) => {
              const voided = !isActiveRecord(sp);
              return (
                <div
                  key={sp.id}
                  className={`flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between ${
                    voided ? 'bg-[#F4F7F5]/70 opacity-75' : ''
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[14px] font-bold text-[#11221B]">
                        {sp.teacherNameSnapshot}
                      </span>
                      <span className="rounded-md bg-[#E3F2EC] px-2 py-0.5 text-[10px] font-bold text-[#0F6B50]">
                        {sp.monthLabel}
                      </span>
                      {voided && (
                        <span className="rounded-md bg-[#E5E7EB] px-1.5 py-0.5 text-[10px] font-bold text-[#4B5563]">
                          বাতিল (Void)
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[12px] text-[#687E76]">
                      {sp.dateLabel} · {getShortMethodBn(sp.method, sp.mobileProvider)}
                      {sp.note ? ` · ${sp.note}` : ''}
                    </p>
                    {voided && sp.voidReason && (
                      <p className="text-[11px] text-[#B91C1C]">কারণ: {sp.voidReason}</p>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-3 sm:justify-end">
                    <span
                      className={`text-[15px] font-extrabold tabular-nums ${
                        voided ? 'line-through text-[#687E76]' : 'text-[#B91C1C]'
                      }`}
                    >
                      {formatCurrency(sp.amount)}
                    </span>
                    {!voided && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditSalary(sp)}
                          className="rounded-lg border border-[#DCE6E1] p-1.5 text-[#0F6B50] hover:bg-[#E3F2EC]"
                          title="সম্পাদনা"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setVoidSalaryTarget(sp)}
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

      {/* Teacher Add/Edit Modal */}
      {teacherModalOpen && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
          onClick={() => setTeacherModalOpen(false)}
        >
          <div
            className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border border-[#DCE6E1] bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#DCE6E1]">
              <h3 className="text-[16px] font-bold text-[#11221B]">
                {editingTeacher ? 'শিক্ষকের তথ্য সম্পাদনা' : 'নতুন শিক্ষক যোগ'}
              </h3>
              <button
                type="button"
                onClick={() => setTeacherModalOpen(false)}
                className="rounded-lg p-1.5 text-[#687E76] hover:bg-[#F4F7F5]"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveTeacher} className="mt-4 space-y-3">
              {tError && (
                <div className="rounded-xl bg-[#FEE2E2] px-3 py-2 text-[12px] font-semibold text-[#B91C1C]">
                  {tError}
                </div>
              )}
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-[#11221B]">নাম *</label>
                <input
                  type="text"
                  value={tName}
                  onChange={(e) => setTName(e.target.value)}
                  placeholder="যেমন: মো. করিম স্যার"
                  className="w-full rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] px-3 py-2.5 text-[13px] text-[#11221B] outline-none focus:border-[#0F6B50] focus:bg-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-[#11221B]">
                    মোবাইল নম্বর
                  </label>
                  <input
                    type="tel"
                    value={tPhone}
                    onChange={(e) => setTPhone(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] px-3 py-2.5 text-[13px] text-[#11221B] outline-none focus:border-[#0F6B50] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-[#11221B]">
                    বিষয়
                  </label>
                  <input
                    type="text"
                    value={tSubject}
                    onChange={(e) => setTSubject(e.target.value)}
                    placeholder="যেমন: গণিত"
                    className="w-full rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] px-3 py-2.5 text-[13px] text-[#11221B] outline-none focus:border-[#0F6B50] focus:bg-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-[#11221B]">
                    মাসিক সম্মানী (৳)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={tSalary}
                    onChange={(e) => setTSalary(e.target.value)}
                    placeholder="যেমন: 8000"
                    className="w-full rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] px-3 py-2.5 text-[13px] font-semibold text-[#11221B] outline-none focus:border-[#0F6B50] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-[#11221B]">
                    যোগদানের তারিখ
                  </label>
                  <input
                    type="date"
                    value={tJoined}
                    onChange={(e) => setTJoined(e.target.value)}
                    className="w-full rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] px-3 py-2.5 text-[13px] text-[#11221B] outline-none focus:border-[#0F6B50] focus:bg-white"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-[#11221B]">
                  ঠিকানা (ঐচ্ছিক)
                </label>
                <input
                  type="text"
                  value={tAddress}
                  onChange={(e) => setTAddress(e.target.value)}
                  className="w-full rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] px-3 py-2 text-[13px] text-[#11221B] outline-none focus:border-[#0F6B50] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-[#11221B]">
                  নোট (ঐচ্ছিক)
                </label>
                <input
                  type="text"
                  value={tNote}
                  onChange={(e) => setTNote(e.target.value)}
                  className="w-full rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] px-3 py-2 text-[13px] text-[#11221B] outline-none focus:border-[#0F6B50] focus:bg-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setTeacherModalOpen(false)}
                  className="rounded-xl border border-[#DCE6E1] px-4 py-2.5 text-[13px] font-semibold text-[#11221B]"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-xl bg-[#0F6B50] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[#0B533E]"
                >
                  <Plus size={15} />
                  {editingTeacher ? 'সংরক্ষণ' : 'যোগ করুন'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Salary Pay/Edit Modal */}
      {salaryModalOpen && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
          onClick={() => setSalaryModalOpen(false)}
        >
          <div
            className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border border-[#DCE6E1] bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#DCE6E1]">
              <div>
                <h3 className="text-[16px] font-bold text-[#11221B]">
                  {editingSalary ? 'সম্মানী সংশোধন' : 'শিক্ষক সম্মানী প্রদান'}
                </h3>
                <p className="text-[12px] text-[#687E76]">
                  {editingSalary?.teacherNameSnapshot || payingTeacher?.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSalaryModalOpen(false)}
                className="rounded-lg p-1.5 text-[#687E76] hover:bg-[#F4F7F5]"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveSalary} className="mt-4 space-y-3">
              {sError && (
                <div className="rounded-xl bg-[#FEE2E2] px-3 py-2 text-[12px] font-semibold text-[#B91C1C]">
                  {sError}
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-[#11221B]">
                    কোন মাসের সম্মানী
                  </label>
                  <select
                    value={sMonthKey}
                    onChange={(e) => setSMonthKey(e.target.value)}
                    className="w-full rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] px-3 py-2.5 text-[13px] text-[#11221B] outline-none focus:border-[#0F6B50] focus:bg-white"
                  >
                    {monthOptions.map((opt) => (
                      <option key={opt.key} value={opt.key}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-[#11221B]">
                    পরিমাণ (৳) *
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={sAmount}
                    onChange={(e) => setSAmount(e.target.value)}
                    className="w-full rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] px-3 py-2.5 text-[13px] font-semibold text-[#11221B] outline-none focus:border-[#0F6B50] focus:bg-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-[#11221B]">
                    তারিখ
                  </label>
                  <input
                    type="date"
                    value={sDate}
                    onChange={(e) => setSDate(e.target.value)}
                    className="w-full rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] px-3 py-2.5 text-[13px] text-[#11221B] outline-none focus:border-[#0F6B50] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-[#11221B]">
                    মাধ্যম
                  </label>
                  <select
                    value={sMethod}
                    onChange={(e) => setSMethod(e.target.value as PaymentMethod)}
                    className="w-full rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] px-3 py-2.5 text-[13px] text-[#11221B] outline-none focus:border-[#0F6B50] focus:bg-white"
                  >
                    <option value="cash">Cash (নগদ)</option>
                    <option value="mobile_banking">Mobile Banking</option>
                  </select>
                </div>
              </div>
              {sMethod === 'mobile_banking' && (
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-[#11221B]">
                    প্রোভাইডার
                  </label>
                  <select
                    value={sProvider}
                    onChange={(e) => setSProvider(e.target.value as MobileProvider)}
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
                <input
                  type="text"
                  value={sNote}
                  onChange={(e) => setSNote(e.target.value)}
                  className="w-full rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] px-3 py-2 text-[13px] text-[#11221B] outline-none focus:border-[#0F6B50] focus:bg-white"
                />
              </div>
              {editingSalary && (
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-[#11221B]">
                    সংশোধনের কারণ (ঐচ্ছিক)
                  </label>
                  <input
                    type="text"
                    value={sReason}
                    onChange={(e) => setSReason(e.target.value)}
                    className="w-full rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] px-3 py-2 text-[13px] text-[#11221B] outline-none focus:border-[#0F6B50] focus:bg-white"
                  />
                </div>
              )}
              <div className="rounded-xl bg-[#E3F2EC]/70 px-3 py-2 text-[11px] text-[#0F6B50]">
                সংরক্ষণ করলে খরচের তালিকায় &quot;শিক্ষক সম্মানী&quot; ক্যাটাগরিতে স্বয়ংক্রিয়ভাবে একবারই যুক্ত/আপডেট হবে।
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSalaryModalOpen(false)}
                  className="rounded-xl border border-[#DCE6E1] px-4 py-2.5 text-[13px] font-semibold text-[#11221B]"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#0F6B50] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[#0B533E]"
                >
                  {editingSalary ? 'সংশোধন সংরক্ষণ' : 'সম্মানী সংরক্ষণ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <VoidReasonDialog
        open={Boolean(voidSalaryTarget)}
        title="শিক্ষক সম্মানী বাতিল (Void)"
        description={`${voidSalaryTarget?.teacherNameSnapshot || ''}-এর ${voidSalaryTarget?.monthLabel || ''} মাসের সম্মানী (${formatCurrency(voidSalaryTarget?.amount || 0)}) বাতিল করলে খরচের সংযুক্ত এন্ট্রিও বাতিল হবে।`}
        onCancel={() => setVoidSalaryTarget(null)}
        onConfirm={(reason) => {
          if (voidSalaryTarget) onVoidSalary(voidSalaryTarget.id, reason);
          setVoidSalaryTarget(null);
        }}
      />

      {deleteTeacherTarget && (
        <ConfirmDialog
          title="শিক্ষক তালিকা থেকে অপসারণ"
          description={`আপনি কি "${deleteTeacherTarget.name}"-কে তালিকা থেকে সরাতে চান? পূর্বের সম্মানী প্রদানের ইতিহাস ও খরচ সম্পূর্ণ সুরক্ষিত থাকবে।`}
          confirmLabel="অপসারণ করুন"
          danger
          onCancel={() => setDeleteTeacherTarget(null)}
          onConfirm={() => {
            onDeleteTeacher(deleteTeacherTarget.id);
            setDeleteTeacherTarget(null);
          }}
        />
      )}
    </div>
  );
};
