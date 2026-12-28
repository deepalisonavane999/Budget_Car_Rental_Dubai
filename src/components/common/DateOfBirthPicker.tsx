import React, { useState, useRef, useEffect } from 'react';
import { Calendar, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, X } from 'lucide-react';

interface DateOfBirthPickerProps {
  value: string; // YYYY-MM-DD, '', or 'INVALID'
  onChange: (isoDate: string) => void;
  hasError?: boolean;
  inputRef?: React.RefObject<HTMLInputElement | null>;
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const pad2 = (n: number) => String(n).padStart(2, '0');

const isoToDisplay = (iso: string): string => {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return '';
  return `${m[3]}/${m[2]}/${m[1]}`;
};

const isValidCalendarDate = (year: number, month: number, day: number): boolean => {
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const d = new Date(year, month - 1, day);
  return d.getFullYear() === year && d.getMonth() === month - 1 && d.getDate() === day;
};

type PickerViewMode = 'years' | 'months' | 'days';

export const DateOfBirthPicker: React.FC<DateOfBirthPickerProps> = ({
  value,
  onChange,
  hasError = false,
  inputRef,
}) => {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(() => isoToDisplay(value));
  const containerRef = useRef<HTMLDivElement>(null);

  const now = new Date();
  const maxYear = now.getFullYear() - 18;
  const maxDateStr = `${maxYear}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
  const minYear = now.getFullYear() - 100;
  const maxDecadeStart = Math.floor(maxYear / 10) * 10;
  const minDecadeStart = Math.floor(minYear / 10) * 10;

  const getInitialParts = () => {
    const m = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (m) {
      const y = Number(m[1]);
      return {
        year: y,
        month: Number(m[2]) - 1,
        decadeStart: Math.floor(y / 10) * 10,
        mode: 'days' as PickerViewMode,
      };
    }
    const defaultDecade = Math.min(1990, maxDecadeStart);
    return {
      year: defaultDecade,
      month: 0,
      decadeStart: defaultDecade,
      mode: 'years' as PickerViewMode,
    };
  };

  const [viewMode, setViewMode] = useState<PickerViewMode>('years');
  const [viewYear, setViewYear] = useState<number>(1990);
  const [viewMonth, setViewMonth] = useState<number>(0);
  const [decadeStart, setDecadeStart] = useState<number>(() => Math.min(1990, maxDecadeStart));

  useEffect(() => {
    if (value === 'INVALID') return;
    if (!value) {
      setText('');
      return;
    }
    const formatted = isoToDisplay(value);
    if (formatted) {
      setText(formatted);
    }
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const init = getInitialParts();
    setViewYear(init.year);
    setViewMonth(init.month);
    setDecadeStart(init.decadeStart);
    setViewMode(init.mode);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleTextChange = (raw: string) => {
    const isoPaste = raw.trim().match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
    if (isoPaste) {
      const y = Number(isoPaste[1]);
      const m = Number(isoPaste[2]);
      const d = Number(isoPaste[3]);
      if (isValidCalendarDate(y, m, d)) {
        const formatted = `${pad2(d)}/${pad2(m)}/${y}`;
        setText(formatted);
        onChange(`${y}-${pad2(m)}-${pad2(d)}`);
        return;
      }
    }

    const digits = raw.replace(/\D/g, '').slice(0, 8);
    let formatted = digits;
    if (digits.length > 4) {
      formatted = `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
    } else if (digits.length > 2) {
      formatted = `${digits.slice(0, 2)}/${digits.slice(2)}`;
    }
    setText(formatted);

    if (digits.length === 0) {
      onChange('');
      return;
    }

