import type { UserPermittedMenu } from "../../services/auth/types.ts";

export type RbacModuleKey =
  | "scales"
  | "catches"
  | "ships"
  | "owners"
  | "captains"
  | "species"
  | "areas";

export interface RbacModuleDefinition {
  key: RbacModuleKey;
  label: string;
  icon: string;
  routes: readonly string[];
}

export interface RegisteredMenuRoute {
  url: string;
  label: string;
  category: "Modul RBAC" | "Admin" | "Staf" | "Regulator" | "Pemilik" | "Nahkoda";
  icon: string;
  isRbacManaged: boolean;
}

export interface RbacCrudPermissions {
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
}

/**
 * Modul-modul operasional & master yang izinnya dikelola secara dinamis lewat RBAC (RoleMenu).
 * Prefix portal tetap dipertahankan (/admin, /staff, /regulator) agar selaras dengan backend,
 * namun pencocokan permission memakai key modul yang seragam agar tidak bentrok antar-prefix.
 */
export const RBAC_MODULES: readonly RbacModuleDefinition[] = [
  {
    key: "scales",
    label: "Timbangan IoT",
    icon: "Scale",
    routes: ["/staff/scales", "/admin/scales", "/regulator/scales"],
  },
  {
    key: "catches",
    label: "Laporan Tangkapan",
    icon: "ClipboardList",
    routes: ["/staff/catches", "/admin/catches"],
  },
  {
    key: "ships",
    label: "Kapal",
    icon: "Ship",
    routes: ["/staff/ships", "/admin/ships"],
  },
  {
    key: "owners",
    label: "Pemilik Kapal",
    icon: "Building2",
    routes: ["/staff/owners", "/admin/owners"],
  },
  {
    key: "captains",
    label: "Nahkoda",
    icon: "Anchor",
    routes: ["/staff/captains", "/admin/captains"],
  },
  {
    key: "species",
    label: "Spesies Ikan",
    icon: "Fish",
    routes: ["/staff/species", "/admin/species"],
  },
  {
    key: "areas",
    label: "Wilayah (WPP)",
    icon: "MapPin",
    routes: ["/staff/areas", "/admin/areas"],
  },
];

/**
 * Rute portal familiar yang terikat ke domain masing-masing role (tidak disamaratakan).
 */
export const FIXED_ROLE_ROUTES: readonly RegisteredMenuRoute[] = [
  { url: "/admin", label: "Beranda Super Admin", category: "Admin", icon: "LayoutDashboard", isRbacManaged: false },
  { url: "/admin/quota", label: "Kuota & PNBP", category: "Admin", icon: "BarChart3", isRbacManaged: false },
  { url: "/admin/blockchain", label: "Blockchain", category: "Admin", icon: "Link2", isRbacManaged: false },
  { url: "/admin/iot-devices", label: "Perangkat IoT", category: "Admin", icon: "Cpu", isRbacManaged: false },
  { url: "/admin/users", label: "Manajemen Pengguna", category: "Admin", icon: "Users", isRbacManaged: false },
  { url: "/admin/roles", label: "Peran & Hak Akses", category: "Admin", icon: "KeyRound", isRbacManaged: false },
  { url: "/staff", label: "Dashboard Staf", category: "Staf", icon: "LayoutDashboard", isRbacManaged: false },
  { url: "/regulator", label: "Beranda Regulator", category: "Regulator", icon: "LayoutDashboard", isRbacManaged: false },
  { url: "/regulator/audit", label: "Audit Kuota", category: "Regulator", icon: "FileCheck", isRbacManaged: false },
  { url: "/regulator/predict-quota", label: "Prediksi Kuota AI", category: "Regulator", icon: "Brain", isRbacManaged: false },
  { url: "/regulator/verify", label: "Verifikasi Blockchain", category: "Regulator", icon: "Link2", isRbacManaged: false },
  { url: "/owner", label: "Beranda Pemilik Kapal", category: "Pemilik", icon: "LayoutDashboard", isRbacManaged: false },
  { url: "/owner/fleet", label: "Armada Kapal", category: "Pemilik", icon: "Ship", isRbacManaged: false },
  { url: "/owner/captains", label: "Nahkoda Armada", category: "Pemilik", icon: "Anchor", isRbacManaged: false },
  { url: "/owner/catches", label: "Laporan Tangkapan Pemilik", category: "Pemilik", icon: "ClipboardList", isRbacManaged: false },
  { url: "/captain", label: "Beranda Nahkoda", category: "Nahkoda", icon: "LayoutDashboard", isRbacManaged: false },
  { url: "/captain/catches", label: "Riwayat Tangkapan Nahkoda", category: "Nahkoda", icon: "ClipboardList", isRbacManaged: false },
  { url: "/captain/ship", label: "Kapal Saya", category: "Nahkoda", icon: "Ship", isRbacManaged: false },
];

