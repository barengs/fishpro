import { useEffect, useState } from "react";
import { dashboardService } from "../../services/dashboard";
import type { WppPotentialItem } from "../../services/dashboard/types";
import { WPP_REAL_POLYGONS } from "../map/wppRealPolygons";
import { WppRankingsChart } from "./WppRankingsChart";
import { WppRelocationModal } from "./WppRelocationModal";
import { WppSpotlightPanel } from "./WppSpotlightPanel";
import {
  cleanWppCode,
  getOceanCaption,
  parsePeakMonthsToHeatmap,
} from "./wppPotentialUtils";

interface WppPotentialCardProps {
  initialRankings?: WppPotentialItem[];
  role?: "owner" | "captain" | "admin" | "regulator";
  shipName?: string;
  shipReg?: string;
  currentWpp?: string;
}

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

  if (loading) {
    return (
      <section className="bg-white dark:bg-[#0f1729] border border-[#E5E7EB] dark:border-[#1f2a42] rounded-xl p-5 sm:p-6 shadow-subtle animate-pulse">
        <div className="h-5 bg-slate-200 dark:bg-slate-700 rounded-md w-1/3 mb-5" />
        <div className="h-36 bg-slate-100 dark:bg-slate-800 rounded-xl mb-6" />
        <div className="h-56 bg-slate-100 dark:bg-slate-800 rounded-lg" />
      </section>
    );
  }

  return (
    <section className="bg-white dark:bg-[#0f1729] border border-[#E5E7EB] dark:border-[#1f2a42] rounded-xl p-5 sm:p-6 flex flex-col gap-6 shadow-subtle">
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
      <WppSpotlightPanel
        hasData={hasData}
        activeWpp={activeWpp}
        activeRank={activeRank}
        peakHeatmap={peakHeatmap}
        role={role}
        onOpenRelocation={(wpp) => setSelectedRelocation(wpp)}
      />

      {/* Section 2: Vertical Column Leaderboard Chart OR Dashed Empty Columns */}
      <WppRankingsChart
        hasData={hasData}
        sortedAllRankings={sortedAllRankings}
        emptyColumns={emptyColumns}
        activeWppCode={activeWpp?.wpp_code}
        onSelectCode={(wppCode) => setSelectedCode(wppCode)}
      />

      {/* Relocation Request Modal */}
      {selectedRelocation && (
        <WppRelocationModal
          key={selectedRelocation.wpp_code}
          selectedRelocation={selectedRelocation}
          shipName={shipName}
          shipReg={shipReg}
          currentWpp={currentWpp}
          onClose={() => setSelectedRelocation(null)}
        />
      )}
    </section>
  );
}
