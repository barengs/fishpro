import { useMemo, useSyncExternalStore } from "react";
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
import {
  SidebarNavGroups,
  filterPermittedNavGroups,
  type SidebarNavGroup,
  createAccountNavGroup,
} from "../../../components/layout";
import { authService } from "../../../services/auth";

interface StaffSidebarNavProps {
  onNavigate?: () => void;
}

const staffNavGroups: SidebarNavGroup[] = [
  {
    title: "Utama",
    items: [
      {
        label: "Dashboard",
        to: "/staff",
        end: true,
        Icon: LayoutDashboard,
        prefetch: () => import("../StaffDashboard"),
      },
    ],
  },
  createAccountNavGroup("/staff"),
  {
    title: "Operasional Lapangan",
    items: [
      {
        label: "Timbangan IoT",
        to: "/staff/scales",
        Icon: Scale,
        prefetch: () => import("../../rbac/scales/IotScalesPage"),
      },
      {
        label: "Laporan Tangkapan",
        to: "/staff/catches",
        Icon: ClipboardList,
        prefetch: () => import("../../rbac/catches/CatchesPage"),
      },
    ],
  },
  {
    title: "Administrasi Armada",
    items: [
      {
        label: "Kapal",
        to: "/staff/ships",
        Icon: Ship,
        prefetch: () => import("../../rbac/ships/ShipsPage"),
      },
      {
        label: "Pemilik Kapal",
        to: "/staff/owners",
        Icon: Building2,
        prefetch: () => import("../../rbac/owners/OwnersManagementPage"),
      },
      {
        label: "Nahkoda",
        to: "/staff/captains",
        Icon: Anchor,
        prefetch: () => import("../../rbac/captains/CaptainsManagementPage"),
      },
    ],
  },
  {
    title: "Katalog & Wilayah",
    items: [
      {
        label: "Spesies Ikan",
        to: "/staff/species",
        Icon: Fish,
        prefetch: () => import("../../rbac/species/SpeciesPage"),
        children: [
          {
            label: "Katalog Spesies",
            to: "/staff/species?tab=species",
            tabKey: "species",
            isDefault: true,
          },
          {
            label: "Sampel Ikan Individu",
            to: "/staff/species?tab=individual",
            tabKey: "individual",
          },
        ],
      },
      {
        label: "Wilayah (WPP)",
        to: "/staff/areas",
        Icon: MapPin,
        prefetch: () => import("../../rbac/areas/AreasPage"),
      },
    ],
  },
];

export function StaffSidebarNav({ onNavigate }: StaffSidebarNavProps) {
  const userSnapshot = useSyncExternalStore(
    authService.subscribeUserChange,
    () => authService.getUserMenusSnapshot(),
    () => "",
  );
  const visibleGroups = useMemo(() => {
    void userSnapshot;
    return filterPermittedNavGroups(
      staffNavGroups,
      (path) => authService.hasMenuPermission(path),
      authService.isSuperAdmin(),
    );
  }, [userSnapshot]);

  return (
    <SidebarNavGroups
      groups={visibleGroups}
      ariaLabel="Navigasi Staf Lapangan"
      onNavigate={onNavigate}
    />
  );
}
