import { Navigate, useNavigate } from "react-router-dom";
import {
  Anchor,
  BarChart3,
  Building2,
  ClipboardList,
  Cpu,
  Fish,
  KeyRound,
  LayoutDashboard,
  Link2,
  MapPin,
  Scale,
  Ship,
} from "lucide-react";
import { RoleAvatar, RoleBadge } from "../../../components/ui";
import {
  RoleShellLayout,
  type QuickSearchItem,
  createAccountSearchItems,
} from "../../../components/layout";
import { authService, getUserDisplayInfo } from "../../../services/auth";
import { useToast } from "../../../components/toast";
import { AdminSidebarNav } from "./AdminSidebarNav";

export {
  AdminSidebarNav,
  AdminSidebarNav as SidebarBody,
} from "./AdminSidebarNav";

const adminSearchItems: QuickSearchItem[] = [
  {
    label: "Beranda",
    to: "/admin",
    category: "Ringkasan",
    icon: LayoutDashboard,
    keywords: ["ringkasan", "beranda", "statistik", "overview", "kpi"],
  },
  {
    label: "Kapal",
    to: "/admin/ships",
    category: "Armada",
    icon: Ship,
    keywords: ["kapal", "registrasi", "sipi", "gt", "gross tonnage", "armada"],
  },
  {
    label: "Pemilik Kapal",
    to: "/admin/owners",
    category: "Armada",
    icon: Building2,
    keywords: ["pemilik", "owner", "perusahaan", "pt", "cv", "badan usaha"],
  },
  {
    label: "Nahkoda",
    to: "/admin/captains",
    category: "Armada",
    icon: Anchor,
    keywords: ["nahkoda", "captain", "lisensi", "sikpi", "pelaut", "kapten"],
  },
  {
    label: "Timbangan IoT",
    to: "/admin/scales",
    category: "Operasional Lapangan",
    icon: Scale,
    keywords: [
      "timbangan",
      "iot",
      "timbang",
      "scale",
      "live",
      "bobot",
      "dermaga",
      "pelabuhan",
    ],
  },
  {
    label: "Laporan Tangkapan",
    to: "/admin/catches",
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
    label: "Spesies Ikan",
    to: "/admin/species",
    category: "Katalog",
    icon: Fish,
    keywords: [
      "spesies",
      "taksonomi",
      "nama ilmiah",
      "ikan",
      "biologi",
      "katalog",
    ],
  },
  {
    label: "Wilayah (WPP)",
    to: "/admin/areas",
    category: "Katalog",
    icon: MapPin,
    keywords: ["wpp", "wilayah", "wppnri", "zona", "area", "laut"],
  },
  {
    label: "Kuota & PNBP",
    to: "/admin/quota",
    category: "Regulasi",
    icon: BarChart3,
    keywords: ["kuota", "pnbp", "tarif", "alokasi", "prediksi", "ai", "lstm"],
  },
  {
    label: "Blockchain",
    to: "/admin/blockchain",
    category: "Audit & Keamanan",
    icon: Link2,
    keywords: [
      "blockchain",
      "blok",
      "hash",
      "sha256",
      "ledger",
      "transaksi",
      "verifikasi",
    ],
  },
  {
    label: "Perangkat IoT",
    to: "/admin/iot-devices",
    category: "Hardware & Sensor",
    icon: Cpu,
    keywords: [
      "iot",
      "timbangan",
      "smart scale",
      "sensor",
      "perangkat",
      "device",
    ],
  },
  {
    label: "Peran & Hak Akses",
    to: "/admin/roles",
    category: "Pengaturan Sistem",
    icon: KeyRound,
    keywords: [
      "role",
      "peran",
      "menu",
      "hak akses",
      "izin",
      "petugas",
      "admin",
      "regulator",
    ],
  },
  ...createAccountSearchItems("/admin"),
];

export function AdminLayout() {
  const navigate = useNavigate();
  const toast = useToast();

  const isSuperAdmin = authService.isSuperAdmin();
  const userInfo = getUserDisplayInfo();

  if (!authService.isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }

  // Pure role-based guard: if staff visits /admin, direct to /staff
  if (!isSuperAdmin) {
    return <Navigate to="/staff" replace />;
  }

  const handleLogout = async () => {
    await authService.logout();
    toast.success("Anda sudah keluar dari akun.");
    navigate("/login", { replace: true });
  };

  return (
    <RoleShellLayout
      homePath="/admin"
      brandSublabel="Tata Kelola"
      sidebarAriaLabel="Menu Navigasi Admin"
      searchItems={adminSearchItems}
      searchPlaceholder="Cari menu, kapal, WPP..."
      renderNav={(onNavigate) => <AdminSidebarNav onNavigate={onNavigate} />}
      desktopBottomSlot={
        <div className="flex items-center gap-2 p-2 rounded-lg bg-[#F9FAFB] dark:bg-slate-800/60 border border-[#E5E7EB] dark:border-slate-700">
          <RoleAvatar
            role={userInfo.rawRole}
            avatarUrl={userInfo.avatarUrl}
            name={userInfo.name}
            size="sm"
            decorative
          />
          <div className="min-w-0">
            <p className="text-[10px] font-medium text-subtext leading-none">
              Akses
            </p>
            <p className="text-[12px] font-semibold text-ink dark:text-white truncate mt-0.5">
              {isSuperAdmin ? "Super Admin" : "Admin"}
            </p>
          </div>
        </div>
      }
      mobileBottomSlot={
        <div className="flex items-center justify-between p-2 rounded-lg bg-[#F9FAFB] dark:bg-slate-800/60 border border-[#E5E7EB] dark:border-slate-700 text-xs">
          <RoleBadge role={isSuperAdmin ? "superadmin" : "admin"} size="sm" />
          <span className="text-[10px] font-mono text-subtext">Tata Kelola</span>
        </div>
      }
      userInfo={{
        initials: userInfo.initials,
        name: userInfo.name,
        role: userInfo.shortRole,
        email: userInfo.email,
        rawRole: userInfo.rawRole,
        avatarUrl: userInfo.avatarUrl,
      }}
      footerLeft="FishPro Admin"
      footerRight="Tata Kelola Perikanan Nasional"
      onLogout={handleLogout}
    />
  );
}
