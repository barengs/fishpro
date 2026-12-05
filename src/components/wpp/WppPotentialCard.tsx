import { useEffect, useState } from "react";
import {
  CheckCircle2,
  MapPin,
  Send,
  ShieldAlert,
  X,
} from "lucide-react";
import { dashboardService } from "../../services/dashboard";
import type { WppPotentialItem } from "../../services/dashboard/types";
import { WPP_REAL_POLYGONS } from "../map/wppRealPolygons";
import { LoadingButtonContent } from "../ui";

interface WppPotentialCardProps {
  initialRankings?: WppPotentialItem[];
  role?: "owner" | "captain" | "admin" | "regulator";
  shipName?: string;
  shipReg?: string;
  currentWpp?: string;
}

const MONTH_LETTERS = [
  "J",
  "F",
  "M",
  "A",
  "M",
  "J",
  "J",
  "A",
  "S",
  "O",
  "N",
  "D",
];

const MONTH_ALIASES: Array<{ tokens: string[]; idx: number }> = [
  { tokens: ["januari", "jan"], idx: 0 },
  { tokens: ["februari", "feb"], idx: 1 },
  { tokens: ["maret", "mar"], idx: 2 },
  { tokens: ["april", "apr"], idx: 3 },
  { tokens: ["mei", "may"], idx: 4 },
  { tokens: ["juni", "jun"], idx: 5 },
  { tokens: ["juli", "jul"], idx: 6 },
  { tokens: ["agustus", "agu", "aug"], idx: 7 },
  { tokens: ["september", "sep"], idx: 8 },
  { tokens: ["oktober", "okt", "oct"], idx: 9 },
  { tokens: ["november", "nov"], idx: 10 },
  { tokens: ["desember", "des", "dec"], idx: 11 },
];

function cleanWppCode(raw?: string): string {
  return String(raw || "")
    .toUpperCase()
    .replace(/WPPNRI|WPP|NRI|-|\s+/g, "")
    .trim();
}

function getOceanCaption(item: { ocean?: string; wpp_name?: string; code?: string }): string {
  const raw = (item.ocean || item.wpp_name || "").trim();
  if (!raw) return `Wilayah WPP ${item.code || ""}`;
  return raw.replace(/^Perairan\s+/i, "");
}

function getSpotlightSubheading(item: WppPotentialItem): string {
  const raw = (item.ocean || item.wpp_name || "").trim();
  if (!raw) return "Perairan Indonesia";
  if (/^(Perairan|Samudera|Laut|Teluk|Selat)/i.test(raw)) {
    return /^Perairan/i.test(raw) ? raw : `Perairan ${raw}`;
  }
  return raw;
}

/**
 * Returns a 12-month array with intensities:
 * 2 = primary peak month, 1 = shoulder/adjacent month, 0 = inactive.
 */
function parsePeakMonthsToHeatmap(peakMonths?: string): number[] {
  const result = new Array<number>(12).fill(0);
  if (!peakMonths) return result;
  const text = peakMonths.toLowerCase();
  if (text.includes("belum") || text.includes("tidak")) return result;
  if (text.includes("sepanjang")) {
    return new Array<number>(12).fill(2);
  }

  const matchedIndices: number[] = [];
  for (const entry of MONTH_ALIASES) {
    if (entry.tokens.some((tok) => new RegExp(`\\b${tok}\\b`, "i").test(text))) {
      matchedIndices.push(entry.idx);
    }
  }

  if (matchedIndices.length === 0) return result;

  // Handle range like "Maret - Mei" or "Apr–Jun"
  if (matchedIndices.length === 2 && /[-–]|s\.?d|hingga|sampai/i.test(text)) {
    const [start, end] = matchedIndices;
    if (start <= end) {
      for (let i = start; i <= end; i++) result[i] = 2;
    } else {
      for (let i = start; i < 12; i++) result[i] = 2;
      for (let i = 0; i <= end; i++) result[i] = 2;
    }
  } else {
    for (const idx of matchedIndices) {
      result[idx] = 2;
    }
  }

  // Add subtle shoulder highlight next to active peaks matching mockup
  const basePeaks = [...result];
  for (let i = 0; i < 12; i++) {
    if (basePeaks[i] === 2) {
      const prev = (i + 11) % 12;
      const next = (i + 1) % 12;
      if (result[prev] === 0) result[prev] = 1;
      if (result[next] === 0) result[next] = 1;
    }
  }

  return result;
}

interface BarStyleConfig {
  fillClass: string;
  activeBorderClass: string;
  activeCircleClass: string;
  activeLabelClass: string;
  inactiveCircleBorder: string;
}

