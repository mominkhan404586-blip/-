import {
  Ban,
  ChevronDown,
  Clock,
  CreditCard,
  Download,
  FileSpreadsheet,
  Pencil,
  Plus,
  Printer,
  Receipt,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  capturePaymentTimestamp,
  formatPaymentTimestampDisplay,
} from '../../utils/dateSystem';
import { useEffect, useMemo, useState } from 'react';
import {
  MOBILE_PROVIDERS,
  OTHER_FEE_CATEGORIES,
  buildMonthKeyOptions,
  formatMonthLabelBn,
  getCurrentMonthKey,
  parseMonthLabelToKey,
} from '../../data/coachingData';
import type {
  AccountsSubTab,
  AppData,
  AssignScope,
  BatchSummary,
  ClassSummary,
  DashboardSummary,
  ExpenseCategory,
  FeeType,
  IncomeCategory,
  MobileProvider,
  OtherFeeCategory,
  OtherFeeItem,
  PaymentInput,
  PaymentMethod,
  PaymentRecord,
  RefundReason,
} from '../../types';
import {
  computeMonthlyIncomeBreakdown,
  computeStudentLedgerSummary,
  computeStudentMonthlyTracking,
  exportLedgerCSV,
  exportStudentsCSV,
  formatCurrency,
  formatDateBn,
  getBatchName,
  getMethodDisplayBn,
  getShortMethodBn,
  getStudentBatchNames,
  getStudentTuitionDue,
  getTodayISO,
} from '../../utils/coachingLogic';
import {
  findDuplicatePaymentIds,
  isActiveRecord,
} from '../../utils/financeOperations';
import { generateIdempotencyKey } from '../../utils/security';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { VoidReasonDialog } from '../common/VoidReasonDialog';
import { getLocalYear, toBnDigits } from '../../utils/dateSystem';
import { AuditHistoryTab } from './accounts/AuditHistoryTab';
import { IncomeExpenseTab } from './accounts/IncomeExpenseTab';
import { PaymentEditModal } from './accounts/PaymentEditModal';
import { PeriodCalendarReport } from './accounts/PeriodCalendarReport';
import { RefundsTab } from './accounts/RefundsTab';
import { TeachersPayrollTab } from './accounts/TeachersPayrollTab';

export interface PreselectedPayment {
  studentId: string;
  feeType: FeeType;
  otherFeeId?: string;
  forMonthKey?: string;
}

