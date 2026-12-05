import { apiClient, API_ENDPOINTS } from "../api";
import type { NotificationListResponse } from "./types";

export const notificationsService = {
  async list(unreadOnly = false, limit = 25): Promise<NotificationListResponse> {
    const params = new URLSearchParams();
    params.set("limit", String(limit));
    if (unreadOnly) params.set("unread_only", "true");

    return apiClient<NotificationListResponse>(
      `${API_ENDPOINTS.NOTIFICATIONS.LIST}?${params.toString()}`,
      {
        bypassCache: true,
        silentStatusCodes: [401, 403, 404],
      },
    );
  },

  async markAsRead(id: number): Promise<{ status: string; unread_count: number }> {
    return apiClient<{ status: string; unread_count: number }>(
      API_ENDPOINTS.NOTIFICATIONS.MARK_READ(id),
      {
        method: "POST",
        silentStatusCodes: [404],
      },
    );
  },

  async markAllAsRead(): Promise<{ status: string; unread_count: number }> {
    return apiClient<{ status: string; unread_count: number }>(
      API_ENDPOINTS.NOTIFICATIONS.READ_ALL,
      {
        method: "POST",
        silentStatusCodes: [404],
      },
    );
  },
};
