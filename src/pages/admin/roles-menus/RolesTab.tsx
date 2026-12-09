import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import {
  DataTable,
  type Column,
  CrudActions,
  AlertBanner,
  TextField,
  TextareaField,
  RoleAvatar,
  RoleBadge,
} from "../../../components/ui";
import { CrudModal, ConfirmDeleteModal, DetailModal } from "../../../components/modals";
import { useCrudModal, useConfirmDelete, useDetailModal } from "../../../hooks";
import { PageToolbar } from "../../../components/layout";
import { roleSchema } from "../../../utils/schemas";
import { AccessSourceBadge, PermissionChips } from "./RoleAccessBadges";
import {
  buildEffectiveRoleAccessProfiles,
  doesRoleNameMatch,
} from "../../rbac/rbacRegistry";
import {
  menusService,
  roleMenusService,
  rolesService,
  type CreateRolePayload,
  type Menu,
  type Role,
  type RoleMenu,
} from "../../../services/admin";

export function RolesTab() {
  const [, setSearchParams] = useSearchParams();
  const [roles, setRoles] = useState<Role[]>([]);
  const [menus, setMenus] = useState<Menu[]>([]);
  const [roleMenus, setRoleMenus] = useState<RoleMenu[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const {
    target: deleteTarget,
    open: isDeleteOpen,
    requestDelete,
    cancelDelete,
  } = useConfirmDelete<{ id: number; name: string }>();
  const {
    selected: selectedRole,
    open: isDetailOpen,
    openDetail,
    closeDetail,
  } = useDetailModal<Role>();

  const roleModal = useCrudModal();
  const [rForm, setRForm] = useState<CreateRolePayload>({
    name: "",
    description: "",
  });
  const [editingRoleId, setEditingRoleId] = useState<number | null>(null);

  const fetchRoles = async (query?: string) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [data, mData, rmData] = await Promise.all([
        rolesService.getAll(query),
        menusService.getAll().catch(() => [] as Menu[]),
        roleMenusService.getAll().catch(() => [] as RoleMenu[]),
      ]);
      setRoles(data);
      setMenus(mData);
      setRoleMenus(rmData);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal memuat peran");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchRoles(search);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const accessProfiles = useMemo(
    () => buildEffectiveRoleAccessProfiles({ roles, menus, roleMenus }),
    [roles, menus, roleMenus],
  );

  const getRoleAccessProfile = (roleName: string) =>
    accessProfiles.find((p) => doesRoleNameMatch(p.roleName, roleName));

  const selectedRoleProfile = selectedRole
    ? getRoleAccessProfile(selectedRole.name)
    : undefined;

  const handleRoleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = roleSchema.safeParse(rForm);
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message || "Nama peran belum valid.");
      return;
    }
    setSubmitting(true);
    try {
      const payload: CreateRolePayload = {
        name: rForm.name.trim(),
        description: rForm.description?.trim() || "",
        ...(rForm.permissions_ids && rForm.permissions_ids.length > 0
          ? { permissions_ids: rForm.permissions_ids }
          : {}),
      };

      if (editingRoleId) {
        await rolesService.update(editingRoleId, payload);
        setToastMsg(`Peran "${rForm.name}" berhasil diperbarui.`);
      } else {
        await rolesService.create(payload);
        setToastMsg(`Peran baru "${rForm.name}" berhasil dibuat.`);
      }
      setTimeout(() => setToastMsg(null), 3000);
      roleModal.closeModal();
      fetchRoles(search);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal menyimpan peran");
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const targetId = deleteTarget.id;
    try {
      await rolesService.delete(targetId);
      setRoles((prev) => prev.filter((r) => r.id !== targetId));
      setToastMsg(`Peran "${deleteTarget.name}" berhasil dihapus.`);
      setTimeout(() => setToastMsg(null), 3000);
      cancelDelete();
      fetchRoles(search);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal menghapus peran");
    } finally {
      setDeleting(false);
    }
  };

  const roleCols: Column<Role>[] = [
    {
      key: "name",
      header: "Nama Peran",
      flex: 1.5,
      minWidth: 140,
      render: (r) => {
        const profile = getRoleAccessProfile(r.name);
        const activeCount = profile
          ? profile.entries.filter((e) => e.canView).length
          : 0;
        return (
          <div className="flex items-center gap-2.5 min-w-0">
            <RoleAvatar role={r.name} size="sm" decorative />
            <div className="min-w-0">
              <span className="text-sm font-bold text-strong tracking-tight truncate block">
                {profile?.roleLabel || r.name}
              </span>
              <div className="sm:hidden text-2xs text-soft mt-0.5 line-clamp-1">
                {profile
                  ? `${activeCount} akses aktif`
                  : r.description || "Akses terbatas"}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      key: "desc",
      header: "Deskripsi",
      flex: 2.5,
      minWidth: 180,
      hideOnMobile: true,
      render: (r) => (
        <span className="text-sm text-soft line-clamp-1">
          {r.description || "—"}
        </span>
      ),
    },
    {
      key: "scope",
      header: "Cakupan Akses",
      flex: 2,
      minWidth: 170,
      hideOnMobile: true,
      render: (r) => {
        const profile = getRoleAccessProfile(r.name);
        if (!profile) {
          return <span className="text-xs text-soft">—</span>;
        }
        const activeCount = profile.entries.filter((e) => e.canView).length;
        return (
          <div>
            <div className="text-xs font-bold text-strong tabular-nums">
              {profile.canonicalRole === "superadmin"
                ? `${activeCount} akses sistem`
                : activeCount > 0
                  ? `${activeCount} menu diizinkan`
                  : "Kosong (0 menu)"}
            </div>
            <div className="text-[11px] text-soft line-clamp-1">
              {profile.summaryModeLabel}
            </div>
          </div>
        );
      },
    },
    {
      key: "perms",
      header: "Tingkat Akses",
      flex: 1.6,
      minWidth: 160,
      align: "center",
      hideOnMobile: true,
      render: (r) => {
        const norm = r.name.toLowerCase();
        const roleLabels: Record<string, string> = {
          superadmin: "Akses Penuh",
          admin: "Staf Lapangan",
          regulator: "Pengawasan",
          owner: "Pemilik",
          captain: "Nahkoda",
        };
        const customLabel = roleLabels[norm] ?? "Terbatas";

        return (
          <RoleBadge
            role={r.name}
            label={customLabel}
            size="md"
            variant="solid"
            fixedWidth
          />
        );
      },
    },
    {
      key: "aksi",
      header: "Aksi",
      align: "right",
      render: (r) => (
        <CrudActions
          onDetail={() => openDetail(r)}
          onEdit={() => {
            setEditingRoleId(r.id);
            const existingPerms =
              r.permissions?.map((p) => (typeof p === "number" ? p : p.id)) ||
              r.permissions_ids ||
              [];
            setRForm({
              name: r.name,
              description: r.description || "",
              permissions_ids: existingPerms,
            });
            roleModal.openModal();
          }}
          onDelete={() => requestDelete({ id: r.id, name: r.name })}
        />
      ),
    },
  ];

  return (
    <div>
      <PageToolbar
        searchPlaceholder="Cari nama peran..."
        searchValue={search}
        onSearchChange={setSearch}
        addLabel="Tambah Peran"
        onAdd={() => {
          setEditingRoleId(null);
          setRForm({ name: "", description: "" });
          roleModal.openModal();
        }}
      />

      <AlertBanner
        variant="success"
        message={toastMsg || ""}
        onDismiss={() => setToastMsg(null)}
      />
      <AlertBanner
        variant="error"
        message={errorMsg || ""}
        onDismiss={() => setErrorMsg(null)}
      />

      <DataTable
        columns={roleCols}
        rows={roles}
        rowKey={(r) => String(r.id)}
        loading={loading}
        emptyText="Belum ada peran pengguna yang terdaftar."
        onRowClick={openDetail}
      />

      <DetailModal
        open={isDetailOpen}
        title={selectedRole?.name || "Detail Peran Pengguna"}
        subtitle="Definisi master peran, deskripsi wewenang, dan daftar halaman/modul yang dapat diakses."
        badge={
          selectedRole ? (
            (() => {
              const norm = selectedRole.name.toLowerCase();
              const roleLabels: Record<string, string> = {
                superadmin: "Akses Penuh",
                admin: "Staf Lapangan",
                regulator: "Pengawasan",
                owner: "Pemilik Kapal",
                captain: "Nahkoda",
              };
              const customLabel = roleLabels[norm] ?? "Terbatas";

              return (
                <RoleBadge
                  role={selectedRole.name}
                  label={customLabel}
                  variant="solid"
                  fixedWidth
                />
              );
            })()
          ) : undefined
        }
        onClose={closeDetail}
        actions={
          selectedRole ? (
            <button
              type="button"
              onClick={() => {
                const targetRoleName = selectedRole.name;
                closeDetail();
                setSearchParams(
                  { tab: "role-menus", role: targetRoleName },
                  { replace: true },
                );
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-fco-blue hover:bg-blue-700 text-white text-xs font-semibold border-0 cursor-pointer transition-colors"
            >
              <span>Kelola di Hak Akses Menu</span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          ) : undefined
        }
        fields={[
          {
            label: "Nama Peran (Role Key)",
            value: (
              <span className="font-mono font-bold text-strong">
                {selectedRole?.name}
              </span>
            ),
          },
          {
            label: "Mode Hak Akses",
            value: selectedRoleProfile?.summaryModeLabel || "Terbatas",
          },
          {
            label: "Deskripsi Wewenang",
            value:
              selectedRole?.description ||
              selectedRoleProfile?.description ||
              "Tidak ada deskripsi wewenang peran.",
            fullWidth: true,
          },
          {
            label: `Halaman & Modul yang Dapat Diakses (${
              selectedRoleProfile
                ? selectedRoleProfile.entries.filter((e) => e.canView).length
                : 0
            })`,
            fullWidth: true,
            value: selectedRoleProfile ? (
              <div className="space-y-2.5 mt-1 font-normal">
                <p className="m-0 text-xs text-soft leading-relaxed">
                  {selectedRoleProfile.summaryHint}
                </p>

                {selectedRoleProfile.entries.length > 0 ? (
                  <div className="max-h-64 overflow-y-auto rounded-lg border border-fco-border dark:border-fco-border-dark divide-y divide-fco-border dark:divide-fco-border-dark surface-page">
                    {selectedRoleProfile.entries.map((entry) => (
                      <div
                        key={entry.key}
                        className="p-2.5 px-3 flex flex-col gap-1.5"
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                            <span className="text-xs font-bold text-strong">
                              {entry.menuName}
                            </span>
                            {entry.moduleKey && (
                              <code className="text-[10.5px] px-1.5 py-0.5 rounded surface-inset text-fco-blue font-mono">
                                {entry.moduleKey}
                              </code>
                            )}
                          </div>
                          <AccessSourceBadge source={entry.source} compact />
                        </div>
                        <PermissionChips
                          canView={entry.canView}
                          canCreate={entry.canCreate}
                          canEdit={entry.canEdit}
                          canDelete={entry.canDelete}
                          compact
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-3 rounded-lg surface-inset text-xs text-soft">
                    Belum ada modul atau halaman yang ditetapkan untuk peran ini.
                  </div>
                )}
              </div>
            ) : (
              "—"
            ),
          },
        ]}
      />

      <CrudModal
        open={roleModal.open}
        title={editingRoleId ? "Ubah Nama Peran" : "Buat Peran Baru"}
        subtitle="Kelola nama peran pengguna dan deskripsinya."
        onClose={roleModal.closeModal}
        onSubmit={handleRoleSubmit}
        loading={submitting}
        submitLabel={editingRoleId ? "Perbarui Peran" : "Simpan Peran"}
      >
        <TextField
          label="Nama Peran"
          id="rl-name"
          required
          disabled={submitting}
          value={rForm.name}
          onChange={(e) => setRForm({ ...rForm, name: e.target.value })}
          placeholder="Contoh: surveyor_kkp atau staf_pelabuhan"
        />
        <TextareaField
          label="Deskripsi Peran"
          id="rl-desc"
          optional
          disabled={submitting}
          value={rForm.description || ""}
          onChange={(e) => setRForm({ ...rForm, description: e.target.value })}
          placeholder="Penjelasan wewenang dan tanggung jawab peran..."
        />
      </CrudModal>

      <ConfirmDeleteModal
        open={isDeleteOpen}
        title="Hapus Peran Pengguna"
        itemName={deleteTarget?.name}
        message="Apakah Anda yakin ingin menghapus peran ini? Seluruh izin akses dan penugasan peran pada pengguna akan dicabut."
        loading={deleting}
        onClose={cancelDelete}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
