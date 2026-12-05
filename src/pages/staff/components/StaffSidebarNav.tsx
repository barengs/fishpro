import { useMemo } from "react";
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
  type SidebarNavGroup,
} from "../../../components/SidebarNavGroups";
import { createAccountNavGroup } from "../../../components/accountNavConfig";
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
        prefetch: () => import("../../regulator/IotScalesPage"),
      },
      {
        label: "Laporan Tangkapan",
        to: "/staff/catches",
        Icon: ClipboardList,
        prefetch: () => import("../../admin/CatchesPage"),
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
        prefetch: () => import("../../admin/ShipsPage"),
      },
      {
        label: "Pemilik Kapal",
        to: "/staff/owners",
        Icon: Building2,
        prefetch: () => import("../../admin/OwnersTab"),
      },
      {
        label: "Nahkoda",
        to: "/staff/captains",
        Icon: Anchor,
        prefetch: () => import("../../admin/CaptainsTab"),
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
        prefetch: () => import("../../admin/SpeciesPage"),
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
        prefetch: () => import("../../admin/AreasPage"),
      },
    ],
  },
];

export function StaffSidebarNav({ onNavigate }: StaffSidebarNavProps) {
  const visibleGroups = useMemo(
    () =>
      staffNavGroups
        .map((group) => ({
          ...group,
          items: group.items.filter(
            (item) =>
              item.alwaysVisible || authService.hasMenuPermission(item.to),
          ),
        }))
        .filter((group) => group.items.length > 0),
    [],
  );

  return (
    <SidebarNavGroups
      groups={visibleGroups}
      ariaLabel="Navigasi Staf Lapangan"
      onNavigate={onNavigate}
    />
  );
}
