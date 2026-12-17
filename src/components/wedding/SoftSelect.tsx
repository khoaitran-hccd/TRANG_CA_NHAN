import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
}

interface SoftSelectProps {
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
}

export const SoftSelect: React.FC<SoftSelectProps> = ({ value, options, onChange }) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const selected = options.find((o) => o.value === value) || options[0];

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full flex items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-left text-sm font-medium transition ${
          open
            ? 'border-[#7c1d2e] bg-white ring-4 ring-[#7c1d2e]/10 text-stone-800'
            : 'border-[#e6cfc2] bg-[#fcf8f5] text-stone-700 hover:bg-[#f8efe9]'
        }`}
      >
        <span className="truncate">{selected?.label}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#7c1d2e] transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 z-30 mt-1.5 overflow-hidden rounded-2xl border border-[#e6cfc2] bg-white p-1.5 shadow-xl shadow-stone-300/40">
          {options.map((opt) => {
            const active = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left text-sm transition ${
                  active
                    ? 'bg-[#f8efe9] text-[#7c1d2e] font-semibold'
                    : 'text-stone-700 hover:bg-[#fcf8f5]'
                }`}
              >
                <span>{opt.label}</span>
                {active && <Check className="h-4 w-4 shrink-0 text-[#7c1d2e]" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
