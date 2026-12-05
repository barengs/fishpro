import { Link } from "react-router-dom";
import { ArrowUpRight, type LucideIcon } from "lucide-react";

export type DropXGradientTone = "indigo" | "emerald" | "cyan" | "coral";

interface DropXGradientKpiCardProps {
  label: string;
  value: string;
  trendValue: string;
  trendLabel: string;
  tone: DropXGradientTone;
  Icon: LucideIcon;
  to?: string;
  loading?: boolean;
}

const TONE_STYLES: Record<
  DropXGradientTone,
  { background: string; shadow: string }
> = {
  indigo: {
    background: "linear-gradient(135deg, #7C69EF 0%, #5B4CF5 100%)",
    shadow: "0 12px 24px -14px rgba(91, 76, 245, 0.55)",
  },
  emerald: {
    background: "linear-gradient(135deg, #10B981 0%, #059669 100%)",
    shadow: "0 12px 24px -14px rgba(5, 150, 105, 0.5)",
  },
  cyan: {
    background: "linear-gradient(135deg, #06B6D4 0%, #0284C7 100%)",
    shadow: "0 12px 24px -14px rgba(2, 132, 199, 0.5)",
  },
  coral: {
    background: "linear-gradient(135deg, #FB7154 0%, #EA4335 100%)",
    shadow: "0 12px 24px -14px rgba(234, 67, 53, 0.5)",
  },
};

/**
 * Vibrant gradient KPI stat card matching DropX Dashboard top metric row.
 */
export function DropXGradientKpiCard({
  label,
  value,
  trendValue,
  trendLabel,
  tone,
  Icon,
  to,
  loading = false,
}: DropXGradientKpiCardProps) {
  const style = TONE_STYLES[tone];
  const baseClassName =
    "relative overflow-hidden rounded-2xl p-5 text-white no-underline flex flex-col justify-between min-h-[126px] transition-all duration-200 hover:-translate-y-0.5 group";

  const innerContent = (
    <>
      {/* Layered decorative circles matching DropX cards */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-8 -right-6 w-28 h-28 rounded-full bg-white/10 transition-transform duration-300 group-hover:scale-110"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-9 right-5 w-24 h-24 rounded-full bg-white/10 transition-transform duration-300 group-hover:scale-105"
      />

      <div className="flex items-start justify-between gap-3 relative z-10">
        <span className="text-[13px] font-medium text-white/90 leading-snug">
          {label}
        </span>
        <span
          aria-hidden="true"
          className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center text-white shrink-0 backdrop-blur-[2px]"
        >
          <Icon size={17} strokeWidth={2} />
        </span>
      </div>

      <div className="relative z-10 mt-2">
        {loading ? (
          <div className="h-8 w-28 rounded-lg bg-white/25 animate-pulse my-1" />
        ) : (
          <div className="text-[26px] sm:text-[28px] font-extrabold tracking-tight leading-tight tabular-nums text-white">
            {value}
          </div>
        )}

        <div className="mt-2 flex items-center gap-1.5 text-[12px] text-white/85">
          <span className="inline-flex items-center gap-0.5 font-semibold text-white shrink-0">
            <ArrowUpRight size={13} strokeWidth={2.3} aria-hidden="true" />
            {trendValue}
          </span>
          <span className="truncate text-white/80">{trendLabel}</span>
        </div>
      </div>
    </>
  );

  if (!to) {
    return (
      <div
        style={{ background: style.background, boxShadow: style.shadow }}
        className={baseClassName}
      >
        {innerContent}
      </div>
    );
  }

  return (
    <Link
      to={to}
      style={{ background: style.background, boxShadow: style.shadow }}
      className={baseClassName}
    >
      {innerContent}
    </Link>
  );
}