const RANK_BAR_STYLES: BarStyleConfig[] = [
  {
    fillClass:
      "bg-[#C7D2FE] text-[#1E1B4B] dark:bg-indigo-500/75 dark:text-white",
    activeBorderClass: "border-2 border-[#4F46E5] dark:border-indigo-400",
    activeCircleClass:
      "bg-[#4F46E5] dark:bg-indigo-500 text-white border-2 border-[#4F46E5] dark:border-indigo-400 shadow-sm",
    activeLabelClass: "text-[#4F46E5] dark:text-indigo-400",
    inactiveCircleBorder:
      "border-2 border-[#4F46E5] dark:border-indigo-400 text-[#4F46E5] dark:text-indigo-300",
  },
  {
    fillClass:
      "bg-[#A7F3D0] text-[#064E3B] dark:bg-emerald-500/70 dark:text-white",
    activeBorderClass: "border-2 border-[#10B981] dark:border-emerald-400",
    activeCircleClass:
      "bg-[#10B981] dark:bg-emerald-500 text-white border-2 border-[#10B981] dark:border-emerald-400 shadow-sm",
    activeLabelClass: "text-[#059669] dark:text-emerald-400",
    inactiveCircleBorder:
      "border-2 border-[#10B981] dark:border-emerald-400 text-ink dark:text-emerald-200",
  },
  {
    fillClass:
      "bg-[#BAE6FD] text-[#0C4A6E] dark:bg-cyan-500/70 dark:text-white",
    activeBorderClass: "border-2 border-[#0284C7] dark:border-cyan-400",
    activeCircleClass:
      "bg-[#0284C7] dark:bg-cyan-500 text-white border-2 border-[#0284C7] dark:border-cyan-400 shadow-sm",
    activeLabelClass: "text-[#0284C7] dark:text-cyan-400",
    inactiveCircleBorder:
      "border-2 border-[#0284C7] dark:border-cyan-400 text-ink dark:text-cyan-200",
  },
  {
    fillClass:
      "bg-[#DBEAFE] text-[#1E3A8A] dark:bg-blue-500/70 dark:text-white",
    activeBorderClass: "border-2 border-[#2563EB] dark:border-blue-400",
    activeCircleClass:
      "bg-[#2563EB] dark:bg-blue-500 text-white border-2 border-[#2563EB] dark:border-blue-400 shadow-sm",
    activeLabelClass: "text-[#2563EB] dark:text-blue-400",
    inactiveCircleBorder:
      "border-2 border-[#2563EB] dark:border-blue-400 text-ink dark:text-blue-200",
  },
  {
    fillClass:
      "bg-[#FDE68A] text-[#78350F] dark:bg-amber-500/75 dark:text-white",
    activeBorderClass: "border-2 border-[#D97706] dark:border-amber-400",
    activeCircleClass:
      "bg-[#D97706] dark:bg-amber-500 text-white border-2 border-[#D97706] dark:border-amber-400 shadow-sm",
    activeLabelClass: "text-[#D97706] dark:text-amber-400",
    inactiveCircleBorder:
      "border-2 border-[#D97706] dark:border-amber-400 text-ink dark:text-amber-200",
  },
];

const NEUTRAL_BAR_STYLE: BarStyleConfig = {
  fillClass:
    "bg-[#DCE3EA] text-[#1E293B] dark:bg-slate-700/85 dark:text-slate-100",
  activeBorderClass: "border-2 border-[#4F46E5] dark:border-indigo-400",
  activeCircleClass:
    "bg-[#4F46E5] dark:bg-indigo-500 text-white border-2 border-[#4F46E5] dark:border-indigo-400 shadow-sm",
  activeLabelClass: "text-[#4F46E5] dark:text-indigo-400",
  inactiveCircleBorder:
    "border-2 border-[#CBD5E1] dark:border-slate-600 text-ink dark:text-slate-200",
};

