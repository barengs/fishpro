import { useEffect, useState } from "react";
import {
  Anchor,
  BarChart3,
  ClipboardList,
  Coins,
  Compass,
  Fish,
  Ship,
  UserCheck,
} from "lucide-react";
import {
  buildMonthlyPnbpSeriesFromCatches,
  buildWppDistributionFromCatches,
  calculateTotalCatchPnbp,
  countCriticalShips,
  DashboardPageHeader,
  DropXGradientKpiCard,
  DropXMiniStatsStrip,
  type MiniStatItem,
  PnbpChart,
  QuickModulesGrid,
  type QuickModuleItem,
  RecentCatchesDropXCard,
  type RecentCatchDisplayItem,
  sortCatchesLatest,
  WppVerticalBarChart,
} from "../../components/dashboard";
import { FleetTable } from "./components/FleetTable";
import { OwnerShipQuotaCard } from "./components/OwnerShipQuotaCard";
import { PnbpPredictionBars } from "./components/PnbpPredictionBars";
import { WppPotentialCard } from "../../components/wpp";
import { shipsService, type Ship as ShipType } from "../../services/ships";
import { catchesService, type FishCatch } from "../../services/catches";
import { authService } from "../../services/auth";
import { dashboardService } from "../../services/dashboard";
import type {
  AdminDashboardData,
  OwnerDashboardData,
  WppPotentialItem,
} from "../../services/dashboard/types";
import {
  calculateAverageRemainingQuota,
  calculateCatchTotalVolume,
  formatNumber,
  formatRupiah,
  formatWeight,
} from "../../utils";

interface OwnerMetrics {
  shipsCount: number;
  activeShipsCount: number;
  unassignedCaptainsCount: number;
  catchesCount: number;
  catchStr: string;
  rawTotalPnbp: number;
  pnbpStr: string;
  avgQuota: number;
  safeShipsCount: number;
  criticalShipsCount: number;
}

