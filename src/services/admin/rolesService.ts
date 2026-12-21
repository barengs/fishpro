import { apiClient, API_ENDPOINTS } from "../api";
import type { PaginatedResponse } from "../types";
import type { CreateRolePayload, Role, UserRole } from "./types";

const MAX_PAGINATION_PAGES = 50;

function appendOrUpdatePageParam(baseUrl: string, page: number): string {
  const [pathAndQuery, hash = ""] = baseUrl.split("#");
  const [path, query = ""] = pathAndQuery.split("?");
  const params = new URLSearchParams(query);
  params.set("page", String(page));
  const qs = params.toString();
  return `${path}${qs ? `?${qs}` : ""}${hash ? `#${hash}` : ""}`;
}

function resolveNextPageNumber(
  nextUrl: string | null,
  currentPage: number,
): number | null {
  if (!nextUrl) return null;
  const match = /[?&]page=(\d+)/i.exec(nextUrl);
  if (match) {
    const parsed = Number.parseInt(match[1], 10);
    if (Number.isFinite(parsed) && parsed > currentPage) {
      return parsed;
    }
    return null;
  }
  return currentPage + 1;
}

async function fetchAllPages<T>(initialUrl: string): Promise<T[]> {
  const collected: T[] = [];
  let currentUrl: string | null = initialUrl;
  let currentPage = 1;

  for (let i = 0; i < MAX_PAGINATION_PAGES && currentUrl; i += 1) {
    const data: PaginatedResponse<T> | T[] =
      await apiClient<PaginatedResponse<T> | T[]>(currentUrl);
    if (Array.isArray(data)) {
      collected.push(...data);
      break;
    }
    if (Array.isArray(data.results)) {
      collected.push(...data.results);
    }
    const nextPage = resolveNextPageNumber(data.next, currentPage);
    if (nextPage === null) break;
    currentPage = nextPage;
    currentUrl = appendOrUpdatePageParam(initialUrl, nextPage);
  }

  return collected;
}

export const rolesService = {
  /**
   * GET /api/admin/roles/ - Daftar semua peran
   */
  async getAll(search?: string): Promise<Role[]> {
    const url = search
      ? `${API_ENDPOINTS.ADMIN.ROLES}?search=${encodeURIComponent(search)}`
      : API_ENDPOINTS.ADMIN.ROLES;
    return fetchAllPages<Role>(url);
  },

  /**
   * GET /api/admin/roles/{id}/ - Ambil peran
   */
  async getById(id: number): Promise<Role> {
    return apiClient<Role>(`${API_ENDPOINTS.ADMIN.ROLES}${id}/`);
  },

  /**
   * POST /api/admin/roles/ - Buat peran baru
   */
  async create(payload: CreateRolePayload): Promise<Role> {
    return apiClient<Role>(API_ENDPOINTS.ADMIN.ROLES, {
      method: "POST",
      body: JSON.stringify({
        ...payload,
        permissions_ids: payload.permissions_ids ?? [],
      }),
    });
  },

  /**
   * PATCH/PUT /api/admin/roles/{id}/ - Perbarui peran
   */
  async update(id: number, payload: Partial<CreateRolePayload>): Promise<Role> {
    return apiClient<Role>(`${API_ENDPOINTS.ADMIN.ROLES}${id}/`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  /**
   * PATCH /api/admin/roles/{id}/ - Perbarui sebagian peran
   */
  async patch(id: number, payload: Partial<CreateRolePayload>): Promise<Role> {
    return apiClient<Role>(`${API_ENDPOINTS.ADMIN.ROLES}${id}/`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  /**
   * DELETE /api/admin/roles/{id}/ - Hapus peran
   */
  async delete(id: number): Promise<void> {
    await apiClient(`${API_ENDPOINTS.ADMIN.ROLES}${id}/`, {
      method: "DELETE",
    });
  },

  /**
   * POST /api/admin/roles/{id}/assign_permission/ - Tetapkan izin ke peran
   */
  async assignPermission(
    roleId: number,
    permissionId: number,
  ): Promise<{ message: string }> {
    return apiClient<{ message: string }>(
      `${API_ENDPOINTS.ADMIN.ROLES}${roleId}/assign_permission/`,
      {
        method: "POST",
        body: JSON.stringify({ permission_id: permissionId }),
      },
    );
  },
};

export const userRolesService = {
  /**
   * GET /api/admin/user-roles/ - Daftar semua hubungan pengguna-peran
   */
  async getAll(): Promise<UserRole[]> {
    return fetchAllPages<UserRole>(API_ENDPOINTS.ADMIN.USER_ROLES);
  },

  /**
   * GET /api/admin/user-roles/{id}/ - Ambil hubungan pengguna-peran
   */
  async getById(id: number): Promise<UserRole> {
    return apiClient<UserRole>(`${API_ENDPOINTS.ADMIN.USER_ROLES}${id}/`);
  },

  /**
   * DELETE /api/admin/user-roles/{id}/ - Hapus hubungan pengguna-peran
   */
  async delete(id: number): Promise<void> {
    await apiClient(`${API_ENDPOINTS.ADMIN.USER_ROLES}${id}/`, {
      method: "DELETE",
    });
  },

  /**
   * POST /api/admin/user-roles/assign_role/ - Tetapkan peran ke pengguna
   */
  async assignRole(
    userId: number,
    roleId: number,
  ): Promise<{ message: string }> {
    return apiClient<{ message: string }>(
      `${API_ENDPOINTS.ADMIN.USER_ROLES}assign_role/`,
      {
        method: "POST",
        body: JSON.stringify({ user_id: userId, role_id: roleId }),
      },
    );
  },
};
