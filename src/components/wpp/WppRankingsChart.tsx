import type { WppPotentialItem } from "../../services/dashboard/types";
import {
  cleanWppCode,
  getOceanCaption,
  NEUTRAL_BAR_STYLE,
  RANK_BAR_STYLES,
} from "./wppPotentialUtils";

interface WppRankingsChartProps {
  hasData: boolean;
  sortedAllRankings: WppPotentialItem[];
  emptyColumns: Array<{ code: string; ocean: string }>;
  activeWppCode?: string;
  onSelectCode: (wppCode: string) => void;
}

export function WppRankingsChart({
  hasData,
  sortedAllRankings,
  emptyColumns,
  activeWppCode,
  onSelectCode,
}: WppRankingsChartProps) {
  if (!hasData) {
    return (
      <div className="overflow-x-auto pb-1">
        <div className="relative min-w-[920px] pt-2">
          {/* Horizontal grid lines */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-[24px] h-[200px] flex flex-col justify-between"
          >
            {[0, 1, 2, 3].map((line) => (
              <div
                key={line}
                className="w-full border-t border-[#E5E7EB]/85 dark:border-[#1f2a42]"
              />
            ))}
          </div>

          <div className="relative z-10 flex items-start gap-2.5 sm:gap-3">
            {emptyColumns.map((col) => (
              <div
                key={col.code}
                className="flex-1 min-w-[74px] flex flex-col items-center text-center"
              >
                <div className="w-full h-[216px] flex flex-col items-center justify-end border-b border-[#E5E7EB] dark:border-[#1f2a42] shrink-0">
                  <div className="w-9 h-9 rounded-full border border-dashed border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-[#0f1729] flex items-center justify-center text-[11px] font-semibold text-faint tabular-nums mb-2">
                    {col.code}
                  </div>
                  <div className="w-[50px] sm:w-[56px] h-[108px] rounded-t-md rounded-b-none border border-b-0 border-dashed border-[#CBD5E1] dark:border-slate-700 bg-transparent flex items-start justify-center pt-3">
                    <span className="text-sm text-faint font-semibold leading-none">
                      —
                    </span>
                  </div>
                </div>

                <div className="mt-2.5 px-0.5 w-full">
                  <div className="text-[12px] font-bold text-ink dark:text-slate-100 leading-tight whitespace-nowrap">
                    WPP {col.code}
                  </div>
                  <div
                    className="text-[10.5px] text-subtext dark:text-[#98a6c0] mt-1 leading-snug line-clamp-2"
                    title={col.ocean}
                  >
                    {col.ocean}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto pb-1">
      <div className="relative min-w-[920px] pt-2">
        {/* Horizontal grid lines */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-[24px] h-[220px] flex flex-col justify-between"
        >
          {[0, 1, 2, 3].map((line) => (
            <div
              key={line}
              className="w-full border-t border-[#E5E7EB]/85 dark:border-[#1f2a42]"
            />
          ))}
        </div>

        <div className="relative z-10 flex items-start gap-2.5 sm:gap-3">
          {sortedAllRankings.map((w, idx) => {
            const code = cleanWppCode(w.wpp_code) || w.wpp_code;
            const oceanLabel = getOceanCaption({
              ocean: w.ocean,
              wpp_name: w.wpp_name,
              code,
            });
            const isSelected = activeWppCode === w.wpp_code;
            const styleCfg = RANK_BAR_STYLES[idx] ?? NEUTRAL_BAR_STYLE;
            const barHeightPct =
              (Number(w.score) || 0) > 0
                ? Math.max(20, Math.min(100, Math.round(Number(w.score) || 0)))
                : 14;

            return (
              <button
                key={w.wpp_code}
                type="button"
                onClick={() => onSelectCode(w.wpp_code)}
                className="group flex-1 min-w-[74px] flex flex-col items-center bg-transparent border-0 p-0 cursor-pointer focus:outline-hidden text-center"
              >
                {/* Plot band with fixed height + shared flat baseline */}
                <div className="w-full h-[236px] flex flex-col items-center justify-end border-b border-[#E5E7EB] dark:border-[#1f2a42] shrink-0">
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center text-[11px] font-bold tabular-nums mb-2 shrink-0 transition-all duration-150 ${
                      isSelected
                        ? styleCfg.activeCircleClass
                        : `bg-white dark:bg-[#0f1729] ${styleCfg.inactiveCircleBorder}`
                    }`}
                  >
                    {code}
                  </div>

                  <div
                    style={{ height: `${Math.round(barHeightPct * 1.78)}px` }}
                    className={`w-[50px] sm:w-[56px] rounded-t-md rounded-b-none flex items-start justify-center pt-2 transition-all duration-300 ${
                      styleCfg.fillClass
                    } ${
                      isSelected
                        ? `${styleCfg.activeBorderClass} border-b-0`
                        : "border border-b-0 border-transparent group-hover:brightness-95 dark:group-hover:brightness-110"
                    }`}
                  >
                    <span className="text-[12px] font-bold tabular-nums leading-none">
                      {w.score}
                    </span>
                  </div>
                </div>

                {/* Labels below flat baseline */}
                <div className="mt-2.5 px-0.5 w-full">
                  <div
                    className={`text-[12px] font-bold leading-tight whitespace-nowrap ${
                      isSelected
                        ? styleCfg.activeLabelClass
                        : "text-ink dark:text-slate-100"
                    }`}
                  >
                    WPP {code}
                  </div>
                  <div
                    className="text-[10.5px] text-subtext dark:text-[#98a6c0] mt-1 leading-snug line-clamp-2"
                    title={oceanLabel}
                  >
                    {oceanLabel}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
