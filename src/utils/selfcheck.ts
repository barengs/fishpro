let assertionCount = 0;

function assertEqual<T>(actual: T, expected: T, msg?: string) {
  assertionCount += 1;
  if (actual !== expected) {
    throw new Error(
      `Assertion failed: expected ${expected}, got ${actual}${msg ? ` (${msg})` : ""}`,
    );
  }
}

import {
  calculateCatchTotalVolume,
  calculateAverageRemainingQuota,
  extractCatchReportMetrics,
} from "./calculations.ts";
import {
  formatRupiah,
  formatWeight,
  formatThousandInput,
  unformatThousandInput,
  escapeHtml,
  resolveSafeRedirect,
} from "./formatters.ts";
import { loginSchema, catchStep1Schema } from "./schemas.ts";
import {
  buildEffectiveRoleAccessProfiles,
  buildInitialRoleMenuDraft,
  checkMenuAccess,
  computeRoleMenuChanges,
  deduplicateMenusForSelector,
  describeMenuCapabilities,
  doesRoleNameMatch,
  findFirstPermittedRoute,
  isMenuAllowedForRole,
  isRegisteredFrontendRoute,
  normalizeCanonicalRoleKey,
  resolveCrudPermissions,
  resolveRbacModuleKey,
} from "../pages/rbac/rbacRegistry.ts";
import type { UserPermittedMenu } from "../services/auth/types.ts";
import type { FishCatch } from "../services/catches/types.ts";
import type { Ship } from "../services/ships/types.ts";

// 1. Calculations test
assertEqual(calculateCatchTotalVolume([]), 0, "Empty catches return 0");

const dummyCatches: FishCatch[] = [
  {
    id: 1,
    ship: "REG-01",
    catch_date: "2026-10-20",
    catch_type: "pelagic",
    location_latitude: "-8.74",
    location_longitude: "115.20",
    catch_details: [
      { id: 1, fish_species: 1, quantity: 150, unit: "kg" },
      { id: 2, fish_species: 2, quantity: 1.5, unit: "ton" },
    ],
  },
];
assertEqual(
  calculateCatchTotalVolume(dummyCatches),
  1650,
  "150 kg + 1.5 ton = 1650 kg",
);

const dummyShips: Ship[] = [
  {
    id: 1,
    name: "KM 1",
    registration_number: "REG-1",
    active: true,
    current_year_quota: {
      year: 2026,
      total_quota: 20000,
      used_quota: 200,
      remaining_quota: 19800,
      quota_percentage: 99,
    },
  },
  {
    id: 2,
    name: "KM 2",
    registration_number: "REG-2",
    active: true,
    current_year_quota: null,
  },
  {
    id: 3,
    name: "KM 3",
    registration_number: "REG-3",
    active: true,
    current_year_quota: {
      year: 2026,
      total_quota: 10000,
      used_quota: 3000,
      remaining_quota: 7000,
      quota_percentage: 70,
    },
  },
];
assertEqual(
  calculateAverageRemainingQuota(dummyShips),
  85,
  "Average of 99% and 70% ignoring unassigned",
);

const metrics = extractCatchReportMetrics([
  { qty: "200 kg", pnbp: "Rp 150.000" },
  { qty: "1.2 ton", pnbp: "Rp 1.000.000" },
]);
assertEqual(metrics.totalWeightKg, 1400, "200 kg + 1.2 ton = 1400 kg");
assertEqual(metrics.totalPnbpSum, 1150000, "150k + 1000k = 1150k");

// 2. Formatters test
assertEqual(formatRupiah(0), "Rp 0");
assertEqual(formatRupiah(1500000, false), "Rp 1.500.000");
assertEqual(formatWeight(500), "500 kg");
assertEqual(formatWeight(2500), "2,5 ton");

