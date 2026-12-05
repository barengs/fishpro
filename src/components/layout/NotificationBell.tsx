import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  Fish,
  Link2,
  Scale,
  Ship,
  TrendingUp,
  UserCheck,
} from "lucide-react";
import {
  notificationsService,
  type NotificationCategory,
  type NotificationItem,
  type NotificationSeverity,
} from "../../services/notifications";

interface NotificationBellProps {
  bordered?: boolean;
}

function formatRelativeTime(isoDate: string): string {
  if (!isoDate) return "";
  const diffMs = Date.now() - new Date(isoDate).getTime();
  if (Number.isNaN(diffMs) || diffMs < 60_000) return "Baru saja";
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) return `${mins} mnt lalu`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} jam lalu`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} hari lalu`;
  return new Date(isoDate).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
  });
}

function getNotificationIcon(
  category: NotificationCategory,
  severity: NotificationSeverity,
) {
  switch (category) {
    case "catch":
      return Fish;
    case "quota":
      return severity === "success" ? TrendingUp : AlertTriangle;
    case "iot":
      return Scale;
    case "fleet":
      return Ship;
    case "account":
      return UserCheck;
    case "blockchain":
      return Link2;
    default:
      return Bell;
  }
}

function getSeverityBadgeStyle(severity: NotificationSeverity): string {
  switch (severity) {
    case "critical":
      return "bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400";
    case "warning":
      return "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400";
    case "success":
      return "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400";
    default:
      return "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400";
  }
}

/**
 * Topbar notification bell button and popover dropdown connected to `/api/notifications/`.
 */
