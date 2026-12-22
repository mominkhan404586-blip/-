import {
  Check,
  Copy,
  Download,
  Mail,
  MessageCircle,
  Send,
  Share2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type { AppLanguage } from '../../types';
import { buildAppSharePayload } from '../../utils/dashboardHelpers';
import { isPlayStoreDistribution } from '../../utils/distribution';

interface ShareAppModalProps {
  open: boolean;
  language?: AppLanguage;
  onClose: () => void;
  onToast?: (message: string) => void;
}

export function ShareAppModal({
  open,
  language = 'bn',
  onClose,
  onToast,
}: ShareAppModalProps) {
  const isEn = language === 'en';
  const [copiedMode, setCopiedMode] = useState<'text' | 'apk' | null>(null);

  if (!open) return null;

  const currentOrigin =
    typeof window !== 'undefined' && window.location?.origin?.startsWith('http')
      ? window.location.origin
      : undefined;

  const isPlayStore = isPlayStoreDistribution();
  const payload = buildAppSharePayload({
    lang: language,
    webUrl: currentOrigin,
    isPlayStore,
  });

  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleNativeShare = async () => {
    try {
      await navigator.share({
        title: payload.title,
        text: `${payload.message}\n\n${isPlayStore ? 'Google Play Store' : 'Android APK'}: ${payload.apkUrl}`,
        url: payload.webUrl,
      });
    } catch {
      // user dismissed share sheet
    }
  };

  const handleCopy = async (text: string, mode: 'text' | 'apk') => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedMode(mode);
    onToast?.(
      mode === 'apk'
        ? isEn
          ? isPlayStore
            ? 'Play Store link copied!'
            : 'APK link copied!'
          : isPlayStore
            ? 'Play Store লিংক কপি হয়েছে!'
            : 'APK ডাউনলোড লিংক কপি হয়েছে!'
        : isEn
          ? 'Share message & links copied!'
          : 'শেয়ার মেসেজ ও লিংক কপি হয়েছে!'
    );
    window.setTimeout(() => setCopiedMode(null), 2200);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-app-modal-title"
      data-no-i18n="true"
      className="fixed inset-0 z-[135] flex items-center justify-center p-4 bg-[#11221B]/60 backdrop-blur-[2px] no-print"
    >
      <div className="w-full max-w-md rounded-3xl bg-white border border-[#DCE6E1] shadow-xl p-5 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-[#E3F2EC] text-[#0B533E] flex items-center justify-center shrink-0">
              <Share2 className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h3
                id="share-app-modal-title"
                className="text-base font-bold text-[#11221B]"
              >
                {isEn ? 'Share BatchFee' : 'বন্ধুদের সাথে শেয়ার করুন'}
              </h3>
              <p className="text-xs text-[#687E76] mt-0.5 leading-snug">
                {isEn
                  ? 'Share with teachers & friends on WhatsApp, Facebook, Messenger, Telegram, or anywhere.'
                  : 'শিক্ষক ও বন্ধুদের সাথে WhatsApp, Facebook, Messenger, Telegram বা অন্য যেকোনো মাধ্যমে শেয়ার করুন।'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close' : 'বন্ধ করুন'}
            className="w-8 h-8 rounded-lg hover:bg-[#F4F7F5] flex items-center justify-center text-[#687E76] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Share Preview Box */}
        <div className="rounded-2xl bg-[#F4F7F5] border border-[#DCE6E1] p-3 text-xs text-[#445C53] space-y-1.5">
          <p className="font-bold text-[#11221B]">{payload.title}</p>
          <p className="leading-relaxed">{payload.message}</p>
          <p className="text-[11px] font-mono text-[#0F6B50] break-all pt-1">
            {payload.apkUrl}
          </p>
        </div>

        {/* Native Android / System Share Sheet (supports IMO, Messenger, Facebook, WhatsApp, etc.) */}
        {canNativeShare && (
          <button
            type="button"
            onClick={() => void handleNativeShare()}
            className="w-full min-h-[44px] px-4 rounded-xl bg-[#0F6B50] hover:bg-[#0B533E] text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            {isEn ? 'Share via Phone Apps (All Apps)' : 'ফোনের সব অ্যাপ দিয়ে শেয়ার করুন'}
          </button>
        )}

        {/* Direct Social Media Share Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          <a
            href={payload.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] px-3 rounded-xl bg-[#E8F8EE] hover:bg-[#D5F2E0] text-[#0E6A36] border border-[#16A34A]/25 text-xs font-bold inline-flex items-center justify-center gap-1.5"
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            WhatsApp
          </a>
          <a
            href={payload.facebookUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] px-3 rounded-xl bg-[#E8F0FE] hover:bg-[#D6E4FD] text-[#185ABC] border border-[#1877F2]/25 text-xs font-bold inline-flex items-center justify-center gap-1.5"
          >
            <Share2 className="w-4 h-4 shrink-0" />
            Facebook
          </a>
          <a
            href={payload.messengerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] px-3 rounded-xl bg-[#F0EBFE] hover:bg-[#E2D8FD] text-[#5B21B6] border border-[#7C3AED]/25 text-xs font-bold inline-flex items-center justify-center gap-1.5"
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            Messenger
          </a>
          <a
            href={payload.telegramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] px-3 rounded-xl bg-[#E6F4FB] hover:bg-[#D2EBF8] text-[#0369A1] border border-[#0284C7]/25 text-xs font-bold inline-flex items-center justify-center gap-1.5"
          >
            <Send className="w-4 h-4 shrink-0" />
            Telegram
          </a>
          <a
            href={payload.emailUrl}
            className="min-h-[44px] px-3 rounded-xl bg-[#F4F7F5] hover:bg-[#EAF2EE] text-[#11221B] border border-[#DCE6E1] text-xs font-bold inline-flex items-center justify-center gap-1.5"
          >
            <Mail className="w-4 h-4 shrink-0" />
            Email
          </a>
          <button
            type="button"
            onClick={() => void handleCopy(payload.apkUrl, 'apk')}
            className="min-h-[44px] px-3 rounded-xl bg-[#FFF2E6] hover:bg-[#FDE6CE] text-[#9A3412] border border-[#F97316]/30 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {copiedMode === 'apk' ? (
              <Check className="w-4 h-4 shrink-0" />
            ) : (
              <Download className="w-4 h-4 shrink-0" />
            )}
            {copiedMode === 'apk'
              ? isEn
                ? 'Copied'
                : 'কপি হয়েছে'
              : isEn
                ? isPlayStore
                  ? 'Play Link'
                  : 'APK Link'
                : isPlayStore
                  ? 'Play লিংক'
                  : 'APK লিংক'}
          </button>
        </div>

        {/* Copy Full Message Button */}
        <button
          type="button"
          onClick={() => void handleCopy(payload.fullText, 'text')}
          className="w-full min-h-[42px] px-4 rounded-xl bg-[#F4F7F5] hover:bg-[#EAF2EE] border border-[#DCE6E1] text-[#11221B] text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          {copiedMode === 'text' ? (
            <Check className="w-4 h-4 text-[#0F6B50]" />
          ) : (
            <Copy className="w-4 h-4 text-[#0F6B50]" />
          )}
          {copiedMode === 'text'
            ? isEn
              ? 'Full message copied!'
              : 'সম্পূর্ণ মেসেজ ও লিংক কপি হয়েছে!'
            : isEn
              ? 'Copy Full Share Message & Links'
              : 'সম্পূর্ণ মেসেজ ও লিংক কপি করুন'}
        </button>
      </div>
    </div>
  );
}
