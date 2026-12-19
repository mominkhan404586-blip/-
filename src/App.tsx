import { useEffect, useMemo, useState } from 'react';
import {
  DashboardDetailModal,
  type DashboardDetailMode,
} from './components/common/DashboardDetailModal';
import { NotificationCenterModal } from './components/common/NotificationCenterModal';
import { ReceiptModal } from './components/common/ReceiptModal';
import { SMSComposerModal } from './components/common/SMSComposerModal';
import { AppShell } from './components/layout/AppShell';
import { AccountsView, type PreselectedPayment } from './components/views/AccountsView';
import { BatchesView } from './components/views/BatchesView';
import { DashboardView } from './components/views/DashboardView';
import { MoreView } from './components/views/MoreView';
import { StudentFormModal } from './components/views/StudentFormModal';
import { StudentProfileView } from './components/views/StudentProfileView';
import { StudentsView } from './components/views/StudentsView';
import {
  APP_NAME_BN,
  APP_NAME_EN,
  LEGACY_STORAGE_KEYS,
  STORAGE_KEY,
  createEmptyAppData,
} from './data/coachingData';
import type {
  AccountsSubTab,
  AppData,
  AssignScope,
  Batch,
  CenterSettings,
  CoachingClass,
  ExpenseCategory,
  FeeType,
  MobileProvider,
  NavTab,
  OtherFeeCategory,
  PaymentInput,
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
  Student,
} from './types';
import {
  addStudent,
  applyAutoMonthlyRolloverIfNeeded,
  buildNotifications,
  computeBatchSummaries,
  computeClassSummaries,
  computeDashboardSummary,
  computeStudentLedgerSummary,
  createOtherFeeItem,
  deleteExpense,
  deleteOtherFeeItem,
  deleteStudent,
  getBatchName,
  parseAndValidateBackup,
  recordPayment,
  resetMonthlyBillingCycle,
  reversePayment,
  saveBatchAttendance,
  saveExpense,
  toggleStudentActive,
  transferStudentBatch,
  updateStudent,
  type CollectionPeriod,
} from './utils/coachingLogic';

/**
 * Loads persisted user data without ever seeding demo or sample records.
 * Migrates real user data safely from any legacy storage key if present.
 */
function loadInitialData(): AppData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const check = parseAndValidateBackup(raw);
      if (check.valid && check.data) return check.data;
    }

    for (const oldKey of LEGACY_STORAGE_KEYS) {
      const legacyRaw = window.localStorage.getItem(oldKey);
      if (!legacyRaw) continue;
      const check = parseAndValidateBackup(legacyRaw);
      if (check.valid && check.data) {
        // Skip unmodified legacy demo fixture so first-time users start completely clean
        const looksLikeOldDemo =
          check.data.settings.centerName === 'প্রজ্ঞা একাডেমি' &&
          check.data.students.some((s) => s.id === 'st-1' && s.name === 'তানভীর আহমেদ') &&
          check.data.students.length === 7 &&
          check.data.payments.length <= 6;
        if (!looksLikeOldDemo) {
          return check.data;
        }
      }
    }

    return createEmptyAppData();
  } catch {
    return createEmptyAppData();
  }
}

