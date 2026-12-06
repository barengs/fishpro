import { useCallback, useState } from "react";
import { createPortal } from "react-dom";
import { Calendar, ChevronDown, ChevronLeft, ChevronRight, X } from "lucide-react";
import { useFloatingPopover } from "./useFloatingPopover";

export interface DateRangeValue {
  startDate: string;
  endDate: string;
}

export interface DateRangeDropdownProps {
  id: string;
  startDate: string;
  endDate: string;
  onChange: (next: DateRangeValue) => void;
  ariaLabel?: string;
  placeholder?: string;
  className?: string;
}

const MONTH_NAMES_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const SHORT_MONTHS_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agt",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

const WEEKDAYS_ID = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

function toIsoDate(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function parseIsoParts(iso: string): { year: number; month: number; day: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!m) return null;
  return {
    year: Number(m[1]),
    month: Number(m[2]) - 1,
    day: Number(m[3]),
  };
}

function formatShortId(iso: string, includeYear = true): string {
  const p = parseIsoParts(iso);
  if (!p) return iso;
  const mon = SHORT_MONTHS_ID[p.month] || "";
  return includeYear ? `${p.day} ${mon} ${p.year}` : `${p.day} ${mon}`;
}

function formatRangeSummary(
  startDate: string,
  endDate: string,
  placeholder: string,
): string {
  if (!startDate && !endDate) return placeholder;
  if (startDate && !endDate) return formatShortId(startDate, true);
  if (!startDate && endDate) return `s.d. ${formatShortId(endDate, true)}`;
  if (startDate === endDate) return formatShortId(startDate, true);

  const s = parseIsoParts(startDate);
  const e = parseIsoParts(endDate);
  if (s && e && s.year === e.year) {
    return `${formatShortId(startDate, false)} – ${formatShortId(endDate, true)}`;
  }
  return `${formatShortId(startDate, true)} – ${formatShortId(endDate, true)}`;
}

function buildCalendarDays(year: number, month: number): Array<{ iso: string; day: number; inMonth: boolean }> {
  const firstOfMonth = new Date(year, month, 1);
  // Monday = 0 ... Sunday = 6
  const startOffset = (firstOfMonth.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();

  const cells: Array<{ iso: string; day: number; inMonth: boolean }> = [];

  for (let i = startOffset - 1; i >= 0; i--) {
    const dayNum = prevMonthDays - i;
    cells.push({
      iso: toIsoDate(new Date(year, month - 1, dayNum)),
      day: dayNum,
      inMonth: false,
    });
  }

  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({
      iso: toIsoDate(new Date(year, month, d)),
      day: d,
      inMonth: true,
    });
  }

  const remainder = cells.length % 7;
  if (remainder > 0) {
    const needed = 7 - remainder;
    for (let d = 1; d <= needed; d++) {
      cells.push({
        iso: toIsoDate(new Date(year, month + 1, d)),
        day: d,
        inMonth: false,
      });
    }
  }

  return cells;
}

/**
 * Custom floating date-range dropdown filter with quick presets and interactive calendar popover.
 */