assertEqual(formatThousandInput("1000"), "1.000");
assertEqual(formatThousandInput("1000000"), "1.000.000");
assertEqual(unformatThousandInput("1.000.000"), "1000000");
assertEqual(unformatThousandInput("35.50"), "35.50");

assertEqual(
  escapeHtml('<script>alert("xss")</script>'),
  "&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;",
);

// 3. Schema validation test
const validLogin = loginSchema.safeParse({
  username: "admin",
  password: "password123",
});
assertEqual(validLogin.success, true, "Valid login passes");

const invalidLogin = loginSchema.safeParse({ username: "a", password: "" });
assertEqual(invalidLogin.success, false, "Invalid login fails");

const invalidLat = catchStep1Schema.safeParse({
  catch_date: "2026-10-26",
  catch_type: "pelagic",
  location_latitude: "95.0",
  location_longitude: "115.0",
});
assertEqual(invalidLat.success, false, "Latitude > 90 fails");

assertEqual(
  resolveSafeRedirect("/admin/ships?page=2", "/dashboard"),
  "/admin/ships?page=2",
  "Internal redirect passes",
);
assertEqual(
  resolveSafeRedirect("//example.com/phish", "/dashboard"),
  "/dashboard",
  "Protocol-relative redirect rejected",
);
assertEqual(
  resolveSafeRedirect("/\\example.com", "/dashboard"),
  "/dashboard",
  "Backslash redirect rejected",
);
assertEqual(
  resolveSafeRedirect("https://example.com", "/dashboard"),
  "/dashboard",
  "External redirect rejected",
);

// 4. RBAC registry & prefix-agnostic permission resolution tests
assertEqual(resolveRbacModuleKey("/staff/species?tab=individual"), "species");
assertEqual(resolveRbacModuleKey("/admin/scales"), "scales");
assertEqual(resolveRbacModuleKey("/regulator/scales"), "scales");
assertEqual(resolveRbacModuleKey("/owner/catches"), null, "Owner familiar catches stay isolated");
assertEqual(resolveRbacModuleKey("/captain/catches"), null, "Captain familiar catches stay isolated");
assertEqual(isRegisteredFrontendRoute("/staff/scales"), true);
assertEqual(isRegisteredFrontendRoute("/admin/tidak-ada"), false);

const staffMenus: UserPermittedMenu[] = [
  { name: "Dashboard", url: "/staff", can_view: true },
  { name: "Kapal", url: "/admin/ships", can_view: true, can_create: true, can_edit: false, can_delete: false },
  { name: "Timbangan", url: "/staff/scales", can_view: true, can_create: false },
  { name: "Spesies", url: "/admin/species", can_view: false },
];

// Portal root (/staff) must NOT automatically grant permission to /staff/areas!
assertEqual(checkMenuAccess("/staff", staffMenus, false), true, "Staff dashboard allowed");
assertEqual(checkMenuAccess("/staff/areas", staffMenus, false), false, "Staff /staff/areas denied even when /staff is in menus");
assertEqual(checkMenuAccess("/staff/ships", staffMenus, false), true, "/admin/ships in RBAC unlocks /staff/ships");
assertEqual(checkMenuAccess("/staff/species", staffMenus, false), false, "can_view=false denies /staff/species");
assertEqual(checkMenuAccess("/staff/areas", staffMenus, true), true, "SuperAdmin always bypasses");

const shipsPerms = resolveCrudPermissions("/staff/ships", staffMenus, false);
assertEqual(shipsPerms.canView, true);
assertEqual(shipsPerms.canCreate, true);
assertEqual(shipsPerms.canEdit, false);
assertEqual(shipsPerms.canDelete, false);

const scalesPerms = resolveCrudPermissions("scales", staffMenus, false);
assertEqual(scalesPerms.canView, true);
assertEqual(scalesPerms.canCreate, false);

