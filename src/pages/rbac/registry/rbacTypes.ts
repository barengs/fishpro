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
  category:
    | "Fitur Operasional"
    | "Admin"
    | "Staf"
    | "Regulator"
    | "Pemilik"
    | "Nahkoda";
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
