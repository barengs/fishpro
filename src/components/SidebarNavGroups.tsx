import { useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import { ChevronDown } from "lucide-react";

export interface SidebarSubItem {
  label: string;
  to: string;
  tabKey: string;
  isDefault?: boolean;
  Icon?: LucideIcon;
}

export interface SidebarNavItem {
  label: string;
  to: string;
  end?: boolean;
  Icon: LucideIcon;
  prefetch?: () => Promise<unknown>;
  children?: SidebarSubItem[];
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
                      `w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13.5px] transition-colors cursor-pointer no-underline ${
                        isActive
                          ? "bg-[#EEF2FF] dark:bg-indigo-500/15 text-[#4F46E5] dark:text-indigo-300 font-semibold"
                          : "text-inkSoft dark:text-slate-300 hover:bg-[#F3F4F6]/70 dark:hover:bg-slate-800/60 font-medium"
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <item.Icon
                          size={17}
                          className={`shrink-0 transition-colors ${
                            isActive
                              ? "text-[#4F46E5] dark:text-indigo-300"
                              : "text-charcoal dark:text-slate-400"
                          }`}
                          strokeWidth={isActive ? 2.2 : 1.75}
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
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-[13.5px] transition-colors cursor-pointer border-0 text-left ${
                      isParentActive
                        ? "bg-[#EEF2FF] dark:bg-indigo-500/15 text-[#4F46E5] dark:text-indigo-300 font-semibold"
                        : "bg-transparent text-inkSoft dark:text-slate-300 hover:bg-[#F3F4F6]/70 dark:hover:bg-slate-800/60 font-medium"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <item.Icon
                        size={17}
                        className={`shrink-0 transition-colors ${
                          isParentActive
                            ? "text-[#4F46E5] dark:text-indigo-300"
                            : "text-charcoal dark:text-slate-400"
                        }`}
                        strokeWidth={isParentActive ? 2.2 : 1.75}
                        aria-hidden="true"
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <ChevronDown
                      size={15}
                      aria-hidden="true"
                      className={`shrink-0 text-charcoal dark:text-slate-400 transition-transform duration-200 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div className="ml-4 pl-2.5 border-l border-[#E5E7EB] dark:border-slate-700/80 flex flex-col gap-0.5 mt-1 mb-0.5">
                      {item.children!.map((sub) => {
                        const isSubActive =
                          isParentActive &&
                          (currentTab === sub.tabKey ||
                            (!currentTab && Boolean(sub.isDefault)));
                        const SubIcon = sub.Icon;

                        return (
                          <Link
                            key={sub.to}
                            to={sub.to}
                            onClick={onNavigate}
                            onMouseEnter={item.prefetch}
                            className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[12.5px] transition-colors cursor-pointer no-underline ${
                              isSubActive
                                ? "bg-[#EEF2FF]/80 dark:bg-indigo-500/15 text-[#4F46E5] dark:text-indigo-300 font-semibold"
                                : "text-inkSoft dark:text-slate-400 hover:bg-[#F3F4F6]/70 dark:hover:bg-slate-800/60 font-medium"
                            }`}
                          >
                            {SubIcon && (
                              <SubIcon
                                size={14}
                                className={`shrink-0 transition-colors ${
                                  isSubActive
                                    ? "text-[#4F46E5] dark:text-indigo-300"
                                    : "text-charcoal dark:text-slate-400"
                                }`}
                                strokeWidth={isSubActive ? 2.1 : 1.75}
                                aria-hidden="true"
                              />
                            )}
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
