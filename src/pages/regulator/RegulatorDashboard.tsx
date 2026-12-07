import { useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Brain,
  Coins,
  Cpu,
  FileCheck,
  Link2,
  Scale,
  ShieldCheck,
  Ship,
} from "lucide-react";
import { AlertBanner } from "../../components/ui";
import {
  BlockchainCard,
  buildWppDistributionFromCatches,
  DashboardPageHeader,
  DropXGradientKpiCard,
  DropXMiniStatsStrip,
  IotCatchesTrendCard,
  type MiniStatItem,
  PnbpChart,
  QuickModulesGrid,
  type QuickModuleItem,
  QuotaPipelineCard,
  WppVerticalBarChart,
} from "../../components/dashboard";
import {
  QuotaAuditTable,
  type ShipQuotaItem,
} from "./components/QuotaAuditTable";
import { ManualQuotaModal } from "./components/ManualQuotaModal";
import { ComplianceOverview } from "./components/ComplianceOverview";
import { WppMapViewer } from "../../components/map/WppMapViewer";
import { shipsService, type Ship as ShipType } from "../../services/ships";
import { catchesService, type FishCatch } from "../../services/catches";
import { iotService, type ScaleReading } from "../../services/iot";
import { blockchainService } from "../../services/blockchain";
import { pnbpService } from "../../services/pnbp";
import { dashboardService } from "../../services/dashboard";
import type { AdminDashboardData } from "../../services/dashboard/types";
import { formatNumber, formatRupiah } from "../../utils";

const REGULATOR_QUICK_MODULES: QuickModuleItem[] = [
  {
    title: "Audit Kuota",
    subtitle: "Monitoring & koreksi",
    to: "/regulator/audit",
    Icon: FileCheck,
    iconBg: "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400",
  },
  {
    title: "Prediksi Kuota AI",
    subtitle: "Optimasi LSTM & NSGA",
    to: "/regulator/predict-quota",
    Icon: Brain,
    iconBg: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400",
  },
  {
    title: "Timbangan IoT",
    subtitle: "Log timbang dermaga",
    to: "/regulator/scales",
    Icon: Scale,
    iconBg: "bg-cyan-50 text-cyan-600 dark:bg-cyan-500/15 dark:text-cyan-400",
  },
  {
    title: "Verifikasi Blockchain",
    subtitle: "Audit hash & ledger",
    to: "/regulator/verify",
    Icon: Link2,
    iconBg: "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400",
  },
];

