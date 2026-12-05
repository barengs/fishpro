import { useCallback, useState } from "react";
import { createPortal } from "react-dom";
import { Calendar, ChevronLeft, ChevronRight, X } from "lucide-react";
import { FormField } from "../FormField";
import { useFloatingPopover } from "./useFloatingPopover";

export interface YearPickerFieldProps {
  label: string;
  id: string;
  value: string;
  onChange: (value: string) => void;
  minYear?: number;
  maxYear?: number;
  placeholder?: string;
  hint?: string;
  required?: boolean;
  optional?: boolean;
  disabled?: boolean;
}

/**
 * Interactive calendar-style year selector with a portaled 12-year grid popover
 * plus direct 4-digit numeric typing fallback.
 */
export function YearPickerField({
  label,
  id,
  value,
  onChange,
  minYear = 1900,
  maxYear = new Date().getFullYear() + 1,
  placeholder = "Pilih tahun...",
  hint,
  required,
  optional,
  disabled = false,
}: YearPickerFieldProps) {
  const currentYear = new Date().getFullYear();
  const parsedVal = /^\d{4}$/.test(value.trim()) ? Number(value.trim()) : null;

  const [open, setOpen] = useState(false);
  const [pageStart, setPageStart] = useState(() => {
    const anchor = parsedVal ?? currentYear;
    return anchor - (anchor % 12);
  });

  const handleClose = useCallback(() => setOpen(false), []);

  const { triggerRef, popoverRef, popoverStyle } = useFloatingPopover({
    open,
    onClose: handleClose,
    minWidth: 272,
    desiredHeight: 270,
  });

  const years = Array.from({ length: 12 }, (_, idx) => pageStart + idx);
  const canPrev = pageStart - 12 >= minYear - 11;
  const canNext = pageStart + 12 <= maxYear;

  const togglePopover = () => {
    if (disabled) return;
    setOpen((prev) => {
      const next = !prev;
      if (next) {
        const anchor = parsedVal ?? currentYear;
        setPageStart(anchor - (anchor % 12));
      }
      return next;
    });
  };

  return (
    <FormField
      label={label}
      htmlFor={id}
      hint={hint}
      required={required}
      optional={optional}
    >
      <div ref={triggerRef} className="relative w-full">
        <div className="relative flex items-center">
          <input
            id={id}
            type="text"
            inputMode="numeric"
            maxLength={4}
            disabled={disabled}
            value={value}
            onFocus={() => {
              if (!disabled) setOpen(true);
            }}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, "").slice(0, 4);
              onChange(digits);
            }}
            placeholder={placeholder}
            className="w-full h-[44px] border border-[#d9dee8] dark:border-[#2a3753] bg-white dark:bg-[#0f1729] rounded-[10px] pl-3.5 pr-16 text-sm text-[#0f172a] dark:text-[#e8edf7] placeholder:text-[#94a0b8] dark:placeholder:text-[#6b7a96] focus:outline-none focus:border-[#2563eb] dark:focus:border-[#5b94ff] focus:ring-2 focus:ring-[#2563eb]/15 transition-colors disabled:opacity-60 disabled:cursor-not-allowed tabular-nums"
          />

          <div className="absolute right-2 flex items-center gap-1">
            {value && !disabled && (
              <button
                type="button"
                aria-label="Hapus tahun"
                onClick={() => onChange("")}
                className="w-7 h-7 rounded-md flex items-center justify-center text-[#64718a] hover:text-[#0f172a] dark:text-slate-400 dark:hover:text-white hover:bg-[#f1f4f9] dark:hover:bg-slate-800 border-0 bg-transparent cursor-pointer transition-colors"
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              disabled={disabled}
              aria-label="Buka kalender tahun"
              aria-expanded={open}
              onClick={togglePopover}
              className="w-7 h-7 rounded-md flex items-center justify-center text-[#2563eb] dark:text-[#5b94ff] hover:bg-[#eff6ff] dark:hover:bg-slate-800 border-0 bg-transparent cursor-pointer transition-colors"
            >
              <Calendar size={16} aria-hidden="true" />
            </button>
          </div>
        </div>

        {open &&
          !disabled &&
          createPortal(
            <div
              ref={popoverRef}
              role="dialog"
              aria-label={`Kalender pemilihan ${label}`}
              style={popoverStyle}
              className="bg-white dark:bg-[#0f1729] border border-[#e8ebf0] dark:border-[#1f2a42] rounded-xl shadow-popover p-3 overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-2.5 pb-2 border-b border-[#F1F5F9] dark:border-slate-800">
                <button
                  type="button"
                  disabled={!canPrev}
                  aria-label="Rentang tahun sebelumnya"
                  onClick={() => setPageStart((s) => s - 12)}
                  className="w-7 h-7 rounded-lg border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-[#F3F4F6] disabled:opacity-40 flex items-center justify-center text-ink dark:text-white cursor-pointer"
                >
                  <ChevronLeft size={14} aria-hidden="true" />
                </button>
                <span className="text-xs font-bold text-ink dark:text-white tabular-nums">
                  {pageStart} – {pageStart + 11}
                </span>
                <button
                  type="button"
                  disabled={!canNext}
                  aria-label="Rentang tahun berikutnya"
                  onClick={() => setPageStart((s) => s + 12)}
                  className="w-7 h-7 rounded-lg border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-[#F3F4F6] disabled:opacity-40 flex items-center justify-center text-ink dark:text-white cursor-pointer"
                >
                  <ChevronRight size={14} aria-hidden="true" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {years.map((yr) => {
                  const isOutOfRange = yr < minYear || yr > maxYear;
                  const isSelected = parsedVal === yr;
                  const isCurrent = yr === currentYear;

                  return (
                    <button
                      key={yr}
                      type="button"
                      disabled={isOutOfRange}
                      onClick={() => {
                        onChange(String(yr));
                        setOpen(false);
                      }}
                      className={`h-9 rounded-lg text-xs font-semibold tabular-nums transition-colors cursor-pointer border ${
                        isSelected
                          ? "bg-[#2563eb] text-white border-[#2563eb]"
                          : isCurrent
                            ? "bg-[#EFF6FF] dark:bg-indigo-500/20 text-[#2563eb] dark:text-indigo-300 border-[#BFDBFE] dark:border-indigo-500/40"
                            : "bg-transparent text-ink dark:text-slate-200 border-transparent hover:bg-[#F1F5F9] dark:hover:bg-slate-800"
                      } disabled:opacity-35 disabled:cursor-not-allowed`}
                    >
                      {yr}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-[#F1F5F9] dark:border-slate-800 text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    onChange(String(currentYear));
                    setOpen(false);
                  }}
                  className="font-semibold text-[#2563eb] dark:text-indigo-400 hover:underline bg-transparent border-0 cursor-pointer p-0"
                >
                  Tahun Ini ({currentYear})
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="font-medium text-subtext dark:text-slate-400 hover:text-ink bg-transparent border-0 cursor-pointer p-0"
                >
                  Tutup
                </button>
              </div>
            </div>,
            document.body,
          )}
      </div>
    </FormField>
  );
}