export function WppPotentialCard({
  initialRankings,
  role = "owner",
  shipName,
  shipReg,
  currentWpp = "WPP 712",
}: WppPotentialCardProps) {
  const [fetchedRankings, setFetchedRankings] = useState<WppPotentialItem[] | null>(
    null,
  );
  const [fetchDone, setFetchDone] = useState(false);
  const [selectedCode, setSelectedCode] = useState<string | null>(
    initialRankings?.[0]?.wpp_code ?? null,
  );
  const [selectedRelocation, setSelectedRelocation] =
    useState<WppPotentialItem | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (initialRankings && initialRankings.length >= 11) {
      return;
    }

    let ignore = false;
    dashboardService
      .getWppPotentialForecast()
      .then((res) => {
        if (!ignore && res && Array.isArray(res.rankings) && res.rankings.length > 0) {
          setFetchedRankings(res.rankings);
        }
      })
      .catch(() => {
        // Fallback to initialRankings or empty state
      })
      .finally(() => {
        if (!ignore) setFetchDone(true);
      });

    return () => {
      ignore = true;
    };
  }, [initialRankings]);

  const rawRankings =
    fetchedRankings && fetchedRankings.length > 0
      ? fetchedRankings
      : initialRankings || [];
  const loading =
    rawRankings.length === 0 &&
    !fetchDone &&
    (!initialRankings || initialRankings.length === 0);

  const sortedAllRankings = [...rawRankings].sort(
    (a, b) => (Number(b.score) || 0) - (Number(a.score) || 0),
  );

  const hasData = sortedAllRankings.some((w) => (Number(w.score) || 0) > 0);
  const topWpp = sortedAllRankings[0];
  const activeWpp =
    sortedAllRankings.find((w) => w.wpp_code === selectedCode) || topWpp;
  const activeRank = activeWpp
    ? sortedAllRankings.findIndex((w) => w.wpp_code === activeWpp.wpp_code) + 1
    : 1;

  const emptyColumns =
    sortedAllRankings.length >= 11
      ? sortedAllRankings.map((w) => ({
          code: cleanWppCode(w.wpp_code) || w.wpp_code,
          ocean: getOceanCaption({ ocean: w.ocean, wpp_name: w.wpp_name, code: w.wpp_code }),
        }))
      : WPP_REAL_POLYGONS.map((w) => {
          const fromApi = sortedAllRankings.find(
            (r) => cleanWppCode(r.wpp_code) === w.code,
          );
          return {
            code: w.code,
            ocean: fromApi
              ? getOceanCaption({ ocean: fromApi.ocean, wpp_name: fromApi.wpp_name, code: w.code })
              : w.name,
          };
        });

  const peakHeatmap = activeWpp
    ? parsePeakMonthsToHeatmap(activeWpp.peak_months)
    : new Array<number>(12).fill(0);

  const handleOpenRelocation = (wpp: WppPotentialItem) => {
    setSelectedRelocation(wpp);
    setSuccessMsg(null);
  };

  const handleConfirmRelocation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRelocation) return;
    setSubmitting(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 800));
      setSuccessMsg(
        `Permohonan mutasi kapal ke WPP ${selectedRelocation.wpp_code} (${selectedRelocation.ocean}) berhasil diajukan! Menunggu verifikasi regulator KKP.`,
      );
      setTimeout(() => {
        setSelectedRelocation(null);
        setSuccessMsg(null);
      }, 2500);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <section className="bg-white dark:bg-[#0f1729] border border-[#E5E7EB] dark:border-[#1f2a42] rounded-2xl p-5 sm:p-6 shadow-subtle animate-pulse">
        <div className="h-5 bg-slate-200 dark:bg-slate-700 rounded-lg w-1/3 mb-5" />
        <div className="h-36 bg-slate-100 dark:bg-slate-800 rounded-2xl mb-6" />
        <div className="h-56 bg-slate-100 dark:bg-slate-800 rounded-xl" />
      </section>
    );
  }

  return (
    <section className="bg-white dark:bg-[#0f1729] border border-[#E5E7EB] dark:border-[#1f2a42] rounded-2xl p-5 sm:p-6 flex flex-col gap-6 shadow-subtle">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="m-0 text-[16px] sm:text-[17px] font-bold text-ink dark:text-[#e8edf7] tracking-tight">
          Prediksi Potensi Zona Penangkapan (WPP)
        </h2>
        {hasData && (
          <span className="text-[12px] text-subtext dark:text-[#98a6c0] font-medium">
            Skor potensi, 0–100
          </span>
        )}
      </div>

      {/* Section 1: Spotlight Recommendation OR Empty Dashed Card */}
      {hasData && activeWpp ? (
        <div className="rounded-2xl bg-[#EEF2FF]/75 dark:bg-[#16203a] border border-[#E0E7FF] dark:border-indigo-500/25 p-5 sm:p-6">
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
                  onClick={() => handleOpenRelocation(activeWpp)}
                  className="mt-4 inline-flex items-center justify-center px-4 py-2 rounded-lg bg-white dark:bg-[#0f1729] border border-[#D1D5DB] dark:border-[#2a3753] hover:border-[#4F46E5] dark:hover:border-indigo-400 text-[12.5px] font-semibold text-ink dark:text-white shadow-2xs transition-colors cursor-pointer"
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
      ) : (
        <div className="rounded-2xl border border-dashed border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-[#0f1729] p-5 sm:p-6">
          <div className="text-[13px] font-bold text-[#4F46E5] dark:text-indigo-400">
            Rekomendasi teratas
          </div>
          <p className="m-0 text-[13.5px] text-subtext dark:text-[#98a6c0] mt-2 leading-relaxed max-w-lg">
            Data tangkapan belum cukup untuk menampilkan rekomendasi zona potensial.
          </p>
        </div>
      )}

      {/* Section 2: Vertical Column Leaderboard Chart OR Dashed Empty Columns */}
      {hasData ? (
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
                const isSelected = activeWpp?.wpp_code === w.wpp_code;
                const styleCfg = RANK_BAR_STYLES[idx] ?? NEUTRAL_BAR_STYLE;
                const barHeightPct =
                  (Number(w.score) || 0) > 0
                    ? Math.max(
                        20,
                        Math.min(100, Math.round(Number(w.score) || 0)),
                      )
                    : 14;

                return (
                  <button
                    key={w.wpp_code}
                    type="button"
                    onClick={() => setSelectedCode(w.wpp_code)}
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
                        className={`w-[50px] sm:w-[56px] rounded-t-lg rounded-b-none flex items-start justify-center pt-2 transition-all duration-300 ${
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
      ) : (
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
                    <div className="w-[50px] sm:w-[56px] h-[108px] rounded-t-lg rounded-b-none border border-b-0 border-dashed border-[#CBD5E1] dark:border-slate-700 bg-transparent flex items-start justify-center pt-3">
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
      )}

      {/* Relocation Request Modal */}
      {selectedRelocation && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#09090B]/35 backdrop-blur-[2px] animate-in fade-in duration-150"
        >
          <div className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-slate-800 rounded-2xl w-full max-w-md p-5 sm:p-6 shadow-popover relative">
            <button
              type="button"
              onClick={() => setSelectedRelocation(null)}
              aria-label="Tutup modal"
              className="absolute top-4 right-4 text-subtext hover:text-ink dark:text-slate-400 dark:hover:text-white p-1 rounded-lg hover:bg-[#F9FAFB] dark:hover:bg-slate-800 transition-colors border-none bg-transparent cursor-pointer"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-8 h-8 rounded-lg bg-[#F9FAFB] dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 text-charcoal dark:text-slate-200 flex items-center justify-center shrink-0">
                <MapPin size={16} />
              </div>
              <div>
                <h3 className="m-0 text-base font-bold text-ink dark:text-white">
                  Permohonan Mutasi WPP
                </h3>
                <p className="m-0 text-xs text-subtext dark:text-slate-400">
                  Ajukan perpindahan zona tangkapan ke regulator KKP.
                </p>
              </div>
            </div>

            {successMsg ? (
              <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs flex items-center gap-3">
                <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
                <span>{successMsg}</span>
              </div>
            ) : (
              <form onSubmit={handleConfirmRelocation} className="flex flex-col gap-3.5">
                <div className="p-3 rounded-xl bg-[#F9FAFB] dark:bg-slate-800/60 border border-[#E5E7EB] dark:border-slate-800 text-xs flex flex-col gap-1.5">
                  <div className="flex justify-between">
                    <span className="text-subtext dark:text-slate-400">Kapal:</span>
                    <span className="font-semibold text-ink dark:text-white">
                      {shipName || "Armada Utama"} ({shipReg || "REG-AKTIF"})
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-subtext dark:text-slate-400">WPP Asal Saat Ini:</span>
                    <span className="font-semibold text-ink dark:text-white">{currentWpp}</span>
                  </div>
                  <div className="flex justify-between border-t border-[#E5E7EB] dark:border-slate-800 pt-1.5">
                    <span className="text-subtext dark:text-slate-400">WPP Tujuan Rekomendasi:</span>
                    <span className="font-semibold text-brand-600 dark:text-brand-400">
                      WPP {selectedRelocation.wpp_code} ({selectedRelocation.ocean})
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink dark:text-white mb-1">
                    Alasan Pengajuan Pemindahan:
                  </label>
                  <textarea
                    rows={2}
                    defaultValue={`Mengoptimalkan tangkapan mengikuti musim puncak biomassa di WPP ${selectedRelocation.wpp_code} (Potensi AI: ${selectedRelocation.score}%).`}
                    className="w-full text-xs p-2.5 rounded-lg border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-800 text-ink dark:text-white focus:outline-hidden focus:border-brand-600"
                  />
                </div>

                <div className="flex items-center gap-2 p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-900/50 text-[11px] text-amber-800 dark:text-amber-300">
                  <ShieldAlert size={14} className="shrink-0" />
                  <span>
                    Pengajuan ini akan diperiksa oleh pengawas pelabuhan sesuai sisa kuota di WPP tujuan.
                  </span>
                </div>

                <div className="flex items-center justify-end gap-2 mt-2">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setSelectedRelocation(null)}
                    className="px-3 py-1.5 rounded-lg border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-gray-50 text-xs font-medium text-ink dark:text-white cursor-pointer disabled:opacity-50"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    aria-busy={submitting || undefined}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-subtle disabled:opacity-50 cursor-pointer"
                  >
                    <LoadingButtonContent
                      loading={submitting}
                      spinnerSize={14}
                      gapClassName="gap-1.5"
                    >
                      <Send size={13} />
                      <span>Kirim Permohonan</span>
                    </LoadingButtonContent>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
