import { Link } from "react-router-dom";
import { ArrowUpRight, Info, Ship as ShipIcon, Target } from "lucide-react";
import { Skeleton } from "../../../components/ui/Skeleton";
import type { Ship } from "../../../services/ships";
import { formatWeight } from "../../../utils";

interface OwnerShipQuotaCardProps {
  ships: Ship[];
  loading?: boolean;
  detailTo?: string;
}

function getQuotaBarGradient(pct: number): {
  background: string;
  textClass: string;
} {
  if (pct < 15) {
    return {
      background: "linear-gradient(90deg, #FB7154 0%, #EA4335 100%)",
      textClass: "text-rose-600 dark:text-rose-400",
    };
  }
  if (pct < 50) {
    return {
      background: "linear-gradient(90deg, #F59E0B 0%, #F97316 100%)",
      textClass: "text-amber-600 dark:text-amber-400",
    };
  }
  return {
    background: "linear-gradient(90deg, #10B981 0%, #06B6D4 100%)",
    textClass: "text-emerald-600 dark:text-emerald-400",
  };
}

/**
 * Per-ship quota breakdown card tailored for Ship Owners (Pemilik Kapal),
 * replacing aggregate bucket histograms with clear ship-by-ship quota bars.
 */
export function OwnerShipQuotaCard({
  ships,
  loading = false,
  detailTo = "/owner/fleet",
}: OwnerShipQuotaCardProps) {
  const sortedShips = [...ships].sort((a, b) => {
    const aHas = typeof a.current_year_quota?.quota_percentage === "number";
    const bHas = typeof b.current_year_quota?.quota_percentage === "number";
    if (aHas && !bHas) return -1;
    if (!aHas && bHas) return 1;
    if (aHas && bHas) {
      return (
        (a.current_year_quota?.quota_percentage ?? 100) -
        (b.current_year_quota?.quota_percentage ?? 100)
      );
    }
    return a.name.localeCompare(b.name);
  });

  const visibleShips = sortedShips.slice(0, 5);
  const withQuotaShips = ships.filter(
    (s) =>
      s.current_year_quota &&
      typeof s.current_year_quota.quota_percentage === "number",
  );
  const withoutQuotaCount = ships.length - withQuotaShips.length;
  const totalRemainingKg = withQuotaShips.reduce(
    (sum, s) => sum + (Number(s.current_year_quota?.remaining_quota) || 0),
    0,
  );
  const criticalCount = withQuotaShips.filter(
    (s) => (s.current_year_quota?.quota_percentage ?? 100) < 15,
  ).length;

  return (
    <section className="bg-white dark:bg-[#0f1729] border border-[#E5E7EB] dark:border-[#1f2a42] rounded-2xl shadow-subtle flex flex-col justify-between h-full">
      <div>
        <div className="px-5 pt-5 pb-2 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Target size={15} strokeWidth={2} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="m-0 text-[15px] font-bold text-ink dark:text-[#e8edf7] truncate tracking-tight">
                Kuota per Kapal Anda
              </h2>
              <p className="m-0 text-[11.5px] text-subtext dark:text-[#98a6c0] truncate">
                Sisa kuota tahunan masing-masing kapal terdaftar
              </p>
            </div>
          </div>

          <Link
            to={detailTo}
            className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#4F46E5] dark:text-indigo-400 hover:underline no-underline shrink-0"
          >
            <span>Kelola kapal</span>
            <ArrowUpRight size={13} aria-hidden="true" />
          </Link>
        </div>

        {loading ? (
          <div className="px-5 py-4 space-y-3">
            <Skeleton className="h-10 w-full rounded-xl" />
            <Skeleton className="h-10 w-full rounded-xl" />
            <Skeleton className="h-12 w-full rounded-xl" />
          </div>
        ) : ships.length === 0 ? (
          <div className="px-5 py-14 text-center text-[13px] text-subtext dark:text-slate-400">
            Belum ada kapal terdaftar dalam armada Anda.
          </div>
        ) : (
          <div className="px-5 pb-4 pt-2 space-y-3.5">
            {visibleShips.map((ship) => {
              const q = ship.current_year_quota;
              const hasQuota = Boolean(
                q && typeof q.quota_percentage === "number",
              );
              const pct = hasQuota ? Math.round(q!.quota_percentage) : 0;
              const remainingKg = hasQuota ? Number(q!.remaining_quota) || 0 : 0;
              const totalKg = hasQuota ? Number(q!.total_quota) || 0 : 0;
              const style = getQuotaBarGradient(pct);

              return (
                <div key={ship.id || ship.registration_number} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[13px]">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-6 h-6 rounded-md bg-[#F3F4F6] dark:bg-slate-800 text-subtext dark:text-slate-300 flex items-center justify-center shrink-0">
                        <ShipIcon size={12} aria-hidden="true" />
                      </span>
                      <span className="font-semibold text-ink dark:text-slate-100 truncate">
                        {ship.name}
                      </span>
                      <span className="text-[11px] font-mono text-faint shrink-0 hidden sm:inline">
                        {ship.registration_number}
                      </span>
                    </div>

                    {hasQuota ? (
                      <div className="flex items-center gap-2 shrink-0 tabular-nums">
                        <span className="text-[12px] text-subtext dark:text-slate-300">
                          {formatWeight(remainingKg)} / {formatWeight(totalKg)}
                        </span>
                        <span className={`text-[12.5px] font-bold ${style.textClass}`}>
                          {pct}%
                        </span>
                      </div>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-subtext dark:text-slate-300 shrink-0">
                        Belum diatur
                      </span>
                    )}
                  </div>

                  <div className="h-2 w-full rounded-full bg-[#F1F5F9] dark:bg-slate-800 overflow-hidden">
                    {hasQuota && (
                      <div
                        className="h-full rounded-full transition-all duration-700 ease-out"
                        style={{
                          width: `${Math.max(4, Math.min(100, pct))}%`,
                          background: style.background,
                        }}
                      />
                    )}
                  </div>
                </div>
              );
            })}

            {ships.length > visibleShips.length && (
              <div className="text-[11.5px] text-subtext dark:text-slate-400">
                +{ships.length - visibleShips.length} kapal lainnya di halaman Armada Kapal.
              </div>
            )}

            {withoutQuotaCount > 0 && (
              <div className="flex items-start gap-2 px-3 py-2.5 rounded-xl bg-[#F9FAFB] dark:bg-slate-800/50 border border-[#E5E7EB] dark:border-slate-800 text-[11.5px] text-subtext dark:text-slate-300 leading-relaxed">
                <Info size={14} className="text-[#4F46E5] dark:text-indigo-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  {withoutQuotaCount} kapal belum memiliki alokasi kuota tahun berjalan. Kuota ditetapkan oleh regulator/admin sebelum kapal melapor.
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom 4-Column Summary matching DropX card rhythm */}
      <div className="px-5 pb-5">
        <div className="grid grid-cols-4 gap-2 pt-3 border-t border-[#F1F5F9] dark:border-slate-800 text-center">
          <div className="min-w-0">
            <div className="text-[17px] font-bold text-ink dark:text-white tabular-nums leading-tight">
              {ships.length}
            </div>
            <div className="text-[11px] text-subtext dark:text-slate-400 truncate mt-0.5">
              Total Kapal
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-[17px] font-bold text-[#10B981] tabular-nums leading-tight">
              {withQuotaShips.length}
            </div>
            <div className="text-[11px] text-subtext dark:text-slate-400 truncate mt-0.5">
              Berkuota
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-[17px] font-bold text-[#F59E0B] tabular-nums leading-tight">
              {criticalCount > 0 ? criticalCount : withoutQuotaCount}
            </div>
            <div className="text-[11px] text-subtext dark:text-slate-400 truncate mt-0.5">
              {criticalCount > 0 ? "Kritis" : "Belum Diatur"}
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-[17px] font-bold text-[#4F46E5] dark:text-indigo-400 tabular-nums leading-tight truncate">
              {formatWeight(totalRemainingKg)}
            </div>
            <div className="text-[11px] text-subtext dark:text-slate-400 truncate mt-0.5">
              Total Sisa
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
