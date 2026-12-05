import { Link } from "react-router-dom";
import { ArrowUpRight, Check, ClipboardList } from "lucide-react";
import { StatusChip } from "../../../components/ui";

export interface CatchReport {
  date: string;
  species: string;
  qty: string;
  pnbp: string;
}

interface RecentCatchesTableProps {
  reports?: CatchReport[];
}

export function RecentCatchesTable({ reports = [] }: RecentCatchesTableProps) {
  return (
    <section className="rounded-2xl border border-[#E5E7EB] dark:border-[#1f2a42] bg-white dark:bg-[#0f1729] shadow-subtle overflow-hidden flex flex-col justify-between h-full">
      <div>
        <div className="px-5 pt-5 pb-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <ClipboardList size={15} strokeWidth={2} aria-hidden="true" />
            </span>
            <h2 className="m-0 text-[15px] font-bold text-ink dark:text-[#e8edf7] truncate tracking-tight">
              Laporan Tangkapan Terakhir
            </h2>
          </div>

          <Link
            to="/captain/catches"
            className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#4F46E5] dark:text-indigo-400 hover:underline no-underline shrink-0"
          >
            <span>Lihat semua</span>
            <ArrowUpRight size={13} aria-hidden="true" />
          </Link>
        </div>

        <div className="px-5 pb-4 overflow-x-auto">
          <div className="min-w-120">
            <div className="flex items-center py-2.5 text-[11.5px] font-medium text-subtext dark:text-slate-400 border-b border-[#E5E7EB] dark:border-slate-800 gap-2">
              <div className="w-8 shrink-0 text-center">No</div>
              <div className="basis-3/12">Tanggal</div>
              <div className="basis-3/12">Spesies</div>
              <div className="basis-2/12 text-right">Jumlah</div>
              <div className="basis-2/12 text-right">PNBP</div>
              <div className="basis-2/12 text-right">Status</div>
            </div>

            {reports.length === 0 ? (
              <div className="py-10 text-center text-[13px] text-subtext dark:text-slate-400">
                Belum ada riwayat tangkapan untuk kapal ini.
              </div>
            ) : (
              <div className="divide-y divide-[#F1F5F9] dark:divide-slate-800/80">
                {reports.map((r, i) => (
                  <div
                    key={i}
                    className="flex items-center py-3 text-[13px] gap-2 hover:bg-[#F9FAFB] dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <div className="w-8 shrink-0 text-center tabular-nums text-xs font-semibold text-subtext dark:text-slate-400">
                      {i + 1}
                    </div>
                    <div className="basis-3/12 tabular-nums text-subtext dark:text-slate-300 font-mono text-xs">
                      {r.date}
                    </div>
                    <div className="basis-3/12 font-semibold text-ink dark:text-slate-100 truncate">
                      {r.species}
                    </div>
                    <div className="basis-2/12 text-right tabular-nums text-ink dark:text-slate-200">
                      {r.qty}
                    </div>
                    <div className="basis-2/12 text-right tabular-nums font-semibold text-[#4F46E5] dark:text-indigo-400">
                      {r.pnbp}
                    </div>
                    <div className="basis-2/12 text-right">
                      <StatusChip
                        label="Sah"
                        bg="#E8F0FE"
                        color="#1A56DB"
                        icon={
                          <Check
                            size={13}
                            className="text-brand-600"
                            strokeWidth={2.6}
                            aria-hidden="true"
                          />
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
