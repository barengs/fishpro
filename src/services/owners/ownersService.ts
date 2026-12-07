import { apiClient, API_ENDPOINTS } from "../api";
import type { PaginatedResponse } from "../types";
import type {
  CreateOwnerPayload,
  Owner,
  SetAccountStatusResponse,
} from "./types";

export const ownersService = {
  /**
   * GET /api/owners/owners/ - Mengambil daftar semua pemilik kapal
   */
  async getAll(
    search?: string,
    accountStatus?: string,
    all?: boolean,
  ): Promise<Owner[]> {
    const params = new URLSearchParams();
    if (search) params.append("search", search);
    if (accountStatus && accountStatus !== "all") {
      params.append("account_status", accountStatus);
    }
    if (all) params.append("all", "true");
    const qs = params.toString();
    const url = qs
      ? `${API_ENDPOINTS.OWNERS.LIST}?${qs}`
      : API_ENDPOINTS.OWNERS.LIST;

    const data = await apiClient<PaginatedResponse<Owner> | Owner[]>(url);
    return Array.isArray(data) ? data : data.results || [];
  },

  /**
   * GET /api/owners/owners/{id}/ - Mengambil detail pemilik berdasarkan ID
   */
  async getById(id: number): Promise<Owner> {
    return apiClient<Owner>(`${API_ENDPOINTS.OWNERS.LIST}${id}/`);
  },

  /**
   * POST /api/owners/owners/ - Membuat pemilik kapal baru
   */
  async create(payload: CreateOwnerPayload): Promise<Owner> {
    return apiClient<Owner>(API_ENDPOINTS.OWNERS.LIST, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  /**
   * PUT /api/owners/owners/{id}/ - Memperbarui seluruh data pemilik
   */
  async update(id: number, payload: CreateOwnerPayload): Promise<Owner> {
    return apiClient<Owner>(`${API_ENDPOINTS.OWNERS.LIST}${id}/`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },

  /**
   * PATCH /api/owners/owners/{id}/ - Memperbarui sebagian data pemilik
   */
  async patch(
    id: number,
    payload: Partial<CreateOwnerPayload>,
  ): Promise<Owner> {
    return apiClient<Owner>(`${API_ENDPOINTS.OWNERS.LIST}${id}/`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  /**
   * DELETE /api/owners/owners/{id}/ - Menghapus pemilik
   */
  async delete(id: number): Promise<void> {
    await apiClient(`${API_ENDPOINTS.OWNERS.LIST}${id}/`, {
      method: "DELETE",
    });
  },

  /**
   * POST /api/owners/owners/{id}/account-status/ - Aktifkan/nonaktifkan akun pemilik kapal (SuperAdmin)
   */
  async setAccountStatus(
    id: number,
    isActive: boolean,
    reason?: string,
  ): Promise<SetAccountStatusResponse> {
    return apiClient<SetAccountStatusResponse>(
      `${API_ENDPOINTS.OWNERS.LIST}${id}/account-status/`,
      {
        method: "POST",
        body: JSON.stringify({ is_active: isActive, reason }),
      },
    );
  },
};
