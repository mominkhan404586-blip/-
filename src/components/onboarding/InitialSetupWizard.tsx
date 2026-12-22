import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Globe,
  GraduationCap,
  KeyRound,
  Moon,
  Plus,
  Save,
  ShieldCheck,
  SkipForward,
  Sun,
  Monitor,
  X,
} from 'lucide-react';
import { CLASS_LEVEL_PRESETS, SUBJECT_PRESETS } from '../../data/coachingData';
import type {
  AppLanguage,
  LogoShape,
  LogoTransform,
  SecuritySettings,
  SetupWizardState,
  ThemeMode,
  TimeFormat,
} from '../../types';
import { DEFAULT_PREFERRED_TIMEZONE, getDeviceTimeZone } from '../../utils/dateSystem';
import { hashSecret } from '../../utils/security';
import { markSetupCompleted, saveSetupState } from '../../utils/setupAndMigration';
import { PrivacyPolicyModal } from '../common/PrivacyPolicyModal';
import { InstitutionLogoEditor } from '../common/InstitutionLogoEditor';
import { ThemeModeToggle } from '../common/ThemeModeToggle';

interface InitialSetupWizardProps {
  initialState: SetupWizardState;
  initialCenterName?: string;
  initialDirectorName?: string;
  onLiveAppearanceChange: (patch: {
    language?: AppLanguage;
    themeMode?: ThemeMode;
    timeZone?: string;
    timeFormat?: TimeFormat;
  }) => void;
  onComplete: (result: {
    setupState: SetupWizardState;
    language: AppLanguage;
    themeMode: ThemeMode;
    timeZone: string;
    timeFormat: TimeFormat;
    teacherName: string;
    teacherPhone: string;
    teacherBio: string;
    subjects: string[];
    classFrom: string;
    classTo: string;
    classesTaught: string[];
    centerName: string;
    centerAddress: string;
    centerPhone: string;
    logoDataUrl?: string;
    logoShape?: LogoShape;
    logoTransform?: LogoTransform;
    securityPatch?: Partial<SecuritySettings>;
  }) => void;
  onBackToEntry?: () => void;
}

const TOTAL_STEPS = 6;

