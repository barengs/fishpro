import { useMemo, useSyncExternalStore } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import {
  Anchor,
  Building2,
  ClipboardList,
  Fish,
  LayoutDashboard,
  MapPin,
  Scale,
  Ship,
} from "lucide-react";
import { RoleAvatar } from "../../../components/ui";
import {
  RoleShellLayout,
  type QuickSearchItem,
  createAccountSearchItems,
} from "../../../components/layout";
import { StaffSidebarNav } from "./StaffSidebarNav";
import { authService, getUserDisplayInfo } from "../../../services/auth";
import { useToast } from "../../../components/toast";

const staffSearchItems: QuickSearchItem[] = [
  {
    label: "Beranda",
    to: "/staff",
    category: "Ringkasan",
    icon: LayoutDashboard,
    keywords: ["beranda", "ringkasan", "overview", "staf", "statistik"],
  },
  {
    label: "Timbangan IoT",
    to: "/staff/scales",
    category: "Operasional Lapangan",
    icon: Scale,
    keywords: [
      "timbangan",
      "iot",
      "timbang",
      "scale",
      "dermaga",
      "pelabuhan",
      "bobot",
    ],
  },
  {
    label: "Laporan Tangkapan",
    to: "/staff/catches",
    category: "Operasional",
    icon: ClipboardList,
    keywords: [
      "tangkapan",
      "laporan",
      "catch",
      "ikan",
      "bobot",
      "volume",
      "pnbp",
    ],
  },
  {
    label: "Kapal",
    to: "/staff/ships",
    category: "Armada",
    icon: Ship,
    keywords: ["kapal", "ship", "registrasi", "gt", "armada", "perahu"],
  },
  {
    label: "Pemilik Kapal",
    to: "/staff/owners",
    category: "Armada",
    icon: Building2,
    keywords: ["pemilik", "owner", "perusahaan", "pt", "cv"],
  },
  {
    label: "Nahkoda",
    to: "/staff/captains",
    category: "Armada",
    icon: Anchor,
    keywords: ["nahkoda", "captain", "lisensi", "sikpi", "pelaut", "kapten"],
  },
  {
    label: "Spesies Ikan",
    to: "/staff/species",
    category: "Katalog",
    icon: Fish,
    keywords: ["spesies", "taksonomi", "nama ilmiah", "ikan", "katalog"],
  },
  {
    label: "Wilayah (WPP)",
    to: "/staff/areas",
    category: "Katalog",
    icon: MapPin,
    keywords: ["wpp", "wilayah", "wppnri", "zona", "area", "laut"],
  },
  ...createAccountSearchItems("/staff"),
];

export function StaffSidebar() {
  const navigate = useNavigate();
  const toast = useToast();
  const userSnapshot = useSyncExternalStore(
    authService.subscribeUserChange,
    () => authService.getUserMenusSnapshot(),
    () => "",
  );
  const visibleSearchItems = useMemo(() => {
    void userSnapshot;
    return staffSearchItems.filter(
      (item) =>
        item.to.startsWith("/staff/profile") ||
        authService.hasMenuPermission(item.to),
    );
  }, [userSnapshot]);

  const userRole = authService.getUserRole();
  if (userRole && userRole !== "admin" && userRole !== "superadmin") {
    return <Navigate to={authService.getDashboardUrl()} replace />;
  }

  const handleLogout = async () => {
    await authService.logout();
    toast.success("Anda sudah keluar dari akun.");
    navigate("/login", { replace: true });
  };

  const userInfo = getUserDisplayInfo();

  return (
    <RoleShellLayout
      homePath="/staff"
      brandSublabel="Operasional"
      sidebarAriaLabel="Sidebar Staf Lapangan"
      storageKey="fco-staff-sidebar-open"
      searchItems={visibleSearchItems}
      searchPlaceholder="Cari menu..."
      renderNav={(onNavigate) => <StaffSidebarNav onNavigate={onNavigate} />}
      desktopBottomSlot={
        <div className="flex items-center gap-2 p-2 rounded-lg bg-[#F9FAFB] dark:bg-slate-800/60 border border-[#E5E7EB] dark:border-slate-700">
          <RoleAvatar role="admin" size="sm" decorative />
          <div className="min-w-0">
            <p className="text-[10px] font-medium text-subtext leading-none">
              Operasional
            </p>
            <p className="text-[12px] font-semibold text-ink dark:text-white truncate mt-0.5">
              Staf Lapangan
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
      footerLeft="FishPro Operasional"
      footerRight="Staf Pelabuhan & Dermaga"
      onLogout={handleLogout}
    />
  );
}

export const StaffLayout = StaffSidebar;
