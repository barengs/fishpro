import type { UserPermittedMenu } from "../../services/auth/types.ts";

export type RbacModuleKey =
  | "scales"
  | "catches"
  | "ships"
  | "owners"
  | "captains"
  | "species"
  | "areas";

export interface ModuleCapabilityDescriptions {
  view: string;
  create: string | null;
  edit: string | null;
  delete: string | null;
}

export interface RbacModuleDefinition {
  key: RbacModuleKey;
  label: string;
  icon: string;
  routes: readonly string[];
  capabilities: ModuleCapabilityDescriptions;
}

export interface MenuCapabilitiesSummary {
  moduleKey: RbacModuleKey | null;
  moduleLabel: string;
  scopeLabel: string;
  capabilities: ModuleCapabilityDescriptions;
}

export interface DeduplicatedMenuOption<
  T extends { id: number; name: string; url?: string | null; order?: number },
> {
  menu: T;
  label: string;
  moduleKey: RbacModuleKey | null;
  dedupeKey: string;
}

export interface RegisteredMenuRoute {
  url: string;
  label: string;
  category: "Modul RBAC" | "Admin" | "Staf" | "Regulator" | "Pemilik" | "Nahkoda";
  icon: string;
  isRbacManaged: boolean;
  capabilities?: ModuleCapabilityDescriptions;
}

export type CanonicalRoleKey =
  | "superadmin"
  | "admin"
  | "regulator"
  | "owner"
  | "captain"
  | "custom";

export type RoleAccessSource =
  | "rbac"
  | "default_fallback"
  | "default_portal"
  | "superadmin_all";

export interface EffectiveRoleAccessEntry {
  key: string;
  roleId: number | null;
  roleName: string;
  canonicalRole: CanonicalRoleKey;
  roleMenuId: number | null;
  menuId: number | null;
  menuName: string;
  moduleKey: RbacModuleKey | null;
  routeUrl: string | null;
  scopeLabel: string;
  source: RoleAccessSource;
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  description: string;
  note?: string;
}

export interface RoleEffectiveAccessProfile {
  roleId: number | null;
  roleName: string;
  canonicalRole: CanonicalRoleKey;
  roleLabel: string;
  description: string;
  isSystemBuiltIn: boolean;
  explicitRuleCount: number;
  usesFallbackDefaults: boolean;
  summaryModeLabel: string;
  summaryHint: string;
  entries: EffectiveRoleAccessEntry[];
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
    capabilities: {
      view: "Pantau berat timbangan dermaga secara live & riwayat log",
      create: "Catat hasil timbang ke laporan tangkapan & uji simulator",
      edit: null,
      delete: null,
    },
  },
  {
    key: "catches",
    label: "Laporan Tangkapan",
    icon: "ClipboardList",
    routes: ["/staff/catches", "/admin/catches"],
    capabilities: {
      view: "Lihat riwayat tangkapan, titik GPS & perhitungan PNBP",
      create: "Buat laporan tangkapan baru & impor file CSV",
      edit: null,
      delete: "Hapus catatan laporan tangkapan",
    },
  },
  {
    key: "ships",
    label: "Kapal",
    icon: "Ship",
    routes: ["/staff/ships", "/admin/ships"],
    capabilities: {
      view: "Lihat daftar kapal, spesifikasi teknis & kuota tahunan",
      create: "Daftarkan kapal baru lewat wizard 3 langkah",
      edit: "Ubah data teknis, dimensi, pemilik, dan pelabuhan kapal",
      delete: "Hapus data kapal dari sistem",
    },
  },
  {
    key: "owners",
    label: "Pemilik Kapal",
    icon: "Building2",
    routes: ["/staff/owners", "/admin/owners"],
    capabilities: {
      view: "Lihat daftar pemilik perorangan & perusahaan armada",
      create: "Tambah profil pemilik kapal baru",
      edit: "Perbarui identitas, tipe usaha & kontak pemilik",
      delete: "Hapus data pemilik kapal",
    },
  },
  {
    key: "captains",
    label: "Nahkoda",
    icon: "Anchor",
    routes: ["/staff/captains", "/admin/captains"],
    capabilities: {
      view: "Lihat daftar nahkoda, nomor izin & penugasan kapal",
      create: "Tambah profil & lisensi nahkoda baru",
      edit: "Perbarui data lisensi & pengalaman nahkoda",
      delete: "Hapus data nahkoda",
    },
  },
  {
    key: "species",
    label: "Spesies Ikan",
    icon: "Fish",
    routes: ["/staff/species", "/admin/species"],
    capabilities: {
      view: "Lihat katalog spesies ikan & sampel individu",
      create: "Tambah spesies / sampel ikan & impor CSV",
      edit: "Perbarui nama ilmiah, kategori & deskripsi spesies",
      delete: "Hapus data spesies atau sampel ikan",
    },
  },
  {
    key: "areas",
    label: "Wilayah (WPP)",
    icon: "MapPin",
    routes: ["/staff/areas", "/admin/areas"],
    capabilities: {
      view: "Lihat peta interaktif WPPNRI & daftar zona perairan",
      create: "Tambah zona WPP baru & impor CSV wilayah",
      edit: "Perbarui kode, nama, dan deskripsi wilayah WPP",
      delete: "Hapus zona wilayah WPP",
    },
  },
];

