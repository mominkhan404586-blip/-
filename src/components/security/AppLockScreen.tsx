import React, { useEffect, useState } from 'react';
import { Fingerprint, Grid3X3, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import type { AppLanguage, AppLockMethod, SecuritySettings } from '../../types';
import {
  checkBiometricSupport,
  getEnabledAppLockMethods,
  verifyBiometricCredential,
  verifySecret,
} from '../../utils/security';
import { PatternLockGrid } from './PatternLockGrid';

interface AppLockScreenProps {
  centerName: string;
  language?: AppLanguage;
  security: SecuritySettings;
  onUnlock: () => void;
}

export const AppLockScreen: React.FC<AppLockScreenProps> = ({
  centerName,
  language = 'bn',
  security,
  onUnlock,
}) => {
  const isEn = language === 'en';
  const methods = getEnabledAppLockMethods(security);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [activeMethod, setActiveMethod] = useState<AppLockMethod>(methods[0] || 'pin');
  const [secret, setSecret] = useState('');
  const [pattern, setPattern] = useState<number[]>([]);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    let alive = true;
    checkBiometricSupport().then((ok) => {
      if (!alive) return;
      setBiometricAvailable(ok && Boolean(security.biometricEnabled && security.biometricCredentialId));
    });
    return () => {
      alive = false;
    };
  }, [security.biometricEnabled, security.biometricCredentialId]);

  const availableMethods = methods.filter((m) =>
    m === 'biometric' ? biometricAvailable : true
  );

  useEffect(() => {
    if (availableMethods.length > 0 && !availableMethods.includes(activeMethod)) {
      setActiveMethod(availableMethods[0]);
    }
  }, [availableMethods, activeMethod]);

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError('');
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
        onUnlock();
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

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0B3B8C] px-4 py-6"
      role="dialog"
      aria-modal="true"
      aria-label="অ্যাপ লক"
    >
      <div className="w-full max-w-[380px] rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mb-5 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E3F2EC] text-[#0F6B50]">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-extrabold text-[#11221B]">{centerName}</h1>
          <p className="mt-1 text-xs font-medium text-[#687E76]">
            {isEn
              ? 'Unlock to access your offline records securely'
              : 'অ্যাপ আনলক করে আপনার হিসাব নিরাপদে ব্যবহার করুন'}
          </p>
        </div>

        {availableMethods.length > 1 && (
          <div className="mb-4 flex flex-wrap justify-center gap-2">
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
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  activeMethod === m
                    ? 'bg-[#0F6B50] text-white'
                    : 'bg-[#F2F5F4] text-[#455A52]'
                }`}
              >
                {m === 'pin' && <KeyRound className="h-3.5 w-3.5" />}
                {m === 'password' && <Lock className="h-3.5 w-3.5" />}
                {m === 'pattern' && <Grid3X3 className="h-3.5 w-3.5" />}
                {m === 'biometric' && <Fingerprint className="h-3.5 w-3.5" />}
                {m === 'pin'
                  ? 'PIN'
                  : m === 'password'
                    ? 'Password'
                    : m === 'pattern'
                      ? 'Pattern'
                      : 'Biometric'}
              </button>
            ))}
          </div>
        )}

        {activeMethod === 'pattern' ? (
          <div className="space-y-4">
            <PatternLockGrid value={pattern} onChange={setPattern} disabled={checking} />
            <button
              type="button"
              disabled={checking || pattern.length < 4}
              onClick={() => void handleSubmit()}
              className="w-full rounded-xl bg-[#0F6B50] py-3 text-sm font-bold text-white transition hover:bg-[#0B543E] disabled:opacity-50"
            >
              {checking ? 'যাচাই হচ্ছে...' : 'আনলক করুন'}
            </button>
          </div>
        ) : activeMethod === 'biometric' ? (
          <div className="space-y-4 text-center">
            <p className="text-xs text-[#687E76]">
              আপনার ডিভাইসের ফিঙ্গারপ্রিন্ট / বায়োমেট্রিক দিয়ে আনলক করুন।
            </p>
            <button
              type="button"
              disabled={checking}
              onClick={() => void handleSubmit()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F6B50] py-3 text-sm font-bold text-white transition hover:bg-[#0B543E] disabled:opacity-50"
            >
              <Fingerprint className="h-5 w-5" />
              {checking ? 'যাচাই হচ্ছে...' : 'Biometric আনলক'}
            </button>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <div>
              <label
                htmlFor="app-lock-input"
                className="mb-1.5 block text-xs font-bold text-[#11221B]"
              >
                {activeMethod === 'pin'
                  ? isEn
                    ? 'Enter your PIN'
                    : 'আপনার PIN লিখুন'
                  : isEn
                    ? 'Enter your Password'
                    : 'আপনার Password লিখুন'}
              </label>
              <input
                id="app-lock-input"
                type="password"
                inputMode={activeMethod === 'pin' ? 'numeric' : 'text'}
                maxLength={activeMethod === 'pin' ? 6 : undefined}
                autoFocus
                value={secret}
                onChange={(e) =>
                  setSecret(
                    activeMethod === 'pin' ? e.target.value.replace(/\D/g, '') : e.target.value
                  )
                }
                placeholder={activeMethod === 'pin' ? '••••' : 'Password'}
                className="w-full rounded-xl border border-[#DCE6E1] bg-white px-4 py-3 text-center text-lg font-extrabold tracking-widest text-[#11221B] focus:border-[#0F6B50] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={checking || !secret.trim()}
              className="w-full rounded-xl bg-[#0F6B50] py-3 text-sm font-bold text-white transition hover:bg-[#0B543E] disabled:opacity-50"
            >
              {checking
                ? isEn
                  ? 'Verifying...'
                  : 'যাচাই হচ্ছে...'
                : isEn
                  ? 'Unlock'
                  : 'আনলক করুন'}
            </button>
          </form>
        )}

        {error && (
          <p className="mt-3 rounded-xl bg-[#FBEAE8] px-3 py-2 text-center text-xs font-bold text-[#B91C1C]">
            {error}
          </p>
        )}
      </div>
    </div>
  );
};
