import { useEffect, useState } from "react";
import {
  BarChart3,
  ClipboardList,
  Coins,
  Cpu,
  Fish,
  Link2,
  Scale,
  Ship,
  Users,
} from "lucide-react";
import {
  BottomMiniStatsRow,
  DashboardPageHeader,
  DropXGradientKpiCard,
  IotCatchesTrendCard,
  LiveSystemActivityCard,
  PnbpChart,
  QuickModulesGrid,
  type QuickModuleItem,
  QuotaPipelineCard,
  RecentCatchesDropXCard,
  ShipQuotaPerformanceCard,
  WppProgressListCard,
  WppVerticalBarChart,
} from "../../components/dashboard";
import { blockchainService } from "../../services/blockchain";
import type { BlockchainBlock } from "../../services/blockchain/types";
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
  formatRupiah,
  formatWeight,
} from "../../utils";

interface SuperAdminMetrics {
  totalShipsCount: number;
  totalOwnersCount: number;
  totalCatchesCount: number;
  totalVolumeKg: number;
  rawTotalPnbp: number;
  totalPnbpStr: string;
  iotDevicesCount: number;
  activeScalesCount: number;
  pendingReadingsCount: number;
  criticalShipsCount: number;
  totalBlocks: number;
  blockchainValid: boolean;
  speciesCount: number;
  areasCount: number;
  averageQuotaPct: number;
}

const ADMIN_QUICK_MODULES: QuickModuleItem[] = [
  {
    title: "Armada Kapal",
    subtitle: "Registrasi & SIPI",
    to: "/admin/ships",
    Icon: Ship,
    iconBg: "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400",
  },
  {
    title: "Timbangan IoT",
    subtitle: "Live dermaga",
    to: "/admin/scales",
    Icon: Scale,
    iconBg: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400",
  },
  {
    title: "Tangkapan",
    subtitle: "Laporan & volume",
    to: "/admin/catches",
    Icon: ClipboardList,
    iconBg: "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400",
  },
  {
    title: "Kuota & PNBP",
    subtitle: "Kuota, tarif & AI",
    to: "/admin/quota",
    Icon: BarChart3,
    iconBg: "bg-purple-50 text-purple-600 dark:bg-purple-500/15 dark:text-purple-400",
  },
  {
    title: "Blockchain",
    subtitle: "Audit & ledger",
    to: "/admin/blockchain",
    Icon: Link2,
    iconBg: "bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400",
  },
  {
    title: "Pengguna",
    subtitle: "Staf & nahkoda",
    to: "/admin/users",
    Icon: Users,
    iconBg: "bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400",
  },
];

