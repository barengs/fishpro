import { Link } from "react-router-dom";
import { ArrowUpRight, FolderKanban } from "lucide-react";
import { Skeleton } from "../ui/Skeleton";
import type { AdminDashboardData } from "../../services/dashboard/types";
import { formatWeight } from "../../utils";

interface WppProgressListCardProps {
  distribution: AdminDashboardData["wpp_distribution"];
  loading?: boolean;
  title?: string;
  detailTo?: string | null;
  detailLabel?: string;
}

const PROGRESS_BAR_GRADIENTS = [
  "linear-gradient(90deg, #3B82F6 0%, #6366F1 100%)",
  "linear-gradient(90deg, #10B981 0%, #06B6D4 100%)",
  "linear-gradient(90deg, #A855F7 0%, #EC4899 100%)",
  "linear-gradient(90deg, #38BDF8 0%, #3B82F6 100%)",
  "linear-gradient(90deg, #F59E0B 0%, #F97316 100%)",
];

export function WppProgressListCard({
  distribution,
  loading = false,
  title = "Kontribusi Wilayah WPP",
  detailTo = "/admin/areas",
  detailLabel = "Lihat semua",
}: WppProgressListCardProps) {
  const sorted = [...distribution]
    .filter((d) => Number(d.total_volume_kg) > 0)
    .sort((a, b) => Number(b.total_volume_kg) - Number(a.total_volume_kg))
    .slice(0, 5);

  const totalVolume = sorted.reduce(
    (sum, d) => sum + (Number(d.total_volume_kg) || 0),
    0,
  );

  return (
    <section className="bg-white dark:bg-[#0f1729] border border-[#E5E7EB] dark:border-[#1f2a42] rounded-xl shadow-subtle flex flex-col justify-between h-full">
      <div>
        <div className="px-5 pt-5 pb-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-7 h-7 rounded-md bg-sky-50 dark:bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
              <FolderKanban size={15} strokeWidth={2} aria-hidden="true" />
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
            <Skeleton className="h-8 w-full rounded-md" />
            <Skeleton className="h-8 w-full rounded-md" />
            <Skeleton className="h-8 w-full rounded-md" />
          </div>
        ) : sorted.length === 0 ? (
          <div className="px-5 py-12 text-center text-[13px] text-subtext dark:text-slate-400 border-t border-[#F1F5F9] dark:border-slate-800">
            Belum ada data kontribusi tangkapan WPP.
          </div>
        ) : (
          <div className="px-5 pb-5 pt-1 space-y-4">
            {sorted.map((item, idx) => {
              const vol = Number(item.total_volume_kg) || 0;
              const sharePct =
                totalVolume > 0 ? Math.round((vol / totalVolume) * 100) : 0;
              const cleanCode = String(item.wpp_code)
                .toUpperCase()
                .replace(/WPP|NRI|-|\s+/g, "")
                .trim();
              const itemTitle = cleanCode
                ? `WPP ${cleanCode}${item.wpp_name ? ` — ${item.wpp_name}` : ""}`
                : item.wpp_name;
              const barBackground =
                PROGRESS_BAR_GRADIENTS[idx % PROGRESS_BAR_GRADIENTS.length];

              return (
                <div key={item.wpp_code + idx} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-3 text-[13px]">
                    <span className="font-semibold text-ink dark:text-slate-100 truncate">
                      {itemTitle}
                    </span>
                    <span className="text-[12.5px] font-semibold text-subtext dark:text-slate-300 tabular-nums shrink-0">
                      {sharePct}% · {formatWeight(vol)}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#F1F5F9] dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-700 ease-out"
                      style={{
                        width: `${Math.max(6, sharePct)}%`,
                        background: barBackground,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
