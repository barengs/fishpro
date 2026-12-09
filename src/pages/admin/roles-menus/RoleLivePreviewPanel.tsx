import { useState } from "react";
import {
  Eye,
  LogOut,
  Monitor,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  User,
} from "lucide-react";
import {
  getCanonicalRoleLabel,
  type CanonicalRoleKey,
  type RoleMenuDraftItem,
} from "../../rbac/rbacRegistry";
import { iconMap } from "./menuIcons";

interface RoleLivePreviewPanelProps {
  roleLabel: string;
  roleName: string;
  canonicalRole: CanonicalRoleKey;
  items: readonly RoleMenuDraftItem[];
}

export function RoleLivePreviewPanel({
  roleLabel,
  roleName,
  canonicalRole,
  items,
}: RoleLivePreviewPanelProps) {
  const isSuperAdmin = canonicalRole === "superadmin";
  const activeItems = isSuperAdmin
    ? items
    : items.filter((item) => item.enabled);

  const [selectedMenuId, setSelectedMenuId] = useState<number | null>(null);

  const activeItem =
    activeItems.find((item) => item.menuId === selectedMenuId) ||
    activeItems[0] ||
    null;

  const canCreate = Boolean(
    activeItem &&
      (isSuperAdmin || activeItem.canCreate) &&
      activeItem.capabilities.create !== null,
  );
  const canEdit = Boolean(
    activeItem &&
      (isSuperAdmin || activeItem.canEdit) &&
      activeItem.capabilities.edit !== null,
  );
  const canDelete = Boolean(
    activeItem &&
      (isSuperAdmin || activeItem.canDelete) &&
      activeItem.capabilities.delete !== null,
  );

  const portalSubtitle = getCanonicalRoleLabel(canonicalRole, roleName);

  const hiddenActionLabels: string[] = [];
  if (activeItem) {
    if (activeItem.capabilities.create !== null && !canCreate) {
      hiddenActionLabels.push("Buat");
    }
    if (activeItem.capabilities.edit !== null && !canEdit) {
      hiddenActionLabels.push("Ubah");
    }
    if (activeItem.capabilities.delete !== null && !canDelete) {
      hiddenActionLabels.push("Hapus");
    }
  }

  return (
    <div className="rounded-xl surface-card border border-fco-border dark:border-fco-border-dark overflow-hidden shadow-xs">
      {/* Mockup Window Top Bar */}
      <div className="px-4 py-3 border-b border-fco-border dark:border-fco-border-dark surface-inset flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Monitor
            size={15}
            className="text-fco-blue shrink-0"
            aria-hidden="true"
          />
          <span className="text-xs font-bold text-strong truncate">
            Live Preview Portal · {roleLabel}
          </span>
        </div>
        <span
          className={`text-[11px] font-semibold px-2 py-0.5 rounded whitespace-nowrap ${
            activeItems.length === 0
              ? "bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20"
              : isSuperAdmin
                ? "bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-500/20"
                : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20"
          }`}
        >
          {isSuperAdmin
            ? `${activeItems.length} menu (Sistem)`
            : `${activeItems.length} menu aktif`}
        </span>
      </div>

      {/* Simulated Shell: Left Sidebar + Right Viewport */}
      <div className="flex flex-col sm:flex-row min-h-[370px] bg-[#F6F7F9] dark:bg-[#0A101D]">
        {/* Mini Sidebar */}
        <aside
          className="sm:w-48 shrink-0 bg-white dark:bg-[#0f1729] border-b sm:border-b-0 sm:border-r border-[#E5E7EB] dark:border-[#1f2a42] p-3 flex flex-col justify-between gap-4"
          aria-label="Preview Sidebar Peran"
        >
          <div>
            <div className="px-2 pb-2.5 mb-2 border-b border-[#F1F5F9] dark:border-slate-800">
              <div className="text-xs font-extrabold tracking-tight text-fco-blue">
                FISHPRO
              </div>
              <div className="text-[10.5px] text-soft truncate">
                {portalSubtitle}
              </div>
            </div>

            <div className="px-2 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-soft">
              Menu Utama
            </div>

            {activeItems.length === 0 ? (
              <div className="mx-1 px-2.5 py-2.5 rounded-lg border border-dashed border-[#D9DEE8] dark:border-slate-700 text-[11px] text-soft text-center leading-snug">
                Menu kosong
              </div>
            ) : (
              <div className="space-y-0.5 max-h-56 overflow-y-auto pr-0.5">
                {activeItems.map((item) => {
                  const isActive = activeItem?.menuId === item.menuId;
                  const iconEl = item.icon ? iconMap[item.icon] : null;
                  return (
                    <button
                      key={item.menuId}
                      type="button"
                      onClick={() => setSelectedMenuId(item.menuId)}
                      className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-left text-xs transition-colors border-0 cursor-pointer ${
                        isActive
                          ? "bg-[#F1F5F9] dark:bg-slate-800 text-strong font-semibold"
                          : "bg-transparent text-soft hover:bg-[#F1F5F9]/70 dark:hover:bg-slate-800/50 hover:text-strong font-medium"
                      }`}
                    >
                      <span className="shrink-0 opacity-80 flex items-center">
                        {iconEl || (
                          <span className="w-1.5 h-1.5 rounded-full bg-current" />
                        )}
                      </span>
                      <span className="truncate">{item.menuName}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-[#F1F5F9] dark:border-slate-800">
            <div className="px-2 mb-1 text-[10px] font-semibold uppercase tracking-wider text-soft">
              Akun
            </div>
            <div className="flex items-center justify-between px-2 py-1.5 rounded-md text-xs text-soft bg-[#F8FAFC] dark:bg-slate-800/40">
              <span className="flex items-center gap-1.5 truncate">
                <User size={13} className="shrink-0" aria-hidden="true" />
                <span className="truncate">Akun Saya</span>
              </span>
              <span className="text-[9.5px] px-1 py-0.5 rounded bg-slate-200/70 dark:bg-slate-700 text-slate-600 dark:text-slate-300 shrink-0">
                Tetap
              </span>
            </div>
          </div>
        </aside>

        {/* Mini Main Viewport */}
        <div className="flex-1 min-w-0 p-3.5 sm:p-4 flex flex-col justify-between">
          {!activeItem ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-6 px-3">
              <div className="w-11 h-11 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 flex items-center justify-center mb-3">
                <ShieldAlert size={22} aria-hidden="true" />
              </div>
              <div className="text-sm font-bold text-strong">
                Hak Akses Menu Belum Diatur
              </div>
              <p className="m-0 mt-1 text-xs text-soft max-w-[260px] leading-relaxed">
                Akun <strong>{roleLabel}</strong> akan melihat layar ini saat
                login karena seluruh menu dinonaktifkan.
              </p>
              <div className="mt-4 flex items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-fco-border dark:border-slate-700 surface-card text-[11px] font-semibold text-strong">
                  <User size={12} aria-hidden="true" />
                  Buka Profil
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-fco-blue text-white text-[11px] font-semibold">
                  <LogOut size={12} aria-hidden="true" />
                  Keluar
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Simulated Page Header */}
              <div className="flex items-start justify-between gap-2 flex-wrap">
                <div className="min-w-0">
                  <div className="text-[10.5px] text-soft">
                    {portalSubtitle} &rsaquo; {activeItem.menuName}
                  </div>
                  <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                    <h4 className="m-0 text-sm font-bold text-strong truncate">
                      {activeItem.menuName}
                    </h4>
                    {activeItem.moduleKey && (
                      <code className="text-[10px] px-1.5 py-0.5 rounded surface-card border border-fco-border dark:border-slate-700 text-fco-blue font-mono">
                        {activeItem.moduleKey}
                      </code>
                    )}
                  </div>
                </div>
              </div>

              {/* Simulated PageToolbar */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#D9DEE8] dark:border-[#2a3753] bg-white dark:bg-[#0f1729] text-[11px] text-soft flex-1 max-w-[170px]">
                  <Search size={12} aria-hidden="true" />
                  <span className="truncate">Cari data...</span>
                </div>

                {canCreate && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-fco-blue text-white text-[11px] font-semibold whitespace-nowrap shrink-0">
                    <Plus size={12} aria-hidden="true" />
                    <span>Tambah</span>
                  </span>
                )}
              </div>

              {/* Simulated Table Rows */}
              <div className="rounded-lg border border-[#E5E7EB] dark:border-[#1f2a42] bg-white dark:bg-[#0f1729] overflow-hidden">
                <div className="flex items-center justify-between px-3 py-2 bg-fco-blue text-white text-[11px] font-semibold">
                  <span>Data {activeItem.menuName}</span>
                  <span>Aksi</span>
                </div>
                {[1, 2].map((idx) => (
                  <div
                    key={idx}
                    className={`flex items-center justify-between px-3 py-2.5 text-xs ${
                      idx > 1
                        ? "border-t border-[#F1F5F9] dark:border-slate-800"
                        : ""
                    }`}
                  >
                    <div className="space-y-1 min-w-0 pr-3">
                      <div className="h-2.5 w-24 rounded bg-slate-200 dark:bg-slate-700" />
                      <div className="h-2 w-16 rounded bg-slate-100 dark:bg-slate-800" />
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <span
                        title="Lihat Detail"
                        className="w-6 h-6 rounded bg-blue-600 text-white flex items-center justify-center"
                      >
                        <Eye size={12} aria-hidden="true" />
                      </span>
                      {canEdit && (
                        <span
                          title="Ubah Data"
                          className="w-6 h-6 rounded bg-amber-500 text-white flex items-center justify-center"
                        >
                          <Pencil size={11} aria-hidden="true" />
                        </span>
                      )}
                      {canDelete && (
                        <span
                          title="Hapus Data"
                          className="w-6 h-6 rounded bg-rose-600 text-white flex items-center justify-center"
                        >
                          <Trash2 size={11} aria-hidden="true" />
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Contextual Capability Reflection */}
              <div className="p-2.5 rounded-lg surface-card border border-fco-border dark:border-fco-border-dark text-[11px] text-soft space-y-1">
                <div>
                  <strong className="text-strong">Tampil:</strong>{" "}
                  {[
                    "Lihat",
                    canCreate ? "Tambah" : null,
                    canEdit ? "Ubah" : null,
                    canDelete ? "Hapus" : null,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                </div>
                {hiddenActionLabels.length > 0 && (
                  <div className="text-amber-700 dark:text-amber-300">
                    <strong>Disembunyikan:</strong> {hiddenActionLabels.join(", ")}
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="mt-3 pt-2 border-t border-[#E5E7EB] dark:border-slate-800 text-[10.5px] text-soft">
            Klik menu di sidebar preview untuk menguji halaman lain.
          </div>
        </div>
      </div>
    </div>
  );
}
