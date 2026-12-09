import { useSyncExternalStore } from "react";
import { useLocation } from "react-router-dom";
import { authService } from "../../services/auth";
import {
  resolveCrudPermissions,
  type RbacCrudPermissions,
  type RbacModuleKey,
} from "./rbacRegistry";

/**
 * Resolves RBAC CRUD permission flags (`canView`, `canCreate`, `canEdit`, `canDelete`)
 * reactively for the active route or an explicit RBAC module key.
 */
export function useRbacPermission(
  moduleKeyOrPath?: RbacModuleKey | string,
): RbacCrudPermissions {
  const { pathname } = useLocation();
  useSyncExternalStore(
    authService.subscribeUserChange,
    () => authService.getUserMenusSnapshot(),
    () => "",
  );
  const target = moduleKeyOrPath
    ? `/${moduleKeyOrPath.replace(/^\/+/, "")}`
    : pathname;
  return resolveCrudPermissions(
    target,
    authService.getUserMenus(),
    authService.isSuperAdmin(),
  );
}
