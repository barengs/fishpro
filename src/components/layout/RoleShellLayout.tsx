import { useEffect, useState, type ReactNode } from "react";
import { Link, Outlet } from "react-router-dom";
import { PanelLeft, X } from "lucide-react";
import { Logo } from "../ui";
import { FullscreenToggle } from "./FullscreenToggle";
import { NotificationBell } from "./NotificationBell";
import { QuickSearchMenu, type QuickSearchItem } from "./QuickSearchMenu";
import { UserProfileBadge } from "./UserProfileBadge";
import { ThemeToggle } from "../theme";

interface RoleShellLayoutProps {
  homePath: string;
  brandSublabel: string;
  sidebarAriaLabel: string;
  storageKey?: string;
  searchItems: QuickSearchItem[];
  searchPlaceholder?: string;
  renderNav: (onNavigate?: () => void) => ReactNode;
  desktopBottomSlot: ReactNode;
  mobileBottomSlot?: ReactNode;
  userInfo: {
    initials: string;
    name: string;
    role: string;
    email?: string;
    rawRole?: string;
    avatarUrl?: string | null;
  };
  avatarBg?: string;
  footerLeft: string;
  footerRight: string;
  onLogout: () => Promise<void> | void;
}

/**
 * Shared DropX responsive dashboard shell (sidebar + mobile drawer + translucent
 * header + bordered action pills + footer) used consistently across all roles.
 */
