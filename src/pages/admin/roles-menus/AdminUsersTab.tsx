import { useCallback, useEffect, useState } from "react";
import {
  DataTable,
  type Column,
  StatusChip,
  RoleAvatar,
  AlertBanner,
} from "../../../components/ui";
import { useCrudModal } from "../../../hooks";
import { PageToolbar } from "../../../components/layout";
import { AdminUserModal, type UserRegisterType } from "./AdminUserModal";
import {
  adminUsersService,
  rolesService,
  type AdminUser,
  type RegisterAdminPayload,
  type RegisterRegulatorPayload,
  type Role,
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

  const userModal = useCrudModal();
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
      flex: 1.6,
      minWidth: 156,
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
      flex: 3,
      hideOnMobile: true,
      render: (r) => (
        <div>
          <div className="text-sm">{r.admin_profile?.department || "—"}</div>
          <div className="text-xs text-soft">
            {r.admin_profile?.position || "—"}
          </div>
        </div>
      ),
    },
    {
      key: "phone",
      header: "Telepon",
      flex: 2,
      hideOnMobile: true,
      render: (r) => (
        <span className="text-sm tabular-nums">
          {r.admin_profile?.phone || "—"}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      flex: 1,
      minWidth: 136,
      align: "center",
      hideOnMobile: true,
      render: (r) =>
        r.is_active ? (
          <StatusChip label="Aktif" fixedWidth />
        ) : (
          <StatusChip label="Nonaktif" fixedWidth />
        ),
    },
  ];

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
    </div>
  );
}