interface AccountsViewProps {
  data: AppData;
  summary: DashboardSummary;
  classSummaries: ClassSummary[];
  batchSummaries: BatchSummary[];
  subTab: AccountsSubTab;
  onSubTabChange: (tab: AccountsSubTab) => void;
  preselectedPayment: PreselectedPayment | null;
  onClearPreselectedPayment: () => void;
  onRecordPayment: (input: PaymentInput) => PaymentRecord;
  onEditPayment: (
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
  onVoidPayment: (paymentId: string, reason: string) => void;
  onCreateOtherFee: (payload: {
    title: string;
    category: OtherFeeCategory;
    amount: number;
    assignedScope: AssignScope;
    targetId: string;
    dueDateISO?: string;
    note?: string;
  }) => void;
  onDeleteOtherFee: (feeId: string) => void;
  onAddIncome: (payload: {
    title: string;
    category: IncomeCategory;
    amount: number;
    dateISO: string;
    method: PaymentMethod;
    mobileProvider?: MobileProvider;
    note?: string;
  }) => void;
  onUpdateIncome: (
    incomeId: string,
    payload: {
      title: string;
      category: IncomeCategory;
      amount: number;
      dateISO: string;
      method: PaymentMethod;
      mobileProvider?: MobileProvider;
      note?: string;
    },
    reason?: string
  ) => void;
  onVoidIncome: (incomeId: string, reason: string) => void;
  onAddExpense: (payload: {
    title: string;
    category: ExpenseCategory;
    amount: number;
    method: PaymentMethod;
    mobileProvider?: MobileProvider;
    dateISO: string;
    note?: string;
  }) => void;
  onUpdateExpense: (
    expenseId: string,
    payload: {
      title: string;
      category: ExpenseCategory;
      amount: number;
      dateISO: string;
      method: PaymentMethod;
      mobileProvider?: MobileProvider;
      note?: string;
    },
    reason?: string
  ) => void;
  onVoidExpense: (expenseId: string, reason: string) => void;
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
  onOpenReceipt: (payment: PaymentRecord) => void;
  onSelectStudent: (studentId: string) => void;
  onRequireTxPin?: (title: string, action: () => void) => void;
  onToast: (message: string) => void;
}

const SUB_TABS: { id: AccountsSubTab; label: string }[] = [
  { id: 'collect', label: 'পেমেন্ট' },
  { id: 'other_fees', label: 'অন্যান্য ফি' },
  { id: 'ledger', label: 'লেজার' },
  { id: 'expenses', label: 'আয়-ব্যয়' },
  { id: 'teachers', label: 'শিক্ষক সম্মানী' },
  { id: 'refunds', label: 'রিফান্ড' },
  { id: 'audit', label: 'অডিট হিস্ট্রি' },
  { id: 'reports', label: 'রিপোর্ট' },
];

function downloadTextFile(content: string, filename: string, mime = 'text/csv;charset=utf-8;') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function AccountsView({
  data,
  summary,
  classSummaries,
  batchSummaries,
  subTab,
  onSubTabChange,
  preselectedPayment,
  onClearPreselectedPayment,
  onRecordPayment,
  onEditPayment,
  onVoidPayment,
  onCreateOtherFee,
  onDeleteOtherFee,
  onAddIncome,
  onUpdateIncome,
  onVoidIncome,
  onAddExpense,
  onUpdateExpense,
  onVoidExpense,
  onAddTeacher,
  onUpdateTeacher,
  onToggleTeacherActive,
  onDeleteTeacher,
  onPaySalary,
  onEditSalary,
  onVoidSalary,
  onAddRefund,
  onUpdateRefund,
  onVoidRefund,
  onOpenReceipt,
  onSelectStudent,
  onRequireTxPin,
  onToast,
}: AccountsViewProps) {
  const activeStudents = useMemo(
    () => data.students.filter((s) => s.active),
    [data.students]
  );

  // Payment Form State (Record-keeping only — no gateway)
  const [selectedStudentId, setSelectedStudentId] = useState(
    activeStudents[0]?.id || data.students[0]?.id || ''
  );
  const [feeType, setFeeType] = useState<FeeType>('tuition');
  const activeMonthKey =
    data.settings.activeMonthKey ||
    parseMonthLabelToKey(data.settings.activeMonthLabel) ||
    getCurrentMonthKey();
  const [selectedMonthKey, setSelectedMonthKey] = useState(activeMonthKey);
  const [selectedMonthKeys, setSelectedMonthKeys] = useState<string[]>([activeMonthKey]);
  const [formIdempotencyKey, setFormIdempotencyKey] = useState(() => generateIdempotencyKey());
  const [selectedOtherFeeId, setSelectedOtherFeeId] = useState('');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [mobileProvider, setMobileProvider] = useState<MobileProvider>('bKash');
  const [transactionId, setTransactionId] = useState('');
  const [dateISO, setDateISO] = useState(getTodayISO());
  const [isHistoricalEntry, setIsHistoricalEntry] = useState(false);
  const [note, setNote] = useState('');
  const [payError, setPayError] = useState<string | null>(null);
  const [editingPayment, setEditingPayment] = useState<PaymentRecord | null>(null);
  const [voidingPayment, setVoidingPayment] = useState<PaymentRecord | null>(null);

  // Other Fee Creation Form State
  const [ofTitle, setOfTitle] = useState('');
  const [ofCategory, setOfCategory] = useState<OtherFeeCategory>('পরীক্ষার ফি');
  const [ofAmount, setOfAmount] = useState('');
  const [ofScope, setOfScope] = useState<AssignScope>('batch');
  const [ofTargetId, setOfTargetId] = useState(data.batches[0]?.id || '');
  const [ofDueDate, setOfDueDate] = useState('');
  const [ofNote, setOfNote] = useState('');
  const [ofError, setOfError] = useState<string | null>(null);
  const [confirmDeleteOtherFee, setConfirmDeleteOtherFee] = useState<OtherFeeItem | null>(
    null
  );

  // Ledger Filter State
  const [ledgerTab, setLedgerTab] = useState<'all' | 'tuition' | 'other'>('all');
  const [ledgerQuery, setLedgerQuery] = useState('');

  const duplicatePaymentIds = useMemo(
    () => findDuplicatePaymentIds(data.payments),
    [data.payments]
  );

  const selectedStudent = useMemo(
    () =>
      data.students.find((s) => s.id === selectedStudentId) ||
      activeStudents[0] ||
      data.students[0],
    [data.students, activeStudents, selectedStudentId]
  );

  const selectedLedger = useMemo(
    () => (selectedStudent ? computeStudentLedgerSummary(data, selectedStudent) : null),
    [data, selectedStudent]
  );

  const selectedMonthTracking = useMemo(
    () =>
      selectedStudent ? computeStudentMonthlyTracking(data, selectedStudent) : null,
    [data, selectedStudent]
  );

  const monthlyBreakdown6M = useMemo(
    () =>
      computeMonthlyIncomeBreakdown(
        data.payments,
        6,
        getTodayISO(),
        data.incomes || []
      ),
    [data.payments, data.incomes]
  );

  // Available other fees for the selected student (assigned first, then any other)
  const studentOtherFees = useMemo(() => {
    if (!selectedStudent) return [];
    const assignedIds = new Set(selectedLedger?.otherFeeDetails.map((d) => d.feeItem.id) || []);
    const assigned = selectedLedger?.otherFeeDetails || [];
    const unassigned = data.otherFeeItems
      .filter((f) => !assignedIds.has(f.id))
      .map((f) => ({
        feeItem: f,
        totalAmount: f.amount,
        paidAmount: f.paidByStudent[selectedStudent.id] || 0,
        dueAmount: Math.max(0, f.amount - (f.paidByStudent[selectedStudent.id] || 0)),
      }));
    return [...assigned, ...unassigned];
  }, [selectedStudent, selectedLedger, data.otherFeeItems]);

  // Apply preselected payment ONLY when preselectedPayment changes (never on student list update)
  useEffect(() => {
    if (!preselectedPayment) return;
    setSelectedStudentId(preselectedPayment.studentId);
    setFeeType(preselectedPayment.feeType);
    if (preselectedPayment.forMonthKey) {
      setSelectedMonthKey(preselectedPayment.forMonthKey);
      setSelectedMonthKeys([preselectedPayment.forMonthKey]);
    }
    if (preselectedPayment.feeType === 'other' && preselectedPayment.otherFeeId) {
      setSelectedOtherFeeId(preselectedPayment.otherFeeId);
      const feeObj = data.otherFeeItems.find((f) => f.id === preselectedPayment.otherFeeId);
      if (feeObj) {
        const paid = feeObj.paidByStudent[preselectedPayment.studentId] || 0;
        const due = Math.max(0, feeObj.amount - paid);
        setAmount(due > 0 ? String(due) : String(feeObj.amount));
      }
    } else if (preselectedPayment.feeType === 'tuition') {
      const stu = data.students.find((s) => s.id === preselectedPayment.studentId);
      if (stu) {
        if (preselectedPayment.forMonthKey && preselectedPayment.forMonthKey !== activeMonthKey) {
          const tracking = computeStudentMonthlyTracking(data, stu);
          const monthRow = tracking.months.find(
            (m) => m.monthKey === preselectedPayment.forMonthKey
          );
          const monthDue = monthRow ? monthRow.due : stu.monthlyFee;
          setAmount(monthDue > 0 ? String(monthDue) : String(stu.monthlyFee));
        } else {
          const tuitionDue = getStudentTuitionDue(stu, activeMonthKey);
          setAmount(tuitionDue > 0 ? String(tuitionDue) : String(stu.monthlyFee));
        }
      }
    }
    setPayError(null);
    onClearPreselectedPayment();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preselectedPayment]);

  // Keep selectedOtherFeeId valid when switching student or feeType
  useEffect(() => {
    if (feeType !== 'other') return;
    if (
      selectedOtherFeeId &&
      studentOtherFees.some((d) => d.feeItem.id === selectedOtherFeeId)
    ) {
      return;
    }
    const firstDue =
      studentOtherFees.find((d) => d.dueAmount > 0) || studentOtherFees[0];
    setSelectedOtherFeeId(firstDue?.feeItem.id || '');
  }, [feeType, studentOtherFees, selectedOtherFeeId]);

  const currentSelectedOtherFeeDue = useMemo(() => {
    const match = studentOtherFees.find((d) => d.feeItem.id === selectedOtherFeeId);
    return match ? match.dueAmount : 0;
  }, [studentOtherFees, selectedOtherFeeId]);

  const handleScopeChange = (nextScope: AssignScope) => {
    setOfScope(nextScope);
    if (nextScope === 'batch') setOfTargetId(data.batches[0]?.id || '');
    else if (nextScope === 'class') setOfTargetId(data.classes[0]?.id || '');
    else setOfTargetId(activeStudents[0]?.id || data.students[0]?.id || '');
  };

  const handleToggleMonthKey = (mKey: string) => {
    setSelectedMonthKeys((prev) => {
      const exists = prev.includes(mKey);
      const next = exists ? prev.filter((k) => k !== mKey) : [...prev, mKey].sort();
      if (next.length === 0) return [mKey];
      setSelectedMonthKey(next[0]);
      return next;
    });
  };

  const executePaymentSubmit = (pinVerified: boolean) => {
    setPayError(null);
    const orderedKeys =
      feeType === 'tuition' && selectedMonthKeys.length > 0
        ? [...selectedMonthKeys].sort()
        : [selectedMonthKey];
    try {
      const receipt = onRecordPayment({
        studentId: selectedStudent?.id || '',
        amount,
        feeType,
        monthLabel: orderedKeys.map((k) => formatMonthLabelBn(k)).join(', '),
        forMonthKey: orderedKeys[0],
        forMonthKeys: feeType === 'tuition' ? orderedKeys : undefined,
        idempotencyKey: formIdempotencyKey,
        pinVerified,
        otherFeeId: feeType === 'other' ? selectedOtherFeeId : undefined,
        method,
        mobileProvider: method === 'mobile_banking' ? mobileProvider : undefined,
        transactionId: method === 'mobile_banking' ? transactionId : undefined,
        dateISO: isHistoricalEntry ? dateISO : capturePaymentTimestamp(new Date(), data.settings.timeZone).dateISO,
        isHistoricalEntry: isHistoricalEntry || undefined,
        actualPaymentDateISO: isHistoricalEntry ? dateISO : undefined,
        note,
      });
      setAmount('');
      setTransactionId('');
      setNote('');
      setIsHistoricalEntry(false);
      setDateISO(getTodayISO());
      setSelectedMonthKeys([activeMonthKey]);
      setSelectedMonthKey(activeMonthKey);
      setFormIdempotencyKey(generateIdempotencyKey());
      onOpenReceipt(receipt);
    } catch (err) {
      setPayError(err instanceof Error ? err.message : 'পেমেন্ট সংরক্ষণে সমস্যা হয়েছে।');
    }
  };

  const handleSubmitPayment = (e: React.FormEvent) => {
    e.preventDefault();
    setPayError(null);
    if (!selectedStudent) {
      setPayError('শিক্ষার্থী নির্বাচন করুন।');
      return;
    }
    const parsedAmt = Number(amount.replace(/[৳,\s]/g, ''));
    if (!Number.isFinite(parsedAmt) || parsedAmt <= 0) {
      setPayError('সঠিক টাকার পরিমাণ লিখুন।');
      return;
    }
    if (onRequireTxPin) {
      onRequireTxPin(
        `পেমেন্ট গ্রহণ: ${selectedStudent.name} (${formatCurrency(parsedAmt)})`,
        () => executePaymentSubmit(true)
      );
    } else {
      executePaymentSubmit(false);
    }
  };

  const handleSubmitOtherFee = (e: React.FormEvent) => {
    e.preventDefault();
    setOfError(null);
    if (!ofTitle.trim()) {
      setOfError('ফি-এর নাম / শিরোনাম লিখুন।');
      return;
    }
    const parsed = Number(ofAmount.replace(/[৳,\s]/g, ''));
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setOfError('সঠিক টাকার পরিমাণ লিখুন।');
      return;
    }
    if (!ofTargetId) {
      setOfError('যাদের জন্য ফি প্রযোজ্য তাদের নির্বাচন করুন।');
      return;
    }
    onCreateOtherFee({
      title: ofTitle.trim(),
      category: ofCategory,
      amount: Math.round(parsed),
      assignedScope: ofScope,
      targetId: ofTargetId,
      dueDateISO: ofDueDate || undefined,
      note: ofNote.trim() || undefined,
    });
    setOfTitle('');
    setOfAmount('');
    setOfDueDate('');
    setOfNote('');
  };

