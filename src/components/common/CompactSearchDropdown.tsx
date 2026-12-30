import React, { useState, useRef, useEffect, useMemo } from 'react';
import { ChevronDown, Search, Check } from 'lucide-react';
import { useDebounce } from '../../hooks/useDebounce';

export interface DropdownOption {
  value: string;
  label: string;
  sublabel?: string;
}

interface CompactSearchDropdownProps {
  value: string;
  placeholder: string;
  searchPlaceholder?: string;
  options: DropdownOption[];
  onChange: (value: string) => void;
  triggerClassName?: string;
  allowClear?: boolean;
}

export const CompactSearchDropdown: React.FC<CompactSearchDropdownProps> = ({
  value,
  placeholder,
  searchPlaceholder = 'Search...',
  options,
  onChange,
  triggerClassName,
  allowClear = true,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setQuery('');
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [isOpen]);

  const debouncedQuery = useDebounce(query, 150);
  const selectedOpt = useMemo(
    () => options.find((o) => o.value === value),
    [options, value]
  );
  const filtered = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        (o.sublabel && o.sublabel.toLowerCase().includes(q))
    );
  }, [options, debouncedQuery]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        className={
          triggerClassName ||
          `w-full px-2.5 py-1.5 bg-white border rounded-xl text-[11px] flex items-center justify-between gap-1.5 text-left transition-all cursor-pointer focus:outline-hidden ${
            isOpen
              ? 'border-indigo-400 ring-2 ring-indigo-100'
              : 'border-indigo-200/80 hover:border-indigo-300'
          }`
        }
      >
        <span
          className={`truncate ${
            selectedOpt ? 'text-slate-800 font-medium' : 'text-slate-400 font-normal'
          }`}
        >
          {selectedOpt ? selectedOpt.label : placeholder}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-indigo-400 shrink-0 transition-transform duration-150 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-indigo-100/90 rounded-xl shadow-[0_12px_32px_rgba(79,70,229,0.16)] z-50 overflow-hidden animate-fade-in">
          {options.length > 6 && (
            <div className="p-1.5 border-b border-indigo-50 bg-indigo-50/35 flex items-center space-x-1.5">
              <Search className="w-3 h-3 text-indigo-400 shrink-0 ml-1" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full px-1 py-0.5 text-[11px] bg-transparent text-slate-800 placeholder:text-slate-400 outline-none focus:outline-none focus:ring-0 border-0"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="text-[10px] text-slate-400 hover:text-slate-600 px-1 cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          )}

          <div className="max-h-80 overflow-y-auto divide-y divide-indigo-50/70 text-[11px]">
            {allowClear && !query.trim() && (
              <button
                type="button"
                onClick={() => {
                  onChange('');
                  setIsOpen(false);
                  setQuery('');
                }}
                className={`w-full px-3 py-1.5 text-left transition-colors cursor-pointer ${
                  !value
                    ? 'bg-indigo-50/80 text-indigo-700 font-semibold'
                    : 'text-slate-400 hover:bg-indigo-50/40'
                }`}
              >
                {placeholder}
              </button>
            )}
            {filtered.length > 0 ? (
              filtered.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      setIsOpen(false);
                      setQuery('');
                    }}
                    className={`w-full px-3 py-1.5 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-50 text-indigo-700 font-semibold'
                        : 'text-slate-700 hover:bg-indigo-50/50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate">{opt.label}</div>
                      {opt.sublabel && (
                        <div className="text-[9px] text-slate-400 truncate">{opt.sublabel}</div>
                      )}
                    </div>
                    {isSelected && <Check className="w-3 h-3 text-indigo-600 shrink-0" />}
                  </button>
                );
              })
            ) : (
              <div className="px-3 py-2.5 text-center text-[11px] text-slate-400">
                No matches found
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
