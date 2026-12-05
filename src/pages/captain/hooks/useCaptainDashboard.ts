import { useEffect, useState } from "react";
import { useCrudModal } from "../../../hooks";
import type { CatchReportFormData } from "../../../components/catch-wizard";
import type { CatchReport } from "../components/RecentCatchesTable";
import type { VerticalBarPoint } from "../../../components/dashboard";
import { shipsService, type Ship as ShipType } from "../../../services/ships";
import { catchesService } from "../../../services/catches";
import {
  blockchainService,
  type BlockchainBlock,
  type BlockchainStatus,
} from "../../../services/blockchain";
import { authService, getUserDisplayInfo } from "../../../services/auth";
import { dashboardService } from "../../../services/dashboard";
import type {
  AdminDashboardData,
  WppPotentialItem,
} from "../../../services/dashboard/types";
import { fishSpeciesService } from "../../../services/fish";
import { extractCatchReportMetrics } from "../../../utils";

function buildCaptainMonthlySeries(
  items: Array<{ date: string; qtyKg: number; pnbp: number }>,
): AdminDashboardData["monthly_pnbp_chart"] {
  const monthMap = new Map<
    string,
    AdminDashboardData["monthly_pnbp_chart"][number]
  >();

  for (const item of items) {
    if (!item.date) continue;
    const d = new Date(item.date);
    if (Number.isNaN(d.getTime())) continue;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const existing = monthMap.get(key) || {
      month: key,
      label: key,
      total_volume_kg: 0,
      total_pnbp: 0,
      record_count: 0,
      is_prediction: false,
    };
    existing.total_volume_kg += item.qtyKg;
    existing.total_pnbp += item.pnbp;
    existing.record_count += 1;
    monthMap.set(key, existing);
  }

  return Array.from(monthMap.keys())
    .sort()
    .map((k) => monthMap.get(k)!);
}

function buildSpeciesVerticalBars(
  items: Array<{ species: string; qtyKg: number }>,
): VerticalBarPoint[] {
  const speciesMap = new Map<string, { qtyKg: number; count: number }>();

  for (const item of items) {
    const label = item.species?.trim() || "Ikan";
    const prev = speciesMap.get(label) || { qtyKg: 0, count: 0 };
    prev.qtyKg += item.qtyKg;
    prev.count += 1;
    speciesMap.set(label, prev);
  }

  return Array.from(speciesMap.entries())
    .sort((a, b) => b[1].qtyKg - a[1].qtyKg)
    .slice(0, 6)
    .map(([species, stat]) => ({
      label: species,
      shortLabel: species.length > 8 ? `${species.slice(0, 7)}…` : species,
      value: stat.qtyKg,
      metaText: `${stat.count} laporan`,
    }));
}

