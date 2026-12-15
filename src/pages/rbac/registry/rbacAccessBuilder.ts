import {
  DEFAULT_CAPABILITIES,
  FIXED_ROLE_ROUTES,
  RBAC_MODULES,
} from "./rbacCatalog.ts";
import {
  deduplicateMenusForSelector,
  describeMenuCapabilities,
  doesRoleNameMatch,
  getCanonicalRoleLabel,
  normalizeCanonicalRoleKey,
  normalizeMenuPath,
  resolveRbacModuleKey,
} from "./rbacPermissionUtils.ts";
import type {
  CanonicalRoleKey,
  EffectiveRoleAccessEntry,
  RbacModuleKey,
  RegisteredMenuRoute,
  RoleEffectiveAccessProfile,
  RoleMenuDiffResult,
  RoleMenuDraftItem,
} from "./rbacTypes.ts";

const CANONICAL_ROLE_DEFAULT_DESCRIPTIONS: Record<
  Exclude<CanonicalRoleKey, "custom">,
  string
> = {
  superadmin:
    "Pengelola utama sistem yang otomatis memiliki akses penuh ke seluruh halaman dan pengaturan.",
  admin:
    "Petugas lapangan dan dermaga yang mencatat hasil timbangan, memeriksa data kapal, serta mengelola laporan tangkapan.",
  regulator:
    "Pengawas resmi KKP yang memeriksa kepatuhan kuota kapal, melihat perkiraan kuota, dan memeriksa keaslian data tangkapan.",
  owner:
    "Pemilik kapal yang mengelola daftar kapal miliknya, menugaskan nahkoda, dan memantau hasil tangkapan serta tagihan PNBP.",
  captain:
    "Nahkoda yang memantau sisa kuota dan kondisi kapal yang dipimpinnya serta melihat riwayat tangkapan.",
};

const CANONICAL_ROLE_SORT_ORDER: Record<CanonicalRoleKey, number> = {
  superadmin: 0,
  admin: 1,
  regulator: 2,
  owner: 3,
  captain: 4,
  custom: 5,
};

const BUILT_IN_SYSTEM_ROLES: readonly {
  canonical: Exclude<CanonicalRoleKey, "custom">;
  defaultName: string;
}[] = [
  { canonical: "superadmin", defaultName: "superadmin" },
  { canonical: "admin", defaultName: "admin" },
  { canonical: "regulator", defaultName: "regulator" },
  { canonical: "owner", defaultName: "owner" },
  { canonical: "captain", defaultName: "captain" },
];

const PORTAL_CATEGORY_BY_ROLE: Record<
  Exclude<CanonicalRoleKey, "custom">,
  RegisteredMenuRoute["category"]
> = {
  superadmin: "Admin",
  admin: "Staf",
  regulator: "Regulator",
  owner: "Pemilik",
  captain: "Nahkoda",
};

const PORTAL_PROFILE_BY_ROLE: Record<
  Exclude<CanonicalRoleKey, "custom">,
  { url: string; label: string; scopeLabel: string }
> = {
  superadmin: {
    url: "/admin/profile",
    label: "Akun Saya (Profil Admin)",
    scopeLabel: "Halaman Super Admin",
  },
  admin: {
    url: "/staff/profile",
    label: "Akun Saya (Profil Staf)",
    scopeLabel: "Halaman Staf Lapangan",
  },
  regulator: {
    url: "/regulator/profile",
    label: "Akun Saya (Profil Regulator)",
    scopeLabel: "Halaman Regulator",
  },
  owner: {
    url: "/owner/profile",
    label: "Akun Saya (Profil Pemilik)",
    scopeLabel: "Halaman Pemilik Kapal",
  },
  captain: {
    url: "/captain/profile",
    label: "Akun Saya (Profil Nahkoda)",
    scopeLabel: "Halaman Nahkoda",
  },
};

const CANONICAL_MENU_NAME_FALLBACK = new Map<
  string,
  { url: string; moduleKey: RbacModuleKey | null }
