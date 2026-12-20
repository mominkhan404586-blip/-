import React, { useEffect, useState } from 'react';
import { KeyRound, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import type { SecuritySettings } from '../../types';
import {
  clearTxPinFailures,
  hashSecret,
  isTransactionPinLocked,
  registerFailedTxPinAttempt,
  verifySecret,
} from '../../utils/security';

interface TransactionPinModalProps {
  open: boolean;
  mode: 'verify' | 'setup' | 'change';
  actionTitle?: string;
  security: SecuritySettings;
  onUpdateSecurity: (next: SecuritySettings) => void;
  onVerified: () => void;
  onCancel: () => void;
}

export const TransactionPinModal: React.FC<TransactionPinModalProps> = ({
  open,
  mode: initialMode,
  actionTitle = 'লেনদেন নিশ্চিত করুন',
  security,
  onUpdateSecurity,
  onVerified,
  onCancel,
}) => {
  const [mode, setMode] = useState<'verify' | 'setup' | 'change'>(initialMode);
  const [oldPin, setOldPin] = useState('');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [nowMs, setNowMs] = useState(Date.now());

  useEffect(() => {
    if (!open) return;
    setMode(
      initialMode === 'verify' && (!security.transactionPinEnabled || !security.transactionPinHash)
        ? 'setup'
        : initialMode
    );
    setOldPin('');
    setPin('');
    setConfirmPin('');
    setError('');
    setNowMs(Date.now());
  }, [open, initialMode, security.transactionPinEnabled, security.transactionPinHash]);

  useEffect(() => {
    if (!open) return;
    const status = isTransactionPinLocked(security, nowMs);
    if (!status.locked) return;
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [open, security, nowMs]);

  if (!open) return null;

  const lockState = isTransactionPinLocked(security, nowMs);

  const handleSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!/^\d{4,6}$/.test(pin)) {
      setError('৪ থেকে ৬ সংখ্যার একটি Transaction PIN দিন।');
      return;
    }
    if (pin !== confirmPin) {
      setError('দুইবার দেওয়া PIN মিলছে না।');
      return;
    }
    setBusy(true);
    try {
      const nextHash = await hashSecret(pin);
      const nextSec: SecuritySettings = {
        ...clearTxPinFailures(security),
        transactionPinEnabled: true,
        transactionPinHash: nextHash,
      };
      onUpdateSecurity(nextSec);
      onVerified();
    } finally {
      setBusy(false);
    }
  };

  const handleChangeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (lockState.locked) return;
    if (!security.transactionPinHash) {
      setMode('setup');
      return;
    }
    if (!/^\d{4,6}$/.test(pin)) {
      setError('নতুন PIN ৪ থেকে ৬ সংখ্যার হতে হবে।');
      return;
    }
    if (pin !== confirmPin) {
      setError('নতুন PIN দুইবার মিলেনি।');
      return;
    }
    setBusy(true);
    try {
      const validOld = await verifySecret(oldPin, security.transactionPinHash);
      if (!validOld) {
        const nextSec = registerFailedTxPinAttempt(security, Date.now());
        onUpdateSecurity(nextSec);
        setNowMs(Date.now());
        const remainingTries = Math.max(0, 5 - (nextSec.txFailedAttempts || 0));
        setError(
          remainingTries === 0
            ? '৫ বার ভুল PIN দেওয়ায় ২ মিনিটের জন্য লক হয়েছে।'
            : `পুরাতন PIN ভুল। আর ${remainingTries} বার চেষ্টা করা যাবে।`
        );
        return;
      }
      const nextHash = await hashSecret(pin);
      onUpdateSecurity({
        ...clearTxPinFailures(security),
        transactionPinEnabled: true,
        transactionPinHash: nextHash,
      });
      onVerified();
    } finally {
      setBusy(false);
    }
  };

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (lockState.locked) return;
    if (!security.transactionPinHash) {
      setMode('setup');
      return;
    }
    setBusy(true);
    try {
      const ok = await verifySecret(pin, security.transactionPinHash);
      if (ok) {
        onUpdateSecurity(clearTxPinFailures(security));
        onVerified();
      } else {
        const nextSec = registerFailedTxPinAttempt(security, Date.now());
        onUpdateSecurity(nextSec);
        setNowMs(Date.now());
        setPin('');
        const remainingTries = Math.max(0, 5 - (nextSec.txFailedAttempts || 0));
        setError(
          remainingTries === 0
            ? '৫ বার ভুল PIN দেওয়ায় ২ মিনিটের জন্য লক হয়েছে।'
            : `ভুল Transaction PIN। আর ${remainingTries} বার চেষ্টা বাকি।`
        );
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Transaction PIN"
    >
      <div className="w-full max-w-[380px] rounded-2xl bg-white p-5 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E3F2EC] text-[#0F6B50]">
              {mode === 'verify' ? (
                <KeyRound className="h-5 w-5" />
              ) : (
                <ShieldCheck className="h-5 w-5" />
              )}
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#11221B]">
                {mode === 'setup'
                  ? 'Transaction PIN সেট করুন'
                  : mode === 'change'
                    ? 'Transaction PIN পরিবর্তন'
                    : 'Transaction PIN যাচাই'}
              </h2>
              <p className="text-xs text-[#687E76]">{actionTitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="বন্ধ করুন"
            className="rounded-lg p-1.5 text-[#687E76] hover:bg-[#F2F5F4]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {lockState.locked && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-[#F2C9C5] bg-[#FBEAE8] p-3 text-xs text-[#B91C1C]">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-bold">অতিরিক্ত ভুল চেষ্টার কারণে লক হয়েছে</p>
              <p className="mt-0.5">
                অনুগ্রহ করে {lockState.remainingSeconds} সেকেন্ড পর আবার চেষ্টা করুন।
              </p>
            </div>
          </div>
        )}

        {mode === 'setup' && (
          <form onSubmit={(e) => void handleSetupSubmit(e)} className="space-y-3">
            <p className="rounded-xl bg-[#F2F5F4] p-2.5 text-xs text-[#455A52]">
              ফি আদায়, রিফান্ড, এডিট ও ক্রেডিট সমন্বয়ের নিরাপত্তার জন্য একটি আলাদা ৪–৬ সংখ্যার Transaction PIN তৈরি করুন।
            </p>
            <div>
              <label htmlFor="tx-pin-new" className="mb-1 block text-xs font-bold text-[#11221B]">
                নতুন Transaction PIN (৪–৬ সংখ্যা)
              </label>
              <input
                id="tx-pin-new"
                type="password"
                inputMode="numeric"
                maxLength={6}
                autoFocus
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                className="w-full rounded-xl border border-[#DCE6E1] px-3 py-2.5 text-center text-lg font-extrabold tracking-widest focus:border-[#0F6B50] focus:outline-none"
                placeholder="••••"
              />
            </div>
            <div>
              <label htmlFor="tx-pin-confirm" className="mb-1 block text-xs font-bold text-[#11221B]">
                PIN আবার লিখুন
              </label>
              <input
                id="tx-pin-confirm"
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
                className="w-full rounded-xl border border-[#DCE6E1] px-3 py-2.5 text-center text-lg font-extrabold tracking-widest focus:border-[#0F6B50] focus:outline-none"
                placeholder="••••"
              />
            </div>
            {error && <p className="text-xs font-bold text-[#B91C1C]">{error}</p>}
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={onCancel}
                className="flex-1 rounded-xl border border-[#DCE6E1] py-2.5 text-xs font-bold text-[#455A52]"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={busy}
                className="flex-1 rounded-xl bg-[#0F6B50] py-2.5 text-xs font-bold text-white disabled:opacity-50"
              >
                {busy ? 'সংরক্ষণ হচ্ছে...' : 'PIN সেট ও নিশ্চিত করুন'}
              </button>
            </div>
          </form>
        )}

        {mode === 'change' && (
          <form onSubmit={(e) => void handleChangeSubmit(e)} className="space-y-3">
            <div>
              <label htmlFor="tx-pin-old" className="mb-1 block text-xs font-bold text-[#11221B]">
                পুরাতন Transaction PIN
              </label>
              <input
                id="tx-pin-old"
                type="password"
                inputMode="numeric"
                maxLength={6}
                disabled={lockState.locked}
                value={oldPin}
                onChange={(e) => setOldPin(e.target.value.replace(/\D/g, ''))}
                className="w-full rounded-xl border border-[#DCE6E1] px-3 py-2.5 text-center text-lg font-extrabold tracking-widest focus:border-[#0F6B50] focus:outline-none"
                placeholder="••••"
              />
            </div>
            <div>
              <label htmlFor="tx-pin-chg-new" className="mb-1 block text-xs font-bold text-[#11221B]">
                নতুন PIN (৪–৬ সংখ্যা)
              </label>
              <input
                id="tx-pin-chg-new"
                type="password"
                inputMode="numeric"
                maxLength={6}
                disabled={lockState.locked}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                className="w-full rounded-xl border border-[#DCE6E1] px-3 py-2.5 text-center text-lg font-extrabold tracking-widest focus:border-[#0F6B50] focus:outline-none"
                placeholder="••••"
              />
            </div>
            <div>
              <label htmlFor="tx-pin-chg-cfm" className="mb-1 block text-xs font-bold text-[#11221B]">
                নতুন PIN নিশ্চিত করুন
              </label>
              <input
                id="tx-pin-chg-cfm"
                type="password"
                inputMode="numeric"
                maxLength={6}
                disabled={lockState.locked}
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
                className="w-full rounded-xl border border-[#DCE6E1] px-3 py-2.5 text-center text-lg font-extrabold tracking-widest focus:border-[#0F6B50] focus:outline-none"
                placeholder="••••"
              />
            </div>
            {error && <p className="text-xs font-bold text-[#B91C1C]">{error}</p>}
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={onCancel}
                className="flex-1 rounded-xl border border-[#DCE6E1] py-2.5 text-xs font-bold text-[#455A52]"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={busy || lockState.locked}
                className="flex-1 rounded-xl bg-[#0F6B50] py-2.5 text-xs font-bold text-white disabled:opacity-50"
              >
                {busy ? 'আপডেট হচ্ছে...' : 'পরিবর্তন করুন'}
              </button>
            </div>
          </form>
        )}

        {mode === 'verify' && (
          <form onSubmit={(e) => void handleVerifySubmit(e)} className="space-y-3">
            <div>
              <label htmlFor="tx-pin-verify" className="mb-1 block text-xs font-bold text-[#11221B]">
                Transaction PIN লিখুন
              </label>
              <input
                id="tx-pin-verify"
                type="password"
                inputMode="numeric"
                maxLength={6}
                autoFocus
                disabled={lockState.locked}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                className="w-full rounded-xl border border-[#DCE6E1] px-3 py-2.5 text-center text-lg font-extrabold tracking-widest focus:border-[#0F6B50] focus:outline-none"
                placeholder="••••"
              />
            </div>
            {error && <p className="text-xs font-bold text-[#B91C1C]">{error}</p>}
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={onCancel}
                className="flex-1 rounded-xl border border-[#DCE6E1] py-2.5 text-xs font-bold text-[#455A52]"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={busy || lockState.locked || pin.length < 4}
                className="flex-1 rounded-xl bg-[#0F6B50] py-2.5 text-xs font-bold text-white disabled:opacity-50"
              >
                {busy ? 'যাচাই হচ্ছে...' : 'নিশ্চিত করুন'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
