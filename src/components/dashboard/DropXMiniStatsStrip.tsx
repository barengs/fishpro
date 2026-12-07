import { Cpu, Fish, Link2, MapPin, type LucideIcon } from "lucide-react";
import { formatNumber } from "../../utils";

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
          className="bg-white dark:bg-[#0f1729] border border-[#E5E7EB] dark:border-[#1f2a42] rounded-lg px-4 py-3.5 flex items-center gap-3.5 shadow-subtle"
        >
          <span
            className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${item.iconBg}`}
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