>();
for (const route of FIXED_ROLE_ROUTES) {
  CANONICAL_MENU_NAME_FALLBACK.set(route.label.trim().toLowerCase(), {
    url: route.url,
    moduleKey: null,
  });
}
CANONICAL_MENU_NAME_FALLBACK.set("dashboard staf", {
  url: "/staff",
  moduleKey: null,
});
for (const mod of RBAC_MODULES) {
  CANONICAL_MENU_NAME_FALLBACK.set(mod.label.trim().toLowerCase(), {
    url: mod.routes[0],
    moduleKey: mod.key,
  });
}
for (const prof of Object.values(PORTAL_PROFILE_BY_ROLE)) {
  CANONICAL_MENU_NAME_FALLBACK.set(prof.label.trim().toLowerCase(), {
    url: prof.url,
    moduleKey: null,
  });
}

const SUPERADMIN_EXCLUSIVE_PATHS = new Set<string>([
  "/admin/users",
  "/admin/roles",
  "/admin/quota",
  "/admin/blockchain",
  "/admin/iot-devices",
]);

function isSuperadminExclusiveUrl(cleanUrl: string): boolean {
  if (!cleanUrl) return false;
  for (const restricted of SUPERADMIN_EXCLUSIVE_PATHS) {
    if (cleanUrl === restricted || cleanUrl.startsWith(`${restricted}/`)) {
      return true;
    }
  }
  return false;
}

export function isMenuAllowedForRole(
  canonicalRole: CanonicalRoleKey | string,
  url?: string | null,
  moduleKey?: RbacModuleKey | null,
): boolean {
  const rawRole = String(canonicalRole ?? "").trim();
  if (!rawRole) {
    return false;
  }

  const roleKey = normalizeCanonicalRoleKey(rawRole);
  if (roleKey === "superadmin") {
    return true;
  }

  const cleanUrl = url ? normalizeMenuPath(url).toLowerCase() : "";
  const resolvedModule =
    moduleKey ??
    (cleanUrl && cleanUrl !== "/" ? resolveRbacModuleKey(cleanUrl) : null);

  if (!cleanUrl || cleanUrl === "/") {
    if (roleKey === "regulator" && resolvedModule === "scales") {
      return true;
    }
    if ((roleKey === "admin" || roleKey === "custom") && resolvedModule !== null) {
      return true;
    }
    return false;
  }

  if (roleKey === "owner") {
    return cleanUrl === "/owner" || cleanUrl.startsWith("/owner/");
  }

  if (roleKey === "captain") {
    return cleanUrl === "/captain" || cleanUrl.startsWith("/captain/");
  }

  if (roleKey === "regulator") {
    return (
      cleanUrl === "/regulator" ||
      cleanUrl.startsWith("/regulator/") ||
      resolvedModule === "scales"
    );
  }

  if (isSuperadminExclusiveUrl(cleanUrl)) {
    return false;
  }
  return true;
}

function createPortalAccessEntries(
  canonicalRole: Exclude<CanonicalRoleKey, "custom">,
  roleId: number | null,
  roleName: string,
  source: "default_portal" | "superadmin_all",
): EffectiveRoleAccessEntry[] {
  const category = PORTAL_CATEGORY_BY_ROLE[canonicalRole];
  const routes = FIXED_ROLE_ROUTES.filter((r) => r.category === category);
  const profile = PORTAL_PROFILE_BY_ROLE[canonicalRole];

  const entries: EffectiveRoleAccessEntry[] = routes.map((route) => {
    const caps = route.capabilities || DEFAULT_CAPABILITIES;
    return {
      key: `${canonicalRole}:portal:${route.url}`,
      roleId,
      roleName,
      canonicalRole,
      roleMenuId: null,
      menuId: null,
      menuName: route.label,
      moduleKey: null,
      routeUrl: route.url,
      scopeLabel: `Halaman ${route.category}`,
      source,
      canView: Boolean(caps.view),
      canCreate: caps.create !== null,
      canEdit: caps.edit !== null,
      canDelete: caps.delete !== null,
      description: caps.view,
    };
  });

  entries.push({
    key: `${canonicalRole}:portal:${profile.url}`,
    roleId,
    roleName,
    canonicalRole,
    roleMenuId: null,
    menuId: null,
    menuName: profile.label,
    moduleKey: null,
    routeUrl: profile.url,
    scopeLabel: profile.scopeLabel,
    source,
    canView: true,
    canCreate: false,
    canEdit: true,
    canDelete: false,
    description: "Kelola profil pribadi, kata sandi, & kunci layar otomatis",
  });

  return entries;
}

