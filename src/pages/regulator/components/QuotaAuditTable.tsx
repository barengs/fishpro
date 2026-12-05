import { Link } from "react-router-dom";
import { ArrowUpRight, FileCheck } from "lucide-react";
import { ProgressBar, StatusChip } from "../../../components/ui";
import { Skeleton } from "../../../components/ui/Skeleton";

export interface ShipQuotaItem {
  name: string;
  reg: string;
  owner: string;
  allocatedQuota: string;
  usedQuota: string;
  percentRemaining: string;
  aiRecommendedQuota: string;
  status: string;
  statusBg: string;
  statusColor: string;
}

interface QuotaAuditTableProps {
  ships: ShipQuotaItem[];
  onAdjustQuota: (ship: ShipQuotaItem) => void;
  loading?: boolean;
}

export function QuotaAuditTable({
  ships,
  onAdjustQuota,
  loading = false,
}: QuotaAuditTableProps) {
  return (
    <section className="rounded-2xl border border-[#E5E7EB] dark:border-[#1f2a42] bg-white dark:bg-[#0f1729] shadow-subtle overflow-hidden">
      <div className="px-5 pt-5 pb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-indigo-50 dark:bg-indigo-500/15 text-[#4F46E5] dark:text-indigo-400 flex items-center justify-center shrink-0">
            <FileCheck size={15} strokeWidth={2} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="m-0 text-[15px] font-bold text-ink dark:text-[#e8edf7] truncate tracking-tight">
              Audit &amp; Monitoring Kuota Kapal
            </h2>
            <div className="text-[11.5px] text-subtext dark:text-[#98a6c0] truncate">
              Perbandingan alokasi kuota aktif vs rekomendasi optimasi AI
            </div>
          </div>
        </div>

        <Link
          to="/regulator/audit"
          className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#4F46E5] dark:text-indigo-400 hover:underline no-underline shrink-0"
        >
          <span>Audit lengkap</span>
          <ArrowUpRight size={13} aria-hidden="true" />
        </Link>
      </div>

      {loading ? (
        <div className="px-5 pb-5 space-y-2.5">
          <Skeleton className="h-10 w-full rounded-lg" />
          <Skeleton className="h-10 w-full rounded-lg" />
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>
      ) : ships.length === 0 ? (
        <div className="px-5 py-10 text-center text-[13px] text-subtext dark:text-slate-400 border-t border-[#F1F5F9] dark:border-slate-800">
          Belum ada data kapal teraudit.
        </div>
      ) : (
        <div className="px-5 pb-4 overflow-x-auto">
          <div className="min-w-185">
            <div className="flex items-center py-2.5 text-[11.5px] font-medium text-subtext dark:text-slate-400 border-b border-[#E5E7EB] dark:border-slate-800 gap-2">
              <div className="w-8 shrink-0 text-center">No</div>
              <div className="basis-3/12">Kapal &amp; Pemilik</div>
              <div className="basis-2/12">Alokasi Kuota</div>
              <div className="basis-2/12">Rekomendasi AI</div>
              <div className="basis-3/12">Sisa Kuota</div>
              <div className="basis-2/12 text-center">Status</div>
              <div className="basis-2/12 text-right">Aksi</div>
            </div>

            <div className="divide-y divide-[#F1F5F9] dark:divide-slate-800/80">
              {ships.map((s, i) => (
                <div
                  key={s.reg}
                  className="flex items-center py-3 gap-2 hover:bg-[#F9FAFB] dark:hover:bg-slate-800/40 transition-colors"
                >
                  <div className="w-8 shrink-0 text-center tabular-nums text-xs font-semibold text-subtext dark:text-slate-400">
                    {i + 1}
                  </div>
                  <div className="basis-3/12 min-w-0">
                    <div className="text-[13px] font-semibold text-ink dark:text-slate-100 truncate">
                      {s.name}
                    </div>
                    <div className="text-[11px] font-mono text-faint truncate">
                      {s.reg} · {s.owner}
                    </div>
                  </div>
                  <div className="basis-2/12 text-[13px] font-semibold text-ink dark:text-white tabular-nums">
                    {s.allocatedQuota}
                  </div>
                  <div className="basis-2/12 text-[13px] font-semibold text-[#4F46E5] dark:text-indigo-400 tabular-nums">
                    {s.aiRecommendedQuota}
                  </div>
                  <div className="basis-3/12 pr-5">
                    <ProgressBar width={s.percentRemaining} showText />
                  </div>
                  <div className="basis-2/12 text-center">
                    <StatusChip
                      label={s.status}
                      bg={s.statusBg}
                      color={s.statusColor}
                    />
                  </div>
                  <div className="basis-2/12 text-right">
                    <button
                      type="button"
                      onClick={() => onAdjustQuota(s)}
                      className="px-2.5 py-1 rounded-lg border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-gray-50 dark:hover:bg-slate-700 text-xs font-semibold text-ink dark:text-white transition-colors cursor-pointer"
                    >
                      Sesuaikan
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