export const REGISTERED_MENU_ROUTES: readonly RegisteredMenuRoute[] = [
  ...RBAC_MODULES.flatMap((mod) =>
    mod.routes.map((routeUrl) => ({
      url: routeUrl,
      label: `${mod.label} (${routeUrl.startsWith("/staff") ? "Staf" : routeUrl.startsWith("/regulator") ? "Regulator" : "Admin"})`,
      category: "Modul RBAC" as const,
      icon: mod.icon,
      isRbacManaged: true,
    })),
  ),
  ...FIXED_ROLE_ROUTES,
];

const RBAC_ROUTE_TO_KEY = new Map<string, RbacModuleKey>();
for (const mod of RBAC_MODULES) {
  RBAC_ROUTE_TO_KEY.set(`/${mod.key}`, mod.key);
  for (const r of mod.routes) {
    RBAC_ROUTE_TO_KEY.set(r, mod.key);
  }
}

const ALL_REGISTERED_PATHS = new Set<string>([
  ...REGISTERED_MENU_ROUTES.map((r) => r.url),
  "/admin/profile",
  "/staff/profile",
  "/regulator/profile",
  "/owner/profile",
  "/captain/profile",
]);

const PORTAL_ROOT_PATHS = new Set<string>([
  "/",
  "/admin",
  "/staff",
  "/regulator",
  "/owner",
  "/captain",
]);

export function normalizeMenuPath(urlPath: string): string {
  const withoutQuery = (urlPath || "").split(/[?#]/)[0] || "";
  const trimmed = withoutQuery.trim().replace(/\/+$/, "");
  if (!trimmed) return "/";
  return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
}

export function resolveRbacModuleKey(urlPath: string): RbacModuleKey | null {
  const clean = normalizeMenuPath(urlPath).toLowerCase();
  const direct = RBAC_ROUTE_TO_KEY.get(clean);
  if (direct) return direct;

  // Support subpaths under registered RBAC route e.g. "/staff/species/12"
  for (const [routePath, key] of RBAC_ROUTE_TO_KEY.entries()) {
    if (clean === routePath || clean.startsWith(`${routePath}/`)) {
      return key;
    }
  }
  return null;
}

export function isRegisteredFrontendRoute(urlPath: string): boolean {
  const clean = normalizeMenuPath(urlPath);
  return ALL_REGISTERED_PATHS.has(clean);
}

export function findPermittedMenu(
  urlPath: string,
  menus: readonly UserPermittedMenu[] | undefined,
): UserPermittedMenu | null {
  if (!menus || menus.length === 0) return null;
  const cleanPath = normalizeMenuPath(urlPath);

  // 1. Exact match or subpath match (portal roots like /admin or /staff only match exact path)
  const exactMatch = menus.find((m) => {
    const cleanMenuUrl = normalizeMenuPath(m.url || "");
    if (!cleanMenuUrl || m.url?.trim() === "") return false;
    if (PORTAL_ROOT_PATHS.has(cleanMenuUrl)) {
      return cleanPath === cleanMenuUrl;
    }
    return cleanPath === cleanMenuUrl || cleanPath.startsWith(`${cleanMenuUrl}/`);
  });
  if (exactMatch) return exactMatch;

  // 2. Prefix-agnostic match for RBAC-managed modules (e.g. /admin/ships <-> /staff/ships)
  const targetKey = resolveRbacModuleKey(cleanPath);
  if (!targetKey) return null;

  return (
    menus.find((m) => resolveRbacModuleKey(m.url || "") === targetKey) || null
  );
}

export function checkMenuAccess(
  urlPath: string,
  menus: readonly UserPermittedMenu[] | undefined,
  isSuperAdmin: boolean,
): boolean {
  if (isSuperAdmin) return true;
  if (!menus || menus.length === 0) return true;

  const matched = findPermittedMenu(urlPath, menus);
  if (!matched) return false;
  return matched.can_view !== false;
}

export function resolveCrudPermissions(
  urlPathOrKey: string,
  menus: readonly UserPermittedMenu[] | undefined,
  isSuperAdmin: boolean,
): RbacCrudPermissions {
  if (isSuperAdmin || !menus || menus.length === 0) {
    return { canView: true, canCreate: true, canEdit: true, canDelete: true };
  }

  const matched = findPermittedMenu(urlPathOrKey, menus);
  if (!matched) {
    return { canView: false, canCreate: false, canEdit: false, canDelete: false };
  }

  return {
    canView: matched.can_view !== false,
    canCreate: matched.can_create !== false,
    canEdit: matched.can_edit !== false,
    canDelete: matched.can_delete !== false,
  };
}
