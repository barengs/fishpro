import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertCircle,
  Check,
  Minus,
  Search,
  X,
} from "lucide-react";
import { LoadingButtonContent, RoleAvatar } from "../../../components/ui";
import {
  buildInitialRoleMenuDraft,
  computeRoleMenuChanges,
  normalizeMenuPath,
  type RoleEffectiveAccessProfile,
  type RoleMenuDraftItem,
} from "../../rbac/rbacRegistry";
import {
  roleMenusService,
  type Menu,
  type RoleMenu,
} from "../../../services/admin";

interface RoleAccessMatrixModalProps {
  open: boolean;
  profile: RoleEffectiveAccessProfile | null;
  menus: Menu[];
  roleMenus: RoleMenu[];
  onClose: () => void;
  onSaved: (message: string) => void;
}

interface MenuGroupBucket {
  id: string;
  label: string;
  items: RoleMenuDraftItem[];
  hasRecommended: boolean;
}

function resolveMenuGroup(item: RoleMenuDraftItem): {
  id: string;
  label: string;
  order: number;
} {
  const url = item.url ? normalizeMenuPath(item.url).toLowerCase() : "";
  const mod = (item.moduleKey || "").toLowerCase();

  if (
    url === "/admin" ||
    url === "/staff" ||
    url === "/regulator" ||
    url === "/owner" ||
    url === "/captain"
  ) {
    return { id: "beranda", label: "Beranda & Ringkasan", order: 1 };
  }

  if (
    mod === "ships" ||
    mod === "owners" ||
    mod === "captains" ||
    url === "/owner/fleet" ||
    url === "/owner/captains" ||
    url === "/captain/ship"
  ) {
    return { id: "armada", label: "Pelayanan & Armada", order: 2 };
  }

  if (
    mod === "scales" ||
    mod === "catches" ||
    mod === "species" ||
    mod === "areas" ||
    url === "/owner/catches" ||
    url === "/captain/catches"
  ) {
    return { id: "operasional", label: "Operasional & Penimbangan", order: 3 };
  }

  if (
    url.startsWith("/regulator/") ||
    url === "/admin/quota" ||
    url === "/admin/blockchain"
  ) {
    return { id: "pengawasan", label: "Kuota, Audit & Blockchain", order: 4 };
  }

  if (url.startsWith("/admin/")) {
    return { id: "sistem", label: "Tata Kelola Sistem", order: 5 };
  }

  return { id: "lainnya", label: "Menu Lainnya", order: 6 };
}

interface MatrixCheckboxProps {
  checked: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
  ariaLabel: string;
  onChange: () => void;
}

function MatrixCheckbox({
  checked,
  indeterminate = false,
  disabled = false,
  ariaLabel,
  onChange,
}: MatrixCheckboxProps) {
  const active = checked || indeterminate;
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={indeterminate ? "mixed" : checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={onChange}
      className={`w-[18px] h-[18px] rounded-[4px] inline-flex items-center justify-center border-[1.5px] transition-colors shrink-0 ${
        active
          ? "bg-[#2563EB] border-[#2563EB] text-white"
          : "bg-white dark:bg-[#0f1729] border-[#94A3B8] dark:border-slate-500 hover:border-[#2563EB] dark:hover:border-blue-400"
      } ${disabled ? "opacity-60 cursor-default" : "cursor-pointer"}`}
    >
      {indeterminate ? (
        <Minus size={12} strokeWidth={3} aria-hidden="true" />
      ) : checked ? (
        <Check size={12} strokeWidth={3} aria-hidden="true" />
      ) : null}
    </button>
  );
}