// Empty menus must deny all routes & CRUD for non-superadmin, while SuperAdmin still has full control
assertEqual(checkMenuAccess("/staff", [], false), false, "Empty menus deny non-superadmin /staff");
assertEqual(checkMenuAccess("/owner/fleet", [], false), false, "Empty menus deny owner /owner/fleet");
assertEqual(checkMenuAccess("/captain/ship", [], false), false, "Empty menus deny captain /captain/ship");
assertEqual(checkMenuAccess("/admin/roles", [], true), true, "SuperAdmin bypasses empty menus");

const emptyPerms = resolveCrudPermissions("/owner/fleet", [], false);
assertEqual(emptyPerms.canView, false);
assertEqual(emptyPerms.canCreate, false);

const ownerFleetOnly: UserPermittedMenu[] = [
  { name: "Armada Kapal", url: "/owner/fleet", can_view: true, can_create: false, can_edit: false, can_delete: false },
];
assertEqual(
  findFirstPermittedRoute(["/owner/fleet", "/owner/captains"], ownerFleetOnly, false),
  "/owner/fleet",
  "Redirects portal index to first permitted sub-route when Beranda is unassigned",
);
assertEqual(
  findFirstPermittedRoute(["/owner/fleet", "/owner/captains"], [], false),
  null,
  "No permitted route returns null for empty access screen",
);

// 5. Deduplicated menu selector & module capability summary tests
const rawDbMenus = [
  { id: 1, name: "Ringkasan", url: "/admin", order: 1 },
  { id: 2, name: "Ringkasan", url: "/admin", order: 1 },
  { id: 3, name: "Ringkasan", url: "/admin/", order: 1 },
  { id: 4, name: "Kapal", url: "/admin/ships", order: 2 },
  { id: 5, name: "Kapal Staf", url: "/staff/ships", order: 3 },
  { id: 6, name: "Timbangan IoT", url: "/staff/scales", order: 4 },
  { id: 7, name: "Armada Kapal", url: "/owner/fleet", order: 5 },
  { id: 8, name: "Kapal Saya", url: "/captain/ship", order: 6 },
];
const deduped = deduplicateMenusForSelector(rawDbMenus);
assertEqual(deduped.length, 5, "Duplicates & shared prefix menus collapse into 5 entries");
assertEqual(deduped[0].label, "Ringkasan · Halaman Admin");
assertEqual(deduped[1].label, "Kapal");
assertEqual(deduped[2].label, "Timbangan IoT");
assertEqual(deduped[3].label, "Armada Kapal · Halaman Pemilik");
assertEqual(deduped[4].label, "Kapal Saya · Halaman Nahkoda");

const shipCaps = describeMenuCapabilities({ name: "Kapal", url: "/admin/ships" });
assertEqual(shipCaps.moduleKey, "ships");
assertEqual(Boolean(shipCaps.capabilities.edit), true, "Ships supports editing");

const scaleCaps = describeMenuCapabilities({ name: "Timbangan IoT", url: "/staff/scales" });
assertEqual(scaleCaps.moduleKey, "scales");
assertEqual(scaleCaps.capabilities.edit, null, "Scales has no edit action");

// 6. Strict RBAC role access profiles: superadmin system-controlled; other roles empty until assigned
assertEqual(normalizeCanonicalRoleKey("superadmin"), "superadmin");
assertEqual(normalizeCanonicalRoleKey("admin"), "admin");
assertEqual(doesRoleNameMatch("admin", "superadmin"), false, "admin must not match superadmin");
assertEqual(doesRoleNameMatch("staf", "admin"), true, "staf matches admin canonical role");

const testRoles = [
  { id: 1, name: "superadmin", description: "Super Admin" },
  { id: 2, name: "admin", description: "Staf Lapangan" },
  { id: 3, name: "regulator", description: "Regulator Kuota" },
  { id: 4, name: "surveyor_kkp", description: "Surveyor" },
];

const defaultProfiles = buildEffectiveRoleAccessProfiles({
  roles: testRoles,
  menus: rawDbMenus,
  roleMenus: [],
});

