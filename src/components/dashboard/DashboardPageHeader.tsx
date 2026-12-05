import type { ReactNode } from "react";
import { Home } from "lucide-react";

interface DashboardPageHeaderProps {
  breadcrumbLabel?: string;
  title?: string;
  subtitle: string;
  badge?: ReactNode;
  actions?: ReactNode;
}

/**
 * DropX-styled dashboard breadcrumb + heading + subtitle header shared across roles.
 */
export function DashboardPageHeader({
  breadcrumbLabel = "Dashboard",
  title = "Dashboard",
  subtitle,
  badge,
  actions,
}: DashboardPageHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
      <div className="min-w-0">
        <div className="flex items-center gap-1.5 text-[12.5px] font-medium text-subtext dark:text-[#98a6c0] mb-1">
          <Home size={13} aria-hidden="true" />
          <span className="text-slate-300 dark:text-slate-600">&gt;</span>
          <span className="text-ink dark:text-[#e8edf7] font-semibold">
            {breadcrumbLabel}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="m-0 text-[22px] sm:text-[25px] font-bold tracking-tight text-ink dark:text-[#e8edf7] leading-tight">
            {title}
          </h1>
          {badge}
        </div>
        <p className="m-0 text-[13px] text-subtext dark:text-[#98a6c0] mt-1">
          {subtitle}
        </p>
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}
