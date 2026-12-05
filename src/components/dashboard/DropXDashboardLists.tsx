import { Link } from "react-router-dom";
import {
  Activity,
  ArrowUpRight,
  ClipboardList,
  Cpu,
  Fish,
  FolderKanban,
  Link2,
  MapPin,
  Scale,
  Ship,
  ShoppingBag,
  type LucideIcon,
} from "lucide-react";
import { Skeleton } from "../ui/Skeleton";
import type { BlockchainBlock } from "../../services/blockchain/types";
import type { FishCatch } from "../../services/catches";
import type { AdminDashboardData } from "../../services/dashboard/types";
import type { ScaleReading } from "../../services/iot";
import type { Ship as ShipType } from "../../services/ships";
import { formatNumber, formatRupiah, formatWeight } from "../../utils";

/* -------------------------------------------------------------------------- */
/* Performa Kuota Kapal (DropX Course Performance table style)                */
/* -------------------------------------------------------------------------- */

interface ShipQuotaPerformanceCardProps {
  ships: ShipType[];
  criticalShips?: AdminDashboardData["critical_quota_ships"];
  loading?: boolean;
  title?: string;
  detailTo?: string | null;
  detailLabel?: string;
}

export function ShipQuotaPerformanceCard({
  ships,
  criticalShips = [],
  loading = false,
  title = "Performa Kuota Kapal",
  detailTo = "/admin/ships",
  detailLabel = "Lihat kapal",
}: ShipQuotaPerformanceCardProps) {
  const rows =
    ships.length > 0
      ? [...ships]
          .filter(
            (s) =>
              s.current_year_quota &&
              typeof s.current_year_quota.quota_percentage === "number",
          )
          .sort(
            (a, b) =>
              (a.current_year_quota?.quota_percentage ?? 100) -
              (b.current_year_quota?.quota_percentage ?? 100),
          )
          .slice(0, 5)
          .map((s) => ({
            id: s.registration_number,
            name: s.name,
            remaining: formatWeight(s.current_year_quota?.remaining_quota ?? 0),
            pct: Math.round(s.current_year_quota?.quota_percentage ?? 0),
          }))
      : criticalShips.slice(0, 5).map((s) => ({
          id: s.registration_number,
          name: s.name,
          remaining: formatWeight(s.remaining_quota_kg),
          pct: Math.round(s.quota_percentage),
        }));

  return (
    <section className="bg-white dark:bg-[#0f1729] border border-[#E5E7EB] dark:border-[#1f2a42] rounded-2xl shadow-subtle flex flex-col justify-between h-full">
      <div>
        <div className="px-5 pt-5 pb-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-7 h-7 rounded-lg bg-indigo-50 dark:bg-indigo-500/15 text-[#4F46E5] dark:text-indigo-400 flex items-center justify-center shrink-0">
              <Ship size={15} strokeWidth={2} aria-hidden="true" />
            </span>
            <h2 className="m-0 text-[15px] font-bold text-ink dark:text-[#e8edf7] truncate tracking-tight">
              {title}
            </h2>
          </div>

          {detailTo && (
            <Link
              to={detailTo}
              className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#4F46E5] dark:text-indigo-400 hover:underline no-underline shrink-0"
            >
              <span>{detailLabel}</span>
              <ArrowUpRight size={13} aria-hidden="true" />
            </Link>
          )}
        </div>

        {loading ? (
          <div className="px-5 pb-5 space-y-2.5">
            <Skeleton className="h-9 w-full rounded-lg" />
            <Skeleton className="h-9 w-full rounded-lg" />
            <Skeleton className="h-9 w-full rounded-lg" />
          </div>
        ) : rows.length === 0 ? (
          <div className="px-5 py-12 text-center text-[13px] text-subtext dark:text-slate-400 border-t border-[#F1F5F9] dark:border-slate-800">
            Belum ada data kuota kapal tahun berjalan.
          </div>
        ) : (
          <div className="px-5 pb-4 overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#E5E7EB] dark:border-slate-800 text-[11.5px] font-medium text-subtext dark:text-slate-400">
                  <th className="py-2.5 pr-3 font-medium">Kapal</th>
                  <th className="py-2.5 px-3 text-right font-medium">Sisa Kuota</th>
                  <th className="py-2.5 pl-3 text-right font-medium">Persentase</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] dark:divide-slate-800/80">
                {rows.map((row) => (
                  <tr
                    key={row.id + row.name}
                    className="hover:bg-[#F9FAFB] dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 pr-3">
                      <div className="text-[13px] font-semibold text-ink dark:text-slate-100 truncate max-w-[200px]">
                        {row.name}
                      </div>
                      <div className="text-[11px] font-mono text-faint">
                        {row.id}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right text-[13px] text-subtext dark:text-slate-300 tabular-nums whitespace-nowrap">
                      {row.remaining}
                    </td>
                    <td className="py-3 pl-3 text-right text-[13px] font-bold tabular-nums whitespace-nowrap">
                      <span
                        className={
                          row.pct < 15
                            ? "text-rose-600 dark:text-rose-400"
                            : row.pct < 35
                              ? "text-amber-600 dark:text-amber-400"
                              : "text-ink dark:text-white"
                        }
                      >
                        {row.pct}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Progres Wilayah WPP (DropX Project Progress multi-color gradient bars)     */
/* -------------------------------------------------------------------------- */

interface WppProgressListCardProps {
  distribution: AdminDashboardData["wpp_distribution"];
  loading?: boolean;
  title?: string;
  detailTo?: string | null;
  detailLabel?: string;
}

const PROGRESS_BAR_GRADIENTS = [
  "linear-gradient(90deg, #3B82F6 0%, #6366F1 100%)",
  "linear-gradient(90deg, #10B981 0%, #06B6D4 100%)",
  "linear-gradient(90deg, #A855F7 0%, #EC4899 100%)",
  "linear-gradient(90deg, #38BDF8 0%, #3B82F6 100%)",
  "linear-gradient(90deg, #F59E0B 0%, #F97316 100%)",
];

export function WppProgressListCard({
  distribution,
  loading = false,
  title = "Kontribusi Wilayah WPP",
  detailTo = "/admin/areas",
  detailLabel = "Lihat semua",
}: WppProgressListCardProps) {
  const sorted = [...distribution]
    .filter((d) => Number(d.total_volume_kg) > 0)
    .sort((a, b) => Number(b.total_volume_kg) - Number(a.total_volume_kg))
    .slice(0, 5);

  const totalVolume = sorted.reduce(
    (sum, d) => sum + (Number(d.total_volume_kg) || 0),
    0,
  );

  return (
    <section className="bg-white dark:bg-[#0f1729] border border-[#E5E7EB] dark:border-[#1f2a42] rounded-2xl shadow-subtle flex flex-col justify-between h-full">
      <div>
        <div className="px-5 pt-5 pb-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-7 h-7 rounded-lg bg-sky-50 dark:bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
              <FolderKanban size={15} strokeWidth={2} aria-hidden="true" />
            </span>
            <h2 className="m-0 text-[15px] font-bold text-ink dark:text-[#e8edf7] truncate tracking-tight">
              {title}
            </h2>
          </div>

          {detailTo && (
            <Link
              to={detailTo}
              className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#4F46E5] dark:text-indigo-400 hover:underline no-underline shrink-0"
            >
              <span>{detailLabel}</span>
              <ArrowUpRight size={13} aria-hidden="true" />
            </Link>
          )}
        </div>

        {loading ? (
          <div className="px-5 pb-5 space-y-3">
            <Skeleton className="h-8 w-full rounded-lg" />
            <Skeleton className="h-8 w-full rounded-lg" />
            <Skeleton className="h-8 w-full rounded-lg" />
          </div>
        ) : sorted.length === 0 ? (
          <div className="px-5 py-12 text-center text-[13px] text-subtext dark:text-slate-400 border-t border-[#F1F5F9] dark:border-slate-800">
            Belum ada data kontribusi tangkapan WPP.
          </div>
        ) : (
          <div className="px-5 pb-5 pt-1 space-y-4">
            {sorted.map((item, idx) => {
              const vol = Number(item.total_volume_kg) || 0;
              const sharePct =
                totalVolume > 0 ? Math.round((vol / totalVolume) * 100) : 0;
              const cleanCode = String(item.wpp_code)
                .toUpperCase()
                .replace(/WPP|NRI|-|\s+/g, "")
                .trim();
              const itemTitle = cleanCode
                ? `WPP ${cleanCode}${item.wpp_name ? ` — ${item.wpp_name}` : ""}`
                : item.wpp_name;
              const barBackground =
                PROGRESS_BAR_GRADIENTS[idx % PROGRESS_BAR_GRADIENTS.length];

              return (
                <div key={item.wpp_code + idx} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-3 text-[13px]">
                    <span className="font-semibold text-ink dark:text-slate-100 truncate">
                      {itemTitle}
                    </span>
                    <span className="text-[12.5px] font-semibold text-subtext dark:text-slate-300 tabular-nums shrink-0">
                      {sharePct}% · {formatWeight(vol)}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#F1F5F9] dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-700 ease-out"
                      style={{
                        width: `${Math.max(6, sharePct)}%`,
                        background: barBackground,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Tangkapan Terbaru (DropX Recent Orders style)                              */
/* -------------------------------------------------------------------------- */

export interface RecentCatchDisplayItem {
  id: string | number;
  title: string;
  subtitle: string;
  amountText: string;
  badgeLabel: string;
  badgeClasses: string;
}

interface RecentCatchesDropXCardProps {
  catches?: FishCatch[];
  items?: RecentCatchDisplayItem[];
  loading?: boolean;
  title?: string;
  detailTo?: string | null;
  detailLabel?: string;
  emptyMessage?: string;
}

function getShipInitials(name: string): string {
  const cleaned = name.replace(/^KM\.?\s+/i, "").trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return cleaned.slice(0, 2).toUpperCase() || "KM";
}

function getCatchBadgeStyle(catchType: string): {
  label: string;
  classes: string;
} {
  const t = (catchType || "").toLowerCase();
  if (t === "pelagic") {
    return {
      label: "pelagis",
      classes:
        "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
    };
  }
  if (t === "demersal") {
    return {
      label: "demersal",
      classes: "bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
    };
  }
  if (t === "reef") {
    return {
      label: "terumbu",
      classes:
        "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
    };
  }
  return {
    label: "tercatat",
    classes:
      "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300",
  };
}

export function RecentCatchesDropXCard({
  catches = [],
  items,
  loading = false,
  title = "Tangkapan Terbaru",
  detailTo = "/admin/catches",
  detailLabel = "Lihat semua",
  emptyMessage = "Belum ada laporan tangkapan tercatat.",
}: RecentCatchesDropXCardProps) {
  const displayRows: RecentCatchDisplayItem[] =
    items !== undefined
      ? items.slice(0, 5)
      : catches.slice(0, 5).map((c) => {
          const details = c.catch_details || [];
          const volume = details.reduce(
            (s, d) => s + (Number(d.quantity) || 0),
            0,
          );
          const pnbp = details.reduce(
            (s, d) => s + (Number(d.pnbp) || 0),
            0,
          );
          const shipLabel = c.ship_name || `Kapal #${c.ship}`;
          const speciesLabel =
            details[0]?.fish_species_name || "Ikan tangkapan";
          const badge = getCatchBadgeStyle(c.catch_type);

          return {
            id: c.id,
            title: shipLabel,
            subtitle: `#CTH-${c.id} · ${speciesLabel} · ${c.catch_date || "—"}`,
            amountText: pnbp > 0 ? formatRupiah(pnbp, true) : formatWeight(volume),
            badgeLabel: badge.label,
            badgeClasses: badge.classes,
          };
        });

  return (
    <section className="bg-white dark:bg-[#0f1729] border border-[#E5E7EB] dark:border-[#1f2a42] rounded-2xl shadow-subtle flex flex-col justify-between h-full">
      <div>
        <div className="px-5 pt-5 pb-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <ShoppingBag size={15} strokeWidth={2} aria-hidden="true" />
            </span>
            <h2 className="m-0 text-[15px] font-bold text-ink dark:text-[#e8edf7] truncate tracking-tight">
              {title}
            </h2>
          </div>

          {detailTo && (
            <Link
              to={detailTo}
              className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#4F46E5] dark:text-indigo-400 hover:underline no-underline shrink-0"
            >
              <span>{detailLabel}</span>
              <ArrowUpRight size={13} aria-hidden="true" />
            </Link>
          )}
        </div>

        {loading ? (
          <div className="px-5 pb-5 space-y-3">
            <Skeleton className="h-11 w-full rounded-lg" />
            <Skeleton className="h-11 w-full rounded-lg" />
            <Skeleton className="h-11 w-full rounded-lg" />
          </div>
        ) : displayRows.length === 0 ? (
          <div className="px-5 py-12 text-center text-[13px] text-subtext dark:text-slate-400 border-t border-[#F1F5F9] dark:border-slate-800">
            {emptyMessage}
          </div>
        ) : (
          <div className="px-5 pb-4 divide-y divide-[#F1F5F9] dark:divide-slate-800/80">
            {displayRows.map((row) => (
              <div
                key={row.id}
                className="py-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-full bg-[#EEF2FF] dark:bg-indigo-500/15 text-[#4F46E5] dark:text-indigo-300 text-[11.5px] font-bold flex items-center justify-center shrink-0">
                    {getShipInitials(row.title)}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-ink dark:text-slate-100 truncate">
                      {row.title}
                    </div>
                    <div className="text-[11.5px] text-subtext dark:text-slate-400 truncate">
                      {row.subtitle}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="text-[13px] font-bold text-ink dark:text-white tabular-nums">
                    {row.amountText}
                  </div>
                  <span
                    className={`inline-block mt-0.5 px-2 py-0.5 rounded-md text-[10.5px] font-semibold ${row.badgeClasses}`}
                  >
                    {row.badgeLabel}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Aktivitas Sistem (DropX Live Activity feed style)                          */
/* -------------------------------------------------------------------------- */

export interface ActivityEntry {
  id: string;
  text: string;
  timeText: string;
  sortTime: number;
  Icon: LucideIcon;
  iconClasses: string;
}

interface LiveSystemActivityCardProps {
  catches?: FishCatch[];
  readings?: ScaleReading[];
  blocks?: BlockchainBlock[];
  extraEntries?: ActivityEntry[];
  loading?: boolean;
  title?: string;
}

function formatActivityDate(raw?: string): string {
  if (!raw) return "Baru tercatat";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function LiveSystemActivityCard({
  catches = [],
  readings = [],
  blocks = [],
  extraEntries = [],
  loading = false,
  title = "Aktivitas Sistem",
}: LiveSystemActivityCardProps) {
  const entries: ActivityEntry[] = [...extraEntries];

  for (const c of catches.slice(0, 3)) {
    const vol = (c.catch_details || []).reduce(
      (s, d) => s + (Number(d.quantity) || 0),
      0,
    );
    const shipLabel = c.ship_name || `Kapal #${c.ship}`;
    const rawDate = c.created_at || c.catch_date;
    entries.push({
      id: `catch-${c.id}`,
      text: `Tangkapan ${formatWeight(vol)} dicatat oleh ${shipLabel}`,
      timeText: formatActivityDate(rawDate),
      sortTime: rawDate ? new Date(rawDate).getTime() || 0 : 0,
      Icon: ClipboardList,
      iconClasses:
        "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400",
    });
  }

  for (const r of readings.slice(0, 2)) {
    const scaleLabel = r.scale_name || r.device_id;
    entries.push({
      id: `iot-${r.id}`,
      text: `Timbangan ${scaleLabel} membaca ${r.weight} ${r.unit || "kg"} (${r.status})`,
      timeText: formatActivityDate(r.created_at),
      sortTime: r.created_at ? new Date(r.created_at).getTime() || 0 : 0,
      Icon: Scale,
      iconClasses:
        "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400",
    });
  }

  for (const b of blocks.slice(-2)) {
    entries.push({
      id: `block-${b.index}`,
      text: `Blok ledger #${b.index} disegel (${b.hash.slice(0, 10)}…)`,
      timeText: formatActivityDate(b.timestamp),
      sortTime: b.timestamp ? new Date(b.timestamp).getTime() || 0 : 0,
      Icon: Link2,
      iconClasses:
        "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400",
    });
  }

  const sortedEntries = entries
    .sort((a, b) => b.sortTime - a.sortTime)
    .slice(0, 6);

  return (
    <section className="bg-white dark:bg-[#0f1729] border border-[#E5E7EB] dark:border-[#1f2a42] rounded-2xl shadow-subtle flex flex-col justify-between h-full">
      <div>
        <div className="px-5 pt-5 pb-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-7 h-7 rounded-lg bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Activity size={15} strokeWidth={2} aria-hidden="true" />
            </span>
            <h2 className="m-0 text-[15px] font-bold text-ink dark:text-[#e8edf7] truncate tracking-tight">
              {title}
            </h2>
          </div>

          <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            Live
          </span>
        </div>

        {loading ? (
          <div className="px-5 pb-5 space-y-3">
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </div>
        ) : sortedEntries.length === 0 ? (
          <div className="px-5 py-12 text-center text-[13px] text-subtext dark:text-slate-400 border-t border-[#F1F5F9] dark:border-slate-800">
            Belum ada aktivitas terbaru yang tercatat.
          </div>
        ) : (
          <div className="px-5 pb-5 pt-1 relative">
            <div className="relative space-y-4">
              {sortedEntries.length > 1 && (
                <span
                  aria-hidden="true"
                  className="absolute left-[15px] top-4 bottom-4 w-px bg-[#E5E7EB] dark:bg-slate-800"
                />
              )}
              {sortedEntries.map((item) => (
                <div key={item.id} className="relative flex items-start gap-3">
                  <span
                    className={`relative z-10 w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ring-4 ring-white dark:ring-[#0f1729] ${item.iconClasses}`}
                    aria-hidden="true"
                  >
                    <item.Icon size={15} strokeWidth={1.9} />
                  </span>
                  <div className="min-w-0 pt-0.5">
                    <div className="text-[13px] font-medium text-ink dark:text-slate-100 leading-snug">
                      {item.text}
                    </div>
                    <div className="text-[11.5px] text-faint mt-0.5">
                      {item.timeText}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Bottom 4 Compact Mini Metric Strip Cards                                   */
/* -------------------------------------------------------------------------- */

export interface MiniStatItem {
  label: string;
  value: string;
  Icon: LucideIcon;
  iconBg: string;
}

interface DropXMiniStatsStripProps {
  items: MiniStatItem[];
  loading?: boolean;
}

export function DropXMiniStatsStrip({
  items,
  loading = false,
}: DropXMiniStatsStripProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {items.map((item) => (
        <div
          key={item.label}
          className="bg-white dark:bg-[#0f1729] border border-[#E5E7EB] dark:border-[#1f2a42] rounded-xl px-4 py-3.5 flex items-center gap-3.5 shadow-subtle"
        >
          <span
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${item.iconBg}`}
            aria-hidden="true"
          >
            <item.Icon size={18} strokeWidth={1.9} />
          </span>
          <div className="min-w-0">
            <div className="text-[11.5px] font-medium text-subtext dark:text-slate-400 truncate">
              {item.label}
            </div>
            {loading ? (
              <div className="h-5 w-16 rounded bg-slate-100 dark:bg-slate-800 animate-pulse mt-1" />
            ) : (
              <div className="text-[17px] font-bold text-ink dark:text-white tabular-nums leading-tight mt-0.5 truncate">
                {item.value}
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

interface BottomMiniStatsRowProps {
  speciesCount: number;
  areasCount: number;
  totalBlocks: number;
  blockchainValid: boolean;
  averageQuotaPct: number;
  loading?: boolean;
}

export function BottomMiniStatsRow({
  speciesCount,
  areasCount,
  totalBlocks,
  blockchainValid,
  averageQuotaPct,
  loading = false,
}: BottomMiniStatsRowProps) {
  const items: MiniStatItem[] = [
    {
      label: "Katalog Spesies",
      value: `${formatNumber(speciesCount)} Jenis`,
      Icon: Fish,
      iconBg:
        "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400",
    },
    {
      label: "Wilayah WPP",
      value: `${formatNumber(areasCount)} Zona`,
      Icon: MapPin,
      iconBg:
        "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400",
    },
    {
      label: "Blok Blockchain",
      value: `${formatNumber(totalBlocks)} ${blockchainValid ? "Valid" : "Cek"}`,
      Icon: Link2,
      iconBg:
        "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400",
    },
    {
      label: "Rata-rata Kuota",
      value: `${averageQuotaPct}%`,
      Icon: Cpu,
      iconBg: "bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400",
    },
  ];

  return <DropXMiniStatsStrip items={items} loading={loading} />;
}