const defaultSuperAdmin = defaultProfiles.find((p) => p.canonicalRole === "superadmin")!;
const defaultAdmin = defaultProfiles.find((p) => p.canonicalRole === "admin")!;
const defaultRegulator = defaultProfiles.find((p) => p.canonicalRole === "regulator")!;
const defaultOwner = defaultProfiles.find((p) => p.canonicalRole === "owner")!;
const defaultCaptain = defaultProfiles.find((p) => p.canonicalRole === "captain")!;
const defaultCustom = defaultProfiles.find((p) => p.roleName === "surveyor_kkp")!;

assertEqual(defaultSuperAdmin.summaryModeLabel, "Akses Penuh Otomatis");
assertEqual(defaultSuperAdmin.entries.length, 14, "SuperAdmin always has 7 portal + 7 RBAC modules");
assertEqual(defaultAdmin.entries.length, 0, "Unassigned admin starts empty");
assertEqual(defaultRegulator.entries.length, 0, "Unassigned regulator starts empty");
assertEqual(defaultOwner.entries.length, 0, "Unassigned owner starts empty");
assertEqual(defaultCaptain.entries.length, 0, "Unassigned captain starts empty");
assertEqual(defaultCustom.entries.length, 0, "Custom role starts with 0 modules");

const strictProfiles = buildEffectiveRoleAccessProfiles({
  roles: testRoles,
  menus: rawDbMenus,
  roleMenus: [
    {
      id: 10,
      role: "admin",
      menu: "Kapal",
      can_view: true,
      can_create: true,
      can_edit: false,
      can_delete: false,
    },
    {
      id: 11,
      role: "owner",
      menu: "Armada Kapal",
      can_view: true,
      can_create: false,
      can_edit: false,
      can_delete: false,
    },
  ],
});

const strictAdmin = strictProfiles.find((p) => p.canonicalRole === "admin")!;
const strictOwner = strictProfiles.find((p) => p.canonicalRole === "owner")!;
const strictSuperAdmin = strictProfiles.find((p) => p.canonicalRole === "superadmin")!;
assertEqual(strictAdmin.entries.length, 1, "Admin has only assigned Kapal menu");
assertEqual(strictAdmin.entries[0].source, "rbac");
assertEqual(strictAdmin.entries[0].moduleKey, "ships");
assertEqual(strictOwner.entries.length, 1, "Owner has only assigned Armada Kapal menu");
assertEqual(strictOwner.entries[0].canCreate, false);
assertEqual(strictSuperAdmin.explicitRuleCount, 0, "SuperAdmin unaffected by admin rule");

// 7. Batch role-menu draft & diff computation tests
const initialAdminDraft = buildInitialRoleMenuDraft({
  roleName: "admin",
  menus: rawDbMenus,
  roleMenus: [
    {
      id: 10,
      role: "admin",
      menu: "Kapal",
      can_view: true,
      can_create: true,
      can_edit: false,
      can_delete: false,
    },
    {
      id: 12,
      role: "admin",
      menu: "Kapal Staf",
      can_view: true,
      can_create: false,
      can_edit: false,
      can_delete: false,
    },
  ],
});

const shipDraft = initialAdminDraft.find((d) => d.moduleKey === "ships")!;
const scaleDraft = initialAdminDraft.find((d) => d.moduleKey === "scales")!;
const fleetDraft = initialAdminDraft.find((d) => d.url === "/owner/fleet")!;

assertEqual(shipDraft.enabled, true);
assertEqual(shipDraft.existingRoleMenuId, 10);
assertEqual(shipDraft.duplicateRoleMenuIds.length, 1);
assertEqual(scaleDraft.enabled, false);
assertEqual(fleetDraft.isRecommendedForRole, false, "Owner menu not recommended for staff");