/**
 * Rute portal familiar yang terikat ke domain masing-masing role (tidak disamaratakan).
 */
export const FIXED_ROLE_ROUTES: readonly RegisteredMenuRoute[] = [
  {
    url: "/admin",
    label: "Beranda Super Admin",
    category: "Admin",
    icon: "LayoutDashboard",
    isRbacManaged: false,
    capabilities: {
      view: "Melihat ringkasan armada, tangkapan, kuota, dan log aktivitas",
      create: null,
      edit: null,
      delete: null,
    },
  },
  {
    url: "/admin/quota",
    label: "Kuota & PNBP",
    category: "Admin",
    icon: "BarChart3",
    isRbacManaged: false,
    capabilities: {
      view: "Melihat alokasi kuota kapal, tarif PNBP, dan proyeksi AI",
      create: "Menetapkan alokasi kuota tahunan kapal",
      edit: "Menyesuaikan kuota kapal & konfigurasi tarif PNBP",
      delete: null,
    },
  },
  {
    url: "/admin/blockchain",
    label: "Blockchain",
    category: "Admin",
    icon: "Link2",
    isRbacManaged: false,
    capabilities: {
      view: "Memeriksa rantai blok, detail transaksi tangkapan, & status validasi",
      create: null,
      edit: null,
      delete: null,
    },
  },
  {
    url: "/admin/iot-devices",
    label: "Perangkat IoT",
    category: "Admin",
    icon: "Cpu",
    isRbacManaged: false,
    capabilities: {
      view: "Melihat daftar perangkat Smart Scale IoT & kunci API",
      create: "Mendaftarkan perangkat timbangan IoT baru",
      edit: "Memperbarui identitas perangkat & status aktif",
      delete: "Menghapus perangkat IoT",
    },
  },
  {
    url: "/admin/users",
    label: "Manajemen Pengguna",
    category: "Admin",
    icon: "Users",
    isRbacManaged: false,
    capabilities: {
      view: "Melihat daftar staf, regulator, pemilik kapal, & nahkoda",
      create: "Mendaftarkan akun staf/petugas, pemilik, & nahkoda",
      edit: "Mengaktifkan, mengedit profil, & memperbarui akun pengguna",
      delete: "Menghapus akun pengguna",
    },
  },
  {
    url: "/admin/roles",
    label: "Peran & Hak Akses",
    category: "Admin",
    icon: "KeyRound",
    isRbacManaged: false,
    capabilities: {
      view: "Melihat daftar peran, menu navigasi, & hak akses RBAC",
      create: "Membuat peran, menu, atau menetapkan hak akses baru",
      edit: "Memperbarui peran, menu, & izin akses peran",
      delete: "Menghapus peran, menu, atau relasi hak akses",
    },
  },
  {
    url: "/staff",
    label: "Dashboard Staf",
    category: "Staf",
    icon: "LayoutDashboard",
    isRbacManaged: false,
    capabilities: {
      view: "Melihat ringkasan operasional lapangan & log dermaga",
      create: null,
      edit: null,
      delete: null,
    },
  },
  {
    url: "/regulator",
    label: "Beranda Regulator",
    category: "Regulator",
    icon: "LayoutDashboard",
    isRbacManaged: false,
    capabilities: {
      view: "Melihat ringkasan kepatuhan kuota nasional & armada",
      create: null,
      edit: null,
      delete: null,
    },
  },
  {
    url: "/regulator/audit",
    label: "Audit Kuota",
    category: "Regulator",
    icon: "FileCheck",
    isRbacManaged: false,
    capabilities: {
      view: "Mengaudit penggunaan kuota kapal & riwayat pendaratan",
      create: "Menetapkan kuota tahunan awal kapal",
      edit: "Menyesuaikan kuota manual kapal",
      delete: null,
    },
  },
  {
    url: "/regulator/predict-quota",
    label: "Prediksi Kuota AI",
    category: "Regulator",
    icon: "Brain",
    isRbacManaged: false,
    capabilities: {
      view: "Menjalankan proyeksi & simulasi batas kuota AI per kapal",
      create: null,
      edit: null,
      delete: null,
    },
  },
  {
    url: "/regulator/verify",
    label: "Verifikasi Blockchain",
    category: "Regulator",
    icon: "Link2",
    isRbacManaged: false,
    capabilities: {
      view: "Memverifikasi catatan transaksi & blok ledger blockchain",
      create: null,
      edit: null,
      delete: null,
    },
  },
  {
    url: "/owner",
    label: "Beranda Pemilik Kapal",
    category: "Pemilik",
    icon: "LayoutDashboard",
    isRbacManaged: false,
    capabilities: {
      view: "Melihat ringkasan armada, kuota, dan tangkapan milik sendiri",
      create: null,
      edit: null,
      delete: null,
    },
  },
  {
    url: "/owner/fleet",
    label: "Armada Kapal",
    category: "Pemilik",
    icon: "Ship",
    isRbacManaged: false,
    capabilities: {
      view: "Melihat daftar kapal, spesifikasi, & sisa kuota armada sendiri",
      create: "Mendaftarkan kapal baru milik sendiri",
      edit: "Memperbarui data kapal & menugaskan nahkoda",
      delete: "Menghapus kapal dari armada sendiri",
    },
  },
  {
    url: "/owner/captains",
    label: "Nahkoda Armada",
    category: "Pemilik",
    icon: "Anchor",
    isRbacManaged: false,
    capabilities: {
      view: "Melihat daftar nahkoda pada armada sendiri",
      create: "Menambahkan akun/profil nahkoda armada sendiri",
      edit: "Memperbarui data & lisensi nahkoda armada",
      delete: "Menghapus nahkoda armada",
    },
  },
  {
    url: "/owner/catches",
    label: "Laporan Tangkapan Pemilik",
    category: "Pemilik",
    icon: "ClipboardList",
    isRbacManaged: false,
    capabilities: {
      view: "Melihat log laporan tangkapan & tagihan PNBP armada sendiri",
      create: null,
      edit: null,
      delete: null,
    },
  },
  {
    url: "/captain",
    label: "Beranda Nahkoda",
    category: "Nahkoda",
    icon: "LayoutDashboard",
    isRbacManaged: false,
    capabilities: {
      view: "Melihat status kuota kapal tugas & aktivitas melaut",
      create: null,
      edit: null,
      delete: null,
    },
  },
  {
    url: "/captain/catches",
    label: "Riwayat Tangkapan Nahkoda",
    category: "Nahkoda",
    icon: "ClipboardList",
    isRbacManaged: false,
    capabilities: {
      view: "Melihat riwayat laporan tangkapan kapal yang dipimpin",
      create: null,
      edit: null,
      delete: null,
    },
  },
  {
    url: "/captain/ship",
    label: "Kapal Saya",
    category: "Nahkoda",
    icon: "Ship",
    isRbacManaged: false,
    capabilities: {
      view: "Melihat spesifikasi teknis, kuota, & status kapal tugas",
      create: null,
      edit: null,
      delete: null,
    },
  },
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

const DEFAULT_CAPABILITIES: ModuleCapabilityDescriptions = {
  view: "Membuka halaman & melihat daftar data",
  create: "Menambahkan data baru pada menu ini",
  edit: "Memperbarui data yang sudah ada",
  delete: "Menghapus data dari menu ini",
};

const FIXED_ROUTE_MAP = new Map<string, RegisteredMenuRoute>(
  FIXED_ROLE_ROUTES.map((r) => [r.url, r]),
);

const RBAC_MODULE_MAP = new Map<RbacModuleKey, RbacModuleDefinition>(
  RBAC_MODULES.map((m) => [m.key, m]),
);

export function formatMenuSelectorLabel(menu: {
  name: string;
  url?: string | null;
}): string {
  const cleanName = (menu.name || "").trim() || "Menu Tanpa Nama";
  const moduleKey = menu.url ? resolveRbacModuleKey(menu.url) : null;
  if (moduleKey) {
    return `${cleanName} · modul: ${moduleKey}`;
  }
  const fixedRoute = menu.url
    ? FIXED_ROUTE_MAP.get(normalizeMenuPath(menu.url))
    : undefined;
  if (fixedRoute) {
    return `${cleanName} · Portal ${fixedRoute.category}`;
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
      scopeLabel: `Modul ${mod.key}`,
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
      scopeLabel: `Portal ${fixedRoute.category}`,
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

const CANONICAL_ROLE_LABELS: Record<CanonicalRoleKey, string> = {
  superadmin: "Super Admin",
  admin: "Staf Lapangan",
  regulator: "Regulator",
  owner: "Pemilik Kapal",
  captain: "Nahkoda",
  custom: "Peran Kustom",
};

const CANONICAL_ROLE_DEFAULT_DESCRIPTIONS: Record<
  Exclude<CanonicalRoleKey, "custom">,
  string
> = {
  superadmin:
    "Administrator utama dengan hak akses penuh atas seluruh portal tata kelola & modul operasional.",
  admin:
    "Staf operasional lapangan & dermaga untuk penimbangan IoT, verifikasi armada, dan laporan tangkapan.",
  regulator:
    "Pengawas resmi KKP untuk audit kepatuhan kuota kapal, prediksi AI, dan verifikasi blockchain.",
  owner:
    "Pemilik kapal untuk mengelola armada, penugasan nahkoda, dan memantau laporan tangkapan miliknya.",
  captain:
    "Nahkoda kapal penangkap ikan untuk memantau kuota & status kapal serta melihat riwayat tangkapan.",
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
    scopeLabel: "Portal Admin",
  },
  admin: {
    url: "/staff/profile",
    label: "Akun Saya (Profil Staf)",
    scopeLabel: "Portal Staf",
  },
  regulator: {
    url: "/regulator/profile",
    label: "Akun Saya (Profil Regulator)",
    scopeLabel: "Portal Regulator",
  },
  owner: {
    url: "/owner/profile",
    label: "Akun Saya (Profil Pemilik)",
    scopeLabel: "Portal Pemilik",
  },
  captain: {
    url: "/captain/profile",
    label: "Akun Saya (Profil Nahkoda)",
    scopeLabel: "Portal Nahkoda",
  },
};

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
      scopeLabel: `Portal ${route.category}`,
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
          : `Peran kustom "${r.name}" dengan hak akses sesuai aturan RBAC.`),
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
        description: `Peran "${rm.role}" dengan aturan RBAC tersimpan.`,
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
    const matchingRoleMenus = roleMenus.filter((rm) =>
      doesRoleNameMatch(rm.role, desc.roleName),
    );

    const explicitEntries: EffectiveRoleAccessEntry[] = matchingRoleMenus.map(
      (rm) => {
        const matchedMenu = normalizedMenuLookup.get(
          (rm.menu || "").trim().toLowerCase(),
        );
        const capSummary = matchedMenu
          ? describeMenuCapabilities(matchedMenu)
          : {
              moduleKey: null,
              moduleLabel: rm.menu,
              scopeLabel: "Aturan RBAC",
              capabilities: DEFAULT_CAPABILITIES,
            };
        const modKey = capSummary.moduleKey;
        const portalRoute =
          modKey && desc.canonical === "regulator"
            ? `/regulator/${modKey}`
            : modKey && desc.canonical === "admin"
              ? `/staff/${modKey}`
              : matchedMenu?.url || null;

        let note: string | undefined;
        if (!rm.can_view) {
          note =
            "Izin Melihat dimatikan — menu disembunyikan dari sidebar & halaman diblokir.";
        } else if (desc.canonical === "superadmin") {
          note =
            "Tercatat di RBAC (Super Admin tetap memiliki akses penuh bawaan).";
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
        scopeLabel: `Modul ${mod.key}`,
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
        summaryModeLabel: "Kendali Penuh Sistem",
        summaryHint:
          "Super Admin memiliki akses penuh otomatis oleh sistem ke seluruh halaman tata kelola (/admin) & modul operasional RBAC tanpa perlu penetapan manual.",
        entries: [
          ...explicitEntries,
          ...adminPortalEntries,
          ...superadminModules,
        ],
      };
    }

    const summaryModeLabel =
      explicitEntries.length > 0
        ? "Diatur Super Admin (RBAC)"
        : "Belum Diatur (0 Menu)";

    const summaryHint =
      explicitEntries.length > 0
        ? `Peran ${getCanonicalRoleLabel(desc.canonical, desc.roleName)} hanya dapat mengakses menu yang ditetapkan pada daftar di bawah ini.`
        : `Peran ${getCanonicalRoleLabel(desc.canonical, desc.roleName)} belum diberi menu apa pun oleh Super Admin (kosong). Tetapkan menu agar pengguna peran ini bisa mengakses fitur.`;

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

export interface RoleMenuDraftItem {
  menuId: number;
  menuName: string;
  url: string | null;
  icon: string | null;
  moduleKey: RbacModuleKey | null;
  scopeLabel: string;
  isRecommendedForRole: boolean;
  capabilities: ModuleCapabilityDescriptions;
  existingRoleMenuId: number | null;
  duplicateRoleMenuIds: number[];
  enabled: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
}

export interface RoleMenuDiffResult {
  toAssign: {
    role_id: number;
    menu_id: number;
    permissions: {
      can_view: boolean;
      can_create: boolean;
      can_edit: boolean;
      can_delete: boolean;
    };
  }[];
  toDeleteIds: number[];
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
  const canonical = normalizeCanonicalRoleKey(roleName);
  const dedupedOptions = deduplicateMenusForSelector(menus);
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
