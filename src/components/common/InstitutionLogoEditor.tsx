import { Camera, ImagePlus, Move, RotateCcw, Trash2, ZoomIn } from 'lucide-react';
import { useRef, useState } from 'react';
import type { AppLanguage, LogoShape, LogoTransform } from '../../types';
import { InstitutionLogo } from './InstitutionLogo';

interface InstitutionLogoEditorProps {
  language: AppLanguage;
  logoDataUrl?: string;
  logoShape?: LogoShape;
  logoTransform?: LogoTransform;
  onChange: (patch: {
    logoDataUrl?: string;
    logoShape?: LogoShape;
    logoTransform?: LogoTransform;
  }) => void;
  onNotify?: (msg: string) => void;
  compact?: boolean;
}

const DEFAULT_TRANSFORM: LogoTransform = { x: 0, y: 0, scale: 1 };

const SHAPE_OPTIONS: {
  id: LogoShape;
  labelEn: string;
  labelBn: string;
}[] = [
  { id: 'circle', labelEn: 'Circular', labelBn: 'গোল আকৃতি' },
  { id: 'square', labelEn: 'Square', labelBn: 'বর্গাকার' },
  { id: 'rounded', labelEn: 'Rounded Square', labelBn: 'গোলাকার কোণ' },
  { id: 'rectangle', labelEn: 'Rectangle', labelBn: 'আয়তাকার' },
  { id: 'original', labelEn: 'Original Shape', labelBn: 'মূল আকৃতি' },
];

/**
 * Resizes ultra-large images proportionally without cropping or losing PNG transparency.
 */