export function RoleShellLayout({
  homePath,
  brandSublabel,
  sidebarAriaLabel,
  storageKey,
  searchItems,
  searchPlaceholder = "Cari menu... (Ctrl+K)",
  renderNav,
  desktopBottomSlot,
  mobileBottomSlot,
  userInfo,
  avatarBg,
  footerLeft,
  footerRight,
  onLogout,
}: RoleShellLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(() => {
    if (storageKey && typeof window !== "undefined") {
      const saved = localStorage.getItem(storageKey);
      if (saved !== null) return saved === "true";
    }
    return true;
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(
    () => typeof window !== "undefined" && window.innerWidth >= 768,
  );

  useEffect(() => {
    const handleResize = () => setIsDesktop(window.innerWidth >= 768);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const handleToggleSidebar = () => {
    if (isDesktop) {
      setSidebarOpen((prev) => {
        const next = !prev;
        if (storageKey) {
          localStorage.setItem(storageKey, String(next));
        }
        return next;
      });
    } else {
      setMobileOpen((prev) => !prev);
    }
  };

  const isOpen = isDesktop ? sidebarOpen : mobileOpen;

  return (
    <div className="min-h-screen bg-[#F6F7F9] dark:bg-[#0A101D] text-ink dark:text-[#E8EDF7] flex flex-row">
      {/* 1. Desktop Left Sidebar */}
      <aside
        aria-label={sidebarAriaLabel}
        data-lenis-prevent
        className={`hidden md:flex flex-col bg-white dark:bg-[#111827] text-ink dark:text-white fixed top-0 bottom-0 left-0 z-30 transition-all duration-200 overflow-hidden ${
          sidebarOpen
            ? "w-[240px] border-r border-[#E5E7EB] dark:border-slate-800"
            : "w-0 border-r-0 pointer-events-none"
        }`}
      >
        <div className="w-[240px] flex flex-col h-full shrink-0 overflow-hidden justify-between">
          <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
            {/* Brand Header */}
            <div className="h-16 px-4 border-b border-[#E5E7EB]/80 dark:border-slate-800 flex items-center shrink-0">
              <Link to={homePath} className="no-underline flex flex-col">
                <Logo variant="light" size={26} />
                <span className="text-[9.5px] font-semibold tracking-[0.12em] uppercase text-faint dark:text-slate-400 pl-[36px] -mt-1">
                  {brandSublabel}
                </span>
              </Link>
            </div>

            {/* Navigation Links */}
            <div
              data-lenis-prevent
              className="flex-1 overflow-y-auto overflow-x-hidden overscroll-contain p-3 min-h-0"
            >
              {renderNav()}
            </div>
          </div>

          {/* Bottom status */}
          <div className="p-3 border-t border-[#E5E7EB]/80 dark:border-slate-800 space-y-2 shrink-0">
            {desktopBottomSlot}
          </div>
        </div>
      </aside>

      {/* 2. Mobile Drawer Overlay */}
      <div
        className={`fixed inset-0 z-50 md:hidden transition-all duration-300 ease-in-out ${
          mobileOpen
            ? "opacity-100 pointer-events-auto visible"
            : "opacity-0 pointer-events-none invisible"
        }`}
        aria-hidden={!mobileOpen}
      >
        <div
          className="absolute inset-0 bg-[#09090B]/25 backdrop-blur-[1px] cursor-pointer"
          onClick={() => setMobileOpen(false)}
        />

        <div
          role="dialog"
          aria-label="Menu navigasi"
          data-lenis-prevent
          className={`relative w-[240px] max-w-[80vw] h-full bg-white dark:bg-[#111827] border-r border-[#E5E7EB] dark:border-slate-800 text-ink dark:text-white flex flex-col shadow-popover z-10 transition-transform duration-300 ease-in-out overflow-hidden justify-between ${
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
            <div className="h-16 px-4 border-b border-[#E5E7EB]/80 dark:border-slate-800 flex items-center justify-between shrink-0">
              <Link
                to={homePath}
                onClick={() => setMobileOpen(false)}
                className="no-underline flex flex-col"
              >
                <Logo variant="light" size={26} />
                <span className="text-[9.5px] font-semibold tracking-[0.12em] uppercase text-faint dark:text-slate-400 pl-[36px] -mt-1">
                  {brandSublabel}
                </span>
              </Link>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Tutup menu navigasi"
                className="w-7 h-7 rounded-sm border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-center text-charcoal hover:text-ink dark:text-slate-300 cursor-pointer transition-colors"
              >
                <X size={15} aria-hidden="true" />
              </button>
            </div>

            <div
              data-lenis-prevent
              className="flex-1 overflow-y-auto overflow-x-hidden overscroll-contain p-3 min-h-0"
            >
              {renderNav(() => setMobileOpen(false))}
            </div>
          </div>

          <div className="p-3 border-t border-[#E5E7EB]/80 dark:border-slate-800 shrink-0">
            {mobileBottomSlot ?? desktopBottomSlot}
          </div>
        </div>
      </div>

      {/* 3. Main View Area */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-200 ease-in-out ${
          sidebarOpen ? "md:pl-[240px]" : "md:pl-0"
        }`}
      >
        <header className="h-16 px-4 sm:px-6 bg-white/95 dark:bg-[#0f1729]/95 backdrop-blur-md border-b border-[#E5E7EB] dark:border-[#1f2a42] sticky top-0 z-30 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <button
              type="button"
              onClick={handleToggleSidebar}
              title={isOpen ? "Tutup menu" : "Buka menu"}
              aria-label={isOpen ? "Tutup menu" : "Buka menu"}
              aria-expanded={isOpen}
              className="w-9 h-9 rounded-md border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-800/80 hover:bg-[#F3F4F6] dark:hover:bg-slate-800 flex items-center justify-center text-charcoal hover:text-ink dark:text-slate-300 transition-colors cursor-pointer shrink-0"
            >
              <PanelLeft size={16} aria-hidden="true" />
            </button>

            <QuickSearchMenu
              items={searchItems}
              placeholder={searchPlaceholder}
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <FullscreenToggle compact bordered />
            <ThemeToggle compact bordered />
            <NotificationBell bordered />
            <UserProfileBadge
              initials={userInfo.initials}
              name={userInfo.name}
              role={userInfo.role}
              email={userInfo.email}
              rawRole={userInfo.rawRole}
              avatarUrl={userInfo.avatarUrl}
              avatarBg={avatarBg}
              bordered
              onLogout={onLogout}
            />
          </div>
        </header>

        <main className="flex-1 min-w-0 p-4 sm:p-6 max-w-[1440px] w-full mx-auto flex flex-col">
          <div className="flex-1 space-y-5">
            <Outlet />
          </div>
          <footer className="mt-8 pt-4 border-t border-[#E5E7EB] dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[12px] text-subtext dark:text-slate-400">
            <span>
              © {new Date().getFullYear()} {footerLeft}
            </span>
            <span>
              {footerRight} ·{" "}
              <strong className="font-semibold text-[#4F46E5] dark:text-indigo-400">
                FishPro
              </strong>
            </span>
          </footer>
        </main>
      </div>
    </div>
  );
}