function RoleAccessMatrixModalContent({
  profile,
  menus,
  roleMenus,
  onClose,
  onSaved,
}: Omit<RoleAccessMatrixModalProps, "open" | "profile"> & {
  profile: RoleEffectiveAccessProfile;
}) {
  const isSuperAdmin = profile.canonicalRole === "superadmin";

  const initialDraft = useMemo(
    () =>
      isSuperAdmin
        ? profile.entries.map((entry, idx) => ({
            menuId: entry.menuId ?? -(idx + 1),
            menuName: entry.menuName,
            url: entry.routeUrl,
            icon: null,
            moduleKey: entry.moduleKey,
            scopeLabel: entry.scopeLabel,
            isRecommendedForRole: true,
            capabilities: {
              view: entry.description,
              create: entry.canCreate ? "Membuat data" : null,
              edit: entry.canEdit ? "Mengubah data" : null,
              delete: entry.canDelete ? "Menghapus data" : null,
            },
            existingRoleMenuId: entry.roleMenuId,
            duplicateRoleMenuIds: [],
            enabled: true,
            canCreate: entry.canCreate,
            canEdit: entry.canEdit,
            canDelete: entry.canDelete,
          }))
        : buildInitialRoleMenuDraft({
            roleName: profile.roleName,
            menus,
            roleMenus,
          }),
    [isSuperAdmin, profile, menus, roleMenus],
  );

  const [draft, setDraft] = useState<RoleMenuDraftItem[]>(initialDraft);
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) onClose();
    };
    document.addEventListener("keydown", handleKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = "";
    };
  }, [onClose, saving]);

  const diff = useMemo(
    () =>
      isSuperAdmin || profile.roleId === null
        ? { toAssign: [], toDeleteIds: [] }
        : computeRoleMenuChanges(profile.roleId, initialDraft, draft),
    [isSuperAdmin, profile.roleId, initialDraft, draft],
  );
  const pendingChangeCount = diff.toAssign.length + diff.toDeleteIds.length;

  const q = search.trim().toLowerCase();
  const visibleItems = useMemo(() => {
    if (!q) return draft;
    return draft.filter(
      (item) =>
        item.menuName.toLowerCase().includes(q) ||
        (item.capabilities.view || "").toLowerCase().includes(q) ||
        (item.moduleKey || "").toLowerCase().includes(q) ||
        item.scopeLabel.toLowerCase().includes(q) ||
        (item.url || "").toLowerCase().includes(q),
    );
  }, [draft, q]);

  const groupedBuckets = useMemo<MenuGroupBucket[]>(() => {
    const map = new Map<
      string,
      MenuGroupBucket & { order: number }
    >();
    for (const item of visibleItems) {
      const grp = resolveMenuGroup(item);
      const existing = map.get(grp.id);
      if (existing) {
        existing.items.push(item);
        if (item.isRecommendedForRole) existing.hasRecommended = true;
      } else {
        map.set(grp.id, {
          id: grp.id,
          label: grp.label,
          order: grp.order,
          items: [item],
          hasRecommended: item.isRecommendedForRole,
        });
      }
    }
    return Array.from(map.values())
      .sort((a, b) => {
        if (a.hasRecommended !== b.hasRecommended) {
          return a.hasRecommended ? -1 : 1;
        }
        return a.order - b.order;
      })
      .map(({ id, label, items, hasRecommended }) => ({
        id,
        label,
        items,
        hasRecommended,
      }));
  }, [visibleItems]);

  const visibleIdSet = useMemo(
    () => new Set(visibleItems.map((i) => i.menuId)),
    [visibleItems],
  );

  const toggleMenuAccess = (menuId: number) => {
    if (isSuperAdmin || saving) return;
    setDraft((prev) =>
      prev.map((item) => {
        if (item.menuId !== menuId) return item;
        const nextEnabled = !item.enabled;
        return {
          ...item,
          enabled: nextEnabled,
          canCreate: nextEnabled ? item.canCreate : false,
          canEdit: nextEnabled ? item.canEdit : false,
          canDelete: nextEnabled ? item.canDelete : false,
        };
      }),
    );
  };

  const toggleCapability = (
    menuId: number,
    field: "canCreate" | "canEdit" | "canDelete",
  ) => {
    if (isSuperAdmin || saving) return;
    setDraft((prev) =>
      prev.map((item) => {
        if (item.menuId !== menuId) return item;
        const nextVal = !item[field];
        return {
          ...item,
          enabled: nextVal ? true : item.enabled,
          [field]: nextVal,
        };
      }),
    );
  };

  const toggleGroup = (items: RoleMenuDraftItem[]) => {
    if (isSuperAdmin || saving) return;
    const ids = new Set(items.map((i) => i.menuId));
    const allEnabled = items.every((i) => i.enabled);
    setDraft((prev) =>
      prev.map((item) => {
        if (!ids.has(item.menuId)) return item;
        if (allEnabled) {
          return {
            ...item,
            enabled: false,
            canCreate: false,
            canEdit: false,
            canDelete: false,
          };
        }
        return {
          ...item,
          enabled: true,
        };
      }),
    );
  };

  const applyViewOnly = () => {
    if (isSuperAdmin || saving) return;
    setDraft((prev) =>
      prev.map((item) => {
        if (!visibleIdSet.has(item.menuId)) return item;
        return {
          ...item,
          enabled: true,
          canCreate: false,
          canEdit: false,
          canDelete: false,
        };
      }),
    );
  };

  const applyFullAccess = () => {
    if (isSuperAdmin || saving) return;
    setDraft((prev) =>
      prev.map((item) => {
        if (!visibleIdSet.has(item.menuId)) return item;
        return {
          ...item,
          enabled: true,
          canCreate: Boolean(item.capabilities.create),
          canEdit: Boolean(item.capabilities.edit),
          canDelete: Boolean(item.capabilities.delete),
        };
      }),
    );
  };

  const applyClearAll = () => {
    if (isSuperAdmin || saving) return;
    setDraft((prev) =>
      prev.map((item) => ({
        ...item,
        enabled: false,
        canCreate: false,
        canEdit: false,
        canDelete: false,
      })),
    );
  };

  const handleSave = async () => {
    if (isSuperAdmin || saving || pendingChangeCount === 0) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      for (const id of diff.toDeleteIds) {
        await roleMenusService.delete(id);
      }
      for (const payload of diff.toAssign) {
        await roleMenusService.assignMenu(payload);
      }
      onSaved(`Hak akses menu untuk ${profile.roleLabel} berhasil disimpan.`);
      onClose();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Gagal menyimpan perubahan hak akses.",
      );
    } finally {
      setSaving(false);
    }
  };

  const enabledMenusCount = draft.filter((i) => i.enabled).length;
  const totalPermissionsCount = draft.reduce((acc, item) => {
    if (!item.enabled) return acc;
    return (
      acc +
      1 +
      (item.canCreate ? 1 : 0) +
      (item.canEdit ? 1 : 0) +
      (item.canDelete ? 1 : 0)
    );
  }, 0);

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-[#09090B]/35 backdrop-blur-[2px] transition-opacity"
        onClick={() => !saving && onClose()}
      />

      {/* Popup Dialog */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="role-access-modal-title"
        className="relative z-10 w-full max-w-[820px] max-h-[88vh] bg-white dark:bg-[#0f1729] border border-[#e5e7eb] dark:border-[#1f2a42] rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150"
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-[#e5e7eb] dark:border-[#1f2a42] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <RoleAvatar role={profile.roleName} size="md" decorative />
            <div className="min-w-0">
              <h2
                id="role-access-modal-title"
                className="m-0 text-base sm:text-lg font-bold tracking-tight text-[#0f172a] dark:text-[#e8edf7] truncate"
              >
                {isSuperAdmin
                  ? `Akses penuh: ${profile.roleLabel}`
                  : `Atur akses: ${profile.roleLabel}`}
              </h2>
              <p className="m-0 mt-0.5 text-xs sm:text-[13px] text-[#64748b] dark:text-[#98a6c0]">
                {isSuperAdmin
                  ? "Super Admin otomatis bisa membuka dan mengelola seluruh halaman di sistem."
                  : `Pilih halaman yang boleh dibuka oleh ${profile.roleLabel}, lalu centang tindakan yang diizinkan.`}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            aria-label="Tutup"
            className="w-8 h-8 rounded-lg border-0 bg-transparent text-[#64748b] hover:text-[#0f172a] dark:text-[#98a6c0] dark:hover:text-white hover:bg-[#f1f5f9] dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer transition-colors shrink-0 disabled:opacity-50"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {/* Search & Quick Action Toolbar */}
        <div className="px-5 sm:px-6 py-3.5 border-b border-[#e5e7eb] dark:border-[#1f2a42] flex flex-col sm:flex-row sm:items-center gap-2.5 shrink-0 bg-[#fafbfc] dark:bg-[#0c1324]">
          <div className="relative flex-1 min-w-0">
            <Search
              size={15}
              className="text-[#94a3b8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari menu..."
              className="w-full h-9 rounded-lg border border-[#d9dee8] dark:border-[#2a3753] bg-white dark:bg-[#0f1729] pl-9 pr-3 text-xs sm:text-[13px] text-[#0f172a] dark:text-[#e8edf7] placeholder:text-[#94a3b8] focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          {!isSuperAdmin && (
            <div className="flex items-center gap-2 flex-wrap shrink-0">
              <button
                type="button"
                disabled={saving || visibleItems.length === 0}
                onClick={applyViewOnly}
                className="h-9 px-3 rounded-lg border border-[#d9dee8] dark:border-[#2a3753] bg-white dark:bg-[#0f1729] hover:bg-[#f1f5f9] dark:hover:bg-slate-800 text-xs font-semibold text-[#0f172a] dark:text-[#e8edf7] cursor-pointer transition-colors disabled:opacity-50"
              >
                Lihat saja
              </button>
              <button
                type="button"
                disabled={saving || visibleItems.length === 0}
                onClick={applyFullAccess}
                className="h-9 px-3 rounded-lg border border-[#d9dee8] dark:border-[#2a3753] bg-white dark:bg-[#0f1729] hover:bg-[#f1f5f9] dark:hover:bg-slate-800 text-xs font-semibold text-[#0f172a] dark:text-[#e8edf7] cursor-pointer transition-colors disabled:opacity-50"
              >
                Akses penuh
              </button>
              <button
                type="button"
                disabled={saving || enabledMenusCount === 0}
                onClick={applyClearAll}
                className="h-9 px-3 rounded-lg border border-[#d9dee8] dark:border-[#2a3753] bg-white dark:bg-[#0f1729] hover:bg-[#f1f5f9] dark:hover:bg-slate-800 text-xs font-semibold text-[#0f172a] dark:text-[#e8edf7] cursor-pointer transition-colors disabled:opacity-50"
              >
                Kosongkan
              </button>
            </div>
          )}
        </div>

        {/* Error Alert */}
        {errorMsg && (
          <div className="px-5 sm:px-6 pt-3 shrink-0">
            <div
              role="alert"
              className="flex items-center gap-2 p-2.5 px-3 rounded-lg bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 text-xs font-semibold border border-red-200 dark:border-red-500/20"
            >
              <AlertCircle size={14} className="shrink-0" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          </div>
        )}

        {/* Matrix Header + Scrollable Body */}
        <div
          data-lenis-prevent
          className="flex-1 overflow-y-auto overscroll-contain min-h-0"
        >
          <div className="min-w-[540px]">
            {/* Sticky Column Labels */}
            <div className="sticky top-0 z-10 grid grid-cols-[minmax(200px,1fr)_68px_68px_68px_68px] sm:grid-cols-[minmax(240px,1fr)_82px_82px_82px_82px] items-center px-5 sm:px-6 py-2.5 bg-white dark:bg-[#0f1729] border-b border-[#cbd5e1] dark:border-[#263554] text-xs font-semibold text-[#64748b] dark:text-[#98a6c0]">
              <div>Menu</div>
              <div className="text-center">Akses</div>
              <div className="text-center">Tambah</div>
              <div className="text-center">Ubah</div>
              <div className="text-center">Hapus</div>
            </div>

            {groupedBuckets.length === 0 ? (
              <div className="py-12 text-center text-sm text-[#64748b] dark:text-[#98a6c0]">
                Tidak ada menu yang cocok dengan pencarian &ldquo;{search}&rdquo;.
              </div>
            ) : (
              <div className="divide-y divide-[#cbd5e1] dark:divide-[#263554]">
                {groupedBuckets.map((group) => {
                  const groupEnabled = group.items.filter(
                    (i) => i.enabled,
                  ).length;
                  const groupAllEnabled =
                    group.items.length > 0 &&
                    groupEnabled === group.items.length;
                  const groupIndeterminate =
                    groupEnabled > 0 && groupEnabled < group.items.length;

                  return (
                    <div key={group.id}>
                      {/* Group Header Row */}
                      <div className="px-5 sm:px-6 py-3 bg-[#f1f5f9]/85 dark:bg-[#131d33]/80 border-b border-[#e2e8f0] dark:border-[#22304c] flex items-center gap-2.5">
                        <MatrixCheckbox
                          checked={groupAllEnabled}
                          indeterminate={groupIndeterminate}
                          disabled={isSuperAdmin || saving}
                          ariaLabel={`Pilih semua menu di grup ${group.label}`}
                          onChange={() => toggleGroup(group.items)}
                        />
                        <span className="text-[13.5px] font-bold text-[#0f172a] dark:text-[#e8edf7]">
                          {group.label}
                        </span>
                        <span className="text-xs font-medium text-[#64748b] dark:text-[#98a6c0] tabular-nums">
                          {groupEnabled}/{group.items.length} menu
                        </span>
                      </div>

                      {/* Group Menu Rows */}
                      <div className="divide-y divide-[#e2e8f0] dark:divide-[#22304c]">
                        {group.items.map((item) => {
                          const canCreateSupported = Boolean(
                            item.capabilities.create,
                          );
                          const canEditSupported = Boolean(
                            item.capabilities.edit,
                          );
                          const canDeleteSupported = Boolean(
                            item.capabilities.delete,
                          );

                          return (
                            <div
                              key={item.menuId}
                              className="grid grid-cols-[minmax(200px,1fr)_68px_68px_68px_68px] sm:grid-cols-[minmax(240px,1fr)_82px_82px_82px_82px] items-center px-5 sm:px-6 py-3 hover:bg-[#f8fafc] dark:hover:bg-[#141f36]/60 transition-colors"
                            >
                              <div className="pl-7 pr-3 min-w-0">
                                <div className="text-[13.5px] font-medium text-[#1e293b] dark:text-[#e2e8f0] truncate">
                                  {item.menuName}
                                </div>
                                {item.capabilities.view && (
                                  <p className="text-[11.5px] leading-snug text-[#64748b] dark:text-[#94a3b8] line-clamp-1 mt-0.5">
                                    {item.capabilities.view}
                                  </p>
                                )}
                              </div>

                              {/* Akses (can_view) */}
                              <div className="flex justify-center">
                                <MatrixCheckbox
                                  checked={item.enabled}
                                  disabled={isSuperAdmin || saving}
                                  ariaLabel={`Akses ${item.menuName}`}
                                  onChange={() =>
                                    toggleMenuAccess(item.menuId)
                                  }
                                />
                              </div>

                              {/* Tambah (can_create) */}
                              <div className="flex justify-center">
                                {canCreateSupported ? (
                                  <MatrixCheckbox
                                    checked={item.enabled && item.canCreate}
                                    disabled={isSuperAdmin || saving}
                                    ariaLabel={`Tambah ${item.menuName}`}
                                    onChange={() =>
                                      toggleCapability(
                                        item.menuId,
                                        "canCreate",
                                      )
                                    }
                                  />
                                ) : (
                                  <span
                                    className="text-xs text-[#94a3b8] dark:text-slate-500 select-none"
                                    aria-hidden="true"
                                  >
                                    –
                                  </span>
                                )}
                              </div>

                              {/* Ubah (can_edit) */}
                              <div className="flex justify-center">
                                {canEditSupported ? (
                                  <MatrixCheckbox
                                    checked={item.enabled && item.canEdit}
                                    disabled={isSuperAdmin || saving}
                                    ariaLabel={`Ubah ${item.menuName}`}
                                    onChange={() =>
                                      toggleCapability(item.menuId, "canEdit")
                                    }
                                  />
                                ) : (
                                  <span
                                    className="text-xs text-[#94a3b8] dark:text-slate-500 select-none"
                                    aria-hidden="true"
                                  >
                                    –
                                  </span>
                                )}
                              </div>

                              {/* Hapus (can_delete) */}
                              <div className="flex justify-center">
                                {canDeleteSupported ? (
                                  <MatrixCheckbox
                                    checked={item.enabled && item.canDelete}
                                    disabled={isSuperAdmin || saving}
                                    ariaLabel={`Hapus ${item.menuName}`}
                                    onChange={() =>
                                      toggleCapability(
                                        item.menuId,
                                        "canDelete",
                                      )
                                    }
                                  />
                                ) : (
                                  <span
                                    className="text-xs text-[#94a3b8] dark:text-slate-500 select-none"
                                    aria-hidden="true"
                                  >
                                    –
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-[#e5e7eb] dark:border-[#1f2a42] bg-white dark:bg-[#0f1729] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="text-xs sm:text-[13px] font-medium text-[#64748b] dark:text-[#98a6c0] tabular-nums">
            {enabledMenusCount} dari {draft.length} menu dipilih,{" "}
            {totalPermissionsCount} izin
          </div>

          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="h-9 px-4 rounded-lg border border-[#d9dee8] dark:border-[#2a3753] bg-white dark:bg-[#0f1729] hover:bg-[#f1f5f9] dark:hover:bg-slate-800 text-xs sm:text-[13px] font-semibold text-[#0f172a] dark:text-[#e8edf7] cursor-pointer transition-colors disabled:opacity-50"
            >
              {isSuperAdmin ? "Tutup" : "Batal"}
            </button>

            {!isSuperAdmin && (
              <button
                type="button"
                disabled={saving || pendingChangeCount === 0}
                onClick={handleSave}
                className="h-9 px-4 rounded-lg border-0 bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-xs sm:text-[13px] font-semibold cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center min-w-[116px]"
              >
                <LoadingButtonContent loading={saving}>
                  Simpan akses
                </LoadingButtonContent>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export function RoleAccessMatrixModal({
  open,
  profile,
  ...rest
}: RoleAccessMatrixModalProps) {
  if (!open || !profile) return null;
  return (
    <RoleAccessMatrixModalContent
      key={`${profile.roleName}-${rest.menus.length}-${rest.roleMenus.length}`}
      profile={profile}
      {...rest}
    />
  );
}