export function useCaptainDashboard() {
  const [loading, setLoading] = useState(true);
  const [reports, setReports] = useState<CatchReport[]>([]);
  const [monthlySeries, setMonthlySeries] = useState<
    AdminDashboardData["monthly_pnbp_chart"]
  >([]);
  const [speciesBars, setSpeciesBars] = useState<VerticalBarPoint[]>([]);
  const [wppRankings, setWppRankings] = useState<WppPotentialItem[]>([]);
  const [ship, setShip] = useState<ShipType | null>(null);
  const [blockchainStatus, setBlockchainStatus] =
    useState<BlockchainStatus | null>(null);
  const [lastBlock, setLastBlock] = useState<BlockchainBlock | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const { open: isModalOpen, openModal, closeModal } = useCrudModal();

  const currentUser = authService.getStoredUser();
  const userInfo = getUserDisplayInfo();

  useEffect(() => {
    let ignore = false;

    async function loadData() {
      setLoading(true);
      try {
        // 1. Try dedicated role dashboard endpoint first
        const dashData = await dashboardService
          .getCaptainDashboard()
          .catch(() => null);

        if (ignore) return;

        if (dashData && dashData.status === "success") {
          setWppRankings(dashData.wpp_potential_ranking || []);
          if (dashData.ship) {
            setShip({
              id: dashData.ship.id,
              name: dashData.ship.name,
              registration_number: dashData.ship.registration_number,
              gross_tonnage: dashData.ship.gross_tonnage,
              length: dashData.ship.length || undefined,
              width: dashData.ship.width || undefined,
              year_built: dashData.ship.year_built || undefined,
              home_port: dashData.ship.home_port || undefined,
              active: dashData.ship.active,
              owner_name: "",
              current_year_quota: dashData.quota
                ? {
                    year: dashData.quota.year,
                    total_quota: dashData.quota.total_quota_kg,
                    used_quota: dashData.quota.used_quota_kg,
                    remaining_quota: dashData.quota.remaining_quota_kg,
                    quota_percentage: dashData.quota.quota_percentage,
                  }
                : undefined,
            } as ShipType);
          } else {
            setShip(null);
          }

          if (dashData.recent_catches && dashData.recent_catches.length > 0) {
            setReports(
              dashData.recent_catches.map((c) => ({
                date: c.date,
                species: c.species,
                qty: `${c.quantity} ${c.unit}`,
                pnbp: c.pnbp
                  ? `Rp ${Number(c.pnbp).toLocaleString("id-ID")}`
                  : "—",
              })),
            );
            const rawMetrics = dashData.recent_catches.map((c) => ({
              date: c.date,
              species: c.species,
              qtyKg: Number(c.quantity) || 0,
              pnbp: Number(c.pnbp) || 0,
            }));
            setMonthlySeries(buildCaptainMonthlySeries(rawMetrics));
            setSpeciesBars(buildSpeciesVerticalBars(rawMetrics));
          } else {
            setReports([]);
            setMonthlySeries([]);
            setSpeciesBars([]);
          }

          if (dashData.blockchain) {
            setBlockchainStatus({
              valid: true,
              message: "Blockchain valid",
              block_count: dashData.blockchain.last_block_index + 1,
              transaction_count: dashData.blockchain.total_transactions,
            });
            if (dashData.blockchain.last_block_hash) {
              setLastBlock({
                index: dashData.blockchain.last_block_index,
                hash: dashData.blockchain.last_block_hash,
                previous_hash: "",
                timestamp: new Date().toISOString(),
                data: "",
                nonce: 0,
              });
            }
          }
          return;
        }

        // 2. Fallback to individual API requests
        const [targetShip, chainStatus, blocks] = await Promise.all([
          shipsService.getShipForCaptain(currentUser).catch(() => null),
          blockchainService.getStatus().catch(() => null),
          blockchainService.getBlocks().catch(() => []),
        ]);

        if (ignore) return;

        if (chainStatus) setBlockchainStatus(chainStatus);
        if (blocks.length > 0) setLastBlock(blocks[blocks.length - 1]);

        setShip(targetShip);

        if (targetShip) {
          const catchesData = await catchesService
            .getAll({ ship_id: targetShip.id })
            .catch(() => []);
          if (ignore) return;

          if (catchesData.length > 0) {
            const formatted: CatchReport[] = [];
            const rawMetrics: Array<{
              date: string;
              species: string;
              qtyKg: number;
              pnbp: number;
            }> = [];
            for (const c of catchesData) {
              for (const d of c.catch_details || []) {
                const speciesName =
                  d.fish_species_name || `Spesies #${d.fish_species}`;
                formatted.push({
                  date: c.catch_date,
                  species: speciesName,
                  qty: `${d.quantity} ${d.unit}`,
                  pnbp: d.pnbp
                    ? `Rp ${Number(d.pnbp).toLocaleString("id-ID")}`
                    : "—",
                });
                rawMetrics.push({
                  date: c.catch_date,
                  species: speciesName,
                  qtyKg: Number(d.quantity) || 0,
                  pnbp: Number(d.pnbp) || 0,
                });
              }
            }
            setReports(formatted.slice(0, 5));
            setMonthlySeries(buildCaptainMonthlySeries(rawMetrics));
            setSpeciesBars(buildSpeciesVerticalBars(rawMetrics));
          } else {
            setReports([]);
            setMonthlySeries([]);
            setSpeciesBars([]);
          }
        } else {
          setReports([]);
          setMonthlySeries([]);
          setSpeciesBars([]);
        }
      } catch {
        // Ignored
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    loadData();

    return () => {
      ignore = true;
    };
  }, [currentUser, refreshKey]);

  const handleReportAdded = async (data: CatchReportFormData) => {
    const shipReg = ship ? ship.registration_number : "REG-0412";

    try {
      const speciesList = await fishSpeciesService.getAll().catch(() => []);
      let speciesId = Number(data.fish_species);
      if (isNaN(speciesId) || speciesId === 0) {
        const found = speciesList.find(
          (s) => s.name.toLowerCase() === data.fish_species.toLowerCase(),
        );
        speciesId = found
          ? found.id
          : speciesList.length > 0
            ? speciesList[0].id
            : 1;
      }

      await catchesService.createWithDetails({
        ship: shipReg,
        catch_date: data.catch_date,
        catch_type: data.catch_type,
        location_latitude: data.location_latitude,
        location_longitude: data.location_longitude,
        description: data.description || "",
        scale_reading_id: data.scale_reading_id || null,
        catch_details: [
          {
            fish_species: speciesId,
            quantity: parseFloat(data.quantity) || 0,
            unit: data.unit || "kg",
            value: data.value ? parseFloat(data.value) : null,
            notes: data.description || "",
            scale_reading_id: data.scale_reading_id || null,
          },
        ],
      });

      setToast("Laporan tangkapan berhasil dikirim ke blockchain.");
      setTimeout(() => setToast(null), 4000);
      closeModal();
      setRefreshKey((k) => k + 1);
    } catch (err: unknown) {
      alert(
        err instanceof Error ? err.message : "Gagal mengirim laporan tangkapan",
      );
    }
  };

  const { totalWeightKg, totalPnbpSum } = extractCatchReportMetrics(reports);
  const hasShip = Boolean(ship);
  const quota = ship?.current_year_quota;

  const dynamicSpecs = ship
    ? [
        {
          label: "Ukuran (GT)",
          value: ship.gross_tonnage ? `${ship.gross_tonnage} GT` : "—",
        },
        { label: "Panjang", value: ship.length ? `${ship.length} m` : "—" },
        { label: "Lebar", value: ship.width ? `${ship.width} m` : "—" },
        {
          label: "Tahun dibuat",
          value: ship.year_built ? String(ship.year_built) : "—",
        },
      ]
    : undefined;

  return {
    loading,
    reports,
    monthlySeries,
    speciesBars,
    wppRankings,
    ship,
    hasShip,
    quota,
    blockchainStatus,
    lastBlock,
    toast,
    setToast,
    userInfo,
    dynamicSpecs,
    totalWeightKg,
    totalPnbpSum,
    isModalOpen,
    openModal,
    closeModal,
    handleReportAdded,
  };
}