export default function App() {
  const [data, setData] = useState<AppData>(loadInitialData);
  const [showSplash, setShowSplash] = useState(true);
  const [splashFading, setSplashFading] = useState(false);
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [accountsSubTab, setAccountsSubTab] = useState<AccountsSubTab>('collect');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [preselectedPayment, setPreselectedPayment] = useState<PreselectedPayment | null>(
    null
  );

  // Student list filters
  const [studentSearch, setStudentSearch] = useState('');
  const [studentStatusFilter, setStudentStatusFilter] = useState<'all' | PaymentStatus>('all');
  const [studentBatchFilter, setStudentBatchFilter] = useState('all');
  const [studentActiveFilter, setStudentActiveFilter] = useState<'active' | 'inactive' | 'all'>(
    'active'
  );

  // Modals & toast
  const [studentModalMode, setStudentModalMode] = useState<'add' | 'edit' | null>(null);
  const [activeReceipt, setActiveReceipt] = useState<PaymentRecord | null>(null);
  const [smsStudent, setSmsStudent] = useState<Student | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [dashboardDetailMode, setDashboardDetailMode] =
    useState<DashboardDetailMode | null>(null);
  const [dashboardDetailPeriod, setDashboardDetailPeriod] =
    useState<CollectionPeriod>('month');
  const [toast, setToast] = useState<string | null>(null);

  // Brief branded Hishabi splash screen on cold launch
  useEffect(() => {
    const fadeTimer = window.setTimeout(() => setSplashFading(true), 450);
    const hideTimer = window.setTimeout(() => setShowSplash(false), 750);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

  // Persist every state change offline to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // storage full or unavailable
    }
  }, [data]);

  // Automatic monthly rollover using device's default local timezone
  useEffect(() => {
    const checkRollover = () => {
      setData((prev) => {
        const res = applyAutoMonthlyRolloverIfNeeded(prev, new Date());
        if (res.rolledOver && res.toMonthLabel) {
          window.setTimeout(() => {
            showToast(
              `নতুন মাস "${res.toMonthLabel}" শুরু হয়েছে — মাসিক আদায় নতুন করে ০ থেকে শুরু`
            );
          }, 300);
        }
        return res.data;
      });
    };

    checkRollover();
    const timer = window.setInterval(checkRollover, 60_000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') checkRollover();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  // Android hardware / gesture Back Button support via Capacitor App plugin (when running inside APK)
  useEffect(() => {
    let cleanup: (() => void) | undefined;

    const handleBackAction = () => {
      if (dashboardDetailMode) {
        setDashboardDetailMode(null);
        return true;
      }
      if (notifOpen) {
        setNotifOpen(false);
        return true;
      }
      if (smsStudent) {
        setSmsStudent(null);
        return true;
      }
      if (activeReceipt) {
        setActiveReceipt(null);
        return true;
      }
      if (studentModalMode) {
        setStudentModalMode(null);
        return true;
      }
      if (selectedStudentId) {
        setSelectedStudentId(null);
        return true;
      }
      if (activeTab !== 'home') {
        setActiveTab('home');
        return true;
      }
      return false;
    };

    const win = window as unknown as {
      Capacitor?: {
        Plugins?: {
          App?: {
            addListener?: (
              event: string,
              cb: () => void
            ) => Promise<{ remove: () => void }>;
            exitApp?: () => void;
          };
        };
      };
    };

    const capApp = win.Capacitor?.Plugins?.App;
    if (capApp?.addListener) {
      let handle: { remove: () => void } | undefined;
      capApp
        .addListener('backButton', () => {
          const handled = handleBackAction();
          if (!handled && capApp.exitApp) {
            capApp.exitApp();
          }
        })
        .then((h) => {
          handle = h;
        })
        .catch(() => {});
      cleanup = () => {
        try {
          handle?.remove();
        } catch {
          // ignore cleanup errors
        }
      };
    }

    return cleanup;
  }, [
    dashboardDetailMode,
    notifOpen,
    smsStudent,
    activeReceipt,
    studentModalMode,
    selectedStudentId,
    activeTab,
  ]);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2800);
  };

  const summary = useMemo(() => computeDashboardSummary(data), [data]);
  const classSummaries = useMemo(() => computeClassSummaries(data), [data]);
  const batchSummaries = useMemo(() => computeBatchSummaries(data), [data]);
  const notifications = useMemo(() => buildNotifications(data), [data]);

  const selectedStudent = selectedStudentId
    ? data.students.find((s) => s.id === selectedStudentId) || null
    : null;

  const handleTabChange = (tab: NavTab) => {
    setActiveTab(tab);
    setSelectedStudentId(null);
  };

  const handleOpenStudent = (studentId: string) => {
    setSelectedStudentId(studentId);
    setActiveTab('students');
  };

  const handlePayNow = (
    studentId: string,
    feeType: FeeType,
    otherFeeId?: string,
    forMonthKey?: string
  ) => {
    setPreselectedPayment({ studentId, feeType, otherFeeId, forMonthKey });
    setSelectedStudentId(null);
    setAccountsSubTab('collect');
    setActiveTab('accounts');
  };

  const handleRecordPayment = (input: PaymentInput): PaymentRecord => {
    const { nextData, receipt } = recordPayment(data, input);
    setData(nextData);
    showToast(`পেমেন্ট সফল: ${receipt.receiptNo}`);
    return receipt;
  };

  const handleReversePayment = (paymentId: string) => {
    setData((prev) => reversePayment(prev, paymentId));
    showToast('পেমেন্ট বাতিল করে বকেয়া হালনাগাদ করা হয়েছে');
  };

  const handleSaveClass = (cls: Omit<CoachingClass, 'id'>, editId?: string) => {
    if (editId) {
      setData((prev) => ({
        ...prev,
        classes: prev.classes.map((c) => (c.id === editId ? { ...c, ...cls } : c)),
        batches: prev.batches.map((b) =>
          b.classId === editId ? { ...b, className: cls.name } : b
        ),
        students: prev.students.map((s) =>
          s.classId === editId ? { ...s, className: cls.name } : s
        ),
      }));
      showToast('ক্লাসের তথ্য হালনাগাদ হয়েছে');
    } else {
      const next: CoachingClass = { ...cls, id: `cls-${Date.now()}` };
      setData((prev) => ({ ...prev, classes: [...prev.classes, next] }));
      showToast(`নতুন ক্লাস "${cls.name}" তৈরি হয়েছে`);
    }
  };

  const handleDeleteClass = (classId: string) => {
    setData((prev) => ({
      ...prev,
      classes: prev.classes.filter((c) => c.id !== classId),
    }));
    showToast('ক্লাস মুছে ফেলা হয়েছে');
  };

  const handleSaveBatch = (batch: Omit<Batch, 'id'>, editId?: string) => {
    if (editId) {
      setData((prev) => ({
        ...prev,
        batches: prev.batches.map((b) => (b.id === editId ? { ...b, ...batch } : b)),
      }));
      showToast('ব্যাচের তথ্য হালনাগাদ হয়েছে');
    } else {
      const next: Batch = { ...batch, id: `b-${Date.now()}` };
      setData((prev) => ({ ...prev, batches: [next, ...prev.batches] }));
      showToast(`নতুন ব্যাচ "${batch.name}" তৈরি হয়েছে`);
    }
  };

  const handleDeleteBatch = (batchId: string) => {
    setData((prev) => ({
      ...prev,
      batches: prev.batches.filter((b) => b.id !== batchId),
    }));
    showToast('ব্যাচ মুছে ফেলা হয়েছে');
  };

  const handleSaveStudent = (values: {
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
  }) => {
    if (studentModalMode === 'edit' && selectedStudent) {
      setData((prev) => updateStudent(prev, selectedStudent.id, values));
      showToast('শিক্ষার্থীর তথ্য হালনাগাদ হয়েছে');
    } else {
      setData((prev) => addStudent(prev, values));
      showToast(`${values.name}-কে তালিকাভুক্ত করা হয়েছে`);
    }
    setStudentModalMode(null);
  };

  const handleToggleStudentActive = (studentId: string) => {
    const target = data.students.find((s) => s.id === studentId);
    setData((prev) => toggleStudentActive(prev, studentId));
    showToast(
      target?.active ? 'শিক্ষার্থী নিষ্ক্রিয় করা হয়েছে' : 'শিক্ষার্থী পুনরায় সক্রিয় করা হয়েছে'
    );
  };

  const handleTransferStudentBatch = (
    studentId: string,
    targetBatchId: string,
    updateFeeToBatchDefault: boolean
  ) => {
    setData((prev) =>
      transferStudentBatch(prev, studentId, targetBatchId, updateFeeToBatchDefault)
    );
    showToast('ব্যাচ পরিবর্তন সম্পন্ন হয়েছে');
  };

  const handleDeleteStudent = (studentId: string) => {
    setData((prev) => deleteStudent(prev, studentId));
    setSelectedStudentId(null);
    showToast('শিক্ষার্থী তালিকা থেকে মুছে ফেলা হয়েছে');
  };

  const handleCreateOtherFee = (payload: {
    title: string;
    category: OtherFeeCategory;
    amount: number;
    assignedScope: AssignScope;
    targetId: string;
    dueDateISO?: string;
    note?: string;
  }) => {
    setData((prev) => createOtherFeeItem(prev, payload));
    showToast(`"${payload.title}" তৈরি ও Assign হয়েছে`);
  };

  const handleDeleteOtherFee = (feeId: string) => {
    setData((prev) => deleteOtherFeeItem(prev, feeId));
    showToast('অন্যান্য ফি মুছে ফেলা হয়েছে');
  };

  const handleSaveAttendance = (
    batchId: string,
    dateISO: string,
    presentIds: string[],
    absentIds: string[]
  ) => {
    setData((prev) =>
      saveBatchAttendance(prev, batchId, dateISO, presentIds, absentIds)
    );
    showToast(`হাজিরা সংরক্ষিত (উপস্থিত ${presentIds.length}, অনুপস্থিত ${absentIds.length})`);
  };

  const handleAddExpense = (payload: {
    title: string;
    category: ExpenseCategory;
    amount: number;
    method: PaymentMethod;
    mobileProvider?: MobileProvider;
    dateISO: string;
    note?: string;
  }) => {
    setData((prev) => saveExpense(prev, payload));
    showToast('খরচ সংরক্ষিত হয়েছে');
  };

  const handleDeleteExpense = (expenseId: string) => {
    setData((prev) => deleteExpense(prev, expenseId));
    showToast('খরচের এন্ট্রি মুছে ফেলা হয়েছে');
  };

  const handleUpdateSettings = (settings: CenterSettings) => {
    setData((prev) => ({ ...prev, settings }));
  };

  const handleRolloverMonth = (nextMonth: string) => {
    setData((prev) => resetMonthlyBillingCycle(prev, nextMonth));
    showToast(`নতুন মাস "${nextMonth}" চালু হয়েছে`);
  };

  const handleRestoreBackup = (restored: AppData) => {
    setData(restored);
    setSelectedStudentId(null);
    setActiveTab('home');
    showToast('ব্যাকআপ সফলভাবে রিস্টোর হয়েছে');
  };

  const handleOpenReceiptById = (paymentId: string) => {
    const found = data.payments.find((p) => p.id === paymentId);
    if (found) setActiveReceipt(found);
  };

  const receiptStudent: Student | undefined = activeReceipt
    ? data.students.find((s) => s.id === activeReceipt.studentId)
    : undefined;
  const receiptLedger = receiptStudent
    ? computeStudentLedgerSummary(data, receiptStudent)
    : undefined;

  return (
    <>
      {showSplash && (
        <div
          aria-hidden="true"
          className={`fixed inset-0 z-[100] bg-[#F4F7F5] flex flex-col items-center justify-center gap-3 transition-opacity duration-300 no-print ${
            splashFading ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          <img
            src="/hishabi-logo.png"
            alt={`${APP_NAME_BN} (${APP_NAME_EN})`}
            className="w-24 h-24 rounded-2xl object-contain bg-white shadow-sm border border-[#DCE6E1]"
          />
          <div className="text-center">
            <p className="text-2xl font-bold text-[#11221B] leading-tight">
              {APP_NAME_BN}
            </p>
            <p className="text-sm font-semibold text-[#0F6B50] tracking-wide">
              {APP_NAME_EN}
            </p>
          </div>
        </div>
      )}

      <AppShell
        settings={data.settings}
        activeTab={activeTab}
        onTabChange={handleTabChange}
        notificationCount={notifications.length}
        onOpenNotifications={() => setNotifOpen(true)}
      >
        {activeTab === 'home' && (
          <DashboardView
            data={data}
            summary={summary}
            batchSummaries={batchSummaries}
            onCollectFee={() => {
              setAccountsSubTab('collect');
              setActiveTab('accounts');
            }}
            onAddStudent={() => setStudentModalMode('add')}
            onAddExpense={() => {
              setAccountsSubTab('expenses');
              setActiveTab('accounts');
            }}
            onViewDueList={() => {
              setStudentActiveFilter('active');
              setStudentStatusFilter('due');
              setStudentSearch('');
              setSelectedStudentId(null);
              setActiveTab('students');
            }}
            onViewBatches={() => handleTabChange('batches')}
            onSelectStudent={handleOpenStudent}
            onOpenReceipt={handleOpenReceiptById}
            onOpenDetail={(mode, initialPeriod) => {
              if (initialPeriod) setDashboardDetailPeriod(initialPeriod);
              else setDashboardDetailPeriod('month');
              setDashboardDetailMode(mode);
            }}
          />
        )}

        {activeTab === 'students' &&
          (selectedStudent ? (
            <StudentProfileView
              data={data}
              student={selectedStudent}
              onBack={() => setSelectedStudentId(null)}
              onEditStudent={() => setStudentModalMode('edit')}
              onToggleActive={handleToggleStudentActive}
              onTransferBatch={handleTransferStudentBatch}
              onDeleteStudent={handleDeleteStudent}
              onPayNow={handlePayNow}
              onOpenSMSComposer={(stu) => setSmsStudent(stu)}
              onOpenReceipt={setActiveReceipt}
              onReversePayment={handleReversePayment}
            />
          ) : (
            <StudentsView
              data={data}
              searchQuery={studentSearch}
              onSearchChange={setStudentSearch}
              statusFilter={studentStatusFilter}
              onStatusFilterChange={setStudentStatusFilter}
              batchFilter={studentBatchFilter}
              onBatchFilterChange={setStudentBatchFilter}
              activeFilter={studentActiveFilter}
              onActiveFilterChange={setStudentActiveFilter}
              onSelectStudent={setSelectedStudentId}
              onOpenAddStudent={() => setStudentModalMode('add')}
            />
          ))}

        {activeTab === 'batches' && (
          <BatchesView
            data={data}
            classSummaries={classSummaries}
            batchSummaries={batchSummaries}
            onSaveClass={handleSaveClass}
            onDeleteClass={handleDeleteClass}
            onSaveBatch={handleSaveBatch}
            onDeleteBatch={handleDeleteBatch}
            onSaveAttendance={handleSaveAttendance}
            onSelectStudent={handleOpenStudent}
          />
        )}

        {activeTab === 'accounts' && (
          <AccountsView
            data={data}
            summary={summary}
            classSummaries={classSummaries}
            batchSummaries={batchSummaries}
            subTab={accountsSubTab}
            onSubTabChange={setAccountsSubTab}
            preselectedPayment={preselectedPayment}
            onClearPreselectedPayment={() => setPreselectedPayment(null)}
            onRecordPayment={handleRecordPayment}
            onReversePayment={handleReversePayment}
            onCreateOtherFee={handleCreateOtherFee}
            onDeleteOtherFee={handleDeleteOtherFee}
            onAddExpense={handleAddExpense}
            onDeleteExpense={handleDeleteExpense}
            onOpenReceipt={setActiveReceipt}
            onSelectStudent={handleOpenStudent}
            onToast={showToast}
          />
        )}

        {activeTab === 'more' && (
          <MoreView
            data={data}
            notificationCount={notifications.length}
            onOpenNotifications={() => setNotifOpen(true)}
            onUpdateSettings={handleUpdateSettings}
            onRolloverMonth={handleRolloverMonth}
            onRestoreBackup={handleRestoreBackup}
            onMarkBackupDone={() =>
              setData((prev) => ({
                ...prev,
                settings: {
                  ...prev.settings,
                  lastBackupAt: new Date().toISOString(),
                },
              }))
            }
            onToast={showToast}
          />
        )}

        {/* Add / Edit Student Modal */}
        {studentModalMode && (
          <StudentFormModal
            classes={data.classes}
            batches={data.batches}
            initialStudent={
              studentModalMode === 'edit' && selectedStudent ? selectedStudent : undefined
            }
            onSave={handleSaveStudent}
            onClose={() => setStudentModalMode(null)}
          />
        )}

        {/* Digital Receipt Modal */}
        {activeReceipt && (
          <ReceiptModal
            receipt={activeReceipt}
            student={receiptStudent}
            ledger={receiptLedger}
            settings={data.settings}
            batchName={
              receiptStudent ? getBatchName(data.batches, receiptStudent.batchId) : '—'
            }
            onClose={() => setActiveReceipt(null)}
          />
        )}

        {/* Editable Guardian SMS Composer Modal */}
        {smsStudent && (
          <SMSComposerModal
            data={data}
            student={smsStudent}
            onToast={showToast}
            onClose={() => setSmsStudent(null)}
          />
        )}

        {/* Notification Center Modal */}
        {notifOpen && (
          <NotificationCenterModal
            data={data}
            onOpenSMSComposer={(stu) => {
              setNotifOpen(false);
              setSmsStudent(stu);
            }}
            onPayNow={handlePayNow}
            onSelectStudent={handleOpenStudent}
            onClose={() => setNotifOpen(false)}
          />
        )}

        {/* Dashboard KPI Drill-down Modal */}
        {dashboardDetailMode && (
          <DashboardDetailModal
            key={`${dashboardDetailMode}-${dashboardDetailPeriod}`}
            mode={dashboardDetailMode}
            initialPeriod={dashboardDetailPeriod}
            data={data}
            summary={summary}
            classSummaries={classSummaries}
            batchSummaries={batchSummaries}
            onClose={() => setDashboardDetailMode(null)}
            onSelectStudent={handleOpenStudent}
            onPayNow={handlePayNow}
            onOpenReceipt={handleOpenReceiptById}
            onViewAllStudents={() => {
              setStudentActiveFilter('all');
              setStudentStatusFilter('all');
              setStudentSearch('');
              setSelectedStudentId(null);
              setActiveTab('students');
            }}
            onViewBatches={() => handleTabChange('batches')}
          />
        )}

        {/* Toast Notification */}
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed left-1/2 -translate-x-1/2 bottom-20 lg:bottom-6 z-50 px-4 py-2.5 rounded-xl bg-[#11221B] text-white text-xs sm:text-sm font-medium shadow-lg whitespace-nowrap max-w-[90vw] truncate no-print"
          >
            {toast}
          </div>
        )}
      </AppShell>
    </>
  );
}