function readLogoPreservingAspect(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read_failed'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('decode_failed'));
      img.onload = () => {
        const maxSide = 512;
        const ratio = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * ratio));
        const h = Math.max(1, Math.round(img.height * ratio));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('canvas_failed'));
          return;
        }
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        // Always output PNG so transparent PNG backgrounds remain preserved
        resolve(canvas.toDataURL('image/png'));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function InstitutionLogoEditor({
  language,
  logoDataUrl,
  logoShape = 'rounded',
  logoTransform,
  onChange,
  onNotify,
  compact = false,
}: InstitutionLogoEditorProps) {
  const isEn = language === 'en';
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  const [adjustOpen, setAdjustOpen] = useState(false);

  const transform: LogoTransform = logoTransform || DEFAULT_TRANSFORM;

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setError('');
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const validMime = /^image\/(png|jpeg|jpg)$/i.test(file.type);
    const validExt = /\.(png|jpe?g)$/i.test(file.name);
    if (!validMime && !validExt) {
      setError(
        isEn
          ? 'Unsupported format. Please upload a PNG, JPG, or JPEG image.'
          : 'অসমর্থিত ফরম্যাট। অনুগ্রহ করে PNG, JPG বা JPEG ছবি আপলোড করুন।'
      );
      return;
    }

    try {
      const dataUrl = await readLogoPreservingAspect(file);
      onChange({
        logoDataUrl: dataUrl,
        logoShape,
        logoTransform: DEFAULT_TRANSFORM,
      });
      setAdjustOpen(true);
      onNotify?.(
        isEn
          ? 'Institution logo uploaded successfully.'
          : 'প্রতিষ্ঠানের লোগো সফলভাবে আপলোড হয়েছে।'
      );
    } catch {
      setError(
        isEn
          ? 'Could not process this image. Please try another PNG/JPG file.'
          : 'ছবিটি প্রসেস করা যায়নি। অনুগ্রহ করে অন্য একটি PNG/JPG ফাইল দিন।'
      );
    }
  };

  const handleRemove = () => {
    setError('');
    setAdjustOpen(false);
    onChange({
      logoDataUrl: undefined,
      logoShape: 'rounded',
      logoTransform: DEFAULT_TRANSFORM,
    });
    onNotify?.(isEn ? 'Institution logo removed.' : 'প্রতিষ্ঠানের লোগো মুছে ফেলা হয়েছে।');
  };

  return (
    <div
      className={`rounded-2xl bg-[#F4F7F5] border border-[#DCE6E1] ${
        compact ? 'p-3 space-y-3' : 'p-4 space-y-3.5'
      }`}
      data-no-i18n="true"
    >
      {/* Hidden Gallery & Camera Inputs */}
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/png,image/jpeg,image/jpg"
        onChange={handleFile}
        className="hidden"
        aria-label={isEn ? 'Choose logo from gallery' : 'গ্যালারি থেকে লোগো নির্বাচন'}
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/png,image/jpeg,image/jpg"
        capture="environment"
        onChange={handleFile}
        className="hidden"
        aria-label={isEn ? 'Take logo photo with camera' : 'ক্যামেরা দিয়ে লোগো তুলুন'}
      />

      {/* Top Row: Live Preview + Upload/Camera/Change/Remove Controls */}
      <div className="flex flex-wrap items-center gap-3.5">
        {logoDataUrl ? (
          <InstitutionLogo
            src={logoDataUrl}
            alt={isEn ? 'Institution Logo Preview' : 'প্রতিষ্ঠানের লোগো প্রিভিউ'}
            shape={logoShape}
            transform={transform}
            size={compact ? 'lg' : 'xl'}
            className="shadow-sm ring-1 ring-[#0F6B50]/20 bg-[#EDF2F8] dark:bg-[#1A2C4A]"
          />
        ) : (
          <div
            className={`${
              compact ? 'w-14 h-14' : 'w-20 h-20'
            } rounded-2xl bg-[#E3F2EC] border border-dashed border-[#0F6B50]/45 text-[#0B533E] flex items-center justify-center shrink-0`}
          >
            <ImagePlus className={compact ? 'w-6 h-6' : 'w-8 h-8'} />
          </div>
        )}

        <div className="flex-1 min-w-[180px] space-y-1.5">
          <p className="text-xs sm:text-sm font-bold text-[#11221B]">
            {isEn ? 'Institution Logo (Optional · Offline)' : 'প্রতিষ্ঠানের লোগো (ঐচ্ছিক · অফলাইন)'}
          </p>
          <p className="text-[11px] text-[#687E76] leading-snug">
            {isEn
              ? 'PNG, JPG, JPEG supported (transparent PNG preserved). Saved locally without permanent cropping.'
              : 'PNG, JPG ও JPEG সমর্থিত (স্বচ্ছ PNG সংরক্ষিত থাকবে)। মূল ছবি নষ্ট না করেই আকৃতি পরিবর্তন করা যায়।'}
          </p>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => galleryInputRef.current?.click()}
              className="min-h-[34px] px-3 rounded-xl bg-[#0F6B50] hover:bg-[#0B533E] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ImagePlus className="w-3.5 h-3.5" />
              {logoDataUrl
                ? isEn
                  ? 'Change Logo'
                  : 'লোগো পরিবর্তন'
                : isEn
                  ? 'Upload from Gallery'
                  : 'গ্যালারি থেকে নিন'}
            </button>
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              className="min-h-[34px] px-3 rounded-xl bg-white border border-[#DCE6E1] hover:bg-[#EAF2EE] text-[#11221B] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5 text-[#0F6B50]" />
              {isEn ? 'Camera' : 'ক্যামেরা'}
            </button>
            {logoDataUrl && (
              <>
                <button
                  type="button"
                  onClick={() => setAdjustOpen((v) => !v)}
                  className="min-h-[34px] px-3 rounded-xl bg-[#E3F2EC] hover:bg-[#D4EAE1] text-[#0B533E] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Move className="w-3.5 h-3.5" />
                  {isEn ? 'Adjust' : 'সমন্বয় করুন'}
                </button>
                <button
                  type="button"
                  onClick={handleRemove}
                  className="min-h-[34px] px-3 rounded-xl bg-[#FEECEC] hover:bg-[#FBD6D6] text-[#B91C1C] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {isEn ? 'Remove' : 'মুছুন'}
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {error && (
        <p className="text-xs font-semibold text-[#B91C1C] bg-[#FEECEC] border border-[#F5C6C6] rounded-xl px-3 py-2">
          {error}
        </p>
      )}

      {/* 5 Non-Destructive Display Format Previews */}
      {logoDataUrl && (
        <div className="space-y-2 pt-2 border-t border-[#DCE6E1]">
          <p className="text-[11px] font-bold text-[#445C53]">
            {isEn
              ? 'Logo Display Format (non-destructive mask — original image preserved)'
              : 'লোগোর প্রদর্শন আকৃতি (মূল ছবি অক্ষুণ্ণ রেখে শুধু মাস্ক পরিবর্তন হয়)'}
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {SHAPE_OPTIONS.map((opt) => {
              const active = logoShape === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChange({ logoDataUrl, logoShape: opt.id, logoTransform: transform })}
                  aria-pressed={active}
                  className={`p-2 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#E3F2EC] border-[#0F6B50] text-[#0B533E]'
                      : 'bg-white border-[#DCE6E1] text-[#445C53] hover:bg-[#EAF2EE]'
                  }`}
                >
                  <InstitutionLogo
                    src={logoDataUrl}
                    alt={isEn ? opt.labelEn : opt.labelBn}
                    shape={opt.id}
                    transform={transform}
                    size={opt.id === 'rectangle' ? 'sm' : 'sm'}
                  />
                  <span className="text-[10px] font-bold leading-tight text-center">
                    {isEn ? opt.labelEn : opt.labelBn}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Non-Destructive Zoom & Reposition Controls */}
      {logoDataUrl && adjustOpen && (
        <div className="rounded-xl bg-white border border-[#DCE6E1] p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-[#11221B] inline-flex items-center gap-1.5">
              <ZoomIn className="w-3.5 h-3.5 text-[#0F6B50]" />
              {isEn ? 'Zoom & Reposition (Non-Destructive)' : 'জুম ও অবস্থান পরিবর্তন'}
            </p>
            <button
              type="button"
              onClick={() =>
                onChange({ logoDataUrl, logoShape, logoTransform: DEFAULT_TRANSFORM })
              }
              className="text-[11px] font-bold text-[#0F6B50] inline-flex items-center gap-1 hover:underline cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              {isEn ? 'Reset' : 'রিসেট'}
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[11px] text-[#445C53]">
            <label className="space-y-1">
              <span className="flex justify-between font-semibold">
                <span>{isEn ? 'Zoom' : 'জুম'}</span>
                <span className="font-mono">{transform.scale.toFixed(2)}×</span>
              </span>
              <input
                type="range"
                min={1}
                max={2.5}
                step={0.05}
                value={transform.scale}
                onChange={(e) =>
                  onChange({
                    logoDataUrl,
                    logoShape,
                    logoTransform: { ...transform, scale: Number(e.target.value) },
                  })
                }
                className="w-full accent-[#0F6B50] cursor-pointer"
              />
            </label>
            <label className="space-y-1">
              <span className="flex justify-between font-semibold">
                <span>{isEn ? 'Horizontal' : 'ডানে-বামে'}</span>
                <span className="font-mono">{Math.round(transform.x)}%</span>
              </span>
              <input
                type="range"
                min={-40}
                max={40}
                step={1}
                value={transform.x}
                onChange={(e) =>
                  onChange({
                    logoDataUrl,
                    logoShape,
                    logoTransform: { ...transform, x: Number(e.target.value) },
                  })
                }
                className="w-full accent-[#0F6B50] cursor-pointer"
              />
            </label>
            <label className="space-y-1">
              <span className="flex justify-between font-semibold">
                <span>{isEn ? 'Vertical' : 'উপরে-নিচে'}</span>
                <span className="font-mono">{Math.round(transform.y)}%</span>
              </span>
              <input
                type="range"
                min={-40}
                max={40}
                step={1}
                value={transform.y}
                onChange={(e) =>
                  onChange({
                    logoDataUrl,
                    logoShape,
                    logoTransform: { ...transform, y: Number(e.target.value) },
                  })
                }
                className="w-full accent-[#0F6B50] cursor-pointer"
              />
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
