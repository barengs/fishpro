import { useState } from "react";
import { Link } from "react-router-dom";
import { Activity, ArrowUpRight } from "lucide-react";
import { Skeleton } from "../ui/Skeleton";
import type { FishCatch } from "../../services/catches";
import type { ScaleReading } from "../../services/iot";

interface IotCatchesTrendCardProps {
  catches: FishCatch[];
  readings: ScaleReading[];
  pendingCount: number;
  criticalShipsCount: number;
  activeScalesCount: number;
  totalBlocks: number;
  loading?: boolean;
  title?: string;
  detailTo?: string | null;
  detailLabel?: string;
  stat4Label?: string;
}

interface DayBucket {
  key: string;
  label: string;
  catchCount: number;
  readingCount: number;
}

function buildSmoothCurve(pts: { x: number; y: number }[]): string {
  if (pts.length < 2) return "";
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(i - 1, 0)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(i + 2, pts.length - 1)];
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

/**
 * Dual smooth spline chart + 4 colored summary KPIs styled after DropX's
 * "Support Tickets" panel, comparing daily catch reports and IoT weighings.
 */
export function IotCatchesTrendCard({
  catches,
  readings,
  pendingCount,
  criticalShipsCount,
  activeScalesCount,
  totalBlocks,
  loading = false,
  title = "Aktivitas Tangkapan & IoT",
  detailTo = "/admin/scales",
  detailLabel = "Lihat semua",
  stat4Label = "Blok Ledger",
}: IotCatchesTrendCardProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  // Build 7-day rolling timeline anchored to latest activity date or today
  const allDates = [
    ...catches.map((c) => (c.catch_date || c.created_at || "").slice(0, 10)),
    ...readings.map((r) => (r.created_at || "").slice(0, 10)),
  ]
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
    .sort();

  const anchorDate = allDates.length > 0
    ? new Date(`${allDates[allDates.length - 1]}T00:00:00`)
    : new Date();

  const buckets: DayBucket[] = [];
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(anchorDate);
    d.setDate(d.getDate() - offset);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("id-ID", { weekday: "short" });
    buckets.push({ key, label, catchCount: 0, readingCount: 0 });
  }

  const bucketMap = new Map(buckets.map((b) => [b.key, b]));
  for (const c of catches) {
    const k = (c.catch_date || c.created_at || "").slice(0, 10);
    const entry = bucketMap.get(k);
    if (entry) entry.catchCount += 1;
  }
  for (const r of readings) {
    const k = (r.created_at || "").slice(0, 10);
    const entry = bucketMap.get(k);
    if (entry) entry.readingCount += 1;
  }

  const maxY = Math.max(
    4,
    ...buckets.map((b) => Math.max(b.catchCount, b.readingCount)),
  );
  const niceMax = Math.ceil(maxY * 1.25);

  const svgW = 460;
  const svgH = 185;
  const padL = 32;
  const padR = 16;
  const padT = 14;
  const padB = 28;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const catchPts = buckets.map((b, i) => ({
    x: padL + (i / (buckets.length - 1)) * plotW,
    y: padT + (1 - b.catchCount / niceMax) * plotH,
  }));
  const readingPts = buckets.map((b, i) => ({
    x: padL + (i / (buckets.length - 1)) * plotW,
    y: padT + (1 - b.readingCount / niceMax) * plotH,
  }));

  const catchPath = buildSmoothCurve(catchPts);
  const readingPath = buildSmoothCurve(readingPts);
  const yTicks = [0, Math.round(niceMax * 0.5), niceMax];

  return (
    <section className="bg-white dark:bg-[#0f1729] border border-[#E5E7EB] dark:border-[#1f2a42] rounded-2xl shadow-subtle flex flex-col justify-between h-full">
      <div className="px-5 pt-5 pb-2 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-rose-50 dark:bg-rose-500/15 text-rose-500 dark:text-rose-400 flex items-center justify-center shrink-0">
            <Activity size={15} strokeWidth={2} aria-hidden="true" />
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
        <div className="px-5 py-4 space-y-3">
          <Skeleton className="h-36 w-full rounded-xl" />
          <Skeleton className="h-12 w-full rounded-xl" />
        </div>
      ) : (
        <div className="px-5 pb-5 flex-1 flex flex-col justify-between gap-3">
          {/* Dual Smooth Spline Chart */}
          <div className="relative">
            <div className="flex items-center justify-end gap-4 text-[11px] text-subtext dark:text-slate-400 mb-1">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 rounded-full bg-[#10B981]" />
                Laporan Tangkapan
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 rounded-full bg-[#EF4444]" />
                Log Timbangan IoT
              </span>
            </div>

            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full h-auto block select-none overflow-visible"
              onPointerMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const x = ((e.clientX - rect.left) / rect.width) * svgW;
                const ratio = (x - padL) / plotW;
                const idx = Math.max(
                  0,
                  Math.min(buckets.length - 1, Math.round(ratio * (buckets.length - 1))),
                );
                setHoverIdx(idx);
              }}
              onPointerLeave={() => setHoverIdx(null)}
            >
              {yTicks.map((tick, idx) => {
                const y = padT + (1 - tick / niceMax) * plotH;
                return (
                  <g key={idx}>
                    <line
                      x1={padL}
                      x2={svgW - padR}
                      y1={y}
                      y2={y}
                      stroke="currentColor"
                      strokeDasharray={tick === 0 ? undefined : "3 4"}
                      className="text-[#E5E7EB] dark:text-slate-800"
                    />
                    <text
                      x={padL - 8}
                      y={y + 3.5}
                      textAnchor="end"
                      className="fill-[#9CA3AF] text-[10.5px] font-sans tabular-nums"
                    >
                      {tick}
                    </text>
                  </g>
                );
              })}

              {readingPath && (
                <path
                  d={readingPath}
                  fill="none"
                  stroke="#EF4444"
                  strokeWidth={2}
                  strokeLinecap="round"
                />
              )}
              {catchPath && (
                <path
                  d={catchPath}
                  fill="none"
                  stroke="#10B981"
                  strokeWidth={2}
                  strokeLinecap="round"
                />
              )}

              {hoverIdx !== null && (
                <g>
                  <line
                    x1={catchPts[hoverIdx].x}
                    x2={catchPts[hoverIdx].x}
                    y1={padT}
                    y2={padT + plotH}
                    stroke="#CBD5E1"
                    strokeDasharray="3 3"
                  />
                  <circle
                    cx={catchPts[hoverIdx].x}
                    cy={catchPts[hoverIdx].y}
                    r={4}
                    fill="#10B981"
                    stroke="#ffffff"
                    strokeWidth={2}
                  />
                  <circle
                    cx={readingPts[hoverIdx].x}
                    cy={readingPts[hoverIdx].y}
                    r={4}
                    fill="#EF4444"
                    stroke="#ffffff"
                    strokeWidth={2}
                  />
                </g>
              )}

              {buckets.map((b, idx) => (
                <text
                  key={b.key}
                  x={catchPts[idx].x}
                  y={svgH - 8}
                  textAnchor="middle"
                  className={`text-[10.5px] font-sans ${
                    hoverIdx === idx
                      ? "fill-ink dark:fill-white font-semibold"
                      : "fill-[#9CA3AF]"
                  }`}
                >
                  {b.label}
                </text>
              ))}
            </svg>

            {hoverIdx !== null && buckets[hoverIdx] && (
              <div
                style={{
                  left: `${(catchPts[hoverIdx].x / svgW) * 100}%`,
                }}
                className="absolute top-6 -translate-x-1/2 pointer-events-none bg-[#0f172a] dark:bg-slate-100 text-white dark:text-slate-900 px-2.5 py-1.5 rounded-lg shadow-lg text-[11px] whitespace-nowrap z-20"
              >
                <div className="font-semibold opacity-80">{buckets[hoverIdx].key}</div>
                <div className="flex items-center gap-2 mt-0.5 tabular-nums">
                  <span className="text-emerald-400 dark:text-emerald-700 font-bold">
                    {buckets[hoverIdx].catchCount} tangkapan
                  </span>
                  <span>·</span>
                  <span className="text-rose-400 dark:text-rose-700 font-bold">
                    {buckets[hoverIdx].readingCount} IoT
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Bottom 4 Colored Stats matching DropX Support Tickets */}
          <div className="grid grid-cols-4 gap-2 pt-3 border-t border-[#F1F5F9] dark:border-slate-800 text-center">
            <div>
              <div className="text-[18px] font-bold text-[#EF4444] tabular-nums">
                {pendingCount}
              </div>
              <div className="text-[11px] text-subtext dark:text-slate-400 truncate">
                Antrean IoT
              </div>
            </div>
            <div>
              <div className="text-[18px] font-bold text-[#F59E0B] tabular-nums">
                {criticalShipsCount}
              </div>
              <div className="text-[11px] text-subtext dark:text-slate-400 truncate">
                Kuota Kritis
              </div>
            </div>
            <div>
              <div className="text-[18px] font-bold text-[#10B981] tabular-nums">
                {activeScalesCount}
              </div>
              <div className="text-[11px] text-subtext dark:text-slate-400 truncate">
                Sensor Aktif
              </div>
            </div>
            <div>
              <div className="text-[18px] font-bold text-ink dark:text-white tabular-nums">
                {totalBlocks}
              </div>
              <div className="text-[11px] text-subtext dark:text-slate-400 truncate">
                {stat4Label}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