export function DateRangeDropdown({
  id,
  startDate,
  endDate,
  onChange,
  ariaLabel = "Filter rentang tanggal",
  placeholder = "Semua Tanggal",
  className = "",
}: DateRangeDropdownProps) {
  const today = new Date();
  const todayIso = toIsoDate(today);
  const anchorParts = parseIsoParts(startDate) ?? parseIsoParts(endDate);

  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(
    () => anchorParts?.year ?? today.getFullYear(),
  );
  const [viewMonth, setViewMonth] = useState(
    () => anchorParts?.month ?? today.getMonth(),
  );

  const handleClose = useCallback(() => setOpen(false), []);

  const { triggerRef, popoverRef, popoverStyle } = useFloatingPopover({
    open,
    onClose: handleClose,
    minWidth: 312,
    desiredHeight: 392,
  });

  const hasSelection = Boolean(startDate || endDate);
  const summaryLabel = formatRangeSummary(startDate, endDate, placeholder);
  const cells = buildCalendarDays(viewYear, viewMonth);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const jumpToIso = (iso: string) => {
    const p = parseIsoParts(iso);
    if (p) {
      setViewYear(p.year);
      setViewMonth(p.month);
    }
  };

  const handleToggle = () => {
    setOpen((prev) => {
      const next = !prev;
      if (next && (startDate || endDate)) {
        jumpToIso(startDate || endDate);
      }
      return next;
    });
  };

  const handleDayClick = (iso: string) => {
    // 1st pick or resetting completed range -> select single day/start of new range
    if (!startDate || (startDate && endDate)) {
      onChange({ startDate: iso, endDate: "" });
      return;
    }

    // Clicking the same date again keeps it as an explicit 1-day range and closes
    if (iso === startDate) {
      onChange({ startDate: iso, endDate: iso });
      setOpen(false);
      return;
    }

    if (iso < startDate) {
      onChange({ startDate: iso, endDate: startDate });
    } else {
      onChange({ startDate, endDate: iso });
    }
    setOpen(false);
  };

  const applyPreset = (preset: "all" | "today" | "7d" | "30d" | "month") => {
    const now = new Date();
    const end = toIsoDate(now);
    if (preset === "all") {
      onChange({ startDate: "", endDate: "" });
      setOpen(false);
      return;
    }
    if (preset === "today") {
      onChange({ startDate: end, endDate: end });
      jumpToIso(end);
      setOpen(false);
      return;
    }
    if (preset === "7d") {
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
      onChange({ startDate: toIsoDate(start), endDate: end });
      jumpToIso(end);
      setOpen(false);
      return;
    }
    if (preset === "30d") {
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29);
      onChange({ startDate: toIsoDate(start), endDate: end });
      jumpToIso(end);
      setOpen(false);
      return;
    }
    const monthStart = toIsoDate(new Date(now.getFullYear(), now.getMonth(), 1));
    onChange({ startDate: monthStart, endDate: end });
    jumpToIso(end);
    setOpen(false);
  };

  const effectiveEnd = endDate || startDate;

  return (
    <div ref={triggerRef} className="relative w-full">
      <div
        className={`w-full h-[46px] border rounded-[12px] bg-white dark:bg-[#0f1729] flex items-center justify-between transition-colors ${className} ${
          open
            ? "border-[#2563eb] dark:border-[#5b94ff] ring-2 ring-[#2563eb]/15"
            : "border-[#d9dee8] dark:border-[#2a3753]"
        }`}
      >
        <button
          type="button"
          id={id}
          onClick={handleToggle}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-label={ariaLabel}
          className="flex-1 min-w-0 h-full px-3.5 bg-transparent border-0 flex items-center gap-2.5 text-left text-sm cursor-pointer focus:outline-none"
        >
          <Calendar
            size={15}
            className="shrink-0 text-[#2563eb] dark:text-[#5b94ff]"
            aria-hidden="true"
          />
          <span className="truncate text-[#0f172a] dark:text-[#e8edf7] font-medium">
            {summaryLabel}
          </span>
        </button>

        <div className="flex items-center gap-1 pr-2.5 shrink-0">
          {hasSelection && (
            <button
              type="button"
              aria-label="Hapus filter tanggal"
              onClick={() => onChange({ startDate: "", endDate: "" })}
              className="w-6 h-6 rounded-md flex items-center justify-center text-[#64718a] hover:text-[#0f172a] dark:text-slate-400 dark:hover:text-white hover:bg-[#f1f4f9] dark:hover:bg-slate-800 border-0 bg-transparent cursor-pointer transition-colors"
            >
              <X size={13} aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            onClick={handleToggle}
            className="p-0.5 bg-transparent border-0 flex items-center justify-center text-[#64718a] dark:text-[#98a6c0] cursor-pointer"
          >
            <ChevronDown
              size={16}
              className={`transition-transform duration-200 ${
                open ? "rotate-180 text-[#2563eb] dark:text-[#5b94ff]" : ""
              }`}
            />
          </button>
        </div>
      </div>

      {open &&
        createPortal(
          <div
            ref={popoverRef}
            role="dialog"
            aria-label={ariaLabel}
            style={popoverStyle}
            className="bg-white dark:bg-[#0f1729] border border-[#e8ebf0] dark:border-[#1f2a42] rounded-[12px] shadow-xl p-3 overflow-y-auto animate-in fade-in zoom-in-95 duration-100"
          >
            {/* Quick Presets */}
            <div className="flex flex-wrap gap-1.5 pb-2.5 mb-2.5 border-b border-[#F1F5F9] dark:border-slate-800">
              {(
                [
                  { key: "all", label: "Semua" },
                  { key: "today", label: "Hari Ini" },
                  { key: "7d", label: "7 Hari" },
                  { key: "30d", label: "30 Hari" },
                  { key: "month", label: "Bulan Ini" },
                ] as const
              ).map((p) => {
                const isAllActive = p.key === "all" && !hasSelection;
                return (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => applyPreset(p.key)}
                    className={`px-2.5 py-1 rounded-md text-[11.5px] font-semibold border transition-colors cursor-pointer ${
                      isAllActive
                        ? "bg-[#2563eb] text-white border-[#2563eb]"
                        : "bg-[#F8FAFC] dark:bg-slate-800/70 text-[#334155] dark:text-slate-300 border-[#E2E8F0] dark:border-slate-700 hover:bg-[#EFF6FF] hover:text-[#2563eb] dark:hover:bg-slate-800"
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            {/* Month / Year Navigation */}
            <div className="flex items-center justify-between mb-2">
              <button
                type="button"
                aria-label="Bulan sebelumnya"
                onClick={goPrevMonth}
                className="w-7 h-7 rounded-lg border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-[#F3F4F6] dark:hover:bg-slate-700 flex items-center justify-center text-ink dark:text-white cursor-pointer"
              >
                <ChevronLeft size={14} aria-hidden="true" />
              </button>
              <span className="text-xs font-bold text-ink dark:text-white">
                {MONTH_NAMES_ID[viewMonth]} {viewYear}
              </span>
              <button
                type="button"
                aria-label="Bulan berikutnya"
                onClick={goNextMonth}
                className="w-7 h-7 rounded-lg border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-[#F3F4F6] dark:hover:bg-slate-700 flex items-center justify-center text-ink dark:text-white cursor-pointer"
              >
                <ChevronRight size={14} aria-hidden="true" />
              </button>
            </div>

            {/* Weekday Header */}
            <div className="grid grid-cols-7 gap-1 mb-1 text-center">
              {WEEKDAYS_ID.map((w) => (
                <span
                  key={w}
                  className="text-[10.5px] font-semibold text-[#64718a] dark:text-slate-400 py-1"
                >
                  {w}
                </span>
              ))}
            </div>

            {/* Day Grid */}
            <div className="grid grid-cols-7 gap-1">
              {cells.map((cell) => {
                const isStart = Boolean(startDate && cell.iso === startDate);
                const isEnd = Boolean(effectiveEnd && cell.iso === effectiveEnd);
                const isEdge = isStart || isEnd;
                const isInRange = Boolean(
                  startDate &&
                    effectiveEnd &&
                    cell.iso > startDate &&
                    cell.iso < effectiveEnd,
                );
                const isToday = cell.iso === todayIso;

                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => handleDayClick(cell.iso)}
                    className={`h-8 rounded-lg text-xs font-semibold tabular-nums transition-colors cursor-pointer border ${
                      isEdge
                        ? "bg-[#2563eb] text-white border-[#2563eb]"
                        : isInRange
                          ? "bg-[#EFF6FF] dark:bg-indigo-500/20 text-[#1d4ed8] dark:text-indigo-200 border-transparent"
                          : isToday
                            ? "border-[#93C5FD] dark:border-indigo-500/50 text-[#2563eb] dark:text-indigo-300 bg-transparent hover:bg-[#F1F5F9] dark:hover:bg-slate-800"
                            : cell.inMonth
                              ? "border-transparent bg-transparent text-ink dark:text-slate-200 hover:bg-[#F1F5F9] dark:hover:bg-slate-800"
                              : "border-transparent bg-transparent text-[#94a3b8] dark:text-slate-600 hover:bg-[#F1F5F9] dark:hover:bg-slate-800"
                    }`}
                  >
                    {cell.day}
                  </button>
                );
              })}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between gap-2 mt-2.5 pt-2 border-t border-[#F1F5F9] dark:border-slate-800 text-[11px]">
              <span className="text-[#64718a] dark:text-slate-400 truncate">
                {startDate && !endDate
                  ? "Klik tanggal akhir (atau Terapkan)"
                  : hasSelection
                    ? summaryLabel
                    : "Pilih tanggal atau rentang"}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                {hasSelection && (
                  <button
                    type="button"
                    onClick={() => {
                      onChange({ startDate: "", endDate: "" });
                      setOpen(false);
                    }}
                    className="font-semibold text-[#64718a] dark:text-slate-400 hover:text-ink dark:hover:text-white bg-transparent border-0 cursor-pointer p-0"
                  >
                    Reset
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="font-semibold text-[#2563eb] dark:text-[#5b94ff] hover:underline bg-transparent border-0 cursor-pointer p-0"
                >
                  Terapkan
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
