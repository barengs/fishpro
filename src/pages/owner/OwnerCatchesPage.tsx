import { useEffect, useMemo, useState } from "react";
import { Ship as ShipIcon } from "lucide-react";
import { PageToolbar } from "../../components/layout";
import {
  AlertBanner,
  CrudActions,
  DataTable,
  DateRangeDropdown,
  SelectField,
  StatusChip,
  type Column,
} from "../../components/ui";
import { DetailModal } from "../../components/modals";
import {
  calculateTotalCatchPnbp,
  sortCatchesLatest,
} from "../../components/dashboard";
import { useDetailModal } from "../../hooks";
import { authService } from "../../services/auth";
import { catchesService, type FishCatch } from "../../services/catches";
import { shipsService, type Ship } from "../../services/ships";
import {
  calculateCatchTotalVolume,
  formatRupiah,
  formatWeight,
} from "../../utils";

function formatCatchTypeLabel(catchType?: string): string {
  if (catchType === "pelagic") return "Pelagis";
  if (catchType === "demersal") return "Demersal";
  if (catchType === "reef") return "Terumbu / Karang";
  return catchType || "Pelagis";
}

function catchMatchesShip(catchItem: FishCatch, ship: Ship): boolean {
  const shipToken = String(catchItem.ship ?? "").trim().toLowerCase();
  const shipNameToken = (catchItem.ship_name || "").trim().toLowerCase();
  const targetName = ship.name.trim().toLowerCase();
  const targetReg = (ship.registration_number || "").trim().toLowerCase();

  return (
    shipToken === String(ship.id) ||
    (targetReg.length > 0 && shipToken === targetReg) ||
    shipToken === targetName ||
    (targetReg.length > 0 && shipToken === `${targetName} (${targetReg})`) ||
    (shipNameToken.length > 0 && shipNameToken === targetName)
  );
}

/**
 * Halaman Log Laporan Tangkapan Ikan untuk Pemilik Kapal (Owner),
 * menampilkan seluruh riwayat pendaratan & rincian PNBP armada secara read-only.
 */
