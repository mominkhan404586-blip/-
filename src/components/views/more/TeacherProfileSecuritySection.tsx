import React, { useEffect, useState } from 'react';
import {
  CloudOff,
  Edit3,
  Fingerprint,
  GraduationCap,
  Grid3X3,
  KeyRound,
  Lock,
  Plus,
  ShieldCheck,
  X,
} from 'lucide-react';
import { CLASS_LEVEL_PRESETS, SUBJECT_PRESETS } from '../../../data/coachingData';
import type {
  AppLockMethod,
  CenterSettings,
  SecuritySettings,
  TeacherAccount,
} from '../../../types';
import {
  checkBiometricSupport,
  hashSecret,
  registerBiometricCredential,
} from '../../../utils/security';
import { PatternLockGrid } from '../../security/PatternLockGrid';

interface TeacherProfileSecuritySectionProps {
  settings: CenterSettings;
  activeTeacher?: TeacherAccount;
  onSaveTeacherProfile: (profile: {
    name: string;
    academyName: string;
    phone: string;
    bio: string;
    subjects: string[];
    classFrom: string;
    classTo: string;
    classesTaught: string[];
  }) => void;
  onUpdateSecurity: (next: SecuritySettings) => void;
  onOpenTxPinModal: (mode: 'setup' | 'change') => void;
  onToast: (msg: string) => void;
}

const DEFAULT_SECURITY: SecuritySettings = {
  appLockEnabled: false,
  appLockMethods: [],
  autoLockMinutes: 5,
  transactionPinEnabled: false,
};

