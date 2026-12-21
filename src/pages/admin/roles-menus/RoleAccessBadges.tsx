import type { RoleAccessSource } from "../../rbac/rbacRegistry";

interface PermissionChipsProps {
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  compact?: boolean;
}

/**
 * Renders compact CRUD permission badges (`Lihat`, `Buat`, `Ubah`, `Hapus`)
 * aligned cleanly on a single row.
 */
export function PermissionChips({
  canView,
  canCreate,
  canEdit,
  canDelete,
  compact = false,
}: PermissionChipsProps) {
  const sizeCls = compact
    ? "text-[10.5px] leading-4 font-semibold px-1.5 py-0.5 rounded whitespace-nowrap"
    : "text-[11px] leading-4 font-semibold px-2 py-0.5 rounded whitespace-nowrap";

  if (!canView && !canCreate && !canEdit && !canDelete) {
    return (
      <span
        className={`${sizeCls} inline-block bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20`}
      >
        Nonaktif
      </span>
    );
  }

  return (
    <div
      className={`flex gap-1 items-center ${compact ? "flex-wrap" : "flex-nowrap"}`}
    >
      {canView ? (
        <span
          className={`${sizeCls} bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/20`}
        >
          Lihat
        </span>
      ) : (
        <span
          className={`${sizeCls} bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20`}
        >
          Tersembunyi
        </span>
      )}
      {canCreate && (
        <span
          className={`${sizeCls} bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20`}
        >
          Buat
        </span>
      )}
      {canEdit && (
        <span
          className={`${sizeCls} bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20`}
        >
          Ubah
        </span>
      )}
      {canDelete && (
        <span
          className={`${sizeCls} bg-red-500/10 text-red-700 dark:text-red-300 border border-red-500/20`}
        >
          Hapus
        </span>
      )}
    </div>
  );
}

const SOURCE_CONFIG: Record<
  RoleAccessSource,
  { label: string; className: string }
> = {
  rbac: {
    label: "Diatur Super Admin",
    className:
      "bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/20",
  },
  default_fallback: {
    label: "Bawaan Sistem",
    className:
      "bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20",
  },
  default_portal: {
    label: "Bawaan Peran",
    className:
      "bg-slate-500/10 text-slate-700 dark:text-slate-300 border border-slate-400/25",
  },
  superadmin_all: {
    label: "Otomatis Penuh",
    className:
      "bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-500/20",
  },
};

/**
 * Displays where a role's menu permission originates.
 */
export function AccessSourceBadge({
  source,
  compact = false,
}: {
  source: RoleAccessSource;
  compact?: boolean;
}) {
  const cfg = SOURCE_CONFIG[source];
  const sizeCls = compact
    ? "text-[10.5px] leading-4 font-semibold px-1.5 py-0.5 rounded whitespace-nowrap inline-block"
    : "text-[11px] leading-4 font-semibold px-2 py-0.5 rounded whitespace-nowrap inline-block";

  return <span className={`${sizeCls} ${cfg.className}`}>{cfg.label}</span>;
}