export function OwnerDashboard() {
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState<OwnerMetrics>({
    shipsCount: 0,
    activeShipsCount: 0,
    unassignedCaptainsCount: 0,
    catchesCount: 0,
    catchStr: "0 kg",
    rawTotalPnbp: 0,
    pnbpStr: "Rp 0",
    avgQuota: 0,
    safeShipsCount: 0,
    criticalShipsCount: 0,
  });
  const [ships, setShips] = useState<ShipType[]>([]);
  const [ownerCatches, setOwnerCatches] = useState<FishCatch[]>([]);
  const [recentLandings, setRecentLandings] = useState<
    OwnerDashboardData["recent_landings"]
  >([]);
  const [wppRankings, setWppRankings] = useState<WppPotentialItem[]>([]);

  const currentUser = authService.getStoredUser();
  const currentOwnerKey = `${currentUser?.id || ""}-${currentUser?.profile?.name || currentUser?.username || ""}`;

  useEffect(() => {
    let ignore = false;

    async function loadOwnerStats() {
      setLoading(true);
      try {
        const user = authService.getStoredUser();

        const [dashboardData, ownerShips] = await Promise.all([
          dashboardService.getOwnerDashboard().catch(() => null),
          shipsService.getFleetForOwner(user).catch(() => []),
        ]);

        if (ignore) return;
        setShips(ownerShips);

        const fleetCatchesPromises = ownerShips.map((s) =>
          catchesService.getAll({ ship_id: s.id }).catch(() => []),
        );
        const catchesArrays = await Promise.all(fleetCatchesPromises);
        if (ignore) return;

        const allCatches = sortCatchesLatest(catchesArrays.flat());
        setOwnerCatches(allCatches);

        const activeShipsCount = ownerShips.filter(
          (s) => s.active !== false,
        ).length;
        const safeCount = ownerShips.filter(
          (s) =>
            s.current_year_quota &&
            typeof s.current_year_quota.quota_percentage === "number" &&
            s.current_year_quota.quota_percentage >= 50,
        ).length;
        const critCount = countCriticalShips(ownerShips);

        if (
          dashboardData &&
          dashboardData.status === "success" &&
          dashboardData.kpi
        ) {
          const kpi = dashboardData.kpi;
          setRecentLandings(dashboardData.recent_landings || []);
          setWppRankings(dashboardData.wpp_potential_ranking || []);
          setMetrics({
            shipsCount: kpi.ships_count,
            activeShipsCount: kpi.active_ships_count ?? activeShipsCount,
            unassignedCaptainsCount: kpi.unassigned_captains_count,
            catchesCount: kpi.catches_count,
            catchStr: formatWeight(kpi.total_volume_kg),
            rawTotalPnbp: kpi.total_pnbp,
            pnbpStr: formatRupiah(kpi.total_pnbp, true),
            avgQuota: kpi.average_quota_pct,
            safeShipsCount: kpi.quota_radar?.safe ?? safeCount,
            criticalShipsCount: kpi.quota_radar?.critical ?? critCount,
          });
          return;
        }

        const shipsCount = ownerShips.length;
        const unassignedCaptainsCount = ownerShips.filter(
          (s) => !s.captain,
        ).length;
        const rawVolume = calculateCatchTotalVolume(allCatches);
        const totalPnbp = calculateTotalCatchPnbp(allCatches);
        const avgQuota = calculateAverageRemainingQuota(ownerShips);

        setMetrics({
          shipsCount,
          activeShipsCount,
          unassignedCaptainsCount,
          catchesCount: allCatches.length,
          catchStr: formatWeight(rawVolume),
          rawTotalPnbp: totalPnbp,
          pnbpStr: formatRupiah(totalPnbp, true),
          avgQuota,
          safeShipsCount: safeCount,
          criticalShipsCount: critCount,
        });
      } catch {
        // Keeps safe default metrics
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadOwnerStats();

    return () => {
      ignore = true;
    };
  }, [currentOwnerKey]);

  const ownerModules: QuickModuleItem[] = [
    {
      title: "Armada Kapal",
      subtitle: `${metrics.activeShipsCount} kapal aktif`,
      to: "/owner/fleet",
      Icon: Ship,
      iconBg:
        "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400",
    },
    {
      title: "Kelola Nahkoda",
      subtitle: `${Math.max(0, metrics.shipsCount - metrics.unassignedCaptainsCount)} ditugaskan`,
      to: "/owner/captains",
      Icon: Anchor,
      iconBg:
        "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400",
    },
    {
      title: "Potensi WPP AI",
      subtitle: "Rekomendasi zona tangkap",
      Icon: Compass,
      iconBg: "bg-cyan-50 text-cyan-600 dark:bg-cyan-500/15 dark:text-cyan-400",
      onClick: () => {
        document
          .getElementById("owner-wpp-forecast")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      },
    },
    {
      title: "Profil Pemilik",
      subtitle: "Identitas & izin usaha",
      to: "/owner/profile",
      Icon: UserCheck,
      iconBg:
        "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400",
    },
  ];

  const monthlySeries: AdminDashboardData["monthly_pnbp_chart"] =
    buildMonthlyPnbpSeriesFromCatches(ownerCatches);
  const wppDistribution: AdminDashboardData["wpp_distribution"] =
    buildWppDistributionFromCatches(ownerCatches);

  const recentLandingItems: RecentCatchDisplayItem[] | undefined =
    ownerCatches.length === 0 && recentLandings && recentLandings.length > 0
      ? recentLandings.map((l, idx) => ({
          id: `${l.ship_reg}-${idx}`,
          title: l.ship_name,
          subtitle: `${l.ship_reg} · ${l.species} · ${l.date}`,
          amountText:
            l.pnbp > 0
              ? formatRupiah(l.pnbp, true)
              : `${l.quantity} ${l.unit}`,
          badgeLabel: l.seal_status || "Tercatat",
          badgeClasses:
            "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
        }))
      : undefined;

  const assignedCaptainsCount = Math.max(
    0,
    metrics.shipsCount - metrics.unassignedCaptainsCount,
  );

  const bottomMiniItems: MiniStatItem[] = [
    {
      label: "Kapal Aktif",
      value: `${formatNumber(metrics.activeShipsCount)}/${formatNumber(metrics.shipsCount)} Unit`,
      Icon: Ship,
      iconBg:
        "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400",
    },
    {
      label: "Nahkoda Bertugas",
      value: `${formatNumber(assignedCaptainsCount)} Orang`,
      Icon: Anchor,
      iconBg:
        "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400",
    },
    {
      label: "Total Laporan",
      value: `${formatNumber(metrics.catchesCount)} Log`,
      Icon: ClipboardList,
      iconBg:
        "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400",
    },
    {
      label: "Rata-rata Sisa Kuota",
      value: metrics.avgQuota > 0 ? `${metrics.avgQuota}%` : "Belum diatur",
      Icon: BarChart3,
      iconBg: "bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400",
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      {/* Header Breadcrumb + Greeting (DropX Dashboard Header) */}
      <DashboardPageHeader
        title="Dashboard Pemilik Kapal"
        subtitle="Selamat datang kembali! Ringkasan armada kapal, penugasan nahkoda, kuota, dan estimasi PNBP."
      />

      {/* Row 1: 4 Colorful Gradient KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <DropXGradientKpiCard
          label="Kapal Terdaftar"
          value={formatNumber(metrics.shipsCount)}
          trendValue={formatNumber(metrics.unassignedCaptainsCount)}
          trendLabel={
            metrics.unassignedCaptainsCount > 0
              ? "kapal tanpa nahkoda"
              : "semua bernahkoda"
          }
          tone="indigo"
          Icon={Ship}
          to="/owner/fleet"
          loading={loading}
        />
        <DropXGradientKpiCard
          label="Total Hasil Tangkapan"
          value={metrics.catchStr}
          trendValue={formatNumber(metrics.catchesCount)}
          trendLabel="laporan tercatat"
          tone="emerald"
          Icon={Fish}
          to="/owner/fleet"
          loading={loading}
        />
        <DropXGradientKpiCard
          label="Tagihan PNBP Armada"
          value={metrics.pnbpStr}
          trendValue="PP 85/2021"
          trendLabel="berat ikan & GT"
          tone="cyan"
          Icon={Coins}
          to="/owner/fleet"
          loading={loading}
        />
        <DropXGradientKpiCard
          label="Sisa Kuota Armada"
          value={metrics.avgQuota > 0 ? `${metrics.avgQuota}%` : "—"}
          trendValue={formatNumber(metrics.safeShipsCount)}
          trendLabel={
            metrics.criticalShipsCount > 0
              ? `aman · ${metrics.criticalShipsCount} kritis`
              : "kapal kuota aman"
          }
          tone="coral"
          Icon={BarChart3}
          to="/owner/fleet"
          loading={loading}
        />
      </div>

      {/* Row 2: 4 Quick-Access Owner Module Cards */}
      <QuickModulesGrid
        modules={ownerModules}
        columnsClass="grid-cols-2 lg:grid-cols-4"
      />

      {/* Row 3: AI WPP Potential Forecast */}
      <div id="owner-wpp-forecast">
        <WppPotentialCard
          initialRankings={wppRankings.length > 0 ? wppRankings : undefined}
          role="owner"
          shipName={ships[0]?.name}
          shipReg={ships[0]?.registration_number}
        />
      </div>

      {/* Row 4: Area Chart (PNBP Armada) + Vertical Bar Chart (Distribusi WPP Armada) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7">
          <PnbpChart
            monthlySeries={monthlySeries}
            totalPnbpOverride={metrics.rawTotalPnbp}
            loading={loading}
            compactHeader
            title="Tren PNBP Armada"
            detailTo="/owner/fleet"
            detailLabel="Lihat armada"
            emptyMessage="Belum ada riwayat tangkapan bulanan pada armada kapal Anda."
          />
        </div>
        <div className="lg:col-span-5">
          <WppVerticalBarChart
            distribution={wppDistribution}
            loading={loading}
            title="Tangkapan Armada per WPP"
            detailTo="/owner/fleet"
            detailLabel="Detail armada"
            emptyMessage="Belum ada sebaran tangkapan WPP untuk armada Anda."
          />
        </div>
      </div>

      {/* Row 4: Per-Ship Quota Breakdown + Proyeksi PNBP Bar Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <OwnerShipQuotaCard
          ships={ships}
          loading={loading}
          detailTo="/owner/fleet"
        />
        <PnbpPredictionBars />
      </div>

      {/* Row 5: Armada Kapal Table + Tangkapan Terbaru */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7">
          <FleetTable ships={ships.length > 0 ? ships : undefined} />
        </div>
        <div className="lg:col-span-5">
          <RecentCatchesDropXCard
            catches={ownerCatches}
            items={recentLandingItems}
            loading={loading}
            title="Tangkapan Terbaru"
            detailTo="/owner/fleet"
            detailLabel="Lihat armada"
            emptyMessage="Belum ada laporan tangkapan untuk kapal milik Anda."
          />
        </div>
      </div>

      {/* Row 7: Bottom 4 Compact Mini Stats Strip */}
      <DropXMiniStatsStrip items={bottomMiniItems} loading={loading} />
    </div>
  );
}
