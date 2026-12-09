import { useCallback, useEffect, useState } from "react";
import {
  DataTable,
  type Column,
  CrudActions,
  StatusChip,
  RoleAvatar,
  AlertBanner,
} from "../../../components/ui";
import { ConfirmDeleteModal, DetailModal } from "../../../components/modals";
import { useConfirmDelete, useCrudModal, useDetailModal } from "../../../hooks";
import { PageToolbar } from "../../../components/layout";
import { authService } from "../../../services/auth";
import { AdminUserEditModal } from "./AdminUserEditModal";
import { AdminUserModal, type UserRegisterType } from "./AdminUserModal";
import {
  adminUsersService,
  rolesService,
  type AdminUser,
  type RegisterAdminPayload,
  type RegisterRegulatorPayload,
  type Role,
  type UpdateAdminUserPayload,
} from "../../../services/admin";

export type SystemUserRoleFilter = "superadmin" | "admin" | "regulator";

interface AdminUsersTabProps {
  roleFilter?: SystemUserRoleFilter;
}

const ROLE_COPY: Record<
  SystemUserRoleFilter,
  {
    label: string;
    searchPlaceholder: string;
    addLabel: string;
    emptyText: string;
    defaultRegisterType: UserRegisterType;
  }
> = {
  superadmin: {
    label: "Super Admin",
    searchPlaceholder: "Cari akun Super Admin...",
    addLabel: "Tambah Super Admin",
    emptyText: "Belum ada akun Super Admin yang terdaftar.",
    defaultRegisterType: "superadmin",
  },
  admin: {
    label: "Staf Lapangan",
    searchPlaceholder: "Cari akun Staf Lapangan...",
    addLabel: "Tambah Staf Lapangan",
    emptyText: "Belum ada akun Staf Lapangan yang terdaftar.",
    defaultRegisterType: "staff",
  },
  regulator: {
    label: "Regulator",
    searchPlaceholder: "Cari akun Regulator...",
    addLabel: "Tambah Regulator",
    emptyText: "Belum ada akun Regulator yang terdaftar.",
    defaultRegisterType: "regulator",
  },
};

function resolveAdminUserRole(r: AdminUser): SystemUserRoleFilter {
  const roleStr = (r.role || "").toLowerCase();
  const posStr = (r.admin_profile?.position || "").toLowerCase();
  if (r.is_superuser || roleStr === "superadmin" || posStr.includes("super")) {
    return "superadmin";
  }
  if (roleStr === "regulator") {
    return "regulator";
  }
  return "admin";
}

