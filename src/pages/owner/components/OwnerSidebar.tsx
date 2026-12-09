import { useMemo, useSyncExternalStore } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Anchor, ClipboardList, LayoutDashboard, Ship } from "lucide-react";
import {
  RoleShellLayout,
  filterPermittedNavGroups,
  type QuickSearchItem,
  SidebarNavGroups,
  type SidebarNavGroup,
  createAccountNavGroup,
  createAccountSearchItems,
} from "../../../components/layout";
import { RoleAvatar } from "../../../components/ui";
import { authService, getUserDisplayInfo } from "../../../services/auth";
import { useToast } from "../../../components/toast";

const ownerSearchItems: QuickSearchItem[] = [
  {
    label: "Beranda",
    to: "/owner",
    category: "Ringkasan",
    icon: LayoutDashboard,
    keywords: ["ringkasan", "beranda", "statistik", "overview"],
  },
  {
    label: "Armada Kapal",
    to: "/owner/fleet",
    category: "Armada",
    icon: Ship,
    keywords: ["kapal", "armada", "kuota", "sipi", "gt", "gross tonnage"],
  },
  {
    label: "Nahkoda",
    to: "/owner/captains",
    category: "Armada",
    icon: Anchor,
    keywords: ["nahkoda", "captain", "lisensi", "sikpi", "kapten"],
  },
  {
    label: "Laporan Tangkapan",
    to: "/owner/catches",
    category: "Operasional",
    icon: ClipboardList,
    keywords: [
      "tangkapan",
      "laporan",
      "log",
      "ikan",
      "pnbp",
      "riwayat",
      "wpp",
    ],
  },
  ...createAccountSearchItems("/owner"),
];

const ownerNavGroups: SidebarNavGroup[] = [
  {
    title: "Menu Utama",
    items: [
      {
        label: "Beranda",
        to: "/owner",
        end: true,
        Icon: LayoutDashboard,
        prefetch: () => import("../OwnerDashboard"),
      },
      {
        label: "Armada Kapal",
        to: "/owner/fleet",
        Icon: Ship,
        prefetch: () => import("../FleetPage"),
      },
      {
        label: "Nahkoda",
        to: "/owner/captains",
        Icon: Anchor,
        prefetch: () => import("../CaptainsPage"),
      },
      {
        label: "Laporan Tangkapan",
        to: "/owner/catches",
        Icon: ClipboardList,
        prefetch: () => import("../OwnerCatchesPage"),
      },
    ],
  },
  createAccountNavGroup("/owner"),
];

export function OwnerSidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const userSnapshot = useSyncExternalStore(
    authService.subscribeUserChange,
    () => authService.getUserMenusSnapshot(),
    () => "",
  );
  const visibleGroups = useMemo(() => {
    void userSnapshot;
    return filterPermittedNavGroups(
      ownerNavGroups,
      (path) => authService.hasMenuPermission(path),
      authService.isSuperAdmin(),
    );
  }, [userSnapshot]);

  return (
    <SidebarNavGroups
      groups={visibleGroups}
      ariaLabel="Navigasi Pemilik"
      onNavigate={onNavigate}
    />
  );
}

export const SidebarBody = OwnerSidebarNav;
export const OwnerSidebar = OwnerSidebarNav;

export function OwnerLayout() {
  const navigate = useNavigate();
  const toast = useToast();
  const userInfo = getUserDisplayInfo();
  const userSnapshot = useSyncExternalStore(
    authService.subscribeUserChange,
    () => authService.getUserMenusSnapshot(),
    () => "",
  );
  const visibleSearchItems = useMemo(() => {
    void userSnapshot;
    return ownerSearchItems.filter(
      (item) =>
        item.to.startsWith("/owner/profile") ||
        authService.hasMenuPermission(item.to),
    );
  }, [userSnapshot]);

  if (!authService.isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }

  const userRole = authService.getUserRole();
  if (userRole === "regulator") {
    return <Navigate to="/regulator" replace />;
  }
  if (userRole === "admin") {
    return <Navigate to="/admin" replace />;
  }
  if (userRole === "captain") {
    return <Navigate to="/captain" replace />;
  }

  const handleLogout = async () => {
    await authService.logout();
    toast.success("Anda sudah keluar.");
    navigate("/login", { replace: true });
  };

  return (
    <RoleShellLayout
      homePath="/owner"
      brandSublabel="Armada"
      sidebarAriaLabel="Navigasi Pemilik"
      storageKey="fco-owner-sidebar-open"
      searchItems={visibleSearchItems}
      searchPlaceholder="Cari menu..."
      renderNav={(onNavigate) => <OwnerSidebarNav onNavigate={onNavigate} />}
      desktopBottomSlot={
        <div className="flex items-center gap-2 p-2 rounded-lg bg-[#F9FAFB] dark:bg-slate-800/60 border border-[#E5E7EB] dark:border-slate-700">
          <RoleAvatar
            role={userInfo.rawRole || "owner"}
            avatarUrl={userInfo.avatarUrl}
            name={userInfo.name}
            size="sm"
            decorative
          />
          <div className="min-w-0">
            <p className="text-[10px] font-medium text-subtext leading-none">
              Armada
            </p>
            <p className="text-[12px] font-semibold text-ink dark:text-white truncate mt-0.5">
              Pemilik Kapal
            </p>
          </div>
        </div>
      }
      userInfo={{
        initials: userInfo.initials,
        name: userInfo.name,
        role: userInfo.roleLabel,
        email: userInfo.email,
        rawRole: userInfo.rawRole,
        avatarUrl: userInfo.avatarUrl,
      }}
      footerLeft="FishPro Armada"
      footerRight="Manajemen Pemilik Kapal"
      onLogout={handleLogout}
    />
  );
}
