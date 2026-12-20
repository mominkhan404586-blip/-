import React from 'react';
import { RotateCcw } from 'lucide-react';

interface PatternLockGridProps {
  value: number[];
  onChange: (next: number[]) => void;
  disabled?: boolean;
  label?: string;
}

const NODE_COORDS: Record<number, { x: number; y: number }> = {
  1: { x: 40, y: 40 },
  2: { x: 120, y: 40 },
  3: { x: 200, y: 40 },
  4: { x: 40, y: 120 },
  5: { x: 120, y: 120 },
  6: { x: 200, y: 120 },
  7: { x: 40, y: 200 },
  8: { x: 120, y: 200 },
  9: { x: 200, y: 200 },
};

export const PatternLockGrid: React.FC<PatternLockGridProps> = ({
  value,
  onChange,
  disabled = false,
  label = 'কমপক্ষে ৪টি বিন্দু নির্বাচন করুন',
}) => {
  const handleToggle = (node: number) => {
    if (disabled) return;
    if (value.includes(node)) return;
    onChange([...value, node]);
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative h-[240px] w-[240px] rounded-2xl border border-[#DCE6E1] bg-[#F8FAF9]">
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full"
          viewBox="0 0 240 240"
          aria-hidden="true"
        >
          {value.map((node, idx) => {
            if (idx === 0) return null;
            const prev = NODE_COORDS[value[idx - 1]];
            const curr = NODE_COORDS[node];
            return (
              <line
                key={`${value[idx - 1]}-${node}`}
                x1={prev.x}
                y1={prev.y}
                x2={curr.x}
                y2={curr.y}
                stroke="#0F6B50"
                strokeWidth={5}
                strokeLinecap="round"
              />
            );
          })}
        </svg>
        <div className="grid h-full w-full grid-cols-3 grid-rows-3">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((node) => {
            const order = value.indexOf(node);
            const active = order >= 0;
            return (
              <button
                key={node}
                type="button"
                disabled={disabled}
                onClick={() => handleToggle(node)}
                aria-label={`প্যাটার্ন বিন্দু ${node}`}
                aria-pressed={active}
                className="flex items-center justify-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6B50] disabled:opacity-50"
              >
                <span
                  className={`flex h-11 w-11 items-center justify-center rounded-full border-2 text-xs font-extrabold transition ${
                    active
                      ? 'border-[#0F6B50] bg-[#0F6B50] text-white shadow-sm'
                      : 'border-[#DCE6E1] bg-white text-[#687E76] hover:border-[#0F6B50]'
                  }`}
                >
                  {active ? order + 1 : '•'}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="flex w-full max-w-[240px] items-center justify-between text-xs text-[#687E76]">
        <span>{value.length > 0 ? `নির্বাচিত: ${value.length}টি বিন্দু` : label}</span>
        {value.length > 0 && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChange([])}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-bold text-[#B91C1C] hover:bg-[#FBEAE8]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            মুছুন
          </button>
        )}
      </div>
    </div>
  );
};
