import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import {
  Bell,
  CalendarSync,
  Download,
  Globe,
  ImagePlus,
  Monitor,
  Moon,
  RefreshCw,
  RotateCcw,
  Save,
  Smartphone,
  Sun,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  APP_NAME_EN,
  APP_VERSION,
  DEFAULT_SMS_TEMPLATE,
  getDeviceTimeZone,
} from '../../data/coachingData';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import type {
  AppData,
  AppLanguage,
  CenterSettings,
  DashboardSummary,
  SecuritySettings,
  TeacherAccount,
  ThemeMode,
} from '../../types';
import {
  formatCurrency,
  getTodayISO,
  parseAndValidateBackup,
  serializeBackup,
} from '../../utils/coachingLogic';
import { formatMonthLabel, getLocalMonthKey, shiftMonthKey } from '../../utils/dateSystem';
import { getCopy } from '../../utils/i18n';
import { CalendarPeriodNavigator } from '../common/CalendarPeriodNavigator';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { TeacherProfileSecuritySection } from './more/TeacherProfileSecuritySection';

interface MoreViewProps {
  data: AppData;
  summary: DashboardSummary;
  notificationCount: number;
  onOpenNotifications: () => void;
  onUpdateSettings: (settings: CenterSettings) => void;
  onRolloverMonth: (nextMonth: string) => void;
  onRestoreBackup: (restored: AppData) => void;
  onMarkBackupDone: () => void;
  onClearCollections: () => void;
  onClearDues: () => void;
  onClearAllFinancials: () => void;
  onFactoryReset: () => void;
  onResetMonthlyIncome: () => void;
  onResetYearlyIncome: () => void;
  onResetTotalIncome: () => void;
  onResetNetBalance: () => void;
  teachers: TeacherAccount[];
  activeTeacherId: string;
  onSwitchTeacher: (teacherId: string) => void;
  onCreateTeacher: (name: string, phone?: string) => void;
  onSaveTeacherProfile?: (profile: {
    name: string;
    academyName: string;
    phone: string;
    bio: string;
    subjects: string[];
    classFrom: string;
    classTo: string;
    classesTaught: string[];
  }) => void;
  onUpdateSecurity?: (next: SecuritySettings) => void;
  onOpenTxPinModal?: (mode: 'setup' | 'change') => void;
  onToast: (message: string) => void;
}

type ResetAction =
  | 'monthly_only'
  | 'yearly_only'
  | 'total_only'
  | 'net_only'
  | 'collections'
  | 'dues'
  | 'all_finances'
  | 'factory';

const SMS_CHIPS = [
  { token: '{guardianName}', label: 'অভিভাবক' },
  { token: '{studentName}', label: 'শিক্ষার্থী' },
  { token: '{className}', label: 'ক্লাস' },
  { token: '{batchName}', label: 'ব্যাচ' },
  { token: '{centerName}', label: 'সেন্টার' },
  { token: '{month}', label: 'মাস' },
  { token: '{previousDue}', label: 'পূর্বের বকেয়া' },
  { token: '{currentTuitionDue}', label: 'চলতি বেতন' },
  { token: '{otherFeeDue}', label: 'অন্যান্য ফি' },
  { token: '{totalDue}', label: 'মোট পরিশোধযোগ্য' },
  { token: '{phone}', label: 'মোবাইল' },
];

