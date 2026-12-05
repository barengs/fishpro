import { CheckCircle2, Loader2, PowerOff } from "lucide-react";
import { StatusChip } from "./StatusChip";
import type { AccountStatusSummary } from "../services/owners/types";
import {
  countAccountStatuses,
  getAccountStatusDisplay,
  type AccountFilterValue,
} from "./accountStatusHelpers";

export function AccountStatusCell({ row }: { row: AccountStatusSummary }) {
  const { label } = getAccountStatusDisplay(row);

  return (
    <div className="flex flex-col items-center gap-1 min-w-0">
      <StatusChip label={label} size="sm" fixedWidth />
      <span className="text-[11px] text-subtext dark:text-slate-400 truncate max-w-[140px]">
        {row.has_account && row.username
          ? `@${row.username}`
          : "Belum aktivasi"}
      </span>
    </div>
  );
}

export function AccountQuickToggleButton({
  row,
  loading,
  onToggle,
}: {
  row: AccountStatusSummary;
  loading: boolean;
  onToggle: () => void;
}) {
  if (!row.has_account) return null;

  const { status } = getAccountStatusDisplay(row);
  const willActivate = status !== "active";

  return (
    <button
      type="button"
      disabled={loading}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      title={willActivate ? "Aktifkan akun" : "Nonaktifkan akun"}
      className={`h-9 px-2.5 rounded-[9px] text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5 shrink-0 ${
        willActivate
          ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800"
          : "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800"
      }`}
    >
      {loading ? (
        <Loader2 size={13} className="animate-spin" aria-hidden="true" />
      ) : willActivate ? (
        <CheckCircle2 size={13} aria-hidden="true" />
      ) : (
        <PowerOff size={13} aria-hidden="true" />
      )}
      <span className="hidden sm:inline">
        {loading ? "Proses..." : willActivate ? "Aktifkan" : "Nonaktifkan"}
      </span>
    </button>
  );
}

export function AccountStatusFilterBar<T extends AccountStatusSummary>({
  rows,
  value,
  onChange,
}: {
  rows: T[];
  value: AccountFilterValue;
  onChange: (next: AccountFilterValue) => void;
}) {
  const counts = countAccountStatuses(rows);

  const items: { key: AccountFilterValue; label: string; count: number; highlight?: boolean }[] = [
    { key: "all", label: "Semua", count: counts.total },
    {
      key: "pending",
      label: "Diproses",
      count: counts.pending,
      highlight: counts.pending > 0,
    },
    { key: "active", label: "Aktif", count: counts.active },
    { key: "inactive", label: "Nonaktif", count: counts.inactive },
  ];

  return (
    <div
      className="flex flex-wrap items-center gap-2 mb-3"
      role="group"
      aria-label="Filter status akun"
    >
      {items.map((item) => {
        const active = value === item.key;
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => onChange(item.key)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
              active
                ? "bg-[#4F46E5] text-white border-[#4F46E5]"
                : "bg-white dark:bg-[#0f1729] text-inkSoft dark:text-slate-300 border-[#E5E7EB] dark:border-slate-700 hover:bg-[#F3F4F6] dark:hover:bg-slate-800"
            }`}
          >
            <span>{item.label}</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10.5px] font-bold tabular-nums ${
                active
                  ? "bg-white/20 text-white"
                  : item.highlight
                    ? "bg-amber-500 text-white"
                    : "bg-[#F1F5F9] dark:bg-slate-800 text-subtext dark:text-slate-300"
              }`}
            >
              {item.count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