const modifiedDraft = initialAdminDraft.map((item) => {
  if (item.moduleKey === "ships") {
    return { ...item, enabled: false, canCreate: false, canEdit: false, canDelete: false };
  }
  if (item.moduleKey === "scales") {
    return { ...item, enabled: true, canCreate: true };
  }
  return item;
});

const batchDiff = computeRoleMenuChanges(2, initialAdminDraft, modifiedDraft);
assertEqual(batchDiff.toAssign.length, 1, "Only newly enabled scales assigned");
assertEqual(batchDiff.toAssign[0].menu_id, 6);
assertEqual(batchDiff.toAssign[0].permissions.can_create, true);
assertEqual(batchDiff.toDeleteIds.length, 2, "Removing Kapal deletes primary + sibling duplicate RoleMenu");

// RoleAvatar mapping & fallback checks
const { resolveRoleAvatarKey, ROLE_AVATAR_META } = await import(
  "../components/ui/roleAvatarUtils.ts"
);
assertEqual(Object.keys(ROLE_AVATAR_META).length, 5, "Five canonical role avatars defined");
assertEqual(resolveRoleAvatarKey("superadmin"), "superadmin");
assertEqual(resolveRoleAvatarKey("super_admin"), "superadmin");
assertEqual(resolveRoleAvatarKey("Super Admin · IT Governance"), "superadmin");
assertEqual(resolveRoleAvatarKey("admin"), "admin");
assertEqual(resolveRoleAvatarKey("staff"), "admin");
assertEqual(resolveRoleAvatarKey("Staf · Operasional"), "admin");
assertEqual(resolveRoleAvatarKey("regulator"), "regulator");
assertEqual(resolveRoleAvatarKey("Pengawas Kuota KKP"), "regulator");
assertEqual(resolveRoleAvatarKey("owner"), "owner");
assertEqual(resolveRoleAvatarKey("Pemilik Kapal"), "owner");
assertEqual(resolveRoleAvatarKey("captain"), "captain");
assertEqual(resolveRoleAvatarKey("nahkoda"), "captain");
assertEqual(resolveRoleAvatarKey("Nahkoda (CAP-101)"), "captain");
assertEqual(resolveRoleAvatarKey("guest"), "admin", "Unknown/guest falls back to default admin avatar");
assertEqual(resolveRoleAvatarKey(undefined), "admin", "Empty role falls back cleanly");

// 8. Role-domain cross-portal isolation & everyday Indonesian copy invariants
assertEqual(isMenuAllowedForRole("owner", "/regulator", null), false, "Owner cannot access /regulator");
assertEqual(isMenuAllowedForRole("owner", "/owner", null), true, "Owner can access /owner");
assertEqual(isMenuAllowedForRole("owner", "/owner/fleet", null), true, "Owner can access /owner/fleet");
assertEqual(isMenuAllowedForRole("captain", "/owner/fleet", null), false, "Captain cannot access /owner/fleet");
assertEqual(isMenuAllowedForRole("regulator", "/staff/scales", "scales"), true, "Regulator can access scales module");
assertEqual(isMenuAllowedForRole("", "/owner", null), false, "Empty role denied");
assertEqual(isMenuAllowedForRole("   ", "/owner/fleet", null), false, "Whitespace role denied");
assertEqual(isMenuAllowedForRole("admin", "", null), false, "Admin denied empty URL without moduleKey");
assertEqual(isMenuAllowedForRole("admin", "/", null), false, "Admin denied root URL without moduleKey");
assertEqual(isMenuAllowedForRole("superadmin", "", null), true, "Superadmin allowed even on empty URL");

const crossPortalFixtureMenus = [
  { id: 101, name: "Beranda Regulator", url: "/regulator", order: 10 },
  { id: 102, name: "Beranda Pemilik Kapal", url: "/owner", order: 20 },
  { id: 103, name: "Armada Kapal", url: "/owner/fleet", order: 21 },
  { id: 104, name: "Beranda Nahkoda", url: "/captain", order: 30 },
  { id: 105, name: "Beranda Staf", url: "/staff", order: 1 },
  { id: 106, name: "Manajemen Pengguna", url: "/admin/users", order: 44 },
];

