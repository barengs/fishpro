import { apiClient, API_ENDPOINTS } from "../api";
import type { PaginatedResponse } from "../types";
import type {
  CreateFishingAreaPayload,
  FishingArea,
  ImportAreasResponse,
} from "./types";

export function formatFishingAreaOption(area: FishingArea): {
  value: string;
  label: string;
} {
  const code = area.code?.trim() || "";
  const nama = area.nama?.trim() || "";
  const deskripsi = area.deskripsi?.trim() || "";
  const value = code || nama || String(area.id);

  let title = nama || code;
  let hasCodeInName = false;
  if (code && nama) {
    const normalizedCode = code.toUpperCase().replace(/^WPP(?:NRI)?[-\s]*/i, "");
    hasCodeInName =
      nama.toUpperCase().includes(code.toUpperCase()) ||
      (normalizedCode !== "" && nama.toUpperCase().includes(normalizedCode));
    if (!hasCodeInName) {
      const displayCode = /^\d+$/.test(code) ? `WPPNRI ${code}` : code;
      title = `${displayCode} - ${nama}`;
    }
  } else if (code && /^\d+$/.test(code)) {
    title = `WPPNRI ${code}`;
  }

  const shouldAppendDescription =
    Boolean(deskripsi) &&
    (hasCodeInName || !nama) &&
    !title.includes(" - ") &&
    !title.toLowerCase().includes(deskripsi.toLowerCase());

  const label = shouldAppendDescription ? `${title} - ${deskripsi}` : title;
  return { value, label };
}

export const regionsService = {
  /**
   * GET /api/regions/fishing-areas/ - Daftar semua area penangkapan
   */
  async getAll(search?: string, all?: boolean): Promise<FishingArea[]> {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (all) params.set("all", "true");
    const qs = params.toString();
    const url = qs
      ? `${API_ENDPOINTS.REGIONS.FISHING_AREAS}?${qs}`
      : API_ENDPOINTS.REGIONS.FISHING_AREAS;

    const data = await apiClient<
      PaginatedResponse<FishingArea> | FishingArea[]
    >(url);
    return Array.isArray(data) ? data : data.results || [];
  },

  /**
   * GET /api/regions/fishing-areas/{id}/ - Ambil area penangkapan
   */
  async getById(id: number): Promise<FishingArea> {
    return apiClient<FishingArea>(
      `${API_ENDPOINTS.REGIONS.FISHING_AREAS}${id}/`,
    );
  },

  /**
   * POST /api/regions/fishing-areas/ - Buat area penangkapan
   */
  async create(payload: CreateFishingAreaPayload): Promise<FishingArea> {
    return apiClient<FishingArea>(API_ENDPOINTS.REGIONS.FISHING_AREAS, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  /**
   * PUT /api/regions/fishing-areas/{id}/ - Perbarui area penangkapan
   */
  async update(
    id: number,
    payload: CreateFishingAreaPayload,
  ): Promise<FishingArea> {
    return apiClient<FishingArea>(
      `${API_ENDPOINTS.REGIONS.FISHING_AREAS}${id}/`,
      {
        method: "PUT",
        body: JSON.stringify(payload),
      },
    );
  },

  /**
   * PATCH /api/regions/fishing-areas/{id}/ - Perbarui sebagian area penangkapan
   */
  async patch(
    id: number,
    payload: Partial<CreateFishingAreaPayload>,
  ): Promise<FishingArea> {
    return apiClient<FishingArea>(
      `${API_ENDPOINTS.REGIONS.FISHING_AREAS}${id}/`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      },
    );
  },

  /**
   * DELETE /api/regions/fishing-areas/{id}/ - Hapus area penangkapan
   */
  async delete(id: number): Promise<void> {
    await apiClient(`${API_ENDPOINTS.REGIONS.FISHING_AREAS}${id}/`, {
      method: "DELETE",
    });
  },

  /**
   * GET /api/regions/fishing-areas/download_template/ - Download template CSV/Excel area penangkapan langsung dari backend
   */
  getDownloadTemplateUrl(format: "csv" | "excel" = "csv"): string {
    if (format === "excel") {
      return `${API_ENDPOINTS.REGIONS.FISHING_AREAS}download_template/?type=excel`;
    }
    return `${API_ENDPOINTS.REGIONS.FISHING_AREAS}download_template/`;
  },

  /**
   * POST /api/regions/fishing-areas/import_areas/ - Impor area penangkapan dari CSV/Excel
   */
  async importAreas(
    csvData: string,
    clearExisting = false,
  ): Promise<ImportAreasResponse> {
    return apiClient<ImportAreasResponse>(
      `${API_ENDPOINTS.REGIONS.FISHING_AREAS}import_areas/`,
      {
        method: "POST",
        body: JSON.stringify({
          csv_data: csvData,
          clear_existing: clearExisting,
        }),
      },
    );
  },
};
