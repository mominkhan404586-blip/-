import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor, type PluginListenerHandle } from '@capacitor/core';
import { SplashScreen } from '@capacitor/splash-screen';
import { useEffect, useMemo, useRef, useState } from 'react';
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
import { StudentFormModal, type StudentFormValues } from './components/views/StudentFormModal';
import { StudentProfileView } from './components/views/StudentProfileView';
import { StudentsView } from './components/views/StudentsView';
import { AppLockScreen } from './components/security/AppLockScreen';
import { TransactionPinModal } from './components/security/TransactionPinModal';
import { InitialSetupWizard } from './components/onboarding/InitialSetupWizard';
import { AccountAccessScreen } from './components/onboarding/AccountAccessScreen';
import { FirstLaunchEntryScreen } from './components/onboarding/FirstLaunchEntryScreen';
import { BackupReminderModal } from './components/common/BackupReminderModal';
import {
  APP_NAME_EN,
  APP_VERSION,
  CURRENT_DATA_VERSION,
  LEGACY_STORAGE_KEYS,
  createEmptyAppData,
} from './data/coachingData';
import type {
  AccountsSubTab,
  AppData,
  AppLanguage,
  AppUpdateState,
  AssignScope,
  Batch,
  CenterSettings,
  CoachingClass,
  ExpenseCategory,
  FeeType,
  IncomeCategory,
  MobileProvider,
  NavTab,
  OtherFeeCategory,
  PaymentInput,
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
  RefundReason,
  ReminderType,
  SecuritySettings,
  SetupWizardState,
  Student,
  ThemeMode,
  TimeFormat,
} from './types';
import {
  addStudent,
  applyAutoMonthlyRolloverIfNeeded,
  buildNotifications,
  clearAllDues,
  clearAllFinancials,
  clearCollectionsAndExpenses,
  computeBatchSummaries,
  computeClassSummaries,
  computeDashboardSummary,
  computeStudentLedgerSummary,
  createOtherFeeItem,
  deleteOtherFeeItem,
  deleteStudent,
  formatCurrency,
  getStudentBatchNames,
  parseAndValidateBackup,
  recordPayment,
  resetAllAppData,
  resetMonthlyBillingCycle,
  resetMonthlyIncomeCounter,
  resetNetBalanceCounter,
  resetTotalIncomeCounter,
  resetYearlyIncomeCounter,
  saveBatchAttendance,
  toggleBatchActive,
  toggleStudentActive,
  updateStudent,
  getStudentEnrollments,
  sumEnrollmentFees,
  type CollectionPeriod,
} from './utils/coachingLogic';
import {
  addCustomReminder,
  adjustStudentCreditBalance,
  applyCreditToStudentMonth,
  deleteCustomReminder,
  getDueCustomReminders,
  promoteStudentsAcademicYear,
  toggleCustomReminder,
  toggleStudentAutoCredit,
  transferStudentBatchWithHistory,
  updateBatchWithScheduleHistory,
  type PromotionEntry,
} from './utils/advancedLogic';
import { getEnabledAppLockMethods } from './utils/security';
import {
  addExpenseRecord,
  addIncomeRecord,
  addRefundRecord,
  addTeacherStaff,
  appendAuditLog,
  deleteTeacherStaff,
  editPayment,
  editTeacherSalaryPayment,
  recordTeacherSalaryPayment,
  toggleTeacherStaffActive,
  updateExpenseRecord,
  updateIncomeRecord,
  updateRefundRecord,
  updateTeacherStaff,
  voidExpenseRecord,
  voidIncomeRecord,
  voidPayment,
  voidRefundRecord,
  voidTeacherSalaryPayment,
} from './utils/financeOperations';
import {
  DEFAULT_TEACHER_ID,
  addTeacherAccount,
  getTeacherStorageKey,
  loadTeacherRegistry,
  renameTeacherAccount,
  saveTeacherRegistry,
  updateTeacherProfile,
  type TeacherRegistry,
} from './utils/teacherAccounts';
import { startDOMTranslationObserver } from './utils/i18n';
import {
  DEFAULT_APP_BUILD,
  checkForAppUpdate,
  dismissUpdateForVersion,
  isUpdateDismissed,
  loadUpdateMeta,
} from './utils/appUpdate';
import { isPlayStoreDistribution } from './utils/distribution';
import {
  detectAndResolveSetupState,
  loadSetupState,
  markSetupCompleted,
  runSafeDataMigrationWithBackup,
} from './utils/setupAndMigration';
import {
  downloadAppBackupJson,
  loadBackupReminderState,
  markBackupReminderDismissed,
  markBackupReminderDownloaded,
  markBackupReminderForNewAccount,
  shouldShowBackupReminder,
} from './utils/backupReminder';
import { createAndVerifySafetySnapshot } from './utils/backupSystem';

const DEFAULT_SECURITY_SETTINGS: SecuritySettings = {
  appLockEnabled: false,
  appLockMethods: [],
  autoLockMinutes: 5,
  transactionPinEnabled: false,
};

/**
 * Loads persisted user data without ever seeding demo or sample records.
 * Migrates real user data safely from any legacy storage key if present.
 */
function loadInitialDataForTeacher(teacherId: string): AppData {
  try {
    const key = getTeacherStorageKey(teacherId);
    const raw = window.localStorage.getItem(key);
    if (raw) {
      const migrated = runSafeDataMigrationWithBackup(raw, CURRENT_DATA_VERSION, key);
      if (migrated.data) {
        const legacyDefaults = ['হিসাবি', 'হিসাবী', 'Hishabi', 'Hisabi'];
        if (legacyDefaults.includes(migrated.data.settings.centerName)) {
          return {
            ...migrated.data,
            settings: {
              ...migrated.data.settings,
              centerName: APP_NAME_EN,
            },
          };
        }
        return migrated.data;
      }
      const check = parseAndValidateBackup(raw);
      if (check.valid && check.data) return check.data;
    }

    if (teacherId === DEFAULT_TEACHER_ID) {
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
    }

    return createEmptyAppData();
  } catch {
    return createEmptyAppData();
  }
}

