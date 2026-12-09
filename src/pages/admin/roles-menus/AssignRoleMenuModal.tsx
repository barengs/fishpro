import { useMemo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Eye,
  Info,
  Pencil,
  PlusCircle,
  Trash2,
} from "lucide-react";
import { CrudModal } from "../../../components/modals";
import { SelectField } from "../../../components/ui";
import {
  type AssignMenuPayload,
  type Menu,
  type Role,
  type RoleMenu,
} from "../../../services/admin";
import {
  deduplicateMenusForSelector,
  describeMenuCapabilities,
  formatMenuSelectorLabel,
  getCanonicalRoleLabel,
  normalizeCanonicalRoleKey,
  resolveRbacModuleKey,
} from "../../rbac/rbacRegistry";

interface AssignRoleMenuModalProps {
  open: boolean;
  roles: Role[];
  menus: Menu[];
  existingRoleMenus?: RoleMenu[];
  initialRole?: number;
  initialMenu?: number;
  onClose: () => void;
  onSubmit: (payload: AssignMenuPayload) => Promise<void>;
}

function findMatchingRoleMenu(
  existingRoleMenus: readonly RoleMenu[],
  roles: readonly Role[],
  menus: readonly Menu[],
  roleId: number,
  menuId: number,
): RoleMenu | undefined {
  const role = roles.find((r) => r.id === roleId);
  const menu = menus.find((m) => m.id === menuId);
  if (!role || !menu) return undefined;

  const targetRole = role.name.trim().toLowerCase();
  const targetMenu = menu.name.trim().toLowerCase();
  const targetModuleKey = menu.url ? resolveRbacModuleKey(menu.url) : null;

  return existingRoleMenus.find((rm) => {
    if (rm.role.trim().toLowerCase() !== targetRole) return false;
    if (rm.menu.trim().toLowerCase() === targetMenu) return true;
    if (!targetModuleKey) return false;
    const rmMenuObj = menus.find(
      (m) => m.name.trim().toLowerCase() === rm.menu.trim().toLowerCase(),
    );
    return rmMenuObj?.url
      ? resolveRbacModuleKey(rmMenuObj.url) === targetModuleKey
      : false;
  });
}

function buildInitialPermissions(existing?: RoleMenu) {
  if (existing) {
    return {
      can_view: Boolean(existing.can_view),
      can_create: Boolean(existing.can_create),
      can_edit: Boolean(existing.can_edit),
      can_delete: Boolean(existing.can_delete),
    };
  }
  return {
    can_view: true,
    can_create: false,
    can_edit: false,
    can_delete: false,
  };
}

