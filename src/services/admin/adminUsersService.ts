import { apiClient, API_ENDPOINTS } from "../api";
import type { PaginatedResponse } from "../types";
import type {
  AdminUser,
  RegisterAdminPayload,
  RegisterRegulatorPayload,
  UpdateAdminUserPayload,
} from "./types";

export interface PendingAccountItem {
  id: number;
  username: string;
  email: string;
  role: "owner" | "captain" | string;
  full_name: string;
  detail: string;
  is_active: boolean;
  date_joined: string | null;
}

export const adminUsersService = {
  /**
   * GET /api/admin/admin-users/ - Daftar pengguna sistem (superadmin, admin/staf, regulator)
   */
  async getAll(
    search?: string,
    role?: "superadmin" | "admin" | "regulator",
  ): Promise<AdminUser[]> {
    const params = new URLSearchParams();
    if (search && search.trim()) {
      params.set("search", search.trim());
    }
    if (role) {
      params.set("role", role);
    }
    const qs = params.toString();
    const url = qs
      ? `${API_ENDPOINTS.ADMIN.ADMIN_USERS}?${qs}`
      : API_ENDPOINTS.ADMIN.ADMIN_USERS;
    const data = await apiClient<PaginatedResponse<AdminUser> | AdminUser[]>(
      url,
    );
    return Array.isArray(data) ? data : data.results || [];
  },

  /**
   * POST /api/admin/admin-users/register/ - Daftarkan admin baru
   */
  async registerAdmin(payload: RegisterAdminPayload): Promise<AdminUser> {
    return apiClient<AdminUser>(`${API_ENDPOINTS.ADMIN.ADMIN_USERS}register/`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  /**
   * POST /api/admin/admin-users/register_regulator/ - Daftarkan regulator baru
   */
  async registerRegulator(payload: RegisterRegulatorPayload): Promise<{
    message: string;
    user_id: number;
    username: string;
    role: string;
    full_name: string;
    email: string;
  }> {
    return apiClient(`${API_ENDPOINTS.ADMIN.ADMIN_USERS}register_regulator/`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  /**
   * GET /api/admin/admin-users/pending-accounts/ - Daftar akun pemilik/nahkoda untuk verifikasi
   */
  async getPendingAccounts(): Promise<PendingAccountItem[]> {
    const data = await apiClient<{ results: PendingAccountItem[] }>(
      `${API_ENDPOINTS.ADMIN.ADMIN_USERS}pending-accounts/`,
    );
    return data.results || [];
  },

  /**
   * POST /api/admin/admin-users/{id}/set-active/ - Aktifkan/nonaktifkan akun dan kirim email notifikasi
   */
  async setAccountActive(
    id: number,
    isActive: boolean,
    reason?: string,
  ): Promise<{
    message: string;
    user_id: number;
    username: string;
    is_active: boolean;
    email_sent: boolean;
  }> {
    return apiClient(`${API_ENDPOINTS.ADMIN.ADMIN_USERS}${id}/set-active/`, {
      method: "POST",
      body: JSON.stringify({ is_active: isActive, reason }),
    });
  },

  /**
   * PATCH /api/admin/admin-users/{id}/ - Perbarui profil/status akun petugas
   */
  async update(
    id: number,
    payload: UpdateAdminUserPayload,
  ): Promise<AdminUser> {
    return apiClient<AdminUser>(`${API_ENDPOINTS.ADMIN.ADMIN_USERS}${id}/`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  /**
   * DELETE /api/admin/admin-users/{id}/ - Hapus akun petugas (khusus Super Admin)
   */
  async delete(id: number): Promise<void> {
    await apiClient<void>(`${API_ENDPOINTS.ADMIN.ADMIN_USERS}${id}/`, {
      method: "DELETE",
    });
  },
};
