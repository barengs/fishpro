import { apiClient, API_ENDPOINTS } from "../api";
import type {
  LoginCredentials,
  LoginResponse,
  RegisterPayload,
  RegisterResponse,
  StoredUser,
  RefreshTokenResponse,
  PasswordResetRequestResponse,
  PasswordResetVerifyResponse,
  PasswordResetConfirmPayload,
  PasswordResetConfirmResponse,
  UpdateProfilePayload,
  ProfileResponse,
  ChangePasswordPayload,
} from "./types";
import { checkMenuAccess } from "../../pages/rbac/rbacRegistry";

export const authService = {
  async login(credentials: LoginCredentials): Promise<LoginResponse> {
    const data = await apiClient<LoginResponse>(API_ENDPOINTS.AUTH.LOGIN, {
      method: "POST",
      body: JSON.stringify(credentials),
    });

    if (data.token) {
      localStorage.removeItem("session_locked");
      localStorage.removeItem("session_locked_at");
      localStorage.removeItem("locked_return_to");
      localStorage.removeItem("session_last_activity");
      window.dispatchEvent(new Event("fishpro:lock-changed"));
      const rawUserAs = (data.user_as || "").toLowerCase();
      const rolesList = (data.roles || []).map((r) => r.toLowerCase());

      let detectedRole = data.user_as || "owner";
      if (
        rawUserAs === "superadmin" ||
        rawUserAs === "super_admin" ||
        rolesList.includes("superadmin") ||
        rolesList.includes("super_admin")
      ) {
        detectedRole = "superadmin";
      } else if (
        rawUserAs === "admin" ||
        rolesList.includes("admin")
      ) {
        detectedRole = "admin";
      } else if (
        rawUserAs === "regulator" ||
        rolesList.includes("regulator")
      ) {
        detectedRole = "regulator";
      } else if (
        rawUserAs === "captain" ||
        rolesList.includes("captain")
      ) {
        detectedRole = "captain";
      } else if (rawUserAs === "owner" || rolesList.includes("owner")) {
        detectedRole = "owner";
      }

      localStorage.setItem("token", data.token);
      localStorage.setItem("auth_token", data.token);
      if (data.refresh_token) {
        localStorage.setItem("refresh_token", data.refresh_token);
      }
      localStorage.setItem("user_as", detectedRole);
      localStorage.setItem("session_last_activity", String(Date.now()));
      const syncedProfile = {
        ...(data.profile || {}),
        auto_lock_minutes:
          data.profile?.auto_lock_minutes ?? data.auto_lock_minutes ?? 0,
      };
      localStorage.setItem(
        "user",
        JSON.stringify({
          id: data.user_id,
          username: data.username,
          role: detectedRole,
          roles: data.roles || [detectedRole],
          is_superuser: Boolean(data.is_superuser || detectedRole === "superadmin"),
          role_avatar: data.role_avatar ?? null,
          profile: syncedProfile,
          menus: data.menus || [],
        }),
      );
      window.dispatchEvent(new Event("fishpro:user-updated"));
    }

    return data;
  },

  async register(payload: RegisterPayload): Promise<RegisterResponse> {
    const data = await apiClient<RegisterResponse>(
      API_ENDPOINTS.AUTH.REGISTER,
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
    );

    if (data.token && !data.pending_verification) {
      localStorage.setItem("token", data.token);
      localStorage.setItem("auth_token", data.token);
      if (data.refresh_token) {
        localStorage.setItem("refresh_token", data.refresh_token);
      }
      localStorage.setItem("user_as", data.role);
      localStorage.setItem(
        "user",
        JSON.stringify({
          id: data.user_id,
          username: data.username,
          role: data.role,
          roles: [data.role],
          role_avatar: data.role_avatar ?? null,
          profile: data.profile,
        }),
      );
    }

    return data;
  },

  async refreshToken(): Promise<RefreshTokenResponse | null> {
    const refreshToken = localStorage.getItem("refresh_token");
    if (!refreshToken) return null;

    try {
      const data = await apiClient<RefreshTokenResponse>(
        API_ENDPOINTS.AUTH.REFRESH,
        {
          method: "POST",
          body: JSON.stringify({ refresh_token: refreshToken }),
        },
      );
      if (data.token) {
        localStorage.setItem("token", data.token);
        localStorage.setItem("auth_token", data.token);
      }
      if (data.refresh_token) {
        localStorage.setItem("refresh_token", data.refresh_token);
      }
      return data;
    } catch {
      return null;
    }
  },

  async requestPasswordReset(
    identifier: string,
  ): Promise<PasswordResetRequestResponse> {
    return apiClient<PasswordResetRequestResponse>(
      API_ENDPOINTS.AUTH.RESET_PASSWORD_REQUEST,
      {
        method: "POST",
        body: JSON.stringify({ identifier }),
      },
    );
  },

  async verifyPasswordResetOtp(
    identifier: string,
    otp: string,
  ): Promise<PasswordResetVerifyResponse> {
    return apiClient<PasswordResetVerifyResponse>(
      API_ENDPOINTS.AUTH.RESET_PASSWORD_VERIFY,
      {
        method: "POST",
        body: JSON.stringify({ identifier, otp }),
      },
    );
  },

  async confirmPasswordReset(
    payload: PasswordResetConfirmPayload,
  ): Promise<PasswordResetConfirmResponse> {
    return apiClient<PasswordResetConfirmResponse>(
      API_ENDPOINTS.AUTH.RESET_PASSWORD_CONFIRM,
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
    );
  },

  async logout(): Promise<void> {
    try {
      await apiClient(API_ENDPOINTS.AUTH.LOGOUT, {
        method: "POST",
      });
    } catch {
      // Ignored: cleanup locally even if server token is already expired
    } finally {
      localStorage.removeItem("token");
      localStorage.removeItem("auth_token");
      localStorage.removeItem("refresh_token");
      localStorage.removeItem("user_as");
      localStorage.removeItem("user");
      localStorage.removeItem("session_locked");
      localStorage.removeItem("session_locked_at");
      localStorage.removeItem("locked_return_to");
      localStorage.removeItem("session_last_activity");
      window.dispatchEvent(new Event("fishpro:lock-changed"));
    }
  },

  async getProfile(): Promise<ProfileResponse> {
    const res = await apiClient<ProfileResponse>(API_ENDPOINTS.AUTH.PROFILE, {
      bypassCache: true,
    });
    const stored = this.getStoredUser();
    if (stored && res.profile) {
      const prevMinutes = Number(stored.profile?.auto_lock_minutes ?? 0);
      const nextMinutes = Number(
        res.profile.auto_lock_minutes ?? res.auto_lock_minutes ?? 0,
      );
      if (!Number.isFinite(nextMinutes) || nextMinutes <= 0) {
        localStorage.removeItem("session_last_activity");
      } else if (prevMinutes <= 0 && nextMinutes > 0) {
        localStorage.setItem("session_last_activity", String(Date.now()));
      }
      const normalizedProfile = {
        ...res.profile,
        auto_lock_minutes: Number.isFinite(nextMinutes)
          ? Math.max(0, Math.min(1440, Math.trunc(nextMinutes)))
          : 0,
      };
      localStorage.setItem(
        "user",
        JSON.stringify({
          ...stored,
          ...(res.roles !== undefined ? { roles: res.roles } : {}),
          ...(res.role_avatar !== undefined
              ? { role_avatar: res.role_avatar }
              : {}),
          ...(res.is_superuser !== undefined
            ? { is_superuser: Boolean(res.is_superuser) }
            : {}),
          ...(res.menus !== undefined ? { menus: res.menus } : {}),
          profile: normalizedProfile,
        }),
      );
      window.dispatchEvent(new Event("fishpro:user-updated"));
    }
    return res;
  },

  async updateProfile(payload: UpdateProfilePayload): Promise<ProfileResponse> {
    const res = await apiClient<ProfileResponse>(API_ENDPOINTS.AUTH.PROFILE, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    const stored = this.getStoredUser();
    if (stored && res.profile) {
      if (payload.auto_lock_minutes !== undefined) {
        if (payload.auto_lock_minutes <= 0) {
          localStorage.removeItem("session_last_activity");
        } else {
          localStorage.setItem("session_last_activity", String(Date.now()));
        }
      }
      const resolvedMinutes = Number(
        res.profile.auto_lock_minutes ??
          res.auto_lock_minutes ??
          payload.auto_lock_minutes ??
          stored.profile?.auto_lock_minutes ??
          0,
      );
      const normalizedProfile = {
        ...res.profile,
        auto_lock_minutes: Number.isFinite(resolvedMinutes)
          ? Math.max(0, Math.min(1440, Math.trunc(resolvedMinutes)))
          : 0,
      };
      localStorage.setItem(
        "user",
        JSON.stringify({
          ...stored,
          ...(res.roles !== undefined ? { roles: res.roles } : {}),
          ...(res.role_avatar !== undefined
              ? { role_avatar: res.role_avatar }
              : {}),
          ...(res.is_superuser !== undefined
            ? { is_superuser: Boolean(res.is_superuser) }
            : {}),
          ...(res.menus !== undefined ? { menus: res.menus } : {}),
          profile: normalizedProfile,
        }),
      );
      window.dispatchEvent(new Event("fishpro:user-updated"));
    }
    return res;
  },

  async changePassword(
    payload: ChangePasswordPayload,
  ): Promise<{ status: string; message: string }> {
    return apiClient<{ status: string; message: string }>(
      API_ENDPOINTS.AUTH.CHANGE_PASSWORD,
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
    );
  },

  lockScreen(returnTo?: string): void {
    const wasLocked = localStorage.getItem("session_locked") === "true";
    localStorage.setItem("session_locked", "true");
    if (!wasLocked || !localStorage.getItem("session_locked_at")) {
      localStorage.setItem("session_locked_at", new Date().toISOString());
    }
    if (returnTo) {
      localStorage.setItem("locked_return_to", returnTo);
    }
    window.dispatchEvent(new Event("fishpro:lock-changed"));
  },

  isScreenLocked(): boolean {
    return localStorage.getItem("session_locked") === "true";
  },

  subscribeLockChange(listener: () => void): () => void {
    const onStorage = (e: StorageEvent) => {
      if (
        e.key === null ||
        e.key === "session_locked" ||
        e.key === "session_locked_at"
      ) {
        listener();
      }
    };
    window.addEventListener("fishpro:lock-changed", listener);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("fishpro:lock-changed", listener);
      window.removeEventListener("storage", onStorage);
    };
  },

  getLockedAt(): string | null {
    return localStorage.getItem("session_locked_at");
  },

  ensureLockedAt(): string {
    const existing = localStorage.getItem("session_locked_at");
    if (existing) {
      const parsed = new Date(existing);
      if (!Number.isNaN(parsed.getTime())) return existing;
    }
    const nowIso = new Date().toISOString();
    localStorage.setItem("session_locked_at", nowIso);
    return nowIso;
  },

  getLockedReturnTo(): string | null {
    return localStorage.getItem("locked_return_to");
  },

  clearScreenLock(): void {
    localStorage.removeItem("session_locked");
    localStorage.removeItem("session_locked_at");
    localStorage.removeItem("locked_return_to");
    localStorage.setItem("session_last_activity", String(Date.now()));
    window.dispatchEvent(new Event("fishpro:lock-changed"));
  },

  getAutoLockMinutes(): number {
    const raw = this.getStoredUser()?.profile?.auto_lock_minutes;
    const num = typeof raw === "number" ? raw : Number(raw ?? 0);
    if (!Number.isFinite(num) || num <= 0) return 0;
    return Math.min(1440, Math.trunc(num));
  },

  subscribeAutoLockMinutes(listener: () => void): () => void {
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === "user") {
        listener();
      }
    };
    window.addEventListener("fishpro:user-updated", listener);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("fishpro:user-updated", listener);
      window.removeEventListener("storage", onStorage);
    };
  },

  touchLastActivity(nowMs = Date.now()): void {
    localStorage.setItem("session_last_activity", String(nowMs));
  },

  getLastActivityAt(): number | null {
    const raw = localStorage.getItem("session_last_activity");
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  },

  getToken(): string | null {
    return localStorage.getItem("token") || localStorage.getItem("auth_token");
  },

  getUserRole(): string | null {
    const user = this.getStoredUser();
    const storedUserAs = localStorage.getItem("user_as");
    const rawRole = (user?.role || storedUserAs || "").toLowerCase();
    const rolesList = (user?.roles || []).map((r) => r.toLowerCase());

    const isAdmin =
      rawRole === "admin" ||
      rawRole === "superadmin" ||
      rawRole === "super_admin" ||
      rolesList.includes("admin") ||
      rolesList.includes("superadmin") ||
      rolesList.includes("super_admin");

    if (isAdmin) {
      return this.isSuperAdmin() ? "superadmin" : "admin";
    }
    if (rawRole === "regulator" || rolesList.includes("regulator")) {
      return "regulator";
    }
    if (rawRole === "captain" || rolesList.includes("captain")) {
      return "captain";
    }
    if (rawRole === "owner" || rolesList.includes("owner")) {
      return "owner";
    }
    return storedUserAs || null;
  },

  isSuperAdmin(): boolean {
    const user = this.getStoredUser();
    if (!user) return false;

    const rawRole = (user.role || "").toLowerCase();
    const rolesList = (user.roles || []).map((r) => r.toLowerCase());
    const isSuperuser = Boolean(user.is_superuser);

    return (
      rawRole === "superadmin" ||
      rawRole === "super_admin" ||
      rolesList.includes("superadmin") ||
      rolesList.includes("super_admin") ||
      isSuperuser
    );
  },

  getStoredUser(): StoredUser | null {
    try {
      const stored = localStorage.getItem("user");
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  },

  isAuthenticated(): boolean {
    return Boolean(this.getToken());
  },

  subscribeUserChange(listener: () => void): () => void {
    return authService.subscribeAutoLockMinutes(listener);
  },

  getUserMenusSnapshot(): string {
    return localStorage.getItem("user") || "";
  },

  getUserMenus(): import("./types").UserPermittedMenu[] {
    return this.getStoredUser()?.menus || [];
  },

  hasMenuPermission(urlPath: string): boolean {
    return checkMenuAccess(urlPath, this.getUserMenus(), this.isSuperAdmin());
  },

  getDashboardUrl(): string {
    return getRoleDashboardPath(this.getUserRole());
  },
};

export function getRoleDashboardPath(role?: string | null): string {
  switch (role) {
    case "superadmin":
      return "/admin";
    case "admin":
      return "/staff";
    case "regulator":
      return "/regulator";
    case "captain":
      return "/captain";
    case "owner":
    default:
      return "/owner";
  }
}
