import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Anchor,
  Building2,
  ClipboardList,
  Cpu,
  Fish,
  MapPin,
  Scale,
  Ship,
} from "lucide-react";
import { RoleBadge } from "../../components/ui";
import {
  buildWppDistributionFromCatches,
  calculateTotalCatchPnbp,
  countCriticalShips,
  DashboardPageHeader,
  DropXGradientKpiCard,
  DropXMiniStatsStrip,
  IotCatchesTrendCard,
  LiveSystemActivityCard,
  type MiniStatItem,
  PnbpChart,
  QuickModulesGrid,
  type QuickModuleItem,
  QuotaPipelineCard,
  RecentCatchesDropXCard,
  ShipQuotaPerformanceCard,
  sortCatchesLatest,
  WppProgressListCard,
  WppVerticalBarChart,
} from "../../components/dashboard";
import { catchesService, type FishCatch } from "../../services/catches";
import { dashboardService } from "../../services/dashboard";
import type { AdminDashboardData } from "../../services/dashboard/types";
import { fishSpeciesService } from "../../services/fish";
import { iotService, type ScaleReading } from "../../services/iot";
import { regionsService } from "../../services/regions";
import { shipsService, type Ship as ShipType } from "../../services/ships";
import {
  calculateAverageRemainingQuota,
  calculateCatchTotalVolume,
  formatNumber,
  formatWeight,
} from "../../utils";

interface StaffMetrics {
  activeShipsCount: number;
  totalShipsCount: number;
  totalOwnersCount: number;
  totalCatchesCount: number;
  totalVolumeKg: number;
  rawTotalPnbp: number;
  iotDevicesCount: number;
  activeScalesCount: number;
  pendingReadingsCount: number;
  criticalShipsCount: number;
  speciesCount: number;
  areasCount: number;
  averageQuotaPct: number;
}

const STAFF_QUICK_MODULES: QuickModuleItem[] = [
  {
    title: "Timbangan IoT",
    subtitle: "Penimbangan dermaga",
    to: "/staff/scales",
    Icon: Scale,
    iconBg: "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400",
  },
  {
    title: "Tangkapan",
    subtitle: "Laporan & volume",
    to: "/staff/catches",
    Icon: ClipboardList,
    iconBg: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400",
  },
  {
    title: "Kapal",
    subtitle: "Armada terdaftar",
    to: "/staff/ships",
    Icon: Ship,
    iconBg: "bg-cyan-50 text-cyan-600 dark:bg-cyan-500/15 dark:text-cyan-400",
  },
  {
    title: "Pemilik Kapal",
    subtitle: "Mitra & perusahaan",
    to: "/staff/owners",
    Icon: Building2,
    iconBg: "bg-purple-50 text-purple-600 dark:bg-purple-500/15 dark:text-purple-400",
  },
  {
    title: "Nahkoda",
    subtitle: "Lisensi & tugas",
    to: "/staff/captains",
    Icon: Anchor,
    iconBg: "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400",
  },
  {
    title: "Wilayah WPP",
    subtitle: "Zona tangkap",
    to: "/staff/areas",
    Icon: MapPin,
    iconBg: "bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400",
  },
];

