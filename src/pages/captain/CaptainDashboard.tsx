import { Link } from "react-router-dom";
import {
  Anchor,
  ArrowUpRight,
  BarChart3,
  Check,
  ClipboardList,
  Coins,
  Compass,
  Fish,
  Link2,
  MapPin,
  Scale,
  Ship,
  UserCheck,
} from "lucide-react";
import { AlertBanner, StatusChip } from "../../components/ui";
import {
  DashboardPageHeader,
  DropXGradientKpiCard,
  DropXMiniStatsStrip,
  type MiniStatItem,
  PnbpChart,
  QuickModulesGrid,
  type QuickModuleItem,
  WppVerticalBarChart,
} from "../../components/dashboard";
import { QuotaHeroCard } from "./components/QuotaHeroCard";
import { ShipSpecsCard } from "./components/ShipSpecsCard";
import { RecentCatchesTable } from "./components/RecentCatchesTable";
import { WppPotentialCard } from "../../components/wpp";
import { formatNumber, formatRupiah, formatWeight } from "../../utils";
import { useCaptainDashboard } from "./hooks/useCaptainDashboard";

export function CaptainDashboard() {
  const {
    loading,
    reports,
    monthlySeries,
    speciesBars,
    wppRankings,
    ship,
    hasShip,
    quota,
    blockchainStatus,
    toast,
    setToast,
    userInfo,
    dynamicSpecs,
    totalWeightKg,
    totalPnbpSum,
  } = useCaptainDashboard();

  const shipSubtitle = hasShip
    ? `${ship!.name} · ${ship!.registration_number} · ${
        ship!.home_port
          ? ship!.home_port.toLowerCase().startsWith("pelabuhan")
            ? ship!.home_port
            : `Pelabuhan ${ship!.home_port}`
          : "Pelabuhan belum diisi"
      }`
    : `${userInfo.name} · Belum ada kapal ditugaskan`;

  const captainModules: QuickModuleItem[] = [
    {
      title: "Riwayat Tangkapan",
      subtitle: `${reports.length} laporan terbaru`,
      to: "/captain/catches",
      Icon: ClipboardList,
      iconBg:
        "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400",
    },
    {
      title: "Kapal Saya",
      subtitle: ship?.name || "Detail spesifikasi",
      to: "/captain/ship",
      Icon: Ship,
      iconBg:
        "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400",
    },
    {
      title: "Potensi Zona WPP",
      subtitle: "Rekomendasi AI tangkap",
      Icon: Compass,
      iconBg: "bg-cyan-50 text-cyan-600 dark:bg-cyan-500/15 dark:text-cyan-400",
      onClick: () => {
        document
          .getElementById("captain-wpp-forecast")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      },
    },
    {
      title: "Profil Nahkoda",
      subtitle: "Lisensi & identitas",
      to: "/captain/profile",
      Icon: UserCheck,
      iconBg:
        "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400",
    },
  ];

  const bottomMiniItems: MiniStatItem[] = [
    {
      label: "Blok Ledger Kapal",
      value: `${formatNumber(blockchainStatus?.block_count ?? 0)} Blok`,
      Icon: Link2,
      iconBg:
        "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400",
    },
    {
      label: "Pelabuhan Pangkal",
      value: ship?.home_port || "Belum diisi",
      Icon: MapPin,
      iconBg:
        "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400",
    },
    {
      label: "Sesi Penimbangan",
      value: `${formatNumber(reports.length)} Sesi`,
      Icon: Scale,
      iconBg:
        "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400",
    },
    {
      label: "Status Izin Berlayar",
      value: hasShip ? (ship!.active !== false ? "SIPI Aktif" : "Nonaktif") : "Menunggu",
      Icon: Anchor,
      iconBg: "bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400",
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      {/* Header Breadcrumb + Greeting (DropX Dashboard Header) */}
      <DashboardPageHeader
        title="Dashboard Nahkoda"
        subtitle={shipSubtitle}
      />

      {toast && (
        <AlertBanner
          variant="success"
          message={toast}
          onDismiss={() => setToast(null)}
        />
      )}

      {/* Row 1: 4 Colorful Gradient KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <DropXGradientKpiCard
          label="Sisa Kuota Tahun Ini"
          value={
            quota
              ? `${Number(quota.remaining_quota).toLocaleString("id-ID")} kg`
              : hasShip
                ? "—"
                : "0 kg"
          }
          trendValue={quota ? `${quota.quota_percentage}%` : "0%"}
          trendLabel={
            quota
              ? `dari ${Number(quota.total_quota).toLocaleString("id-ID")} kg`
              : hasShip
                ? "kuota belum diatur"
                : "belum ada kapal"
          }
          tone="indigo"
          Icon={BarChart3}
          to="/captain/ship"
          loading={loading}
        />
        <DropXGradientKpiCard
          label="Total Berat Tangkapan"
          value={formatWeight(totalWeightKg)}
          trendValue={formatNumber(reports.length)}
          trendLabel="laporan tercatat"
          tone="emerald"
          Icon={Fish}
          to="/captain/catches"
          loading={loading}
        />
        <DropXGradientKpiCard
          label="Tagihan PNBP Kapal"
          value={formatRupiah(totalPnbpSum, true)}
          trendValue="Tarif KKP"
          trendLabel="hitung bobot & GT"
          tone="cyan"
          Icon={Coins}
          to="/captain/catches"
          loading={loading}
        />
        <DropXGradientKpiCard
          label="Status Kapal"
          value={
            hasShip
              ? ship!.active !== false
                ? "Aktif"
                : "Nonaktif"
              : "Kosong"
          }
          trendValue={hasShip ? `${ship!.gross_tonnage || 0} GT` : "—"}
          trendLabel={hasShip ? "SIPI berlaku" : "hubungi pemilik"}
          tone="coral"
          Icon={Ship}
          to="/captain/ship"
          loading={loading}
        />
      </div>

      {/* Row 2: 4 Quick-Access Captain Module Cards */}
      <QuickModulesGrid
        modules={captainModules}
        columnsClass="grid-cols-2 lg:grid-cols-4"
      />

      {/* Row 3: Area Chart (PNBP Kapal) + Vertical Bar Chart (Komposisi Spesies) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7">
          <PnbpChart
            monthlySeries={monthlySeries}
            totalPnbpOverride={totalPnbpSum}
            loading={loading}
            compactHeader
            title="Tren PNBP & Tangkapan Kapal"
            detailTo="/captain/catches"
            detailLabel="Riwayat lengkap"
            emptyMessage="Belum ada riwayat PNBP bulanan untuk kapal Anda."
          />
        </div>
        <div className="lg:col-span-5">
          <WppVerticalBarChart
            customBars={speciesBars}
            loading={loading}
            title="Komposisi Hasil Tangkapan"
            Icon={Fish}
            detailTo="/captain/catches"
            detailLabel="Detail"
            emptyMessage="Belum ada komposisi spesies tangkapan pada kapal ini."
          />
        </div>
      </div>

      {/* Row 4: Sisa Kuota Progress + Timbangan Dermaga Terakhir */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7">
          <QuotaHeroCard
            remainingKg={
              quota
                ? `${Number(quota.remaining_quota).toLocaleString("id-ID")} kg`
                : "0 kg"
            }
            totalKg={
              quota
                ? `${Number(quota.total_quota).toLocaleString("id-ID")} kg`
                : "0 kg"
            }
            usedKg={
              quota
                ? `${Number(quota.used_quota).toLocaleString("id-ID")} kg`
                : undefined
            }
            percentage={quota ? quota.quota_percentage : 0}
            validUntil={quota ? "31 Des 2026" : "—"}
          />
        </div>
        <div className="lg:col-span-5">
          <section className="bg-white dark:bg-[#0f1729] border border-[#E5E7EB] dark:border-[#1f2a42] rounded-2xl p-5 sm:p-6 shadow-subtle flex flex-col justify-between h-full">
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <Scale size={15} strokeWidth={2} aria-hidden="true" />
                  </span>
                  <h2 className="m-0 text-[15px] font-bold text-ink dark:text-[#e8edf7] truncate tracking-tight">
                    Timbangan Dermaga Terakhir
                  </h2>
                </div>
                <StatusChip
                  label="Valid"
                  bg="#ECFDF5"
                  color="#059669"
                  icon={
                    <Check
                      size={13}
                      className="text-emerald-600"
                      strokeWidth={2.6}
                      aria-hidden="true"
                    />
                  }
                />
              </div>

              <p className="m-0 text-[12px] text-subtext dark:text-[#98a6c0] mb-3 leading-relaxed">
                {hasShip
                  ? `Hasil penimbangan bongkar muat kapal ${ship!.name} di dermaga.`
                  : "Hasil penimbangan bongkar muat kapal di dermaga."}
              </p>

              {reports.length > 0 ? (
                <div className="flex flex-col divide-y divide-[#F1F5F9] dark:divide-slate-800/80 text-sm">
                  <div className="flex justify-between items-center py-2.5">
                    <span className="text-subtext dark:text-[#98a6c0] text-xs">
                      Waktu Ditimbang
                    </span>
                    <span className="font-medium tabular-nums text-ink dark:text-white text-[13px]">
                      {reports[0].date}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2.5">
                    <span className="text-subtext dark:text-[#98a6c0] text-xs">
                      Spesies
                    </span>
                    <span className="font-semibold text-ink dark:text-white text-[13px]">
                      {reports[0].species}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2.5">
                    <span className="text-subtext dark:text-[#98a6c0] text-xs">
                      Berat Ditimbang
                    </span>
                    <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400 text-[13px]">
                      {reports[0].qty}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2.5">
                    <span className="text-subtext dark:text-[#98a6c0] text-xs">
                      Tagihan PNBP
                    </span>
                    <span className="font-mono font-semibold text-[#4F46E5] dark:text-indigo-400 text-[13px]">
                      {reports[0].pnbp}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-[#F9FAFB] dark:bg-slate-800/60 border border-[#E5E7EB] dark:border-slate-800 text-center text-xs text-subtext dark:text-slate-400 my-2">
                  Belum ada catatan timbangan. Data masuk otomatis setelah kapal
                  selesai bongkar muat.
                </div>
              )}
            </div>

            <div className="mt-4 pt-3.5 border-t border-[#F1F5F9] dark:border-slate-800 flex items-center justify-between text-[12px] text-subtext dark:text-[#98a6c0]">
              <span>Total: {reports.length} sesi timbang</span>
              <Link
                to="/captain/catches"
                className="text-[#4F46E5] dark:text-indigo-400 font-semibold no-underline hover:underline inline-flex items-center gap-1"
              >
                <span>Lihat semua</span>
                <ArrowUpRight size={13} aria-hidden="true" />
              </Link>
            </div>
          </section>
        </div>
      </div>

      {/* Row 5: Recent Catches Table & Ship Specs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7">
          <RecentCatchesTable reports={reports} />
        </div>
        <div className="lg:col-span-5">
          <ShipSpecsCard specs={dynamicSpecs} shipName={ship?.name} />
        </div>
      </div>

      {/* Row 6: AI WPP Potential Forecast */}
      <div id="captain-wpp-forecast">
        <WppPotentialCard
          initialRankings={wppRankings.length > 0 ? wppRankings : undefined}
          role="captain"
          shipName={ship?.name}
          shipReg={ship?.registration_number}
        />
      </div>

      {/* Row 7: Bottom 4 Compact Mini Stats Strip */}
      <DropXMiniStatsStrip items={bottomMiniItems} loading={loading} />
    </div>
  );
}
