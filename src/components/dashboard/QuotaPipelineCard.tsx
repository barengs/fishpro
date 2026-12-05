import { Link } from "react-router-dom";
import { ArrowUpRight, Target } from "lucide-react";
import { Skeleton } from "../ui/Skeleton";
import type { Ship } from "../../services/ships";
import { formatWeight } from "../../utils";

interface QuotaPipelineCardProps {
  ships: Ship[];
  loading?: boolean;
  title?: string;
  detailTo?: string | null;
  detailLabel?: string;
}

interface QuotaTier {
  key: string;
  label: string;
  shortLabel: string;
  count: number;
  totalRemainingKg: number;
}

/**
 * SVG horizontal emerald bar chart over vertical dashed gridlines + 5 bottom
 * summary columns matching DropX's "Sales Pipeline" card.
 */
export function QuotaPipelineCard({
  ships,
  loading = false,
  title = "Radar Kuota Armada",
  detailTo = "/admin/quota?tab=quota",
  detailLabel = "Lihat kuota",
}: QuotaPipelineCardProps) {
  const tiers: QuotaTier[] = [
    { key: "safe", label: "Aman ≥50%", shortLabel: "Aman", count: 0, totalRemainingKg: 0 },
    { key: "normal", label: "Normal", shortLabel: "Normal", count: 0, totalRemainingKg: 0 },
    { key: "warn", label: "Waspada", shortLabel: "Waspada", count: 0, totalRemainingKg: 0 },
    { key: "crit", label: "Kritis <15%", shortLabel: "Kritis", count: 0, totalRemainingKg: 0 },
    { key: "none", label: "Tanpa Kuota", shortLabel: "Tanpa Kuota", count: 0, totalRemainingKg: 0 },
  ];

  for (const s of ships) {
    const q = s.current_year_quota;
    if (!q || typeof q.quota_percentage !== "number") {
      tiers[4].count += 1;
      continue;
    }
    const pct = q.quota_percentage;
    const rem = Number(q.remaining_quota) || 0;
    if (pct >= 50) {
      tiers[0].count += 1;
      tiers[0].totalRemainingKg += rem;
    } else if (pct >= 35) {
      tiers[1].count += 1;
      tiers[1].totalRemainingKg += rem;
    } else if (pct >= 15) {
      tiers[2].count += 1;
      tiers[2].totalRemainingKg += rem;
    } else {
      tiers[3].count += 1;
      tiers[3].totalRemainingKg += rem;
    }
  }

  const maxRaw = Math.max(...tiers.map((t) => t.count), 4);
  const niceMax = Math.ceil(maxRaw / 4) * 4;
  const xTicks = [0, niceMax * 0.25, niceMax * 0.5, niceMax * 0.75, niceMax];

  const svgW = 460;
  const svgH = 195;
  const padL = 88;
  const padR = 16;
  const padT = 8;
  const padB = 26;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
  const rowH = plotH / tiers.length;
  const barH = 22;

  return (
    <section className="bg-white dark:bg-[#0f1729] border border-[#E5E7EB] dark:border-[#1f2a42] rounded-2xl shadow-subtle flex flex-col justify-between h-full">
      <div className="px-5 pt-5 pb-2 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Target size={15} strokeWidth={2} aria-hidden="true" />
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
        <div className="px-5 py-4 space-y-3">
          <Skeleton className="h-40 w-full rounded-xl" />
          <Skeleton className="h-12 w-full rounded-xl" />
        </div>
      ) : (
        <div className="px-5 pb-5 flex-1 flex flex-col justify-between gap-3">
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="w-full h-auto block select-none overflow-visible"
          >
            {xTicks.map((tick, idx) => {
              const x = padL + (tick / niceMax) * plotW;
              return (
                <g key={idx}>
                  <line
                    x1={x}
                    x2={x}
                    y1={padT}
                    y2={padT + plotH}
                    stroke="currentColor"
                    strokeDasharray={tick === 0 ? undefined : "3 4"}
                    className="text-[#E5E7EB] dark:text-slate-800"
                  />
                  <text
                    x={x}
                    y={svgH - 8}
                    textAnchor="middle"
                    className="fill-[#9CA3AF] text-[10.5px] font-sans tabular-nums"
                  >
                    {Math.round(tick)}
                  </text>
                </g>
              );
            })}

            {tiers.map((tier, idx) => {
              const cy = padT + idx * rowH + rowH / 2;
              const y = cy - barH / 2;
              const width =
                tier.count === 0 ? 4 : Math.max(8, (tier.count / niceMax) * plotW);

              return (
                <g key={tier.key}>
                  <text
                    x={padL - 10}
                    y={cy + 3.5}
                    textAnchor="end"
                    className="fill-[#6B7280] dark:fill-slate-400 text-[11px] font-sans"
                  >
                    {tier.label}
                  </text>
                  <rect
                    x={padL}
                    y={y}
                    width={width}
                    height={barH}
                    rx={4}
                    className={
                      tier.count === 0
                        ? "fill-emerald-500/25"
                        : "fill-[#10B981] dark:fill-emerald-500"
                    }
                  />
                </g>
              );
            })}
          </svg>

          {/* Bottom 5-Column Summary matching DropX Sales Pipeline */}
          <div className="grid grid-cols-5 gap-2 pt-2 text-center">
            {tiers.map((tier) => (
              <div key={tier.key} className="min-w-0">
                <div className="text-[18px] font-bold text-ink dark:text-white tabular-nums leading-tight">
                  {tier.count}
                </div>
                <div className="text-[11px] font-medium text-subtext dark:text-slate-400 truncate mt-0.5">
                  {tier.shortLabel}
                </div>
                <div className="text-[10.5px] text-faint truncate tabular-nums">
                  {tier.key === "none"
                    ? "kapal"
                    : formatWeight(tier.totalRemainingKg)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