export function SuperAdminDashboard() {
  const [loading, setLoading] = useState(true);
  const [hasDashboardData, setHasDashboardData] = useState(false);
  const [metrics, setMetrics] = useState<SuperAdminMetrics>({
    totalShipsCount: 0,
    totalOwnersCount: 0,
    totalCatchesCount: 0,
    totalVolumeKg: 0,
    rawTotalPnbp: 0,
    totalPnbpStr: "Rp 0",
    iotDevicesCount: 0,
    activeScalesCount: 0,
    pendingReadingsCount: 0,
    criticalShipsCount: 0,
    totalBlocks: 0,
    blockchainValid: true,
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
  const [blocks, setBlocks] = useState<BlockchainBlock[]>([]);

  useEffect(() => {
    let ignore = false;

    async function loadSuperStats() {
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
          chainBlocks,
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
          blockchainService.getBlocks().catch(() => [] as BlockchainBlock[]),
        ]);

        if (ignore) return;

        const dashOk = Boolean(dashData && dashData.status === "success");
        setHasDashboardData(dashOk);

        const sortedCatches = [...allCatches].sort((a, b) => {
          const tA = a.catch_date ? new Date(a.catch_date).getTime() : 0;
          const tB = b.catch_date ? new Date(b.catch_date).getTime() : 0;
          return tB - tA;
        });

        const totalVolumeFromCatches = calculateCatchTotalVolume(allCatches);
        const totalPnbpFromCatches = allCatches.reduce((acc, c) => {
          const sum = (c.catch_details || []).reduce(
            (s, d) => s + (Number(d.pnbp) || 0),
            0,
          );
          return acc + sum;
        }, 0);

        const rawTotalPnbp = dashOk
          ? dashData!.kpi.total_pnbp
          : totalPnbpFromCatches;

        const activeScales = iotDevices.filter((d) => d.is_active !== false);
        const criticalShipsFromDash = dashOk
          ? dashData!.critical_quota_ships || []
          : [];
        const criticalFromShips = allShips.filter(
          (s) =>
            s.current_year_quota &&
            typeof s.current_year_quota.quota_percentage === "number" &&
            s.current_year_quota.quota_percentage < 15,
        ).length;

        const avgQuotaPct =
          allShips.length > 0 ? calculateAverageRemainingQuota(allShips) : 0;

        setMetrics({
          totalShipsCount: dashOk ? dashData!.kpi.total_ships : allShips.length,
          totalOwnersCount: dashOk ? dashData!.kpi.total_owners : 0,
          totalCatchesCount: dashOk
            ? dashData!.kpi.total_catches
            : allCatches.length,
          totalVolumeKg: dashOk
            ? dashData!.kpi.total_volume_kg
            : totalVolumeFromCatches,
          rawTotalPnbp,
          totalPnbpStr: formatRupiah(rawTotalPnbp, true),
          iotDevicesCount: iotDevices.length,
          activeScalesCount: activeScales.length,
          pendingReadingsCount: pendingReadings.length,
          criticalShipsCount: dashOk
            ? criticalShipsFromDash.filter(
                (s) => s.status === "Kritis" || s.quota_percentage < 15,
              ).length
            : criticalFromShips,
          totalBlocks: dashOk
            ? dashData!.blockchain.total_blocks
            : chainBlocks.length,
          blockchainValid: dashOk ? dashData!.blockchain.is_valid : true,
          speciesCount: speciesList.length,
          areasCount: areasList.length,
          averageQuotaPct: Math.round(avgQuotaPct),
        });

        const wppFromDash = dashOk ? dashData!.wpp_distribution || [] : [];
        const fallbackWppMap = new Map<
          string,
          AdminDashboardData["wpp_distribution"][number]
        >();
        if (wppFromDash.length === 0 && allCatches.length > 0) {
          for (const c of allCatches) {
            for (const d of c.catch_details || []) {
              const code = String(d.wpp_name || "573").trim();
              const existing = fallbackWppMap.get(code) || {
                wpp_code: code,
                wpp_name: code,
                total_volume_kg: 0,
                transaction_count: 0,
              };
              existing.total_volume_kg += Number(d.quantity) || 0;
              existing.transaction_count += 1;
              fallbackWppMap.set(code, existing);
            }
          }
        }

        setMonthlySeries(dashOk ? dashData!.monthly_pnbp_chart || [] : []);
        setWppDistribution(
          wppFromDash.length > 0 ? wppFromDash : Array.from(fallbackWppMap.values()),
        );
        setCriticalShips(criticalShipsFromDash);
        setShips(allShips);
        setCatches(sortedCatches);
        setReadings(allReadings);
        setBlocks(chainBlocks);
      } catch {
        // Keeps safe default state
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    loadSuperStats();
    return () => {
      ignore = true;
    };
  }, []);

  const useCentralizedSeries = loading || hasDashboardData;

  return (
    <div className="flex flex-col gap-5">
      {/* Header Breadcrumb + Greeting (DropX Dashboard Header) */}
      <DashboardPageHeader
        subtitle="Selamat datang kembali! Berikut ringkasan tata kelola perikanan nasional lintas unit."
      />

      {/* Row 1: 4 Colorful Gradient KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <DropXGradientKpiCard
          label="Penerimaan PNBP"
          value={metrics.totalPnbpStr}
          trendValue="PP 85/2021"
          trendLabel="akumulasi nasional"
          tone="indigo"
          Icon={Coins}
          to="/admin/quota"
          loading={loading}
        />
        <DropXGradientKpiCard
          label="Total Armada Kapal"
          value={formatNumber(metrics.totalShipsCount)}
          trendValue={formatNumber(metrics.totalOwnersCount)}
          trendLabel="pemilik terdaftar"
          tone="emerald"
          Icon={Ship}
          to="/admin/ships"
          loading={loading}
        />
        <DropXGradientKpiCard
          label="Total Hasil Tangkapan"
          value={formatWeight(metrics.totalVolumeKg)}
          trendValue={formatNumber(metrics.totalCatchesCount)}
          trendLabel="laporan tercatat"
          tone="cyan"
          Icon={Fish}
          to="/admin/catches"
          loading={loading}
        />
        <DropXGradientKpiCard
          label="Timbangan IoT Aktif"
          value={`${formatNumber(metrics.activeScalesCount)}/${formatNumber(metrics.iotDevicesCount)}`}
          trendValue={formatNumber(metrics.pendingReadingsCount)}
          trendLabel="antrean pending"
          tone="coral"
          Icon={Cpu}
          to="/admin/iot-devices"
          loading={loading}
        />
      </div>

      {/* Row 2: 6 Quick-Access Mini Module Cards */}
      <QuickModulesGrid modules={ADMIN_QUICK_MODULES} />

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
          />
        </div>
        <div className="lg:col-span-5">
          <WppVerticalBarChart
            distribution={wppDistribution}
            loading={loading}
          />
        </div>
      </div>

      {/* Row 4: Horizontal Quota Pipeline + Dual Spline Catch/IoT Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <QuotaPipelineCard ships={ships} loading={loading} />
        <IotCatchesTrendCard
          catches={catches}
          readings={readings}
          pendingCount={metrics.pendingReadingsCount}
          criticalShipsCount={metrics.criticalShipsCount}
          activeScalesCount={metrics.activeScalesCount}
          totalBlocks={metrics.totalBlocks}
          loading={loading}
        />
      </div>

      {/* Row 5: Performa Kuota Kapal (Table) + Kontribusi Wilayah WPP (Progress Bars) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ShipQuotaPerformanceCard
          ships={ships}
          criticalShips={criticalShips}
          loading={loading}
        />
        <WppProgressListCard
          distribution={wppDistribution}
          loading={loading}
        />
      </div>

      {/* Row 6: Tangkapan Terbaru + Aktivitas Sistem Live */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <RecentCatchesDropXCard catches={catches} loading={loading} />
        <LiveSystemActivityCard
          catches={catches}
          readings={readings}
          blocks={blocks}
          loading={loading}
        />
      </div>

      {/* Row 7: Bottom 4 Compact Mini Stats Strip */}
      <BottomMiniStatsRow
        speciesCount={metrics.speciesCount}
        areasCount={metrics.areasCount}
        totalBlocks={metrics.totalBlocks}
        blockchainValid={metrics.blockchainValid}
        averageQuotaPct={metrics.averageQuotaPct}
        loading={loading}
      />
    </div>
  );
}
