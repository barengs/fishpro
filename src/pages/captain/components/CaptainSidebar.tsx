import { useMemo, useSyncExternalStore } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { ClipboardList, LayoutDashboard, Ship } from "lucide-react";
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

const captainSearchItems: QuickSearchItem[] = [
  {
    label: "Beranda",
    to: "/captain",
    category: "Ringkasan",
    icon: LayoutDashboard,
    keywords: ["ringkasan", "beranda", "statistik"],
  },
  {
    label: "Riwayat Tangkapan",
    to: "/captain/catches",
    category: "Operasional",
    icon: ClipboardList,
    keywords: ["tangkapan", "laporan", "ikan", "bobot", "volume", "catches"],
  },
  {
    label: "Kapal Saya",
    to: "/captain/ship",
    category: "Armada",
    icon: Ship,
    keywords: ["kapal", "spesifikasi", "gt", "mesin", "dimensi"],
  },
  ...createAccountSearchItems("/captain"),
];

const captainNavGroups: SidebarNavGroup[] = [
  {
    title: "Menu Utama",
    items: [
      {
        label: "Beranda",
        to: "/captain",
        end: true,
        Icon: LayoutDashboard,
        prefetch: () => import("../CaptainDashboard"),
      },
      {
        label: "Riwayat Tangkapan",
        to: "/captain/catches",
        Icon: ClipboardList,
        prefetch: () => import("../MyCatchesPage"),
      },
      {
        label: "Kapal Saya",
        to: "/captain/ship",
        Icon: Ship,
        prefetch: () => import("../MyShipPage"),
      },
    ],
  },
  createAccountNavGroup("/captain"),
];

export function CaptainSidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const userSnapshot = useSyncExternalStore(
    authService.subscribeUserChange,
    () => authService.getUserMenusSnapshot(),
    () => "",
  );
  const visibleGroups = useMemo(() => {
    void userSnapshot;
    return filterPermittedNavGroups(
      captainNavGroups,
      (path) => authService.hasMenuPermission(path),
      authService.isSuperAdmin(),
    );
  }, [userSnapshot]);

  return (
    <SidebarNavGroups
      groups={visibleGroups}
      ariaLabel="Navigasi Nahkoda"
      onNavigate={onNavigate}
    />
  );
}

export const SidebarBody = CaptainSidebarNav;
export const CaptainSidebar = CaptainSidebarNav;

export function CaptainLayout() {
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
    return captainSearchItems.filter(
      (item) =>
        item.to.startsWith("/captain/profile") ||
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
  if (userRole === "owner") {
    return <Navigate to="/owner" replace />;
  }

  const handleLogout = async () => {
    await authService.logout();
    toast.success("Anda sudah keluar.");
    navigate("/login", { replace: true });
  };

  return (
    <RoleShellLayout
      homePath="/captain"
      brandSublabel="Operasional Laut"
      sidebarAriaLabel="Navigasi Nahkoda"
      storageKey="fco-captain-sidebar-open"
      searchItems={visibleSearchItems}
      searchPlaceholder="Cari menu..."
      renderNav={(onNavigate) => <CaptainSidebarNav onNavigate={onNavigate} />}
      desktopBottomSlot={
        <div className="flex items-center gap-2 p-2 rounded-lg bg-[#F9FAFB] dark:bg-slate-800/60 border border-[#E5E7EB] dark:border-slate-700">
          <RoleAvatar
            role={userInfo.rawRole || "captain"}
            avatarUrl={userInfo.avatarUrl}
            name={userInfo.name}
            size="sm"
            decorative
          />
          <div className="min-w-0">
            <p className="text-[10px] font-medium text-subtext leading-none">
              Kapal
            </p>
            <p className="text-[12px] font-semibold text-ink dark:text-white truncate mt-0.5">
              Nahkoda Laut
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
      footerLeft="FishPro Nahkoda"
      footerRight="Pelaporan Tangkapan & Kuota Kapal"
      onLogout={handleLogout}
    />
  );
}