export function InitialSetupWizard({
  initialState,
  initialCenterName = 'BatchFee',
  initialDirectorName = '',
  onLiveAppearanceChange,
  onComplete,
  onBackToEntry,
}: InitialSetupWizardProps) {
  const deviceTz = getDeviceTimeZone();
  const [step, setStep] = useState<number>(
    Math.min(TOTAL_STEPS - 1, Math.max(0, initialState.currentStep || 0))
  );
  const [skippedSteps, setSkippedSteps] = useState<number[]>(
    initialState.skippedOptionalSteps || []
  );
  const [resumedBanner, setResumedBanner] = useState(
    Boolean(initialState.draftUpdatedAtISO && initialState.currentStep > 0)
  );

  // Step 0: Language & Theme
  const [language, setLanguage] = useState<AppLanguage>(initialState.draftLanguage || 'bn');
  const [themeMode, setThemeMode] = useState<ThemeMode>(initialState.draftThemeMode || 'light');

  // Step 1: Teacher Profile
  const [teacherName, setTeacherName] = useState(
    initialState.draftTeacherName || initialDirectorName || ''
  );
  const [teacherPhone, setTeacherPhone] = useState(initialState.draftTeacherPhone || '');
  const [teacherBio, setTeacherBio] = useState(initialState.draftTeacherBio || '');

  // Step 2: Subjects & Classes (Optional)
  const [subjects, setSubjects] = useState<string[]>(initialState.draftSubjects || []);
  const [customSubject, setCustomSubject] = useState('');
  const [classFrom, setClassFrom] = useState(initialState.draftClassFrom || 'Class 6');
  const [classTo, setClassTo] = useState(initialState.draftClassTo || 'Class 10');
  const [classesTaught, setClassesTaught] = useState<string[]>(
    initialState.draftClassesTaught || []
  );

  // Step 3: Institution Profile & Time Settings
  const [centerName, setCenterName] = useState(
    initialState.draftCenterName || initialCenterName || 'BatchFee'
  );
  const [centerAddress, setCenterAddress] = useState(initialState.draftCenterAddress || '');
  const [centerPhone, setCenterPhone] = useState(initialState.draftCenterPhone || '');
  const [logoDataUrl, setLogoDataUrl] = useState<string | undefined>(initialState.draftLogoDataUrl);
  const [logoShape, setLogoShape] = useState<LogoShape>(initialState.draftLogoShape || 'rounded');
  const [logoTransform, setLogoTransform] = useState<LogoTransform | undefined>(
    initialState.draftLogoTransform
  );
  const [timeZone, setTimeZone] = useState(
    initialState.draftTimeZone || DEFAULT_PREFERRED_TIMEZONE
  );
  const [timeFormat, setTimeFormat] = useState<TimeFormat>(
    initialState.draftTimeFormat || '12h'
  );

  // Step 4: Security (Account Access PIN or Quick Access) + Optional TX PIN
  const [enableAppPin, setEnableAppPin] = useState(true);
  const [appPin, setAppPin] = useState('');
  const [appPinConfirm, setAppPinConfirm] = useState('');
  const [enableTxPin, setEnableTxPin] = useState(false);
  const [txPin, setTxPin] = useState('');
  const [txPinConfirm, setTxPinConfirm] = useState('');

  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);

  const isEn = language === 'en';

  const buildDraftState = (targetStep = step, nextSkipped = skippedSteps): SetupWizardState => ({
    ...initialState,
    completed: false,
    currentStep: targetStep,
    skippedOptionalSteps: nextSkipped,
    draftLanguage: language,
    draftThemeMode: themeMode,
    draftTeacherName: teacherName,
    draftTeacherPhone: teacherPhone,
    draftTeacherBio: teacherBio,
    draftSubjects: subjects,
    draftClassFrom: classFrom,
    draftClassTo: classTo,
    draftClassesTaught: classesTaught,
    draftCenterName: centerName,
    draftCenterAddress: centerAddress,
    draftCenterPhone: centerPhone,
    draftLogoDataUrl: logoDataUrl,
    draftLogoShape: logoShape,
    draftLogoTransform: logoTransform,
    draftTimeZone: timeZone,
    draftTimeFormat: timeFormat,
    draftSecurityConfigured:
      initialState.draftSecurityConfigured ||
      (enableAppPin && /^\d{4,6}$/.test(appPin.trim())),
  });

  // Auto-save draft progress whenever user edits any field or moves steps
  useEffect(() => {
    saveSetupState(buildDraftState(step, skippedSteps));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    step,
    skippedSteps,
    language,
    themeMode,
    teacherName,
    teacherPhone,
    teacherBio,
    subjects,
    classFrom,
    classTo,
    classesTaught,
    centerName,
    centerAddress,
    centerPhone,
    logoDataUrl,
    logoShape,
    logoTransform,
    timeZone,
    timeFormat,
  ]);

  const handleSaveProgressButton = () => {
    saveSetupState(buildDraftState(step, skippedSteps));
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const toggleSubject = (s: string) => {
    setSubjects((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));
  };

  const addCustomSubject = () => {
    const clean = customSubject.trim();
    if (!clean) return;
    if (!subjects.includes(clean)) setSubjects((prev) => [...prev, clean]);
    setCustomSubject('');
  };

  const toggleClass = (c: string) => {
    setClassesTaught((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]));
  };

  const validateCurrentStep = (): boolean => {
    setError('');
    if (step === 1 && !teacherName.trim()) {
      setError(
        isEn
          ? 'Please enter the teacher or director name to continue.'
          : 'চালিয়ে যেতে অনুগ্রহ করে শিক্ষক বা পরিচালকের নাম লিখুন।'
      );
      return false;
    }
    if (step === 3 && !centerName.trim()) {
      setError(
        isEn
          ? 'Please enter the institution or coaching name.'
          : 'অনুগ্রহ করে প্রতিষ্ঠান বা কোচিংয়ের নাম লিখুন।'
      );
      return false;
    }
    if (step === 4) {
      if (enableAppPin) {
        if (!/^\d{4,6}$/.test(appPin.trim())) {
          setError(
            isEn
              ? 'App Lock PIN must be 4 to 6 digits (or turn it off to continue with Quick Access).'
              : 'অ্যাপ লক PIN ৪ থেকে ৬ সংখ্যার হতে হবে (অথবা Quick Access বেছে নিন)।'
          );
          return false;
        }
        if (appPin.trim() !== appPinConfirm.trim()) {
          setError(isEn ? 'App Lock PINs do not match.' : 'দুইবার দেওয়া অ্যাপ লক PIN মিলেনি।');
          return false;
        }
      }
      if (enableTxPin) {
        if (!/^\d{4,6}$/.test(txPin.trim())) {
          setError(
            isEn
              ? 'Transaction PIN must be 4 to 6 digits.'
              : 'ট্রানজেকশন PIN ৪ থেকে ৬ সংখ্যার হতে হবে।'
          );
          return false;
        }
        if (txPin.trim() !== txPinConfirm.trim()) {
          setError(isEn ? 'Transaction PINs do not match.' : 'দুইবার দেওয়া ট্রানজেকশন PIN মিলেনি।');
          return false;
        }
      }
    }
    return true;
  };

  const handleNext = () => {
    if (!validateCurrentStep()) return;
    setSkippedSteps((prev) => prev.filter((x) => x !== step));
    setResumedBanner(false);
    setStep((s) => Math.min(TOTAL_STEPS - 1, s + 1));
  };

  const handleSkipOptional = () => {
    setError('');
    setSkippedSteps((prev) => Array.from(new Set([...prev, step])));
    setResumedBanner(false);
    setStep((s) => Math.min(TOTAL_STEPS - 1, s + 1));
  };

  const handleFinish = async () => {
    setError('');
    if (!teacherName.trim()) {
      setStep(1);
      setError(
        isEn ? 'Teacher name is required before completing setup.' : 'সেটআপ সম্পন্ন করতে শিক্ষকের নাম আবশ্যক।'
      );
      return;
    }
    if (!centerName.trim()) {
      setStep(3);
      setError(
        isEn ? 'Institution name is required before completing setup.' : 'সেটআপ সম্পন্ন করতে প্রতিষ্ঠানের নাম আবশ্যক।'
      );
      return;
    }
    if (enableAppPin && (!/^\d{4,6}$/.test(appPin.trim()) || appPin.trim() !== appPinConfirm.trim())) {
      setStep(4);
      setError(
        isEn ? 'Please finish setting a valid 4–6 digit App Lock PIN.' : 'সঠিক ৪–৬ সংখ্যার অ্যাপ লক PIN দিন।'
      );
      return;
    }
    if (enableTxPin && (!/^\d{4,6}$/.test(txPin.trim()) || txPin.trim() !== txPinConfirm.trim())) {
      setStep(4);
      setError(
        isEn ? 'Please finish setting a valid 4–6 digit Transaction PIN.' : 'সঠিক ৪–৬ সংখ্যার ট্রানজেকশন PIN দিন।'
      );
      return;
    }

    setSaving(true);
    try {
      const securityPatch: Partial<SecuritySettings> = {
        appLockEnabled: enableAppPin,
        appLockMethods: enableAppPin ? ['pin'] : [],
        autoLockMinutes: 5,
        transactionPinEnabled: enableTxPin,
      };
      if (enableAppPin) {
        securityPatch.pinHash = await hashSecret(appPin.trim());
      }
      if (enableTxPin) {
        securityPatch.transactionPinHash = await hashSecret(txPin.trim());
      }

      const finalSetup = markSetupCompleted(
        {
          ...buildDraftState(TOTAL_STEPS - 1, skippedSteps),
          draftSecurityConfigured: enableAppPin || enableTxPin,
        },
        false
      );

      onComplete({
        setupState: finalSetup,
        language,
        themeMode,
        timeZone,
        timeFormat,
        teacherName: teacherName.trim(),
        teacherPhone: teacherPhone.trim(),
        teacherBio: teacherBio.trim(),
        subjects,
        classFrom,
        classTo,
        classesTaught,
        centerName: centerName.trim(),
        centerAddress: centerAddress.trim(),
        centerPhone: centerPhone.trim() || teacherPhone.trim(),
        logoDataUrl,
        logoShape,
        logoTransform,
        securityPatch,
      });
    } finally {
      setSaving(false);
    }
  };

  const stepTitles = isEn
    ? ['Language & Theme', 'Teacher Profile', 'Subjects (Optional)', 'Institution & Time', 'Security', 'Review']
    : ['ভাষা ও থিম', 'শিক্ষক প্রোফাইল', 'বিষয়সমূহ (ঐচ্ছিক)', 'প্রতিষ্ঠান ও সময়', 'নিরাপত্তা', 'পর্যালোচনা'];

  const isOptionalStep = step === 2;

  return (
    <div className="min-h-screen bg-[#F4F7F5] text-[#11221B] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-xl bg-white rounded-3xl border border-[#DCE6E1] shadow-sm overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-5 pt-5 pb-4 border-b border-[#EAF2EE] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="./batchfee-logo.png"
              alt="BatchFee"
              className="w-10 h-10 rounded-xl object-contain shrink-0"
            />
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-extrabold text-[#11221B] truncate">
                {isEn ? 'Initial Setup Wizard' : 'প্রাথমিক সেটআপ উইজার্ড'}
              </h1>
              <p className="text-xs text-[#687E76] truncate">
                {isEn
                  ? `Step ${step + 1} of ${TOTAL_STEPS} · ${stepTitles[step]}`
                  : `ধাপ ${step + 1}/${TOTAL_STEPS} · ${stepTitles[step]}`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <ThemeModeToggle
              variant="segmented"
              value={themeMode}
              language={language}
              onChange={(mode) => {
                setThemeMode(mode);
                onLiveAppearanceChange({ themeMode: mode });
              }}
            />
            <button
              type="button"
              onClick={handleSaveProgressButton}
              className="min-h-[34px] px-2.5 sm:px-3 rounded-xl bg-[#EAF2EE] hover:bg-[#DCEAE4] text-[#0B533E] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              {savedNotice ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">
                {savedNotice ? (isEn ? 'Saved' : 'সংরক্ষিত') : isEn ? 'Save Draft' : 'খসড়া রাখুন'}
              </span>
            </button>
          </div>
        </div>

        {/* Step Progress Bar */}
        <div className="px-5 pt-3">
          <div className="grid grid-cols-6 gap-1.5">
            {stepTitles.map((_, idx) => (
              <div
                key={idx}
                className={`h-1.5 rounded-full transition-colors ${
                  idx < step
                    ? 'bg-[#0F6B50]'
                    : idx === step
                      ? 'bg-[#F97316]'
                      : 'bg-[#E2EBE7]'
                }`}
              />
            ))}
          </div>
        </div>

        {resumedBanner && (
          <div className="mx-5 mt-3 rounded-xl bg-[#E3F2EC] border border-[#0F6B50]/20 px-3 py-2 text-xs text-[#0B533E] flex items-center justify-between gap-2">
            <span>
              {isEn
                ? 'Resumed from your previously saved setup progress.'
                : 'আপনার আগের সংরক্ষিত সেটআপ অগ্রগতি থেকে পুনরায় চালু হয়েছে।'}
            </span>
            <button
              type="button"
              onClick={() => setResumedBanner(false)}
              aria-label="Close"
              className="p-0.5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Step Content */}
        <div className="p-5 sm:p-6 flex-1 space-y-4">
          {/* STEP 0: LANGUAGE & THEME */}
          {step === 0 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-base font-bold text-[#11221B] flex items-center gap-2">
                  <Globe className="w-5 h-5 text-[#0F6B50]" />
                  {isEn ? 'Choose Language & Appearance' : 'ভাষা ও থিম নির্বাচন করুন'}
                </h2>
                <p className="text-xs text-[#687E76] mt-1">
                  {isEn
                    ? 'Changes apply immediately across the app and can be updated anytime in Settings.'
                    : 'আপনার পছন্দ সাথে সাথেই পুরো অ্যাপে প্রযোজ্য হবে এবং পরে সেটিংস থেকে পরিবর্তন করতে পারবেন।'}
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-[#445C53]">
                  {isEn ? 'App Language' : 'অ্যাপের ভাষা'}
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {([
                    { id: 'bn', label: 'বাংলা', sub: 'Bengali (Default)' },
                    { id: 'en', label: 'English', sub: 'ইংরেজি' },
                  ] as const).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setLanguage(opt.id);
                        onLiveAppearanceChange({ language: opt.id });
                      }}
                      className={`p-3 rounded-2xl border text-left transition-colors cursor-pointer ${
                        language === opt.id
                          ? 'bg-[#E3F2EC] border-[#0F6B50] text-[#0B533E]'
                          : 'bg-white border-[#DCE6E1] text-[#11221B] hover:bg-[#F4F7F5]'
                      }`}
                    >
                      <p className="text-sm font-bold">{opt.label}</p>
                      <p className="text-[11px] opacity-80">{opt.sub}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-[#445C53]">
                  {isEn ? 'Theme Mode' : 'থিম মোড'}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {([
                    { id: 'light', label: isEn ? 'Light' : 'লাইট', Icon: Sun },
                    { id: 'dark', label: isEn ? 'Dark' : 'ডার্ক', Icon: Moon },
                    { id: 'system', label: isEn ? 'System' : 'সিস্টেম', Icon: Monitor },
                  ] as const).map(({ id, label, Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setThemeMode(id);
                        onLiveAppearanceChange({ themeMode: id });
                      }}
                      className={`min-h-[56px] p-2.5 rounded-2xl border flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                        themeMode === id
                          ? 'bg-[#E3F2EC] border-[#0F6B50] text-[#0B533E]'
                          : 'bg-white border-[#DCE6E1] text-[#445C53] hover:bg-[#F4F7F5]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span className="text-xs font-bold">{label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 1: TEACHER PROFILE */}
          {step === 1 && (
            <div className="space-y-3.5">
              <div>
                <h2 className="text-base font-bold text-[#11221B] flex items-center gap-2">
                  <GraduationCap className="w-5 h-5 text-[#0F6B50]" />
                  {isEn ? 'Teacher Profile' : 'শিক্ষক প্রোফাইল'}
                </h2>
                <p className="text-xs text-[#687E76] mt-1">
                  {isEn
                    ? 'Enter your name and optional contact/qualification details.'
                    : 'আপনার নাম এবং ঐচ্ছিক যোগাযোগ বা পরিচয় তথ্য দিন।'}
                </p>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#445C53] mb-1">
                  {isEn ? 'Teacher / Director Name *' : 'শিক্ষক / পরিচালকের নাম *'}
                </label>
                <input
                  type="text"
                  value={teacherName}
                  onChange={(e) => setTeacherName(e.target.value)}
                  placeholder={isEn ? 'e.g., Momin Khan' : 'যেমন: মোমিন খান'}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#DCE6E1] bg-white text-sm text-[#11221B] focus:outline-none focus:border-[#0F6B50]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#445C53] mb-1">
                  {isEn ? 'Mobile Number (Optional)' : 'মোবাইল নম্বর (ঐচ্ছিক)'}
                </label>
                <input
                  type="tel"
                  value={teacherPhone}
                  onChange={(e) => setTeacherPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#DCE6E1] bg-white text-sm text-[#11221B] focus:outline-none focus:border-[#0F6B50]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#445C53] mb-1">
                  {isEn ? 'Qualification / Short Bio (Optional)' : 'যোগ্যতা / সংক্ষিপ্ত পরিচয় (ঐচ্ছিক)'}
                </label>
                <textarea
                  rows={2}
                  value={teacherBio}
                  onChange={(e) => setTeacherBio(e.target.value)}
                  placeholder={isEn ? 'e.g., B.Sc (Hons) Mathematics' : 'যেমন: বি.এসসি (সম্মান) গণিত'}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE6E1] bg-white text-sm text-[#11221B] focus:outline-none focus:border-[#0F6B50]"
                />
              </div>
            </div>
          )}

          {/* STEP 2: SUBJECT MANAGEMENT (OPTIONAL) */}
          {step === 2 && (
            <div className="space-y-3.5">
              <div>
                <h2 className="text-base font-bold text-[#11221B] flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-[#0F6B50]" />
                  {isEn ? 'Subjects & Classes Taught' : 'পড়ানোর বিষয় ও শ্রেণি'}
                </h2>
                <p className="text-xs text-[#687E76] mt-1">
                  {isEn
                    ? 'Optional: choose subjects or add your own. You can skip and configure this later.'
                    : 'ঐচ্ছিক: যেসব বিষয় ও শ্রেণি পড়ান তা নির্বাচন করুন অথবা পরে সেটিংস থেকে যোগ করুন।'}
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {SUBJECT_PRESETS.slice(0, 12).map((subj) => {
                  const active = subjects.includes(subj);
                  return (
                    <button
                      key={subj}
                      type="button"
                      onClick={() => toggleSubject(subj)}
                      className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#0F6B50] border-[#0F6B50] text-white'
                          : 'bg-[#F4F7F5] border-[#DCE6E1] text-[#445C53] hover:bg-[#E3F2EC]'
                      }`}
                    >
                      {subj}
                    </button>
                  );
                })}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={customSubject}
                  onChange={(e) => setCustomSubject(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addCustomSubject();
                    }
                  }}
                  placeholder={isEn ? 'Add custom subject...' : 'নতুন বিষয় লিখুন...'}
                  className="flex-1 min-h-[40px] px-3 rounded-xl border border-[#DCE6E1] bg-white text-sm text-[#11221B] focus:outline-none focus:border-[#0F6B50]"
                />
                <button
                  type="button"
                  onClick={addCustomSubject}
                  className="min-h-[40px] px-3 rounded-xl bg-[#E3F2EC] text-[#0B533E] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  {isEn ? 'Add' : 'যোগ'}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-[#687E76] mb-1">
                    {isEn ? 'Class From' : 'কোন শ্রেণি থেকে'}
                  </label>
                  <select
                    value={classFrom}
                    onChange={(e) => setClassFrom(e.target.value)}
                    className="w-full min-h-[40px] px-2.5 rounded-xl border border-[#DCE6E1] bg-white text-xs text-[#11221B]"
                  >
                    {CLASS_LEVEL_PRESETS.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#687E76] mb-1">
                    {isEn ? 'Class To' : 'কোন শ্রেণি পর্যন্ত'}
                  </label>
                  <select
                    value={classTo}
                    onChange={(e) => setClassTo(e.target.value)}
                    className="w-full min-h-[40px] px-2.5 rounded-xl border border-[#DCE6E1] bg-white text-xs text-[#11221B]"
                  >
                    {CLASS_LEVEL_PRESETS.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {CLASS_LEVEL_PRESETS.slice(0, 8).map((cls) => {
                  const active = classesTaught.includes(cls);
                  return (
                    <button
                      key={cls}
                      type="button"
                      onClick={() => toggleClass(cls)}
                      className={`px-2 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                        active
                          ? 'bg-[#E3F2EC] border-[#0F6B50] text-[#0B533E]'
                          : 'bg-white border-[#DCE6E1] text-[#687E76]'
                      }`}
                    >
                      {cls}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 3: INSTITUTION PROFILE & TIMEZONE */}
          {step === 3 && (
            <div className="space-y-3.5">
              <div>
                <h2 className="text-base font-bold text-[#11221B] flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-[#0F6B50]" />
                  {isEn ? 'Institution Profile & Time' : 'প্রতিষ্ঠান প্রোফাইল ও সময়'}
                </h2>
                <p className="text-xs text-[#687E76] mt-1">
                  {isEn
                    ? 'Shown on receipts, reports, and headers. Timestamp timezone defaults to Asia/Dhaka.'
                    : 'রশিদ, রিপোর্ট ও হেডারে দেখানো হবে। পেমেন্ট সময়ের টাইমজোন ডিফল্ট Asia/Dhaka।'}
                </p>
              </div>
              <InstitutionLogoEditor
                language={language}
                logoDataUrl={logoDataUrl}
                logoShape={logoShape}
                logoTransform={logoTransform}
                compact
                onChange={(patch) => {
                  setLogoDataUrl(patch.logoDataUrl);
                  if (patch.logoShape) setLogoShape(patch.logoShape);
                  setLogoTransform(patch.logoTransform);
                }}
              />
              <div>
                <label className="block text-xs font-bold text-[#445C53] mb-1">
                  {isEn ? 'Institution / Coaching Name *' : 'প্রতিষ্ঠান / কোচিংয়ের নাম *'}
                </label>
                <input
                  type="text"
                  value={centerName}
                  onChange={(e) => setCenterName(e.target.value)}
                  placeholder={isEn ? 'e.g., Horizon Coaching Center' : 'যেমন: দিগন্ত কোচিং সেন্টার'}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#DCE6E1] bg-white text-sm text-[#11221B] focus:outline-none focus:border-[#0F6B50]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#445C53] mb-1">
                    {isEn ? 'Institution Phone (Optional)' : 'প্রতিষ্ঠানের ফোন (ঐচ্ছিক)'}
                  </label>
                  <input
                    type="tel"
                    value={centerPhone}
                    onChange={(e) => setCenterPhone(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#DCE6E1] bg-white text-sm text-[#11221B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#445C53] mb-1">
                    {isEn ? 'Address (Optional)' : 'ঠিকানা (ঐচ্ছিক)'}
                  </label>
                  <input
                    type="text"
                    value={centerAddress}
                    onChange={(e) => setCenterAddress(e.target.value)}
                    placeholder={isEn ? 'Area, City' : 'এলাকা, শহর'}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#DCE6E1] bg-white text-sm text-[#11221B]"
                  />
                </div>
              </div>

              <div className="rounded-2xl bg-[#F4F7F5] border border-[#DCE6E1] p-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-[#445C53] mb-1 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#0F6B50]" />
                    {isEn ? 'Payment Timestamp Timezone' : 'পেমেন্ট টাইমজোন'}
                  </label>
                  <select
                    value={timeZone}
                    onChange={(e) => {
                      setTimeZone(e.target.value);
                      onLiveAppearanceChange({ timeZone: e.target.value });
                    }}
                    className="w-full min-h-[38px] px-2.5 rounded-xl border border-[#DCE6E1] bg-white text-xs text-[#11221B]"
                  >
                    <option value="Asia/Dhaka">Asia/Dhaka (Bangladesh UTC+6)</option>
                    <option value="device">
                      {isEn ? `Device Local (${deviceTz})` : `ডিভাইস লোকাল (${deviceTz})`}
                    </option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#445C53] mb-1">
                    {isEn ? 'Time Display Format' : 'সময়ের ফরম্যাট'}
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['12h', '24h'] as const).map((fmt) => (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => {
                          setTimeFormat(fmt);
                          onLiveAppearanceChange({ timeFormat: fmt });
                        }}
                        className={`min-h-[38px] rounded-xl text-xs font-bold border cursor-pointer ${
                          timeFormat === fmt
                            ? 'bg-[#0F6B50] border-[#0F6B50] text-white'
                            : 'bg-white border-[#DCE6E1] text-[#445C53]'
                        }`}
                      >
                        {fmt === '12h' ? '12-Hour' : '24-Hour'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: SECURITY SETTINGS */}
          {step === 4 && (
            <div className="space-y-3.5">
              <div>
                <h2 className="text-base font-bold text-[#11221B] flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#0F6B50]" />
                  {isEn ? 'Account & Transaction Security' : 'অ্যাকাউন্ট ও লেনদেন নিরাপত্তা'}
                </h2>
                <p className="text-xs text-[#687E76] mt-1">
                  {isEn
                    ? 'Protect your offline device data with a PIN. Stored securely as SHA-256 hash — never plaintext.'
                    : 'আপনার অফলাইন ডেটা সুরক্ষিত রাখতে PIN সেট করুন। এটি নিরাপদ SHA-256 হ্যাশ হিসেবে সংরক্ষিত থাকে।'}
                </p>
              </div>

              <div className="rounded-2xl border border-[#DCE6E1] p-3.5 space-y-2.5">
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <div>
                    <p className="text-sm font-bold text-[#11221B]">
                      {isEn ? 'Enable App Lock PIN' : 'অ্যাপ লক PIN চালু করুন'}
                    </p>
                    <p className="text-[11px] text-[#687E76]">
                      {isEn
                        ? 'Required on the Login screen before opening Dashboard'
                        : 'ড্যাশবোর্ডে প্রবেশের আগে লগইন স্ক্রিনে PIN চাইবে'}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={enableAppPin}
                    onChange={(e) => setEnableAppPin(e.target.checked)}
                    className="w-5 h-5 accent-[#0F6B50] cursor-pointer"
                  />
                </label>

                {enableAppPin && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      value={appPin}
                      onChange={(e) => setAppPin(e.target.value.replace(/\D/g, ''))}
                      placeholder={isEn ? '4–6 digit PIN' : '৪–৬ সংখ্যার PIN'}
                      className="min-h-[42px] px-3 rounded-xl border border-[#DCE6E1] bg-white text-sm tracking-widest text-[#11221B]"
                    />
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      value={appPinConfirm}
                      onChange={(e) => setAppPinConfirm(e.target.value.replace(/\D/g, ''))}
                      placeholder={isEn ? 'Confirm PIN' : 'PIN নিশ্চিত করুন'}
                      className="min-h-[42px] px-3 rounded-xl border border-[#DCE6E1] bg-white text-sm tracking-widest text-[#11221B]"
                    />
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-[#DCE6E1] p-3.5 space-y-2.5">
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <div>
                    <p className="text-sm font-bold text-[#11221B] flex items-center gap-1.5">
                      <KeyRound className="w-4 h-4 text-[#F97316]" />
                      {isEn ? 'Separate Transaction PIN (Optional)' : 'আলাদা ট্রানজেকশন PIN (ঐচ্ছিক)'}
                    </p>
                    <p className="text-[11px] text-[#687E76]">
                      {isEn
                        ? 'Extra confirmation for payment collection, edits, refunds & voids'
                        : 'পেমেন্ট আদায়, সংশোধন, রিফান্ড ও বাতিলের জন্য অতিরিক্ত সুরক্ষা'}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={enableTxPin}
                    onChange={(e) => setEnableTxPin(e.target.checked)}
                    className="w-5 h-5 accent-[#F97316] cursor-pointer"
                  />
                </label>

                {enableTxPin && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      value={txPin}
                      onChange={(e) => setTxPin(e.target.value.replace(/\D/g, ''))}
                      placeholder={isEn ? '4–6 digit TX PIN' : '৪–৬ সংখ্যার TX PIN'}
                      className="min-h-[42px] px-3 rounded-xl border border-[#DCE6E1] bg-white text-sm tracking-widest text-[#11221B]"
                    />
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      value={txPinConfirm}
                      onChange={(e) => setTxPinConfirm(e.target.value.replace(/\D/g, ''))}
                      placeholder={isEn ? 'Confirm TX PIN' : 'TX PIN নিশ্চিত করুন'}
                      className="min-h-[42px] px-3 rounded-xl border border-[#DCE6E1] bg-white text-sm tracking-widest text-[#11221B]"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 5: REVIEW */}
          {step === 5 && (
            <div className="space-y-3">
              <div>
                <h2 className="text-base font-bold text-[#11221B] flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-[#0F6B50]" />
                  {isEn ? 'Review & Finish Setup' : 'তথ্য পর্যালোচনা ও সম্পন্ন করুন'}
                </h2>
                <p className="text-xs text-[#687E76] mt-1">
                  {isEn
                    ? 'After completing setup, you will be redirected to the Login / Account Access screen.'
                    : 'সেটআপ সম্পন্ন হলে আপনাকে লগইন / অ্যাকাউন্ট প্রবেশ স্ক্রিনে নিয়ে যাওয়া হবে।'}
                </p>
              </div>

              <div className="rounded-2xl bg-[#F4F7F5] border border-[#DCE6E1] divide-y divide-[#DCE6E1] text-xs">
                <div className="px-3.5 py-2.5 flex justify-between gap-3">
                  <span className="text-[#687E76]">{isEn ? 'Teacher' : 'শিক্ষক'}</span>
                  <span className="font-bold text-[#11221B] truncate">{teacherName}</span>
                </div>
                <div className="px-3.5 py-2.5 flex justify-between gap-3">
                  <span className="text-[#687E76]">{isEn ? 'Institution' : 'প্রতিষ্ঠান'}</span>
                  <span className="font-bold text-[#11221B] truncate">{centerName}</span>
                </div>
                <div className="px-3.5 py-2.5 flex justify-between gap-3">
                  <span className="text-[#687E76]">{isEn ? 'Subjects' : 'বিষয়সমূহ'}</span>
                  <span className="font-semibold text-[#11221B] truncate">
                    {subjects.length > 0
                      ? subjects.join(', ')
                      : isEn
                        ? 'Skipped (add later)'
                        : 'বাদ দেওয়া হয়েছে (পরে যোগ করা যাবে)'}
                  </span>
                </div>
                <div className="px-3.5 py-2.5 flex justify-between gap-3">
                  <span className="text-[#687E76]">{isEn ? 'Language & Theme' : 'ভাষা ও থিম'}</span>
                  <span className="font-semibold text-[#11221B]">
                    {language === 'bn' ? 'বাংলা' : 'English'} ·{' '}
                    {isEn
                      ? themeMode === 'light'
                        ? 'Light'
                        : themeMode === 'dark'
                          ? 'Dark'
                          : 'System'
                      : themeMode === 'light'
                        ? 'লাইট'
                        : themeMode === 'dark'
                          ? 'ডার্ক'
                          : 'সিস্টেম'}
                  </span>
                </div>
                <div className="px-3.5 py-2.5 flex justify-between gap-3">
                  <span className="text-[#687E76]">{isEn ? 'Timezone & Format' : 'টাইমজোন ও ফরম্যাট'}</span>
                  <span className="font-semibold text-[#11221B]">
                    {timeZone === 'device' ? deviceTz : timeZone} · {timeFormat}
                  </span>
                </div>
                <div className="px-3.5 py-2.5 flex justify-between gap-3">
                  <span className="text-[#687E76]">{isEn ? 'Security' : 'নিরাপত্তা'}</span>
                  <span className="font-semibold text-[#0B533E]">
                    {enableAppPin
                      ? isEn
                        ? `App Lock PIN${enableTxPin ? ' + TX PIN' : ''}`
                        : `অ্যাপ লক PIN${enableTxPin ? ' + TX PIN' : ''}`
                      : isEn
                        ? 'Quick Access (no PIN)'
                        : 'কুইক অ্যাক্সেস (PIN ছাড়া)'}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] bg-[#FFF2E6] border border-[#F97316]/30 text-[#9A3412] rounded-xl px-3 py-2">
                <span>
                  {isEn
                    ? 'Offline Notice: Data is stored securely on this device only (no cloud/Firebase backend connected).'
                    : 'অফলাইন তথ্য: এই অ্যাপের সকল ডেটা বর্তমানে আপনার ডিভাইসেই সংরক্ষিত থাকে (কোনো ক্লাউড/ফায়ারবেস সংযুক্ত নয়)।'}
                </span>
                <button
                  type="button"
                  onClick={() => setPrivacyOpen(true)}
                  className="font-bold underline cursor-pointer shrink-0"
                >
                  {isEn ? 'Privacy Policy' : 'গোপনীয়তা নীতি'}
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-xl bg-[#FEECEC] border border-[#F5C6C6] px-3 py-2 text-xs font-semibold text-[#B91C1C]">
              {error}
            </div>
          )}
        </div>

        {/* Footer Controls */}
        <div className="px-5 py-4 border-t border-[#EAF2EE] flex items-center justify-between gap-2 bg-[#FBFDFC]">
          <button
            type="button"
            disabled={(step === 0 && !onBackToEntry) || saving}
            onClick={() => {
              setError('');
              if (step === 0 && onBackToEntry) {
                onBackToEntry();
              } else {
                setStep((s) => Math.max(0, s - 1));
              }
            }}
            className="min-h-[44px] px-4 rounded-xl border border-[#DCE6E1] bg-white text-xs sm:text-sm font-bold text-[#445C53] disabled:opacity-40 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            {isEn ? 'Back' : 'পেছনে'}
          </button>

          <div className="flex items-center gap-2">
            {isOptionalStep && (
              <button
                type="button"
                onClick={handleSkipOptional}
                className="min-h-[44px] px-3.5 rounded-xl bg-[#F4F7F5] hover:bg-[#E7EFEC] text-xs sm:text-sm font-bold text-[#445C53] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <SkipForward className="w-4 h-4" />
                {isEn ? 'Skip' : 'এড়িয়ে যান'}
              </button>
            )}

            {step < TOTAL_STEPS - 1 ? (
              <button
                type="button"
                onClick={handleNext}
                className="min-h-[44px] px-5 rounded-xl bg-[#0F6B50] hover:bg-[#0B533E] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                {isEn ? 'Next' : 'পরবর্তী'}
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={saving}
                onClick={handleFinish}
                className="min-h-[44px] px-5 rounded-xl bg-[#0F6B50] hover:bg-[#0B533E] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                {saving
                  ? isEn
                    ? 'Saving...'
                    : 'সংরক্ষণ হচ্ছে...'
                  : isEn
                    ? 'Complete Setup'
                    : 'সেটআপ সম্পন্ন করুন'}
              </button>
            )}
          </div>
        </div>
      </div>

      <PrivacyPolicyModal
        open={privacyOpen}
        language={language}
        onClose={() => setPrivacyOpen(false)}
      />
    </div>
  );
}
