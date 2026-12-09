import { useMemo, useSyncExternalStore } from "react";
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
  Users,
} from "lucide-react";
import {
  SidebarNavGroups,
  filterPermittedNavGroups,
  type SidebarNavGroup,
  createAccountNavGroup,
} from "../../../components/layout";
import { authService } from "../../../services/auth";

interface AdminSidebarNavProps {
  onNavigate?: () => void;
}

const navGroups: SidebarNavGroup[] = [
  {
    title: "Menu Utama",
    items: [
      {
        label: "Beranda",
        to: "/admin",
        end: true,
        Icon: LayoutDashboard,
        prefetch: () => import("../AdminDashboard"),
      },
    ],
  },
  createAccountNavGroup("/admin"),
  {
    title: "Pelayanan Armada",
    items: [
      {
        label: "Kapal",
        to: "/admin/ships",
        Icon: Ship,
        prefetch: () => import("../../rbac/ships/ShipsPage"),
      },
      {
        label: "Pemilik Kapal",
        to: "/admin/owners",
        Icon: Building2,
        prefetch: () => import("../../rbac/owners/OwnersManagementPage"),
      },
      {
        label: "Nahkoda",
        to: "/admin/captains",
        Icon: Anchor,
        prefetch: () => import("../../rbac/captains/CaptainsManagementPage"),
      },
    ],
  },
  {
    title: "Operasional & Penimbangan",
    items: [
      {
        label: "Timbangan IoT",
        to: "/admin/scales",
        Icon: Scale,
        prefetch: () => import("../../rbac/scales/IotScalesPage"),
      },
      {
        label: "Laporan Tangkapan",
        to: "/admin/catches",
        Icon: ClipboardList,
        prefetch: () => import("../../rbac/catches/CatchesPage"),
      },
      {
        label: "Spesies Ikan",
        to: "/admin/species",
        Icon: Fish,
        prefetch: () => import("../../rbac/species/SpeciesPage"),
        children: [
          {
            label: "Katalog Spesies",
            to: "/admin/species?tab=species",
            tabKey: "species",
            isDefault: true,
          },
          {
            label: "Sampel Ikan Individu",
            to: "/admin/species?tab=individual",
            tabKey: "individual",
          },
        ],
      },
      {
        label: "Wilayah (WPP)",
        to: "/admin/areas",
        Icon: MapPin,
        prefetch: () => import("../../rbac/areas/AreasPage"),
      },
    ],
  },
  {
    title: "Tata Kelola Sistem",
    superAdminOnly: true,
    items: [
      {
        label: "Kuota & PNBP",
        to: "/admin/quota",
        Icon: BarChart3,
        prefetch: () => import("../QuotaPnbpPage"),
        children: [
          {
            label: "Kuota Kapal",
            to: "/admin/quota?tab=quota",
            tabKey: "quota",
            isDefault: true,
          },
          {
            label: "Tarif PNBP",
            to: "/admin/quota?tab=tariff",
            tabKey: "tariff",
          },
          {
            label: "Prediksi AI (4 Model)",
            to: "/admin/quota?tab=predictions",
            tabKey: "predictions",
          },
        ],
      },
      {
        label: "Blockchain",
        to: "/admin/blockchain",
        Icon: Link2,
        prefetch: () => import("../BlockchainPage"),
      },
      {
        label: "Perangkat IoT",
        to: "/admin/iot-devices",
        Icon: Cpu,
        prefetch: () => import("../IotDevicesPage"),
      },
      {
        label: "Manajemen Pengguna",
        to: "/admin/users",
        Icon: Users,
        prefetch: () => import("../UsersPage"),
        children: [
          {
            label: "Super Admin",
            to: "/admin/users?tab=superadmin",
            tabKey: "superadmin",
            isDefault: true,
          },
          {
            label: "Staf Lapangan",
            to: "/admin/users?tab=admin",
            tabKey: "admin",
          },
          {
            label: "Regulator",
            to: "/admin/users?tab=regulator",
            tabKey: "regulator",
          },
          {
            label: "Pemilik Kapal",
            to: "/admin/users?tab=owners",
            tabKey: "owners",
          },
          {
            label: "Nahkoda",
            to: "/admin/users?tab=captains",
            tabKey: "captains",
          },
        ],
      },
      {
        label: "Peran & Hak Akses",
        to: "/admin/roles",
        Icon: KeyRound,
        prefetch: () => import("../RolesMenusPage"),
        children: [
          {
            label: "Peran Pengguna",
            to: "/admin/roles?tab=roles",
            tabKey: "roles",
            isDefault: true,
          },
          {
            label: "Menu Navigasi",
            to: "/admin/roles?tab=menus",
            tabKey: "menus",
          },
          {
            label: "Hak Akses Menu",
            to: "/admin/roles?tab=role-menus",
            tabKey: "role-menus",
          },
          {
            label: "Akun Petugas",
            to: "/admin/roles?tab=admin-users",
            tabKey: "admin-users",
          },
        ],
      },
    ],
  },
];

export function AdminSidebarNav({ onNavigate }: AdminSidebarNavProps) {
  const userSnapshot = useSyncExternalStore(
    authService.subscribeUserChange,
    () => authService.getUserMenusSnapshot(),
    () => "",
  );
  const isSuperAdmin = authService.isSuperAdmin();
  const visibleGroups = useMemo(() => {
    void userSnapshot;
    return filterPermittedNavGroups(
      navGroups,
      (path) => authService.hasMenuPermission(path),
      isSuperAdmin,
    );
  }, [isSuperAdmin, userSnapshot]);

  return (
    <SidebarNavGroups
      groups={visibleGroups}
      ariaLabel="Navigasi Admin"
      onNavigate={onNavigate}
    />
  );
}

export const SidebarBody = AdminSidebarNav;