async function compressLogoFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ফাইল পড়া যায়নি'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('ছবিটি সঠিক নয়'));
      img.onload = () => {
        const maxSide = 160;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('ক্যানভাস প্রস্তুত হয়নি'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/png', 0.9));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function MoreView({
  data,
  summary,
  notificationCount,
  onOpenNotifications,
  onUpdateSettings,
  onRolloverMonth,
  onRestoreBackup,
  onMarkBackupDone,
  onClearCollections,
  onClearDues,
  onClearAllFinancials,
  onFactoryReset,
  onResetMonthlyIncome,
  onResetYearlyIncome,
  onResetTotalIncome,
  onResetNetBalance,
  teachers,
  activeTeacherId,
  onSwitchTeacher,
  onCreateTeacher,
  onSaveTeacherProfile,
  onUpdateSecurity,
  onOpenTxPinModal,
  onToast,
}: MoreViewProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const [form, setForm] = useState<CenterSettings>(data.settings);
  const [newTeacherOpen, setNewTeacherOpen] = useState(false);
  const [newTeacherName, setNewTeacherName] = useState('');
  const [newTeacherPhone, setNewTeacherPhone] = useState('');
  const currentMonthKey = data.settings.activeMonthKey || getLocalMonthKey();
  const [nextMonthKey, setNextMonthKey] = useState(shiftMonthKey(currentMonthKey, 1));
  const [confirmRollover, setConfirmRollover] = useState(false);
  const lang: AppLanguage = data.settings.language || 'bn';
  const themeMode: ThemeMode = data.settings.themeMode || 'light';
  const copy = getCopy(lang);
  const nextMonth = formatMonthLabel(nextMonthKey, 'bn');
  const nextMonthDisplay = formatMonthLabel(nextMonthKey, lang);
  const [pendingRestore, setPendingRestore] = useState<AppData | null>(null);
  const [pendingReset, setPendingReset] = useState<ResetAction | null>(null);
  const [backupError, setBackupError] = useState<string | null>(null);
  const [installedVersion, setInstalledVersion] = useState(APP_VERSION);
  const [installedBuild, setInstalledBuild] = useState<number | null>(null);
  const [updateChecking, setUpdateChecking] = useState(false);
  const [updateInfo, setUpdateInfo] = useState<{
    status: 'idle' | 'latest' | 'available' | 'error';
    latestVersion?: string;
    latestBuild?: number;
    downloadUrl?: string;
    message?: string;
  }>({ status: 'idle' });

  const logoInputRef = useRef<HTMLInputElement>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    const readNativeInfo = async () => {
      try {
        if (Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('App')) {
          const info = await Promise.resolve(CapacitorApp.getInfo());
          if (!active || !info) return;
          if (info.version) setInstalledVersion(info.version);
          const parsedBuild = Number(info.build);
          if (Number.isFinite(parsedBuild) && parsedBuild > 0) {
            setInstalledBuild(parsedBuild);
          }
        }
      } catch {
        // fallback cleanly to APP_VERSION on web or older devices
      }
    };
    void readNativeInfo();
    return () => {
      active = false;
    };
  }, []);

  const handleCheckForUpdate = async () => {
    if (updateChecking) return;
    setUpdateChecking(true);
    try {
      const resp = await fetch(
        'https://api.github.com/repos/mominkhan404586-blip/-/releases/latest',
        { headers: { Accept: 'application/vnd.github+json' } }
      );
      if (!resp.ok) {
        throw new Error('আপডেট তথ্য পাওয়া যায়নি।');
      }
      const rel = (await resp.json()) as {
        name?: string;
        body?: string;
        html_url?: string;
        assets?: { name?: string; browser_download_url?: string }[];
      };
      const apkAsset = rel.assets?.find((a) => a.name?.toLowerCase().endsWith('.apk'));
      const downloadUrl =
        apkAsset?.browser_download_url ||
        'https://github.com/mominkhan404586-blip/-/releases/download/latest/BatchFee.apk';

      const codeMatch = rel.body?.match(/versionCode\s*`?(\d+)`?/i);
      const verMatch =
        rel.body?.match(/v(\d+\.\d+\.\d+)/i) || rel.name?.match(/v(\d+\.\d+\.\d+)/i);
      const latestBuild = codeMatch ? Number(codeMatch[1]) : undefined;
      const latestVersion = verMatch ? verMatch[1] : undefined;

      const isNewerByCode =
        latestBuild !== undefined &&
        installedBuild !== null &&
        latestBuild > installedBuild;
      const isNewerByVer = (() => {
        if (!latestVersion) return false;
        const a = latestVersion.split('.').map(Number);
        const b = installedVersion.split('.').map(Number);
        for (let i = 0; i < 3; i += 1) {
          const av = a[i] || 0;
          const bv = b[i] || 0;
          if (av !== bv) return av > bv;
        }
        return false;
      })();

      if (isNewerByCode || isNewerByVer) {
        setUpdateInfo({
          status: 'available',
          latestVersion,
          latestBuild,
          downloadUrl,
          message: `নতুন আপডেট পাওয়া গেছে${latestVersion ? ` (v${latestVersion})` : ''}। পুরোনো অ্যাপ আনইনস্টল না করেই সরাসরি আপডেট করুন।`,
        });
      } else {
        setUpdateInfo({
          status: 'latest',
          latestVersion: latestVersion || installedVersion,
          latestBuild,
          downloadUrl,
          message: 'আপনি ইতিমধ্যেই সর্বশেষ সংস্করণ ব্যবহার করছেন।',
        });
      }
    } catch {
      setUpdateInfo({
        status: 'error',
        message: 'ইন্টারনেট সংযোগ নেই বা এই মুহূর্তে আপডেট যাচাই করা যায়নি।',
      });
    } finally {
      setUpdateChecking(false);
    }
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings({
      ...form,
      centerName: form.centerName.trim() || APP_NAME_EN,
      directorName: form.directorName.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
      defaultPaymentDueDay: Math.min(
        31,
        Math.max(1, Math.round(Number(form.defaultPaymentDueDay) || 10))
      ),
      receiptNote: form.receiptNote.trim(),
      smsTemplate: form.smsTemplate.trim() || DEFAULT_SMS_TEMPLATE,
    });
    onToast('সেটিংস সংরক্ষিত হয়েছে');
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await compressLogoFile(file);
      const updated = { ...form, logoDataUrl: dataUrl };
      setForm(updated);
      onUpdateSettings(updated);
      onToast('লোগো আপলোড ও সংরক্ষিত হয়েছে');
    } catch {
      onToast('লোগো আপলোড করা যায়নি');
    }
  };

  const handleRemoveLogo = () => {
    const updated = { ...form, logoDataUrl: undefined };
    setForm(updated);
    onUpdateSettings(updated);
    onToast('লোগো মুছে ফেলা হয়েছে');
  };

  const handleDownloadBackup = () => {
    const json = serializeBackup(data);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `batchfee-backup-${getTodayISO()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onMarkBackupDone();
    onToast('সম্পূর্ণ JSON ব্যাকআপ ডাউনলোড হয়েছে');
  };

  const handleSelectRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    setBackupError(null);
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = parseAndValidateBackup(String(reader.result || ''));
      if (!result.valid || !result.data) {
        setBackupError(result.error || 'ব্যাকআপ ফাইলটি সঠিক নয়।');
        return;
      }
      setPendingRestore(result.data);
    };
    reader.readAsText(file);
  };

  const handleAppendToken = (token: string) => {
    setForm((prev) => ({
      ...prev,
      smsTemplate: `${prev.smsTemplate}${prev.smsTemplate.endsWith(' ') ? '' : ' '}${token}`,
    }));
  };

  return (
    <div className="space-y-4">
      {/* PWA Install Card */}
      {!isInstalled && (isInstallable || isIOS) && (
        <div className="bg-[#E3F2EC] border border-[#0F6B50]/20 rounded-2xl p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-[#0F6B50] text-white flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#0B533E]">
                {APP_NAME_EN} অ্যাপ ফোনে ইনস্টল করুন
              </p>
              <p className="text-xs text-[#445C53]">
                {isIOS
                  ? 'Safari-এর Share বাটন থেকে "Add to Home Screen" দিন।'
                  : 'ইন্টারনেট ছাড়াই দ্রুত ব্যবহার করতে হোম স্ক্রিনে রাখুন।'}
              </p>
            </div>
          </div>
          {isInstallable && (
            <button
              type="button"
              onClick={async () => {
                const ok = await install();
                if (ok) onToast('অ্যাপ ইনস্টল হয়েছে');
              }}
              className="px-4 min-h-[40px] rounded-xl bg-[#0F6B50] text-white text-xs font-bold shrink-0 cursor-pointer"
            >
              ইনস্টল
            </button>
          )}
        </div>
      )}

      {/* Quick Notification Center Card */}
      <button
        type="button"
        onClick={onOpenNotifications}
        className="w-full bg-white rounded-2xl border border-[#DCE6E1] p-4 flex items-center justify-between gap-3 hover:border-[#0F6B50] transition-colors cursor-pointer text-left"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-10 h-10 rounded-xl bg-[#FEECEC] text-[#B91C1C] flex items-center justify-center shrink-0">
            <Bell className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold text-[#11221B]">নোটিফিকেশন ও রিমাইন্ডার সেন্টার</p>
            <p className="text-xs text-[#687E76]">
              বকেয়া বেতন, পরীক্ষার ফি ও শিট ফি-এর রিমাইন্ডার পাঠান
            </p>
          </div>
        </div>
        <span className="px-2.5 py-1 rounded-lg bg-[#FEECEC] text-[#B91C1C] text-xs font-bold font-mono shrink-0">
          {notificationCount}টি
        </span>
      </button>

      {/* Teacher Profile, Qualifications & App Security */}
      <TeacherProfileSecuritySection
        settings={data.settings}
        activeTeacher={teachers.find((t) => t.id === activeTeacherId)}
        onSaveTeacherProfile={(profile) => {
          if (onSaveTeacherProfile) {
            onSaveTeacherProfile(profile);
          } else {
            onUpdateSettings({
              ...data.settings,
              directorName: profile.name || data.settings.directorName,
              centerName: profile.academyName || data.settings.centerName,
              phone: profile.phone || data.settings.phone,
              bio: profile.bio,
              subjects: profile.subjects,
              classFrom: profile.classFrom,
              classTo: profile.classTo,
              classesTaught: profile.classesTaught,
            });
          }
        }}
        onUpdateSecurity={(next) => {
          if (onUpdateSecurity) onUpdateSecurity(next);
          else onUpdateSettings({ ...data.settings, security: next });
        }}
        onOpenTxPinModal={(mode) => {
          if (onOpenTxPinModal) onOpenTxPinModal(mode);
        }}
        onToast={onToast}
      />

      {/* Language (বাংলা / English) & Theme (Light / Dark / System) Settings */}
      <section
        className="bg-white rounded-2xl border border-[#DCE6E1] p-4 sm:p-5 space-y-4"
        data-no-i18n="true"
      >
        <div>
          <h2 className="text-base font-bold text-[#11221B]">{copy.languageThemeTitle}</h2>
          <p className="text-xs text-[#687E76] mt-0.5 leading-relaxed">
            {copy.languageThemeDesc}
          </p>
        </div>

        {/* Language Selector */}
        <div className="space-y-2">
          <p className="text-xs font-bold text-[#445C53] flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-[#0F6B50]" />
            {copy.languageLabel}
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            {(
              [
                { id: 'bn', label: 'বাংলা', sub: 'Bengali' },
                { id: 'en', label: 'English', sub: 'ইংরেজি' },
              ] as const
            ).map((opt) => {
              const active = lang === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    const updated: CenterSettings = { ...data.settings, language: opt.id };
                    setForm((prev) => ({ ...prev, language: opt.id }));
                    onUpdateSettings(updated);
                    onToast(getCopy(opt.id).languageChangedToast);
                  }}
                  aria-pressed={active}
                  className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#E3F2EC] border-[#0F6B50] text-[#0B533E]'
                      : 'bg-[#F4F7F5] border-[#DCE6E1] text-[#445C53] hover:bg-[#EAF2EE]'
                  }`}
                >
                  <p className="text-sm font-bold leading-tight">{opt.label}</p>
                  <p className="text-[11px] opacity-80 mt-0.5">{opt.sub}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Theme Mode Selector */}
        <div className="space-y-2 pt-2 border-t border-[#EAF2EE]">
          <p className="text-xs font-bold text-[#445C53] flex items-center gap-1.5">
            {themeMode === 'dark' ? (
              <Moon className="w-3.5 h-3.5 text-[#0F6B50]" />
            ) : themeMode === 'system' ? (
              <Monitor className="w-3.5 h-3.5 text-[#0F6B50]" />
            ) : (
              <Sun className="w-3.5 h-3.5 text-[#0F6B50]" />
            )}
            {copy.themeLabel}
          </p>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                {
                  id: 'light',
                  label: copy.themeLight,
                  desc: copy.themeLightDesc,
                  Icon: Sun,
                  toast: copy.themeChangedLight,
                },
                {
                  id: 'dark',
                  label: copy.themeDark,
                  desc: copy.themeDarkDesc,
                  Icon: Moon,
                  toast: copy.themeChangedDark,
                },
                {
                  id: 'system',
                  label: copy.themeSystem,
                  desc: copy.themeSystemDesc,
                  Icon: Monitor,
                  toast: copy.themeChangedSystem,
                },
              ] as const
            ).map((opt) => {
              const Icon = opt.Icon;
              const active = themeMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    const updated: CenterSettings = { ...data.settings, themeMode: opt.id };
                    setForm((prev) => ({ ...prev, themeMode: opt.id }));
                    onUpdateSettings(updated);
                    onToast(opt.toast);
                  }}
                  aria-pressed={active}
                  className={`p-2.5 sm:p-3 rounded-xl border text-left transition-colors cursor-pointer flex flex-col gap-1 ${
                    active
                      ? 'bg-[#E3F2EC] border-[#0F6B50] text-[#0B533E]'
                      : 'bg-[#F4F7F5] border-[#DCE6E1] text-[#445C53] hover:bg-[#EAF2EE]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <p className="text-[11px] sm:text-xs font-bold leading-tight">{opt.label}</p>
                  <p className="hidden sm:block text-[10px] opacity-80 leading-snug">
                    {opt.desc}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Isolated Teacher Accounts Switcher */}
      <section className="bg-white rounded-2xl border border-[#DCE6E1] p-4 sm:p-5 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-[#11221B]">শিক্ষক অ্যাকাউন্ট</h2>
            <p className="text-xs text-[#687E76] mt-0.5">
              প্রত্যেক শিক্ষকের শিক্ষার্থী, ব্যাচ ও বেতন হিসাব আলাদাভাবে সংরক্ষিত থাকে।
            </p>
          </div>
          <button
            type="button"
            onClick={() => setNewTeacherOpen((prev) => !prev)}
            className="min-h-[38px] px-3 rounded-xl bg-[#E3F2EC] text-[#0B533E] hover:bg-[#D5EBE2] text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            নতুন শিক্ষক
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {teachers.map((t) => {
            const isCurrent = t.id === activeTeacherId;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  if (!isCurrent) onSwitchTeacher(t.id);
                }}
                className={`px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  isCurrent
                    ? 'bg-[#F0F8F4] border-[#0F6B50]'
                    : 'bg-white border-[#DCE6E1] hover:bg-[#F8FBFA]'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#11221B] truncate">{t.name}</p>
                  <p className="text-[11px] text-[#687E76] truncate font-mono">
                    {t.phone || (isCurrent ? 'সক্রিয় অ্যাকাউন্ট' : 'সুইচ করতে ট্যাপ করুন')}
                  </p>
                </div>
                {isCurrent && (
                  <span className="px-2 py-0.5 rounded-md bg-[#0F6B50] text-white text-[10px] font-bold flex items-center gap-1 shrink-0">
                    <UserCheck className="w-3 h-3" />
                    সক্রিয়
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {newTeacherOpen && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newTeacherName.trim()) {
                onToast('শিক্ষকের নাম লিখুন');
                return;
              }
              onCreateTeacher(newTeacherName.trim(), newTeacherPhone.trim() || undefined);
              setNewTeacherName('');
              setNewTeacherPhone('');
              setNewTeacherOpen(false);
            }}
            className="p-3.5 rounded-xl bg-[#F4F7F5] border border-[#DCE6E1] space-y-2.5"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={newTeacherName}
                onChange={(e) => setNewTeacherName(e.target.value)}
                placeholder="শিক্ষকের নাম *"
                aria-label="নতুন শিক্ষকের নাম"
                className="w-full min-h-[40px] px-3 rounded-xl border border-[#DCE6E1] bg-white text-sm outline-none focus:border-[#0F6B50]"
              />
              <input
                type="tel"
                inputMode="tel"
                value={newTeacherPhone}
                onChange={(e) => setNewTeacherPhone(e.target.value)}
                placeholder="মোবাইল নম্বর (ঐচ্ছিক)"
                aria-label="নতুন শিক্ষকের মোবাইল নম্বর"
                className="w-full min-h-[40px] px-3 rounded-xl border border-[#DCE6E1] bg-white text-sm font-mono outline-none focus:border-[#0F6B50]"
              />
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setNewTeacherOpen(false)}
                className="min-h-[38px] px-3.5 rounded-xl bg-white border border-[#DCE6E1] text-xs font-semibold text-[#445C53] cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="submit"
                className="min-h-[38px] px-4 rounded-xl bg-[#0F6B50] text-white text-xs font-bold cursor-pointer"
              >
                তৈরি ও চালু করুন
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Center Settings Form */}
      <form
        onSubmit={handleSaveSettings}
        className="bg-white rounded-2xl border border-[#DCE6E1] p-4 sm:p-5 space-y-4"
      >
        <h2 className="text-base font-bold text-[#11221B]">প্রতিষ্ঠান ও সেটিংস</h2>

        {/* Offline Logo Upload */}
        <div className="flex items-center gap-3 p-3 rounded-xl bg-[#F4F7F5] border border-[#DCE6E1]">
          {form.logoDataUrl ? (
            <img
              src={form.logoDataUrl}
              alt="প্রতিষ্ঠানের লোগো"
              className="w-14 h-14 rounded-xl object-cover border border-[#DCE6E1] bg-white shrink-0"
            />
          ) : (
            <span className="w-14 h-14 rounded-xl bg-[#E3F2EC] text-[#0B533E] flex items-center justify-center shrink-0">
              <ImagePlus className="w-6 h-6" />
            </span>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-[#11221B]">সেন্টারের লোগো (অফলাইন)</p>
            <p className="text-[11px] text-[#687E76] mt-0.5">
              রশিদ ও অ্যাপ হেডারে প্রদর্শিত হবে। ফোনেই সংরক্ষিত থাকে।
            </p>
            <div className="flex flex-wrap gap-2 mt-2">
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                className="px-3 py-1.5 rounded-lg bg-[#0F6B50] text-white text-xs font-semibold cursor-pointer"
              >
                {form.logoDataUrl ? 'লোগো পরিবর্তন' : 'লোগো আপলোড'}
              </button>
              {form.logoDataUrl && (
                <button
                  type="button"
                  onClick={handleRemoveLogo}
                  className="px-3 py-1.5 rounded-lg bg-[#FEECEC] text-[#B91C1C] text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  মুছুন
                </button>
              )}
            </div>
          </div>
          <input
            ref={logoInputRef}
            type="file"
            accept="image/*"
            onChange={handleLogoUpload}
            className="hidden"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label htmlFor="set-name" className="text-xs font-semibold text-[#445C53]">
              কোচিং সেন্টারের নাম
            </label>
            <input
              id="set-name"
              type="text"
              placeholder="আপনার প্রতিষ্ঠানের নাম লিখুন"
              value={form.centerName}
              onChange={(e) => setForm({ ...form, centerName: e.target.value })}
              className="w-full min-h-[42px] px-3 rounded-xl border border-[#DCE6E1] text-sm outline-none focus:border-[#0F6B50]"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="set-director" className="text-xs font-semibold text-[#445C53]">
              শিক্ষক / পরিচালকের নাম
            </label>
            <input
              id="set-director"
              type="text"
              placeholder="শিক্ষক বা পরিচালকের নাম"
              value={form.directorName}
              onChange={(e) => setForm({ ...form, directorName: e.target.value })}
              className="w-full min-h-[42px] px-3 rounded-xl border border-[#DCE6E1] text-sm outline-none focus:border-[#0F6B50]"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="set-phone" className="text-xs font-semibold text-[#445C53]">
              মোবাইল নম্বর
            </label>
            <input
              id="set-phone"
              type="text"
              placeholder="01XXXXXXXXX"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full min-h-[42px] px-3 rounded-xl border border-[#DCE6E1] text-sm font-mono outline-none focus:border-[#0F6B50]"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="set-address" className="text-xs font-semibold text-[#445C53]">
              ঠিকানা
            </label>
            <input
              id="set-address"
              type="text"
              placeholder="প্রতিষ্ঠানের ঠিকানা"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full min-h-[42px] px-3 rounded-xl border border-[#DCE6E1] text-sm outline-none focus:border-[#0F6B50]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1">
            <label htmlFor="set-due-day" className="text-xs font-semibold text-[#445C53]">
              ডিফল্ট বেতন দেওয়ার তারিখ (১–৩১)
            </label>
            <input
              id="set-due-day"
              type="number"
              inputMode="numeric"
              min={1}
              max={31}
              value={form.defaultPaymentDueDay ?? 10}
              onChange={(e) =>
                setForm({
                  ...form,
                  defaultPaymentDueDay: e.target.value ? Number(e.target.value) : 10,
                })
              }
              className="w-full min-h-[42px] px-3 rounded-xl border border-[#DCE6E1] text-sm font-mono outline-none focus:border-[#0F6B50]"
            />
          </div>
          <div className="space-y-1 sm:col-span-2">
            <label htmlFor="set-receipt-note" className="text-xs font-semibold text-[#445C53]">
              রশিদের নিচের বার্তা
            </label>
            <input
              id="set-receipt-note"
              type="text"
              value={form.receiptNote}
              onChange={(e) => setForm({ ...form, receiptNote: e.target.value })}
              className="w-full min-h-[42px] px-3 rounded-xl border border-[#DCE6E1] text-sm outline-none focus:border-[#0F6B50]"
            />
          </div>
        </div>

        {/* Editable SMS Template */}
        <div className="space-y-2 pt-2 border-t border-[#EAF2EE]">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="set-sms-template" className="text-xs font-bold text-[#11221B]">
              SMS রিমাইন্ডার টেমপ্লেট
            </label>
            <button
              type="button"
              onClick={() => setForm({ ...form, smsTemplate: DEFAULT_SMS_TEMPLATE })}
              className="text-[11px] font-semibold text-[#0F6B50] hover:underline cursor-pointer"
            >
              ডিফল্ট টেমপ্লেট
            </button>
          </div>
          <textarea
            id="set-sms-template"
            rows={4}
            value={form.smsTemplate}
            onChange={(e) => setForm({ ...form, smsTemplate: e.target.value })}
            className="w-full p-3 rounded-xl border border-[#DCE6E1] text-xs sm:text-sm leading-relaxed outline-none focus:border-[#0F6B50]"
          />
          <div className="flex flex-wrap gap-1.5">
            {SMS_CHIPS.map((c) => (
              <button
                key={c.token}
                type="button"
                onClick={() => handleAppendToken(c.token)}
                className="px-2 py-1 rounded-lg bg-[#EAF2EE] hover:bg-[#DCE6E1] text-[#0B533E] text-[11px] font-medium cursor-pointer"
              >
                + {c.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="submit"
          className="w-full sm:w-auto px-6 min-h-[44px] rounded-xl bg-[#0F6B50] hover:bg-[#0B533E] text-white text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          সেটিংস সংরক্ষণ করুন
        </button>
      </form>

      {/* Monthly Billing Cycle Rollover */}
      <div className="bg-white rounded-2xl border border-[#DCE6E1] p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2">
          <CalendarSync className="w-5 h-5 text-[#0F6B50]" />
          <h3 className="text-sm sm:text-base font-bold text-[#11221B]">
            নতুন মাস শুরু (Billing Rollover)
          </h3>
        </div>
        <p className="text-xs text-[#687E76] leading-relaxed">
          বর্তমান মাস <strong className="text-[#11221B]">{data.settings.activeMonthLabel}</strong>-এর
          মাসিক আদায় <strong className="text-[#0F6B50]">মোবাইলের ডিফল্ট টাইমজোন</strong> অনুযায়ী
          প্রতি মাসের ১ তারিখে এবং বাৎসরিক আয় প্রতি বছর ১ জানুয়ারিতে স্বয়ংক্রিয়ভাবে নতুন ০ থেকে শুরু
          হবে। পুরোনো সব পেমেন্ট রশিদ রিপোর্টে সুরক্ষিত থাকবে।
        </p>
        <div className="px-3 py-2 rounded-xl bg-[#F4F7F5] border border-[#DCE6E1] flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="text-[#445C53] font-medium">
            ডিভাইস টাইমজোন: <strong className="font-mono text-[#11221B]">{getDeviceTimeZone()}</strong>
          </span>
          <span className="text-[#0F6B50] font-semibold">
            মাসিক ও বাৎসরিক অটো রিসেট চালু আছে
          </span>
        </div>
        <div className="space-y-2.5">
          <CalendarPeriodNavigator
            monthKey={nextMonthKey}
            onChangeMonthKey={setNextMonthKey}
            lang={lang}
            showTimezone={false}
            compact
            label={lang === 'en' ? 'Choose target month & year' : 'টার্গেট মাস ও বছর নির্বাচন করুন'}
          />
          <button
            type="button"
            onClick={() => setConfirmRollover(true)}
            className="w-full sm:w-auto px-5 min-h-[42px] rounded-xl bg-[#E3F2EC] text-[#0B533E] hover:bg-[#D5EBE2] text-xs sm:text-sm font-bold cursor-pointer"
          >
            {copy.rolloverButton} ({nextMonthDisplay})
          </button>
        </div>
      </div>

      {/* Offline Backup & Restore */}
      <div className="bg-white rounded-2xl border border-[#DCE6E1] p-4 sm:p-5 space-y-3">
        <h3 className="text-sm sm:text-base font-bold text-[#11221B]">
          অফলাইন ব্যাকআপ ও রিস্টোর (JSON)
        </h3>
        <p className="text-xs text-[#687E76]">
          এক ফোন থেকে অন্য ফোনে সব ক্লাস, ব্যাচ, শিক্ষার্থী, অন্যান্য ফি ও লেনদেন স্থানান্তর করতে JSON
          ব্যাকআপ ব্যবহার করুন।
          {data.settings.lastBackupAt && (
            <span className="block mt-1 font-mono">
              সর্বশেষ ব্যাকআপ: {new Date(data.settings.lastBackupAt).toLocaleString('bn-BD')}
            </span>
          )}
        </p>

        {backupError && (
          <div className="p-3 rounded-xl bg-[#FEECEC] text-[#B91C1C] text-xs font-medium">
            {backupError}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="min-h-[44px] rounded-xl bg-[#0F6B50] text-white text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            ব্যাকআপ ডাউনলোড
          </button>
          <button
            type="button"
            onClick={() => backupInputRef.current?.click()}
            className="min-h-[44px] rounded-xl bg-[#EAF2EE] text-[#11221B] text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            ব্যাকআপ রিস্টোর
          </button>
          <input
            ref={backupInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleSelectRestoreFile}
            className="hidden"
          />
        </div>
      </div>

      {/* Clear Balances & Reset Financial Records */}
      <div className="bg-white rounded-2xl border border-[#F5C6C6] p-4 sm:p-5 space-y-3.5">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-xl bg-[#FEECEC] text-[#B91C1C] flex items-center justify-center shrink-0">
            <RotateCcw className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-bold text-[#11221B]">
              হিসাব ক্লিয়ার ও ব্যালেন্স জিরো (০)
            </h3>
            <p className="text-[11px] text-[#687E76]">
              ক্লিয়ার করার আগে চাইলে উপরের ব্যাকআপ ডাউনলোড করে সংরক্ষণ করতে পারেন।
            </p>
          </div>
        </div>

        {/* Live snapshot of current balances */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          <div className="p-2.5 rounded-xl bg-[#F4F7F5] border border-[#DCE6E1]">
            <p className="text-[10px] text-[#687E76]">নিট মুনাফা / ক্যাশ</p>
            <p className="text-xs sm:text-sm font-bold font-mono tabular-nums text-[#11221B]">
              {formatCurrency(summary.netBalance)}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-[#F4F7F5] border border-[#DCE6E1]">
            <p className="text-[10px] text-[#687E76]">মাসিক আয়</p>
            <p className="text-xs sm:text-sm font-bold font-mono tabular-nums text-[#0F6B50]">
              {formatCurrency(summary.monthlyIncome)}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-[#F4F7F5] border border-[#DCE6E1]">
            <p className="text-[10px] text-[#687E76]">বাৎসরিক আয়</p>
            <p className="text-xs sm:text-sm font-bold font-mono tabular-nums text-[#0F6B50]">
              {formatCurrency(summary.yearlyIncome)}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-[#F4F7F5] border border-[#DCE6E1]">
            <p className="text-[10px] text-[#687E76]">মোট আয় / সংগ্রহ</p>
            <p className="text-xs sm:text-sm font-bold font-mono tabular-nums text-[#11221B]">
              {formatCurrency(summary.totalCollected)}
            </p>
          </div>
          <div className="col-span-2 sm:col-span-1 p-2.5 rounded-xl bg-[#FEECEC]/60 border border-[#F5C6C6]">
            <p className="text-[10px] text-[#B91C1C]">মোট বকেয়া</p>
            <p className="text-xs sm:text-sm font-bold font-mono tabular-nums text-[#B91C1C]">
              {formatCurrency(summary.totalDue)}
            </p>
          </div>
        </div>

        {/* Independent per-metric zeroing (keeps payment receipts & student records safe) */}
        <div className="space-y-2 pt-1">
          <p className="text-[11px] font-bold text-[#445C53]">
            নির্দিষ্ট হিসাব আলাদাভাবে ০ করুন (রশিদ ও ইতিহাস মুছবে না)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setPendingReset('monthly_only')}
              className="min-h-[42px] px-3.5 rounded-xl border border-[#DCE6E1] bg-white hover:bg-[#EAF2EE] text-[#11221B] text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer"
            >
              <span>মাসিক আয় ০ করুন</span>
              <span className="text-[11px] text-[#0F6B50] font-mono font-bold shrink-0">
                {formatCurrency(summary.monthlyIncome)}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setPendingReset('yearly_only')}
              className="min-h-[42px] px-3.5 rounded-xl border border-[#DCE6E1] bg-white hover:bg-[#EAF2EE] text-[#11221B] text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer"
            >
              <span>বাৎসরিক আয় ০ করুন</span>
              <span className="text-[11px] text-[#0F6B50] font-mono font-bold shrink-0">
                {formatCurrency(summary.yearlyIncome)}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setPendingReset('total_only')}
              className="min-h-[42px] px-3.5 rounded-xl border border-[#DCE6E1] bg-white hover:bg-[#EAF2EE] text-[#11221B] text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer"
            >
              <span>মোট আয় ০ করুন</span>
              <span className="text-[11px] text-[#11221B] font-mono font-bold shrink-0">
                {formatCurrency(summary.totalCollected)}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setPendingReset('net_only')}
              className="min-h-[42px] px-3.5 rounded-xl border border-[#DCE6E1] bg-white hover:bg-[#EAF2EE] text-[#11221B] text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer"
            >
              <span>নেট মুনাফা / ক্যাশ ০ করুন</span>
              <span className="text-[11px] text-[#11221B] font-mono font-bold shrink-0">
                {formatCurrency(summary.netBalance)}
              </span>
            </button>
          </div>
        </div>

        <div className="space-y-2 pt-2 border-t border-[#F1E2E2]">
          <p className="text-[11px] font-bold text-[#B91C1C]">
            স্থায়ীভাবে রেকর্ড মুছে ০ করুন
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setPendingReset('collections')}
              className="min-h-[44px] px-3.5 rounded-xl border border-[#DCE6E1] bg-[#F8FBFA] hover:bg-[#EAF2EE] text-[#11221B] text-xs sm:text-sm font-semibold text-left flex items-center justify-between gap-2 transition-colors cursor-pointer"
            >
              <span>আয়, খরচ ও সংগ্রহ ০ করুন</span>
              <span className="text-[10px] text-[#687E76] font-mono shrink-0">
                {data.payments.length + data.expenses.length}টি
              </span>
            </button>

            <button
              type="button"
              onClick={() => setPendingReset('dues')}
              className="min-h-[44px] px-3.5 rounded-xl border border-[#DCE6E1] bg-[#F8FBFA] hover:bg-[#EAF2EE] text-[#11221B] text-xs sm:text-sm font-semibold text-left flex items-center justify-between gap-2 transition-colors cursor-pointer"
            >
              <span>সকল বকেয়া ০ করুন</span>
              <span className="text-[10px] text-[#B91C1C] font-mono shrink-0">
                {formatCurrency(summary.totalDue)}
              </span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => setPendingReset('all_finances')}
            className="min-h-[46px] px-4 rounded-xl bg-[#B91C1C] hover:opacity-90 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-opacity cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            সব হিসাব ও বকেয়া ০ করুন
          </button>

          <button
            type="button"
            onClick={() => setPendingReset('factory')}
            className="min-h-[46px] px-4 rounded-xl border border-[#F5C6C6] bg-[#FEECEC] hover:bg-[#FBD6D6] text-[#B91C1C] text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            সম্পূর্ণ অ্যাপ রিসেট (সব মুছুন)
          </button>
        </div>
      </div>

      {/* About & In-Place Update Section — BatchFee */}
      <div className="bg-white rounded-2xl border border-[#DCE6E1] p-4 sm:p-5 space-y-3.5">
        <div className="flex items-center gap-3.5">
          <img
            src="/batchfee-logo.png"
            alt={APP_NAME_EN}
            className="w-14 h-14 rounded-2xl object-contain shrink-0"
          />
          <div className="min-w-0 flex-1">
            <p className="text-base font-bold text-[#11221B]">
              Batch<span className="text-[#F97316]">Fee</span>
            </p>
            <p className="text-xs text-[#687E76] mt-0.5">
              Smart Fee Management · সংস্করণ {installedVersion}
              {installedBuild ? ` (Build ${installedBuild})` : ''}
            </p>
            <p className="text-[11px] text-[#0F6B50] font-medium mt-0.5">
              সকল তথ্য আপনার ডিভাইসেই নিরাপদে সংরক্ষিত থাকে।
            </p>
          </div>
        </div>

        <div className="pt-3 border-t border-[#EAF2EE] space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-[#445C53]">
              আপডেট করলে পুরোনো অ্যাপ মুছতে হবে না—সব ডেটা অক্ষত থাকবে।
            </p>
            <button
              type="button"
              onClick={handleCheckForUpdate}
              disabled={updateChecking}
              className="min-h-[38px] px-3.5 rounded-xl bg-[#E3F2EC] hover:bg-[#D4EAE1] text-[#0B533E] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60 shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${updateChecking ? 'animate-spin' : ''}`} />
              {updateChecking ? 'চেক হচ্ছে...' : 'আপডেট চেক করুন'}
            </button>
          </div>

          {updateInfo.status !== 'idle' && (
            <div
              className={`rounded-xl p-3 text-xs flex flex-wrap items-center justify-between gap-2 border ${
                updateInfo.status === 'available'
                  ? 'bg-[#FFF2E6] border-[#F97316]/40 text-[#9A3412]'
                  : updateInfo.status === 'latest'
                  ? 'bg-[#E3F2EC] border-[#0F6B50]/25 text-[#0B533E]'
                  : 'bg-[#F4F7F5] border-[#DCE6E1] text-[#445C53]'
              }`}
            >
              <span className="font-medium">{updateInfo.message}</span>
              {updateInfo.status === 'available' && updateInfo.downloadUrl && (
                <a
                  href={updateInfo.downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[34px] px-3 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  আপডেট ডাউনলোড
                </a>
              )}
            </div>
          )}
        </div>
      </div>

      {confirmRollover && (
        <ConfirmDialog
          title={`"${nextMonth}" চালু করবেন?`}
          description="সকল সক্রিয় শিক্ষার্থীর বর্তমান মাসের বকেয়া পূর্বের বকেয়ায় যুক্ত হবে এবং চলতি মাসের পরিশোধ ০ হবে।"
          confirmLabel="হ্যাঁ, চালু করুন"
          danger={false}
          onConfirm={() => {
            onRolloverMonth(nextMonth);
            setConfirmRollover(false);
          }}
          onCancel={() => setConfirmRollover(false)}
        />
      )}

      {pendingRestore && (
        <ConfirmDialog
          title="ব্যাকআপ রিস্টোর করবেন?"
          description={`এই ফাইলে ${pendingRestore.students.length} জন শিক্ষার্থী, ${pendingRestore.batches.length}টি ব্যাচ ও ${pendingRestore.payments.length}টি পেমেন্ট রয়েছে। বর্তমান ডেটা প্রতিস্থাপিত হবে।`}
          confirmLabel="রিস্টোর করুন"
          danger={false}
          onConfirm={() => {
            onRestoreBackup(pendingRestore);
            setPendingRestore(null);
          }}
          onCancel={() => setPendingRestore(null)}
        />
      )}

      {pendingReset === 'monthly_only' && (
        <ConfirmDialog
          title="মাসিক আয় ০ করবেন?"
          description={`এই মাসের (${data.settings.activeMonthLabel}) মাসিক আয় (${formatCurrency(summary.monthlyIncome)}) এখন ০ হবে এবং পরের পেমেন্ট থেকে নতুন করে হিসাব হবে। পুরোনো রশিদ, ৬ মাস ও বাৎসরিক আয় অক্ষত থাকবে।`}
          confirmLabel="হ্যাঁ, ০ করুন"
          danger={false}
          onConfirm={() => {
            onResetMonthlyIncome();
            setPendingReset(null);
          }}
          onCancel={() => setPendingReset(null)}
        />
      )}

      {pendingReset === 'yearly_only' && (
        <ConfirmDialog
          title="বাৎসরিক আয় ০ করবেন?"
          description={`চলতি বছরের বাৎসরিক আয় (${formatCurrency(summary.yearlyIncome)}) এখন ০ হবে। নতুন বছর (১ জানুয়ারি) শুরু হলে এটি আবার স্বয়ংক্রিয়ভাবে ০ থেকে হিসাব হবে। পুরোনো রশিদ অক্ষত থাকবে।`}
          confirmLabel="হ্যাঁ, ০ করুন"
          danger={false}
          onConfirm={() => {
            onResetYearlyIncome();
            setPendingReset(null);
          }}
          onCancel={() => setPendingReset(null)}
        />
      )}

      {pendingReset === 'total_only' && (
        <ConfirmDialog
          title="মোট আয় ০ করবেন?"
          description={`সর্বমোট আয় (${formatCurrency(summary.totalCollected)}) এখন ০ হবে এবং এরপরের পেমেন্ট থেকে নতুন করে গণনা হবে। শিক্ষার্থীর রশিদ ও বকেয়া অক্ষত থাকবে।`}
          confirmLabel="হ্যাঁ, ০ করুন"
          danger={false}
          onConfirm={() => {
            onResetTotalIncome();
            setPendingReset(null);
          }}
          onCancel={() => setPendingReset(null)}
        />
      )}

      {pendingReset === 'net_only' && (
        <ConfirmDialog
          title="নেট মুনাফা / ক্যাশ ০ করবেন?"
          description={`বর্তমান নেট মুনাফা / ক্যাশ (${formatCurrency(summary.netBalance)}) এখন ০ হবে। এরপর নতুন আয় বাড়বে ও খরচ কমবে ০ থেকে। কোনো রশিদ বা শিক্ষার্থীর তথ্য মুছবে না।`}
          confirmLabel="হ্যাঁ, ০ করুন"
          danger={false}
          onConfirm={() => {
            onResetNetBalance();
            setPendingReset(null);
          }}
          onCancel={() => setPendingReset(null)}
        />
      )}

      {pendingReset === 'collections' && (
        <ConfirmDialog
          title="আয়, খরচ ও সংগ্রহ ০ করবেন?"
          description={`সব পেমেন্ট (${data.payments.length}টি) ও খরচ (${data.expenses.length}টি) মুছে নিট ক্যাশ, মাসিক আয়, ৬ মাসের আয়, বাৎসরিক আয় এবং মোট সংগ্রহ ০ হবে। শিক্ষার্থী ও ব্যাচ অক্ষত থাকবে।`}
          confirmLabel="হ্যাঁ, ০ করুন"
          danger={true}
          onConfirm={() => {
            onClearCollections();
            setPendingReset(null);
          }}
          onCancel={() => setPendingReset(null)}
        />
      )}

      {pendingReset === 'dues' && (
        <ConfirmDialog
          title="সকল বকেয়া ০ করবেন?"
          description={`সকল শিক্ষার্থীর পূর্বের ও চলতি মাসের (${data.settings.activeMonthLabel}) বেতন বকেয়া এবং অপরিশোধিত অন্যান্য ফি ০ হবে (${formatCurrency(summary.totalDue)} → ৳ 0)। আগামী মাস থেকে নতুন বেতন স্বাভাবিকভাবে হিসাব হবে।`}
          confirmLabel="হ্যাঁ, বকেয়া ০ করুন"
          danger={true}
          onConfirm={() => {
            onClearDues();
            setPendingReset(null);
          }}
          onCancel={() => setPendingReset(null)}
        />
      )}

      {pendingReset === 'all_finances' && (
        <ConfirmDialog
          title="সব হিসাব ও বকেয়া ০ করবেন?"
          description="নিট ক্যাশ, মাসিক আয়, ৬ মাসের আয়, বাৎসরিক আয়, সকল সংগ্রহ/পেমেন্ট, খরচ, অন্যান্য ফি এবং সব শিক্ষার্থীর বকেয়া মুছে সম্পূর্ণ ৳ 0 করা হবে। শুধু ক্লাস, ব্যাচ, শিক্ষার্থী ও সেটিংস অক্ষত থাকবে।"
          confirmLabel="হ্যাঁ, সব ০ করুন"
          danger={true}
          onConfirm={() => {
            onClearAllFinancials();
            setPendingReset(null);
          }}
          onCancel={() => setPendingReset(null)}
        />
      )}

      {pendingReset === 'factory' && (
        <ConfirmDialog
          title="সম্পূর্ণ অ্যাপ রিসেট করবেন?"
          description="সকল শিক্ষার্থী, ক্লাস, ব্যাচ, হাজিরা, পেমেন্ট, খরচ, অন্যান্য ফি ও বকেয়া স্থায়ীভাবে মুছে অ্যাপটি একদম নতুন অবস্থায় চলে যাবে। শুধু প্রতিষ্ঠানের নাম, লোগো ও ঠিকানা সংরক্ষিত থাকবে।"
          confirmLabel="হ্যাঁ, সব মুছে ফেলুন"
          danger={true}
          onConfirm={() => {
            onFactoryReset();
            setPendingReset(null);
          }}
          onCancel={() => setPendingReset(null)}
        />
      )}
    </div>
  );
}
