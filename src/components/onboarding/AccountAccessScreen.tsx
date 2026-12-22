import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Fingerprint,
  Grid3X3,
  KeyRound,
  Lock,
  ShieldCheck,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import type {
  AppLanguage,
  AppLockMethod,
  LogoShape,
  LogoTransform,
  SecuritySettings,
  TeacherAccount,
  ThemeMode,
} from '../../types';
import {
  checkBiometricSupport,
  getEnabledAppLockMethods,
  verifyBiometricCredential,
  verifySecret,
} from '../../utils/security';
import { PatternLockGrid } from '../security/PatternLockGrid';
import { PrivacyPolicyModal } from '../common/PrivacyPolicyModal';
import { InstitutionLogo } from '../common/InstitutionLogo';
import { ThemeModeToggle } from '../common/ThemeModeToggle';

interface AccountAccessScreenProps {
  centerName: string;
  logoDataUrl?: string;
  logoShape?: LogoShape;
  logoTransform?: LogoTransform;
  language?: AppLanguage;
  themeMode?: ThemeMode;
  onChangeThemeMode?: (mode: ThemeMode) => void;
  teachers: TeacherAccount[];
  activeTeacherId: string;
  security?: SecuritySettings;
  onSelectTeacher: (teacherId: string) => void;
  onCreateTeacher: (name: string, phone?: string, academyName?: string) => void;
  onAuthenticated: () => void;
}