export const TeacherProfileSecuritySection: React.FC<TeacherProfileSecuritySectionProps> = ({
  settings,
  activeTeacher,
  onSaveTeacherProfile,
  onUpdateSecurity,
  onOpenTxPinModal,
  onToast,
}) => {
  const security = settings.security || DEFAULT_SECURITY;

  // Teacher Profile Edit modal state
  const [profileOpen, setProfileOpen] = useState(false);
  const [tName, setTName] = useState(settings.directorName || activeTeacher?.name || '');
  const [tAcademy, setTAcademy] = useState(settings.centerName || activeTeacher?.academyName || '');
  const [tPhone, setTPhone] = useState(settings.phone || activeTeacher?.phone || '');
  const [tBio, setTBio] = useState(settings.bio || activeTeacher?.bio || '');
  const [tSubjects, setTSubjects] = useState<string[]>(
    settings.subjects || activeTeacher?.subjects || []
  );
  const [customSubject, setCustomSubject] = useState('');
  const [tClassFrom, setTClassFrom] = useState(settings.classFrom || activeTeacher?.classFrom || 'Class 6');
  const [tClassTo, setTClassTo] = useState(settings.classTo || activeTeacher?.classTo || 'Class 10');
  const [tClasses, setTClasses] = useState<string[]>(
    settings.classesTaught || activeTeacher?.classesTaught || []
  );

  // App Lock setup modals
  const [biometricSupported, setBiometricSupported] = useState(false);
  const [setupMethod, setSetupMethod] = useState<'pin' | 'password' | 'pattern' | null>(null);
  const [setupSecret, setSetupSecret] = useState('');
  const [setupConfirm, setSetupConfirm] = useState('');
  const [setupPattern, setSetupPattern] = useState<number[]>([]);
  const [setupError, setSetupError] = useState('');

  useEffect(() => {
    let alive = true;
    checkBiometricSupport().then((ok) => {
      if (alive) setBiometricSupported(ok);
    });
    return () => {
      alive = false;
    };
  }, []);

  const openProfileModal = () => {
    setTName(settings.directorName || activeTeacher?.name || '');
    setTAcademy(settings.centerName || activeTeacher?.academyName || '');
    setTPhone(settings.phone || activeTeacher?.phone || '');
    setTBio(settings.bio || activeTeacher?.bio || '');
    setTSubjects(settings.subjects || activeTeacher?.subjects || []);
    setTClassFrom(settings.classFrom || activeTeacher?.classFrom || 'Class 6');
    setTClassTo(settings.classTo || activeTeacher?.classTo || 'Class 10');
    setTClasses(settings.classesTaught || activeTeacher?.classesTaught || []);
    setCustomSubject('');
    setProfileOpen(true);
  };

  const toggleSubject = (subj: string) => {
    setTSubjects((prev) =>
      prev.includes(subj) ? prev.filter((s) => s !== subj) : [...prev, subj]
    );
  };

  const handleAddCustomSubject = () => {
    const clean = customSubject.trim();
    if (!clean) return;
    if (!tSubjects.includes(clean)) {
      setTSubjects((prev) => [...prev, clean]);
    }
    setCustomSubject('');
  };

  const toggleClass = (cls: string) => {
    setTClasses((prev) =>
      prev.includes(cls) ? prev.filter((c) => c !== cls) : [...prev, cls]
    );
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveTeacherProfile({
      name: tName.trim(),
      academyName: tAcademy.trim(),
      phone: tPhone.trim(),
      bio: tBio.trim(),
      subjects: tSubjects,
      classFrom: tClassFrom,
      classTo: tClassTo,
      classesTaught: tClasses,
    });
    setProfileOpen(false);
    onToast('শিক্ষক প্রোফাইল ও বিষয়সমূহ সংরক্ষিত হয়েছে');
  };

  const toggleMethod = async (method: AppLockMethod) => {
    const hasMethod = security.appLockMethods.includes(method);
    if (hasMethod) {
      const nextMethods = security.appLockMethods.filter((m) => m !== method);
      onUpdateSecurity({
        ...security,
        appLockMethods: nextMethods,
        appLockEnabled: nextMethods.length > 0 ? security.appLockEnabled : false,
        biometricEnabled: method === 'biometric' ? false : security.biometricEnabled,
      });
      onToast(`${method.toUpperCase()} লক বন্ধ করা হয়েছে`);
      return;
    }
    if (method === 'biometric') {
      const credId = await registerBiometricCredential(settings.directorName || 'BatchFee Teacher');
      if (!credId) {
        onToast('এই ডিভাইসে বায়োমেট্রিক সেটআপ সম্ভব হয়নি');
        return;
      }
      onUpdateSecurity({
        ...security,
        appLockEnabled: true,
        biometricEnabled: true,
        biometricCredentialId: credId,
        appLockMethods: Array.from(new Set([...security.appLockMethods, 'biometric'])),
      });
      onToast('Biometric অ্যাপ লক চালু হয়েছে');
      return;
    }
    setSetupSecret('');
    setSetupConfirm('');
    setSetupPattern([]);
    setSetupError('');
    setSetupMethod(method);
  };

  const handleSaveAppLockMethod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!setupMethod) return;
    setSetupError('');
    if (setupMethod === 'pin') {
      if (!/^\d{4,6}$/.test(setupSecret)) {
        setSetupError('৪ থেকে ৬ সংখ্যার PIN দিন।');
        return;
      }
      if (setupSecret !== setupConfirm) {
        setSetupError('দুইবার দেওয়া PIN মিলছে না।');
        return;
      }
      const pinHash = await hashSecret(setupSecret);
      onUpdateSecurity({
        ...security,
        appLockEnabled: true,
        pinHash,
        appLockMethods: Array.from(new Set([...security.appLockMethods, 'pin'])),
      });
    } else if (setupMethod === 'password') {
      if (setupSecret.length < 4) {
        setSetupError('কমপক্ষে ৪ অক্ষরের Password দিন।');
        return;
      }
      if (setupSecret !== setupConfirm) {
        setSetupError('Password দুইবার মিলেনি।');
        return;
      }
      const passwordHash = await hashSecret(setupSecret);
      onUpdateSecurity({
        ...security,
        appLockEnabled: true,
        passwordHash,
        appLockMethods: Array.from(new Set([...security.appLockMethods, 'password'])),
      });
    } else if (setupMethod === 'pattern') {
      if (setupPattern.length < 4) {
        setSetupError('কমপক্ষে ৪টি বিন্দুর প্যাটার্ন আঁকুন।');
        return;
      }
      const patternHash = await hashSecret(setupPattern.join('-'));
      onUpdateSecurity({
        ...security,
        appLockEnabled: true,
        patternHash,
        appLockMethods: Array.from(new Set([...security.appLockMethods, 'pattern'])),
      });
    }
    setSetupMethod(null);
    onToast('অ্যাপ লক সফলভাবে চালু হয়েছে');
  };

  return (
    <div className="space-y-4">
      {/* 1. Teacher Profile Card (Clearly Separated from Subjects & Institution) */}
      <section className="bg-white rounded-2xl border border-[#DCE6E1] p-4 sm:p-5 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-[#E3F2EC] text-[#0B533E] flex items-center justify-center shrink-0">
              <GraduationCap className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-[#11221B]">
                শিক্ষক প্রোফাইল (Teacher Profile)
              </h2>
              <p className="text-xs text-[#687E76] mt-0.5 truncate">
                {settings.directorName || 'শিক্ষকের নাম যোগ করুন'}
                {settings.phone ? ` · ${settings.phone}` : ''}
              </p>
              {settings.bio && (
                <p className="text-xs text-[#445C53] mt-1">{settings.bio}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={openProfileModal}
            className="min-h-[38px] px-3 rounded-xl bg-[#0F6B50] hover:bg-[#0B533E] text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            Edit Profile
          </button>
        </div>
      </section>

      {/* 2. Subject & Class Management Card (Clearly Separated) */}
      <section className="bg-white rounded-2xl border border-[#DCE6E1] p-4 sm:p-5 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-[#11221B]">
              বিষয় ও শ্রেণি ব্যবস্থাপনা (Subjects)
            </h2>
            <p className="text-xs text-[#687E76] mt-0.5">
              শিক্ষকের পড়ানোর বিষয়সমূহ এবং কোন শ্রেণি থেকে কোন শ্রেণি পর্যন্ত পড়ান।
            </p>
          </div>
          <button
            type="button"
            onClick={openProfileModal}
            className="min-h-[36px] px-3 rounded-xl bg-[#E3F2EC] hover:bg-[#D4EAE1] text-[#0B533E] text-xs font-bold shrink-0 cursor-pointer"
          >
            সম্পাদনা
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-[#EAF2EE] text-xs">
          <div>
            <p className="text-[#687E76] font-semibold mb-1">পড়ানোর বিষয়সমূহ</p>
            {(settings.subjects || []).length === 0 ? (
              <p className="text-[#687E76] italic">এখনো বিষয় নির্বাচন করা হয়নি</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {(settings.subjects || []).map((s) => (
                  <span
                    key={s}
                    className="px-2 py-0.5 rounded-lg bg-[#E3F2EC] text-[#0B533E] font-bold text-[11px]"
                  >
                    {s}
                  </span>
                ))}
              </div>
            )}
          </div>
          <div>
            <p className="text-[#687E76] font-semibold mb-1">শ্রেণির পরিসর</p>
            <p className="font-bold text-[#11221B]">
              {settings.classFrom || '—'} থেকে {settings.classTo || '—'}
            </p>
            {(settings.classesTaught || []).length > 0 && (
              <div className="flex flex-wrap gap-1 mt-1">
                {(settings.classesTaught || []).map((c) => (
                  <span
                    key={c}
                    className="px-2 py-0.5 rounded-md bg-[#F4F7F5] border border-[#DCE6E1] text-[#445C53] text-[10px] font-semibold"
                  >
                    {c}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 2. App Security (App Lock + Separate Transaction PIN) */}
      <section className="bg-white rounded-2xl border border-[#DCE6E1] p-4 sm:p-5 space-y-4">
        <div className="flex items-start gap-3">
          <span className="w-10 h-10 rounded-xl bg-[#E3F2EC] text-[#0B533E] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-bold text-[#11221B]">অ্যাপ নিরাপত্তা (App Security)</h2>
            <p className="text-xs text-[#687E76] mt-0.5">
              অ্যাপ লক ও লেনদেন নিরাপত্তার জন্য আলাদা Transaction PIN (SHA-256 হ্যাশড)।
            </p>
          </div>
        </div>

        {/* App Lock Methods */}
        <div className="space-y-2.5 pt-2 border-t border-[#EAF2EE]">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-[#11221B]">অ্যাপ লক পদ্ধতি</p>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#445C53] cursor-pointer">
              <input
                type="checkbox"
                checked={security.appLockEnabled}
                onChange={(e) => {
                  const want = e.target.checked;
                  if (want && security.appLockMethods.length === 0) {
                    onToast('আগে নিচের যেকোনো একটি লক পদ্ধতি (PIN/Password/Pattern) সেট করুন');
                    return;
                  }
                  onUpdateSecurity({ ...security, appLockEnabled: want });
                }}
                className="h-4 w-4 accent-[#0F6B50]"
              />
              {security.appLockEnabled ? 'চালু' : 'বন্ধ'}
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(
              [
                { id: 'pin' as const, label: 'PIN', Icon: KeyRound },
                { id: 'password' as const, label: 'Password', Icon: Lock },
                { id: 'pattern' as const, label: 'Pattern', Icon: Grid3X3 },
                ...(biometricSupported
                  ? [{ id: 'biometric' as const, label: 'Biometric', Icon: Fingerprint }]
                  : []),
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = security.appLockMethods.includes(id);
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => void toggleMethod(id)}
                  className={`min-h-[42px] px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#E3F2EC] border-[#0F6B50] text-[#0B533E]'
                      : 'bg-[#F4F7F5] border-[#DCE6E1] text-[#445C53] hover:bg-[#EAF2EE]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {label} {active ? '✓' : ''}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <label htmlFor="auto-lock-min" className="text-xs font-semibold text-[#445C53]">
              নিষ্ক্রিয় থাকলে স্বয়ংক্রিয় লক
            </label>
            <select
              id="auto-lock-min"
              value={security.autoLockMinutes}
              onChange={(e) =>
                onUpdateSecurity({ ...security, autoLockMinutes: Number(e.target.value) })
              }
              className="px-3 py-1.5 rounded-xl border border-[#DCE6E1] bg-white text-xs font-bold text-[#11221B] outline-none focus:border-[#0F6B50]"
            >
              <option value={0}>তাৎক্ষণিক</option>
              <option value={1}>১ মিনিট</option>
              <option value={5}>৫ মিনিট</option>
              <option value={15}>১৫ মিনিট</option>
              <option value={30}>৩০ মিনিট</option>
            </select>
          </div>
        </div>

        {/* Separate Transaction PIN */}
        <div className="pt-3 border-t border-[#EAF2EE] flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#11221B]">
              আলাদা Transaction PIN (লেনদেন সুরক্ষা)
            </p>
            <p className="text-[11px] text-[#687E76]">
              {security.transactionPinEnabled && security.transactionPinHash
                ? 'সক্রিয় — পেমেন্ট, রিফান্ড, এডিট ও Void করার আগে যাচাই হবে।'
                : 'সেট করা নেই — প্রথমবার ফি আদায়ের সময় সেট করার অপশন আসবে।'}
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onOpenTxPinModal(
                security.transactionPinEnabled && security.transactionPinHash ? 'change' : 'setup'
              )
            }
            className="min-h-[38px] px-3.5 rounded-xl bg-[#0F6B50] text-white text-xs font-bold cursor-pointer shrink-0"
          >
            {security.transactionPinEnabled && security.transactionPinHash
              ? 'PIN পরিবর্তন'
              : 'Transaction PIN সেট'}
          </button>
        </div>
      </section>

      {/* 3. Honest Offline Storage Status */}
      <section className="bg-white rounded-2xl border border-[#DCE6E1] p-4 flex items-start gap-3">
        <span className="w-9 h-9 rounded-xl bg-[#F4F7F5] text-[#445C53] flex items-center justify-center shrink-0">
          <CloudOff className="w-4.5 h-4.5" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-bold text-[#11221B]">
            সংরক্ষণ অবস্থা: সম্পূর্ণ অফলাইন (Device Storage)
          </p>
          <p className="text-[11px] text-[#687E76] mt-0.5 leading-relaxed">
            সব তথ্য এই ডিভাইসেই নিরাপদে সংরক্ষিত থাকে। ইন্টারনেট ছাড়াই সব ফিচার কাজ করে।
            নতুন ফোনে নেওয়ার জন্য নিচের JSON ব্যাকআপ ব্যবহার করুন। (ক্লাউড সিঙ্ক চাইলে
            ভবিষ্যতে ক্লাউড ডেটাবেস যুক্ত করতে হবে।)
          </p>
        </div>
      </section>

      {/* Teacher Edit Profile Modal */}
      {profileOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#11221B]/50 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Edit Teacher Profile"
        >
          <form
            onSubmit={handleSaveProfile}
            className="w-full sm:max-w-lg max-h-[90dvh] flex flex-col bg-white rounded-t-3xl sm:rounded-2xl border border-[#DCE6E1] shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-[#EAF2EE] flex items-center justify-between shrink-0">
              <h2 className="text-base font-bold text-[#11221B]">
                শিক্ষক প্রোফাইল সম্পাদনা (Edit Profile)
              </h2>
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                aria-label="বন্ধ করুন"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#687E76] hover:bg-[#EAF2EE] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="tp-name" className="text-xs font-semibold text-[#445C53]">
                    শিক্ষকের নাম
                  </label>
                  <input
                    id="tp-name"
                    type="text"
                    value={tName}
                    onChange={(e) => setTName(e.target.value)}
                    placeholder="যেমন: মোমিন খান"
                    className="w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm outline-none focus:border-[#0F6B50]"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="tp-academy" className="text-xs font-semibold text-[#445C53]">
                    একাডেমি / প্রতিষ্ঠানের নাম
                  </label>
                  <input
                    id="tp-academy"
                    type="text"
                    value={tAcademy}
                    onChange={(e) => setTAcademy(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm outline-none focus:border-[#0F6B50]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="tp-phone" className="text-xs font-semibold text-[#445C53]">
                    মোবাইল নম্বর
                  </label>
                  <input
                    id="tp-phone"
                    type="tel"
                    value={tPhone}
                    onChange={(e) => setTPhone(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm font-mono outline-none focus:border-[#0F6B50]"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="tp-bio" className="text-xs font-semibold text-[#445C53]">
                    পরিচয় / যোগ্যতা
                  </label>
                  <input
                    id="tp-bio"
                    type="text"
                    value={tBio}
                    onChange={(e) => setTBio(e.target.value)}
                    placeholder="যেমন: বি.এস.সি (গণিত), ৮ বছরের অভিজ্ঞতা"
                    className="w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm outline-none focus:border-[#0F6B50]"
                  />
                </div>
              </div>

              {/* Subjects taught */}
              <div className="space-y-2 pt-2 border-t border-[#EAF2EE]">
                <p className="text-xs font-bold text-[#11221B]">কোন কোন বিষয় পড়ান (একাধিক নির্বাচন করুন)</p>
                <div className="flex flex-wrap gap-1.5">
                  {Array.from(new Set([...SUBJECT_PRESETS, ...tSubjects])).map((subj) => {
                    const selected = tSubjects.includes(subj);
                    return (
                      <button
                        key={subj}
                        type="button"
                        onClick={() => toggleSubject(subj)}
                        className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                          selected
                            ? 'bg-[#0F6B50] border-[#0F6B50] text-white'
                            : 'bg-[#F4F7F5] border-[#DCE6E1] text-[#445C53] hover:bg-[#EAF2EE]'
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
                    placeholder="অন্য বিষয় ম্যানুয়ালি লিখুন"
                    aria-label="কাস্টম বিষয়"
                    className="flex-1 px-3 py-2 rounded-xl border border-[#DCE6E1] text-xs outline-none focus:border-[#0F6B50]"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomSubject}
                    className="px-3 py-2 rounded-xl bg-[#E3F2EC] text-[#0B533E] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    যোগ
                  </button>
                </div>
              </div>

              {/* Class range */}
              <div className="space-y-2 pt-2 border-t border-[#EAF2EE]">
                <p className="text-xs font-bold text-[#11221B]">কোন শ্রেণি থেকে কোন শ্রেণি পর্যন্ত পড়ান</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="tp-from" className="text-[11px] font-semibold text-[#445C53]">
                      শ্রেণি থেকে
                    </label>
                    <select
                      id="tp-from"
                      value={tClassFrom}
                      onChange={(e) => setTClassFrom(e.target.value)}
                      className="w-full mt-1 px-3 py-2 rounded-xl border border-[#DCE6E1] bg-white text-xs font-semibold outline-none focus:border-[#0F6B50]"
                    >
                      {CLASS_LEVEL_PRESETS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="tp-to" className="text-[11px] font-semibold text-[#445C53]">
                      শ্রেণি পর্যন্ত
                    </label>
                    <select
                      id="tp-to"
                      value={tClassTo}
                      onChange={(e) => setTClassTo(e.target.value)}
                      className="w-full mt-1 px-3 py-2 rounded-xl border border-[#DCE6E1] bg-white text-xs font-semibold outline-none focus:border-[#0F6B50]"
                    >
                      {CLASS_LEVEL_PRESETS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <p className="text-[11px] text-[#687E76] pt-1">একাধিক শ্রেণি নির্বাচন করুন:</p>
                <div className="flex flex-wrap gap-1.5">
                  {CLASS_LEVEL_PRESETS.map((c) => {
                    const selected = tClasses.includes(c);
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() => toggleClass(c)}
                        className={`px-2 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                          selected
                            ? 'bg-[#E3F2EC] border-[#0F6B50] text-[#0B533E]'
                            : 'bg-white border-[#DCE6E1] text-[#687E76]'
                        }`}
                      >
                        {c}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-[#EAF2EE] grid grid-cols-2 gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                className="min-h-[44px] rounded-xl bg-[#EAF2EE] text-[#11221B] text-sm font-semibold cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-[#0F6B50] text-white text-sm font-bold cursor-pointer"
              >
                সংরক্ষণ করুন
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Setup App Lock Method Modal */}
      {setupMethod && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="App Lock Setup"
        >
          <form
            onSubmit={(e) => void handleSaveAppLockMethod(e)}
            className="w-full max-w-[380px] rounded-2xl bg-white p-5 shadow-xl space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#11221B]">
                {setupMethod === 'pin'
                  ? 'App Lock PIN সেট করুন'
                  : setupMethod === 'password'
                    ? 'App Lock Password সেট করুন'
                    : 'App Lock Pattern আঁকুন'}
              </h3>
              <button
                type="button"
                onClick={() => setSetupMethod(null)}
                aria-label="বন্ধ করুন"
                className="p-1.5 rounded-lg text-[#687E76] hover:bg-[#EAF2EE]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {setupMethod === 'pattern' ? (
              <PatternLockGrid value={setupPattern} onChange={setSetupPattern} />
            ) : (
              <div className="space-y-3">
                <input
                  type="password"
                  inputMode={setupMethod === 'pin' ? 'numeric' : 'text'}
                  maxLength={setupMethod === 'pin' ? 6 : 64}
                  value={setupSecret}
                  onChange={(e) =>
                    setSetupSecret(
                      setupMethod === 'pin' ? e.target.value.replace(/\D/g, '') : e.target.value
                    )
                  }
                  placeholder={setupMethod === 'pin' ? 'নতুন PIN (৪–৬ সংখ্যা)' : 'নতুন Password'}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm outline-none focus:border-[#0F6B50]"
                />
                <input
                  type="password"
                  inputMode={setupMethod === 'pin' ? 'numeric' : 'text'}
                  maxLength={setupMethod === 'pin' ? 6 : 64}
                  value={setupConfirm}
                  onChange={(e) =>
                    setSetupConfirm(
                      setupMethod === 'pin' ? e.target.value.replace(/\D/g, '') : e.target.value
                    )
                  }
                  placeholder="আবার লিখুন (নিশ্চিত করুন)"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DCE6E1] text-sm outline-none focus:border-[#0F6B50]"
                />
              </div>
            )}

            {setupError && <p className="text-xs font-bold text-[#B91C1C]">{setupError}</p>}

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setSetupMethod(null)}
                className="flex-1 min-h-[42px] rounded-xl bg-[#EAF2EE] text-[#11221B] text-xs font-bold"
              >
                বাতিল
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[42px] rounded-xl bg-[#0F6B50] text-white text-xs font-bold"
              >
                চালু করুন
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
