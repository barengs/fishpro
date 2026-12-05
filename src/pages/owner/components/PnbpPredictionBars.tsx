import { useEffect, useState } from "react";
import { pnbpService } from "../../../services/pnbp";
import { formatRupiah } from "../../../utils";
import { Skeleton } from "../../../components/ui/Skeleton";
import { BarChart3 } from "lucide-react";

interface BarItem {
  label: string;
  shortLabel: string;
  value: number;
  isForecast: boolean;
}

/**
 * DropX-styled vertical rounded bar chart panel for PNBP forecasts.
 */
export function PnbpPredictionBars() {
  const [bars, setBars] = useState<BarItem[]>([]);
  const [summaryTotal, setSummaryTotal] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  useEffect(() => {
    let ignore = false;
    pnbpService
      .getUnifiedChartData()
      .then((res) => {
        if (ignore) return;
        const stats = res.charts_data?.summary_stats;
        if (stats && stats.total_pnbp_sum && stats.total_pnbp_sum > 0) {
          setSummaryTotal(stats.total_pnbp_sum);
        }

        const preds = res.charts_data?.pnbp_predictions?.data;
        if (
          preds &&
          preds.monthly_forecasts &&
          preds.monthly_forecasts.length > 0
        ) {
          const dynamicBars: BarItem[] = preds.monthly_forecasts
            .slice(0, 6)
            .map((f, idx) => {
              const rawLabel = f.month_name || f.month || `M${idx + 1}`;
              return {
                label: rawLabel,
                shortLabel: rawLabel.slice(0, 5),
                value: Number(f.predicted_pnbp) || 0,
                isForecast: idx >= 3,
              };
            });
          setBars(dynamicBars);
        } else {
          setBars([]);
        }
      })
      .catch(() => {
        if (!ignore) setBars([]);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, []);

  const maxVal = Math.max(...bars.map((b) => b.value), 1_000_000);
  const niceMax = Math.ceil(maxVal * 1.15);

  const svgW = 420;
  const svgH = 200;
  const padL = 56;
  const padR = 14;
  const padT = 16;
  const padB = 30;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
  const yTicks = [0, niceMax * 0.5, niceMax];

  return (
    <section className="bg-white dark:bg-[#0f1729] border border-[#E5E7EB] dark:border-[#1f2a42] rounded-2xl shadow-subtle flex flex-col justify-between h-full">
      <div className="px-5 pt-5 pb-2 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-[#EEF2FF] dark:bg-indigo-500/15 text-[#7C5DFA] dark:text-indigo-400 flex items-center justify-center shrink-0">
            <BarChart3 size={15} strokeWidth={2} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="m-0 text-[15px] font-bold text-ink dark:text-[#e8edf7] truncate tracking-tight">
              Prediksi PNBP Periodik
            </h2>
            <p className="m-0 text-[11.5px] text-subtext dark:text-[#98a6c0] truncate">
              Proyeksi penerimaan PNBP sektor perikanan
            </p>
          </div>
        </div>

        {summaryTotal > 0 && (
          <span className="text-[11.5px] font-semibold px-2.5 py-0.5 rounded-full bg-[#EEF2FF] dark:bg-indigo-500/15 text-[#4F46E5] dark:text-indigo-300 tabular-nums shrink-0">
            {formatRupiah(summaryTotal, true)}
          </span>
        )}
      </div>

      <div className="px-5 pb-5 pt-1 flex-1 flex flex-col justify-between gap-3">
        {loading ? (
          <div className="py-2">
            <Skeleton className="h-[190px] w-full rounded-xl" />
          </div>
        ) : bars.length === 0 ? (
          <div className="py-12 px-4 flex flex-col items-center justify-center text-center gap-2 border border-dashed border-[#E5E7EB] dark:border-slate-800 bg-[#F9FAFB] dark:bg-slate-800/40 rounded-xl">
            <BarChart3 size={18} className="text-subtext" />
            <p className="m-0 text-xs text-subtext dark:text-slate-400 leading-relaxed max-w-xs">
              Belum ada proyeksi PNBP yang tersedia. Grafik muncul otomatis setelah riwayat penimbangan tercatat.
            </p>
          </div>
        ) : (
          <>
            <div className="relative">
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
                        className="fill-[#9CA3AF] text-[10px] font-sans tabular-nums"
                      >
                        {tick === 0 ? "Rp 0" : formatRupiah(tick, true)}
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
                          bar.isForecast
                            ? isHover
                              ? "fill-[#818CF8] dark:fill-indigo-300"
                              : "fill-[#A5B4FC] dark:fill-indigo-400/70"
                            : isHover
                              ? "fill-[#5B4CF5] dark:fill-indigo-400"
                              : "fill-[#7C5DFA] dark:fill-indigo-500"
                        }`}
                      />
                      <text
                        x={x + barW / 2}
                        y={svgH - 10}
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
                    left: `${((hoverIdx + 0.5) / bars.length) * 80 + 14}%`,
                  }}
                  className="absolute top-2 -translate-x-1/2 pointer-events-none bg-[#0f172a] dark:bg-slate-100 text-white dark:text-slate-900 px-3 py-1.5 rounded-lg shadow-lg text-center whitespace-nowrap z-20"
                >
                  <div className="text-[11px] opacity-80 leading-tight">
                    {bars[hoverIdx].label} ·{" "}
                    {bars[hoverIdx].isForecast ? "Prediksi" : "Aktual"}
                  </div>
                  <div className="text-[13px] font-bold tabular-nums leading-tight mt-0.5">
                    {formatRupiah(bars[hoverIdx].value, false)}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-[#F1F5F9] dark:border-slate-800 text-[11.5px] text-subtext dark:text-slate-400">
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#7C5DFA]" />
                  Periode Awal
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#A5B4FC]" />
                  Proyeksi
                </span>
              </div>
              <span className="text-[11px] font-medium text-[#4F46E5] dark:text-indigo-400">
                {bars.length} periode
              </span>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
