import { useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronRight,
  RefreshCw,
  Save,
  Search,
} from "lucide-react";
import { LoadingButtonContent } from "../../../components/ui";
import {
  REGISTERED_MENU_ROUTES,
  buildInitialRoleMenuDraft,
  computeRoleMenuChanges,
  normalizeMenuPath,
  type RoleEffectiveAccessProfile,
  type RoleMenuDraftItem,
} from "../../rbac/rbacRegistry";
import {
  menusService,
  roleMenusService,
  type Menu,
  type RoleMenu,
} from "../../../services/admin";
import { RoleLivePreviewPanel } from "./RoleLivePreviewPanel";
import { iconMap } from "./menuIcons";

interface RoleAccessEditorWorkspaceProps {
  profile: RoleEffectiveAccessProfile;
  menus: Menu[];
  roleMenus: RoleMenu[];
  onBack: () => void;
  onSaved: (message: string) => void;
  onCatalogUpdated: () => Promise<void>;
}

const CAPABILITY_META = [
  { key: "canCreate" as const, capField: "create" as const, label: "Buat", activeCls: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35" },
  { key: "canEdit" as const, capField: "edit" as const, label: "Ubah", activeCls: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35" },
  { key: "canDelete" as const, capField: "delete" as const, label: "Hapus", activeCls: "bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/35" },
];

export function RoleAccessEditorWorkspace({
  profile,
  menus,
  roleMenus,
  onBack,
  onSaved,
  onCatalogUpdated,
}: RoleAccessEditorWorkspaceProps) {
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
  const [showOtherMenus, setShowOtherMenus] = useState(() =>
    initialDraft.some((item) => !item.isRecommendedForRole && item.enabled),
  );
  const [saving, setSaving] = useState(false);
  const [syncingCatalog, setSyncingCatalog] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const diff = useMemo(
    () =>
      isSuperAdmin || profile.roleId === null
        ? { toAssign: [], toDeleteIds: [] }
        : computeRoleMenuChanges(profile.roleId, initialDraft, draft),
    [isSuperAdmin, profile.roleId, initialDraft, draft],
  );

  const pendingChangeCount = diff.toAssign.length + diff.toDeleteIds.length;

  const recommendedItems = useMemo(
    () => draft.filter((item) => item.isRecommendedForRole),
    [draft],
  );
  const otherItems = useMemo(
    () => draft.filter((item) => !item.isRecommendedForRole),
    [draft],
  );

  const q = search.trim().toLowerCase();
  const filterBySearch = (list: RoleMenuDraftItem[]) => {
    if (!q) return list;
    return list.filter(
      (item) =>
        item.menuName.toLowerCase().includes(q) ||
        (item.moduleKey || "").toLowerCase().includes(q) ||
        item.scopeLabel.toLowerCase().includes(q) ||
        (item.url || "").toLowerCase().includes(q),
    );
  };

  const visibleRecommended = filterBySearch(recommendedItems);
  const visibleOther = filterBySearch(otherItems);

  const toggleMenuEnabled = (menuId: number) => {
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
    capKey: "canCreate" | "canEdit" | "canDelete",
  ) => {
    if (isSuperAdmin || saving) return;
    setDraft((prev) =>
      prev.map((item) => {
        if (item.menuId !== menuId) return item;
        const nextVal = !item[capKey];
        return {
          ...item,
          enabled: true,
          [capKey]: nextVal,
        };
      }),
    );
  };

  const setFullMenuAccess = (menuId: number) => {
    if (isSuperAdmin || saving) return;
    setDraft((prev) =>
      prev.map((item) => {
        if (item.menuId !== menuId) return item;
        return {
          ...item,
          enabled: true,
          canCreate: item.capabilities.create !== null,
          canEdit: item.capabilities.edit !== null,
          canDelete: item.capabilities.delete !== null,
        };
      }),
    );
  };

  const handleSave = async () => {
    if (isSuperAdmin || profile.roleId === null || pendingChangeCount === 0) {
      return;
    }
    setSaving(true);
    setErrorMsg(null);
    try {
      await Promise.all([
        ...diff.toAssign.map((payload) => roleMenusService.assignMenu(payload)),
        ...diff.toDeleteIds.map((id) => roleMenusService.delete(id)),
      ]);
      onSaved(
        `Hak akses untuk peran "${profile.roleLabel}" berhasil diperbarui.`,
      );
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

  const handleSyncCatalog = async () => {
    setSyncingCatalog(true);
    setErrorMsg(null);
    try {
      try {
        await menusService.syncDefaults();
      } catch {
        // Fallback for older API deployments without /sync-defaults/:
        const existingUrls = new Set(
          menus
            .map((m) => (m.url ? normalizeMenuPath(m.url).toLowerCase() : ""))
            .filter(Boolean),
        );
        const missing = REGISTERED_MENU_ROUTES.filter(
          (r) => !r.isRbacManaged && !existingUrls.has(r.url.toLowerCase()),
        );
        await Promise.all(
          missing.map((route, idx) =>
            menusService.create({
              name: route.label,
              url: route.url,
              icon: route.icon,
              order: 20 + idx,
              is_active: true,
            }),
          ),
        );
      }
      await onCatalogUpdated();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Gagal menyinkronkan katalog menu dengan server.",
      );
    } finally {
      setSyncingCatalog(false);
    }
  };

  const renderMenuCard = (item: RoleMenuDraftItem) => {
    const iconEl = item.icon ? iconMap[item.icon] : null;
    const isLockedRow = isSuperAdmin;

    const capabilityHints = [
      item.enabled ? `Lihat: ${item.capabilities.view}` : null,
      item.enabled && item.canCreate && item.capabilities.create
        ? `Buat: ${item.capabilities.create}`
        : null,
      item.enabled && item.canEdit && item.capabilities.edit
        ? `Ubah: ${item.capabilities.edit}`
        : null,
      item.enabled && item.canDelete && item.capabilities.delete
        ? `Hapus: ${item.capabilities.delete}`
        : null,
    ].filter(Boolean);

    return (
      <div
        key={item.menuId}
        className={`p-3.5 rounded-xl border transition-colors ${
          item.enabled
            ? "surface-card border-fco-blue/35 shadow-2xs"
            : "surface-page border-fco-border dark:border-fco-border-dark opacity-80"
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <span
              className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                item.enabled
                  ? "bg-fco-blue-light/70 dark:bg-fco-blue/15 text-fco-blue"
                  : "surface-inset text-soft"
              }`}
              aria-hidden="true"
            >
              {iconEl || <Check size={15} />}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-bold text-strong truncate">
                  {item.menuName}
                </span>
                {item.moduleKey ? (
                  <code className="text-[11px] px-1.5 py-0.5 rounded surface-inset text-fco-blue font-mono shrink-0">
                    {item.moduleKey}
                  </code>
                ) : (
                  <span className="text-[11px] px-1.5 py-0.5 rounded surface-inset text-soft shrink-0">
                    {item.scopeLabel}
                  </span>
                )}
              </div>
              {!item.enabled && (
                <p className="m-0 mt-0.5 text-xs text-soft line-clamp-1">
                  Tidak ditampilkan untuk peran ini — aktifkan saklar untuk memberi akses.
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!isLockedRow && item.enabled && (
              <button
                type="button"
                onClick={() => setFullMenuAccess(item.menuId)}
                className="text-[11px] font-semibold px-2 py-1 rounded border border-fco-border dark:border-slate-700 surface-inset text-strong hover:border-fco-blue/50 cursor-pointer transition-colors"
                title="Centang semua aksi yang didukung modul ini"
              >
                Penuh
              </button>
            )}
            <button
              type="button"
              role="switch"
              aria-checked={item.enabled}
              aria-label={`Akses menu ${item.menuName}`}
              disabled={isLockedRow || saving}
              onClick={() => toggleMenuEnabled(item.menuId)}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border-0 transition-colors ${
                item.enabled
                  ? isLockedRow
                    ? "bg-purple-600/80"
                    : "bg-fco-blue"
                  : "bg-slate-300 dark:bg-slate-700"
              } ${
                isLockedRow || saving
                  ? "cursor-not-allowed opacity-75"
                  : "cursor-pointer"
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                  item.enabled ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>
        </div>

        {item.enabled && (
          <div className="mt-3 pt-2.5 border-t border-fco-border/70 dark:border-fco-border-dark/70 space-y-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/30">
                <Check size={12} aria-hidden="true" />
                <span>Lihat</span>
              </span>

              {CAPABILITY_META.map((cap) => {
                const supported = item.capabilities[cap.capField] !== null;
                const active = item[cap.key];
                return (
                  <button
                    key={cap.key}
                    type="button"
                    disabled={isLockedRow || saving}
                    onClick={() => toggleCapability(item.menuId, cap.key)}
                    title={
                      item.capabilities[cap.capField] ||
                      "Tidak dipakai di antarmuka modul ini (opsional)"
                    }
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                      active
                        ? cap.activeCls
                        : "surface-inset border-fco-border dark:border-slate-700 text-soft hover:text-strong"
                    } ${!supported ? "opacity-60" : ""} ${
                      isLockedRow || saving
                        ? "cursor-default"
                        : "cursor-pointer"
                    }`}
                  >
                    {active && <Check size={12} aria-hidden="true" />}
                    <span>{cap.label}</span>
                    {!supported && (
                      <span className="text-[9.5px] opacity-75">(ops)</span>
                    )}
                  </button>
                );
              })}
            </div>

            {capabilityHints.length > 0 && (
              <p className="m-0 text-[11.5px] text-soft leading-relaxed">
                {capabilityHints.join(" · ")}
              </p>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Compact Top Action & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <div className="flex items-center gap-2.5 flex-1 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg border border-fco-border dark:border-slate-700 surface-card hover:surface-page text-xs font-semibold text-strong cursor-pointer transition-colors shrink-0"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Kembali</span>
          </button>

          <div className="relative flex-1 min-w-[180px] max-w-md">
            <Search
              size={15}
              className="text-soft absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari menu atau kode modul (mis. ships, fleet)..."
              className="w-full h-10 border border-[#d9dee8] dark:border-[#2a3753] bg-white dark:bg-[#0f1729] rounded-lg pl-9 pr-3 text-xs font-medium text-strong placeholder:text-soft focus:outline-none focus:border-fco-blue"
            />
          </div>
        </div>

        {!isSuperAdmin && (
          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <button
              type="button"
              disabled={syncingCatalog}
              onClick={handleSyncCatalog}
              className="inline-flex items-center gap-1.5 h-10 px-3 rounded-lg border border-fco-border dark:border-slate-700 surface-card hover:surface-page text-xs font-semibold text-strong cursor-pointer transition-colors disabled:opacity-60"
              title="Tambahkan menu portal bawaan ke database bila belum lengkap"
            >
              <RefreshCw
                size={14}
                className={syncingCatalog ? "animate-spin" : ""}
                aria-hidden="true"
              />
              <span>
                {syncingCatalog ? "Menyinkronkan..." : "Sinkronkan Katalog"}
              </span>
            </button>
            <button
              type="button"
              disabled={
                saving || pendingChangeCount === 0 || profile.roleId === null
              }
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg border-0 bg-fco-blue hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <LoadingButtonContent loading={saving}>
                <Save size={14} aria-hidden="true" />
                <span>
                  {pendingChangeCount > 0
                    ? `Simpan (${pendingChangeCount} perubahan)`
                    : "Tersimpan"}
                </span>
              </LoadingButtonContent>
            </button>
          </div>
        )}
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 p-3 px-4 rounded-lg bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 text-xs font-semibold border border-red-200 dark:border-red-500/20"
        >
          <AlertCircle size={15} className="shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Split Workspace: Left Controls + Right Sticky Live Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-7 space-y-3.5">

          {!isSuperAdmin && recommendedItems.length === 0 && (
            <div className="p-4 rounded-xl bg-amber-50/70 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between gap-3 flex-wrap">
              <span>
                Menu khusus untuk portal <strong>{profile.roleLabel}</strong>{" "}
                belum tersedia di database menu. Klik{" "}
                <strong>Sinkronkan Katalog</strong> untuk memuat daftar menu
                bawaan portal ini.
              </span>
              <button
                type="button"
                disabled={syncingCatalog}
                onClick={handleSyncCatalog}
                className="px-3 py-1.5 rounded-md bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold border-0 cursor-pointer shrink-0"
              >
                Muat Menu Portal
              </button>
            </div>
          )}

          {visibleRecommended.length > 0 && (
            <div className="space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-soft px-0.5">
                {isSuperAdmin
                  ? `Menu Sistem Otomatis (${visibleRecommended.length})`
                  : `Menu Utama untuk ${profile.roleLabel} (${visibleRecommended.length})`}
              </div>
              {visibleRecommended.map(renderMenuCard)}
            </div>
          )}

          {!isSuperAdmin && otherItems.length > 0 && (
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowOtherMenus((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-soft hover:text-strong bg-transparent border-0 cursor-pointer p-1"
              >
                {showOtherMenus ? (
                  <ChevronDown size={15} aria-hidden="true" />
                ) : (
                  <ChevronRight size={15} aria-hidden="true" />
                )}
                <span>
                  Menu Portal Lainnya ({visibleOther.length})
                </span>
              </button>

              {(showOtherMenus || q.length > 0) && (
                <div className="mt-2 space-y-2.5">
                  {visibleOther.map(renderMenuCard)}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="xl:col-span-5 xl:sticky xl:top-6">
          <RoleLivePreviewPanel
            roleLabel={profile.roleLabel}
            roleName={profile.roleName}
            canonicalRole={profile.canonicalRole}
            items={draft}
          />
        </div>
      </div>
    </div>
  );
}
