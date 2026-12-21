import {
  Camera,
  Code2,
  ExternalLink,
  Globe,
  Mail,
  Phone,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useRef } from 'react';
import { APP_NAME_EN } from '../../../data/coachingData';
import type { AppLanguage } from '../../../types';

export const DEVELOPER_INFO = {
  name: 'Mominul Islam Momin',
  identityEn: 'Independent App Developer',
  identityBn: 'স্বাধীন অ্যাপ ডেভেলপার',
  phone: '01331712797',
  email: 'mominkhan404586@gmail.com',
  facebookUrl: 'https://www.facebook.com/share/1APmGNZ7jr/',
  copyrightYear: '2026',
} as const;

interface DeveloperInfoSectionProps {
  language: AppLanguage;
  installedVersion: string;
  installedBuild?: number;
  developerPhotoDataUrl?: string;
  onChangeDeveloperPhoto: (dataUrl: string | undefined) => void;
  onOpenPrivacyPolicy: () => void;
  onToast: (message: string) => void;
}

function readAndResizeDevPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read_error'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('img_error'));
      img.onload = () => {
        const maxSide = 256;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('canvas_error'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/png', 0.92));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function DeveloperInfoSection({
  language,
  installedVersion,
  installedBuild,
  developerPhotoDataUrl,
  onChangeDeveloperPhoto,
  onOpenPrivacyPolicy,
  onToast,
}: DeveloperInfoSectionProps) {
  const isEn = language === 'en';
  const fileRef = useRef<HTMLInputElement>(null);

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!/\.(png|jpe?g)$/i.test(file.name) && !/^image\/(png|jpeg)$/.test(file.type)) {
      onToast(isEn ? 'Please choose a PNG, JPG, or JPEG image.' : 'অনুগ্রহ করে PNG, JPG বা JPEG ছবি নির্বাচন করুন।');
      return;
    }
    try {
      const dataUrl = await readAndResizeDevPhoto(file);
      onChangeDeveloperPhoto(dataUrl);
      onToast(isEn ? 'Developer photo updated.' : 'নির্মাতার ছবি সংরক্ষিত হয়েছে।');
    } catch {
      onToast(isEn ? 'Could not load image.' : 'ছবিটি লোড করা যায়নি।');
    }
  };

  return (
    <section
      className="bg-white rounded-2xl border border-[#DCE6E1] p-4 sm:p-5 space-y-4"
      data-no-i18n="true"
    >
      {/* Header: About App */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#EAF2EE]">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src="./batchfee-logo.png"
            alt={APP_NAME_EN}
            className="w-12 h-12 rounded-2xl object-contain shrink-0 border border-[#DCE6E1] bg-white p-0.5"
          />
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#0F6B50]">
              {isEn ? 'About App' : 'অ্যাপ সম্পর্কে'}
            </p>
            <h2 className="text-base sm:text-lg font-extrabold text-[#11221B] truncate">
              Batch<span className="text-[#F97316]">Fee</span>
            </h2>
            <p className="text-xs text-[#687E76] mt-0.5">
              {isEn ? 'Version' : 'সংস্করণ'}:{' '}
              <span className="font-mono font-bold text-[#11221B]">v{installedVersion}</span>
              {installedBuild ? (
                <span className="font-mono text-[#687E76]">
                  {' '}({isEn ? 'Build' : 'বিল্ড'} {installedBuild})
                </span>
              ) : null}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenPrivacyPolicy}
          className="min-h-[38px] px-3.5 rounded-xl bg-[#E3F2EC] hover:bg-[#D4EAE1] text-[#0B533E] text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
        >
          <ShieldCheck className="w-4 h-4" />
          {isEn ? 'Privacy Policy' : 'গোপনীয়তা নীতি'}
        </button>
      </div>

      {/* Developer Identity Card */}
      <div className="rounded-2xl bg-[#F4F7F5] border border-[#DCE6E1] p-4 space-y-3.5">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F6B50]">
          <Code2 className="w-4 h-4" />
          <span>{isEn ? 'Developer Information' : 'নির্মাতার পরিচিতি'}</span>
        </div>

        <div className="flex items-start gap-3.5">
          {/* Developer Photo / Monogram with Optional Upload */}
          <div className="relative shrink-0">
            {developerPhotoDataUrl ? (
              <img
                src={developerPhotoDataUrl}
                alt={DEVELOPER_INFO.name}
                className="w-16 h-16 rounded-2xl object-cover border-2 border-[#DCE6E1] bg-white"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-[#0F6B50] text-white flex items-center justify-center text-lg font-extrabold tracking-tight border-2 border-[#DCE6E1]">
                MM
              </div>
            )}
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              aria-label={isEn ? 'Upload developer photo' : 'নির্মাতার ছবি যুক্ত করুন'}
              title={isEn ? 'Upload photo / logo' : 'ছবি / লোগো পরিবর্তন'}
              className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-white border border-[#DCE6E1] text-[#0F6B50] hover:bg-[#E3F2EC] flex items-center justify-center shadow-sm cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/jpg"
              onChange={handlePhotoSelect}
              className="hidden"
            />
          </div>

          <div className="min-w-0 flex-1 space-y-0.5">
            <p className="text-[11px] font-semibold text-[#687E76]">
              {isEn ? 'Developed By' : 'অ্যাপ নির্মাতা'}
            </p>
            <h3 className="text-base font-extrabold text-[#11221B] leading-tight">
              {DEVELOPER_INFO.name}
            </h3>
            <p className="text-xs font-bold text-[#0B533E]">
              {isEn ? DEVELOPER_INFO.identityEn : DEVELOPER_INFO.identityBn}
            </p>
            <p className="text-xs text-[#445C53] pt-1 leading-relaxed">
              {isEn
                ? 'BatchFee is developed and maintained by Mominul Islam Momin.'
                : 'BatchFee অ্যাপটি Mominul Islam Momin কর্তৃক তৈরি ও রক্ষণাবেক্ষণ করা হচ্ছে।'}
            </p>
            {developerPhotoDataUrl && (
              <button
                type="button"
                onClick={() => {
                  onChangeDeveloperPhoto(undefined);
                  onToast(isEn ? 'Developer photo removed.' : 'নির্মাতার ছবি মুছে ফেলা হয়েছে।');
                }}
                className="mt-1.5 text-[11px] font-bold text-[#B91C1C] inline-flex items-center gap-1 hover:underline cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                {isEn ? 'Remove Photo' : 'ছবি মুছুন'}
              </button>
            )}
          </div>
        </div>

        {/* Contact Links */}
        <div className="pt-2.5 border-t border-[#DCE6E1] space-y-2">
          <p className="text-[11px] font-bold text-[#445C53]">
            {isEn ? 'Contact' : 'যোগাযোগ'}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <a
              href={`tel:${DEVELOPER_INFO.phone}`}
              className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-[#DCE6E1] hover:border-[#0F6B50] transition-colors text-xs text-[#11221B] min-w-0"
            >
              <Phone className="w-3.5 h-3.5 text-[#0F6B50] shrink-0" />
              <span className="font-mono font-semibold truncate">{DEVELOPER_INFO.phone}</span>
            </a>
            <a
              href={`mailto:${DEVELOPER_INFO.email}`}
              className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-[#DCE6E1] hover:border-[#0F6B50] transition-colors text-xs text-[#11221B] min-w-0"
            >
              <Mail className="w-3.5 h-3.5 text-[#0F6B50] shrink-0" />
              <span className="font-mono font-semibold truncate">{DEVELOPER_INFO.email}</span>
            </a>
            <a
              href={DEVELOPER_INFO.facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white border border-[#DCE6E1] hover:border-[#0F6B50] transition-colors text-xs text-[#11221B] min-w-0"
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <Globe className="w-3.5 h-3.5 text-[#0F6B50] shrink-0" />
                <span className="font-semibold truncate">Facebook</span>
              </span>
              <ExternalLink className="w-3 h-3 text-[#687E76] shrink-0" />
            </a>
          </div>
        </div>
      </div>

      {/* Offline Status & Copyright */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#687E76] pt-1">
        <span className="text-[#0F6B50] font-semibold">
          {isEn
            ? 'Offline-First: All data stays securely on this device.'
            : 'অফলাইন-ফার্স্ট: সকল তথ্য আপনার ডিভাইসেই নিরাপদে সংরক্ষিত থাকে।'}
        </span>
        <span className="font-medium">
          © {DEVELOPER_INFO.copyrightYear} {DEVELOPER_INFO.name} ·{' '}
          {isEn ? 'All Rights Reserved' : 'সর্বস্বত্ব সংরক্ষিত'}
        </span>
      </div>
    </section>
  );
}