const ownerDraft = buildInitialRoleMenuDraft({
  roleName: "owner",
  menus: crossPortalFixtureMenus,
  roleMenus: [],
});
assertEqual(ownerDraft.length, 2, "Owner draft only contains /owner* menus");
assertEqual(
  ownerDraft.every((d) => (d.url || "").startsWith("/owner")),
  true,
  "Every owner draft item belongs to /owner*",
);
assertEqual(
  ownerDraft.some((d) => ["/regulator", "/captain", "/staff", "/admin/users"].includes(d.url || "")),
  false,
  "Owner draft excludes /regulator, /captain, /staff, and /admin/users",
);

const emptyUrlDraft = buildInitialRoleMenuDraft({
  roleName: "admin",
  menus: [{ id: 999, name: "Menu Tanpa URL", url: "", order: 1, icon: null }],
  roleMenus: [],
});
assertEqual(emptyUrlDraft.length, 0, "Admin draft excludes menus with empty URL");

const emptyRoleDraft = buildInitialRoleMenuDraft({
  roleName: "",
  menus: crossPortalFixtureMenus,
  roleMenus: [],
});
assertEqual(emptyRoleDraft.length, 0, "Empty roleName produces empty draft");

const dirtyOwnerRoleMenus = [
  {
    id: 901,
    role: "owner",
    menu: "Beranda Regulator",
    can_view: true,
    can_create: false,
    can_edit: false,
    can_delete: false,
  },
  {
    id: 902,
    role: "owner",
    menu: "Beranda Pemilik Kapal",
    can_view: true,
    can_create: false,
    can_edit: false,
    can_delete: false,
  },
];

const dirtyProfilesWithRegulatorMenu = buildEffectiveRoleAccessProfiles({
  roles: [{ id: 5, name: "owner", description: "" }],
  menus: crossPortalFixtureMenus,
  roleMenus: dirtyOwnerRoleMenus,
});
const dirtyOwnerWithMenu = dirtyProfilesWithRegulatorMenu.find((p) => p.canonicalRole === "owner")!;
assertEqual(dirtyOwnerWithMenu.entries.length, 1, "Dirty Beranda Regulator filtered when /regulator in menus");
assertEqual(dirtyOwnerWithMenu.entries[0].menuName, "Beranda Pemilik Kapal");

const dirtyProfilesWithoutRegulatorMenu = buildEffectiveRoleAccessProfiles({
  roles: [{ id: 5, name: "owner", description: "" }],
  menus: crossPortalFixtureMenus.filter((m) => m.url !== "/regulator"),
  roleMenus: dirtyOwnerRoleMenus,
});
const dirtyOwnerFallback = dirtyProfilesWithoutRegulatorMenu.find((p) => p.canonicalRole === "owner")!;
assertEqual(dirtyOwnerFallback.entries.length, 1, "Dirty Beranda Regulator filtered via fallback name resolution");
assertEqual(dirtyOwnerFallback.entries[0].menuName, "Beranda Pemilik Kapal");

const forbiddenCopyTerms = ["rbac", "role key", "portal", "modul"];
for (const profile of dirtyProfilesWithRegulatorMenu) {
  const profileTexts = [
    profile.summaryModeLabel,
    profile.summaryHint,
    profile.description,
    ...profile.entries.flatMap((e) => [e.scopeLabel, e.description, e.note || ""]),
  ];
  for (const text of profileTexts) {
    const lower = text.toLowerCase();
    for (const term of forbiddenCopyTerms) {
      assertEqual(
        lower.includes(term),
        false,
        `Profile copy for ${profile.roleName} must not contain "${term}": ${text}`,
      );
    }
  }
}

console.log(`All ${assertionCount} unit assertions passed.`);
