import { useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import { ChevronDown } from "lucide-react";

export interface SidebarSubItem {
  label: string;
  to: string;
  tabKey: string;
  isDefault?: boolean;
}

export interface SidebarNavItem {
  label: string;
  to: string;
  end?: boolean;
  Icon: LucideIcon;
  prefetch?: () => Promise<unknown>;
  children?: SidebarSubItem[];
  alwaysVisible?: boolean;
}

export interface SidebarNavGroup {
  title: string;
  superAdminOnly?: boolean;
  items: SidebarNavItem[];
}

interface SidebarNavGroupsProps {
  groups: SidebarNavGroup[];
  ariaLabel: string;
  onNavigate?: () => void;
}

/**
 * Renders grouped sidebar navigation links with optional collapsible sub-menus
 * synchronized to `?tab=` query parameters.
 */
export function SidebarNavGroups({
  groups,
  ariaLabel,
  onNavigate,
}: SidebarNavGroupsProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const currentTab = new URLSearchParams(location.search).get("tab");

  const [expanded, setExpanded] = useState<Record<string, boolean | undefined>>({});

  const toggleExpanded = (key: string, currentOpen: boolean) => {
    setExpanded((prev) => ({ ...prev, [key]: !currentOpen }));
  };

  return (
    <nav
      className="flex flex-col gap-3 py-1 pb-4 w-full min-w-0 overflow-hidden"
      aria-label={ariaLabel}
    >
      {groups.map((group) => (
        <div key={group.title} className="flex flex-col gap-0.5">
          <p className="px-2.5 mb-1.5 mt-2 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-faint dark:text-slate-400">
            {group.title}
          </p>
          <div className="flex flex-col gap-0.5">
            {group.items.map((item) => {
              const hasChildren = Boolean(item.children?.length);
              if (!hasChildren) {
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={onNavigate}
                    onMouseEnter={item.prefetch}
                    className={({ isActive }) =>
                      `w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-[13.5px] transition-colors cursor-pointer no-underline ${
                        isActive
                          ? "bg-[#F1F5F9] dark:bg-slate-800 text-[#1E293B] dark:text-white font-semibold"
                          : "text-[#334155] dark:text-slate-300 hover:bg-[#F1F5F9]/80 dark:hover:bg-slate-800/60 font-medium"
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <item.Icon
                          size={17}
                          className={`shrink-0 transition-colors ${
                            isActive
                              ? "text-[#1E293B] dark:text-white"
                              : "text-[#475569] dark:text-slate-400"
                          }`}
                          strokeWidth={isActive ? 2.1 : 1.75}
                          aria-hidden="true"
                        />
                        <span className="truncate">{item.label}</span>
                      </>
                    )}
                  </NavLink>
                );
              }

              const isParentActive = location.pathname === item.to;
              const isOpen = expanded[item.to] ?? isParentActive;

              return (
                <div key={item.to} className="flex flex-col">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onMouseEnter={item.prefetch}
                    onClick={() => {
                      if (isParentActive) {
                        toggleExpanded(item.to, isOpen);
                      } else {
                        setExpanded((prev) => ({ ...prev, [item.to]: true }));
                        navigate(item.to);
                        onNavigate?.();
                      }
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-md text-[13.5px] transition-colors cursor-pointer border-0 text-left ${
                      isParentActive || isOpen
                        ? "bg-[#F1F5F9] dark:bg-slate-800 text-[#1E293B] dark:text-white font-semibold"
                        : "bg-transparent text-[#334155] dark:text-slate-300 hover:bg-[#F1F5F9]/80 dark:hover:bg-slate-800/60 font-medium"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <item.Icon
                        size={17}
                        className={`shrink-0 transition-colors ${
                          isParentActive || isOpen
                            ? "text-[#1E293B] dark:text-white"
                            : "text-[#475569] dark:text-slate-400"
                        }`}
                        strokeWidth={isParentActive || isOpen ? 2.0 : 1.75}
                        aria-hidden="true"
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <ChevronDown
                      size={15}
                      aria-hidden="true"
                      className={`shrink-0 transition-transform duration-200 ${
                        isParentActive || isOpen
                          ? "text-[#475569] dark:text-slate-300"
                          : "text-[#64748B] dark:text-slate-400"
                      } ${isOpen ? "rotate-180" : ""}`}
                    />
                  </button>

                  {isOpen && (
                    <div className="ml-4 pl-3 border-l border-[#E2E8F0] dark:border-slate-700/80 flex flex-col gap-0.5 mt-1 mb-0.5">
                      {item.children!.map((sub) => {
                        const isSubActive =
                          isParentActive &&
                          (currentTab === sub.tabKey ||
                            (!currentTab && Boolean(sub.isDefault)));

                        return (
                          <Link
                            key={sub.to}
                            to={sub.to}
                            onClick={onNavigate}
                            onMouseEnter={item.prefetch}
                            className={`w-full flex items-center px-2.5 py-1.5 rounded-md text-[12.5px] transition-colors cursor-pointer no-underline ${
                              isSubActive
                                ? "bg-[#F1F5F9] dark:bg-slate-800/80 text-[#334155] dark:text-white font-semibold"
                                : "text-[#64748B] dark:text-slate-400 hover:bg-[#F1F5F9]/70 hover:text-[#334155] dark:hover:bg-slate-800/50 dark:hover:text-slate-200 font-medium"
                            }`}
                          >
                            <span className="truncate">{sub.label}</span>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}