export function NotificationBell({ bordered = false }: NotificationBellProps) {
  const [open, setOpen] = useState(false);
  const [filterUnread, setFilterUnread] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const loadNotifications = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    try {
      const res = await notificationsService.list(false, 25);
      setItems(res.results || []);
      setUnreadCount(res.unread_count || 0);
    } catch {
      // Fail quietly if offline or endpoint unavailable
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function initialFetch() {
      try {
        const res = await notificationsService.list(false, 25);
        if (!active) return;
        setItems(res.results || []);
        setUnreadCount(res.unread_count || 0);
      } catch {
        // Silent fallback
      }
    }

    initialFetch();
    const timer = window.setInterval(initialFetch, 45_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const handleToggle = () => {
    const next = !open;
    setOpen(next);
    if (next) {
      loadNotifications(items.length === 0);
    }
  };

  const handleItemClick = async (item: NotificationItem) => {
    if (!item.is_read) {
      setItems((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, is_read: true } : n)),
      );
      setUnreadCount((c) => Math.max(0, c - 1));
      notificationsService
        .markAsRead(item.id)
        .then((res) => setUnreadCount(res.unread_count))
        .catch(() => {});
    }
    setOpen(false);
    if (item.action_url) {
      navigate(item.action_url);
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0) return;
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setUnreadCount(0);
    try {
      await notificationsService.markAllAsRead();
    } catch {
      loadNotifications();
    }
  };

  const visibleItems = filterUnread ? items.filter((n) => !n.is_read) : items;

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={handleToggle}
        title="Notifikasi"
        aria-label={`Notifikasi (${unreadCount} belum dibaca)`}
        aria-haspopup="menu"
        aria-expanded={open}
        className={`relative w-9 h-9 flex items-center justify-center text-charcoal dark:text-slate-300 transition-colors cursor-pointer shrink-0 ${
          bordered
            ? "rounded-lg border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-800/80 hover:bg-[#F3F4F6] dark:hover:bg-slate-800"
            : "rounded-xl border-0 bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800"
        }`}
      >
        <Bell size={16} strokeWidth={1.9} aria-hidden="true" />
        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-500 ring-2 ring-white dark:ring-[#0f1729]"
          />
        )}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-slate-800 rounded-2xl shadow-popover z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        >
          {/* Header */}
          <div className="px-4 py-3 border-b border-[#E5E7EB] dark:border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-[14px] font-bold text-ink dark:text-white">
                Notifikasi
              </span>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#EEF2FF] dark:bg-indigo-500/20 text-[#4F46E5] dark:text-indigo-300 tabular-nums">
                  {unreadCount} baru
                </span>
              )}
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#4F46E5] dark:text-indigo-400 hover:underline border-0 bg-transparent cursor-pointer"
              >
                <CheckCheck size={13} aria-hidden="true" />
                <span>Tandai dibaca</span>
              </button>
            )}
          </div>

          {/* Filter Tabs */}
          <div className="px-4 py-2 border-b border-[#F1F5F9] dark:border-slate-800/80 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFilterUnread(false)}
              className={`px-2.5 py-1 rounded-lg text-[11.5px] font-semibold border-0 cursor-pointer transition-colors ${
                !filterUnread
                  ? "bg-[#F1F5F9] dark:bg-slate-800 text-ink dark:text-white"
                  : "bg-transparent text-subtext dark:text-slate-400 hover:text-ink dark:hover:text-white"
              }`}
            >
              Semua
            </button>
            <button
              type="button"
              onClick={() => setFilterUnread(true)}
              className={`px-2.5 py-1 rounded-lg text-[11.5px] font-semibold border-0 cursor-pointer transition-colors ${
                filterUnread
                  ? "bg-[#F1F5F9] dark:bg-slate-800 text-ink dark:text-white"
                  : "bg-transparent text-subtext dark:text-slate-400 hover:text-ink dark:hover:text-white"
              }`}
            >
              Belum dibaca
            </button>
          </div>

          {/* List */}
          <div className="max-h-80 overflow-y-auto divide-y divide-[#F1F5F9] dark:divide-slate-800/80">
            {loading ? (
              <div className="px-4 py-8 text-center text-[12.5px] text-subtext dark:text-slate-400">
                Memuat notifikasi...
              </div>
            ) : visibleItems.length === 0 ? (
              <div className="px-4 py-10 text-center">
                <Bell
                  size={24}
                  className="mx-auto text-slate-300 dark:text-slate-600 mb-2"
                  aria-hidden="true"
                />
                <p className="m-0 text-[13px] font-medium text-ink dark:text-slate-200">
                  {filterUnread
                    ? "Semua notifikasi sudah dibaca"
                    : "Belum ada notifikasi baru"}
                </p>
                <p className="m-0 text-[11.5px] text-subtext dark:text-slate-400 mt-0.5">
                  Info tangkapan, kuota, dan aktivitas penting akan muncul di sini.
                </p>
              </div>
            ) : (
              visibleItems.map((item) => {
                const Icon = getNotificationIcon(item.category, item.severity);
                const iconStyle = getSeverityBadgeStyle(item.severity);

                return (
                  <button
                    key={item.id}
                    type="button"
                    role="menuitem"
                    onClick={() => handleItemClick(item)}
                    className={`w-full px-4 py-3 flex items-start gap-3 text-left border-0 cursor-pointer transition-colors ${
                      item.is_read
                        ? "bg-transparent hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40"
                        : "bg-[#F8FAFF] dark:bg-indigo-500/5 hover:bg-[#F1F5F9] dark:hover:bg-slate-800/60"
                    }`}
                  >
                    <span
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${iconStyle}`}
                      aria-hidden="true"
                    >
                      <Icon size={15} strokeWidth={1.9} />
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13px] font-semibold text-ink dark:text-white truncate">
                          {item.title}
                        </span>
                        {!item.is_read && (
                          <span className="w-2 h-2 rounded-full bg-[#4F46E5] dark:bg-indigo-400 shrink-0" />
                        )}
                      </div>
                      <p className="m-0 mt-0.5 text-[12px] text-subtext dark:text-slate-300 leading-snug">
                        {item.message}
                      </p>
                      <span className="block mt-1 text-[11px] text-faint">
                        {formatRelativeTime(item.created_at)}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