export function StaffDashboard() {
  const [loading, setLoading] = useState(true);
  const [hasDashboardData, setHasDashboardData] = useState(false);
  const [metrics, setMetrics] = useState<StaffMetrics>({
    activeShipsCount: 0,
    totalShipsCount: 0,
    totalOwnersCount: 0,
    totalCatchesCount: 0,
    totalVolumeKg: 0,
    rawTotalPnbp: 0,
    iotDevicesCount: 0,
    activeScalesCount: 0,
    pendingReadingsCount: 0,
    criticalShipsCount: 0,
    speciesCount: 0,
    areasCount: 0,
    averageQuotaPct: 0,
  });

  const [monthlySeries, setMonthlySeries] = useState<
    AdminDashboardData["monthly_pnbp_chart"]
  >([]);
  const [wppDistribution, setWppDistribution] = useState<
    AdminDashboardData["wpp_distribution"]
  >([]);
  const [criticalShips, setCriticalShips] = useState<
    AdminDashboardData["critical_quota_ships"]
  >([]);
  const [ships, setShips] = useState<ShipType[]>([]);
  const [catches, setCatches] = useState<FishCatch[]>([]);
  const [readings, setReadings] = useState<ScaleReading[]>([]);

  useEffect(() => {
    let ignore = false;

    async function loadStaffStats() {
      setLoading(true);
      try {
        const [
          dashData,
          allShips,
          allCatches,
          iotDevices,
          allReadings,
          pendingReadings,
          speciesList,
          areasList,
        ] = await Promise.all([
          dashboardService.getAdminDashboard().catch(() => null),
          shipsService.getAll().catch(() => [] as ShipType[]),
          catchesService.getAll().catch(() => [] as FishCatch[]),
          iotService.getDevices().catch(() => []),
          iotService.getReadings().catch(() => [] as ScaleReading[]),
          iotService
            .getReadings(undefined, "pending")
            .catch(() => [] as ScaleReading[]),
          fishSpeciesService.getAll().catch(() => []),
          regionsService.getAll().catch(() => []),
        ]);

        if (ignore) return;

        const dashOk = Boolean(dashData && dashData.status === "success");
        setHasDashboardData(dashOk);

        const sortedCatches = sortCatchesLatest(allCatches);
        const totalVolumeFromCatches = calculateCatchTotalVolume(allCatches);
        const totalPnbpFromCatches = calculateTotalCatchPnbp(allCatches);
        const activeScales = iotDevices.filter((d) => d.is_active !== false);
        const criticalFromDash = dashOk
          ? dashData!.critical_quota_ships || []
          : [];
        const avgQuotaPct =
          allShips.length > 0 ? calculateAverageRemainingQuota(allShips) : 0;

        setMetrics({
          activeShipsCount: allShips.filter((s) => s.active !== false).length,
          totalShipsCount: dashOk
            ? dashData!.kpi.total_ships
            : allShips.length,
          totalOwnersCount: dashOk ? dashData!.kpi.total_owners : 0,
          totalCatchesCount: dashOk
            ? dashData!.kpi.total_catches
            : allCatches.length,
          totalVolumeKg: dashOk
            ? dashData!.kpi.total_volume_kg
            : totalVolumeFromCatches,
          rawTotalPnbp: dashOk
            ? dashData!.kpi.total_pnbp
            : totalPnbpFromCatches,
          iotDevicesCount: iotDevices.length,
          activeScalesCount: activeScales.length,
          pendingReadingsCount: pendingReadings.length,
          criticalShipsCount: dashOk
            ? criticalFromDash.filter(
                (s) => s.status === "Kritis" || s.quota_percentage < 15,
              ).length
            : countCriticalShips(allShips),
          speciesCount: speciesList.length,
          areasCount: areasList.length,
          averageQuotaPct: Math.round(avgQuotaPct),
        });

        const wppFromDash = dashOk ? dashData!.wpp_distribution || [] : [];
        setMonthlySeries(dashOk ? dashData!.monthly_pnbp_chart || [] : []);
        setWppDistribution(
          wppFromDash.length > 0
            ? wppFromDash
            : buildWppDistributionFromCatches(allCatches),
        );
        setCriticalShips(criticalFromDash);
        setShips(allShips);
        setCatches(sortedCatches);
        setReadings(allReadings);
      } catch {
        // Keeps safe default metrics
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    loadStaffStats();
    return () => {
      ignore = true;
    };
  }, []);

  const useCentralizedSeries = loading || hasDashboardData;

  const bottomMiniItems: MiniStatItem[] = [
    {
      label: "Katalog Spesies",
      value: `${formatNumber(metrics.speciesCount)} Jenis`,
      Icon: Fish,
      iconBg:
        "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400",
    },
    {
      label: "Wilayah WPP",
      value: `${formatNumber(metrics.areasCount)} Zona`,
      Icon: MapPin,
      iconBg:
        "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400",
    },
    {
      label: "Pemilik Terdaftar",
      value: `${formatNumber(metrics.totalOwnersCount)} Mitra`,
      Icon: Building2,
      iconBg:
        "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400",
    },
    {
      label: "Rata-rata Kuota",
      value: `${metrics.averageQuotaPct}%`,
      Icon: Cpu,
      iconBg: "bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400",
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      {/* Header Breadcrumb + Greeting (DropX Dashboard Header) */}
      <DashboardPageHeader
        title="Dashboard Staf Pelabuhan"
        subtitle="Selamat datang kembali! Ringkasan operasional dermaga, timbangan IoT, dan tangkapan kapal."
        badge={<RoleBadge role="admin" label="Staf Operasional" size="sm" />}
      />

      {/* Row 1: 4 Colorful Gradient KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <DropXGradientKpiCard
          label="Timbangan IoT Aktif"
          value={`${formatNumber(metrics.activeScalesCount)}/${formatNumber(metrics.iotDevicesCount)}`}
          trendValue={formatNumber(metrics.pendingReadingsCount)}
          trendLabel="antrean pending"
          tone="indigo"
          Icon={Scale}
          to="/staff/scales"
          loading={loading}
        />
        <DropXGradientKpiCard
          label="Total Armada Kapal"
          value={formatNumber(metrics.totalShipsCount)}
          trendValue={formatNumber(metrics.activeShipsCount)}
          trendLabel="kapal aktif melaut"
          tone="emerald"
          Icon={Ship}
          to="/staff/ships"
          loading={loading}
        />
        <DropXGradientKpiCard
          label="Total Berat Tangkapan"
          value={formatWeight(metrics.totalVolumeKg)}
          trendValue={formatNumber(metrics.totalCatchesCount)}
          trendLabel="laporan pemeriksaan"
          tone="cyan"
          Icon={Fish}
          to="/staff/catches"
          loading={loading}
        />
        <DropXGradientKpiCard
          label="Kuota Kapal Kritis"
          value={formatNumber(metrics.criticalShipsCount)}
          trendValue={`${metrics.averageQuotaPct}%`}
          trendLabel="rata-rata sisa kuota"
          tone="coral"
          Icon={AlertTriangle}
          to="/staff/ships"
          loading={loading}
        />
      </div>

      {/* Row 2: 6 Quick-Access Mini Module Cards */}
      <QuickModulesGrid modules={STAFF_QUICK_MODULES} />

      {/* Row 3: Area Chart (PNBP) + Vertical Bar Chart (Distribusi WPP) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7">
          <PnbpChart
            monthlySeries={useCentralizedSeries ? monthlySeries : undefined}
            totalPnbpOverride={
              hasDashboardData ? metrics.rawTotalPnbp : undefined
            }
            loading={loading}
            compactHeader
            title="Tren PNBP & Tangkapan Pelabuhan"
            detailTo="/staff/catches"
            detailLabel="Lihat laporan"
          />
        </div>
        <div className="lg:col-span-5">
          <WppVerticalBarChart
            distribution={wppDistribution}
            loading={loading}
            detailTo="/staff/areas"
          />
        </div>
      </div>

      {/* Row 4: Horizontal Quota Pipeline + Dual Spline Catch/IoT Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <QuotaPipelineCard
          ships={ships}
          loading={loading}
          detailTo="/staff/ships"
          detailLabel="Lihat armada"
        />
        <IotCatchesTrendCard
          catches={catches}
          readings={readings}
          pendingCount={metrics.pendingReadingsCount}
          criticalShipsCount={metrics.criticalShipsCount}
          activeScalesCount={metrics.activeScalesCount}
          totalBlocks={readings.length}
          stat4Label="Total Log IoT"
          loading={loading}
          detailTo="/staff/scales"
        />
      </div>

      {/* Row 5: Performa Kuota Kapal (Table) + Kontribusi Wilayah WPP (Progress Bars) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ShipQuotaPerformanceCard
          ships={ships}
          criticalShips={criticalShips}
          loading={loading}
          detailTo="/staff/ships"
        />
        <WppProgressListCard
          distribution={wppDistribution}
          loading={loading}
          detailTo="/staff/areas"
        />
      </div>

      {/* Row 6: Tangkapan Terbaru + Aktivitas Pelabuhan Live */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <RecentCatchesDropXCard
          catches={catches}
          loading={loading}
          detailTo="/staff/catches"
        />
        <LiveSystemActivityCard
          catches={catches}
          readings={readings}
          loading={loading}
          title="Aktivitas Pelabuhan"
        />
      </div>

      {/* Row 7: Bottom 4 Compact Mini Stats Strip */}
      <DropXMiniStatsStrip items={bottomMiniItems} loading={loading} />
    </div>
  );
}
