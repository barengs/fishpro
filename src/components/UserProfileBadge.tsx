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
import { DetailModal, type DetailField } from "./DetailModal";
import { RoleBadge } from "./RoleBadge";
import { useTheme } from "./theme/useTheme";
import { authService, getUserDisplayInfo } from "../services/auth";

interface UserProfileBadgeProps {
  initials: string;
  name: string;
  role: string;
  email?: string;
  rawRole?: string;
  avatarBg?: string;
  bordered?: boolean;
  onLogout?: () => void | Promise<void>;
  isLoggingOut?: boolean;
}

/**
 * Topbar user profile pill and dropdown menu styled after DropX Admin,
 * providing Profile detail modal, Account Settings modal, Lock Screen, and Logout.
 */
export function UserProfileBadge({
  initials,
  name,
  role,
  email,
  rawRole,
  avatarBg,
  bordered = false,
  onLogout,
  isLoggingOut: externalLoggingOut,
}: UserProfileBadgeProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [internalLoggingOut, setInternalLoggingOut] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, toggle: toggleTheme } = useTheme();

  const isLoggingOut = externalLoggingOut ?? internalLoggingOut;
  const storedUser = authService.getStoredUser();
  const displayInfo = getUserDisplayInfo();
  const resolvedEmail = email || displayInfo.email;
  const resolvedRoleKey = rawRole || displayInfo.rawRole;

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
    navigate("/lock-screen", { replace: true });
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

  const avatarStyle =
    avatarBg && avatarBg.startsWith("#")
      ? { backgroundColor: avatarBg }
      : { background: "linear-gradient(135deg, #6366F1 0%, #06B6D4 100%)" };

  const avatarClass =
    avatarBg && !avatarBg.startsWith("#") && avatarBg !== "bg-[#2563EB]"
      ? avatarBg
      : "";

  const profile = storedUser?.profile;
  const profileFields: DetailField[] = [
    { label: "Nama Lengkap", value: name },
    { label: "Username", value: `@${displayInfo.username}` },
    { label: "Email / Kontak", value: resolvedEmail },
    { label: "Peran Akses", value: displayInfo.roleLabel },
    ...(profile?.department
      ? [{ label: "Departemen", value: profile.department }]
      : []),
    ...(profile?.position
      ? [{ label: "Jabatan", value: profile.position }]
      : []),
    ...(profile?.phone ? [{ label: "Telepon", value: profile.phone }] : []),
    ...(profile?.license_number
      ? [{ label: "No. Lisensi", value: profile.license_number }]
      : []),
  ];

  const settingsFields: DetailField[] = [
    {
      label: "Tema Tampilan",
      value: (
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-medium">
            {theme === "dark" ? "Mode Gelap" : "Mode Terang"}
          </span>
          <button
            type="button"
            onClick={toggleTheme}
            className="px-3 py-1 rounded-lg border border-[#E5E7EB] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 hover:bg-[#F1F5F9] dark:hover:bg-slate-700 text-xs font-semibold text-ink dark:text-white cursor-pointer transition-colors"
          >
            Ubah ke {theme === "dark" ? "Terang" : "Gelap"}
          </button>
        </div>
      ),
      fullWidth: true,
    },
    {
      label: "Keamanan Sesi",
      value: (
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-subtext dark:text-slate-400">
            Kunci layar sementara tanpa keluar dari akun
          </span>
          <button
            type="button"
            onClick={() => {
              setSettingsModalOpen(false);
              handleLockScreen();
            }}
            className="px-3 py-1 rounded-lg border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-[#F3F4F6] dark:hover:bg-slate-700 text-xs font-semibold text-ink dark:text-white cursor-pointer transition-colors shrink-0"
          >
            Kunci Sekarang
          </button>
        </div>
      ),
      fullWidth: true,
    },
    ...(authService.isSuperAdmin()
      ? [
          {
            label: "Manajemen Petugas",
            value: (
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-subtext dark:text-slate-400">
                  Kelola peran &amp; akun administrator
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSettingsModalOpen(false);
                    navigate("/admin/roles?tab=admin-users");
                  }}
                  className="px-3 py-1 rounded-lg border-0 bg-[#4F46E5] hover:bg-[#4338CA] text-xs font-semibold text-white cursor-pointer transition-colors shrink-0"
                >
                  Buka Pengaturan
                </button>
              </div>
            ),
            fullWidth: true,
          },
        ]
      : []),
  ];

  return (
    <>
      <div ref={rootRef} className="relative">
        <button
          type="button"
          onClick={() => setDropdownOpen(!dropdownOpen)}
          aria-haspopup="menu"
          aria-expanded={dropdownOpen}
          aria-label={`Menu profil ${name} (${initials})`}
          className={`flex items-center gap-2.5 pl-1.5 pr-2.5 py-1 rounded-full transition-colors cursor-pointer text-left ${
            bordered
              ? "border border-[#E5E7EB] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800/80 hover:bg-[#F1F5F9] dark:hover:bg-slate-800"
              : "border-none bg-transparent hover:bg-gray-100/70 dark:hover:bg-slate-800"
          }`}
        >
          <div
            style={avatarClass ? undefined : avatarStyle}
            className={`w-7 h-7 rounded-lg ${avatarClass} text-white text-[11px] font-bold flex items-center justify-center shrink-0 shadow-subtle`}
          >
            {initials}
          </div>
          <div className="min-w-0 text-left hidden sm:block leading-tight">
            <div className="text-[12.5px] font-semibold text-ink dark:text-white truncate max-w-36">
              {name}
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
            className="absolute right-0 top-full mt-2 w-60 bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-slate-800 rounded-2xl shadow-popover z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150"
          >
            <div className="px-4 py-3 border-b border-[#E5E7EB] dark:border-slate-800">
              <div className="text-[14px] font-bold text-ink dark:text-white truncate">
                {name}
              </div>
              <div className="text-[12px] text-subtext dark:text-slate-400 truncate mt-0.5">
                {resolvedEmail}
              </div>
            </div>

            <div className="py-1.5">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setDropdownOpen(false);
                  setProfileModalOpen(true);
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
                  setSettingsModalOpen(true);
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

      <DetailModal
        open={profileModalOpen}
        title={name}
        subtitle={`Akun terdaftar · ${resolvedEmail}`}
        badge={<RoleBadge role={resolvedRoleKey} size="sm" />}
        fields={profileFields}
        onClose={() => setProfileModalOpen(false)}
      />

      <DetailModal
        open={settingsModalOpen}
        title="Pengaturan Akun"
        subtitle="Preferensi tampilan dan keamanan sesi FishPro"
        fields={settingsFields}
        onClose={() => setSettingsModalOpen(false)}
      />
    </>
  );
}