export function buildEffectiveRoleAccessProfiles<
  TRole extends { id: number; name: string; description?: string | null },
  TMenu extends { id: number; name: string; url?: string | null; order?: number },
  TRoleMenu extends {
    id: number;
    role: string;
    menu: string;
    can_view: boolean;
    can_create: boolean;
    can_edit: boolean;
    can_delete: boolean;
  },
>({
  roles,
  menus,
  roleMenus,
}: {
  roles: readonly TRole[];
  menus: readonly TMenu[];
  roleMenus: readonly TRoleMenu[];
}): RoleEffectiveAccessProfile[] {
  const dedupedMenus = deduplicateMenusForSelector(menus);
  const moduleToMenuId = new Map<RbacModuleKey, number>();
  for (const opt of dedupedMenus) {
    if (opt.moduleKey && !moduleToMenuId.has(opt.moduleKey)) {
      moduleToMenuId.set(opt.moduleKey, opt.menu.id);
    }
  }

  const normalizedMenuLookup = new Map<string, TMenu>();
  for (const m of menus) {
    const key = (m.name || "").trim().toLowerCase();
    if (key && !normalizedMenuLookup.has(key)) {
      normalizedMenuLookup.set(key, m);
    }
  }

  interface RoleDescriptor {
    roleId: number | null;
    roleName: string;
    canonical: CanonicalRoleKey;
    description: string;
    isSystemBuiltIn: boolean;
  }

  const descriptors: RoleDescriptor[] = [];
  const seenCanonicals = new Set<CanonicalRoleKey>();
  const seenCustomNames = new Set<string>();

  for (const r of roles) {
    const canonical = normalizeCanonicalRoleKey(r.name);
    if (canonical === "custom") {
      const cleanName = (r.name || "").trim().toLowerCase();
      if (!cleanName || seenCustomNames.has(cleanName)) continue;
      seenCustomNames.add(cleanName);
    } else {
      if (seenCanonicals.has(canonical)) continue;
      seenCanonicals.add(canonical);
    }
    descriptors.push({
      roleId: r.id,
      roleName: r.name,
      canonical,
      description:
        r.description?.trim() ||
        (canonical !== "custom"
          ? CANONICAL_ROLE_DEFAULT_DESCRIPTIONS[canonical]
          : `Peran tambahan "${r.name}" dengan daftar halaman sesuai pengaturan Super Admin.`),
      isSystemBuiltIn: canonical !== "custom",
    });
  }

  for (const builtIn of BUILT_IN_SYSTEM_ROLES) {
    if (!seenCanonicals.has(builtIn.canonical)) {
      seenCanonicals.add(builtIn.canonical);
      descriptors.push({
        roleId: null,
        roleName: builtIn.defaultName,
        canonical: builtIn.canonical,
        description: CANONICAL_ROLE_DEFAULT_DESCRIPTIONS[builtIn.canonical],
        isSystemBuiltIn: true,
      });
    }
  }

  // Ensure any role referenced only in roleMenus is still represented
  for (const rm of roleMenus) {
    const rmCanonical = normalizeCanonicalRoleKey(rm.role);
    const cleanRmRole = (rm.role || "").trim().toLowerCase();
    if (!cleanRmRole) continue;
    const alreadyCovered = descriptors.some((d) =>
      doesRoleNameMatch(d.roleName, rm.role),
    );
    if (!alreadyCovered) {
      descriptors.push({
        roleId: null,
        roleName: rm.role.trim(),
        canonical: rmCanonical,
        description: `Peran "${rm.role}" dengan daftar akses yang sudah tersimpan.`,
        isSystemBuiltIn: rmCanonical !== "custom",
      });
    }
  }

  descriptors.sort((a, b) => {
    const orderDiff =
      CANONICAL_ROLE_SORT_ORDER[a.canonical] -
      CANONICAL_ROLE_SORT_ORDER[b.canonical];
    if (orderDiff !== 0) return orderDiff;
    return a.roleName.localeCompare(b.roleName, "id");
  });

  return descriptors.map((desc) => {
    const rawMatchingRoleMenus = roleMenus.filter((rm) =>
      doesRoleNameMatch(rm.role, desc.roleName),
    );

    const allowedRoleMenuItems = rawMatchingRoleMenus
      .map((rm) => {
        const rmMenuLower = (rm.menu || "").trim().toLowerCase();
        const matchedMenu = normalizedMenuLookup.get(rmMenuLower);
        const fallbackMeta = !matchedMenu
          ? CANONICAL_MENU_NAME_FALLBACK.get(rmMenuLower)
          : undefined;
        const resolvedUrl = matchedMenu?.url ?? fallbackMeta?.url ?? null;
        const resolvedModuleKey =
          (resolvedUrl ? resolveRbacModuleKey(resolvedUrl) : null) ??
          fallbackMeta?.moduleKey ??
          null;
        return { rm, matchedMenu, resolvedUrl, resolvedModuleKey };
      })
      .filter(({ resolvedUrl, resolvedModuleKey }) =>
        isMenuAllowedForRole(desc.canonical, resolvedUrl, resolvedModuleKey),
      );

    const explicitEntries: EffectiveRoleAccessEntry[] = allowedRoleMenuItems.map(
      ({ rm, matchedMenu, resolvedUrl, resolvedModuleKey }) => {
        const capSummary = matchedMenu
          ? describeMenuCapabilities(matchedMenu)
          : resolvedUrl
            ? describeMenuCapabilities({ name: rm.menu, url: resolvedUrl })
            : {
                moduleKey: resolvedModuleKey,
                moduleLabel: rm.menu,
                scopeLabel: "Pengaturan Akses",
                capabilities: DEFAULT_CAPABILITIES,
              };
        const modKey = capSummary.moduleKey;
        const portalRoute =
          modKey && desc.canonical === "regulator"
            ? `/regulator/${modKey}`
            : modKey && desc.canonical === "admin"
              ? `/staff/${modKey}`
              : resolvedUrl;

        let note: string | undefined;
        if (!rm.can_view) {
          note =
            "Menu ini sedang dinonaktifkan sehingga tidak tampil dan tidak bisa dibuka oleh pengguna.";
        } else if (desc.canonical === "superadmin") {
          note =
            "Tercatat di pengaturan (Super Admin tetap memiliki akses penuh secara otomatis).";
        }

        return {
          key: `rbac:${rm.id}`,
          roleId: desc.roleId,
          roleName: desc.roleName,
          canonicalRole: desc.canonical,
          roleMenuId: rm.id,
          menuId: matchedMenu?.id ?? (modKey ? moduleToMenuId.get(modKey) ?? null : null),
          menuName: rm.menu,
          moduleKey: modKey,
          routeUrl: portalRoute,
          scopeLabel: capSummary.scopeLabel,
          source: "rbac",
          canView: Boolean(rm.can_view),
          canCreate: Boolean(rm.can_create),
          canEdit: Boolean(rm.can_edit),
          canDelete: Boolean(rm.can_delete),
          description: capSummary.capabilities.view,
          note,
        };
      },
    );

    const explicitModuleKeys = new Set(
      explicitEntries
        .map((e) => e.moduleKey)
        .filter((k): k is RbacModuleKey => Boolean(k)),
    );
    const explicitUrls = new Set(
      explicitEntries
        .map((e) => (e.routeUrl ? normalizeMenuPath(e.routeUrl) : null))
        .filter((u): u is string => Boolean(u)),
    );

    if (desc.canonical === "superadmin") {
      const adminPortalEntries = createPortalAccessEntries(
        "superadmin",
        desc.roleId,
        desc.roleName,
        "superadmin_all",
      ).filter((entry) => {
        if (!entry.routeUrl) return true;
        return !explicitUrls.has(normalizeMenuPath(entry.routeUrl));
      });

      const superadminModules = RBAC_MODULES.filter(
        (mod) => !explicitModuleKeys.has(mod.key),
      ).map((mod) => ({
        key: `superadmin:module:${mod.key}`,
        roleId: desc.roleId,
        roleName: desc.roleName,
        canonicalRole: desc.canonical,
        roleMenuId: null,
        menuId: moduleToMenuId.get(mod.key) ?? null,
        menuName: mod.label,
        moduleKey: mod.key,
        routeUrl: `/admin/${mod.key}`,
        scopeLabel: mod.label,
        source: "superadmin_all" as const,
        canView: true,
        canCreate: mod.capabilities.create !== null,
        canEdit: mod.capabilities.edit !== null,
        canDelete: mod.capabilities.delete !== null,
        description: mod.capabilities.view,
      }));

      return {
        roleId: desc.roleId,
        roleName: desc.roleName,
        canonicalRole: desc.canonical,
        roleLabel: getCanonicalRoleLabel(desc.canonical, desc.roleName),
        description: desc.description,
        isSystemBuiltIn: desc.isSystemBuiltIn,
        explicitRuleCount: explicitEntries.length,
        usesFallbackDefaults: false,
        summaryModeLabel: "Akses Penuh Otomatis",
        summaryHint:
          "Super Admin otomatis bisa membuka dan mengelola seluruh halaman sistem tanpa perlu diatur satu per satu.",
        entries: [
          ...explicitEntries,
          ...adminPortalEntries,
          ...superadminModules,
        ],
      };
    }

    const roleLabel = getCanonicalRoleLabel(desc.canonical, desc.roleName);
    const summaryModeLabel =
      explicitEntries.length > 0 ? "Diatur oleh Super Admin" : "Belum Ada Akses";

    const summaryHint =
      explicitEntries.length > 0
        ? `Pengguna dengan peran ${roleLabel} hanya dapat membuka halaman yang diaktifkan pada daftar di bawah ini.`
        : `Peran ${roleLabel} belum memiliki halaman yang dibuka. Klik "Kelola di Hak Akses Menu" untuk memilih akses.`;

    return {
      roleId: desc.roleId,
      roleName: desc.roleName,
      canonicalRole: desc.canonical,
      roleLabel: getCanonicalRoleLabel(desc.canonical, desc.roleName),
      description: desc.description,
      isSystemBuiltIn: desc.isSystemBuiltIn,
      explicitRuleCount: explicitEntries.length,
      usesFallbackDefaults: false,
      summaryModeLabel,
      summaryHint,
      entries: explicitEntries,
    };
  });
}