function AssignRoleMenuForm({
  roles,
  menus,
  existingRoleMenus = [],
  initialRole = 0,
  initialMenu = 0,
  onClose,
  onSubmit,
}: Omit<AssignRoleMenuModalProps, "open">) {
  const menuOptions = useMemo(() => {
    const deduped = deduplicateMenusForSelector(menus);
    if (!initialMenu || deduped.some((opt) => opt.menu.id === initialMenu)) {
      return deduped;
    }
    const targetMenu = menus.find((m) => m.id === initialMenu);
    if (!targetMenu) return deduped;
    return [
      {
        menu: targetMenu,
        label: formatMenuSelectorLabel(targetMenu),
        moduleKey: targetMenu.url ? resolveRbacModuleKey(targetMenu.url) : null,
        dedupeKey: `explicit:${targetMenu.id}`,
      },
      ...deduped,
    ];
  }, [menus, initialMenu]);

  const defaultRoleId = initialRole || (roles.length > 0 ? roles[0].id : 0);
  const defaultMenuId =
    initialMenu || (menuOptions.length > 0 ? menuOptions[0].menu.id : 0);

  const [form, setForm] = useState<AssignMenuPayload>(() => {
    const matched = findMatchingRoleMenu(
      existingRoleMenus,
      roles,
      menus,
      defaultRoleId,
      defaultMenuId,
    );
    return {
      role_id: defaultRoleId,
      menu_id: defaultMenuId,
      permissions: buildInitialPermissions(matched),
    };
  });
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const selectedRole = roles.find((r) => r.id === form.role_id) || null;
  const selectedMenu = menus.find((m) => m.id === form.menu_id) || null;
  const matchedExisting = useMemo(
    () =>
      findMatchingRoleMenu(
        existingRoleMenus,
        roles,
        menus,
        form.role_id,
        form.menu_id,
      ),
    [existingRoleMenus, roles, menus, form.role_id, form.menu_id],
  );

  const capabilitySummary = useMemo(
    () =>
      selectedMenu
        ? describeMenuCapabilities(selectedMenu)
        : null,
    [selectedMenu],
  );

  const handleRoleOrMenuChange = (nextRoleId: number, nextMenuId: number) => {
    const matched = findMatchingRoleMenu(
      existingRoleMenus,
      roles,
      menus,
      nextRoleId,
      nextMenuId,
    );
    setForm({
      role_id: nextRoleId,
      menu_id: nextMenuId,
      permissions: buildInitialPermissions(matched),
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.role_id) {
      setErrorMsg("Harap pilih peran terlebih dahulu.");
      return;
    }
    if (!form.menu_id) {
      setErrorMsg("Harap pilih modul/menu terlebih dahulu.");
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await onSubmit(form);
      onClose();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal menetapkan menu ke peran.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const permissionItems = [
    {
      key: "can_view" as const,
      label: "Melihat (View)",
      desc:
        capabilitySummary?.capabilities.view ||
        "Akses membaca & membuka halaman",
      supported: true,
      Icon: Eye,
    },
    {
      key: "can_create" as const,
      label: "Membuat (Create)",
      desc:
        capabilitySummary?.capabilities.create ||
        "Tidak dipakai di antarmuka modul ini",
      supported: capabilitySummary ? capabilitySummary.capabilities.create !== null : true,
      Icon: PlusCircle,
    },
    {
      key: "can_edit" as const,
      label: "Mengubah (Edit)",
      desc:
        capabilitySummary?.capabilities.edit ||
        "Tidak dipakai di antarmuka modul ini",
      supported: capabilitySummary ? capabilitySummary.capabilities.edit !== null : true,
      Icon: Pencil,
    },
    {
      key: "can_delete" as const,
      label: "Menghapus (Delete)",
      desc:
        capabilitySummary?.capabilities.delete ||
        "Tidak dipakai di antarmuka modul ini",
      supported: capabilitySummary ? capabilitySummary.capabilities.delete !== null : true,
      Icon: Trash2,
    },
  ];

  const activeCapabilities = permissionItems
    .filter((item) => Boolean(form.permissions?.[item.key]))
    .map((item) => `${item.label.split(" ")[0]} (${item.desc.toLowerCase()})`);

  return (
    <CrudModal
      open
      title="Tetapkan Menu ke Peran"
      subtitle="Pilih peran dan modul, lalu tentukan aksi apa saja yang diizinkan."
      onClose={onClose}
      onSubmit={handleSubmit}
      loading={submitting}
      submitLabel="Tetapkan Menu"
    >
      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 p-3 px-4 rounded-lg bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 text-xs font-semibold mb-3 border border-red-200 dark:border-red-500/20"
        >
          <AlertCircle size={15} className="shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {menus.length === 0 && (
        <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 text-amber-900 dark:text-amber-200 text-xs flex items-center gap-2.5 mb-3">
          <AlertTriangle
            size={16}
            className="text-amber-600 dark:text-amber-400 shrink-0"
            aria-hidden="true"
          />
          <span className="leading-relaxed">
            Database menu masih kosong. Tambahkan menu di tab{" "}
            <strong>Menu Navigasi</strong> terlebih dahulu.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-4">
        <SelectField
          label="Pilih Peran"
          id="as-role"
          required
          searchable
          searchPlaceholder="Cari nama peran..."
          disabled={submitting || roles.length === 0}
          value={form.role_id}
          onChange={(e) =>
            handleRoleOrMenuChange(Number(e.target.value), form.menu_id)
          }
          options={[
            { value: "", label: "— Pilih Peran —" },
            ...roles.map((r) => {
              const label = getCanonicalRoleLabel(
                normalizeCanonicalRoleKey(r.name),
                r.name,
              );
              return {
                value: r.id,
                label:
                  label.toLowerCase() !== r.name.toLowerCase()
                    ? `${label} (${r.name})`
                    : label,
              };
            }),
          ]}
        />

        <SelectField
          label="Pilih Modul / Menu"
          id="as-menu"
          required
          searchable
          searchPlaceholder="Cari modul (mis. ships, scales)..."
          disabled={submitting || menuOptions.length === 0}
          value={form.menu_id}
          onChange={(e) =>
            handleRoleOrMenuChange(form.role_id, Number(e.target.value))
          }
          options={[
            {
              value: "",
              label:
                menuOptions.length === 0
                  ? "— Modul Belum Tersedia —"
                  : "— Pilih Modul / Menu —",
            },
            ...menuOptions.map((opt) => ({
              value: opt.menu.id,
              label: opt.label,
            })),
          ]}
        />
      </div>

      {selectedRole &&
        normalizeCanonicalRoleKey(selectedRole.name) === "superadmin" && (
          <div className="mb-3.5 p-2.5 px-3 rounded-lg bg-purple-500/10 border border-purple-500/25 text-xs text-purple-900 dark:text-purple-200 flex items-start gap-2">
            <Info
              size={15}
              className="text-purple-600 dark:text-purple-400 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>
              Peran <strong>Super Admin</strong> otomatis memiliki kendali penuh
              oleh sistem terhadap seluruh menu & halaman tanpa perlu aturan
              manual di sini.
            </span>
          </div>
        )}

      {matchedExisting && (
        <div className="mb-3.5 p-2.5 px-3 rounded-lg bg-fco-blue-light/50 dark:bg-fco-blue/10 border border-fco-blue/20 text-xs text-strong flex items-start gap-2">
          <Info
            size={15}
            className="text-fco-blue shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <span>
            Izin yang sudah tersimpan untuk peran{" "}
            <strong>{selectedRole?.name}</strong> pada modul{" "}
            <strong>{capabilitySummary?.moduleLabel || selectedMenu?.name}</strong>{" "}
            sudah dimuat. Ubah centang lalu simpan untuk memperbarui.
          </span>
        </div>
      )}

      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-sm font-semibold text-strong">
            Kemampuan pada Modul Ini
          </label>
          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() =>
                setForm({
                  ...form,
                  permissions: {
                    can_view: true,
                    can_create: true,
                    can_edit: true,
                    can_delete: true,
                  },
                })
              }
              className="font-semibold text-fco-blue hover:underline bg-transparent border-none cursor-pointer p-0"
            >
              Pilih Semua
            </button>
            <span className="text-soft">·</span>
            <button
              type="button"
              onClick={() =>
                setForm({
                  ...form,
                  permissions: {
                    can_view: true,
                    can_create: false,
                    can_edit: false,
                    can_delete: false,
                  },
                })
              }
              className="font-medium text-soft hover:text-strong bg-transparent border-none cursor-pointer p-0"
            >
              Hanya Lihat
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {permissionItems.map((item) => {
            const checked = Boolean(form.permissions?.[item.key]);
            return (
              <label
                key={item.key}
                className={`flex items-start gap-3 p-3 rounded-lg border transition-all cursor-pointer ${
                  checked
                    ? "border-fco-blue bg-fco-blue-light/40 dark:bg-fco-blue/10 shadow-2xs"
                    : "border-fco-border dark:border-fco-border-dark surface-card hover:surface-page"
                } ${!item.supported ? "opacity-75" : ""}`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      permissions: {
                        ...form.permissions,
                        [item.key]: e.target.checked,
                      },
                    })
                  }
                  className="mt-0.5 w-4 h-4 rounded text-fco-blue accent-fco-blue shrink-0 cursor-pointer"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <item.Icon
                      size={15}
                      className={checked ? "text-fco-blue" : "text-soft"}
                      aria-hidden="true"
                    />
                    <span className="text-sm font-semibold text-strong truncate">
                      {item.label}
                    </span>
                    {!item.supported && (
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded surface-inset text-soft">
                        Opsional
                      </span>
                    )}
                  </div>
                  <p className="m-0 text-xs text-soft mt-1 leading-snug">
                    {item.desc}
                  </p>
                </div>
              </label>
            );
          })}
        </div>

        {selectedRole && selectedMenu && (
          <div className="mt-3.5 p-3 rounded-lg surface-inset border border-fco-border dark:border-fco-border-dark">
            <div className="flex items-center gap-1.5 text-xs font-bold text-strong mb-1">
              <CheckCircle2
                size={14}
                className="text-emerald-600 dark:text-emerald-400 shrink-0"
                aria-hidden="true"
              />
              <span>
                Ringkasan untuk peran {selectedRole.name} pada{" "}
                {capabilitySummary?.moduleLabel || selectedMenu.name} (
                {capabilitySummary?.scopeLabel})
              </span>
            </div>
            {activeCapabilities.length > 0 ? (
              <ul className="m-0 pl-5 text-xs text-soft space-y-0.5 leading-relaxed">
                {activeCapabilities.map((desc) => (
                  <li key={desc}>{desc}</li>
                ))}
              </ul>
            ) : (
              <p className="m-0 text-xs text-soft">
                Peran ini belum memiliki izin aktif pada modul tersebut.
              </p>
            )}
          </div>
        )}
      </div>
    </CrudModal>
  );
}

export function AssignRoleMenuModal(props: AssignRoleMenuModalProps) {
  if (!props.open) return null;

  return (
    <AssignRoleMenuForm
      key={`${props.initialRole ?? 0}-${props.initialMenu ?? 0}-${props.menus.length}`}
      roles={props.roles}
      menus={props.menus}
      existingRoleMenus={props.existingRoleMenus}
      initialRole={props.initialRole}
      initialMenu={props.initialMenu}
      onClose={props.onClose}
      onSubmit={props.onSubmit}
    />
  );
}
