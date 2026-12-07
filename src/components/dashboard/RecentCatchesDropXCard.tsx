import { Link } from "react-router-dom";
import { ArrowUpRight, ShoppingBag } from "lucide-react";
import { Skeleton } from "../ui/Skeleton";
import type { FishCatch } from "../../services/catches";
import { formatRupiah, formatWeight } from "../../utils";

export interface RecentCatchDisplayItem {
  id: string | number;
  title: string;
  subtitle: string;
  amountText: string;
  badgeLabel: string;
  badgeClasses: string;
}

interface RecentCatchesDropXCardProps {
  catches?: FishCatch[];
  items?: RecentCatchDisplayItem[];
  loading?: boolean;
  title?: string;
  detailTo?: string | null;
  detailLabel?: string;
  emptyMessage?: string;
}

function getShipInitials(name: string): string {
  const cleaned = name.replace(/^KM\.?\s+/i, "").trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return cleaned.slice(0, 2).toUpperCase() || "KM";
}

function getCatchBadgeStyle(catchType: string): {
  label: string;
  classes: string;
} {
  const t = (catchType || "").toLowerCase();
  if (t === "pelagic") {
    return {
      label: "pelagis",
      classes:
        "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
    };
  }
  if (t === "demersal") {
    return {
      label: "demersal",
      classes: "bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
    };
  }
  if (t === "reef") {
    return {
      label: "terumbu",
      classes:
        "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
    };
  }
  return {
    label: "tercatat",
    classes:
      "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300",
  };
}

export function RecentCatchesDropXCard({
  catches = [],
  items,
  loading = false,
  title = "Tangkapan Terbaru",
  detailTo = "/admin/catches",
  detailLabel = "Lihat semua",
  emptyMessage = "Belum ada laporan tangkapan tercatat.",
}: RecentCatchesDropXCardProps) {
  const displayRows: RecentCatchDisplayItem[] =
    items !== undefined
      ? items.slice(0, 5)
      : catches.slice(0, 5).map((c) => {
          const details = c.catch_details || [];
          const volume = details.reduce(
            (s, d) => s + (Number(d.quantity) || 0),
            0,
          );
          const pnbp = details.reduce(
            (s, d) => s + (Number(d.pnbp) || 0),
            0,
          );
          const shipLabel = c.ship_name || `Kapal #${c.ship}`;
          const speciesLabel =
            details[0]?.fish_species_name || "Ikan tangkapan";
          const badge = getCatchBadgeStyle(c.catch_type);

          return {
            id: c.id,
            title: shipLabel,
            subtitle: `#CTH-${c.id} · ${speciesLabel} · ${c.catch_date || "—"}`,
            amountText: pnbp > 0 ? formatRupiah(pnbp, true) : formatWeight(volume),
            badgeLabel: badge.label,
            badgeClasses: badge.classes,
          };
        });

  return (
    <section className="bg-white dark:bg-[#0f1729] border border-[#E5E7EB] dark:border-[#1f2a42] rounded-xl shadow-subtle flex flex-col justify-between h-full">
      <div>
        <div className="px-5 pt-5 pb-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-7 h-7 rounded-md bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <ShoppingBag size={15} strokeWidth={2} aria-hidden="true" />
            </span>
            <h2 className="m-0 text-[15px] font-bold text-ink dark:text-[#e8edf7] truncate tracking-tight">
              {title}
            </h2>
          </div>

          {detailTo && (
            <Link
              to={detailTo}
              className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#4F46E5] dark:text-indigo-400 hover:underline no-underline shrink-0"
            >
              <span>{detailLabel}</span>
              <ArrowUpRight size={13} aria-hidden="true" />
            </Link>
          )}
        </div>

        {loading ? (
          <div className="px-5 pb-5 space-y-3">
            <Skeleton className="h-11 w-full rounded-md" />
            <Skeleton className="h-11 w-full rounded-md" />
            <Skeleton className="h-11 w-full rounded-md" />
          </div>
        ) : displayRows.length === 0 ? (
          <div className="px-5 py-12 text-center text-[13px] text-subtext dark:text-slate-400 border-t border-[#F1F5F9] dark:border-slate-800">
            {emptyMessage}
          </div>
        ) : (
          <div className="px-5 pb-4 divide-y divide-[#F1F5F9] dark:divide-slate-800/80">
            {displayRows.map((row) => (
              <div
                key={row.id}
                className="py-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-full bg-[#EEF2FF] dark:bg-indigo-500/15 text-[#4F46E5] dark:text-indigo-300 text-[11.5px] font-bold flex items-center justify-center shrink-0">
                    {getShipInitials(row.title)}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-ink dark:text-slate-100 truncate">
                      {row.title}
                    </div>
                    <div className="text-[11.5px] text-subtext dark:text-slate-400 truncate">
                      {row.subtitle}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="text-[13px] font-bold text-ink dark:text-white tabular-nums">
                    {row.amountText}
                  </div>
                  <span
                    className={`inline-block mt-0.5 px-2 py-0.5 rounded-sm text-[10.5px] font-semibold ${row.badgeClasses}`}
                  >
                    {row.badgeLabel}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