    if (digits.length === 8) {
      const dd = Number(digits.slice(0, 2));
      const mm = Number(digits.slice(2, 4));
      const yyyy = Number(digits.slice(4, 8));
      if (isValidCalendarDate(yyyy, mm, dd)) {
        onChange(`${yyyy}-${pad2(mm)}-${pad2(dd)}`);
      } else {
        onChange('INVALID');
      }
    } else {
      onChange('INVALID');
    }
  };

  const handleClear = () => {
    setText('');
    onChange('');
    inputRef?.current?.focus();
  };

  const handlePickYear = (y: number) => {
    if (y > maxYear || y < minYear) return;
    setViewYear(y);
    setDecadeStart(Math.floor(y / 10) * 10);
    setViewMode('months');
  };

  const handlePickMonth = (mIdx: number) => {
    if (viewYear === maxYear && mIdx > now.getMonth()) return;
    setViewMonth(mIdx);
    setViewMode('days');
  };

  const handlePickDay = (day: number) => {
    const iso = `${viewYear}-${pad2(viewMonth + 1)}-${pad2(day)}`;
    if (iso > maxDateStr) return;
    setText(`${pad2(day)}/${pad2(viewMonth + 1)}/${viewYear}`);
    onChange(iso);
    setOpen(false);
  };

  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const canPrevDecade = decadeStart > minDecadeStart;
  const canNextDecade = decadeStart < maxDecadeStart;

  const canPrevMonth = viewYear > minYear || (viewYear === minYear && viewMonth > 0);
  const canNextMonth =
    viewYear < maxYear || (viewYear === maxYear && viewMonth < now.getMonth());

  const prevMonth = () => {
    if (!canPrevMonth) return;
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (!canNextMonth) return;
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const prevYear = () => {
    if (viewYear <= minYear) return;
    setViewYear((y) => y - 1);
  };

  const nextYear = () => {
    if (viewYear >= maxYear) return;
    const ny = viewYear + 1;
    setViewYear(ny);
    if (ny === maxYear && viewMonth > now.getMonth()) {
      setViewMonth(now.getMonth());
    }
  };

  // Classic 12-cell decade grid: (decadeStart - 1) .. (decadeStart + 10)
  const decadeCells = Array.from({ length: 12 }, (_, i) => decadeStart - 1 + i);

  const borderCls = hasError
    ? 'border-rose-400 bg-rose-50/20 focus-within:ring-2 focus-within:ring-rose-100 focus-within:border-rose-400'
    : open
    ? 'border-indigo-400 bg-white ring-2 ring-indigo-100'
    : 'border-slate-200/90 bg-white hover:border-indigo-200 focus-within:ring-2 focus-within:ring-indigo-100 focus-within:border-indigo-400';

  return (
    <div ref={containerRef} className="relative">
      <div className={`w-full flex items-center border rounded-xl transition-all ${borderCls}`}>
        <input
          ref={inputRef}
          type="text"
          inputMode="numeric"
          value={text}
          onChange={(e) => handleTextChange(e.target.value)}
          placeholder="DD/MM/YYYY"
          maxLength={10}
          aria-label="Date of Birth (DD/MM/YYYY)"
          className="w-full pl-3 pr-1 py-2 bg-transparent text-xs text-slate-800 font-mono placeholder:font-sans placeholder:text-slate-400 focus:outline-hidden"
        />
        {text && (
          <button
            type="button"
            onClick={handleClear}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-md transition-colors cursor-pointer shrink-0"
            title="Clear date"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className={`px-2.5 py-2 rounded-r-xl transition-colors cursor-pointer shrink-0 flex items-center justify-center ${
            open
              ? 'text-indigo-600'
              : 'text-slate-400 hover:text-indigo-600'
          }`}
          title="Select date"
        >
          <Calendar className="w-3.5 h-3.5" />
        </button>
      </div>

      {open && (
        <div className="absolute top-full left-0 mt-1.5 z-50 w-[264px] bg-white border border-slate-200/90 rounded-2xl shadow-[0_12px_32px_rgba(15,23,42,0.12)] overflow-hidden animate-fade-in">
          {/* DECADE YEAR GRID (e.g. 1990-1999 with muted 1989 & 2000) */}
          {viewMode === 'years' && (
            <div>
              <div className="flex items-center justify-between px-3 py-2.5 border-b border-slate-100">
                <button
                  type="button"
                  disabled={!canPrevDecade}
                  onClick={() => setDecadeStart((s) => Math.max(minDecadeStart, s - 10))}
                  className={`p-1 rounded-lg transition-colors ${
                    canPrevDecade
                      ? 'text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer'
                      : 'text-slate-200 cursor-not-allowed'
                  }`}
                  title="Previous decade"
                >
                  <ChevronsLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-bold text-slate-800 tracking-tight">
                  {decadeStart}-{decadeStart + 9}
                </span>
                <button
                  type="button"
                  disabled={!canNextDecade}
                  onClick={() => setDecadeStart((s) => Math.min(maxDecadeStart, s + 10))}
                  className={`p-1 rounded-lg transition-colors ${
                    canNextDecade
                      ? 'text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer'
                      : 'text-slate-200 cursor-not-allowed'
                  }`}
                  title="Next decade"
                >
                  <ChevronsRight className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-3 gap-y-2 gap-x-1.5 p-3">
                {decadeCells.map((yr) => {
                  const isEdgeYear = yr < decadeStart || yr > decadeStart + 9;
                  const disabled = yr > maxYear || yr < minYear;
                  const isSelected = value.startsWith(`${yr}-`);
                  return (
                    <button
                      key={yr}
                      type="button"
                      disabled={disabled}
                      onClick={() => handlePickYear(yr)}
                      className={`py-2 rounded-lg text-xs transition-colors ${
                        isSelected
                          ? 'bg-indigo-600 text-white font-semibold shadow-2xs'
                          : disabled
                          ? 'text-slate-200 cursor-not-allowed'
                          : isEdgeYear
                          ? 'text-slate-300 hover:bg-slate-100 hover:text-slate-600 cursor-pointer'
                          : 'text-slate-700 font-medium hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer'
                      }`}
                    >
                      {yr}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* MONTH GRID VIEW */}
          {viewMode === 'months' && (
            <div>
              <div className="flex items-center justify-between px-3 py-2.5 border-b border-slate-100">
                <button
                  type="button"
                  disabled={viewYear <= minYear}
                  onClick={prevYear}
                  className={`p-1 rounded-lg transition-colors ${
                    viewYear > minYear
                      ? 'text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer'
                      : 'text-slate-200 cursor-not-allowed'
                  }`}
                  title="Previous year"
                >
                  <ChevronsLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDecadeStart(Math.floor(viewYear / 10) * 10);
                    setViewMode('years');
                  }}
                  className="px-2 py-0.5 rounded-lg text-xs font-bold text-slate-800 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                >
                  {viewYear}
                </button>
                <button
                  type="button"
                  disabled={viewYear >= maxYear}
                  onClick={nextYear}
                  className={`p-1 rounded-lg transition-colors ${
                    viewYear < maxYear
                      ? 'text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer'
                      : 'text-slate-200 cursor-not-allowed'
                  }`}
                  title="Next year"
                >
                  <ChevronsRight className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-3 gap-y-2 gap-x-1.5 p-3">
                {MONTHS.map((mLabel, idx) => {
                  const disabled = viewYear === maxYear && idx > now.getMonth();
                  const isSelected = value.startsWith(`${viewYear}-${pad2(idx + 1)}-`);
                  return (
                    <button
                      key={mLabel}
                      type="button"
                      disabled={disabled}
                      onClick={() => handlePickMonth(idx)}
                      className={`py-2 rounded-lg text-xs transition-colors ${
                        isSelected
                          ? 'bg-indigo-600 text-white font-semibold shadow-2xs'
                          : disabled
                          ? 'text-slate-200 cursor-not-allowed'
                          : 'text-slate-700 font-medium hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer'
                      }`}
                    >
                      {mLabel}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* DAY GRID VIEW */}
          {viewMode === 'days' && (
            <div>
              <div className="flex items-center justify-between px-2.5 py-2.5 border-b border-slate-100">
                <div className="flex items-center">
                  <button
                    type="button"
                    disabled={viewYear <= minYear}
                    onClick={prevYear}
                    className={`p-1 rounded-lg transition-colors ${
                      viewYear > minYear
                        ? 'text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer'
                        : 'text-slate-200 cursor-not-allowed'
                    }`}
                    title="Previous year"
                  >
                    <ChevronsLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={!canPrevMonth}
                    onClick={prevMonth}
                    className={`p-1 rounded-lg transition-colors ${
                      canPrevMonth
                        ? 'text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer'
                        : 'text-slate-200 cursor-not-allowed'
                    }`}
                    title="Previous month"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center space-x-1">
                  <button
                    type="button"
                    onClick={() => setViewMode('months')}
                    className="px-1.5 py-0.5 rounded-md text-xs font-bold text-slate-800 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                  >
                    {MONTHS[viewMonth]}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDecadeStart(Math.floor(viewYear / 10) * 10);
                      setViewMode('years');
                    }}
                    className="px-1.5 py-0.5 rounded-md text-xs font-bold text-slate-800 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                  >
                    {viewYear}
                  </button>
                </div>

                <div className="flex items-center">
                  <button
                    type="button"
                    disabled={!canNextMonth}
                    onClick={nextMonth}
                    className={`p-1 rounded-lg transition-colors ${
                      canNextMonth
                        ? 'text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer'
                        : 'text-slate-200 cursor-not-allowed'
                    }`}
                    title="Next month"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={viewYear >= maxYear}
                    onClick={nextYear}
                    className={`p-1 rounded-lg transition-colors ${
                      viewYear < maxYear
                        ? 'text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer'
                        : 'text-slate-200 cursor-not-allowed'
                    }`}
                    title="Next year"
                  >
                    <ChevronsRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="p-2.5">
                <div className="grid grid-cols-7 gap-1 text-center mb-1">
                  {WEEKDAYS.map((w) => (
                    <span key={w} className="text-[10px] font-semibold text-slate-400 py-0.5">
                      {w}
                    </span>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-1 text-center">
                  {Array.from({ length: firstDayOfMonth }).map((_, idx) => (
                    <span key={`empty-${idx}`} />
                  ))}
                  {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
                    const iso = `${viewYear}-${pad2(viewMonth + 1)}-${pad2(day)}`;
                    const isSelected = value === iso;
                    const isDisabled = iso > maxDateStr;
                    return (
                      <button
                        key={day}
                        type="button"
                        disabled={isDisabled}
                        onClick={() => handlePickDay(day)}
                        className={`h-7 w-7 mx-auto rounded-lg text-xs font-medium transition-colors flex items-center justify-center ${
                          isSelected
                            ? 'bg-indigo-600 text-white font-semibold shadow-2xs'
                            : isDisabled
                            ? 'text-slate-200 cursor-not-allowed'
                            : 'text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer'
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
