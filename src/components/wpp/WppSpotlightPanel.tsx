import type { WppPotentialItem } from "../../services/dashboard/types";
import {
  cleanWppCode,
  getSpotlightSubheading,
  MONTH_LETTERS,
} from "./wppPotentialUtils";

interface WppSpotlightPanelProps {
  hasData: boolean;
  activeWpp?: WppPotentialItem;
  activeRank: number;
  peakHeatmap: number[];
  role: "owner" | "captain" | "admin" | "regulator";
  onOpenRelocation: (wpp: WppPotentialItem) => void;
}

export function WppSpotlightPanel({
  hasData,
  activeWpp,
  activeRank,
  peakHeatmap,
  role,
  onOpenRelocation,
}: WppSpotlightPanelProps) {
  if (!hasData || !activeWpp) {
    return (
      <div className="rounded-xl border border-dashed border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-[#0f1729] p-5 sm:p-6">
        <div className="text-[13px] font-bold text-[#4F46E5] dark:text-indigo-400">
          Rekomendasi teratas
        </div>
        <p className="m-0 text-[13.5px] text-subtext dark:text-[#98a6c0] mt-2 leading-relaxed max-w-lg">
          Data tangkapan belum cukup untuk menampilkan rekomendasi zona potensial.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl bg-[#EEF2FF]/75 dark:bg-[#16203a] border border-[#E0E7FF] dark:border-indigo-500/25 p-5 sm:p-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Left Identity + Button */}
        <div className="lg:col-span-5 min-w-0">
          <div className="text-[12.5px] font-semibold text-[#4F46E5] dark:text-indigo-300">
            {activeRank === 1
              ? "Paling direkomendasikan saat ini"
              : `Zona dipilih · Peringkat #${activeRank}`}
          </div>
          <div className="text-[28px] sm:text-[34px] font-extrabold tracking-tight text-ink dark:text-white leading-tight mt-1">
            WPP {cleanWppCode(activeWpp.wpp_code) || activeWpp.wpp_code}
          </div>
          <p className="m-0 text-[13px] text-subtext dark:text-[#98a6c0] mt-1 leading-snug">
            {getSpotlightSubheading(activeWpp)}
          </p>

          {(role === "owner" || role === "captain") && (
            <button
              type="button"
              onClick={() => onOpenRelocation(activeWpp)}
              className="mt-4 inline-flex items-center justify-center px-4 py-2 rounded-md bg-white dark:bg-[#0f1729] border border-[#D1D5DB] dark:border-[#2a3753] hover:border-[#4F46E5] dark:hover:border-indigo-400 text-[12.5px] font-semibold text-ink dark:text-white shadow-2xs transition-colors cursor-pointer"
            >
              Pilih zona ini
            </button>
          )}
        </div>

        {/* Right Metrics + 12-Month Peak Season Heatmap */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="grid grid-cols-3 gap-4 items-start">
            <div>
              <div className="text-[11.5px] text-subtext dark:text-[#98a6c0] font-medium">
                Skor potensi
              </div>
              <div className="text-[28px] sm:text-[32px] font-extrabold tabular-nums text-[#4F46E5] dark:text-indigo-400 leading-tight mt-1">
                {activeWpp.score}
              </div>
            </div>

            <div>
              <div className="text-[11.5px] text-subtext dark:text-[#98a6c0] font-medium">
                Target
              </div>
              <div className="text-[17px] sm:text-[20px] font-bold tabular-nums text-ink dark:text-white leading-tight mt-1.5">
                {activeWpp.estimated_monthly_tonnage > 0
                  ? `${Number(activeWpp.estimated_monthly_tonnage).toLocaleString("id-ID", { maximumFractionDigits: 2 })} ton`
                  : "—"}
              </div>
              {activeWpp.dominant_species &&
                activeWpp.dominant_species !== "Belum ada laporan" && (
                  <div className="text-[11px] text-subtext dark:text-slate-400 truncate mt-0.5">
                    {activeWpp.dominant_species}
                  </div>
                )}
            </div>

            <div>
              <div className="text-[11.5px] text-subtext dark:text-[#98a6c0] font-medium">
                Kuota terpakai
              </div>
              <div className="text-[17px] sm:text-[20px] font-bold tabular-nums text-ink dark:text-white leading-tight mt-1.5">
                {activeWpp.quota_utilization_pct}%
              </div>
            </div>
          </div>

          <div>
            <div className="text-[11.5px] text-subtext dark:text-[#98a6c0] font-medium mb-2">
              Musim puncak
            </div>
            <div className="grid grid-cols-12 gap-1.5">
              {MONTH_LETTERS.map((letter, idx) => {
                const intensity = peakHeatmap[idx] ?? 0;
                const cellClass =
                  intensity === 2
                    ? "bg-[#4F46E5] dark:bg-indigo-500 border-transparent text-white font-bold shadow-2xs"
                    : intensity === 1
                      ? "bg-[#A5B4FC]/65 dark:bg-indigo-500/35 border-transparent text-[#312E81] dark:text-indigo-200"
                      : "bg-white/40 dark:bg-slate-800/40 border border-dashed border-[#CBD5E1] dark:border-slate-700 text-faint";

                return (
                  <div key={idx} className="flex flex-col items-center gap-1">
                    <div
                      className={`w-full h-5 sm:h-6 rounded-sm transition-colors ${cellClass}`}
                    />
                    <span
                      className={`text-[10px] font-medium leading-none ${
                        intensity === 2
                          ? "text-[#4F46E5] dark:text-indigo-300 font-bold"
                          : "text-faint dark:text-slate-400"
                      }`}
                    >
                      {letter}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
