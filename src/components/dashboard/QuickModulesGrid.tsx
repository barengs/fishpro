import { useSyncExternalStore } from "react";
import { Link } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import { authService } from "../../services/auth";

export interface QuickModuleItem {
  title: string;
  subtitle: string;
  to?: string;
  onClick?: () => void;
  Icon: LucideIcon;
  iconBg: string;
}

interface QuickModulesGridProps {
  modules: QuickModuleItem[];
  columnsClass?: string;
}

/**
 * Row of compact DropX quick-access module cards filtered by active RBAC menu permissions.
 */
export function QuickModulesGrid({
  modules,
  columnsClass = "grid-cols-2 sm:grid-cols-3 lg:grid-cols-6",
}: QuickModulesGridProps) {
  useSyncExternalStore(
    authService.subscribeUserChange,
    () => authService.getUserMenusSnapshot(),
    () => "",
  );

  const visibleModules = modules.filter(
    (m) => !m.to || authService.hasMenuPermission(m.to),
  );
  if (visibleModules.length === 0) return null;

  const tileClass =
    "bg-white dark:bg-[#0f1729] border border-[#E5E7EB] dark:border-[#1f2a42] rounded-lg p-4 flex flex-col items-center text-center no-underline transition-all duration-150 hover:-translate-y-0.5 hover:border-indigo-300 dark:hover:border-indigo-500/50 shadow-subtle group cursor-pointer";

  return (
    <div className={`grid ${columnsClass} gap-3.5`}>
      {visibleModules.map((m) => {
        const body = (
          <>
            <span
              className={`w-9 h-9 rounded-md flex items-center justify-center mb-2.5 transition-transform duration-150 group-hover:scale-105 ${m.iconBg}`}
              aria-hidden="true"
            >
              <m.Icon size={17} strokeWidth={1.9} />
            </span>
            <span className="text-[13px] font-semibold text-ink dark:text-white leading-tight">
              {m.title}
            </span>
            <span className="text-[11px] text-subtext dark:text-slate-400 mt-1 truncate max-w-full">
              {m.subtitle}
            </span>
          </>
        );

        if (m.to) {
          return (
            <Link key={`${m.to}-${m.title}`} to={m.to} className={tileClass}>
              {body}
            </Link>
          );
        }

        return (
          <button
            key={m.title}
            type="button"
            onClick={m.onClick}
            className={tileClass}
          >
            {body}
          </button>
        );
      })}
    </div>
  );
}
