import { apiClient, API_ENDPOINTS } from "../api";
import type { PaginatedResponse } from "../types";
import type {
  AssignMenuPayload,
  CreateMenuPayload,
  Menu,
  RoleMenu,
} from "./types";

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

export const menusService = {
  /**
   * GET /api/admin/menus/ - Daftar semua menu aktif
   */
  async getAll(): Promise<Menu[]> {
    return fetchAllPages<Menu>(API_ENDPOINTS.ADMIN.MENUS);
  },

  /**
   * GET /api/admin/menus/{id}/ - Ambil menu
   */
  async getById(id: number): Promise<Menu> {
    return apiClient<Menu>(`${API_ENDPOINTS.ADMIN.MENUS}${id}/`);
  },

  /**
   * POST /api/admin/menus/ - Buat menu baru
   */
  async create(payload: CreateMenuPayload): Promise<Menu> {
    return apiClient<Menu>(API_ENDPOINTS.ADMIN.MENUS, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  /**
   * PUT /api/admin/menus/{id}/ - Perbarui menu
   */
  async update(id: number, payload: CreateMenuPayload): Promise<Menu> {
    return apiClient<Menu>(`${API_ENDPOINTS.ADMIN.MENUS}${id}/`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },

  /**
   * PATCH /api/admin/menus/{id}/ - Perbarui sebagian menu
   */
  async patch(id: number, payload: Partial<CreateMenuPayload>): Promise<Menu> {
    return apiClient<Menu>(`${API_ENDPOINTS.ADMIN.MENUS}${id}/`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  /**
   * DELETE /api/admin/menus/{id}/ - Hapus menu
   */
  async delete(id: number): Promise<void> {
    await apiClient(`${API_ENDPOINTS.ADMIN.MENUS}${id}/`, {
      method: "DELETE",
    });
  },

  /**
   * POST /api/admin/menus/sync-defaults/ - Sinkronkan katalog menu & gabungkan duplikat
   */
  async syncDefaults(): Promise<{
    message: string;
    merged_duplicates?: number;
    created_menus?: number;
    created_roles?: number;
    cleaned_incompatible_role_menus?: number;
  }> {
    return apiClient(`${API_ENDPOINTS.ADMIN.MENUS}sync-defaults/`, {
      method: "POST",
      body: JSON.stringify({}),
    });
  },
};

export const roleMenusService = {
  /**
   * GET /api/admin/role-menus/ - Daftar semua hubungan peran-menu
   */
  async getAll(): Promise<RoleMenu[]> {
    return fetchAllPages<RoleMenu>(API_ENDPOINTS.ADMIN.ROLE_MENUS);
  },

  /**
   * GET /api/admin/role-menus/{id}/ - Ambil hubungan peran-menu
   */
  async getById(id: number): Promise<RoleMenu> {
    return apiClient<RoleMenu>(`${API_ENDPOINTS.ADMIN.ROLE_MENUS}${id}/`);
  },

  /**
   * DELETE /api/admin/role-menus/{id}/ - Hapus hubungan peran-menu
   */
  async delete(id: number): Promise<void> {
    await apiClient(`${API_ENDPOINTS.ADMIN.ROLE_MENUS}${id}/`, {
      method: "DELETE",
    });
  },

  /**
   * POST /api/admin/role-menus/assign_menu/ - Tetapkan menu ke peran
   */
  async assignMenu(payload: AssignMenuPayload): Promise<{ message: string }> {
    return apiClient<{ message: string }>(
      `${API_ENDPOINTS.ADMIN.ROLE_MENUS}assign_menu/`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
    );
  },
};