export default function App() {
  const [teacherRegistry, setTeacherRegistry] = useState<TeacherRegistry>(loadTeacherRegistry);
  const [data, setData] = useState<AppData>(() =>
    loadInitialDataForTeacher(teacherRegistry.activeTeacherId)
  );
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

  // First-Time Setup Wizard & Offline Account Access gate
  const [setupInfo, setSetupInfo] = useState<{
    isFirstTimeInstall: boolean;
    resolvedState: SetupWizardState;
  }>(() => detectAndResolveSetupState(data, loadSetupState()));
  const [showAccountAccess, setShowAccountAccess] = useState(false);
  const [firstLaunchMode, setFirstLaunchMode] = useState<'choice' | 'wizard'>(() => {
    const saved = setupInfo.resolvedState;
    return saved.draftUpdatedAtISO && saved.currentStep > 0 ? 'wizard' : 'choice';
  });

  // Local-storage backup safety warning (shown after account creation & every 7 days)
  const [backupReminder, setBackupReminder] = useState<{
    open: boolean;
    reason: 'first_account' | 'interval_due' | 'none';
    daysSinceLastBackup?: number;
  }>({ open: false, reason: 'none' });
  const backupReminderCheckedForRef = useRef<string | null>(null);

  // Persistent App Update Checker state
  const [installedAppInfo, setInstalledAppInfo] = useState<{
    version: string;
    build: number;
  }>({ version: APP_VERSION, build: DEFAULT_APP_BUILD });
  const [updateState, setUpdateState] = useState<AppUpdateState>(() =>
    loadUpdateMeta(APP_VERSION, DEFAULT_APP_BUILD)
  );
  const [updateChecking, setUpdateChecking] = useState(false);

  // Security: App Lock on cold launch + inactivity + Transaction PIN gate
  const [appLocked, setAppLocked] = useState<boolean>(() => {
    const sec = data.settings.security;
    return Boolean(sec?.appLockEnabled && getEnabledAppLockMethods(sec).length > 0);
  });
  const [txPinModal, setTxPinModal] = useState<{
    open: boolean;
    mode: 'verify' | 'setup' | 'change';
    actionTitle?: string;
    onVerified?: () => void;
  }>({ open: false, mode: 'verify' });
  const hiddenAtMsRef = useRef<number | null>(null);
  const lastActivityMsRef = useRef<number>(Date.now());

  const isPlayStoreBuild = isPlayStoreDistribution();

  // Non-blocking background update check (disabled on Google Play Store builds)
  const runAppUpdateCheck = async (
    ver = installedAppInfo.version,
    bld = installedAppInfo.build,
    manual = false
  ) => {
    if (isPlayStoreBuild) return;
    if (updateChecking) return;
    setUpdateChecking(true);
    try {
      const next = await checkForAppUpdate(ver, bld);
      setUpdateState(next);
      if (manual) {
        if (next.hasUpdate) {
          showToast(`নতুন আপডেট পাওয়া গেছে: v${next.latestVersion || ''}`);
        } else if (next.status === 'up_to_date') {
          showToast('আপনি সর্বশেষ সংস্করণ ব্যবহার করছেন');
        } else if (next.status === 'error') {
          showToast('অফলাইন বা এই মুহূর্তে আপডেট যাচাই করা যায়নি');
        }
      }
    } finally {
      setUpdateChecking(false);
    }
  };

  useEffect(() => {
    let alive = true;
    const initUpdateInfo = async () => {
      let ver = APP_VERSION;
      let bld = DEFAULT_APP_BUILD;
      try {
        if (Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('App')) {
          const info = await Promise.resolve(CapacitorApp.getInfo());
          if (info?.version) ver = info.version;
          const parsedBuild = Number(info?.build);
          if (Number.isFinite(parsedBuild) && parsedBuild > 0) bld = parsedBuild;
        }
      } catch {
        // fallback cleanly on web or older devices
      }
      if (!alive) return;
      setInstalledAppInfo({ version: ver, build: bld });
      setUpdateState(loadUpdateMeta(ver, bld));
      if (!isPlayStoreBuild) {
        void runAppUpdateCheck(ver, bld, false);
      }
    };
    void initUpdateInfo();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Brief branded BatchFee splash screen on cold launch (also explicitly dismiss native SplashScreen)
  useEffect(() => {
    try {
      if (Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('SplashScreen')) {
        void Promise.resolve(SplashScreen.hide()).catch(() => {});
      }
    } catch {
      // ignore if native plugin is unavailable
    }
    const fadeTimer = window.setTimeout(() => setSplashFading(true), 300);
    const hideTimer = window.setTimeout(() => setShowSplash(false), 550);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

  // Persist teacher registry and active teacher's isolated database offline
  useEffect(() => {
    saveTeacherRegistry(teacherRegistry);
  }, [teacherRegistry]);

  useEffect(() => {
    try {
      const storageKey = getTeacherStorageKey(teacherRegistry.activeTeacherId);
      window.localStorage.setItem(storageKey, JSON.stringify(data));
    } catch {
      // storage full or unavailable
    }
  }, [data, teacherRegistry.activeTeacherId]);

  // Apply Theme Mode (light / dark / system) immediately without app restart
  const activeThemeMode = data.settings.themeMode || 'light';
  useEffect(() => {
    const root = document.documentElement;
    const media =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-color-scheme: dark)')
        : null;

    const applyTheme = () => {
      const isDark =
        activeThemeMode === 'dark' ||
        (activeThemeMode === 'system' && Boolean(media?.matches));
      root.classList.toggle('dark', isDark);
      const themeMeta = document.querySelector('meta[name="theme-color"]');
      if (themeMeta) {
        themeMeta.setAttribute('content', isDark ? '#09111E' : '#0B3B8C');
      }
    };

    try {
      window.localStorage.setItem('hishabi_theme_mode_v1', activeThemeMode);
    } catch {
      // ignore storage errors
    }

    applyTheme();
    if (activeThemeMode === 'system' && media) {
      const listener = () => applyTheme();
      if (media.addEventListener) {
        media.addEventListener('change', listener);
        return () => media.removeEventListener('change', listener);
      }
    }
    return undefined;
  }, [activeThemeMode]);

  // Apply Bilingual Language (bn / en) immediately across all views & modals
  const activeLanguage = data.settings.language || 'bn';
  useEffect(() => {
    document.documentElement.setAttribute('lang', activeLanguage);
    try {
      window.localStorage.setItem('hishabi_lang_v1', activeLanguage);
    } catch {
      // ignore storage errors
    }
    return startDOMTranslationObserver(activeLanguage);
  }, [activeLanguage]);

  // Automatic monthly rollover using device's default local timezone
  useEffect(() => {
    const checkRollover = () => {
      setData((prev) => {
        const res = applyAutoMonthlyRolloverIfNeeded(prev, new Date());
        if (res.rolledOver && res.toMonthLabel) {
          window.setTimeout(() => {
            showToast(
              res.yearRolledOver
                ? `নতুন বছর ও "${res.toMonthLabel}" শুরু হয়েছে — মাসিক ও বাৎসরিক আয় ০ থেকে শুরু`
                : `নতুন মাস "${res.toMonthLabel}" শুরু হয়েছে — মাসিক আদায় নতুন করে ০ থেকে শুরু`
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

  // App Lock inactivity timeout & background lock
  const currentSecurity = data.settings.security || DEFAULT_SECURITY_SETTINGS;
  useEffect(() => {
    const canLock =
      currentSecurity.appLockEnabled &&
      getEnabledAppLockMethods(currentSecurity).length > 0;
    if (!canLock) return undefined;

    const thresholdMs = Math.max(0, currentSecurity.autoLockMinutes) * 60_000;
    const markActive = () => {
      lastActivityMsRef.current = Date.now();
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        hiddenAtMsRef.current = Date.now();
        if (thresholdMs === 0) setAppLocked(true);
      } else if (document.visibilityState === 'visible') {
        const hiddenAt = hiddenAtMsRef.current;
        if (hiddenAt !== null && Date.now() - hiddenAt >= thresholdMs) {
          setAppLocked(true);
        }
        hiddenAtMsRef.current = null;
      }
    };
    const checker = window.setInterval(() => {
      if (thresholdMs > 0 && Date.now() - lastActivityMsRef.current >= thresholdMs) {
        setAppLocked(true);
      }
    }, 30_000);

    window.addEventListener('pointerdown', markActive, { passive: true });
    window.addEventListener('keydown', markActive, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(checker);
      window.removeEventListener('pointerdown', markActive);
      window.removeEventListener('keydown', markActive);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [currentSecurity]);

  // Android hardware / gesture Back Button support via official @capacitor/app plugin.
  // Stores the latest handler in a ref so the native listener is registered once cleanly.
  const backButtonHandlerRef = useRef<() => boolean>(() => false);
  useEffect(() => {
    backButtonHandlerRef.current = () => {
      if (backupReminder.open) {
        markBackupReminderDismissed(teacherRegistry.activeTeacherId);
        setBackupReminder({ open: false, reason: 'none' });
        return true;
      }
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
  }, [
    backupReminder.open,
    teacherRegistry.activeTeacherId,
    dashboardDetailMode,
    notifOpen,
    smsStudent,
    activeReceipt,
    studentModalMode,
    selectedStudentId,
    activeTab,
  ]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform() || !Capacitor.isPluginAvailable('App')) {
      return undefined;
    }

    let disposed = false;
    let listenerHandle: PluginListenerHandle | undefined;

    const registerBackButtonListener = async () => {
      try {
        // Promise.resolve safely handles both Promise-based (@capacitor/app wrapper)
        // and synchronous native bridge handles so ".then is not a function" can never occur.
        const handle = await Promise.resolve(
          CapacitorApp.addListener('backButton', () => {
            try {
              const handled = backButtonHandlerRef.current();
              if (!handled) {
                void Promise.resolve(CapacitorApp.exitApp()).catch(() => {});
              }
            } catch {
              // keep UI responsive even if back handler throws
            }
          })
        );
        if (disposed) {
          if (typeof handle?.remove === 'function') {
            void Promise.resolve(handle.remove()).catch(() => {});
          }
        } else {
          listenerHandle = handle;
        }
      } catch {
        // safely fall back if native App listener is unavailable on this device
      }
    };

    void registerBackButtonListener();

    return () => {
      disposed = true;
      try {
        if (typeof listenerHandle?.remove === 'function') {
          void Promise.resolve(listenerHandle.remove()).catch(() => {});
        }
      } catch {
        // ignore cleanup errors
      }
    };
  }, []);

  // Show local-storage backup warning after account creation / login, and every 7 days
  useEffect(() => {
    if (showSplash || setupInfo.isFirstTimeInstall || showAccountAccess || appLocked) {
      return;
    }
    const activeId = teacherRegistry.activeTeacherId;
    if (backupReminderCheckedForRef.current === activeId) {
      return;
    }
    backupReminderCheckedForRef.current = activeId;
    const reminderState = loadBackupReminderState(activeId);
    const decision = shouldShowBackupReminder(reminderState, data.settings.lastBackupAt);
    if (decision.shouldShow) {
      const timer = window.setTimeout(() => {
        setBackupReminder({
          open: true,
          reason: decision.reason,
          daysSinceLastBackup: decision.daysSinceLastBackup,
        });
      }, 250);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [
    showSplash,
    setupInfo.isFirstTimeInstall,
    showAccountAccess,
    appLocked,
    teacherRegistry.activeTeacherId,
    data.settings.lastBackupAt,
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
  const dueCustomReminders = useMemo(() => getDueCustomReminders(data), [data]);

  const requireTxPin = (actionTitle: string, onVerified: () => void) => {
    setTxPinModal({
      open: true,
      mode: 'verify',
      actionTitle,
      onVerified,
    });
  };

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

  const activeTeacherName = useMemo(() => {
    const found = teacherRegistry.teachers.find(
      (t) => t.id === teacherRegistry.activeTeacherId
    );
    return found?.name?.trim() || data.settings.directorName?.trim() || 'প্রধান শিক্ষক';
  }, [teacherRegistry, data.settings.directorName]);

  const handleRecordPayment = (input: PaymentInput): PaymentRecord => {
    const { nextData, receipt } = recordPayment(data, input);
    const auditedLogs = appendAuditLog(nextData, {
      entityType: 'payment',
      entityId: receipt.id,
      action: 'create',
      summary: `পেমেন্ট গ্রহণ: ${receipt.studentNameSnapshot} · ${receipt.receiptNo} (${formatCurrency(receipt.amount)})`,
      afterSnapshot: `${receipt.studentNameSnapshot} · ${receipt.categoryLabel} · ${formatCurrency(receipt.amount)} · ${receipt.dateLabel}`,
      performedBy: activeTeacherName,
    });
    setData((prev) => ({
      ...nextData,
      settings: {
        ...nextData.settings,
        security: prev.settings.security ?? nextData.settings.security,
      },
      auditLogs: auditedLogs,
    }));
    showToast(`পেমেন্ট সফল: ${receipt.receiptNo}`);
    return receipt;
  };

  const handleEditPayment = (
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
  ) => {
    try {
      setData((prev) =>
        editPayment(prev, paymentId, updates, reason, activeTeacherName).nextData
      );
      showToast('পেমেন্ট সংশোধন ও অডিট লগ সংরক্ষিত হয়েছে');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'পেমেন্ট সংশোধন করা যায়নি');
    }
  };

  const handleVoidPayment = (paymentId: string, reason = 'বাতিল করা হয়েছে') => {
    setData((prev) => voidPayment(prev, paymentId, reason, activeTeacherName));
    showToast('পেমেন্ট বাতিল (Void) করে বকেয়া হালনাগাদ করা হয়েছে');
  };

  const handleReversePayment = (paymentId: string, reason?: string) => {
    handleVoidPayment(paymentId, reason?.trim() || 'শিক্ষার্থীর প্রোফাইল থেকে বাতিল');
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

  const handleSaveBatch = (
    batch: Omit<Batch, 'id'>,
    editId?: string,
    extra?: {
      newClassName?: string;
      initialStudentIds?: string[];
      scheduleEffectiveDateISO?: string;
      scheduleNote?: string;
    }
  ) => {
    let noticeMsg: string | undefined;
    setData((prev) => {
      let nextClasses = prev.classes;
      let resolvedClassId = batch.classId;
      let resolvedClassName = batch.className;

      if (extra?.newClassName?.trim()) {
        const cleanCls = extra.newClassName.trim();
        const existingCls = prev.classes.find(
          (c) => c.name.trim().toLowerCase() === cleanCls.toLowerCase()
        );
        if (existingCls) {
          resolvedClassId = existingCls.id;
          resolvedClassName = existingCls.name;
        } else {
          const createdCls: CoachingClass = {
            id: `cls-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            name: cleanCls,
          };
          nextClasses = [...prev.classes, createdCls];
          resolvedClassId = createdCls.id;
          resolvedClassName = createdCls.name;
        }
      }

      const normalizedBatch: Omit<Batch, 'id'> = {
        ...batch,
        classId: resolvedClassId,
        className: resolvedClassName,
      };

      if (editId) {
        const res = updateBatchWithScheduleHistory(
          { ...prev, classes: nextClasses },
          editId,
          normalizedBatch,
          extra?.scheduleEffectiveDateISO,
          extra?.scheduleNote
        );
        noticeMsg = res.noticeText;
        return res.nextData;
      }

      const newBatch: Batch = {
        ...normalizedBatch,
        id: `b-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      };
      let nextStudents = prev.students;
      if (extra?.initialStudentIds && extra.initialStudentIds.length > 0) {
        const idSet = new Set(extra.initialStudentIds);
        nextStudents = prev.students.map((s) => {
          if (!idSet.has(s.id)) return s;
          const existingEnr = getStudentEnrollments(s);
          if (existingEnr.some((e) => e.batchId === newBatch.id)) return s;
          const updatedEnr = [
            ...existingEnr,
            {
              batchId: newBatch.id,
              monthlyFee: newBatch.monthlyFee,
              joinedDate: newBatch.startDateISO || s.joinedDate,
            },
          ];
          return {
            ...s,
            batchEnrollments: updatedEnr,
            monthlyFee: sumEnrollmentFees(updatedEnr),
          };
        });
      }
      return {
        ...prev,
        classes: nextClasses,
        batches: [newBatch, ...prev.batches],
        students: nextStudents,
      };
    });

    if (editId) {
      showToast(
        noticeMsg
          ? 'সময়সূচি পরিবর্তন সংরক্ষিত হয়েছে — শিক্ষার্থীদের জানান'
          : 'ব্যাচের তথ্য হালনাগাদ হয়েছে'
      );
    } else {
      showToast(`নতুন ব্যাচ "${batch.name}" তৈরি হয়েছে`);
    }
  };

  const handlePromoteStudents = (payload: {
    fromYear: number;
    toYear: number;
    targetClassId?: string;
    targetClassName?: string;
    targetBatchId?: string;
    updateFeeToTargetBatch?: boolean;
    entries: PromotionEntry[];
  }) => {
    setData((prev) => promoteStudentsAcademicYear(prev, payload));
    showToast(`${payload.entries.length} জন শিক্ষার্থীর শ্রেণি উন্নয়ন সম্পন্ন হয়েছে`);
  };

  const handleToggleBatchActive = (batchId: string) => {
    const target = data.batches.find((b) => b.id === batchId);
    const wasActive = target?.active !== false;
    setData((prev) => toggleBatchActive(prev, batchId));
    showToast(
      wasActive ? 'ব্যাচটি বন্ধ করা হয়েছে (লেনদেনের ইতিহাস সংরক্ষিত)' : 'ব্যাচটি পুনরায় চালু করা হয়েছে'
    );
  };

  const handleDeleteBatch = (batchId: string) => {
    setData((prev) => ({
      ...prev,
      batches: prev.batches.filter((b) => b.id !== batchId),
    }));
    showToast('ব্যাচ মুছে ফেলা হয়েছে (পূর্বের লেনদেন সংরক্ষিত)');
  };

  const handleSaveStudent = (values: StudentFormValues) => {
    if (studentModalMode === 'edit' && selectedStudent) {
      setData((prev) =>
        updateStudent(
          prev,
          selectedStudent.id,
          values,
          values.feeChangeReason,
          values.effectiveFromMonthKey
        )
      );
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
    updateFeeToBatchDefault: boolean,
    sourceBatchId?: string,
    effectiveDateISO?: string,
    reason?: string
  ) => {
    setData((prev) =>
      transferStudentBatchWithHistory(prev, {
        studentId,
        targetBatchId,
        updateFeeToBatchDefault,
        sourceBatchId,
        effectiveDateISO,
        reason,
      })
    );
    showToast('ব্যাচ স্থানান্তর সম্পন্ন ও ইতিহাস সংরক্ষিত হয়েছে');
  };

  const handleToggleAutoCredit = (studentId: string) => {
    setData((prev) => toggleStudentAutoCredit(prev, studentId));
    showToast('ক্রেডিট স্বয়ংক্রিয় সমন্বয় সেটিংস হালনাগাদ হয়েছে');
  };

  const handleApplyCredit = (studentId: string) => {
    let applied = 0;
    setData((prev) => {
      const res = applyCreditToStudentMonth(prev, studentId);
      applied = res.appliedAmount;
      return res.nextData;
    });
    window.setTimeout(() => {
      showToast(
        applied > 0
          ? `${formatCurrency(applied)} ক্রেডিট মাসের বেতনে সমন্বয় হয়েছে`
          : 'সমন্বয়ের জন্য পর্যাপ্ত ক্রেডিট বা বকেয়া নেই'
      );
    }, 0);
  };

  const handleAdjustCredit = (studentId: string, deltaAmount: number, note: string) => {
    setData((prev) => adjustStudentCreditBalance(prev, studentId, deltaAmount, note));
    showToast('ক্রেডিট ব্যালেন্স হালনাগাদ হয়েছে');
  };

  const handleSaveTeacherProfile = (profile: {
    name: string;
    academyName: string;
    phone: string;
    bio: string;
    subjects: string[];
    classFrom: string;
    classTo: string;
    classesTaught: string[];
  }) => {
    setData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        directorName: profile.name || prev.settings.directorName,
        centerName: profile.academyName || prev.settings.centerName,
        phone: profile.phone,
        bio: profile.bio,
        subjects: profile.subjects,
        classFrom: profile.classFrom,
        classTo: profile.classTo,
        classesTaught: profile.classesTaught,
      },
    }));
    setTeacherRegistry((prev) =>
      updateTeacherProfile(prev, prev.activeTeacherId, {
        name: profile.name,
        academyName: profile.academyName,
        phone: profile.phone,
        bio: profile.bio,
        subjects: profile.subjects,
        classFrom: profile.classFrom,
        classTo: profile.classTo,
        classesTaught: profile.classesTaught,
      })
    );
  };

  const handleUpdateSecurity = (next: SecuritySettings) => {
    setData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        security: next,
      },
    }));
  };

  const handleAddCustomReminder = (payload: {
    type: ReminderType;
    title: string;
    message: string;
    targetScope: 'all' | 'batch' | 'student';
    targetId?: string;
    scheduledDateISO: string;
    scheduledTime: string;
  }) => {
    setData((prev) => addCustomReminder(prev, payload));
    showToast('কাস্টম রিমাইন্ডার সংরক্ষিত হয়েছে');
  };

  const handleToggleCustomReminder = (reminderId: string) => {
    setData((prev) => toggleCustomReminder(prev, reminderId));
  };

  const handleDeleteCustomReminder = (reminderId: string) => {
    setData((prev) => deleteCustomReminder(prev, reminderId));
    showToast('রিমাইন্ডার মুছে ফেলা হয়েছে');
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

  const handleAddIncome = (payload: {
    title: string;
    category: IncomeCategory;
    amount: number;
    dateISO: string;
    method: PaymentMethod;
    mobileProvider?: MobileProvider;
    note?: string;
  }) => {
    try {
      setData((prev) => addIncomeRecord(prev, payload, activeTeacherName).nextData);
      showToast('অন্যান্য আয় সংরক্ষিত হয়েছে');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'আয় সংরক্ষণ করা যায়নি');
    }
  };

  const handleUpdateIncome = (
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
  ) => {
    try {
      setData((prev) => updateIncomeRecord(prev, incomeId, payload, reason, activeTeacherName));
      showToast('আয়ের তথ্য সংশোধন হয়েছে');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'আয় সংশোধন করা যায়নি');
    }
  };

  const handleVoidIncome = (incomeId: string, reason: string) => {
    setData((prev) => voidIncomeRecord(prev, incomeId, reason, activeTeacherName));
    showToast('আয়ের এন্ট্রি বাতিল (Void) করা হয়েছে');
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
    try {
      setData((prev) => addExpenseRecord(prev, payload, activeTeacherName).nextData);
      showToast('খরচ সংরক্ষিত হয়েছে');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'খরচ সংরক্ষণ করা যায়নি');
    }
  };

  const handleUpdateExpense = (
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
  ) => {
    try {
      setData((prev) => updateExpenseRecord(prev, expenseId, payload, reason, activeTeacherName));
      showToast('খরচের তথ্য সংশোধন হয়েছে');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'খরচ সংশোধন করা যায়নি');
    }
  };

  const handleVoidExpense = (expenseId: string, reason: string) => {
    setData((prev) => voidExpenseRecord(prev, expenseId, reason, activeTeacherName));
    showToast('খরচের এন্ট্রি বাতিল (Void) করা হয়েছে');
  };

  const handleAddTeacher = (payload: {
    name: string;
    phone: string;
    subject?: string;
    address?: string;
    joinedDate: string;
    monthlySalary: number;
    note?: string;
  }) => {
    try {
      setData((prev) => addTeacherStaff(prev, payload, activeTeacherName).nextData);
      showToast(`শিক্ষক "${payload.name}" যুক্ত হয়েছেন`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'শিক্ষক যোগ করা যায়নি');
    }
  };

  const handleUpdateTeacher = (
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
  ) => {
    try {
      setData((prev) => updateTeacherStaff(prev, teacherId, payload, activeTeacherName));
      showToast('শিক্ষকের তথ্য হালনাগাদ হয়েছে');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'তথ্য হালনাগাদ করা যায়নি');
    }
  };

  const handleToggleTeacherActive = (teacherId: string) => {
    setData((prev) => toggleTeacherStaffActive(prev, teacherId, activeTeacherName));
    showToast('শিক্ষকের অবস্থা হালনাগাদ হয়েছে');
  };

  const handleDeleteTeacher = (teacherId: string) => {
    setData((prev) => deleteTeacherStaff(prev, teacherId, activeTeacherName));
    showToast('শিক্ষক তালিকা থেকে অপসারণ হয়েছে (বেতন ইতিহাস সংরক্ষিত)');
  };

  const handlePaySalary = (payload: {
    teacherId: string;
    monthKey: string;
    amount: number;
    dateISO: string;
    method: PaymentMethod;
    mobileProvider?: MobileProvider;
    note?: string;
  }) => {
    try {
      setData((prev) => recordTeacherSalaryPayment(prev, payload, activeTeacherName).nextData);
      showToast('শিক্ষক সম্মানী ও খরচ সংরক্ষিত হয়েছে');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'সম্মানী সংরক্ষণ করা যায়নি');
    }
  };

  const handleEditSalary = (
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
  ) => {
    try {
      setData((prev) =>
        editTeacherSalaryPayment(prev, salaryId, payload, reason, activeTeacherName)
      );
      showToast('শিক্ষক সম্মানী ও সংযুক্ত খরচ সংশোধন হয়েছে');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'সম্মানী সংশোধন করা যায়নি');
    }
  };

  const handleVoidSalary = (salaryId: string, reason: string) => {
    setData((prev) => voidTeacherSalaryPayment(prev, salaryId, reason, activeTeacherName));
    showToast('শিক্ষক সম্মানী ও সংযুক্ত খরচ বাতিল (Void) হয়েছে');
  };

  const handleAddRefund = (payload: {
    studentId: string;
    studentNameSnapshot?: string;
    amount: number;
    dateISO: string;
    reason: RefundReason;
    relatedPaymentId?: string;
    method: PaymentMethod;
    mobileProvider?: MobileProvider;
    note?: string;
  }) => {
    try {
      setData((prev) => addRefundRecord(prev, payload, activeTeacherName).nextData);
      showToast('রিফান্ড রেকর্ড সংরক্ষিত ও ব্যালেন্স সমন্বয় হয়েছে');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'রিফান্ড সংরক্ষণ করা যায়নি');
    }
  };

  const handleUpdateRefund = (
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
  ) => {
    try {
      setData((prev) =>
        updateRefundRecord(prev, refundId, payload, editReason, activeTeacherName)
      );
      showToast('রিফান্ড সংশোধন হয়েছে');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'রিফান্ড সংশোধন করা যায়নি');
    }
  };

  const handleVoidRefund = (refundId: string, reason: string) => {
    setData((prev) => voidRefundRecord(prev, refundId, reason, activeTeacherName));
    showToast('রিফান্ড বাতিল (Void) করা হয়েছে');
  };

  const handleUpdateSettings = (settings: CenterSettings) => {
    setData((prev) => ({ ...prev, settings }));
    if (settings.directorName.trim()) {
      setTeacherRegistry((prev) =>
        renameTeacherAccount(
          prev,
          prev.activeTeacherId,
          settings.directorName,
          settings.phone || undefined
        )
      );
    }
  };

  const handleSwitchTeacher = (teacherId: string) => {
    if (teacherId === teacherRegistry.activeTeacherId) return;
    // Save current teacher data immediately before loading the target teacher's database
    try {
      window.localStorage.setItem(
        getTeacherStorageKey(teacherRegistry.activeTeacherId),
        JSON.stringify(data)
      );
    } catch {
      // ignore storage errors
    }
    const nextReg: TeacherRegistry = {
      ...teacherRegistry,
      activeTeacherId: teacherId,
    };
    saveTeacherRegistry(nextReg);
    setTeacherRegistry(nextReg);
    setData(loadInitialDataForTeacher(teacherId));
    setSelectedStudentId(null);
    setPreselectedPayment(null);
    setStudentSearch('');
    setStudentBatchFilter('all');
    const teacherName = nextReg.teachers.find((t) => t.id === teacherId)?.name || 'শিক্ষক';
    showToast(`${teacherName}-এর অ্যাকাউন্টে পরিবর্তন হয়েছে`);
  };

  const handleCreateTeacher = (name: string, phone?: string, academyName?: string) => {
    try {
      window.localStorage.setItem(
        getTeacherStorageKey(teacherRegistry.activeTeacherId),
        JSON.stringify(data)
      );
    } catch {
      // ignore storage errors
    }
    const { registry: nextReg, created } = addTeacherAccount(teacherRegistry, name, phone, academyName);
    const freshData = createEmptyAppData();
    freshData.settings.directorName = created.name;
    if (academyName?.trim()) freshData.settings.centerName = academyName.trim();
    if (created.phone) freshData.settings.phone = created.phone;
    try {
      window.localStorage.setItem(
        getTeacherStorageKey(created.id),
        JSON.stringify(freshData)
      );
    } catch {
      // ignore storage errors
    }
    saveTeacherRegistry(nextReg);
    markBackupReminderForNewAccount(created.id);
    backupReminderCheckedForRef.current = null;
    setTeacherRegistry(nextReg);
    setData(freshData);
    setSelectedStudentId(null);
    setPreselectedPayment(null);
    setStudentSearch('');
    setStudentBatchFilter('all');
    showToast(`নতুন শিক্ষক অ্যাকাউন্ট "${created.name}" চালু হয়েছে`);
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

  const handleRestoreVerifiedData = async (
    restored: AppData,
    meta: { backupCreatedAt?: string; isSafetyRollback?: boolean }
  ): Promise<{ ok: boolean; error?: string }> => {
    const activeId = teacherRegistry.activeTeacherId;
    const storageKey = getTeacherStorageKey(activeId);

    // Save and verify a recoverable Safety Snapshot before overwriting live DB
    if (!meta.isSafetyRollback) {
      const snap = await createAndVerifySafetySnapshot(activeId, data);
      if (!snap.ok) {
        return {
          ok: false,
          error:
            (data.settings.language === 'en'
              ? 'Could not create a Safety Snapshot before restoring. Restore cancelled to protect your current data.'
              : 'রিস্টোরের আগে Safety Snapshot তৈরি করা যায়নি। বর্তমান তথ্য নিরাপদ রাখতে রিস্টোর বাতিল করা হয়েছে।'),
        };
      }
    }

    const previousSerialized = JSON.stringify(data);
    const nextSerialized = JSON.stringify(restored);

    try {
      window.localStorage.setItem(storageKey, nextSerialized);
      const readBack = window.localStorage.getItem(storageKey);
      if (!readBack || readBack !== nextSerialized) {
        throw new Error('WRITE_VERIFICATION_FAILED');
      }
    } catch {
      // Roll back storage immediately so prior DB stays completely intact
      try {
        window.localStorage.setItem(storageKey, previousSerialized);
      } catch {
        // leave React state intact below
      }
      return {
        ok: false,
        error:
          data.settings.language === 'en'
            ? 'Device storage write failed. Your previous database has been safely restored.'
            : 'ডিভাইস স্টোরেজে সংরক্ষণ ব্যর্থ হয়েছে। আপনার পূর্বের সকল তথ্য নিরাপদে ফিরিয়ে আনা হয়েছে।',
      };
    }

    setData(restored);
    setTeacherRegistry((prev) =>
      updateTeacherProfile(prev, prev.activeTeacherId, {
        name:
          restored.settings.directorName ||
          prev.teachers.find((t) => t.id === prev.activeTeacherId)?.name,
        academyName: restored.settings.centerName,
        phone: restored.settings.phone,
        bio: restored.settings.bio,
        subjects: restored.settings.subjects,
        classFrom: restored.settings.classFrom,
        classTo: restored.settings.classTo,
        classesTaught: restored.settings.classesTaught,
      })
    );
    setSelectedStudentId(null);
    setActiveTab('home');
    return { ok: true };
  };

  const handleClearCollections = () => {
    setData((prev) => clearCollectionsAndExpenses(prev));
    showToast('আয়, খরচ, নিট ক্যাশ ও সকল সংগ্রহ ০ করা হয়েছে');
  };

  const handleClearDues = () => {
    setData((prev) => clearAllDues(prev));
    showToast('সকল শিক্ষার্থীর বকেয়া ০ করা হয়েছে');
  };

  const handleClearAllFinancials = () => {
    setData((prev) => clearAllFinancials(prev));
    setSelectedStudentId(null);
    showToast('সব হিসাব, সংগ্রহ ও বকেয়া ০ করা হয়েছে');
  };

  const handleFactoryReset = () => {
    setData((prev) => resetAllAppData(prev));
    setSelectedStudentId(null);
    setPreselectedPayment(null);
    setActiveTab('home');
    showToast('অ্যাপটি সম্পূর্ণ রিসেট করে নতুন অবস্থায় নেওয়া হয়েছে');
  };

  const handleResetMonthlyIncome = () => {
    setData((prev) => resetMonthlyIncomeCounter(prev));
    showToast('মাসিক আয় ০ করা হয়েছে');
  };

  const handleResetYearlyIncome = () => {
    setData((prev) => resetYearlyIncomeCounter(prev));
    showToast('বাৎসরিক আয় ০ করা হয়েছে');
  };

  const handleResetTotalIncome = () => {
    setData((prev) => resetTotalIncomeCounter(prev));
    showToast('মোট আয় ০ করা হয়েছে');
  };

  const handleResetNetBalance = () => {
    setData((prev) => resetNetBalanceCounter(prev));
    showToast('নেট মুনাফা / ক্যাশ ০ করা হয়েছে');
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
          className={`fixed inset-0 z-[100] bg-gradient-to-b from-[#073183] via-[#052360] to-[#031947] flex flex-col items-center justify-center gap-4 transition-opacity duration-300 no-print ${
            splashFading ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          <img
            src="./batchfee-logo.png"
            alt="BatchFee"
            className="w-32 h-32 object-contain drop-shadow-2xl"
          />
          <div className="text-center">
            <p className="text-3xl font-bold text-white leading-tight tracking-tight">
              Batch<span className="text-[#FF8A00]">Fee</span>
            </p>
            <p className="text-xs font-medium text-white/80 tracking-[0.14em] uppercase mt-1">
              Smart Fee Management
            </p>
          </div>
        </div>
      )}

      {/* First-Time Entry Screen (New Account vs Restore Existing Account from Backup) */}
      {!showSplash && setupInfo.isFirstTimeInstall && firstLaunchMode === 'choice' && (
        <FirstLaunchEntryScreen
          language={data.settings.language || 'bn'}
          themeMode={data.settings.themeMode || 'light'}
          onChangeLanguage={(lang) => {
            setData((prev) => ({
              ...prev,
              settings: { ...prev.settings, language: lang },
            }));
          }}
          onChangeThemeMode={(mode) => {
            setData((prev) => ({
              ...prev,
              settings: { ...prev.settings, themeMode: mode },
            }));
          }}
          onStartNewAccount={() => setFirstLaunchMode('wizard')}
          onRestoreExistingAccount={(restoredData) => {
            const storageKey = getTeacherStorageKey(teacherRegistry.activeTeacherId);
            try {
              window.localStorage.setItem(storageKey, JSON.stringify(restoredData));
            } catch {
              // ignore storage quota errors
            }

            const completedState = markSetupCompleted(setupInfo.resolvedState, true);
            const nowISO = new Date().toISOString();
            markBackupReminderDownloaded(teacherRegistry.activeTeacherId, nowISO);
            backupReminderCheckedForRef.current = teacherRegistry.activeTeacherId;

            setData(restoredData);
            setTeacherRegistry((prev) =>
              updateTeacherProfile(prev, prev.activeTeacherId, {
                name: restoredData.settings.directorName || prev.teachers.find((t) => t.id === prev.activeTeacherId)?.name,
                academyName: restoredData.settings.centerName,
                phone: restoredData.settings.phone,
                bio: restoredData.settings.bio,
                subjects: restoredData.settings.subjects,
                classFrom: restoredData.settings.classFrom,
                classTo: restoredData.settings.classTo,
                classesTaught: restoredData.settings.classesTaught,
              })
            );
            setSetupInfo({
              isFirstTimeInstall: false,
              resolvedState: completedState,
            });
            setSelectedStudentId(null);
            setActiveTab('home');

            const restoredSec = restoredData.settings.security;
            const hasRestoredLock = Boolean(
              restoredSec?.appLockEnabled && getEnabledAppLockMethods(restoredSec).length > 0
            );
            if (hasRestoredLock) {
              setAppLocked(false);
              setShowAccountAccess(true);
            } else {
              setAppLocked(false);
              setShowAccountAccess(false);
            }
            showToast(
              restoredData.settings.language === 'en'
                ? 'Welcome back! Your previous account has been restored.'
                : 'স্বাগতম! আপনার পুরাতন অ্যাকাউন্ট ও সব ডেটা সফলভাবে সচল হয়েছে।'
            );
          }}
        />
      )}

      {/* First-Time Installation Setup Wizard (never repeats for existing installs or updates) */}
      {!showSplash && setupInfo.isFirstTimeInstall && firstLaunchMode === 'wizard' && (
        <InitialSetupWizard
          initialState={setupInfo.resolvedState}
          initialCenterName={data.settings.centerName}
          initialDirectorName={data.settings.directorName}
          onBackToEntry={() => setFirstLaunchMode('choice')}
          onLiveAppearanceChange={(patch: {
            language?: AppLanguage;
            themeMode?: ThemeMode;
            timeZone?: string;
            timeFormat?: TimeFormat;
          }) => {
            setData((prev) => ({
              ...prev,
              settings: { ...prev.settings, ...patch },
            }));
          }}
          onComplete={(res) => {
            setData((prev) => ({
              ...prev,
              settings: {
                ...prev.settings,
                language: res.language,
                themeMode: res.themeMode,
                timeZone: res.timeZone,
                timeFormat: res.timeFormat,
                directorName: res.teacherName,
                phone: res.centerPhone || res.teacherPhone || prev.settings.phone,
                bio: res.teacherBio,
                subjects: res.subjects,
                classFrom: res.classFrom,
                classTo: res.classTo,
                classesTaught: res.classesTaught,
                centerName: res.centerName,
                address: res.centerAddress,
                logoDataUrl: res.logoDataUrl ?? prev.settings.logoDataUrl,
                logoShape: res.logoShape ?? prev.settings.logoShape,
                logoTransform: res.logoTransform ?? prev.settings.logoTransform,
                security: {
                  ...(prev.settings.security || DEFAULT_SECURITY_SETTINGS),
                  ...(res.securityPatch || {}),
                },
              },
            }));
            setTeacherRegistry((prev) =>
              updateTeacherProfile(prev, prev.activeTeacherId, {
                name: res.teacherName,
                academyName: res.centerName,
                phone: res.teacherPhone,
                bio: res.teacherBio,
                subjects: res.subjects,
                classFrom: res.classFrom,
                classTo: res.classTo,
                classesTaught: res.classesTaught,
              })
            );
            markBackupReminderForNewAccount(teacherRegistry.activeTeacherId);
            backupReminderCheckedForRef.current = null;
            setSetupInfo({
              isFirstTimeInstall: false,
              resolvedState: res.setupState,
            });
            setAppLocked(false);
            setShowAccountAccess(true);
            showToast(
              res.language === 'en'
                ? 'Setup complete! Please sign in to open Dashboard.'
                : 'সেটআপ সম্পন্ন! ড্যাশবোর্ডে যেতে লগইন করুন।'
            );
          }}
        />
      )}

      {/* Offline Login / Account Access Screen (after setup completion or logout) */}
      {!showSplash && !setupInfo.isFirstTimeInstall && showAccountAccess && (
        <AccountAccessScreen
          centerName={data.settings.centerName || APP_NAME_EN}
          logoDataUrl={data.settings.logoDataUrl}
          logoShape={data.settings.logoShape}
          logoTransform={data.settings.logoTransform}
          language={data.settings.language || 'bn'}
          themeMode={data.settings.themeMode || 'light'}
          onChangeThemeMode={(mode) => {
            setData((prev) => ({
              ...prev,
              settings: { ...prev.settings, themeMode: mode },
            }));
          }}
          teachers={teacherRegistry.teachers}
          activeTeacherId={teacherRegistry.activeTeacherId}
          security={currentSecurity}
          onSelectTeacher={handleSwitchTeacher}
          onCreateTeacher={handleCreateTeacher}
          onAuthenticated={() => {
            lastActivityMsRef.current = Date.now();
            setShowAccountAccess(false);
            setAppLocked(false);
          }}
        />
      )}

      {!setupInfo.isFirstTimeInstall && !showAccountAccess && (
      <AppShell
        settings={data.settings}
        activeTab={activeTab}
        onTabChange={handleTabChange}
        notificationCount={notifications.length + dueCustomReminders.length}
        updateAvailable={!isPlayStoreBuild && updateState.hasUpdate}
        updateLatestVersion={updateState.latestVersion}
        updateBannerDismissed={isUpdateDismissed(updateState)}
        onDismissUpdateBanner={() => {
          setUpdateState((prev) => dismissUpdateForVersion(prev));
        }}
        onOpenUpdate={() => {
          handleTabChange('more');
          window.setTimeout(() => {
            document
              .getElementById('app-update-section')
              ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 80);
        }}
        onChangeThemeMode={(mode) => {
          setData((prev) => ({
            ...prev,
            settings: { ...prev.settings, themeMode: mode },
          }));
        }}
        onOpenNotifications={() => setNotifOpen(true)}
      >
        {activeTab === 'home' && (
          <DashboardView
            data={data}
            summary={summary}
            batchSummaries={batchSummaries}
            onCollectFee={(studentId?: string) => {
              if (studentId) {
                handlePayNow(studentId, 'tuition');
              } else {
                setAccountsSubTab('collect');
                setActiveTab('accounts');
              }
            }}
            onAddStudent={() => setStudentModalMode('add')}
            onEditStudent={(studentId: string) => {
              setSelectedStudentId(studentId);
              setActiveTab('students');
              setStudentModalMode('edit');
            }}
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
            onOpenBackupSettings={() => {
              handleTabChange('more');
              window.setTimeout(() => {
                document
                  .getElementById('data-management-section')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }, 80);
            }}
            onToast={showToast}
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
              onToggleAutoCredit={handleToggleAutoCredit}
              onApplyCredit={handleApplyCredit}
              onAdjustCredit={handleAdjustCredit}
              onRequireTxPin={requireTxPin}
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
              onDeleteStudent={handleDeleteStudent}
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
            onToggleBatchActive={handleToggleBatchActive}
            onDeleteBatch={handleDeleteBatch}
            onPromoteStudents={handlePromoteStudents}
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
            onEditPayment={handleEditPayment}
            onVoidPayment={handleVoidPayment}
            onCreateOtherFee={handleCreateOtherFee}
            onDeleteOtherFee={handleDeleteOtherFee}
            onAddIncome={handleAddIncome}
            onUpdateIncome={handleUpdateIncome}
            onVoidIncome={handleVoidIncome}
            onAddExpense={handleAddExpense}
            onUpdateExpense={handleUpdateExpense}
            onVoidExpense={handleVoidExpense}
            onAddTeacher={handleAddTeacher}
            onUpdateTeacher={handleUpdateTeacher}
            onToggleTeacherActive={handleToggleTeacherActive}
            onDeleteTeacher={handleDeleteTeacher}
            onPaySalary={handlePaySalary}
            onEditSalary={handleEditSalary}
            onVoidSalary={handleVoidSalary}
            onAddRefund={handleAddRefund}
            onUpdateRefund={handleUpdateRefund}
            onVoidRefund={handleVoidRefund}
            onOpenReceipt={setActiveReceipt}
            onSelectStudent={handleOpenStudent}
            onRequireTxPin={requireTxPin}
            onToast={showToast}
          />
        )}

        {activeTab === 'more' && (
          <MoreView
            key={teacherRegistry.activeTeacherId}
            data={data}
            summary={summary}
            notificationCount={notifications.length}
            onOpenNotifications={() => setNotifOpen(true)}
            onUpdateSettings={handleUpdateSettings}
            onRolloverMonth={handleRolloverMonth}
            onRestoreBackup={handleRestoreBackup}
            onRestoreVerifiedData={handleRestoreVerifiedData}
            onMarkBackupDone={(iso?: string) => {
              const nowISO = iso || new Date().toISOString();
              markBackupReminderDownloaded(teacherRegistry.activeTeacherId, nowISO);
              setData((prev) => ({
                ...prev,
                settings: {
                  ...prev.settings,
                  lastBackupAt: nowISO,
                },
              }));
            }}
            onClearCollections={handleClearCollections}
            onClearDues={handleClearDues}
            onClearAllFinancials={handleClearAllFinancials}
            onFactoryReset={handleFactoryReset}
            onResetMonthlyIncome={handleResetMonthlyIncome}
            onResetYearlyIncome={handleResetYearlyIncome}
            onResetTotalIncome={handleResetTotalIncome}
            onResetNetBalance={handleResetNetBalance}
            teachers={teacherRegistry.teachers}
            activeTeacherId={teacherRegistry.activeTeacherId}
            onSwitchTeacher={handleSwitchTeacher}
            onCreateTeacher={handleCreateTeacher}
            onSaveTeacherProfile={handleSaveTeacherProfile}
            onUpdateSecurity={handleUpdateSecurity}
            onOpenTxPinModal={(mode) =>
              setTxPinModal({
                open: true,
                mode,
                actionTitle:
                  mode === 'setup'
                    ? 'লেনদেন সুরক্ষার জন্য নতুন PIN সেট করুন'
                    : 'আপনার Transaction PIN পরিবর্তন করুন',
              })
            }
            updateState={updateState}
            updateChecking={updateChecking}
            onCheckUpdate={() => {
              void runAppUpdateCheck(installedAppInfo.version, installedAppInfo.build, true);
            }}
            onLogout={() => {
              backupReminderCheckedForRef.current = null;
              setBackupReminder({ open: false, reason: 'none' });
              setShowAccountAccess(true);
              showToast(
                data.settings.language === 'en'
                  ? 'Logged out safely'
                  : 'সফলভাবে লগআউট হয়েছে'
              );
            }}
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
              receiptStudent
                ? getStudentBatchNames(data.batches, receiptStudent)
                : activeReceipt.batchNameSnapshot || '—'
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
            onAddCustomReminder={handleAddCustomReminder}
            onToggleCustomReminder={handleToggleCustomReminder}
            onDeleteCustomReminder={handleDeleteCustomReminder}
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
      )}

      {/* Transaction PIN Setup / Verify / Change Modal */}
      <TransactionPinModal
        open={txPinModal.open}
        mode={txPinModal.mode}
        actionTitle={txPinModal.actionTitle}
        security={currentSecurity}
        onUpdateSecurity={handleUpdateSecurity}
        onVerified={() => {
          const cb = txPinModal.onVerified;
          setTxPinModal({ open: false, mode: 'verify' });
          if (cb) cb();
          else showToast('Transaction PIN সংরক্ষিত হয়েছে');
        }}
        onCancel={() => setTxPinModal({ open: false, mode: 'verify' })}
      />

      {/* App Lock Screen (shown on cold launch / inactivity when enabled) */}
      {!setupInfo.isFirstTimeInstall &&
        !showAccountAccess &&
        appLocked &&
        currentSecurity.appLockEnabled &&
        getEnabledAppLockMethods(currentSecurity).length > 0 && (
          <AppLockScreen
            centerName={data.settings.centerName || APP_NAME_EN}
            language={data.settings.language || 'bn'}
            security={currentSecurity}
            onUnlock={() => {
              lastActivityMsRef.current = Date.now();
              setAppLocked(false);
            }}
          />
        )}

      {/* Local-Storage Backup Safety Warning & 7-Day Reminder Modal */}
      {!showSplash &&
        !setupInfo.isFirstTimeInstall &&
        !showAccountAccess &&
        !appLocked && (
          <BackupReminderModal
            open={backupReminder.open}
            language={data.settings.language || 'bn'}
            reason={backupReminder.reason}
            lastBackupAt={data.settings.lastBackupAt}
            daysSinceLastBackup={backupReminder.daysSinceLastBackup}
            onDownloadBackup={() => {
              const nowISO = new Date().toISOString();
              downloadAppBackupJson(data);
              markBackupReminderDownloaded(teacherRegistry.activeTeacherId, nowISO);
              setData((prev) => ({
                ...prev,
                settings: {
                  ...prev.settings,
                  lastBackupAt: nowISO,
                },
              }));
              showToast(
                data.settings.language === 'en'
                  ? 'Full JSON backup downloaded safely'
                  : 'সম্পূর্ণ JSON ব্যাকআপ ডাউনলোড হয়েছে'
              );
            }}
            onSkip={() => {
              markBackupReminderDismissed(teacherRegistry.activeTeacherId);
              setBackupReminder({ open: false, reason: 'none' });
            }}
            onOpenBackupSettings={() => {
              markBackupReminderDismissed(teacherRegistry.activeTeacherId);
              setBackupReminder({ open: false, reason: 'none' });
              setSelectedStudentId(null);
              setActiveTab('more');
              showToast(
                data.settings.language === 'en'
                  ? 'Scroll to Backup & Restore section'
                  : 'নিচে "ব্যাকআপ ও রিস্টোর" অংশে যান'
              );
            }}
          />
        )}
    </>
  );
}
