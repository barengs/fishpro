import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  Bell,
  Check,
  CheckCheck,
  Fish,
  Link2,
  Scale,
  Search,
  Ship,
  Trash2,
  TrendingUp,
  UserCheck,
  X,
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

type NotificationFilter = "all" | "unread" | "read";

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
  const [filterMode, setFilterMode] = useState<NotificationFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const loadNotifications = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    try {
      const res = await notificationsService.list(false, 50);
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
        const res = await notificationsService.list(false, 50);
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

  const markSingleReadOptimistic = (item: NotificationItem) => {
    if (item.is_read) return;
    setItems((prev) =>
      prev.map((n) => (n.id === item.id ? { ...n, is_read: true } : n)),
    );
    setUnreadCount((c) => Math.max(0, c - 1));
    notificationsService
      .markAsRead(item.id)
      .then((res) => {
        if (res) setUnreadCount(res.unread_count);
      })
      .catch(() => {});
  };

  const handleItemClick = (item: NotificationItem) => {
    markSingleReadOptimistic(item);
    setOpen(false);
    if (item.action_url) {
      navigate(item.action_url);
    }
  };

  const handleMarkOneRead = (
    e: React.MouseEvent,
    item: NotificationItem,
  ) => {
    e.stopPropagation();
    markSingleReadOptimistic(item);
  };

  const handleDeleteOne = async (
    e: React.MouseEvent,
    item: NotificationItem,
  ) => {
    e.stopPropagation();
    setItems((prev) => prev.filter((n) => n.id !== item.id));
    if (!item.is_read) {
      setUnreadCount((c) => Math.max(0, c - 1));
    }
    try {
      const res = await notificationsService.remove(item.id);
      if (res) setUnreadCount(res.unread_count);
    } catch {
      loadNotifications();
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

  const handleClearAll = async () => {
    if (items.length === 0) return;
    setItems([]);
    setUnreadCount(0);
    try {
      await notificationsService.clear("all");
    } catch {
      loadNotifications();
    }
  };

  const readCount = useMemo(
    () => items.filter((n) => n.is_read).length,
    [items],
  );

  const visibleItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((n) => {
      if (filterMode === "unread" && n.is_read) return false;
      if (filterMode === "read" && !n.is_read) return false;
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.message.toLowerCase().includes(q)
      );
    });
  }, [items, filterMode, searchQuery]);

  const filterTabs: { key: NotificationFilter; label: string; count: number }[] = [
    { key: "all", label: "Semua", count: items.length },
    { key: "unread", label: "Belum dibaca", count: unreadCount },
    { key: "read", label: "Sudah dibaca", count: readCount },
  ];

  const badgeCountLabel = unreadCount > 99 ? "99+" : String(unreadCount);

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
            className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#e11d48] text-white text-[10px] font-bold leading-none flex items-center justify-center ring-2 ring-white dark:ring-[#0f1729] tabular-nums shadow-xs"
          >
            {badgeCountLabel}
          </span>
        )}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-2 w-80 sm:w-[400px] bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-slate-800 rounded-2xl shadow-popover z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        >
          {/* Header */}
          <div className="px-4 py-3 border-b border-[#E5E7EB] dark:border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-[14px] font-bold text-ink dark:text-white">
                Notifikasi
              </span>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 dark:bg-rose-500/15 text-[#e11d48] dark:text-rose-300 tabular-nums">
                  {unreadCount} baru
                </span>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  title="Tandai semua notifikasi sudah dibaca"
                  className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#4F46E5] dark:text-indigo-400 hover:underline border-0 bg-transparent cursor-pointer"
                >
                  <CheckCheck size={13} aria-hidden="true" />
                  <span>Baca semua</span>
                </button>
              )}
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearAll}
                  title="Hapus semua notifikasi"
                  className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-rose-600 dark:text-rose-400 hover:underline border-0 bg-transparent cursor-pointer"
                >
                  <Trash2 size={12.5} aria-hidden="true" />
                  <span>Hapus semua</span>
                </button>
              )}
            </div>
          </div>

          {/* Search & Filter Tabs */}
          <div className="px-3.5 pt-2.5 pb-2 border-b border-[#F1F5F9] dark:border-slate-800/80 space-y-2">
            <div className="relative">
              <Search
                size={13.5}
                className="text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari notifikasi..."
                aria-label="Cari notifikasi"
                className="w-full h-8 pl-8 pr-7 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900/80 text-[12px] text-ink dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#4F46E5] dark:focus:border-indigo-400"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Bersihkan pencarian"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 p-0.5 rounded border-0 bg-transparent text-slate-400 hover:text-ink dark:hover:text-white cursor-pointer"
                >
                  <X size={12} aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1">
              {filterTabs.map((tab) => {
                const active = filterMode === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setFilterMode(tab.key)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11.5px] font-semibold border-0 cursor-pointer transition-colors ${
                      active
                        ? "bg-[#F1F5F9] dark:bg-slate-800 text-ink dark:text-white"
                        : "bg-transparent text-subtext dark:text-slate-400 hover:text-ink dark:hover:text-white"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className="text-[10.5px] text-slate-400 dark:text-slate-500 tabular-nums">
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>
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
                  {searchQuery.trim()
                    ? "Notifikasi tidak ditemukan"
                    : filterMode === "unread"
                      ? "Semua notifikasi sudah dibaca"
                      : filterMode === "read"
                        ? "Belum ada notifikasi yang dibaca"
                        : "Belum ada notifikasi baru"}
                </p>
                <p className="m-0 text-[11.5px] text-subtext dark:text-slate-400 mt-0.5">
                  {searchQuery.trim()
                    ? "Coba kata kunci lain untuk melihat notifikasi Anda."
                    : "Info tangkapan, kuota, dan aktivitas penting akan muncul di sini."}
                </p>
              </div>
            ) : (
              visibleItems.map((item) => {
                const Icon = getNotificationIcon(item.category, item.severity);
                const iconStyle = getSeverityBadgeStyle(item.severity);

                return (
                  <div
                    key={item.id}
                    role="menuitem"
                    tabIndex={0}
                    onClick={() => handleItemClick(item)}
                    onKeyDown={(e) => {
                      if (
                        e.target === e.currentTarget &&
                        (e.key === "Enter" || e.key === " ")
                      ) {
                        e.preventDefault();
                        handleItemClick(item);
                      }
                    }}
                    className={`w-full px-3.5 py-3 flex items-start gap-3 text-left cursor-pointer transition-colors border-l-2 ${
                      item.is_read
                        ? "border-l-transparent bg-transparent hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40 opacity-80"
                        : "border-l-[#4F46E5] dark:border-l-indigo-400 bg-[#EEF2FF]/45 dark:bg-indigo-500/10 hover:bg-[#E0E7FF]/45 dark:hover:bg-indigo-500/15"
                    }`}
                  >
                    <span
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${iconStyle}`}
                      aria-hidden="true"
                    >
                      <Icon size={15} strokeWidth={1.9} />
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className={`text-[13px] leading-snug ${
                            item.is_read
                              ? "font-medium text-ink dark:text-slate-200"
                              : "font-semibold text-ink dark:text-white"
                          }`}
                        >
                          {item.title}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          {!item.is_read && (
                            <button
                              type="button"
                              onClick={(e) => handleMarkOneRead(e, item)}
                              title="Tandai sudah dibaca"
                              aria-label="Tandai sudah dibaca"
                              className="w-6 h-6 rounded-md border-0 bg-indigo-50 dark:bg-indigo-500/20 text-[#4F46E5] dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-500/30 flex items-center justify-center cursor-pointer transition-colors"
                            >
                              <Check size={13} strokeWidth={2.4} aria-hidden="true" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => handleDeleteOne(e, item)}
                            title="Hapus notifikasi"
                            aria-label="Hapus notifikasi"
                            className="w-6 h-6 rounded-md border-0 bg-transparent text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/20 dark:hover:text-rose-400 flex items-center justify-center cursor-pointer transition-colors"
                          >
                            <X size={13} strokeWidth={2.2} aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                      <p className="m-0 mt-0.5 text-[12px] text-subtext dark:text-slate-300 leading-snug">
                        {item.message}
                      </p>
                      <span className="block mt-1 text-[11px] text-faint">
                        {formatRelativeTime(item.created_at)}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