export function OwnerCatchesPage() {
  const [catches, setCatches] = useState<FishCatch[]>([]);
  const [ships, setShips] = useState<Ship[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedShipId, setSelectedShipId] = useState<string>("all");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const {
    selected: selectedCatch,
    open: isDetailOpen,
    openDetail,
    closeDetail,
  } = useDetailModal<FishCatch>();

  const currentUser = authService.getStoredUser();
  const currentOwnerKey = `${currentUser?.id || ""}-${currentUser?.profile?.owner_id || currentUser?.profile?.id || ""}-${currentUser?.username || ""}`;

  useEffect(() => {
    let ignore = false;

    async function loadFleetCatches() {
      try {
        const user = authService.getStoredUser();
        const fleetShips = await shipsService.getFleetForOwner(user);
        if (ignore) return;
        setShips(fleetShips);

        if (fleetShips.length === 0) {
          setCatches([]);
          return;
        }

        const fleetCatches = await catchesService.getForFleet(fleetShips);
        if (ignore) return;
        setCatches(sortCatchesLatest(fleetCatches));
      } catch (err: unknown) {
        if (!ignore) {
          setErrorMsg(
            err instanceof Error
              ? err.message
              : "Gagal memuat log laporan tangkapan armada",
          );
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadFleetCatches();
    return () => {
      ignore = true;
    };
  }, [currentOwnerKey]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const selectedShip =
      selectedShipId !== "all"
        ? ships.find((s) => String(s.id) === selectedShipId)
        : undefined;

    return catches.filter((item) => {
      if (selectedShip && !catchMatchesShip(item, selectedShip)) {
        return false;
      }

      if (startDate || endDate) {
        const itemDate = (item.catch_date || "").slice(0, 10);
        if (!itemDate) return false;
        const effectiveEnd = endDate || startDate;
        if (startDate && itemDate < startDate) return false;
        if (effectiveEnd && itemDate > effectiveEnd) return false;
      }

      if (!q) return true;

      const details = item.catch_details || [];
      const searchableText = [
        item.ship_name,
        String(item.ship ?? ""),
        item.catch_date,
        formatCatchTypeLabel(item.catch_type),
        item.description,
        `${item.location_latitude}, ${item.location_longitude}`,
        ...details.flatMap((d) => [
          d.fish_species_name,
          d.wpp_name,
          d.notes,
        ]),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchableText.includes(q);
    });
  }, [catches, ships, selectedShipId, startDate, endDate, search]);

  const cols: Column<FishCatch>[] = [
    {
      key: "ship",
      header: "Kapal / Tanggal",
      flex: 3,
      render: (r) => (
        <div className="py-0.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold text-strong">
              {r.ship_name || String(r.ship || "—")}
            </span>
            <span className="sm:hidden">
              <StatusChip size="sm" label="Tercatat" />
            </span>
          </div>
          <div className="text-xs text-soft tabular-nums mt-0.5">
            {r.catch_date} · {formatCatchTypeLabel(r.catch_type)}
          </div>
        </div>
      ),
    },
    {
      key: "details",
      header: "Rincian Tangkapan",
      flex: 3,
      hideOnMobile: true,
      render: (r) => {
        const details = r.catch_details || [];
        if (details.length === 0) {
          return <span className="text-xs text-soft">—</span>;
        }
        return (
          <div className="flex flex-col gap-0.5">
            {details.map((d, i) => {
              const wppLabel = d.wpp_name || (d.wpp ? `WPP #${d.wpp}` : null);
              return (
                <div key={d.id ?? i} className="text-xs">
                  <span className="font-semibold text-strong">
                    {d.fish_species_name || `Spesies #${d.fish_species}`}
                  </span>
                  : {d.quantity} {d.unit}
                  {wppLabel && (
                    <span className="text-subtext ml-1.5">· {wppLabel}</span>
                  )}
                </div>
              );
            })}
          </div>
        );
      },
    },
    {
      key: "pnbp",
      header: "Volume & PNBP",
      flex: 2,
      align: "right",
      hideOnTablet: true,
      render: (r) => {
        const totalVol = calculateCatchTotalVolume([r]);
        const totalPnbp = calculateTotalCatchPnbp([r]);
        return (
          <div className="text-right tabular-nums">
            <div className="text-sm font-semibold text-strong">
              {totalPnbp > 0 ? formatRupiah(totalPnbp, false) : "—"}
            </div>
            <div className="text-xs text-soft">{formatWeight(totalVol)}</div>
          </div>
        );
      },
    },
    {
      key: "loc",
      header: "Koordinat GPS",
      flex: 2,
      hideOnTablet: true,
      render: (r) => (
        <span className="text-xs text-soft font-mono">
          {r.location_latitude}, {r.location_longitude}
        </span>
      ),
    },
    {
      key: "st",
      header: "Status",
      flex: 1,
      minWidth: 112,
      align: "center",
      hideOnMobile: true,
      render: () => <StatusChip label="Tercatat" fixedWidth />,
    },
    {
      key: "aksi",
      header: "Aksi",
      flex: 1,
      align: "right",
      render: (r) => <CrudActions onDetail={() => openDetail(r)} />,
    },
  ];

  const selectedCatchTotalPnbp = selectedCatch
    ? calculateTotalCatchPnbp([selectedCatch])
    : 0;
  const selectedCatchTotalVolKg = selectedCatch
    ? calculateCatchTotalVolume([selectedCatch])
    : 0;

  return (
    <div>
      <PageToolbar
        title="Log Laporan Tangkapan"
        desc="Pantau riwayat laporan tangkapan ikan, lokasi penangkapan, dan tagihan PNBP seluruh kapal armada Anda."
        searchPlaceholder="Cari kapal, tanggal, spesies, atau WPP..."
        searchValue={search}
        onSearchChange={setSearch}
        extraActions={
          <div className="flex flex-col sm:flex-row sm:flex-wrap lg:flex-nowrap items-stretch sm:items-center gap-2.5 w-full sm:w-auto">
            <div className="w-full sm:w-[215px]">
              <DateRangeDropdown
                id="owner-catches-date-filter"
                startDate={startDate}
                endDate={endDate}
                onChange={({ startDate: nextStart, endDate: nextEnd }) => {
                  setStartDate(nextStart);
                  setEndDate(nextEnd);
                }}
                ariaLabel="Filter rentang tanggal tangkapan"
              />
            </div>
            {ships.length > 0 && (
              <div className="w-full sm:w-[235px]">
                <SelectField
                  id="owner-catches-ship-filter"
                  ariaLabel="Filter berdasarkan kapal"
                  value={selectedShipId}
                  searchable={ships.length > 5}
                  searchPlaceholder="Cari nama atau registrasi kapal..."
                  className="h-[46px]! rounded-[12px]!"
                  onChange={(e) => setSelectedShipId(e.target.value)}
                  options={[
                    {
                      value: "all",
                      label: `Semua Kapal (${ships.length})`,
                      icon: <ShipIcon size={15} aria-hidden="true" />,
                    },
                    ...ships.map((s) => ({
                      value: String(s.id),
                      label: `${s.name} (${s.registration_number})`,
                      icon: <ShipIcon size={15} aria-hidden="true" />,
                    })),
                  ]}
                />
              </div>
            )}
          </div>
        }
      />

      <AlertBanner
        variant="error"
        message={errorMsg || ""}
        onDismiss={() => setErrorMsg(null)}
      />

      <DataTable
        columns={cols}
        rows={filteredRows}
        rowKey={(r) => String(r.id)}
        loading={loading}
        emptyText={
          ships.length === 0
            ? "Belum ada kapal terdaftar dalam armada Anda."
            : catches.length > 0
              ? "Tidak ada laporan tangkapan yang sesuai dengan filter."
              : "Belum ada log laporan tangkapan untuk armada Anda."
        }
        onRowClick={openDetail}
      />

      <DetailModal
        open={isDetailOpen}
        title={
          selectedCatch
            ? `Laporan Tangkapan: ${selectedCatch.ship_name || String(selectedCatch.ship || selectedCatch.catch_date)}`
            : "Detail Laporan Tangkapan"
        }
        subtitle="Rincian hasil tangkapan ikan, koordinat GPS, dan tagihan PNBP armada."
        onClose={closeDetail}
        fields={[
          {
            label: "Kapal Penangkap",
            value:
              selectedCatch?.ship_name ||
              (selectedCatch?.ship ? String(selectedCatch.ship) : "—"),
          },
          {
            label: "Tanggal Penangkapan",
            value: selectedCatch?.catch_date || "—",
          },
          {
            label: "Jenis Tangkapan",
            value: formatCatchTypeLabel(selectedCatch?.catch_type),
          },
          {
            label: "Status Laporan",
            value: "Tercatat Resmi",
          },
          {
            label: "Total Tagihan PNBP",
            value:
              selectedCatchTotalPnbp > 0
                ? formatRupiah(selectedCatchTotalPnbp, false)
                : "—",
          },
          {
            label: "Koordinat GPS",
            value: selectedCatch
              ? `${selectedCatch.location_latitude}, ${selectedCatch.location_longitude}`
              : "—",
          },
          {
            label: "Rincian Spesies & WPP",
            fullWidth: true,
            value: (() => {
              const details = selectedCatch?.catch_details || [];
              if (details.length === 0) {
                return (
                  <span className="text-subtext text-xs">
                    Belum ada rincian spesifik spesies.
                  </span>
                );
              }

              return (
                <div className="rounded-2xl border border-gray-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 overflow-hidden mt-1.5">
                  <div className="max-h-60 overflow-y-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead className="bg-[#F8F9FA] dark:bg-slate-800/60 sticky top-0 z-1 border-b border-gray-200/70 dark:border-slate-800 text-[11px] font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">
                        <tr>
                          <th className="py-3 px-4 w-12 text-center font-bold">
                            NO
                          </th>
                          <th className="py-3 px-4 font-bold">SPESIES / WPP</th>
                          <th className="py-3 px-4 text-right font-bold">
                            VOLUME
                          </th>
                          <th className="py-3 px-4 text-right font-bold">
                            PNBP
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-slate-800/60 text-ink dark:text-white">
                        {details.map((d, i) => {
                          const wppLabel =
                            d.wpp_name || (d.wpp ? `WPP #${d.wpp}` : null);
                          return (
                            <tr
                              key={d.id ?? i}
                              className="hover:bg-gray-50/50 dark:hover:bg-slate-800/40 transition-colors"
                            >
                              <td className="py-3.5 px-4 text-center tabular-nums text-gray-400 dark:text-slate-500 font-normal w-12">
                                {i + 1}
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="font-bold text-sm text-gray-900 dark:text-white">
                                  {d.fish_species_name ||
                                    `Spesies #${d.fish_species}`}
                                </div>
                                {wppLabel && (
                                  <div className="text-xs text-gray-400 font-normal mt-0.5">
                                    Wilayah: {wppLabel}
                                  </div>
                                )}
                              </td>
                              <td className="py-3.5 px-4 text-right font-semibold text-sm text-gray-900 dark:text-white tabular-nums">
                                {Number(d.quantity).toFixed(2)} {d.unit || "kg"}
                              </td>
                              <td className="py-3.5 px-4 text-right text-sm text-gray-400 dark:text-slate-400 tabular-nums">
                                {d.pnbp && Number(d.pnbp) > 0
                                  ? formatRupiah(Number(d.pnbp), false)
                                  : "—"}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <div className="px-4 py-3 bg-[#F8F9FA] dark:bg-slate-800/60 border-t border-gray-200/70 dark:border-slate-800 flex items-center justify-between text-xs">
                    <span className="text-gray-500 dark:text-slate-400 font-medium">
                      {details.length} Spesies
                    </span>
                    <div className="flex items-center gap-1.5 tabular-nums">
                      <span className="text-gray-500 dark:text-slate-400">
                        Total
                      </span>
                      <span className="font-bold text-sm text-gray-900 dark:text-white">
                        {formatWeight(selectedCatchTotalVolKg)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })(),
          },
          {
            label: "Catatan Lokasi",
            value: selectedCatch?.description || "—",
            fullWidth: true,
          },
        ]}
      />
    </div>
  );
}
