import { Target } from "lucide-react";

interface QuotaHeroCardProps {
  remainingKg: string;
  totalKg: string;
  usedKg?: string;
  percentage: number;
  validUntil: string;
}

export function QuotaHeroCard({
  remainingKg = "0 kg",
  totalKg = "0 kg",
  usedKg,
  percentage = 0,
  validUntil = "—",
}: Partial<QuotaHeroCardProps>) {
  const usedPercentage = 100 - percentage;
  const barGradient =
    usedPercentage >= 90
      ? "linear-gradient(90deg, #F43F5E 0%, #EF4444 100%)"
      : usedPercentage >= 70
        ? "linear-gradient(90deg, #F59E0B 0%, #F97316 100%)"
        : "linear-gradient(90deg, #3B82F6 0%, #6366F1 100%)";

  const tagColor =
    percentage <= 15
      ? "text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-500/15"
      : percentage <= 30
        ? "text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/15"
        : "text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15";

  return (
    <section className="bg-white dark:bg-[#0f1729] border border-[#E5E7EB] dark:border-[#1f2a42] rounded-2xl p-5 sm:p-6 h-full flex flex-col justify-between shadow-subtle">
      <div>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-7 h-7 rounded-lg bg-[#EEF2FF] dark:bg-indigo-500/15 text-[#4F46E5] dark:text-indigo-400 flex items-center justify-center shrink-0">
              <Target size={15} strokeWidth={2} aria-hidden="true" />
            </span>
            <span className="text-[15px] font-bold text-ink dark:text-[#e8edf7] tracking-tight truncate">
              Sisa Kuota Tahun Ini
            </span>
          </div>
          <span className={`text-[11.5px] font-semibold px-2.5 py-0.5 rounded-full shrink-0 ${tagColor}`}>
            Sisa {percentage}%
          </span>
        </div>

        <div className="flex items-baseline gap-2.5 my-4">
          <span className="text-3xl sm:text-4xl font-extrabold tracking-tight tabular-nums text-ink dark:text-white">
            {remainingKg}
          </span>
          <span className="text-[13px] text-subtext dark:text-[#98a6c0] font-normal">
            {totalKg !== "0 kg"
              ? `dari kuota ${totalKg}`
              : "kuota belum diatur"}
          </span>
        </div>

        {/* Bilah kuota */}
        <div className="h-2 rounded-full bg-[#F1F5F9] dark:bg-slate-800 overflow-hidden mb-2">
          <div
            className="h-full rounded-full transition-all duration-500 ease-out"
            style={{
              width: `${Math.min(100, Math.max(0, percentage))}%`,
              background: barGradient,
            }}
          />
        </div>
      </div>

      <div className="flex items-center justify-between mt-4 pt-3.5 border-t border-[#F1F5F9] dark:border-slate-800 text-[12px] text-subtext dark:text-[#98a6c0]">
        <span>
          {usedKg
            ? `Sudah dipakai: ${usedKg}`
            : `Sisa kuota: ${percentage}%`}
        </span>
        <span className="font-semibold text-ink dark:text-white">
          {validUntil !== "—"
            ? `Berlaku s.d. ${validUntil}`
            : "Belum diatur"}
        </span>
      </div>
    </section>
  );
}
