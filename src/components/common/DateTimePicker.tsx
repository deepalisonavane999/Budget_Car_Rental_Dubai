import React, { useState, useRef, useEffect } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Clock, X } from 'lucide-react';

interface DateTimePickerProps {
  date: string; // YYYY-MM-DD or ''
  time: string; // HH:mm or ''
  placeholder: string;
  minDate?: string; // YYYY-MM-DD
  minTime?: string; // HH:mm — disables slots <= minTime when selected date === minDate
  align?: 'left' | 'right';
  onChange: (date: string, time: string) => void;
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const TIME_SLOTS: string[] = Array.from({ length: 48 }, (_, i) => {
  const hh = String(Math.floor(i / 2)).padStart(2, '0');
  const mm = i % 2 === 0 ? '00' : '30';
  return `${hh}:${mm}`;
});

const pad2 = (n: number) => String(n).padStart(2, '0');

const toYMD = (y: number, m: number, d: number) => `${y}-${pad2(m + 1)}-${pad2(d)}`;

const formatDisplay = (date: string, time: string): string => {
  if (!date) return '';
  const [y, m, d] = date.split('-').map(Number);
  if (!y || !m || !d) return date;
  const mon = MONTHS[m - 1] || '';
  return `${pad2(d)} ${mon} ${y}${time ? `, ${time}` : ''}`;
};

export const DateTimePicker: React.FC<DateTimePickerProps> = ({
  date,
  time,
  placeholder,
  minDate,
  minTime,
  align = 'left',
  onChange,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const getInitialMonth = () => {
    const refStr = date || minDate;
    if (refStr && /^\d{4}-\d{2}-\d{2}$/.test(refStr)) {
      const [y, m] = refStr.split('-').map(Number);
      return { year: y, month: m - 1 };
    }
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  };

  const [view, setView] = useState(getInitialMonth);

  useEffect(() => {
    if (open) {
      setView(getInitialMonth());
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const firstDayOfMonth = new Date(view.year, view.month, 1).getDay();
  const daysInMonth = new Date(view.year, view.month + 1, 0).getDate();

  const today = new Date();
  const todayStr = toYMD(today.getFullYear(), today.getMonth(), today.getDate());

  const minYearMonth = (() => {
    if (!minDate || !/^\d{4}-\d{2}-\d{2}$/.test(minDate)) return null;
    const [y, m] = minDate.split('-').map(Number);
    return { year: y, month: m - 1 };
  })();

  const canGoPrev =
    !minYearMonth ||
    view.year > minYearMonth.year ||
    (view.year === minYearMonth.year && view.month > minYearMonth.month);

  const prevMonth = () => {
    if (!canGoPrev) return;
    setView((v) => (v.month === 0 ? { year: v.year - 1, month: 11 } : { year: v.year, month: v.month - 1 }));
  };

  const nextMonth = () => {
    setView((v) => (v.month === 11 ? { year: v.year + 1, month: 0 } : { year: v.year, month: v.month + 1 }));
  };

  const isSlotDisabled = (slot: string, targetDate: string): boolean => {
    if (!minDate || !minTime) return false;
    if (targetDate < minDate) return true;
    if (targetDate === minDate) return slot <= minTime;
    return false;
  };

  const getFirstValidTimeForDate = (targetDate: string, preferredTime: string): string => {
    const candidate = preferredTime || '10:00';
    if (!isSlotDisabled(candidate, targetDate)) return candidate;
    const nextSlot = TIME_SLOTS.find((s) => !isSlotDisabled(s, targetDate));
    return nextSlot || candidate;
  };

  const handleSelectDay = (day: number) => {
    const ymd = toYMD(view.year, view.month, day);
    if (minDate && ymd < minDate) return;
    const safeTime = getFirstValidTimeForDate(ymd, time || '10:00');
    onChange(ymd, safeTime);
  };

  const handleSelectTime = (slot: string) => {
    const activeDate = date || minDate || todayStr;
    if (isSlotDisabled(slot, activeDate)) return;
    onChange(activeDate, slot);
    setOpen(false);
  };

  const displayText = formatDisplay(date, time);
  const timeOptions =
    time && !TIME_SLOTS.includes(time) ? [time, ...TIME_SLOTS].sort() : TIME_SLOTS;
  const activeTimeDate = date || minDate || todayStr;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`w-full px-2.5 py-1.5 bg-white border rounded-lg text-xs flex items-center justify-between gap-1.5 transition-all cursor-pointer ${
          open
            ? 'border-blue-500 ring-2 ring-blue-100'
            : 'border-slate-300 hover:border-slate-400'
        }`}
      >
        <div className="flex items-center space-x-1.5 min-w-0">
          <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span
            className={`truncate ${
              displayText ? 'font-semibold text-slate-800' : 'font-normal text-slate-400'
            }`}
          >
            {displayText || placeholder}
          </span>
        </div>
        {date && (
          <span
            role="button"
            tabIndex={0}
            onClick={(e) => {
              e.stopPropagation();
              onChange('', '');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.stopPropagation();
                onChange('', '');
              }
            }}
            className="text-slate-400 hover:text-slate-700 p-0.5 rounded hover:bg-slate-100 shrink-0"
            title="Clear"
          >
            <X className="w-3 h-3" />
          </span>
        )}
      </button>

      {open && (
        <div
          className={`absolute top-full mt-1 z-50 bg-white border border-slate-200 rounded-xl shadow-xl flex overflow-hidden animate-fade-in ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {/* Calendar */}
          <div className="p-3 w-[240px]">
            <div className="flex items-center justify-between mb-2.5">
              <button
                type="button"
                disabled={!canGoPrev}
                onClick={prevMonth}
                className={`p-1.5 rounded-md ${
                  canGoPrev
                    ? 'hover:bg-slate-100 text-slate-600 cursor-pointer'
                    : 'text-slate-300 cursor-not-allowed'
                }`}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-bold text-slate-800">
                {MONTHS[view.month]} {view.year}
              </span>
              <button
                type="button"
                onClick={nextMonth}
                className="p-1.5 rounded-md hover:bg-slate-100 text-slate-600 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center mb-1">
              {WEEKDAYS.map((w) => (
                <span key={w} className="text-[11px] font-semibold text-slate-400 py-0.5">
                  {w}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1 text-center">
              {Array.from({ length: firstDayOfMonth }).map((_, idx) => (
                <span key={`empty-${idx}`} />
              ))}
              {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
                const ymd = toYMD(view.year, view.month, day);
                const isSelected = date === ymd;
                const isToday = todayStr === ymd;
                const isDisabled = Boolean(minDate && ymd < minDate);
                return (
                  <button
                    key={day}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => handleSelectDay(day)}
                    className={`h-7 w-7 mx-auto rounded-md text-xs font-medium transition-colors flex items-center justify-center ${
                      isSelected
                        ? 'bg-blue-600 text-white font-bold'
                        : isDisabled
                        ? 'text-slate-300 cursor-not-allowed'
                        : isToday
                        ? 'bg-blue-50 text-blue-700 font-bold hover:bg-blue-100 cursor-pointer'
                        : 'text-slate-700 hover:bg-slate-100 cursor-pointer'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Medium-Font Time Column */}
          <div className="w-[88px] border-l border-slate-100 flex flex-col">
            <div className="px-2 py-2 border-b border-slate-100 bg-slate-50/70 flex items-center justify-center space-x-1">
              <Clock className="w-3 h-3 text-slate-400" />
              <span className="text-[10px] font-bold text-slate-500 uppercase">Time</span>
            </div>
            <div className="max-h-[232px] overflow-y-auto p-1.5 space-y-0.5">
              {timeOptions.map((slot) => {
                const isSelected = time === slot;
                const slotDisabled = isSlotDisabled(slot, activeTimeDate);
                return (
                  <button
                    key={slot}
                    type="button"
                    disabled={slotDisabled}
                    onClick={() => handleSelectTime(slot)}
                    className={`w-full py-1.5 px-2 rounded-md text-xs font-mono text-center transition-colors ${
                      slotDisabled
                        ? 'text-slate-300 cursor-not-allowed'
                        : isSelected
                        ? 'bg-blue-600 text-white font-bold cursor-pointer'
                        : 'text-slate-700 hover:bg-blue-50 hover:text-blue-700 cursor-pointer'
                    }`}
                  >
                    {slot}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