  const filteredLedgerPayments = useMemo(() => {
    const q = ledgerQuery.trim().toLowerCase();
    return data.payments.filter((p) => {
      if (ledgerTab === 'tuition' && p.feeType !== 'tuition') return false;
      if (ledgerTab === 'other' && p.feeType !== 'other') return false;
      if (!q) return true;
      return (
        p.studentNameSnapshot.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q) ||
        p.receiptNo.toLowerCase().includes(q) ||
        (p.systemTransactionId || '').toLowerCase().includes(q) ||
        (p.mobileProvider || '').toLowerCase().includes(q) ||
        (p.transactionId || '').toLowerCase().includes(q) ||
        (p.note || '').toLowerCase().includes(q)
      );
    });
  }, [data.payments, ledgerTab, ledgerQuery]);

  const monthKeyOptions = useMemo(() => {
    const base = buildMonthKeyOptions(activeMonthKey, 11, 3);
    if (!base.some((m) => m.key === selectedMonthKey)) {
      base.push({ key: selectedMonthKey, label: formatMonthLabelBn(selectedMonthKey) });
    }
    return base;
  }, [activeMonthKey, selectedMonthKey]);

  return (
    <div className="space-y-4">
      {/* Sub-navigation bar */}
      <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar pb-0.5 no-print">
        {SUB_TABS.map((t) => {
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onSubTabChange(t.id)}
              className={`px-2.5 sm:px-4 min-h-[38px] sm:min-h-[40px] rounded-xl text-[11px] sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                active
                  ? 'bg-[#0F6B50] text-white'
                  : 'bg-white border border-[#DCE6E1] text-[#445C53] hover:bg-[#EAF2EE]'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* ========================= 1. REVISED PAYMENT FORM ========================= */}
      {subTab === 'collect' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <form
            onSubmit={handleSubmitPayment}
            className="lg:col-span-6 bg-white rounded-2xl border border-[#DCE6E1] p-4 sm:p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#11221B]">পেমেন্ট গ্রহণ ও রেকর্ড</h2>
                <p className="text-xs text-[#687E76] mt-0.5">
                  শুধু হিসাব সংরক্ষণের জন্য — কোনো অনলাইন গেটওয়ে নয়।
                </p>
              </div>
              <span className="w-9 h-9 rounded-xl bg-[#E3F2EC] text-[#0B533E] flex items-center justify-center shrink-0">
                <CreditCard className="w-4.5 h-4.5" />
              </span>
            </div>

            {payError && (
              <div className="p-3 rounded-xl bg-[#FEECEC] text-[#B91C1C] text-xs font-medium">
                {payError}
              </div>
            )}

            {activeStudents.length === 0 && (
              <div className="p-3 rounded-xl bg-[#FEF3E2] text-[#B45309] text-xs font-medium">
                এখনো কোনো সক্রিয় শিক্ষার্থী নেই। পেমেন্ট এন্ট্রি করতে আগে ক্লাস, ব্যাচ ও শিক্ষার্থী যোগ করুন।
              </div>
            )}

            {/* Student & Date */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 space-y-1">
                <label htmlFor="pay-student" className="text-xs font-semibold text-[#445C53]">
                  শিক্ষার্থীর নাম
                </label>
                <div className="relative">
                  <select
                    id="pay-student"
                    value={selectedStudent?.id || ''}
                    onChange={(e) => {
                      setSelectedStudentId(e.target.value);
                      setPayError(null);
                    }}
                    className="w-full min-h-[44px] pl-3 pr-9 rounded-xl border border-[#DCE6E1] bg-white text-sm text-[#11221B] appearance-none outline-none focus:border-[#0F6B50]"
                  >
                    {activeStudents.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.className})
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-[#687E76] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="pay-date" className="text-xs font-semibold text-[#445C53] flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#0F6B50]" />
                    {isHistoricalEntry ? 'প্রকৃত পেমেন্ট তারিখ' : 'স্বয়ংক্রিয় তারিখ ও সময়'}
                  </label>
                  <label className="inline-flex items-center gap-1 text-[10px] font-bold text-[#687E76] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isHistoricalEntry}
                      onChange={(e) => {
                        setIsHistoricalEntry(e.target.checked);
                        if (!e.target.checked) setDateISO(getTodayISO());
                      }}
                      className="w-3.5 h-3.5 accent-[#F97316]"
                    />
                    পুরোনো এন্ট্রি
                  </label>
                </div>
                {isHistoricalEntry ? (
                  <input
                    id="pay-date"
                    type="date"
                    value={dateISO}
                    onChange={(e) => setDateISO(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#F97316] bg-[#FFF2E6]/60 text-xs sm:text-sm font-mono text-[#11221B] outline-none"
                  />
                ) : (
                  (() => {
                    const live = capturePaymentTimestamp(new Date(), data.settings.timeZone);
                    const lang = data.settings.language === 'en' ? 'en' : 'bn';
                    const timeFmt = data.settings.timeFormat === '24h' ? '24h' : '12h';
                    const timeText = timeFmt === '24h' ? live.paymentTime24.slice(0, 5) : live.paymentTimeLabel;
                    const dayText = lang === 'en' ? live.paymentWeekdayEn : live.paymentWeekdayBn;
                    return (
                      <div className="w-full min-h-[44px] px-3 rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] flex items-center justify-between gap-2 text-xs font-mono text-[#0B533E] font-bold">
                        <span>{live.paymentDateFormatted} · {dayText}</span>
                        <span>{timeText}</span>
                      </div>
                    );
                  })()
                )}
              </div>
            </div>

            {/* Selected student due + months paid/due snapshot */}
            {selectedStudent && selectedLedger && selectedMonthTracking && (
              <div className="space-y-2 p-3 rounded-xl bg-[#F4F7F5] border border-[#DCE6E1] text-xs">
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <p className="text-[#687E76]">বেতন বাকি</p>
                    <p
                      className={`font-bold font-mono tabular-nums mt-0.5 ${
                        selectedLedger.totalTuitionDue > 0
                          ? 'text-[#B91C1C]'
                          : 'text-[#0F6B50]'
                      }`}
                    >
                      {formatCurrency(selectedLedger.totalTuitionDue)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#687E76]">অন্যান্য ফি বাকি</p>
                    <p
                      className={`font-bold font-mono tabular-nums mt-0.5 ${
                        selectedLedger.otherFeesDue > 0
                          ? 'text-[#B45309]'
                          : 'text-[#0F6B50]'
                      }`}
                    >
                      {formatCurrency(selectedLedger.otherFeesDue)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#687E76]">মোট বকেয়া</p>
                    <p
                      className={`font-bold font-mono tabular-nums mt-0.5 ${
                        selectedLedger.totalDueAll > 0
                          ? 'text-[#11221B]'
                          : 'text-[#0F6B50]'
                      }`}
                    >
                      {formatCurrency(selectedLedger.totalDueAll)}
                    </p>
                  </div>
                </div>
                <div className="pt-2 border-t border-[#DCE6E1] flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="text-[#0B533E] font-semibold">
                    পরিশোধ: {selectedMonthTracking.paidMonthsCount} মাস · বাকি:{' '}
                    <span className={selectedMonthTracking.dueMonthsCount > 0 ? 'text-[#B91C1C]' : 'text-[#0F6B50]'}>
                      {selectedMonthTracking.dueMonthsCount} মাস
                    </span>
                  </span>
                  <span className="font-mono text-[#445C53]">
                    মোট আদায়: <strong>{formatCurrency(selectedMonthTracking.totalCollectedAllTime)}</strong>
                  </span>
                </div>
              </div>
            )}

            {/* Fee Type Toggle (Strictly Separate Ledgers) */}
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-[#445C53]">ফি-এর ধরন (আলাদা লেজার)</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setFeeType('tuition')}
                  className={`min-h-[42px] px-3 rounded-xl text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
                    feeType === 'tuition'
                      ? 'bg-[#E3F2EC] border-[#0F6B50] text-[#0B533E]'
                      : 'bg-white border-[#DCE6E1] text-[#445C53]'
                  }`}
                >
                  মাসিক বেতন (Tuition)
                </button>
                <button
                  type="button"
                  onClick={() => setFeeType('other')}
                  className={`min-h-[42px] px-3 rounded-xl text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
                    feeType === 'other'
                      ? 'bg-[#FEF3E2] border-[#B45309] text-[#B45309]'
                      : 'bg-white border-[#DCE6E1] text-[#445C53]'
                  }`}
                >
                  অন্যান্য ফি (Other Fee)
                </button>
              </div>
            </div>

            {/* Target Month Selector (Multi-month checkboxes for Tuition, single select for Other Fees) */}
            {feeType === 'tuition' ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#445C53]">
                    কোন মাসের বেতন (একাধিক মাস নির্বাচন করা যাবে)
                  </span>
                  <span className="text-[11px] font-bold text-[#0F6B50]">
                    {selectedMonthKeys.length}টি মাস
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-[130px] overflow-y-auto p-2 rounded-xl border border-[#DCE6E1] bg-[#F4F7F5]">
                  {monthKeyOptions.map((m) => {
                    const checked = selectedMonthKeys.includes(m.key);
                    const mRow = selectedMonthTracking?.months.find(
                      (x) => x.monthKey === m.key
                    );
                    const tag =
                      mRow?.status === 'paid'
                        ? '✓'
                        : mRow?.status === 'partial'
                          ? `• বাকি ${mRow.due}`
                          : m.key > activeMonthKey
                            ? 'অগ্রিম'
                            : m.key === activeMonthKey
                              ? 'চলতি'
                              : 'বাকি';
                    return (
                      <button
                        key={m.key}
                        type="button"
                        onClick={() => handleToggleMonthKey(m.key)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                          checked
                            ? 'bg-[#0F6B50] border-[#0F6B50] text-white'
                            : 'bg-white border-[#DCE6E1] text-[#445C53] hover:border-[#0F6B50]'
                        }`}
                      >
                        {m.label} ({tag})
                      </button>
                    );
                  })}
                </div>
                {(() => {
                  const parsedNum = Number(amount.replace(/[৳,\s]/g, ''));
                  if (!selectedStudent || !selectedLedger || !Number.isFinite(parsedNum) || parsedNum <= 0) {
                    return null;
                  }
                  const expectedTotal =
                    selectedMonthKeys.length > 1
                      ? selectedMonthKeys.length * selectedLedger.effectiveMonthlyFee
                      : selectedLedger.totalTuitionDue;
                  const surplus = parsedNum - expectedTotal;
                  if (surplus > 0) {
                    return (
                      <p className="px-3 py-1.5 rounded-lg bg-[#E3F2EC] text-[#0B533E] text-[11px] font-bold">
                        অতিরিক্ত {formatCurrency(surplus)} শিক্ষার্থীর ক্রেডিট ব্যালেন্সে জমা হবে।
                      </p>
                    );
                  }
                  return null;
                })()}
              </div>
            ) : (
              <div className="space-y-1">
                <label htmlFor="pay-month" className="text-xs font-semibold text-[#445C53]">
                  কোন মাসের ফি জমা নিচ্ছেন
                </label>
                <div className="relative">
                  <select
                    id="pay-month"
                    value={selectedMonthKey}
                    onChange={(e) => {
                      setSelectedMonthKey(e.target.value);
                      setSelectedMonthKeys([e.target.value]);
                    }}
                    className="w-full min-h-[44px] pl-3 pr-9 rounded-xl border border-[#DCE6E1] bg-white text-sm text-[#11221B] appearance-none outline-none focus:border-[#0F6B50]"
                  >
                    {monthKeyOptions.map((m) => (
                      <option key={m.key} value={m.key}>
                        {m.label}
                        {m.key === activeMonthKey
                          ? ' (চলতি মাস)'
                          : m.key > activeMonthKey
                            ? ' (অগ্রিম)'
                            : ''}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-[#687E76] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
            )}

            {feeType === 'other' && (
              <div className="space-y-1">
                <label htmlFor="pay-other-fee" className="text-xs font-semibold text-[#445C53]">
                  নির্ধারিত অন্যান্য ফি
                </label>
                {studentOtherFees.length === 0 ? (
                  <div className="p-3 rounded-xl bg-[#FEF3E2] text-[#B45309] text-xs flex items-center justify-between gap-2">
                    <span>কোনো অন্যান্য ফি তৈরি করা নেই।</span>
                    <button
                      type="button"
                      onClick={() => onSubTabChange('other_fees')}
                      className="font-bold underline cursor-pointer shrink-0"
                    >
                      ফি তৈরি করুন
                    </button>
                  </div>
                ) : (
                  <div className="relative">
                    <select
                      id="pay-other-fee"
                      value={selectedOtherFeeId}
                      onChange={(e) => {
                        setSelectedOtherFeeId(e.target.value);
                        const match = studentOtherFees.find(
                          (d) => d.feeItem.id === e.target.value
                        );
                        if (match && match.dueAmount > 0) {
                          setAmount(String(match.dueAmount));
                        }
                      }}
                      className="w-full min-h-[44px] pl-3 pr-9 rounded-xl border border-[#DCE6E1] bg-white text-sm text-[#11221B] appearance-none outline-none focus:border-[#0F6B50]"
                    >
                      {studentOtherFees.map((d) => (
                        <option key={d.feeItem.id} value={d.feeItem.id}>
                          {d.feeItem.title} — বাকি {formatCurrency(d.dueAmount)}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-[#687E76] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                )}
              </div>
            )}

            {/* Amount + Quick chips */}
            <div className="space-y-2">
              <label htmlFor="pay-amount" className="text-xs font-semibold text-[#445C53]">
                টাকার পরিমাণ (৳)
              </label>
              <input
                id="pay-amount"
                type="number"
                inputMode="numeric"
                min={1}
                placeholder="যেমন: 1500"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#DCE6E1] text-base font-bold font-mono tabular-nums text-[#11221B] outline-none focus:border-[#0F6B50]"
              />
              <div className="flex flex-wrap gap-1.5">
                {feeType === 'tuition' && selectedLedger && selectedLedger.totalTuitionDue > 0 && (
                  <button
                    type="button"
                    onClick={() => setAmount(String(selectedLedger.totalTuitionDue))}
                    className="px-2.5 py-1 rounded-lg bg-[#E3F2EC] text-[#0B533E] text-xs font-semibold font-mono cursor-pointer"
                  >
                    পূর্ণ বকেয়া ({formatCurrency(selectedLedger.totalTuitionDue)})
                  </button>
                )}
                {feeType === 'other' && currentSelectedOtherFeeDue > 0 && (
                  <button
                    type="button"
                    onClick={() => setAmount(String(currentSelectedOtherFeeDue))}
                    className="px-2.5 py-1 rounded-lg bg-[#FEF3E2] text-[#B45309] text-xs font-semibold font-mono cursor-pointer"
                  >
                    পূর্ণ বাকি ({formatCurrency(currentSelectedOtherFeeDue)})
                  </button>
                )}
                {[500, 1000, 1500].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setAmount(String(v))}
                    className="px-2.5 py-1 rounded-lg bg-[#F4F7F5] border border-[#DCE6E1] text-[#445C53] text-xs font-semibold font-mono cursor-pointer"
                  >
                    ৳ {v}
                  </button>
                ))}
              </div>
            </div>

            {/* Revised Method: Cash OR Mobile Banking */}
            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-[#445C53]">পেমেন্ট মাধ্যম</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMethod('cash')}
                  className={`min-h-[42px] px-3 rounded-xl text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
                    method === 'cash'
                      ? 'bg-[#0F6B50] border-[#0F6B50] text-white'
                      : 'bg-white border-[#DCE6E1] text-[#445C53]'
                  }`}
                >
                  Cash (নগদ)
                </button>
                <button
                  type="button"
                  onClick={() => setMethod('mobile_banking')}
                  className={`min-h-[42px] px-3 rounded-xl text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
                    method === 'mobile_banking'
                      ? 'bg-[#0F6B50] border-[#0F6B50] text-white'
                      : 'bg-white border-[#DCE6E1] text-[#445C53]'
                  }`}
                >
                  Mobile Banking
                </button>
              </div>

              {method === 'mobile_banking' && (
                <div className="p-3 rounded-xl bg-[#F4F7F5] border border-[#DCE6E1] space-y-3">
                  <div className="grid grid-cols-2 gap-1.5">
                    {MOBILE_PROVIDERS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setMobileProvider(p.id)}
                        className={`min-h-[36px] px-2.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                          mobileProvider === p.id
                            ? 'bg-white border-[#0F6B50] text-[#0B533E]'
                            : 'bg-white/60 border-[#DCE6E1] text-[#687E76]'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="pay-trx" className="text-xs font-semibold text-[#445C53]">
                      Transaction ID (ঐচ্ছিক)
                    </label>
                    <input
                      id="pay-trx"
                      type="text"
                      placeholder="যেমন: BKX90821A"
                      value={transactionId}
                      onChange={(e) => setTransactionId(e.target.value)}
                      className="w-full min-h-[40px] px-3 rounded-xl border border-[#DCE6E1] bg-white text-xs sm:text-sm font-mono text-[#11221B] outline-none focus:border-[#0F6B50]"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Reference / Note */}
            <div className="space-y-1">
              <label htmlFor="pay-note" className="text-xs font-semibold text-[#445C53]">
                রেফারেন্স / নোট (ঐচ্ছিক)
              </label>
              <input
                id="pay-note"
                type="text"
                placeholder="যেমন: বাকি টাকা আগামী সপ্তাহে"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#DCE6E1] text-sm text-[#11221B] outline-none focus:border-[#0F6B50]"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-[#0F6B50] hover:bg-[#0B533E] text-white text-sm font-bold transition-colors cursor-pointer"
            >
              পেমেন্ট সংরক্ষণ ও রশিদ তৈরি করুন
            </button>
          </form>

          {/* Recent Receipts List */}
          <div className="lg:col-span-6 bg-white rounded-2xl border border-[#DCE6E1] overflow-hidden">
            <div className="px-4 py-3.5 border-b border-[#EAF2EE] flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#11221B]">সাম্প্রতিক রশিদ সমূহ</h3>
              <button
                type="button"
                onClick={() => onSubTabChange('ledger')}
                className="text-xs font-semibold text-[#0F6B50] hover:underline cursor-pointer"
              >
                পূর্ণ লেজার দেখুন
              </button>
            </div>

            {data.payments.length === 0 ? (
              <p className="p-6 text-center text-sm text-[#687E76]">
                এখনো কোনো পেমেন্ট এন্ট্রি হয়নি।
              </p>
            ) : (
              <div className="divide-y divide-[#EAF2EE] max-h-[600px] overflow-y-auto">
                {data.payments.slice(0, 12).map((p) => {
                  const isVoided = !isActiveRecord(p);
                  const isDup = duplicatePaymentIds.has(p.id);
                  return (
                    <div
                      key={p.id}
                      className={`px-4 py-3 flex items-start justify-between gap-3 transition-colors ${
                        isVoided ? 'bg-[#F4F7F5]/75 opacity-75' : 'hover:bg-[#F4F7F5]/60'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={() => onSelectStudent(p.studentId)}
                            className="text-sm font-semibold text-[#11221B] hover:text-[#0F6B50] truncate cursor-pointer"
                          >
                            {p.studentNameSnapshot}
                          </button>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                              p.feeType === 'tuition'
                                ? 'bg-[#E3F2EC] text-[#0B533E]'
                                : 'bg-[#FEF3E2] text-[#B45309]'
                            }`}
                          >
                            {p.feeType === 'tuition' ? 'বেতন' : 'অন্যান্য'}
                          </span>
                          {isVoided && (
                            <span className="px-1.5 py-0.5 rounded bg-[#E5E7EB] text-[#4B5563] text-[10px] font-bold">
                              বাতিল (Void)
                            </span>
                          )}
                          {isDup && !isVoided && (
                            <span className="px-1.5 py-0.5 rounded bg-[#FEF3C7] text-[#B45309] text-[10px] font-bold">
                              সম্ভাব্য ডুপ্লিকেট
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#687E76] mt-0.5 truncate">
                          {p.categoryLabel} · {getShortMethodBn(p.method, p.mobileProvider)}
                          {p.transactionId ? ` · ${p.transactionId}` : ''}
                        </p>
                        <p className="text-[11px] text-[#687E76] font-mono mt-0.5 flex flex-wrap items-center gap-x-1">
                          <span>{p.receiptNo}</span>
                          {p.systemTransactionId ? <span>· {p.systemTransactionId}</span> : null}
                          <span>
                            ·{' '}
                            {
                              formatPaymentTimestampDisplay(
                                p,
                                data.settings.language === 'en' ? 'en' : 'bn',
                                data.settings.timeFormat === '24h' ? '24h' : '12h'
                              ).fullText
                            }
                          </span>
                          {p.isHistoricalEntry && (
                            <span className="px-1 py-0.5 rounded bg-[#FFF2E6] text-[#9A3412] text-[9px] font-bold">
                              ঐতিহাসিক
                            </span>
                          )}
                        </p>
                        {p.creditAdded && p.creditAdded > 0 && !isVoided && (
                          <p className="text-[10px] font-bold text-[#0F6B50] mt-0.5">
                            +{formatCurrency(p.creditAdded)} ক্রেডিট ব্যালেন্সে জমা
                          </p>
                        )}
                        {isVoided && p.voidReason && (
                          <p className="text-[11px] text-[#B91C1C] mt-0.5">
                            কারণ: {p.voidReason}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-col items-end gap-1.5 shrink-0">
                        <p
                          className={`text-sm font-bold font-mono tabular-nums ${
                            isVoided ? 'line-through text-[#687E76]' : 'text-[#0F6B50]'
                          }`}
                        >
                          {formatCurrency(p.amount)}
                        </p>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onOpenReceipt(p)}
                            className="px-2 py-1 rounded-lg bg-[#EAF2EE] text-[#0B533E] text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <Receipt className="w-3 h-3" />
                            রশিদ
                          </button>
                          {!isVoided && (
                            <>
                              <button
                                type="button"
                                onClick={() => setEditingPayment(p)}
                                aria-label="পেমেন্ট সংশোধন করুন"
                                title="সংশোধন"
                                className="w-7 h-7 rounded-lg bg-[#E3F2EC] text-[#0F6B50] flex items-center justify-center cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setVoidingPayment(p)}
                                aria-label="পেমেন্ট বাতিল করুন"
                                title="বাতিল (Void)"
                                className="w-7 h-7 rounded-lg bg-[#FEECEC] text-[#B91C1C] flex items-center justify-center cursor-pointer"
                              >
                                <Ban className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================= 2. OTHER FEES MANAGEMENT ========================= */}
      {subTab === 'other_fees' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <form
            onSubmit={handleSubmitOtherFee}
            className="lg:col-span-5 bg-white rounded-2xl border border-[#DCE6E1] p-4 sm:p-5 space-y-3.5"
          >
            <div>
              <h2 className="text-base font-bold text-[#11221B]">নতুন অন্যান্য ফি তৈরি ও Assign</h2>
              <p className="text-xs text-[#687E76] mt-0.5">
                মাসিক বেতন থেকে সম্পূর্ণ আলাদা খাত হিসেবে হিসাব থাকবে।
              </p>
            </div>

            {ofError && (
              <div className="p-3 rounded-xl bg-[#FEECEC] text-[#B91C1C] text-xs font-medium">
                {ofError}
              </div>
            )}

            <div className="space-y-1">
              <label htmlFor="of-title" className="text-xs font-semibold text-[#445C53]">
                ফি-এর শিরোনাম
              </label>
              <input
                id="of-title"
                type="text"
                placeholder={`যেমন: বার্ষিক পরীক্ষার ফি ${toBnDigits(getLocalYear())}`}
                value={ofTitle}
                onChange={(e) => setOfTitle(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#DCE6E1] text-sm text-[#11221B] outline-none focus:border-[#0F6B50]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="of-cat" className="text-xs font-semibold text-[#445C53]">
                  ক্যাটাগরি
                </label>
                <div className="relative">
                  <select
                    id="of-cat"
                    value={ofCategory}
                    onChange={(e) => setOfCategory(e.target.value as OtherFeeCategory)}
                    className="w-full min-h-[42px] pl-3 pr-8 rounded-xl border border-[#DCE6E1] bg-white text-xs sm:text-sm text-[#11221B] appearance-none outline-none focus:border-[#0F6B50]"
                  >
                    {OTHER_FEE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-[#687E76] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
              <div className="space-y-1">
                <label htmlFor="of-amount" className="text-xs font-semibold text-[#445C53]">
                  পরিমাণ (৳)
                </label>
                <input
                  id="of-amount"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  placeholder="300"
                  value={ofAmount}
                  onChange={(e) => setOfAmount(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#DCE6E1] text-sm font-mono text-[#11221B] outline-none focus:border-[#0F6B50]"
                />
              </div>
            </div>

            {/* Scope selector */}
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-[#445C53]">কাদের জন্য প্রযোজ্য (Assign)</p>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'batch', label: 'ব্যাচ' },
                    { id: 'class', label: 'ক্লাস' },
                    { id: 'student', label: 'শিক্ষার্থী' },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleScopeChange(s.id)}
                    className={`min-h-[38px] rounded-xl text-xs font-semibold border cursor-pointer ${
                      ofScope === s.id
                        ? 'bg-[#E3F2EC] border-[#0F6B50] text-[#0B533E]'
                        : 'bg-white border-[#DCE6E1] text-[#445C53]'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              <div className="relative">
                <select
                  aria-label="টার্গেট নির্বাচন"
                  value={ofTargetId}
                  onChange={(e) => setOfTargetId(e.target.value)}
                  className="w-full min-h-[42px] pl-3 pr-8 rounded-xl border border-[#DCE6E1] bg-white text-sm text-[#11221B] appearance-none outline-none focus:border-[#0F6B50]"
                >
                  {ofScope === 'batch' &&
                    data.batches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({b.className})
                      </option>
                    ))}
                  {ofScope === 'class' &&
                    data.classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  {ofScope === 'student' &&
                    activeStudents.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.className})
                      </option>
                    ))}
                </select>
                <ChevronDown className="w-4 h-4 text-[#687E76] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="of-due" className="text-xs font-semibold text-[#445C53]">
                  শেষ তারিখ (ঐচ্ছিক)
                </label>
                <input
                  id="of-due"
                  type="date"
                  value={ofDueDate}
                  onChange={(e) => setOfDueDate(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#DCE6E1] text-xs font-mono text-[#11221B] outline-none focus:border-[#0F6B50]"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="of-note" className="text-xs font-semibold text-[#445C53]">
                  নোট (ঐচ্ছিক)
                </label>
                <input
                  id="of-note"
                  type="text"
                  placeholder="সংক্ষিপ্ত তথ্য"
                  value={ofNote}
                  onChange={(e) => setOfNote(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#DCE6E1] text-sm text-[#11221B] outline-none focus:border-[#0F6B50]"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-[#0F6B50] hover:bg-[#0B533E] text-white text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              ফি তৈরি ও Assign করুন
            </button>
          </form>

          {/* Existing Other Fee Items */}
          <div className="lg:col-span-7 space-y-3">
            {data.otherFeeItems.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#DCE6E1] p-8 text-center text-sm text-[#687E76]">
                এখনো কোনো অন্যান্য ফি তৈরি করা হয়নি।
              </div>
            ) : (
              data.otherFeeItems.map((item) => {
                const assignedCount = item.studentIds.length;
                const collected = item.studentIds.reduce(
                  (sum, sid) => sum + Math.min(item.amount, item.paidByStudent[sid] || 0),
                  0
                );
                const expected = assignedCount * item.amount;
                const dueTotal = Math.max(0, expected - collected);
                const unpaidIds = item.studentIds.filter(
                  (sid) => (item.paidByStudent[sid] || 0) < item.amount
                );
                const paidCount = assignedCount - unpaidIds.length;
                const pct = expected > 0 ? Math.round((collected / expected) * 100) : 0;

                const scopeLabel =
                  item.assignedScope === 'batch'
                    ? `ব্যাচ: ${getBatchName(data.batches, item.targetId)}`
                    : item.assignedScope === 'class'
                      ? `ক্লাস: ${data.classes.find((c) => c.id === item.targetId)?.name || '—'}`
                      : `শিক্ষার্থী: ${data.students.find((s) => s.id === item.targetId)?.name || '—'}`;

                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-2xl border border-[#DCE6E1] p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2 py-0.5 rounded-md bg-[#FEF3E2] text-[#B45309] text-[11px] font-semibold">
                            {item.category}
                          </span>
                          {item.dueDateISO && (
                            <span className="text-[11px] text-[#687E76] font-mono">
                              শেষ: {formatDateBn(item.dueDateISO)}
                            </span>
                          )}
                        </div>
                        <h3 className="text-sm sm:text-base font-bold text-[#11221B] mt-1">
                          {item.title}
                        </h3>
                        <p className="text-xs text-[#687E76]">{scopeLabel}</p>
                      </div>
                      <div className="flex items-start gap-2 shrink-0">
                        <div className="text-right">
                          <p className="text-sm font-bold font-mono tabular-nums text-[#11221B]">
                            {formatCurrency(item.amount)}
                          </p>
                          <p className="text-[11px] text-[#687E76]">জনপ্রতি</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteOtherFee(item)}
                          aria-label={`${item.title} মুছুন`}
                          className="w-8 h-8 rounded-lg bg-[#FEECEC] text-[#B91C1C] flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                        <span className="text-[#0F6B50] font-semibold">
                          আদায়: {formatCurrency(collected)} ({paidCount}/{assignedCount} জন)
                        </span>
                        <span className="text-[#B45309] font-semibold">
                          বাকি: {formatCurrency(dueTotal)}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#EAF2EE] overflow-hidden">
                        <div
                          className="h-full bg-[#0F6B50] rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    {unpaidIds.length > 0 && (
                      <div className="pt-2 border-t border-[#EAF2EE] flex flex-wrap gap-1.5">
                        {unpaidIds.slice(0, 6).map((sid) => {
                          const stu = data.students.find((s) => s.id === sid);
                          if (!stu) return null;
                          const rem = Math.max(0, item.amount - (item.paidByStudent[sid] || 0));
                          return (
                            <button
                              key={sid}
                              type="button"
                              onClick={() => {
                                setSelectedStudentId(sid);
                                setFeeType('other');
                                setSelectedOtherFeeId(item.id);
                                setAmount(String(rem));
                                onSubTabChange('collect');
                              }}
                              className="px-2.5 py-1 rounded-lg bg-[#F4F7F5] border border-[#DCE6E1] hover:border-[#0F6B50] text-[11px] font-medium text-[#11221B] cursor-pointer"
                            >
                              {stu.name} · {formatCurrency(rem)}
                            </button>
                          );
                        })}
                        {unpaidIds.length > 6 && (
                          <span className="px-2 py-1 text-[11px] text-[#687E76]">
                            +{unpaidIds.length - 6} জন
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ========================= 3. SEPARATE FINANCIAL LEDGER ========================= */}
      {subTab === 'ledger' && (
        <div className="space-y-3">
          <div className="bg-white rounded-2xl border border-[#DCE6E1] p-4 space-y-3 no-print">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {(
                  [
                    { id: 'all', label: 'সব লেনদেন' },
                    { id: 'tuition', label: 'মাসিক বেতন লেজার' },
                    { id: 'other', label: 'অন্যান্য ফি লেজার' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setLedgerTab(t.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer ${
                      ledgerTab === t.id
                        ? 'bg-[#0F6B50] text-white'
                        : 'bg-[#EAF2EE] text-[#445C53]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    downloadTextFile(
                      exportLedgerCSV(data),
                      `ledger-${getTodayISO()}.csv`
                    );
                    onToast('লেজার CSV ডাউনলোড হয়েছে');
                  }}
                  className="px-3 min-h-[38px] rounded-xl bg-[#E3F2EC] text-[#0B533E] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  লেজার CSV
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 min-h-[38px] rounded-xl bg-[#0F6B50] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  PDF / প্রিন্ট
                </button>
              </div>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-[#687E76] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={ledgerQuery}
                onChange={(e) => setLedgerQuery(e.target.value)}
                placeholder="নাম, রশিদ নং, খাত বা Transaction ID দিয়ে খুঁজুন..."
                className="w-full min-h-[42px] pl-9 pr-9 rounded-xl border border-[#DCE6E1] text-sm text-[#11221B] outline-none focus:border-[#0F6B50]"
              />
              {ledgerQuery && (
                <button
                  type="button"
                  onClick={() => setLedgerQuery('')}
                  aria-label="সার্চ মুছুন"
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-[#687E76] absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Separate Totals Strip */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="bg-white rounded-2xl border border-[#DCE6E1] p-3">
              <p className="text-[11px] text-[#687E76]">বেতন আদায়</p>
              <p className="text-sm sm:text-base font-bold font-mono tabular-nums text-[#0F6B50] mt-0.5">
                {formatCurrency(summary.tuitionCollected)}
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-[#DCE6E1] p-3">
              <p className="text-[11px] text-[#687E76]">অন্যান্য ফি আদায়</p>
              <p className="text-sm sm:text-base font-bold font-mono tabular-nums text-[#B45309] mt-0.5">
                {formatCurrency(summary.otherFeeCollected)}
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-[#DCE6E1] p-3">
              <p className="text-[11px] text-[#687E76]">সর্বমোট আদায়</p>
              <p className="text-sm sm:text-base font-bold font-mono tabular-nums text-[#11221B] mt-0.5">
                {formatCurrency(summary.totalCollected)}
              </p>
            </div>
          </div>

          {/* Ledger Table / List */}
          <div className="bg-white rounded-2xl border border-[#DCE6E1] overflow-hidden print-surface">
            <div className="px-4 py-3 border-b border-[#EAF2EE] flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#11221B]">
                আর্থিক লেজার ({filteredLedgerPayments.length}টি এন্ট্রি)
              </h3>
              <span className="text-xs font-mono font-bold text-[#0F6B50] tabular-nums">
                {formatCurrency(
                  filteredLedgerPayments
                    .filter(isActiveRecord)
                    .reduce((sum, p) => sum + p.amount, 0)
                )}
              </span>
            </div>

            {filteredLedgerPayments.length === 0 ? (
              <p className="p-8 text-center text-sm text-[#687E76]">
                কোনো লেনদেন পাওয়া যায়নি।
              </p>
            ) : (
              <div className="divide-y divide-[#EAF2EE]">
                {filteredLedgerPayments.map((p) => {
                  const isVoided = !isActiveRecord(p);
                  const isDup = duplicatePaymentIds.has(p.id);
                  return (
                    <div
                      key={p.id}
                      className={`px-4 py-3 flex items-start justify-between gap-3 ${
                        isVoided ? 'bg-[#F4F7F5]/75 opacity-75' : ''
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-sm font-semibold text-[#11221B]">
                            {p.studentNameSnapshot}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                              p.feeType === 'tuition'
                                ? 'bg-[#E3F2EC] text-[#0B533E]'
                                : 'bg-[#FEF3E2] text-[#B45309]'
                            }`}
                          >
                            {p.feeType === 'tuition' ? 'মাসিক বেতন' : 'অন্যান্য ফি'}
                          </span>
                          {isVoided && (
                            <span className="px-1.5 py-0.5 rounded bg-[#E5E7EB] text-[#4B5563] text-[10px] font-bold">
                              বাতিল (Void)
                            </span>
                          )}
                          {isDup && !isVoided && (
                            <span className="px-1.5 py-0.5 rounded bg-[#FEF3C7] text-[#B45309] text-[10px] font-bold">
                              সম্ভাব্য ডুপ্লিকেট
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#445C53] mt-0.5">
                          {p.categoryLabel} · {p.monthLabel}
                        </p>
                        <p className="text-[11px] text-[#687E76] mt-0.5">
                          {getMethodDisplayBn(p.method, p.mobileProvider)}
                          {p.transactionId ? ` · Trx: ${p.transactionId}` : ''}
                          {p.note ? ` · ${p.note}` : ''}
                        </p>
                        <p className="text-[11px] text-[#687E76] font-mono mt-0.5 flex flex-wrap items-center gap-x-1">
                          <span>{p.receiptNo}</span>
                          {p.systemTransactionId ? <span>· {p.systemTransactionId}</span> : null}
                          <span>
                            ·{' '}
                            {
                              formatPaymentTimestampDisplay(
                                p,
                                data.settings.language === 'en' ? 'en' : 'bn',
                                data.settings.timeFormat === '24h' ? '24h' : '12h'
                              ).fullText
                            }
                          </span>
                          {p.isHistoricalEntry && (
                            <span className="px-1 py-0.5 rounded bg-[#FFF2E6] text-[#9A3412] text-[9px] font-bold">
                              ঐতিহাসিক
                            </span>
                          )}
                        </p>
                        {isVoided && p.voidReason && (
                          <p className="text-[11px] text-[#B91C1C] mt-0.5">
                            কারণ: {p.voidReason}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-col items-end gap-1.5 shrink-0">
                        <p
                          className={`text-sm font-bold font-mono tabular-nums ${
                            isVoided ? 'line-through text-[#687E76]' : 'text-[#0F6B50]'
                          }`}
                        >
                          {formatCurrency(p.amount)}
                        </p>
                        <div className="flex items-center gap-1 no-print">
                          <button
                            type="button"
                            onClick={() => onOpenReceipt(p)}
                            className="px-2 py-1 rounded-lg bg-[#EAF2EE] text-[#0B533E] text-[11px] font-semibold cursor-pointer"
                          >
                            রশিদ
                          </button>
                          {!isVoided && (
                            <>
                              <button
                                type="button"
                                onClick={() => setEditingPayment(p)}
                                aria-label="সংশোধন"
                                className="w-7 h-7 rounded-lg bg-[#E3F2EC] text-[#0F6B50] flex items-center justify-center cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setVoidingPayment(p)}
                                aria-label="বাতিল"
                                className="w-7 h-7 rounded-lg bg-[#FEECEC] text-[#B91C1C] flex items-center justify-center cursor-pointer"
                              >
                                <Ban className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================= 4. INCOME & EXPENSES ========================= */}
      {subTab === 'expenses' && (
        <IncomeExpenseTab
          data={data}
          summary={summary}
          onAddIncome={onAddIncome}
          onUpdateIncome={onUpdateIncome}
          onVoidIncome={onVoidIncome}
          onAddExpense={onAddExpense}
          onUpdateExpense={onUpdateExpense}
          onVoidExpense={onVoidExpense}
          onNotify={onToast}
        />
      )}

      {/* ========================= 4B. TEACHERS & PAYROLL ========================= */}
      {subTab === 'teachers' && (
        <TeachersPayrollTab
          data={data}
          onAddTeacher={onAddTeacher}
          onUpdateTeacher={onUpdateTeacher}
          onToggleTeacherActive={onToggleTeacherActive}
          onDeleteTeacher={onDeleteTeacher}
          onPaySalary={onPaySalary}
          onEditSalary={onEditSalary}
          onVoidSalary={onVoidSalary}
        />
      )}

      {/* ========================= 4C. REFUNDS ========================= */}
      {subTab === 'refunds' && (
        <RefundsTab
          data={data}
          summary={summary}
          onAddRefund={onAddRefund}
          onUpdateRefund={onUpdateRefund}
          onVoidRefund={onVoidRefund}
          onRequireTxPin={onRequireTxPin}
        />
      )}

      {/* ========================= 4D. AUDIT HISTORY ========================= */}
      {subTab === 'audit' && (
        <AuditHistoryTab
          data={data}
          onEditPayment={(p) => setEditingPayment(p)}
          onVoidPayment={(p) => setVoidingPayment(p)}
          onNotify={onToast}
        />
      )}

      {/* ========================= 5. REPORTS ========================= */}
      {subTab === 'reports' && (
        <div className="space-y-4 print-surface">
          {/* Print Header with BatchFee Branding */}
          <div className="hidden print:flex items-center gap-3 pb-3 border-b border-[#DCE6E1]">
            <img
              src={data.settings.logoDataUrl || '/batchfee-logo.png'}
              alt="BatchFee"
              className="w-10 h-10 rounded-xl object-contain shrink-0"
            />
            <div>
              <h2 className="text-lg font-bold text-[#11221B]">
                {data.settings.centerName || 'BatchFee'} — আর্থিক ও একাডেমিক রিপোর্ট
              </h2>
              <p className="text-xs text-[#687E76]">
                BatchFee · {data.settings.activeMonthLabel}
                {data.settings.phone ? ` · ${data.settings.phone}` : ''}
              </p>
            </div>
          </div>
          {/* Action bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 no-print">
            <h2 className="text-base font-bold text-[#11221B]">আর্থিক ও একাডেমিক রিপোর্ট</h2>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  downloadTextFile(
                    exportStudentsCSV(data),
                    `students-${getTodayISO()}.csv`
                  );
                  onToast('শিক্ষার্থী তালিকা CSV ডাউনলোড হয়েছে');
                }}
                className="px-3 min-h-[38px] rounded-xl bg-white border border-[#DCE6E1] text-[#445C53] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                শিক্ষার্থী CSV
              </button>
              <button
                type="button"
                onClick={() => {
                  downloadTextFile(
                    exportLedgerCSV(data),
                    `ledger-${getTodayISO()}.csv`
                  );
                  onToast('লেজার CSV ডাউনলোড হয়েছে');
                }}
                className="px-3 min-h-[38px] rounded-xl bg-[#E3F2EC] text-[#0B533E] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                লেজার CSV
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3 min-h-[38px] rounded-xl bg-[#0F6B50] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                PDF / প্রিন্ট
              </button>
            </div>
          </div>

          {/* Dynamic Unlimited Daily / Weekly / Monthly / Yearly Calendar Report */}
          <PeriodCalendarReport data={data} onToast={onToast} />

          {/* Daily / Monthly / 6-Month / Yearly Income */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            <div className="bg-white rounded-2xl border border-[#DCE6E1] p-3.5">
              <p className="text-[11px] sm:text-xs text-[#687E76]">আজকের আয়</p>
              <p className="text-sm sm:text-lg font-bold font-mono tabular-nums text-[#0F6B50] mt-1">
                {formatCurrency(summary.dailyIncome)}
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-[#DCE6E1] p-3.5">
              <p className="text-[11px] sm:text-xs text-[#687E76]">
                মাসিক আয় ({data.settings.activeMonthLabel})
              </p>
              <p className="text-sm sm:text-lg font-bold font-mono tabular-nums text-[#0F6B50] mt-1">
                {formatCurrency(summary.monthlyIncome)}
              </p>
              <p className="text-[10px] text-[#687E76] mt-0.5">
                মাস শেষে স্বয়ংক্রিয়ভাবে ০ হবে
              </p>
            </div>
            <div className="bg-[#E3F2EC] rounded-2xl border border-[#0F6B50]/20 p-3.5">
              <p className="text-[11px] sm:text-xs text-[#0B533E]">৬ মাসের আয়</p>
              <p className="text-sm sm:text-lg font-bold font-mono tabular-nums text-[#0B533E] mt-1">
                {formatCurrency(summary.sixMonthIncome)}
              </p>
              <p className="text-[10px] text-[#0B533E]/85 mt-0.5 font-mono">
                সম্ভাব্য: {formatCurrency(summary.sixMonthPotentialIncome)}
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-[#DCE6E1] p-3.5">
              <p className="text-[11px] sm:text-xs text-[#687E76]">বাৎসরিক আয়</p>
              <p className="text-sm sm:text-lg font-bold font-mono tabular-nums text-[#11221B] mt-1">
                {formatCurrency(summary.yearlyIncome)}
              </p>
              <p className="text-[10px] text-[#687E76] mt-0.5 font-mono">
                সম্ভাব্য: {formatCurrency(summary.yearlyPotentialIncome)}
              </p>
            </div>
          </div>

          {/* 6-Month Month-by-Month Income Breakdown */}
          <div className="bg-white rounded-2xl border border-[#DCE6E1] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#11221B]">
                গত ৬ মাসের মাসভিত্তিক আয়ের হিসাব
              </h3>
              <span className="text-[11px] font-mono text-[#0F6B50] font-semibold">
                মোট {formatCurrency(summary.sixMonthIncome)}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {monthlyBreakdown6M.map((pt) => {
                const maxVal = Math.max(
                  summary.monthlyExpectedTuition,
                  ...monthlyBreakdown6M.map((x) => x.totalIncome),
                  1
                );
                const pct = Math.min(100, Math.round((pt.totalIncome / maxVal) * 100));
                return (
                  <div
                    key={pt.monthKey}
                    className="p-3 rounded-xl bg-[#F4F7F5] border border-[#DCE6E1] space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#11221B] truncate">
                        {pt.label}
                      </span>
                      <span className="font-bold font-mono tabular-nums text-[#0F6B50] shrink-0">
                        {formatCurrency(pt.totalIncome)}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white overflow-hidden">
                      <div
                        className="h-full bg-[#0F6B50] rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="text-[10px] font-mono text-[#687E76]">
                      বেতন {formatCurrency(pt.tuitionIncome)} · ফি{' '}
                      {formatCurrency(pt.otherIncome)}
                      {pt.extraIncome > 0 ? ` · অন্যান্য ${formatCurrency(pt.extraIncome)}` : ''}{' '}
                      ({pt.count}টি)
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Comprehensive Profit / Expense / Refund / Teacher Salary Breakdown */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            <div className="bg-white rounded-2xl border border-[#DCE6E1] p-3.5">
              <p className="text-xs text-[#687E76]">অন্যান্য আয়</p>
              <p className="text-base font-bold font-mono tabular-nums text-[#0F6B50] mt-1">
                {formatCurrency(summary.extraIncomeTotal)}
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-[#DCE6E1] p-3.5">
              <p className="text-xs text-[#687E76]">মোট খরচ (সম্মানীসহ)</p>
              <p className="text-base font-bold font-mono tabular-nums text-[#B91C1C] mt-1">
                {formatCurrency(summary.totalExpense)}
              </p>
              <p className="text-[10px] text-[#687E76] mt-0.5 font-mono">
                শিক্ষক সম্মানী: {formatCurrency(summary.totalTeacherSalaryPaid)}
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-[#DCE6E1] p-3.5">
              <p className="text-xs text-[#687E76]">মোট রিফান্ড</p>
              <p className="text-base font-bold font-mono tabular-nums text-[#B45309] mt-1">
                {formatCurrency(summary.totalRefunds)}
              </p>
            </div>
            <div className="bg-[#0F6B50] rounded-2xl p-3.5 text-white">
              <p className="text-xs text-white/85">বর্তমান নিট ব্যালেন্স</p>
              <p className="text-base font-bold font-mono tabular-nums mt-1">
                {formatCurrency(summary.netBalance)}
              </p>
              <p className="text-[10px] text-white/80 mt-0.5 font-mono">
                মাসিক মুনাফা: {formatCurrency(summary.monthlyProfit)}
              </p>
            </div>
          </div>

          {/* Tuition vs Other Fee Breakdown */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            <div className="bg-white rounded-2xl border border-[#DCE6E1] p-3.5">
              <p className="text-xs text-[#687E76]">বেতন আদায়</p>
              <p className="text-base font-bold font-mono tabular-nums text-[#0F6B50] mt-1">
                {formatCurrency(summary.tuitionCollected)}
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-[#DCE6E1] p-3.5">
              <p className="text-xs text-[#687E76]">অন্যান্য ফি আদায়</p>
              <p className="text-base font-bold font-mono tabular-nums text-[#B45309] mt-1">
                {formatCurrency(summary.otherFeeCollected)}
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-[#DCE6E1] p-3.5">
              <p className="text-xs text-[#687E76]">বেতন বকেয়া</p>
              <p className="text-base font-bold font-mono tabular-nums text-[#B91C1C] mt-1">
                {formatCurrency(summary.tuitionDueTotal)}
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-[#DCE6E1] p-3.5">
              <p className="text-xs text-[#687E76]">অন্যান্য ফি বকেয়া</p>
              <p className="text-base font-bold font-mono tabular-nums text-[#B45309] mt-1">
                {formatCurrency(summary.otherFeeDueTotal)}
              </p>
            </div>
          </div>

          {/* Class-wise & Batch-wise Summaries */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-[#DCE6E1] p-4 space-y-3">
              <h3 className="text-sm font-bold text-[#11221B]">ক্লাস ভিত্তিক রিপোর্ট</h3>
              <div className="space-y-3">
                {classSummaries.map((cs) => (
                  <div key={cs.coachingClass.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="font-semibold text-[#11221B] truncate">
                        {cs.coachingClass.name} ({cs.studentCount} জন · {cs.batchCount} ব্যাচ)
                      </span>
                      <span className="font-mono font-bold text-[#0F6B50] shrink-0">
                        {cs.collectionRate}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#EAF2EE] overflow-hidden">
                      <div
                        className="h-full bg-[#0F6B50] rounded-full"
                        style={{ width: `${cs.collectionRate}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono text-[#687E76]">
                      <span>আদায়: {formatCurrency(cs.collected)}</span>
                      <span>মোট বাকি: {formatCurrency(cs.totalDue)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#DCE6E1] p-4 space-y-3">
              <h3 className="text-sm font-bold text-[#11221B]">ব্যাচ ভিত্তিক রিপোর্ট</h3>
              <div className="space-y-3">
                {batchSummaries.map((bs) => (
                  <div key={bs.batch.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="font-semibold text-[#11221B] truncate">
                        {bs.batch.name} ({bs.studentCount} জন)
                      </span>
                      <span className="font-mono font-bold text-[#0F6B50] shrink-0">
                        {bs.collectionRate}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#EAF2EE] overflow-hidden">
                      <div
                        className="h-full bg-[#0F6B50] rounded-full"
                        style={{ width: `${bs.collectionRate}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono text-[#687E76]">
                      <span>আদায়: {formatCurrency(bs.collected)}</span>
                      <span>মোট বাকি: {formatCurrency(bs.totalDue)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Student-wise Table (ZERO Student IDs!) */}
          <div className="bg-white rounded-2xl border border-[#DCE6E1] overflow-hidden">
            <div className="px-4 py-3 border-b border-[#EAF2EE]">
              <h3 className="text-sm font-bold text-[#11221B]">
                শিক্ষার্থী ভিত্তিক বকেয়া ও লেজার রিপোর্ট
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm min-w-[560px]">
                <thead className="bg-[#F4F7F5] text-[#445C53] text-xs">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">শিক্ষার্থীর নাম</th>
                    <th className="px-3 py-2.5 font-semibold">ক্লাস ও ব্যাচ</th>
                    <th className="px-3 py-2.5 font-semibold text-right">বেতন বকেয়া</th>
                    <th className="px-3 py-2.5 font-semibold text-right">অন্যান্য ফি বাকি</th>
                    <th className="px-4 py-2.5 font-semibold text-right">মোট পরিশোধযোগ্য</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAF2EE]">
                  {data.students.map((s) => {
                    const ledger = computeStudentLedgerSummary(data, s);
                    return (
                      <tr key={s.id} className={s.active ? '' : 'opacity-60'}>
                        <td className="px-4 py-2.5 font-semibold text-[#11221B]">
                          <button
                            type="button"
                            onClick={() => onSelectStudent(s.id)}
                            className="hover:text-[#0F6B50] text-left cursor-pointer"
                          >
                            {s.name}
                          </button>
                          {!s.active && (
                            <span className="ml-1.5 text-[10px] text-[#687E76]">(নিষ্ক্রিয়)</span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-[#687E76]">
                          {s.className} · {getStudentBatchNames(data.batches, s)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[#B91C1C]">
                          {formatCurrency(ledger.totalTuitionDue)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[#B45309]">
                          {formatCurrency(ledger.otherFeesDue)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono font-bold tabular-nums text-[#11221B]">
                          {formatCurrency(ledger.totalDueAll)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Payment Edit & Void Modals (Transaction PIN gated) */}
      <PaymentEditModal
        open={Boolean(editingPayment)}
        payment={editingPayment}
        onClose={() => setEditingPayment(null)}
        onSave={(paymentId, updates, reason) => {
          setEditingPayment(null);
          const run = () => onEditPayment(paymentId, updates, reason);
          if (onRequireTxPin) onRequireTxPin('পেমেন্ট সংশোধন নিশ্চিত করুন', run);
          else run();
        }}
      />

      <VoidReasonDialog
        open={Boolean(voidingPayment)}
        title="পেমেন্ট বাতিল (Void)"
        description={
          voidingPayment
            ? `${voidingPayment.studentNameSnapshot}-এর রশিদ ${voidingPayment.receiptNo} (${formatCurrency(voidingPayment.amount)}) বাতিল করলে সংশ্লিষ্ট বকেয়া পুনরায় হিসাব হবে এবং রেকর্ডটি অডিট লগে সংরক্ষিত থাকবে।`
            : ''
        }
        onCancel={() => setVoidingPayment(null)}
        onConfirm={(reason) => {
          const target = voidingPayment;
          setVoidingPayment(null);
          if (!target) return;
          const run = () => onVoidPayment(target.id, reason);
          if (onRequireTxPin) onRequireTxPin(`পেমেন্ট বাতিল (${target.receiptNo})`, run);
          else run();
        }}
      />

      {confirmDeleteOtherFee && (
        <ConfirmDialog
          title={`"${confirmDeleteOtherFee.title}" মুছবেন?`}
          description="এই অন্যান্য ফি আইটেমটি তালিকা থেকে মুছে ফেলা হবে।"
          confirmLabel="মুছে ফেলুন"
          onConfirm={() => {
            onDeleteOtherFee(confirmDeleteOtherFee.id);
            setConfirmDeleteOtherFee(null);
          }}
          onCancel={() => setConfirmDeleteOtherFee(null)}
        />
      )}
    </div>
  );
}