export function AccountAccessScreen({
  centerName,
  logoDataUrl,
  logoShape,
  logoTransform,
  language = 'bn',
  themeMode = 'light',
  onChangeThemeMode,
  teachers,
  activeTeacherId,
  security,
  onSelectTeacher,
  onCreateTeacher,
  onAuthenticated,
}: AccountAccessScreenProps) {
  const isEn = language === 'en';
  const enabledMethods = security?.appLockEnabled ? getEnabledAppLockMethods(security) : [];
  const hasLock = Boolean(security?.appLockEnabled && enabledMethods.length > 0);

  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [activeMethod, setActiveMethod] = useState<AppLockMethod>(enabledMethods[0] || 'pin');
  const [secret, setSecret] = useState('');
  const [pattern, setPattern] = useState<number[]>([]);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [privacyOpen, setPrivacyOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    checkBiometricSupport().then((ok) => {
      if (!alive) return;
      setBiometricAvailable(
        ok && Boolean(security?.biometricEnabled && security?.biometricCredentialId)
      );
    });
    return () => {
      alive = false;
    };
  }, [security?.biometricEnabled, security?.biometricCredentialId]);

  const availableMethods = enabledMethods.filter((m) =>
    m === 'biometric' ? biometricAvailable : true
  );

  useEffect(() => {
    if (availableMethods.length > 0 && !availableMethods.includes(activeMethod)) {
      setActiveMethod(availableMethods[0]);
    }
  }, [availableMethods, activeMethod]);

  const activeTeacher = teachers.find((t) => t.id === activeTeacherId) || teachers[0];

  const handleLoginSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError('');
    if (!hasLock || !security) {
      onAuthenticated();
      return;
    }

    setChecking(true);
    try {
      let ok = false;
      if (activeMethod === 'pin' && security.pinHash) {
        ok = await verifySecret(secret.trim(), security.pinHash);
      } else if (activeMethod === 'password' && security.passwordHash) {
        ok = await verifySecret(secret, security.passwordHash);
      } else if (activeMethod === 'pattern' && security.patternHash) {
        ok = await verifySecret(pattern.join('-'), security.patternHash);
      } else if (activeMethod === 'biometric' && security.biometricCredentialId) {
        ok = await verifyBiometricCredential(security.biometricCredentialId);
      }

      if (ok) {
        setSecret('');
        setPattern([]);
        onAuthenticated();
      } else {
        setError(
          isEn
            ? 'Incorrect credentials. Please try again.'
            : 'ভুল তথ্য দেওয়া হয়েছে। আবার চেষ্টা করুন।'
        );
        if (activeMethod === 'pattern') setPattern([]);
      }
    } finally {
      setChecking(false);
    }
  };

  const handleCreateAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onCreateTeacher(newName.trim(), newPhone.trim(), centerName);
    setNewName('');
    setNewPhone('');
    setCreating(false);
  };

  return (
    <div className="min-h-screen bg-[#F4F7F5] text-[#11221B] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-[420px] bg-white rounded-3xl border border-[#DCE6E1] shadow-sm p-6 space-y-5">
        {onChangeThemeMode && (
          <div className="flex items-center justify-end -mt-1 -mb-2">
            <ThemeModeToggle
              variant="segmented"
              value={themeMode}
              language={language}
              onChange={onChangeThemeMode}
            />
          </div>
        )}
        <div className="text-center space-y-1.5">
          <InstitutionLogo
            src={logoDataUrl}
            alt={centerName}
            shape={logoShape || 'rounded'}
            transform={logoTransform}
            size="lg"
            className="mx-auto"
          />
          <h1 className="text-xl font-extrabold text-[#11221B]">{centerName}</h1>
          <p className="text-xs text-[#687E76]">
            {isEn
              ? 'Offline Account Access · Sign in to open Dashboard'
              : 'অফলাইন অ্যাকাউন্ট প্রবেশ · ড্যাশবোর্ডে যেতে লগইন করুন'}
          </p>
        </div>

        {/* Account Selector */}
        {teachers.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-[#445C53] flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-[#0F6B50]" />
                {isEn ? 'Select Teacher Account' : 'শিক্ষক অ্যাকাউন্ট নির্বাচন করুন'}
              </label>
              <button
                type="button"
                onClick={() => setCreating((v) => !v)}
                className="text-[11px] font-bold text-[#0F6B50] inline-flex items-center gap-1 cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                {creating ? (isEn ? 'Cancel' : 'বাতিল') : isEn ? 'New' : 'নতুন'}
              </button>
            </div>

            {creating ? (
              <form
                onSubmit={handleCreateAccount}
                className="rounded-2xl bg-[#F4F7F5] border border-[#DCE6E1] p-3 space-y-2"
              >
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder={isEn ? 'Teacher name' : 'শিক্ষকের নাম'}
                  className="w-full min-h-[38px] px-3 rounded-xl border border-[#DCE6E1] bg-white text-sm text-[#11221B]"
                />
                <input
                  type="tel"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder={isEn ? 'Phone (optional)' : 'ফোন (ঐচ্ছিক)'}
                  className="w-full min-h-[38px] px-3 rounded-xl border border-[#DCE6E1] bg-white text-sm text-[#11221B]"
                />
                <button
                  type="submit"
                  className="w-full min-h-[38px] rounded-xl bg-[#0F6B50] text-white text-xs font-bold cursor-pointer"
                >
                  {isEn ? 'Create Account' : 'অ্যাকাউন্ট তৈরি করুন'}
                </button>
              </form>
            ) : (
              <div className="space-y-1.5 max-h-36 overflow-y-auto">
                {teachers.map((t) => {
                  const selected = t.id === activeTeacher?.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onSelectTeacher(t.id)}
                      className={`w-full px-3.5 py-2.5 rounded-2xl border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#E3F2EC] border-[#0F6B50] text-[#0B533E]'
                          : 'bg-[#FBFDFC] border-[#DCE6E1] text-[#11221B] hover:bg-[#F4F7F5]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold truncate">{t.name || centerName}</p>
                        {t.phone && (
                          <p className="text-[11px] opacity-75 truncate">{t.phone}</p>
                        )}
                      </div>
                      {selected && <ShieldCheck className="w-4 h-4 shrink-0 text-[#0F6B50]" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Security Verification Gate */}
        <form onSubmit={handleLoginSubmit} className="space-y-3.5">
          {hasLock && availableMethods.length > 1 && (
            <div className="flex flex-wrap justify-center gap-1.5">
              {availableMethods.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setActiveMethod(m);
                    setSecret('');
                    setPattern([]);
                    setError('');
                  }}
                  className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold cursor-pointer ${
                    activeMethod === m
                      ? 'bg-[#0F6B50] text-white'
                      : 'bg-[#F2F5F4] text-[#455A52]'
                  }`}
                >
                  {m === 'pin' && <KeyRound className="w-3.5 h-3.5" />}
                  {m === 'password' && <Lock className="w-3.5 h-3.5" />}
                  {m === 'pattern' && <Grid3X3 className="w-3.5 h-3.5" />}
                  {m === 'biometric' && <Fingerprint className="w-3.5 h-3.5" />}
                  {m.toUpperCase()}
                </button>
              ))}
            </div>
          )}

          {hasLock && activeMethod === 'pin' && (
            <div>
              <label className="block text-xs font-bold text-[#445C53] mb-1">
                {isEn ? 'Enter App Lock PIN' : 'অ্যাপ লক PIN দিন'}
              </label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                autoFocus
                value={secret}
                onChange={(e) => setSecret(e.target.value.replace(/\D/g, ''))}
                placeholder="••••"
                className="w-full min-h-[48px] px-4 rounded-2xl border border-[#DCE6E1] bg-white text-center text-lg tracking-[0.4em] font-mono text-[#11221B] focus:outline-none focus:border-[#0F6B50]"
              />
            </div>
          )}

          {hasLock && activeMethod === 'password' && (
            <div>
              <label className="block text-xs font-bold text-[#445C53] mb-1">
                {isEn ? 'Enter Password' : 'পাসওয়ার্ড দিন'}
              </label>
              <input
                type="password"
                autoFocus
                value={secret}
                onChange={(e) => setSecret(e.target.value)}
                placeholder={isEn ? 'Password' : 'পাসওয়ার্ড'}
                className="w-full min-h-[46px] px-4 rounded-2xl border border-[#DCE6E1] bg-white text-sm text-[#11221B] focus:outline-none focus:border-[#0F6B50]"
              />
            </div>
          )}

          {hasLock && activeMethod === 'pattern' && (
            <div className="flex flex-col items-center">
              <PatternLockGrid value={pattern} onChange={setPattern} />
            </div>
          )}

          {error && (
            <div className="rounded-xl bg-[#FEECEC] border border-[#F5C6C6] px-3 py-2 text-xs font-semibold text-[#B91C1C] text-center">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={checking}
            className="w-full min-h-[48px] rounded-2xl bg-[#0F6B50] hover:bg-[#0B533E] text-white text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
          >
            {hasLock
              ? checking
                ? isEn
                  ? 'Verifying...'
                  : 'যাচাই হচ্ছে...'
                : activeMethod === 'biometric'
                  ? isEn
                    ? 'Unlock with Biometric'
                    : 'বায়োমেট্রিক দিয়ে প্রবেশ'
                  : isEn
                    ? 'Unlock & Enter Dashboard'
                    : 'আনলক করে ড্যাশবোর্ডে প্রবেশ'
              : isEn
                ? 'Continue to Dashboard'
                : 'ড্যাশবোর্ডে প্রবেশ করুন'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="text-center space-y-1">
          <p className="text-[11px] text-[#687E76]">
            {isEn
              ? 'Your data stays 100% on this device (offline-first).'
              : 'সকল তথ্য ১০০% আপনার ডিভাইসেই নিরাপদে সংরক্ষিত থাকে।'}
          </p>
          <button
            type="button"
            onClick={() => setPrivacyOpen(true)}
            className="text-[11px] font-bold text-[#0F6B50] hover:underline cursor-pointer"
          >
            {isEn ? 'Privacy Policy' : 'গোপনীয়তা নীতি (Privacy Policy)'}
          </button>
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