export function isMenuRecommendedForRole(
  canonicalRole: CanonicalRoleKey,
  url?: string | null,
  moduleKey?: RbacModuleKey | null,
): boolean {
  const cleanUrl = url ? normalizeMenuPath(url).toLowerCase() : "";
  if (canonicalRole === "superadmin") {
    return cleanUrl === "/admin" || cleanUrl.startsWith("/admin/") || Boolean(moduleKey);
  }
  if (canonicalRole === "admin" || canonicalRole === "custom") {
    return cleanUrl === "/staff" || Boolean(moduleKey);
  }
  if (canonicalRole === "regulator") {
    return (
      cleanUrl === "/regulator" ||
      cleanUrl.startsWith("/regulator/") ||
      moduleKey === "scales"
    );
  }
  if (canonicalRole === "owner") {
    return cleanUrl === "/owner" || cleanUrl.startsWith("/owner/");
  }
  if (canonicalRole === "captain") {
    return cleanUrl === "/captain" || cleanUrl.startsWith("/captain/");
  }
  return false;
}

export function buildInitialRoleMenuDraft<
  TMenu extends {
    id: number;
    name: string;
    url?: string | null;
    icon?: string | null;
    order?: number;
  },
  TRoleMenu extends {
    id: number;
    role: string;
    menu: string;
    can_view: boolean;
    can_create: boolean;
    can_edit: boolean;
    can_delete: boolean;
  },
