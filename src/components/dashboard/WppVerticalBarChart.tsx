import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Globe, type LucideIcon } from "lucide-react";
import { Skeleton } from "../ui/Skeleton";
import type { AdminDashboardData } from "../../services/dashboard/types";
import { formatWeight } from "../../utils";

export interface VerticalBarPoint {
  label: string;
  shortLabel: string;
  value: number;
  metaText?: string;
}

interface WppVerticalBarChartProps {
  distribution?: AdminDashboardData["wpp_distribution"];
  customBars?: VerticalBarPoint[];
  loading?: boolean;
  title?: string;
  Icon?: LucideIcon;
  detailTo?: string | null;
  detailLabel?: string;
  emptyMessage?: string;
  valueFormatter?: (value: number) => string;
  axisFormatter?: (value: number) => string;
}

const defaultAxisFormatter = (val: number) => {
  if (val === 0) return "0";
  if (val >= 1000) return `${(val / 1000).toFixed(val >= 10000 ? 0 : 1)}t`;
  return `${Math.round(val)}`;
};

/**
 * Vertical purple bar chart styled after DropX's "Site Traffic" panel,
 * visualizing catch volume across active WPP zones or custom series.
 */
export function WppVerticalBarChart({
  distribution = [],
  customBars,
  loading = false,
  title = "Distribusi Wilayah (WPP)",
  Icon = Globe,
  detailTo = "/admin/areas",
  detailLabel = "Detail",
  emptyMessage = "Belum ada distribusi tangkapan per wilayah WPP.",
  valueFormatter = formatWeight,
  axisFormatter = defaultAxisFormatter,
}: WppVerticalBarChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const bars: VerticalBarPoint[] =
    customBars !== undefined
      ? customBars.filter((b) => Number(b.value) > 0).slice(0, 7)
      : [...distribution]
          .filter((d) => Number(d.total_volume_kg) > 0)
          .sort((a, b) => Number(b.total_volume_kg) - Number(a.total_volume_kg))
          .slice(0, 7)
          .map((d) => {
            const cleanCode = String(d.wpp_code)
              .toUpperCase()
              .replace(/WPP|NRI|-|\s+/g, "")
              .trim();
            return {
              label: cleanCode ? `WPP ${cleanCode}` : d.wpp_name,
              shortLabel: cleanCode || d.wpp_code || "WPP",
              value: Number(d.total_volume_kg) || 0,
              metaText: `${d.transaction_count || 0} log`,
            };
          });

  const maxVal = Math.max(...bars.map((b) => b.value), 100);
  const niceMax = Math.ceil(maxVal * 1.15);

  const svgW = 420;
  const svgH = 235;
  const padL = 46;
  const padR = 14;
  const padT = 18;
  const padB = 34;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
  const yTicks = [0, niceMax * 0.33, niceMax * 0.66, niceMax];

  return (
    <section className="bg-white dark:bg-[#0f1729] border border-[#E5E7EB] dark:border-[#1f2a42] rounded-2xl shadow-subtle flex flex-col justify-between h-full">
      <div className="px-5 pt-5 pb-2 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-[#EEF2FF] dark:bg-indigo-500/15 text-[#7C5DFA] dark:text-indigo-400 flex items-center justify-center shrink-0">
            <Icon size={15} strokeWidth={2} aria-hidden="true" />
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

      <div className="px-4 pb-4 pt-1 flex-1 flex items-center justify-center">
        {loading ? (
          <div className="w-full p-2">
            <Skeleton className="h-[210px] w-full rounded-xl" />
          </div>
        ) : bars.length === 0 ? (
          <div className="py-16 text-center text-[13px] text-subtext dark:text-slate-400">
            {emptyMessage}
          </div>
        ) : (
          <div className="w-full relative">
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full h-auto block select-none overflow-visible"
            >
              {yTicks.map((tick, idx) => {
                const y = padT + (1 - tick / niceMax) * plotH;
                return (
                  <g key={idx}>
                    <line
                      x1={padL}
                      x2={svgW - padR}
                      y1={y}
                      y2={y}
                      stroke="currentColor"
                      strokeDasharray={tick === 0 ? undefined : "3 4"}
                      className="text-[#E5E7EB] dark:text-slate-800"
                    />
                    <text
                      x={padL - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-[#9CA3AF] text-[10.5px] font-sans tabular-nums"
                    >
                      {axisFormatter(tick)}
                    </text>
                  </g>
                );
              })}

              {bars.map((bar, idx) => {
                const slotW = plotW / bars.length;
                const barW = Math.min(34, slotW * 0.56);
                const x = padL + idx * slotW + (slotW - barW) / 2;
                const barH = Math.max(4, (bar.value / niceMax) * plotH);
                const y = padT + plotH - barH;
                const isHover = hoverIdx === idx;

                return (
                  <g
                    key={bar.label + idx}
                    onMouseEnter={() => setHoverIdx(idx)}
                    onMouseLeave={() => setHoverIdx(null)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={barH}
                      rx={6}
                      className={`transition-colors duration-150 ${
                        isHover
                          ? "fill-[#5B4CF5] dark:fill-indigo-400"
                          : "fill-[#7C5DFA] dark:fill-indigo-500"
                      }`}
                    />
                    <text
                      x={x + barW / 2}
                      y={svgH - 12}
                      textAnchor="middle"
                      className={`text-[10.5px] font-sans transition-colors ${
                        isHover
                          ? "fill-ink dark:fill-white font-semibold"
                          : "fill-[#9CA3AF]"
                      }`}
                    >
                      {bar.shortLabel}
                    </text>
                  </g>
                );
              })}
            </svg>

            {hoverIdx !== null && bars[hoverIdx] && (
              <div
                style={{
                  left: `${((hoverIdx + 0.5) / bars.length) * 82 + 12}%`,
                }}
                className="absolute top-2 -translate-x-1/2 pointer-events-none bg-[#0f172a] dark:bg-slate-100 text-white dark:text-slate-900 px-3 py-1.5 rounded-lg shadow-lg text-center whitespace-nowrap z-20"
              >
                <div className="text-[11px] opacity-80 leading-tight">
                  {bars[hoverIdx].label}
                  {bars[hoverIdx].metaText ? ` · ${bars[hoverIdx].metaText}` : ""}
                </div>
                <div className="text-[13px] font-bold tabular-nums leading-tight mt-0.5">
                  {valueFormatter(bars[hoverIdx].value)}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
