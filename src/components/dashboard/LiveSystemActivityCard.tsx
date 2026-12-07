import {
  Activity,
  ClipboardList,
  Link2,
  Scale,
  type LucideIcon,
} from "lucide-react";
import { Skeleton } from "../ui/Skeleton";
import type { BlockchainBlock } from "../../services/blockchain/types";
import type { FishCatch } from "../../services/catches";
import type { ScaleReading } from "../../services/iot";
import { formatWeight } from "../../utils";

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
    <section className="bg-white dark:bg-[#0f1729] border border-[#E5E7EB] dark:border-[#1f2a42] rounded-xl shadow-subtle flex flex-col justify-between h-full">
      <div>
        <div className="px-5 pt-5 pb-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-7 h-7 rounded-md bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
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
            <Skeleton className="h-10 w-full rounded-md" />
            <Skeleton className="h-10 w-full rounded-md" />
            <Skeleton className="h-10 w-full rounded-md" />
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
                    className={`relative z-10 w-8 h-8 rounded-md flex items-center justify-center shrink-0 ring-4 ring-white dark:ring-[#0f1729] ${item.iconClasses}`}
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
