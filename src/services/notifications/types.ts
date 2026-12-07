export type NotificationCategory =
  | "catch"
  | "quota"
  | "iot"
  | "fleet"
  | "account"
  | "blockchain";

export type NotificationSeverity = "info" | "success" | "warning" | "critical";

export interface NotificationItem {
  id: number;
  title: string;
  message: string;
  category: NotificationCategory;
  severity: NotificationSeverity;
  action_url: string;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
  metadata?: Record<string, unknown>;
}

export interface NotificationListResponse {
  status: string;
  unread_count: number;
  results: NotificationItem[];
}
