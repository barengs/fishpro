import { Link } from "react-router-dom";
import { ArrowUpRight, ShieldCheck } from "lucide-react";

interface ComplianceOverviewProps {
  totalShips?: number;
  criticalCount?: number;
  blockchainValid?: boolean;
  complianceRate?: number;
}

export function ComplianceOverview({
  totalShips = 0,
  criticalCount = 0,
  blockchainValid = true,
  complianceRate,
}: ComplianceOverviewProps) {
  const safeCompliance =
    typeof complianceRate === "number"
      ? Math.max(0, Math.min(100, Math.round(complianceRate)))
      : totalShips > 0
        ? Math.max(0, Math.round(((totalShips - criticalCount) / totalShips) * 100))
        : 100;

  const criticalRateNum =
    totalShips > 0 ? Number(((criticalCount / totalShips) * 100).toFixed(1)) : 0;

  const metrics = [
    {
      label: "Kepatuhan Kuota Armada",
      rate: `${safeCompliance}%`,
      barWidth: safeCompliance,
      status:
        criticalCount === 0
          ? "Seluruh armada berada di batas aman"
          : `${criticalCount} kapal butuh penyesuaian kuota`,
      gradient: "linear-gradient(90deg, #3B82F6 0%, #6366F1 100%)",
      valueColor: "text-[#4F46E5] dark:text-indigo-400",
    },
    {
      label: "Integritas Rantai Blockchain",
      rate: blockchainValid ? "100%" : "Perlu Cek",
      barWidth: blockchainValid ? 100 : 45,
      status: blockchainValid ? "Valid Kriptografis SHA-256" : "Perlu verifikasi node",
      gradient: blockchainValid
        ? "linear-gradient(90deg, #10B981 0%, #06B6D4 100%)"
        : "linear-gradient(90deg, #F59E0B 0%, #EF4444 100%)",
      valueColor: blockchainValid
        ? "text-emerald-600 dark:text-emerald-400"
        : "text-amber-600 dark:text-amber-400",
    },
    {
      label: "Kapal Ambang Kuota Kritis (<15%)",
      rate: `${criticalRateNum}%`,
      barWidth: criticalCount > 0 ? Math.max(8, criticalRateNum) : 0,
      status:
        criticalCount > 0
          ? `${criticalCount} dari ${totalShips} kapal kritis`
          : "0 kapal berstatus kritis",
      gradient:
        criticalCount > 0
          ? "linear-gradient(90deg, #F59E0B 0%, #F97316 100%)"
          : "linear-gradient(90deg, #10B981 0%, #34D399 100%)",
      valueColor:
        criticalCount > 0
          ? "text-amber-600 dark:text-amber-400"
          : "text-emerald-600 dark:text-emerald-400",
    },
  ];

  return (
    <section className="bg-white dark:bg-[#0f1729] border border-[#E5E7EB] dark:border-[#1f2a42] rounded-2xl shadow-subtle flex flex-col justify-between h-full">
      <div>
        <div className="px-5 pt-5 pb-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <ShieldCheck size={15} strokeWidth={2} aria-hidden="true" />
            </span>
            <h2 className="m-0 text-[15px] font-bold text-ink dark:text-[#e8edf7] truncate tracking-tight">
              Ringkasan Kepatuhan Regulator
            </h2>
          </div>

          <Link
            to="/regulator/predict-quota"
            className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#4F46E5] dark:text-indigo-400 hover:underline no-underline shrink-0"
          >
            <span>Prediksi AI</span>
            <ArrowUpRight size={13} aria-hidden="true" />
          </Link>
        </div>

        <div className="px-5 pb-5 pt-1 space-y-4">
          {metrics.map((m) => (
            <div key={m.label} className="space-y-1.5">
              <div className="flex items-center justify-between gap-3 text-[13px]">
                <span className="font-semibold text-ink dark:text-slate-100 truncate">
                  {m.label}
                </span>
                <span className={`text-[13px] font-bold tabular-nums shrink-0 ${m.valueColor}`}>
                  {m.rate}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[#F1F5F9] dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-700 ease-out"
                  style={{
                    width: `${m.barWidth}%`,
                    background: m.gradient,
                  }}
                />
              </div>
              <div className="text-[11.5px] text-subtext dark:text-slate-400">
                {m.status}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="px-5 py-3.5 border-t border-[#F1F5F9] dark:border-slate-800 flex items-center justify-between text-[12px] text-subtext dark:text-[#98a6c0]">
        <span>Mode Pemantauan</span>
        <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-600 dark:text-emerald-400">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          Realtime Audit
        </span>
      </div>
    </section>
  );
}