>({
  roleName,
  menus,
  roleMenus,
}: {
  roleName: string;
  menus: readonly TMenu[];
  roleMenus: readonly TRoleMenu[];
}): RoleMenuDraftItem[] {
  if (!roleName || !roleName.trim()) {
    return [];
  }
  const canonical = normalizeCanonicalRoleKey(roleName);
  const dedupedOptions = deduplicateMenusForSelector(menus).filter((opt) =>
    isMenuAllowedForRole(roleName, opt.menu.url, opt.moduleKey),
  );
  const roleMatches = roleMenus.filter((rm) => doesRoleNameMatch(rm.role, roleName));

  const menuNameLookup = new Map<string, TMenu>();
  for (const m of menus) {
    const key = (m.name || "").trim().toLowerCase();
    if (key && !menuNameLookup.has(key)) {
      menuNameLookup.set(key, m);
    }
  }

  const items: RoleMenuDraftItem[] = dedupedOptions.map((opt) => {
    const cleanOptName = opt.menu.name.trim().toLowerCase();
    const matchedRows = roleMatches.filter((rm) => {
      const rmMenuLower = (rm.menu || "").trim().toLowerCase();
      if (rmMenuLower === cleanOptName) return true;
      if (!opt.moduleKey) return false;
      const rmMenuObj = menuNameLookup.get(rmMenuLower);
      const rmModKey = rmMenuObj?.url ? resolveRbacModuleKey(rmMenuObj.url) : null;
      return rmModKey === opt.moduleKey;
    });

    const primary = matchedRows[0];
    const duplicateIds = matchedRows.slice(1).map((r) => r.id);
    const capSummary = describeMenuCapabilities(opt.menu);

    return {
      menuId: opt.menu.id,
      menuName: opt.menu.name,
      url: opt.menu.url ?? null,
      icon: opt.menu.icon ?? null,
      moduleKey: opt.moduleKey,
      scopeLabel: capSummary.scopeLabel,
      isRecommendedForRole: isMenuRecommendedForRole(
        canonical,
        opt.menu.url,
        opt.moduleKey,
      ),
      capabilities: capSummary.capabilities,
      existingRoleMenuId: primary?.id ?? null,
      duplicateRoleMenuIds: duplicateIds,
      enabled: primary ? primary.can_view !== false : false,
      canCreate: Boolean(primary?.can_create),
      canEdit: Boolean(primary?.can_edit),
      canDelete: Boolean(primary?.can_delete),
    };
  });

  return items.sort((a, b) => {
    const aPriority = a.isRecommendedForRole ? 0 : a.enabled ? 1 : 2;
    const bPriority = b.isRecommendedForRole ? 0 : b.enabled ? 1 : 2;
    if (aPriority !== bPriority) return aPriority - bPriority;
    return 0;
  });
}

