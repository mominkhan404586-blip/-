import { Check, Monitor, Moon, Sun } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { AppLanguage, ThemeMode } from '../../types';

interface ThemeModeToggleProps {
  value: ThemeMode;
  language?: AppLanguage;
  variant?: 'icon' | 'segmented';
  onChange: (mode: ThemeMode) => void;
}

const OPTIONS: Array<{
  id: ThemeMode;
  Icon: typeof Sun;
  labelBn: string;
  labelEn: string;
}> = [
  { id: 'light', Icon: Sun, labelBn: 'লাইট মোড', labelEn: 'Light' },
  { id: 'dark', Icon: Moon, labelBn: 'ডার্ক মোড', labelEn: 'Dark' },
  { id: 'system', Icon: Monitor, labelBn: 'সিস্টেম মোড', labelEn: 'System' },
];

export function ThemeModeToggle({
  value,
  language = 'bn',
  variant = 'icon',
  onChange,
}: ThemeModeToggleProps) {
  const isEn = language === 'en';
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (ev: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(ev.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  if (variant === 'segmented') {
    return (
      <div
        data-no-i18n="true"
        role="group"
        aria-label={isEn ? 'Theme mode' : 'থিম মোড'}
        className="inline-flex items-center rounded-xl bg-[#F4F7F5] border border-[#DCE6E1] p-0.5 shrink-0"
      >
        {OPTIONS.map(({ id, Icon, labelBn, labelEn }) => {
          const active = value === id;
          const label = isEn ? labelEn : labelBn;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChange(id)}
              aria-pressed={active}
              aria-label={label}
              title={label}
              className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                active
                  ? 'bg-[#0F6B50] text-white shadow-xs'
                  : 'text-[#445C53] hover:text-[#11221B]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
            </button>
          );
        })}
      </div>
    );
  }

  const ActiveIcon =
    value === 'dark' ? Moon : value === 'system' ? Monitor : Sun;
  const activeLabel =
    OPTIONS.find((o) => o.id === value)?.[isEn ? 'labelEn' : 'labelBn'] ||
    (isEn ? 'Theme' : 'থিম');

  return (
    <div ref={containerRef} data-no-i18n="true" className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={isEn ? `Theme: ${activeLabel}` : `থিম মোড: ${activeLabel}`}
        title={isEn ? `Theme: ${activeLabel}` : `থিম মোড: ${activeLabel}`}
        className="w-10 h-10 rounded-full bg-white border border-[#DCE6E1] flex items-center justify-center text-[#11221B] hover:bg-[#EAF2EE] transition-colors cursor-pointer"
      >
        <ActiveIcon className="w-4 h-4" />
      </button>

      {open && (
        <div
          role="menu"
          aria-label={isEn ? 'Choose theme mode' : 'থিম মোড নির্বাচন করুন'}
          className="absolute right-0 mt-2 w-40 rounded-2xl bg-white border border-[#DCE6E1] shadow-lg p-1.5 z-50 space-y-0.5"
        >
          {OPTIONS.map(({ id, Icon, labelBn, labelEn }) => {
            const active = value === id;
            const label = isEn ? labelEn : labelBn;
            return (
              <button
                key={id}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => {
                  onChange(id);
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#E3F2EC] text-[#0B533E] font-bold'
                    : 'text-[#445C53] hover:bg-[#F4F7F5]'
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  {label}
                </span>
                {active && <Check className="w-3.5 h-3.5 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
