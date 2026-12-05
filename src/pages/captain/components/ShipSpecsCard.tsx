import { Link } from "react-router-dom";
import { ArrowUpRight, Ship } from "lucide-react";

interface SpecItem {
  label: string;
  value: string;
}

interface ShipSpecsCardProps {
  specs?: SpecItem[];
  shipName?: string;
}

export function ShipSpecsCard({ specs, shipName }: ShipSpecsCardProps) {
  return (
    <section className="bg-white dark:bg-[#0f1729] border border-[#E5E7EB] dark:border-[#1f2a42] rounded-2xl p-5 sm:p-6 shadow-subtle h-full flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between gap-3 mb-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-7 h-7 rounded-lg bg-[#EEF2FF] dark:bg-indigo-500/15 text-[#4F46E5] dark:text-indigo-400 flex items-center justify-center shrink-0">
              <Ship size={15} strokeWidth={2} aria-hidden="true" />
            </span>
            <h2 className="m-0 text-[15px] font-bold text-ink dark:text-[#e8edf7] truncate tracking-tight">
              Detail Kapal
            </h2>
          </div>
          <Link
            to="/captain/ship"
            className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#4F46E5] dark:text-indigo-400 hover:underline no-underline shrink-0"
          >
            <span>Lihat kapal</span>
            <ArrowUpRight size={13} aria-hidden="true" />
          </Link>
        </div>

        <p className="m-0 text-[12px] text-subtext dark:text-[#98a6c0] mb-3 leading-relaxed truncate">
          {shipName
            ? `Spesifikasi teknis ${shipName}.`
            : "Spesifikasi dan dimensi kapal."}
        </p>

        {!specs || specs.length === 0 ? (
          <div className="py-8 text-center text-[13px] text-subtext dark:text-slate-400">
            Data kapal belum tersedia.
          </div>
        ) : (
          <div className="flex flex-col divide-y divide-[#F1F5F9] dark:divide-slate-800/80 text-sm">
            {specs.map((s) => (
              <div
                key={s.label}
                className="flex items-center justify-between py-2.5 text-[13px]"
              >
                <span className="text-subtext dark:text-[#98a6c0]">{s.label}</span>
                <span className="font-semibold tabular-nums text-ink dark:text-white">
                  {s.value}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-4 pt-3.5 border-t border-[#F1F5F9] dark:border-slate-800 flex items-center justify-between text-[12px] text-subtext dark:text-[#98a6c0]">
        <span>Kesiapan armada</span>
        <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-600 dark:text-emerald-400">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          Izin Berlayar Aktif
        </span>
      </div>
    </section>
  );
}
