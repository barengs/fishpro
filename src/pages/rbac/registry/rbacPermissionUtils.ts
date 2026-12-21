import type { UserPermittedMenu } from "../../../services/auth/types.ts";
import {
  DEFAULT_CAPABILITIES,
  FIXED_ROLE_ROUTES,
  RBAC_MODULES,
  REGISTERED_MENU_ROUTES,
} from "./rbacCatalog.ts";
import type {
  CanonicalRoleKey,
  DeduplicatedMenuOption,
  MenuCapabilitiesSummary,
  RbacCrudPermissions,
  RbacModuleDefinition,
  RbacModuleKey,
  RegisteredMenuRoute,
} from "./rbacTypes.ts";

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

const FIXED_ROUTE_MAP = new Map<string, RegisteredMenuRoute>(
  FIXED_ROLE_ROUTES.map((r) => [r.url, r]),
);

const RBAC_MODULE_MAP = new Map<RbacModuleKey, RbacModuleDefinition>(
  RBAC_MODULES.map((m) => [m.key, m]),
);

const CANONICAL_ROLE_LABELS: Record<CanonicalRoleKey, string> = {
  superadmin: "Super Admin",
  admin: "Staf Lapangan",
  regulator: "Regulator",
  owner: "Pemilik Kapal",
  captain: "Nahkoda",
  custom: "Peran Kustom",
};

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
  if (!menus || menus.length === 0) return false;

  const matched = findPermittedMenu(urlPath, menus);
  if (!matched) return false;
  return matched.can_view !== false;
}

export function resolveCrudPermissions(
  urlPathOrKey: string,
  menus: readonly UserPermittedMenu[] | undefined,
  isSuperAdmin: boolean,
): RbacCrudPermissions {
  if (isSuperAdmin) {
    return { canView: true, canCreate: true, canEdit: true, canDelete: true };
  }
  if (!menus || menus.length === 0) {
    return { canView: false, canCreate: false, canEdit: false, canDelete: false };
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

export function findFirstPermittedRoute(
  candidatePaths: readonly string[],
  menus: readonly UserPermittedMenu[] | undefined,
  isSuperAdmin: boolean,
): string | null {
  for (const path of candidatePaths) {
    if (checkMenuAccess(path, menus, isSuperAdmin)) {
      return path;
    }
  }
  return null;
}

export function formatMenuSelectorLabel(menu: {
  name: string;
  url?: string | null;
}): string {
  const cleanName = (menu.name || "").trim() || "Menu Tanpa Nama";
  const moduleKey = menu.url ? resolveRbacModuleKey(menu.url) : null;
  if (moduleKey) {
    const modLabel = RBAC_MODULE_MAP.get(moduleKey)?.label;
    if (!modLabel || modLabel.toLowerCase() === cleanName.toLowerCase()) {
      return cleanName;
    }
    return `${cleanName} · ${modLabel}`;
  }
  const fixedRoute = menu.url
    ? FIXED_ROUTE_MAP.get(normalizeMenuPath(menu.url))
    : undefined;
  if (fixedRoute) {
    return `${cleanName} · Halaman ${fixedRoute.category}`;
  }
  return cleanName;
}

export function deduplicateMenusForSelector<
  T extends { id: number; name: string; url?: string | null; order?: number },
>(menus: readonly T[]): DeduplicatedMenuOption<T>[] {
  const sorted = [...menus].sort(
    (a, b) => (a.order ?? 0) - (b.order ?? 0) || a.id - b.id,
  );
  const seen = new Set<string>();
  const result: DeduplicatedMenuOption<T>[] = [];

  for (const menu of sorted) {
    const moduleKey = menu.url ? resolveRbacModuleKey(menu.url) : null;
    const cleanUrl = menu.url ? normalizeMenuPath(menu.url) : "";
    const dedupeKey = moduleKey
      ? `module:${moduleKey}`
      : cleanUrl
        ? `url:${cleanUrl}`
        : `name:${(menu.name || "").trim().toLowerCase()}`;

    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    result.push({
      menu,
      label: formatMenuSelectorLabel(menu),
      moduleKey,
      dedupeKey,
    });
  }

  return result;
}

export function describeMenuCapabilities(menu: {
  name?: string;
  url?: string | null;
}): MenuCapabilitiesSummary {
  const moduleKey = menu.url ? resolveRbacModuleKey(menu.url) : null;
  if (moduleKey) {
    const mod = RBAC_MODULE_MAP.get(moduleKey)!;
    return {
      moduleKey,
      moduleLabel: mod.label,
      scopeLabel: mod.label,
      capabilities: mod.capabilities,
    };
  }

  const fixedRoute = menu.url
    ? FIXED_ROUTE_MAP.get(normalizeMenuPath(menu.url))
    : undefined;
  if (fixedRoute) {
    return {
      moduleKey: null,
      moduleLabel: fixedRoute.label,
      scopeLabel: `Halaman ${fixedRoute.category}`,
      capabilities: fixedRoute.capabilities || DEFAULT_CAPABILITIES,
    };
  }

  return {
    moduleKey: null,
    moduleLabel: menu.name?.trim() || "Menu Navigasi",
    scopeLabel: "Umum",
    capabilities: DEFAULT_CAPABILITIES,
  };
}

export function normalizeCanonicalRoleKey(roleName: string): CanonicalRoleKey {
  const norm = (roleName || "").trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (
    norm === "superadmin" ||
    norm === "super_admin" ||
    norm === "super_administrator"
  ) {
    return "superadmin";
  }
  if (
    norm === "admin" ||
    norm === "staff" ||
    norm === "staf" ||
    norm === "staf_lapangan"
  ) {
    return "admin";
  }
  if (norm === "regulator" || norm === "pengawas") {
    return "regulator";
  }
  if (norm === "owner" || norm === "pemilik" || norm === "pemilik_kapal") {
    return "owner";
  }
  if (norm === "captain" || norm === "nahkoda") {
    return "captain";
  }
  return "custom";
}

export function getCanonicalRoleLabel(
  canonicalRole: CanonicalRoleKey,
  rawName?: string,
): string {
  if (canonicalRole === "custom") {
    return rawName?.trim() || CANONICAL_ROLE_LABELS.custom;
  }
  return CANONICAL_ROLE_LABELS[canonicalRole];
}

export function doesRoleNameMatch(
  candidateName: string,
  targetName: string,
): boolean {
  const candNorm = candidateName.trim().toLowerCase();
  const targetNorm = targetName.trim().toLowerCase();
  if (!candNorm || !targetNorm) return false;
  if (candNorm === targetNorm) return true;

  const candCanonical = normalizeCanonicalRoleKey(candidateName);
  const targetCanonical = normalizeCanonicalRoleKey(targetName);
  if (candCanonical !== "custom" && targetCanonical !== "custom") {
    return candCanonical === targetCanonical;
  }
  return false;
}
