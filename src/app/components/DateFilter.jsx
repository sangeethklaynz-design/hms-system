import { useMemo, useRef, useState } from "react";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from "lucide-react";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function parseIso(iso) {
  if (!iso) return null;
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

function toIso(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDisplay(iso) {
  if (!iso) return "mm / dd / yyyy";
  const [y, m, d] = iso.split("-");
  return `${m} / ${d} / ${y}`;
}

function sameDay(a, b) {
  return (
    a &&
    b &&
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/**
 * Shared themed date picker (never use native type="date").
 * @param {"filter"|"field"} variant — filter: compact toolbar control; field: full-width form input
 */
export function DateFilter({
  value,
  onChange,
  className = "",
  variant = "filter",
  placeholder = "mm / dd / yyyy",
  popoverAlign = "end",
}) {
  const POPOVER_WIDTH = 260;
  const selected = parseIso(value);
  const isField = variant === "field";
  const triggerRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [popoverPos, setPopoverPos] = useState({ top: 0, left: 0 });
  const [viewMonth, setViewMonth] = useState(() => {
    const base = selected || new Date();
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });

  const today = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);

  const days = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const firstDow = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrev = new Date(year, month, 0).getDate();

    const cells = [];
    for (let i = firstDow - 1; i >= 0; i -= 1) {
      cells.push({ date: new Date(year, month - 1, daysInPrev - i), outside: true });
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      cells.push({ date: new Date(year, month, d), outside: false });
    }
    let next = 1;
    while (cells.length % 7 !== 0) {
      cells.push({ date: new Date(year, month + 1, next), outside: true });
      next += 1;
    }
    return cells;
  }, [viewMonth]);

  const openPicker = () => {
    const base = selected || new Date();
    setViewMonth(new Date(base.getFullYear(), base.getMonth(), 1));
    if (isField && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      const margin = 8;
      let left =
        popoverAlign === "start" ? rect.left : rect.right - POPOVER_WIDTH;
      left = Math.max(margin, Math.min(left, window.innerWidth - POPOVER_WIDTH - margin));
      setPopoverPos({ top: rect.bottom + 6, left });
    }
    setOpen(true);
  };

  const selectDay = (date) => {
    onChange(toIso(date));
    setOpen(false);
  };

  const clear = () => {
    onChange("");
    setOpen(false);
  };

  const triggerClass = isField
    ? `flex w-full items-center gap-2 text-xs border rounded-xl pl-4 pr-3 py-2.5 outline-none font-sans transition-colors cursor-pointer ${
        open
          ? "bg-white border-purple-500 text-gray-800"
          : value
            ? "bg-gray-50 border-gray-200 text-gray-800 hover:bg-white"
            : "bg-gray-50 border-gray-200 text-gray-400 hover:bg-white"
      }`
    : `flex items-center gap-2 text-[10px] border rounded-xl pl-3 pr-2.5 py-2 outline-none font-semibold shadow-sm transition-all cursor-pointer min-w-[9.5rem] ${
        open || value
          ? "bg-white border-amber-400 text-gray-700"
          : "bg-gray-50 border-gray-200 text-gray-500 hover:bg-gray-100/50"
      }`;

  return (
    <div className={`relative ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => (open ? setOpen(false) : openPicker())}
        className={triggerClass}
      >
        <span
          className={`flex-1 text-left tracking-wide ${
            value ? (isField ? "text-gray-800" : "text-gray-700") : "text-gray-400"
          }`}
        >
          {value ? formatDisplay(value) : placeholder}
        </span>
        {value ? (
          <span
            role="button"
            tabIndex={0}
            onClick={(e) => {
              e.stopPropagation();
              clear();
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                e.stopPropagation();
                clear();
              }
            }}
            className="text-gray-400 hover:text-gray-600 p-0.5 rounded-md"
            aria-label="Clear date"
          >
            <X size={isField ? 14 : 11} />
          </span>
        ) : (
          <CalendarIcon size={isField ? 14 : 12} className="text-gray-400 shrink-0" />
        )}
      </button>

      {open && (
        <>
          <div
            className={`fixed inset-0 ${isField ? "z-[70]" : "z-40"}`}
            onClick={() => setOpen(false)}
          />
          <div
            className={`${
              isField ? "fixed" : "absolute top-[calc(100%+6px)]"
            } z-[80] w-[260px] bg-white border border-gray-100 rounded-2xl shadow-xl p-3.5 animate-slide-up ${
              isField ? "" : popoverAlign === "start" ? "left-0" : "right-0"
            }`}
            style={isField ? { top: popoverPos.top, left: popoverPos.left } : undefined}
          >
            <div className="flex items-center justify-between mb-3">
              <button
                type="button"
                onClick={() =>
                  setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() - 1, 1))
                }
                className="w-7 h-7 flex items-center justify-center rounded-xl text-gray-500 hover:bg-gray-50 hover:text-gray-800 transition-all cursor-pointer"
                aria-label="Previous month"
              >
                <ChevronLeft size={14} />
              </button>
              <p className="text-xs font-bold text-gray-800 tracking-tight">
                {MONTHS[viewMonth.getMonth()]} {viewMonth.getFullYear()}
              </p>
              <button
                type="button"
                onClick={() =>
                  setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 1))
                }
                className="w-7 h-7 flex items-center justify-center rounded-xl text-gray-500 hover:bg-gray-50 hover:text-gray-800 transition-all cursor-pointer"
                aria-label="Next month"
              >
                <ChevronRight size={14} />
              </button>
            </div>

            <div className="grid grid-cols-7 mb-1.5">
              {WEEKDAYS.map((day) => (
                <div
                  key={day}
                  className="h-7 flex items-center justify-center text-[9px] font-bold uppercase tracking-wider text-gray-400"
                >
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-0.5">
              {days.map(({ date, outside }) => {
                const isSelected = sameDay(date, selected);
                const isToday = sameDay(date, today);
                return (
                  <button
                    key={toIso(date)}
                    type="button"
                    onClick={() => selectDay(date)}
                    className={`h-8 w-full rounded-xl text-[11px] font-semibold transition-all cursor-pointer ${
                      isSelected
                        ? "bg-purple-600 text-white shadow-md shadow-purple-600/20"
                        : isToday
                          ? "bg-purple-50 text-purple-700 border border-purple-200"
                          : outside
                            ? "text-gray-300 hover:bg-gray-50 hover:text-gray-500"
                            : "text-gray-700 hover:bg-gray-50"
                    }`}
                  >
                    {date.getDate()}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 pt-2.5 border-t border-gray-100 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={clear}
                className="text-[10px] font-bold text-gray-400 hover:text-gray-600 px-2 py-1.5 rounded-xl hover:bg-gray-50 transition-all cursor-pointer"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => selectDay(today)}
                className="text-[10px] font-bold text-purple-600 hover:text-purple-700 px-2.5 py-1.5 rounded-xl bg-purple-50/70 hover:bg-purple-50 transition-all cursor-pointer"
              >
                Today
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
