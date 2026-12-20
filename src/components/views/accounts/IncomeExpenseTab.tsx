import React, { useMemo, useState } from 'react';
import {
  Ban,
  Download,
  Eye,
  Pencil,
  Plus,
  TrendingDown,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  MOBILE_PROVIDERS,
  fromBnDigits,
  toBnDigits,
} from '../../../data/coachingData';
import type {
  AppData,
  DashboardSummary,
  ExpenseCategory,
  ExpenseRecord,
  IncomeCategory,
  IncomeRecord,
  MobileProvider,
  PaymentMethod,
} from '../../../types';
import {
  formatCurrency,
  getMethodDisplayBn,
  getShortMethodBn,
  getTodayISO,
} from '../../../utils/coachingLogic';
import {
  exportIncomesAndExpensesCSV,
  isActiveRecord,
} from '../../../utils/financeOperations';
import { VoidReasonDialog } from '../../common/VoidReasonDialog';

interface IncomeExpenseTabProps {
  data: AppData;
  summary: DashboardSummary;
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
    dateISO: string;
    method: PaymentMethod;
    mobileProvider?: MobileProvider;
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
  onNotify: (msg: string) => void;
}

type EntryKind = 'income' | 'expense';
type FilterMode = 'all' | 'income' | 'expense' | 'voided';
type PeriodTab = 'daily' | 'monthly' | 'yearly';

interface UnifiedEntry {
  kind: EntryKind;
  id: string;
  title: string;
  category: string;
  amount: number;
  dateISO: string;
  dateLabel: string;
  method: PaymentMethod;
  mobileProvider?: MobileProvider;
  note?: string;
  status: 'active' | 'voided';
  voidReason?: string;
  voidedAtISO?: string;
  updatedAtISO?: string;
  isLinkedSalary?: boolean;
  rawIncome?: IncomeRecord;
  rawExpense?: ExpenseRecord;
}