export function computeRoleMenuChanges(
  roleId: number,
  initialDraft: readonly RoleMenuDraftItem[],
  currentDraft: readonly RoleMenuDraftItem[],
): RoleMenuDiffResult {
  const initialMap = new Map<number, RoleMenuDraftItem>(
    initialDraft.map((item) => [item.menuId, item]),
  );
  const toAssign: RoleMenuDiffResult["toAssign"] = [];
  const toDeleteIds: number[] = [];

  for (const curr of currentDraft) {
    const prev = initialMap.get(curr.menuId);
    if (!prev) continue;

    const toggledChanged = prev.enabled !== curr.enabled;
    const permChanged =
      curr.enabled &&
      (prev.canCreate !== curr.canCreate ||
        prev.canEdit !== curr.canEdit ||
        prev.canDelete !== curr.canDelete);

    if (!toggledChanged && !permChanged) continue;

    if (!curr.enabled) {
      if (prev.existingRoleMenuId !== null) {
        toDeleteIds.push(prev.existingRoleMenuId);
      }
      for (const dupId of prev.duplicateRoleMenuIds) {
        toDeleteIds.push(dupId);
      }
      continue;
    }

    toAssign.push({
      role_id: roleId,
      menu_id: curr.menuId,
      permissions: {
        can_view: true,
        can_create: curr.canCreate,
        can_edit: curr.canEdit,
        can_delete: curr.canDelete,
      },
    });
  }

  return { toAssign, toDeleteIds };
}
