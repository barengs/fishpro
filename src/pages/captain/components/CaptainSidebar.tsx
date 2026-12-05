import { Navigate, useNavigate } from "react-router-dom";
import { ClipboardList, LayoutDashboard, Ship } from "lucide-react";
import {
  RoleShellLayout,
  type QuickSearchItem,
  SidebarNavGroups,
  type SidebarNavGroup,
  createAccountNavGroup,
  createAccountSearchItems,
} from "../../../components/layout";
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
  return (
    <SidebarNavGroups
      groups={captainNavGroups}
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
      searchItems={captainSearchItems}
      searchPlaceholder="Cari menu..."
      renderNav={(onNavigate) => <CaptainSidebarNav onNavigate={onNavigate} />}
      desktopBottomSlot={
        <div className="flex items-center justify-between p-2 rounded-xl bg-[#F9FAFB] dark:bg-slate-800/60 border border-[#E5E7EB] dark:border-slate-700">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-skyaccent text-white flex items-center justify-center text-[10px] font-bold shrink-0">
              CPT
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-medium text-subtext leading-none">
                Kapal
              </p>
              <p className="text-[12px] font-semibold text-ink dark:text-white truncate mt-0.5">
                Nahkoda Laut
              </p>
            </div>
          </div>
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
        </div>
      }
      userInfo={{
        initials: userInfo.initials,
        name: userInfo.name,
        role: userInfo.roleLabel,
        email: userInfo.email,
        rawRole: userInfo.rawRole,
      }}
      footerLeft="FishPro Nahkoda"
      footerRight="Pelaporan Tangkapan & Kuota Kapal"
      onLogout={handleLogout}
    />
  );
}