export const IncomeExpenseTab: React.FC<IncomeExpenseTabProps> = ({
  data,
  summary,
  onAddIncome,
  onUpdateIncome,
  onVoidIncome,
  onAddExpense,
  onUpdateExpense,
  onVoidExpense,
  onNotify,
}) => {
  const [periodTab, setPeriodTab] = useState<PeriodTab>('monthly');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  // Form state (shared modal for add/edit income or expense)
  const [formOpen, setFormOpen] = useState(false);
  const [formKind, setFormKind] = useState<EntryKind>('expense');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [incomeCategory, setIncomeCategory] = useState<IncomeCategory>('অন্যান্য আয়');
  const [expenseCategory, setExpenseCategory] = useState<ExpenseCategory>('রুম ভাড়া');
  const [amount, setAmount] = useState('');
  const [dateISO, setDateISO] = useState(getTodayISO());
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [mobileProvider, setMobileProvider] = useState<MobileProvider>('bKash');
  const [note, setNote] = useState('');
  const [editReason, setEditReason] = useState('');
  const [formError, setFormError] = useState('');

  // Detail & Void modals
  const [detailEntry, setDetailEntry] = useState<UnifiedEntry | null>(null);
  const [voidTarget, setVoidTarget] = useState<UnifiedEntry | null>(null);

  const periodStats = useMemo(() => {
    if (periodTab === 'daily') {
      return {
        label: 'আজকের হিসাব',
        income: summary.dailyIncome,
        extraIncome: summary.dailyExtraIncome,
        expense: summary.dailyExpense,
        refund: summary.dailyRefund,
        profit: summary.dailyProfit,
      };
    }
    if (periodTab === 'yearly') {
      return {
        label: 'বাৎসরিক হিসাব',
        income: summary.yearlyIncome,
        extraIncome: summary.yearlyExtraIncome,
        expense: summary.yearlyExpense,
        refund: summary.yearlyRefund,
        profit: summary.yearlyProfit,
      };
    }
    return {
      label: 'মাসিক হিসাব',
      income: summary.monthlyIncome,
      extraIncome: summary.monthlyExtraIncome,
      expense: summary.monthlyExpense,
      refund: summary.monthlyRefund,
      profit: summary.monthlyProfit,
    };
  }, [periodTab, summary]);

  const unifiedEntries = useMemo<UnifiedEntry[]>(() => {
    const incList: UnifiedEntry[] = (data.incomes || []).map((inc) => ({
      kind: 'income',
      id: inc.id,
      title: inc.title,
      category: inc.category,
      amount: inc.amount,
      dateISO: inc.dateISO,
      dateLabel: inc.dateLabel,
      method: inc.method,
      mobileProvider: inc.mobileProvider,
      note: inc.note,
      status: isActiveRecord(inc) ? 'active' : 'voided',
      voidReason: inc.voidReason,
      voidedAtISO: inc.voidedAtISO,
      updatedAtISO: inc.updatedAtISO,
      rawIncome: inc,
    }));

    const expList: UnifiedEntry[] = data.expenses.map((exp) => ({
      kind: 'expense',
      id: exp.id,
      title: exp.title,
      category: exp.category,
      amount: exp.amount,
      dateISO: exp.dateISO,
      dateLabel: exp.dateLabel,
      method: exp.method,
      mobileProvider: exp.mobileProvider,
      note: exp.note,
      status: isActiveRecord(exp) ? 'active' : 'voided',
      voidReason: exp.voidReason,
      voidedAtISO: exp.voidedAtISO,
      updatedAtISO: exp.updatedAtISO,
      isLinkedSalary: Boolean(exp.teacherSalaryPaymentId),
      rawExpense: exp,
    }));

    return [...incList, ...expList].sort((a, b) => b.dateISO.localeCompare(a.dateISO));
  }, [data.incomes, data.expenses]);

  const filteredEntries = useMemo(() => {
    return unifiedEntries.filter((entry) => {
      if (filterMode === 'income' && (entry.kind !== 'income' || entry.status === 'voided')) {
        return false;
      }
      if (filterMode === 'expense' && (entry.kind !== 'expense' || entry.status === 'voided')) {
        return false;
      }
      if (filterMode === 'voided' && entry.status !== 'voided') {
        return false;
      }
      if (categoryFilter !== 'all' && entry.category !== categoryFilter) {
        return false;
      }
      return true;
    });
  }, [unifiedEntries, filterMode, categoryFilter]);

  const allCategories = useMemo(() => {
    const set = new Set<string>([...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES]);
    return Array.from(set);
  }, []);

  const openAddForm = (kind: EntryKind) => {
    setFormKind(kind);
    setEditingId(null);
    setTitle('');
    setIncomeCategory('অন্যান্য আয়');
    setExpenseCategory('রুম ভাড়া');
    setAmount('');
    setDateISO(getTodayISO());
    setMethod('cash');
    setMobileProvider('bKash');
    setNote('');
    setEditReason('');
    setFormError('');
    setFormOpen(true);
  };

  const openEditForm = (entry: UnifiedEntry) => {
    setFormKind(entry.kind);
    setEditingId(entry.id);
    setTitle(entry.title);
    if (entry.kind === 'income') {
      setIncomeCategory(entry.category as IncomeCategory);
    } else {
      setExpenseCategory(entry.category as ExpenseCategory);
    }
    setAmount(String(entry.amount));
    setDateISO(entry.dateISO);
    setMethod(entry.method);
    setMobileProvider(entry.mobileProvider || 'bKash');
    setNote(entry.note || '');
    setEditReason('');
    setFormError('');
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedTitle = title.trim();
    const parsedAmount = Number(fromBnDigits(amount).replace(/[^\d.]/g, ''));
    if (!cleanedTitle) {
      setFormError(formKind === 'income' ? 'আয়ের বিবরণ লিখুন।' : 'খরচের বিবরণ লিখুন।');
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setFormError('সঠিক টাকার পরিমাণ লিখুন।');
      return;
    }

    const common = {
      title: cleanedTitle,
      amount: Math.round(parsedAmount),
      dateISO: dateISO || getTodayISO(),
      method,
      mobileProvider: method === 'mobile_banking' ? mobileProvider : undefined,
      note: note.trim() || undefined,
    };

    if (formKind === 'income') {
      if (editingId) {
        onUpdateIncome(editingId, { ...common, category: incomeCategory }, editReason.trim());
      } else {
        onAddIncome({ ...common, category: incomeCategory });
      }
    } else if (editingId) {
      onUpdateExpense(editingId, { ...common, category: expenseCategory }, editReason.trim());
    } else {
      onAddExpense({ ...common, category: expenseCategory });
    }
    setFormOpen(false);
  };

  const handleExportCSV = () => {
    const csv = '\uFEFF' + exportIncomesAndExpensesCSV(data);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `batchfee-income-expense-${getTodayISO()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('আয়-ব্যয়ের CSV ফাইল ডাউনলোড হয়েছে।');
  };

  const activeExtraIncomeCount = (data.incomes || []).filter(isActiveRecord).length;
  const activeExpenseCount = data.expenses.filter(isActiveRecord).length;
  const voidedCount = unifiedEntries.filter((e) => e.status === 'voided').length;

  return (
    <div className="space-y-4">
      {/* Period Summary Hero Card */}
      <div className="rounded-2xl border border-[#DCE6E1] bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-[15px] font-bold text-[#11221B]">আয়-ব্যয় ও নিট মুনাফা</h3>
            <p className="text-[12px] text-[#687E76]">
              টিউশন, অন্যান্য আয়, খরচ ও রিফান্ডসহ সমন্বিত হিসাব
            </p>
          </div>
          <div className="inline-flex rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] p-0.5">
            {(
              [
                ['daily', 'দৈনিক'],
                ['monthly', 'মাসিক'],
                ['yearly', 'বার্ষিক'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setPeriodTab(key)}
                className={`rounded-lg px-3 py-1.5 text-[12px] font-semibold transition ${
                  periodTab === key
                    ? 'bg-[#0F6B50] text-white shadow-sm'
                    : 'text-[#687E76] hover:text-[#11221B]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-xl border border-[#DCE6E1] bg-[#E3F2EC]/60 p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#0F6B50]">
              <TrendingUp size={13} />
              মোট আয়
            </div>
            <p className="mt-1 text-[17px] font-extrabold text-[#11221B] tabular-nums">
              {formatCurrency(periodStats.income)}
            </p>
            {periodStats.extraIncome > 0 && (
              <p className="mt-0.5 text-[10px] text-[#0F6B50]">
                অন্যান্য আয়: {formatCurrency(periodStats.extraIncome)}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-[#DCE6E1] bg-[#FEE2E2]/45 p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#B91C1C]">
              <TrendingDown size={13} />
              মোট ব্যয়
            </div>
            <p className="mt-1 text-[17px] font-extrabold text-[#B91C1C] tabular-nums">
              {formatCurrency(periodStats.expense)}
            </p>
            {periodStats.refund > 0 && (
              <p className="mt-0.5 text-[10px] text-[#B45309]">
                রিফান্ড: {formatCurrency(periodStats.refund)}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] p-3">
            <div className="text-[11px] font-semibold text-[#687E76]">নিট মুনাফা ({periodStats.label})</div>
            <p
              className={`mt-1 text-[17px] font-extrabold tabular-nums ${
                periodStats.profit >= 0 ? 'text-[#0F6B50]' : 'text-[#B91C1C]'
              }`}
            >
              {formatCurrency(periodStats.profit)}
            </p>
          </div>

          <div className="rounded-xl border border-[#0F6B50]/25 bg-[#0F6B50] p-3 text-white">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-white/85">
              <Wallet size={13} />
              বর্তমান ব্যালেন্স
            </div>
            <p className="mt-1 text-[17px] font-extrabold tabular-nums">
              {formatCurrency(summary.netBalance)}
            </p>
            <p className="mt-0.5 text-[10px] text-white/75">মোট আয় − ব্যয় − রিফান্ড</p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openAddForm('income')}
            className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#0F6B50] px-3 py-2.5 text-[12px] sm:text-[13px] font-semibold text-white hover:bg-[#0B533E] sm:flex-none sm:px-3.5"
          >
            <Plus size={15} className="shrink-0" />
            আয় যোগ
          </button>
          <button
            type="button"
            onClick={() => openAddForm('expense')}
            className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#B91C1C]/30 bg-[#FEE2E2]/60 px-3 py-2.5 text-[12px] sm:text-[13px] font-semibold text-[#B91C1C] hover:bg-[#FEE2E2] sm:flex-none sm:px-3.5"
          >
            <Plus size={15} className="shrink-0" />
            খরচ যোগ
          </button>
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#DCE6E1] bg-white px-3 py-2.5 text-[12px] font-semibold text-[#11221B] hover:bg-[#F4F7F5]"
          >
            <Download size={14} className="shrink-0" />
            CSV
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {(
            [
              ['all', `সব (${toBnDigits(unifiedEntries.length)})`],
              ['income', `আয় (${toBnDigits(activeExtraIncomeCount)})`],
              ['expense', `খরচ (${toBnDigits(activeExpenseCount)})`],
              ['voided', `বাতিল (${toBnDigits(voidedCount)})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilterMode(key)}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-[12px] font-semibold transition ${
                filterMode === key
                  ? 'border-[#0F6B50] bg-[#0F6B50] text-white'
                  : 'border-[#DCE6E1] bg-white text-[#687E76] hover:bg-[#F4F7F5]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl border border-[#DCE6E1] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#11221B] outline-none focus:border-[#0F6B50]"
        >
          <option value="all">সব ক্যাটাগরি</option>
          {allCategories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* List */}
      <div className="rounded-2xl border border-[#DCE6E1] bg-white overflow-hidden">
        {filteredEntries.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <p className="text-[14px] font-semibold text-[#11221B]">কোনো আয় বা ব্যয়ের এন্ট্রি নেই</p>
            <p className="mt-1 text-[12px] text-[#687E76]">
              উপরের বোতাম থেকে অন্যান্য আয় অথবা খরচ যোগ করুন।
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#DCE6E1]">
            {filteredEntries.map((entry) => {
              const isVoided = entry.status === 'voided';
              const isIncome = entry.kind === 'income';
              return (
                <div
                  key={`${entry.kind}-${entry.id}`}
                  className={`flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between ${
                    isVoided ? 'bg-[#F4F7F5]/70 opacity-75' : 'hover:bg-[#F4F7F5]/40'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-bold ${
                          isIncome
                            ? 'bg-[#E3F2EC] text-[#0F6B50]'
                            : 'bg-[#FEE2E2] text-[#B91C1C]'
                        }`}
                      >
                        {isIncome ? 'অন্যান্য আয়' : 'ব্যয়'}
                      </span>
                      <span className="truncate text-[14px] font-bold text-[#11221B]">
                        {entry.title}
                      </span>
                      {isVoided && (
                        <span className="rounded-md bg-[#E5E7EB] px-1.5 py-0.5 text-[10px] font-bold text-[#4B5563]">
                          বাতিল (Void)
                        </span>
                      )}
                      {entry.isLinkedSalary && (
                        <span className="rounded-md bg-[#FEF3C7] px-1.5 py-0.5 text-[10px] font-bold text-[#B45309]">
                          শিক্ষক সম্মানী লিংকড
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[12px] text-[#687E76]">
                      {entry.category} · {entry.dateLabel} ·{' '}
                      {getShortMethodBn(entry.method, entry.mobileProvider)}
                      {entry.note ? ` · ${entry.note}` : ''}
                    </p>
                    {isVoided && entry.voidReason && (
                      <p className="mt-0.5 text-[11px] text-[#B91C1C]">
                        কারণ: {entry.voidReason}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-3 sm:justify-end">
                    <span
                      className={`text-[15px] font-extrabold tabular-nums ${
                        isVoided
                          ? 'line-through text-[#687E76]'
                          : isIncome
                            ? 'text-[#0F6B50]'
                            : 'text-[#B91C1C]'
                      }`}
                    >
                      {isIncome ? '+' : '−'} {formatCurrency(entry.amount)}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setDetailEntry(entry)}
                        className="rounded-lg border border-[#DCE6E1] p-1.5 text-[#687E76] hover:bg-[#F4F7F5] hover:text-[#11221B]"
                        title="বিস্তারিত"
                      >
                        <Eye size={14} />
                      </button>
                      {!isVoided && (
                        <>
                          <button
                            type="button"
                            onClick={() => openEditForm(entry)}
                            className="rounded-lg border border-[#DCE6E1] p-1.5 text-[#0F6B50] hover:bg-[#E3F2EC]"
                            title="সম্পাদনা"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setVoidTarget(entry)}
                            className="rounded-lg border border-[#DCE6E1] p-1.5 text-[#B91C1C] hover:bg-[#FEE2E2]"
                            title="বাতিল (Void)"
                          >
                            <Ban size={14} />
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

      {/* Add/Edit Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
          onClick={() => setFormOpen(false)}
        >
          <div
            className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border border-[#DCE6E1] bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#DCE6E1]">
              <h3 className="text-[16px] font-bold text-[#11221B]">
                {editingId
                  ? formKind === 'income'
                    ? 'অন্যান্য আয় সম্পাদনা'
                    : 'খরচ সম্পাদনা'
                  : formKind === 'income'
                    ? 'নতুন অন্যান্য আয় যোগ'
                    : 'নতুন খরচ যোগ'}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-1.5 text-[#687E76] hover:bg-[#F4F7F5]"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              {formError && (
                <div className="rounded-xl bg-[#FEE2E2] px-3 py-2 text-[12px] font-semibold text-[#B91C1C]">
                  {formError}
                </div>
              )}

              <div>
                <label className="mb-1 block text-[12px] font-semibold text-[#11221B]">
                  {formKind === 'income' ? 'আয়ের বিবরণ / শিরোনাম *' : 'খরচের বিবরণ / শিরোনাম *'}
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={
                    formKind === 'income'
                      ? 'যেমন: শিট/বই বিক্রি, ভর্তি ফর্ম'
                      : 'যেমন: জানুয়ারি রুম ভাড়া, বিদ্যুৎ বিল'
                  }
                  className="w-full rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] px-3 py-2.5 text-[13px] text-[#11221B] outline-none focus:border-[#0F6B50] focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-[#11221B]">
                    ক্যাটাগরি
                  </label>
                  {formKind === 'income' ? (
                    <select
                      value={incomeCategory}
                      onChange={(e) => setIncomeCategory(e.target.value as IncomeCategory)}
                      className="w-full rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] px-3 py-2.5 text-[13px] text-[#11221B] outline-none focus:border-[#0F6B50] focus:bg-white"
                    >
                      {INCOME_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <select
                      value={expenseCategory}
                      onChange={(e) => setExpenseCategory(e.target.value as ExpenseCategory)}
                      className="w-full rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] px-3 py-2.5 text-[13px] text-[#11221B] outline-none focus:border-[#0F6B50] focus:bg-white"
                    >
                      {EXPENSE_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-[#11221B]">
                    পরিমাণ (৳) *
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="যেমন: 1500"
                    className="w-full rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] px-3 py-2.5 text-[13px] font-semibold text-[#11221B] outline-none focus:border-[#0F6B50] focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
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
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-[#11221B]">
                    মাধ্যম
                  </label>
                  <select
                    value={method}
                    onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                    className="w-full rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] px-3 py-2.5 text-[13px] text-[#11221B] outline-none focus:border-[#0F6B50] focus:bg-white"
                  >
                    <option value="cash">Cash (নগদ)</option>
                    <option value="mobile_banking">Mobile Banking</option>
                  </select>
                </div>
              </div>

              {method === 'mobile_banking' && (
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-[#11221B]">
                    মোবাইল ব্যাংকিং মাধ্যম
                  </label>
                  <select
                    value={mobileProvider}
                    onChange={(e) => setMobileProvider(e.target.value as MobileProvider)}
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
                  বিস্তারিত নোট (ঐচ্ছিক)
                </label>
                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="অতিরিক্ত বিবরণ লিখুন..."
                  className="w-full rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] px-3 py-2 text-[13px] text-[#11221B] outline-none focus:border-[#0F6B50] focus:bg-white"
                />
              </div>

              {editingId && (
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-[#11221B]">
                    সংশোধনের কারণ (ঐচ্ছিক)
                  </label>
                  <input
                    type="text"
                    value={editReason}
                    onChange={(e) => setEditReason(e.target.value)}
                    placeholder="যেমন: ভুল পরিমাণ ঠিক করা হলো"
                    className="w-full rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] px-3 py-2 text-[13px] text-[#11221B] outline-none focus:border-[#0F6B50] focus:bg-white"
                  />
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-xl border border-[#DCE6E1] px-4 py-2.5 text-[13px] font-semibold text-[#11221B] hover:bg-[#F4F7F5]"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className={`rounded-xl px-4 py-2.5 text-[13px] font-semibold text-white ${
                    formKind === 'income'
                      ? 'bg-[#0F6B50] hover:bg-[#0B533E]'
                      : 'bg-[#B91C1C] hover:bg-[#991B1B]'
                  }`}
                >
                  {editingId ? 'পরিবর্তন সংরক্ষণ' : 'সংরক্ষণ করুন'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {detailEntry && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
          onClick={() => setDetailEntry(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#DCE6E1] bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#DCE6E1]">
              <h3 className="text-[16px] font-bold text-[#11221B]">
                {detailEntry.kind === 'income' ? 'আয়ের বিস্তারিত' : 'খরচের বিস্তারিত'}
              </h3>
              <button
                type="button"
                onClick={() => setDetailEntry(null)}
                className="rounded-lg p-1.5 text-[#687E76] hover:bg-[#F4F7F5]"
              >
                <X size={18} />
              </button>
            </div>
            <div className="mt-4 space-y-2.5 text-[13px]">
              <div className="flex justify-between gap-3">
                <span className="text-[#687E76]">শিরোনাম</span>
                <span className="font-semibold text-[#11221B] text-right">{detailEntry.title}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[#687E76]">ক্যাটাগরি</span>
                <span className="font-semibold text-[#11221B]">{detailEntry.category}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[#687E76]">পরিমাণ</span>
                <span
                  className={`font-extrabold ${
                    detailEntry.kind === 'income' ? 'text-[#0F6B50]' : 'text-[#B91C1C]'
                  }`}
                >
                  {formatCurrency(detailEntry.amount)}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[#687E76]">তারিখ</span>
                <span className="font-semibold text-[#11221B]">{detailEntry.dateLabel}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[#687E76]">মাধ্যম</span>
                <span className="font-semibold text-[#11221B]">
                  {getMethodDisplayBn(detailEntry.method, detailEntry.mobileProvider)}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[#687E76]">স্ট্যাটাস</span>
                <span
                  className={`font-bold ${
                    detailEntry.status === 'voided' ? 'text-[#B91C1C]' : 'text-[#0F6B50]'
                  }`}
                >
                  {detailEntry.status === 'voided' ? 'বাতিল (Void)' : 'সক্রিয়'}
                </span>
              </div>
              {detailEntry.note && (
                <div className="rounded-xl bg-[#F4F7F5] p-3 text-[#11221B]">
                  <p className="text-[11px] font-semibold text-[#687E76]">বিবরণ / নোট</p>
                  <p className="mt-1">{detailEntry.note}</p>
                </div>
              )}
              {detailEntry.status === 'voided' && detailEntry.voidReason && (
                <div className="rounded-xl bg-[#FEE2E2] p-3 text-[#B91C1C]">
                  <p className="text-[11px] font-semibold">বাতিলের কারণ</p>
                  <p className="mt-1">{detailEntry.voidReason}</p>
                </div>
              )}
              {detailEntry.isLinkedSalary && (
                <div className="rounded-xl bg-[#FEF3C7] p-3 text-[12px] text-[#92400E]">
                  এই খরচটি &quot;শিক্ষক সম্মানী&quot; সেকশনের সাথে সংযুক্ত। বাতিল বা সংশোধন করলে শিক্ষকের বেতন হিসাবও স্বয়ংক্রিয়ভাবে আপডেট হবে।
                </div>
              )}
            </div>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setDetailEntry(null)}
                className="rounded-xl bg-[#0F6B50] px-4 py-2 text-[13px] font-semibold text-white"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Void Confirmation Modal */}
      <VoidReasonDialog
        open={Boolean(voidTarget)}
        title={voidTarget?.kind === 'income' ? 'অন্যান্য আয় বাতিল (Void)' : 'খরচ বাতিল (Void)'}
        description={
          voidTarget?.isLinkedSalary
            ? `"${voidTarget.title}" (${formatCurrency(voidTarget.amount)}) বাতিল করলে এর সাথে সংযুক্ত শিক্ষক সম্মানী রেকর্ডও বাতিল হয়ে যাবে।`
            : `"${voidTarget?.title || ''}" (${formatCurrency(voidTarget?.amount || 0)}) বাতিল করলে এটি মোট আয়/ব্যয় ও নিট ব্যালেন্স থেকে বাদ যাবে।`
        }
        onCancel={() => setVoidTarget(null)}
        onConfirm={(reason) => {
          if (!voidTarget) return;
          if (voidTarget.kind === 'income') {
            onVoidIncome(voidTarget.id, reason);
          } else {
            onVoidExpense(voidTarget.id, reason);
          }
          setVoidTarget(null);
        }}
      />
    </div>
  );
};