export function RegulatorDashboard() {
  const [loading, setLoading] = useState(true);
  const [rawShips, setRawShips] = useState<ShipType[]>([]);
  const [ships, setShips] = useState<ShipQuotaItem[]>([]);
  const [radarWppByReg, setRadarWppByReg] = useState<Record<string, string>>({});
  const [catches, setCatches] = useState<FishCatch[]>([]);
  const [readings, setReadings] = useState<ScaleReading[]>([]);
  const [wppDistribution, setWppDistribution] = useState<
    AdminDashboardData["wpp_distribution"]
  >([]);
  const [selectedShip, setSelectedShip] = useState<ShipQuotaItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // Dynamic KPI states
  const [totalMonitored, setTotalMonitored] = useState<number>(0);
  const [criticalCount, setCriticalCount] = useState<number>(0);
  const [warningCount, setWarningCount] = useState<number>(0);
  const [complianceRate, setComplianceRate] = useState<number>(100);
  const [blockchainValid, setBlockchainValid] = useState<boolean>(true);
  const [totalBlocks, setTotalBlocks] = useState<number>(0);
  const [totalTransactions, setTotalTransactions] = useState<number>(0);
  const [activeScalesCount, setActiveScalesCount] = useState<number>(0);
  const [pendingReadingsCount, setPendingReadingsCount] = useState<number>(0);
  const [pnbpStr, setPnbpStr] = useState<string>("Rp 0");

  useEffect(() => {
    let ignore = false;

    async function loadRegulatorData() {
      setLoading(true);
      try {
        const [
          dashData,
          shipsData,
          chainStatus,
          chartRes,
          allCatches,
          allReadings,
          pendingReadings,
          iotDevices,
        ] = await Promise.all([
          dashboardService.getRegulatorDashboard().catch(() => null),
          shipsService.getAll().catch(() => [] as ShipType[]),
          blockchainService.getStatus().catch(() => null),
          pnbpService.getUnifiedChartData().catch(() => null),
          catchesService.getAll().catch(() => [] as FishCatch[]),
          iotService.getReadings().catch(() => [] as ScaleReading[]),
          iotService
            .getReadings(undefined, "pending")
            .catch(() => [] as ScaleReading[]),
          iotService.getDevices().catch(() => []),
        ]);

        if (ignore) return;

        setRawShips(shipsData);
        setCatches(allCatches);
        setReadings(allReadings);
        setWppDistribution(buildWppDistributionFromCatches(allCatches));

        const activeScales = iotDevices.filter((d) => d.is_active !== false);

        if (dashData && dashData.status === "success" && dashData.kpi) {
          setTotalMonitored(dashData.kpi.total_ships_supervised);
          setCriticalCount(dashData.kpi.critical_ships_count);
          setWarningCount(dashData.kpi.warning_ships_count);
          setComplianceRate(dashData.kpi.compliance_rate);
          setActiveScalesCount(dashData.kpi.active_scales_count ?? activeScales.length);
          setPendingReadingsCount(
            dashData.kpi.pending_readings_count ?? pendingReadings.length,
          );
          setTotalBlocks(dashData.kpi.total_blocks ?? 0);
          setTotalTransactions(dashData.kpi.total_transactions ?? 0);
          setBlockchainValid(true);

          const wppMap: Record<string, string> = {};
          for (const v of dashData.vessels_radar || []) {
            if (v.reg && v.wpp_code) wppMap[v.reg] = v.wpp_code;
          }
          setRadarWppByReg(wppMap);
        } else {
          setTotalMonitored(shipsData.length);
          setActiveScalesCount(activeScales.length);
          setPendingReadingsCount(pendingReadings.length);
        }

        if (shipsData.length > 0) {
          const mapped: ShipQuotaItem[] = shipsData.map((s) => {
            const q = s.current_year_quota;
            const hasQuota = Boolean(q && typeof q === "object");
            const pct = hasQuota ? q!.quota_percentage : null;
            const totalQ = hasQuota ? Number(q!.total_quota) : null;
            const usedQ = hasQuota ? Number(q!.used_quota) : null;
            const isCritical = pct !== null && pct < 15;
            const isWarning = pct !== null && pct < 35;

            return {
              name: s.name,
              reg: s.registration_number,
              owner: s.owner_name || (s.owner ? `Owner #${s.owner}` : "—"),
              allocatedQuota:
                totalQ !== null
                  ? `${totalQ.toLocaleString("id-ID")} kg`
                  : "Belum diatur",
              usedQuota:
                usedQ !== null ? `${usedQ.toLocaleString("id-ID")} kg` : "0 kg",
              percentRemaining: pct !== null ? `${pct}%` : "0%",
              aiRecommendedQuota: "—",
              status: !hasQuota
                ? "Belum Diatur"
                : isCritical
                  ? "Kritis"
                  : isWarning
                    ? "Waspada"
                    : "Aman",
              statusBg: !hasQuota
                ? "#EEF1F6"
                : isCritical
                  ? "#FFF1E0"
                  : "#E8F0FE",
              statusColor: !hasQuota
                ? "#4A5872"
                : isCritical
                  ? "#B54708"
                  : "#1A56DB",
            };
          });

          setShips(mapped);

          const critCount = shipsData.filter(
            (s) =>
              s.current_year_quota &&
              typeof s.current_year_quota === "object" &&
              s.current_year_quota.quota_percentage < 15,
          ).length;
          const warnCount = shipsData.filter(
            (s) =>
              s.current_year_quota &&
              typeof s.current_year_quota === "object" &&
              s.current_year_quota.quota_percentage >= 15 &&
              s.current_year_quota.quota_percentage < 35,
          ).length;
          setCriticalCount(critCount);
          setWarningCount(warnCount);
        } else {
          setShips([]);
          setCriticalCount(0);
          setWarningCount(0);
        }

        if (chainStatus && !ignore) {
          setBlockchainValid(chainStatus.valid);
          setTotalBlocks(chainStatus.block_count);
          setTotalTransactions(chainStatus.transaction_count);
        }

        const summary = chartRes?.charts_data?.summary_stats;
        if (!ignore) {
          setPnbpStr(formatRupiah(summary?.total_pnbp_sum, true));
        }
      } catch {
        // Ignored: keep empty state
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    loadRegulatorData();

    return () => {
      ignore = true;
    };
  }, [refreshKey]);

  const handleOpenModal = (ship: ShipQuotaItem) => {
    setSelectedShip(ship);
    setIsModalOpen(true);
  };

  const handleSaveQuota = async (data: {
    shipReg: string;
    year: number;
    newQuota: number;
    reason: string;
  }) => {
    try {
      await shipsService.regulatorManualQuota({
        ship_registration_number: data.shipReg,
        year: data.year,
        quota_amount: data.newQuota,
      });

      setShips((prev) =>
        prev.map((s) =>
          s.reg === data.shipReg
            ? {
                ...s,
                allocatedQuota: `${data.newQuota.toLocaleString("id-ID")} kg`,
                status: "Disesuaikan",
                statusBg: "#E8F0FE",
                statusColor: "#1A56DB",
              }
            : s,
        ),
      );
      setToastMessage(
        `Kuota kapal ${data.shipReg} diperbarui ke ${data.newQuota.toLocaleString("id-ID")} kg.`,
      );
      setTimeout(() => setToastMessage(null), 4000);
      setRefreshKey((k) => k + 1);
    } catch (err: unknown) {
      alert(
        err instanceof Error
          ? err.message
          : "Gagal mengubah kuota kapal. Coba lagi.",
      );
    }
  };

  const catchesPerWpp: Record<string, number> = {};
  for (const item of wppDistribution) {
    catchesPerWpp[item.wpp_code] = item.total_volume_kg;
  }

  const bottomMiniItems: MiniStatItem[] = [
    {
      label: "Tingkat Kepatuhan",
      value: `${Math.round(complianceRate)}%`,
      Icon: ShieldCheck,
      iconBg:
        "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400",
    },
    {
      label: "Sensor IoT Aktif",
      value: `${formatNumber(activeScalesCount)} Unit`,
      Icon: Cpu,
      iconBg:
        "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400",
    },
    {
      label: "Antrean Timbang",
      value: `${formatNumber(pendingReadingsCount)} Pending`,
      Icon: Activity,
      iconBg:
        "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400",
    },
    {
      label: "Transaksi Ledger",
      value: `${formatNumber(totalTransactions)} Log`,
      Icon: Link2,
      iconBg: "bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400",
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      {/* Header Breadcrumb + Greeting (DropX Dashboard Header) */}
      <DashboardPageHeader
        title="Dashboard Pengawas"
        subtitle="Monitoring kepatuhan kuota armada, radar maritim WPP, dan audit integritas blockchain KKP."
      />

      {toastMessage && (
        <AlertBanner
          variant="success"
          message={toastMessage}
          onDismiss={() => setToastMessage(null)}
        />
      )}

      {/* Row 1: 4 Colorful Gradient KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <DropXGradientKpiCard
          label="Kapal Diawasi"
          value={formatNumber(totalMonitored)}
          trendValue={`${Math.round(complianceRate)}%`}
          trendLabel="tingkat kepatuhan"
          tone="indigo"
          Icon={Ship}
          to="/regulator/audit"
          loading={loading}
        />
        <DropXGradientKpiCard
          label="Kepatuhan Blockchain"
          value={blockchainValid ? "100%" : "Perlu Cek"}
          trendValue={formatNumber(totalBlocks)}
          trendLabel="blok terverifikasi"
          tone="emerald"
          Icon={Link2}
          to="/regulator/verify"
          loading={loading}
        />
        <DropXGradientKpiCard
          label="Tagihan PNBP Berjalan"
          value={pnbpStr}
          trendValue="PP 85/2021"
          trendLabel="proyeksi nasional"
          tone="cyan"
          Icon={Coins}
          to="/regulator/predict-quota"
          loading={loading}
        />
        <DropXGradientKpiCard
          label="Kuota Habis / Kritis"
          value={formatNumber(criticalCount)}
          trendValue={formatNumber(warningCount)}
          trendLabel="kapal status waspada"
          tone="coral"
          Icon={AlertTriangle}
          to="/regulator/audit"
          loading={loading}
        />
      </div>

      {/* Row 2: 4 Quick-Access Regulator Module Cards */}
      <QuickModulesGrid
        modules={REGULATOR_QUICK_MODULES}
        columnsClass="grid-cols-2 lg:grid-cols-4"
      />

      {/* Row 3: Area Chart (PNBP) + Vertical Bar Chart (Distribusi WPP) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7">
          <PnbpChart
            loading={loading}
            compactHeader
            detailTo="/regulator/predict-quota"
            detailLabel="Prediksi AI"
          />
        </div>
        <div className="lg:col-span-5">
          <WppVerticalBarChart
            distribution={wppDistribution}
            loading={loading}
            title="Distribusi Wilayah (WPP)"
            detailTo="/regulator/audit"
            detailLabel="Audit WPP"
          />
        </div>
      </div>

      {/* Row 4: Horizontal Quota Pipeline + Dual Spline Catch/IoT Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <QuotaPipelineCard
          ships={rawShips}
          loading={loading}
          title="Sebaran Kepatuhan Kuota"
          detailTo="/regulator/audit"
          detailLabel="Audit kuota"
        />
        <IotCatchesTrendCard
          catches={catches}
          readings={readings}
          pendingCount={pendingReadingsCount}
          criticalShipsCount={criticalCount}
          activeScalesCount={activeScalesCount}
          totalBlocks={totalBlocks}
          loading={loading}
          detailTo="/regulator/scales"
        />
      </div>

      {/* Row 5: Radar Pengawasan WPP Maritim */}
      <WppMapViewer
        role="regulator"
        catchesPerWpp={catchesPerWpp}
        vessels={ships.map((s, idx) => ({
          id: idx + 1,
          name: s.name,
          reg: s.reg,
          wppCode: radarWppByReg[s.reg] || (s.reg.includes("0550") ? "712" : "573"),
          quotaPct: s.percentRemaining.includes("%")
            ? parseInt(s.percentRemaining, 10)
            : null,
          active: s.status !== "Nonaktif",
        }))}
        onInspectVessel={(v) => {
          const found = ships.find((s) => s.reg === v.reg);
          if (found) handleOpenModal(found);
        }}
      />

      {/* Row 6: Audit Table */}
      <QuotaAuditTable
        ships={ships}
        onAdjustQuota={handleOpenModal}
        loading={loading}
      />

      {/* Row 7: Compliance Overview + Blockchain Integrity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ComplianceOverview
          totalShips={totalMonitored}
          criticalCount={criticalCount}
          blockchainValid={blockchainValid}
          complianceRate={complianceRate}
        />
        <BlockchainCard detailTo="/regulator/verify" />
      </div>

      {/* Row 8: Bottom 4 Compact Mini Stats Strip */}
      <DropXMiniStatsStrip items={bottomMiniItems} loading={loading} />

      <ManualQuotaModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveQuota}
        initialShipReg={selectedShip?.reg || ""}
      />
    </div>
  );
}