export function AdminUsersTab({ roleFilter }: AdminUsersTabProps) {
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [deleting, setDeleting] = useState(false);

  const userModal = useCrudModal();
  const detailModal = useDetailModal<AdminUser>();
  const deleteConfirm = useConfirmDelete<AdminUser>();
  const isSuperAdmin = authService.isSuperAdmin();
  const currentUserId = authService.getStoredUser()?.id ?? null;
  const activeCopy = roleFilter ? ROLE_COPY[roleFilter] : null;

  const fetchData = useCallback(
    async (query?: string) => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const [userData, rData] = await Promise.all([
          adminUsersService.getAll(query, roleFilter),
          rolesService.getAll(),
        ]);
        const filtered = roleFilter
          ? userData.filter((u) => resolveAdminUserRole(u) === roleFilter)
          : userData;
        setAdminUsers(filtered);
        setRoles(rData);
      } catch (err: unknown) {
        setErrorMsg(
          err instanceof Error ? err.message : "Gagal memuat daftar pengguna",
        );
      } finally {
        setLoading(false);
      }
    },
    [roleFilter],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchData(search);
    }, 300);
    return () => clearTimeout(timer);
  }, [search, fetchData]);

  const handleUserSubmit = async (
    type: UserRegisterType,
    adminForm: RegisterAdminPayload,
    regulatorForm: RegisterRegulatorPayload,
    roleLabel?: string,
  ) => {
    try {
      if (type === "regulator") {
        if (
          !regulatorForm.username.trim() ||
          !regulatorForm.email ||
          !regulatorForm.password
        )
          return;
        await adminUsersService.registerRegulator(regulatorForm);
        setToastMsg(
          `Pengawas/Regulator "${regulatorForm.full_name}" berhasil didaftarkan.`,
        );
      } else {
        if (!adminForm.username.trim() || !adminForm.password) return;
        await adminUsersService.registerAdmin(adminForm);
        const resolvedLabel =
          roleLabel || (type === "superadmin" ? "Super Admin" : "Staf Lapangan");
        setToastMsg(
          `Akun ${resolvedLabel} "${adminForm.username}" berhasil didaftarkan.`,
        );
      }
      setTimeout(() => setToastMsg(null), 3000);
      fetchData(search);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal mendaftarkan pengguna",
      );
      throw err;
    }
  };

  const handleUpdateUser = async (
    id: number,
    payload: UpdateAdminUserPayload,
  ) => {
    const updated = await adminUsersService.update(id, payload);
    setToastMsg(
      `Akun "${updated.admin_profile?.full_name || updated.username}" berhasil diperbarui.`,
    );
    setTimeout(() => setToastMsg(null), 3500);
    await fetchData(search);
  };

  const handleConfirmDelete = async () => {
    const target = deleteConfirm.target;
    if (!target) return;
    setDeleting(true);
    setErrorMsg(null);
    try {
      await adminUsersService.delete(target.id);
      setToastMsg(
        `Akun "${target.admin_profile?.full_name || target.username}" berhasil dihapus.`,
      );
      setTimeout(() => setToastMsg(null), 3500);
      deleteConfirm.cancelDelete();
      await fetchData(search);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal menghapus akun pengguna",
      );
    } finally {
      setDeleting(false);
    }
  };

  const userCols: Column<AdminUser>[] = [
    {
      key: "user",
      header: "Pengguna / Username",
      flex: 3,
      render: (r) => (
        <div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-sm font-semibold">
              {r.admin_profile?.full_name || r.username}
            </span>
            <span className="sm:hidden">
              <StatusChip
                label={r.is_active ? "Aktif" : "Nonaktif"}
                bg={r.is_active ? undefined : "#EEF1F6"}
                color={r.is_active ? undefined : "#4A5872"}
              />
            </span>
          </div>
          <div className="text-xs text-soft">
            @{r.username} · {r.email || "—"}
          </div>
        </div>
      ),
    },
    {
      key: "role",
      header: "Peran",
      flex: 1.5,
      minWidth: 145,
      render: (r) => {
        const resolvedRole = resolveAdminUserRole(r);
        return (
          <div className="flex items-center gap-2.5 min-w-0">
            <RoleAvatar role={resolvedRole} size="sm" decorative />
            <span className="text-sm font-semibold text-strong truncate">
              {ROLE_COPY[resolvedRole].label}
            </span>
          </div>
        );
      },
    },
    {
      key: "dept",
      header: "Departemen / Posisi",
      flex: 2.2,
      minWidth: 155,
      hideOnMobile: true,
      render: (r) => (
        <div className="min-w-0">
          <div className="text-sm truncate">
            {r.admin_profile?.department || "—"}
          </div>
          <div className="text-xs text-soft line-clamp-1">
            {r.admin_profile?.position || "—"}
          </div>
        </div>
      ),
    },
    {
      key: "phone",
      header: "Telepon",
      flex: 1.3,
      minWidth: 110,
      hideOnMobile: true,
      render: (r) => (
        <span className="text-sm tabular-nums truncate">
          {r.admin_profile?.phone || "—"}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      flex: 0.9,
      minWidth: 96,
      align: "center",
      hideOnMobile: true,
      render: (r) =>
        r.is_active ? (
          <StatusChip label="Aktif" fixedWidth="w-[84px]" />
        ) : (
          <StatusChip label="Nonaktif" fixedWidth="w-[84px]" />
        ),
    },
    {
      key: "actions",
      header: "Aksi",
      flex: 1.2,
      minWidth: 136,
      align: "right",
      render: (r) => {
        const isSelf = currentUserId !== null && r.id === currentUserId;
        return (
          <CrudActions
            onDetail={() => detailModal.openDetail(r)}
            onEdit={isSuperAdmin ? () => setEditingUser(r) : undefined}
            onDelete={
              isSuperAdmin && !isSelf
                ? () => deleteConfirm.requestDelete(r)
                : undefined
            }
          />
        );
      },
    },
  ];

  const selectedDetailUser = detailModal.selected;
  const selectedDetailRole = selectedDetailUser
    ? resolveAdminUserRole(selectedDetailUser)
    : "admin";
  const editingRoleKey = editingUser
    ? resolveAdminUserRole(editingUser)
    : "admin";

  return (
    <div>
      <PageToolbar
        searchPlaceholder={
          activeCopy?.searchPlaceholder || "Cari pengguna sistem..."
        }
        searchValue={search}
        onSearchChange={setSearch}
        addLabel={activeCopy?.addLabel || "Daftarkan Pengguna"}
        onAdd={() => {
          userModal.openModal();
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
        columns={userCols}
        rows={adminUsers}
        rowKey={(r) => String(r.id)}
        loading={loading}
        emptyText={
          activeCopy?.emptyText || "Belum ada akun petugas yang terdaftar."
        }
      />

      <AdminUserModal
        open={userModal.open}
        onClose={userModal.closeModal}
        onSubmit={handleUserSubmit}
        roles={roles}
        lockedRoleType={activeCopy?.defaultRegisterType}
      />

      <AdminUserEditModal
        open={Boolean(editingUser)}
        user={editingUser}
        roleKey={editingRoleKey}
        roleLabel={ROLE_COPY[editingRoleKey].label}
        isSelf={
          Boolean(editingUser) &&
          currentUserId !== null &&
          editingUser?.id === currentUserId
        }
        onClose={() => setEditingUser(null)}
        onSave={handleUpdateUser}
      />

      <DetailModal
        open={detailModal.open}
        onClose={detailModal.closeDetail}
        title={
          selectedDetailUser?.admin_profile?.full_name ||
          selectedDetailUser?.username ||
          "Detail Akun"
        }
        subtitle={
          selectedDetailUser
            ? `@${selectedDetailUser.username} · ${ROLE_COPY[selectedDetailRole].label}`
            : undefined
        }
        badge={
          selectedDetailUser ? (
            <StatusChip
              label={selectedDetailUser.is_active ? "Aktif" : "Nonaktif"}
              size="sm"
            />
          ) : undefined
        }
        actions={
          selectedDetailUser && isSuperAdmin ? (
            <button
              type="button"
              onClick={() => {
                const target = selectedDetailUser;
                detailModal.closeDetail();
                setEditingUser(target);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-fco-blue hover:bg-blue-700 text-white text-xs font-semibold border-0 cursor-pointer transition-colors"
            >
              <span>Ubah Akun</span>
            </button>
          ) : undefined
        }
        fields={
          selectedDetailUser
            ? [
                {
                  label: "Peran",
                  value: (
                    <div className="inline-flex items-center gap-2">
                      <RoleAvatar
                        role={selectedDetailRole}
                        size="sm"
                        decorative
                      />
                      <span className="font-semibold text-strong">
                        {ROLE_COPY[selectedDetailRole].label}
                      </span>
                    </div>
                  ),
                },
                {
                  label: "Username",
                  value: `@${selectedDetailUser.username}`,
                },
                {
                  label: "Nama Lengkap",
                  value:
                    selectedDetailUser.admin_profile?.full_name ||
                    selectedDetailUser.username,
                },
                {
                  label: "Email",
                  value:
                    selectedDetailUser.email ||
                    selectedDetailUser.admin_profile?.email ||
                    "—",
                },
                {
                  label: "Departemen",
                  value: selectedDetailUser.admin_profile?.department || "—",
                },
                {
                  label: "Posisi / Jabatan",
                  value: selectedDetailUser.admin_profile?.position || "—",
                },
                {
                  label: "Telepon",
                  value: selectedDetailUser.admin_profile?.phone || "—",
                },
                {
                  label: "Terdaftar Sejak",
                  value: selectedDetailUser.date_joined
                    ? new Date(
                        selectedDetailUser.date_joined,
                      ).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })
                    : "—",
                },
              ]
            : []
        }
      />

      <ConfirmDeleteModal
        open={deleteConfirm.open}
        title={`Hapus Akun ${deleteConfirm.target ? ROLE_COPY[resolveAdminUserRole(deleteConfirm.target)].label : "Pengguna"}`}
        itemName={
          deleteConfirm.target
            ? `${deleteConfirm.target.admin_profile?.full_name || deleteConfirm.target.username} (@${deleteConfirm.target.username})`
            : ""
        }
        loading={deleting}
        onClose={deleteConfirm.cancelDelete}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
