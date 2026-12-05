import { useMemo } from "react";
import {
  Anchor,
  BarChart3,
  Brain,
  Building2,
  ClipboardList,
  Cpu,
  Fish,
  KeyRound,
  LayoutDashboard,
  Link2,
  MapPin,
  Menu,
  Receipt,
  Scale,
  ShieldCheck,
  Ship,
  Tag,
  UserCog,
  Users,
} from "lucide-react";
import {
  SidebarNavGroups,
  type SidebarNavGroup,
} from "../../../components/SidebarNavGroups";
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
  {
    title: "Pelayanan Armada",
    items: [
      {
        label: "Kapal",
        to: "/admin/ships",
        Icon: Ship,
        prefetch: () => import("../ShipsPage"),
      },
      {
        label: "Pemilik Kapal",
        to: "/admin/owners",
        Icon: Building2,
        prefetch: () => import("../OwnersTab"),
      },
      {
        label: "Nahkoda",
        to: "/admin/captains",
        Icon: Anchor,
        prefetch: () => import("../CaptainsTab"),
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
        prefetch: () => import("../../regulator/IotScalesPage"),
      },
      {
        label: "Laporan Tangkapan",
        to: "/admin/catches",
        Icon: ClipboardList,
        prefetch: () => import("../CatchesPage"),
      },
      {
        label: "Spesies Ikan",
        to: "/admin/species",
        Icon: Fish,
        prefetch: () => import("../SpeciesPage"),
        children: [
          {
            label: "Katalog Spesies",
            to: "/admin/species?tab=species",
            tabKey: "species",
            isDefault: true,
            Icon: Fish,
          },
          {
            label: "Sampel Ikan Individu",
            to: "/admin/species?tab=individual",
            tabKey: "individual",
            Icon: Tag,
          },
        ],
      },
      {
        label: "Wilayah (WPP)",
        to: "/admin/areas",
        Icon: MapPin,
        prefetch: () => import("../AreasPage"),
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
            Icon: Ship,
          },
          {
            label: "Tarif PNBP",
            to: "/admin/quota?tab=tariff",
            tabKey: "tariff",
            Icon: Receipt,
          },
          {
            label: "Prediksi AI (4 Model)",
            to: "/admin/quota?tab=predictions",
            tabKey: "predictions",
            Icon: Brain,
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
            label: "Staf & Petugas",
            to: "/admin/users?tab=staff",
            tabKey: "staff",
            isDefault: true,
            Icon: UserCog,
          },
          {
            label: "Pemilik Kapal",
            to: "/admin/users?tab=owners",
            tabKey: "owners",
            Icon: Building2,
          },
          {
            label: "Nahkoda",
            to: "/admin/users?tab=captains",
            tabKey: "captains",
            Icon: Anchor,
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
            Icon: ShieldCheck,
          },
          {
            label: "Menu Navigasi",
            to: "/admin/roles?tab=menus",
            tabKey: "menus",
            Icon: Menu,
          },
          {
            label: "Hak Akses Menu",
            to: "/admin/roles?tab=role-menus",
            tabKey: "role-menus",
            Icon: KeyRound,
          },
          {
            label: "Akun Petugas",
            to: "/admin/roles?tab=admin-users",
            tabKey: "admin-users",
            Icon: UserCog,
          },
        ],
      },
    ],
  },
];

export function AdminSidebarNav({ onNavigate }: AdminSidebarNavProps) {
  const isSuperAdmin = authService.isSuperAdmin();
  const visibleGroups = useMemo(
    () =>
      navGroups
        .filter((group) => !group.superAdminOnly || isSuperAdmin)
        .map((group) => ({
          ...group,
          items: group.items.filter((item) =>
            authService.hasMenuPermission(item.to),
          ),
        }))
        .filter((group) => group.items.length > 0),
    [isSuperAdmin],
  );

  return (
    <SidebarNavGroups
      groups={visibleGroups}
      ariaLabel="Navigasi Admin"
      onNavigate={onNavigate}
    />
  );
}

export const SidebarBody = AdminSidebarNav;
