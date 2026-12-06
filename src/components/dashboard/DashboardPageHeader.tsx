import type { ReactNode } from "react";
import { PageBreadcrumb } from "../layout/PageBreadcrumb";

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
        <PageBreadcrumb items={[breadcrumbLabel]} className="mb-1" />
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
