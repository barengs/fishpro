import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ChevronDown,
  Loader2,
  Lock,
  LogOut,
  Settings,
  ShieldCheck,
  User,
} from "lucide-react";
import { RoleAvatar } from "../ui";
import { authService, getUserDisplayInfo } from "../../services/auth";

interface UserProfileBadgeProps {
  initials: string;
  name: string;
  role: string;
  email?: string;
  rawRole?: string;
  avatarUrl?: string | null;
  avatarBg?: string;
  bordered?: boolean;
  onLogout?: () => void | Promise<void>;
  isLoggingOut?: boolean;
}

function resolveProfileBasePath(pathname: string, rawRole?: string): string {
  if (pathname.startsWith("/admin")) return "/admin";
  if (pathname.startsWith("/staff")) return "/staff";
  if (pathname.startsWith("/regulator")) return "/regulator";
  if (pathname.startsWith("/owner")) return "/owner";
  if (pathname.startsWith("/captain")) return "/captain";
  switch (rawRole) {
    case "superadmin":
      return "/admin";
    case "admin":
      return "/staff";
    case "regulator":
      return "/regulator";
    case "captain":
      return "/captain";
    default:
      return "/owner";
  }
}

/**
 * Topbar user profile pill and dropdown menu styled after DropX Admin,
 * navigating to the dedicated Profile & Account Settings page, Lock Screen, or Logout.
 */
export function UserProfileBadge({
  initials,
  name,
  role,
  email,
  rawRole,
  avatarUrl,
  bordered = false,
  onLogout,
  isLoggingOut: externalLoggingOut,
}: UserProfileBadgeProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [internalLoggingOut, setInternalLoggingOut] = useState(false);
  const [, setUserVersion] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const handleUpdated = () => setUserVersion((v) => v + 1);
    window.addEventListener("fishpro:user-updated", handleUpdated);
    return () => {
      window.removeEventListener("fishpro:user-updated", handleUpdated);
    };
  }, []);

  const isLoggingOut = externalLoggingOut ?? internalLoggingOut;
  const displayInfo = getUserDisplayInfo();
  const resolvedName = displayInfo.name || name;
  const resolvedInitials = displayInfo.initials || initials;
  const resolvedEmail = displayInfo.email || email || "";
  const resolvedAvatarUrl = displayInfo.avatarUrl ?? avatarUrl ?? null;
  const resolvedAvatarRole =
    (displayInfo.rawRole && displayInfo.rawRole !== "guest"
      ? displayInfo.rawRole
      : null) ||
    rawRole ||
    role;
  const basePath = resolveProfileBasePath(
    location.pathname,
    displayInfo.rawRole,
  );

  const handleLogoutClick = async () => {
    if (!onLogout || isLoggingOut) return;
    setInternalLoggingOut(true);
    try {
      await onLogout();
    } finally {
      setInternalLoggingOut(false);
      setDropdownOpen(false);
    }
  };

  const handleLockScreen = () => {
    setDropdownOpen(false);
    authService.lockScreen(`${location.pathname}${location.search}`);
  };

  useEffect(() => {
    if (!dropdownOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDropdownOpen(false);
    };
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, [dropdownOpen]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setDropdownOpen(!dropdownOpen)}
        aria-haspopup="menu"
        aria-expanded={dropdownOpen}
        aria-label={`Menu profil ${resolvedName} (${resolvedInitials})`}
        className={`flex items-center gap-2.5 pl-1.5 pr-2.5 py-1 rounded-md transition-colors cursor-pointer text-left ${
          bordered
            ? "border border-[#E5E7EB] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800/80 hover:bg-[#F1F5F9] dark:hover:bg-slate-800"
            : "border-none bg-transparent hover:bg-gray-100/70 dark:hover:bg-slate-800"
        }`}
      >
        <RoleAvatar
          role={resolvedAvatarRole}
          avatarUrl={resolvedAvatarUrl}
          name={resolvedName}
          size="sm"
          className="shadow-subtle"
          decorative
        />
        <div className="min-w-0 text-left hidden sm:block leading-tight">
          <div className="text-[12.5px] font-semibold text-ink dark:text-white truncate max-w-36">
            {resolvedName}
          </div>
          <div className="text-[11px] font-medium text-subtext dark:text-slate-400 whitespace-nowrap mt-0.5 flex items-center gap-1">
            <ShieldCheck
              size={11}
              className="text-emerald-500 shrink-0"
              strokeWidth={2.2}
              aria-hidden="true"
            />
            <span className="truncate max-w-28">{role}</span>
          </div>
        </div>
        <ChevronDown
          size={14}
          className={`text-subtext dark:text-slate-400 transition-transform duration-200 ${dropdownOpen ? "rotate-180" : ""}`}
          strokeWidth={1.75}
          aria-hidden="true"
        />
      </button>

      {dropdownOpen && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-2 w-60 bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-slate-800 rounded-xl shadow-popover z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        >
          <div className="px-4 py-3 border-b border-[#E5E7EB] dark:border-slate-800 flex items-center gap-3">
            <RoleAvatar
              role={resolvedAvatarRole}
              avatarUrl={resolvedAvatarUrl}
              name={resolvedName}
              size="md"
              decorative
            />
            <div className="min-w-0">
              <div className="text-[14px] font-bold text-ink dark:text-white truncate">
                {resolvedName}
              </div>
              <div className="text-[12px] text-subtext dark:text-slate-400 truncate mt-0.5">
                {resolvedEmail}
              </div>
            </div>
          </div>

          <div className="py-1.5">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setDropdownOpen(false);
                navigate(`${basePath}/profile`);
              }}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-[13.5px] font-medium text-inkSoft dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-800/70 border-0 bg-transparent cursor-pointer transition-colors text-left"
            >
              <User
                size={16}
                className="text-subtext dark:text-slate-400 shrink-0"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>Profil Saya</span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setDropdownOpen(false);
                navigate(`${basePath}/profile?tab=settings`);
              }}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-[13.5px] font-medium text-inkSoft dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-800/70 border-0 bg-transparent cursor-pointer transition-colors text-left"
            >
              <Settings
                size={16}
                className="text-subtext dark:text-slate-400 shrink-0"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>Pengaturan Akun</span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={handleLockScreen}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-[13.5px] font-medium text-inkSoft dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-800/70 border-0 bg-transparent cursor-pointer transition-colors text-left"
            >
              <Lock
                size={16}
                className="text-subtext dark:text-slate-400 shrink-0"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>Kunci Layar</span>
            </button>
          </div>

          {onLogout && (
            <div className="border-t border-[#E5E7EB] dark:border-slate-800 py-1.5">
              <button
                type="button"
                role="menuitem"
                disabled={isLoggingOut}
                onClick={handleLogoutClick}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-[13.5px] font-medium text-rose-500 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 border-0 bg-transparent cursor-pointer transition-colors text-left"
              >
                {isLoggingOut ? (
                  <Loader2
                    size={16}
                    className="animate-spin text-rose-500 shrink-0"
                    aria-hidden="true"
                  />
                ) : (
                  <LogOut
                    size={16}
                    className="text-rose-500 dark:text-rose-400 shrink-0"
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                )}
                <span>{isLoggingOut ? "Keluar..." : "Keluar"}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
