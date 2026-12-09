import { Settings, User } from "lucide-react";
import type { SidebarNavGroup } from "./SidebarNavGroups";
import type { QuickSearchItem } from "./QuickSearchMenu";

/**
 * Builds the collapsible sidebar Account navigation group ("Akun" -> "Akun Saya")
 * shared consistently across all FishPro role sidebars.
 */
export function createAccountNavGroup(basePath: string): SidebarNavGroup {
  return {
    title: "Akun",
    items: [
      {
        label: "Akun Saya",
        to: `${basePath}/profile`,
        Icon: User,
        alwaysVisible: true,
        prefetch: () => import("../../pages/common/ProfilePage"),
        children: [
          {
            label: "Profil Saya",
            to: `${basePath}/profile?tab=profile`,
            tabKey: "profile",
            isDefault: true,
          },
          {
            label: "Pengaturan Akun",
            to: `${basePath}/profile?tab=settings`,
            tabKey: "settings",
          },
        ],
      },
    ],
  };
}

/**
 * Builds Quick Search entries for the user's Profile and Account Settings views.
 */
export function createAccountSearchItems(basePath: string): QuickSearchItem[] {
  return [
    {
      label: "Profil Saya",
      to: `${basePath}/profile`,
      category: "Akun",
      icon: User,
      keywords: [
        "profil",
        "profile",
        "akun",
        "data diri",
        "nama",
        "email",
        "telepon",
      ],
    },
    {
      label: "Pengaturan Akun",
      to: `${basePath}/profile?tab=settings`,
      category: "Akun",
      icon: Settings,
      keywords: [
        "pengaturan",
        "akun",
        "password",
        "kata sandi",
        "sandi",
        "keamanan",
      ],
    },
  ];
}

/**
 * Filters sidebar navigation groups against the active user's RBAC permissions.
 */
export function filterPermittedNavGroups(
  groups: readonly SidebarNavGroup[],
  hasPermission: (urlPath: string) => boolean,
  isSuperAdmin = false,
): SidebarNavGroup[] {
  return groups
    .filter((group) => !group.superAdminOnly || isSuperAdmin)
    .map((group) => ({
      ...group,
      items: group.items.filter(
        (item) => item.alwaysVisible || hasPermission(item.to),
      ),
    }))
    .filter((group) => group.items.length > 0);
}
