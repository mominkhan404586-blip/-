import {
  Bell,
  CalendarSync,
  Download,
  ImagePlus,
  Save,
  Smartphone,
  Trash2,
  Upload,
} from 'lucide-react';
import { useRef, useState } from 'react';
import {
  APP_NAME_BN,
  APP_NAME_EN,
  APP_VERSION,
  DEFAULT_SMS_TEMPLATE,
  MONTH_OPTIONS,
  getDeviceTimeZone,
} from '../../data/coachingData';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import type { AppData, CenterSettings } from '../../types';
import {
  getTodayISO,
  parseAndValidateBackup,
  serializeBackup,
} from '../../utils/coachingLogic';
import { ConfirmDialog } from '../common/ConfirmDialog';

interface MoreViewProps {
  data: AppData;
  notificationCount: number;
  onOpenNotifications: () => void;
  onUpdateSettings: (settings: CenterSettings) => void;
  onRolloverMonth: (nextMonth: string) => void;
  onRestoreBackup: (restored: AppData) => void;
  onMarkBackupDone: () => void;
  onToast: (message: string) => void;
}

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
  notificationCount,
  onOpenNotifications,
  onUpdateSettings,
  onRolloverMonth,
  onRestoreBackup,
  onMarkBackupDone,
  onToast,
}: MoreViewProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const [form, setForm] = useState<CenterSettings>(data.settings);
  const [nextMonth, setNextMonth] = useState(
    MONTH_OPTIONS.find((m) => m !== data.settings.activeMonthLabel) || MONTH_OPTIONS[0]
  );
  const [confirmRollover, setConfirmRollover] = useState(false);
  const [pendingRestore, setPendingRestore] = useState<AppData | null>(null);
  const [backupError, setBackupError] = useState<string | null>(null);

  const logoInputRef = useRef<HTMLInputElement>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings({
      ...form,
      centerName: form.centerName.trim() || APP_NAME_BN,
      directorName: form.directorName.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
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
    a.download = `hishabi-backup-${getTodayISO()}.json`;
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
                {APP_NAME_BN} অ্যাপ ফোনে ইনস্টল করুন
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

        <div className="space-y-1">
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
          প্রতি মাসের ১ তারিখে স্বয়ংক্রিয়ভাবে নতুন ০ থেকে শুরু হবে এবং পুরোনো সব পেমেন্ট ৬ মাস ও বাৎসরিক
          রিপোর্টে সুরক্ষিত থাকবে।
        </p>
        <div className="px-3 py-2 rounded-xl bg-[#F4F7F5] border border-[#DCE6E1] flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="text-[#445C53] font-medium">
            ডিভাইস টাইমজোন: <strong className="font-mono text-[#11221B]">{getDeviceTimeZone()}</strong>
          </span>
          <span className="text-[#0F6B50] font-semibold">
            অটো মাসিক রিসেট চালু আছে
          </span>
        </div>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <select
            aria-label="পরবর্তী মাস নির্বাচন"
            value={nextMonth}
            onChange={(e) => setNextMonth(e.target.value)}
            className="flex-1 min-h-[42px] px-3 rounded-xl border border-[#DCE6E1] bg-white text-sm outline-none focus:border-[#0F6B50]"
          >
            {MONTH_OPTIONS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setConfirmRollover(true)}
            className="px-5 min-h-[42px] rounded-xl bg-[#E3F2EC] text-[#0B533E] text-xs sm:text-sm font-bold cursor-pointer"
          >
            নতুন মাস চালু করুন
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

      {/* About Section — হিসাবি (Hishabi) */}
      <div className="bg-white rounded-2xl border border-[#DCE6E1] p-4 sm:p-5 flex items-center gap-3.5">
        <img
          src="/hishabi-logo.png"
          alt={`${APP_NAME_BN} (${APP_NAME_EN})`}
          className="w-12 h-12 rounded-xl object-contain bg-white border border-[#DCE6E1] shrink-0"
        />
        <div className="min-w-0">
          <p className="text-sm font-bold text-[#11221B]">
            {APP_NAME_BN} ({APP_NAME_EN})
          </p>
          <p className="text-xs text-[#687E76] mt-0.5">
            সংস্করণ {APP_VERSION} · সম্পূর্ণ অফলাইন কোচিং ও শিক্ষার্থী হিসাব ব্যবস্থাপনা
          </p>
          <p className="text-[11px] text-[#0F6B50] font-medium mt-0.5">
            সকল তথ্য আপনার ডিভাইসেই নিরাপদে সংরক্ষিত থাকে।
          </p>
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
    </div>
  );
}
