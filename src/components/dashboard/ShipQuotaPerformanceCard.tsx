import { Link } from "react-router-dom";
import { ArrowUpRight, Ship } from "lucide-react";
import { Skeleton } from "../ui/Skeleton";
import type { AdminDashboardData } from "../../services/dashboard/types";
import type { Ship as ShipType } from "../../services/ships";
import { formatWeight } from "../../utils";

interface ShipQuotaPerformanceCardProps {
  ships: ShipType[];
  criticalShips?: AdminDashboardData["critical_quota_ships"];
  loading?: boolean;
  title?: string;
  detailTo?: string | null;
  detailLabel?: string;
}

export function ShipQuotaPerformanceCard({
  ships,
  criticalShips = [],
  loading = false,
  title = "Performa Kuota Kapal",
  detailTo = "/admin/ships",
  detailLabel = "Lihat kapal",
}: ShipQuotaPerformanceCardProps) {
  const rows =
    ships.length > 0
      ? [...ships]
          .filter(
            (s) =>
              s.current_year_quota &&
              typeof s.current_year_quota.quota_percentage === "number",
          )
          .sort(
            (a, b) =>
              (a.current_year_quota?.quota_percentage ?? 100) -
              (b.current_year_quota?.quota_percentage ?? 100),
          )
          .slice(0, 5)
          .map((s) => ({
            id: s.registration_number,
            name: s.name,
            remaining: formatWeight(s.current_year_quota?.remaining_quota ?? 0),
            pct: Math.round(s.current_year_quota?.quota_percentage ?? 0),
          }))
      : criticalShips.slice(0, 5).map((s) => ({
          id: s.registration_number,
          name: s.name,
          remaining: formatWeight(s.remaining_quota_kg),
          pct: Math.round(s.quota_percentage),
        }));

  return (
    <section className="bg-white dark:bg-[#0f1729] border border-[#E5E7EB] dark:border-[#1f2a42] rounded-xl shadow-subtle flex flex-col justify-between h-full">
      <div>
        <div className="px-5 pt-5 pb-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-7 h-7 rounded-md bg-indigo-50 dark:bg-indigo-500/15 text-[#4F46E5] dark:text-indigo-400 flex items-center justify-center shrink-0">
              <Ship size={15} strokeWidth={2} aria-hidden="true" />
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
          <div className="px-5 pb-5 space-y-2.5">
            <Skeleton className="h-9 w-full rounded-md" />
            <Skeleton className="h-9 w-full rounded-md" />
            <Skeleton className="h-9 w-full rounded-md" />
          </div>
        ) : rows.length === 0 ? (
          <div className="px-5 py-12 text-center text-[13px] text-subtext dark:text-slate-400 border-t border-[#F1F5F9] dark:border-slate-800">
            Belum ada data kuota kapal tahun berjalan.
          </div>
        ) : (
          <div className="px-5 pb-4 overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#E5E7EB] dark:border-slate-800 text-[11.5px] font-medium text-subtext dark:text-slate-400">
                  <th className="py-2.5 pr-3 font-medium">Kapal</th>
                  <th className="py-2.5 px-3 text-right font-medium">Sisa Kuota</th>
                  <th className="py-2.5 pl-3 text-right font-medium">Persentase</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] dark:divide-slate-800/80">
                {rows.map((row) => (
                  <tr
                    key={row.id + row.name}
                    className="hover:bg-[#F9FAFB] dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 pr-3">
                      <div className="text-[13px] font-semibold text-ink dark:text-slate-100 truncate max-w-[200px]">
                        {row.name}
                      </div>
                      <div className="text-[11px] font-mono text-faint">
                        {row.id}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right text-[13px] text-subtext dark:text-slate-300 tabular-nums whitespace-nowrap">
                      {row.remaining}
                    </td>
                    <td className="py-3 pl-3 text-right text-[13px] font-bold tabular-nums whitespace-nowrap">
                      <span
                        className={
                          row.pct < 15
                            ? "text-rose-600 dark:text-rose-400"
                            : row.pct < 35
                              ? "text-amber-600 dark:text-amber-400"
                              : "text-ink dark:text-white"
                        }
                      >
                        {row.pct}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
