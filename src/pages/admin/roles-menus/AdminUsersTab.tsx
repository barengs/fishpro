import { useEffect, useState } from "react";
import { DataTable, type Column } from "../../../components/DataTable";
import { useCrudModal } from "../../../components/useCrudModal";
import { PageToolbar } from "../../../components/PageToolbar";
import { StatusChip } from "../../../components/StatusChip";
import { RoleBadge } from "../../../components/RoleBadge";
import { AlertBanner } from "../../../components/ui";
import { AdminUserModal, type UserRegisterType } from "./AdminUserModal";
import {
  adminUsersService,
  rolesService,
  type AdminUser,
  type PendingAccountItem,
  type RegisterAdminPayload,
  type RegisterRegulatorPayload,
  type Role,
} from "../../../services/admin";

export function AdminUsersTab() {
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [pendingAccounts, setPendingAccounts] = useState<PendingAccountItem[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [togglingUserId, setTogglingUserId] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const userModal = useCrudModal();

  const fetchData = async (query?: string) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [userData, rData, pendingData] = await Promise.all([
        adminUsersService.getAll(query),
        rolesService.getAll(),
        adminUsersService.getPendingAccounts().catch(() => []),
      ]);
      setAdminUsers(userData);
      setRoles(rData);
      setPendingAccounts(pendingData);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal memuat pengguna admin",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchData(search);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const handleUserSubmit = async (
    type: UserRegisterType,
    adminForm: RegisterAdminPayload,
    regulatorForm: RegisterRegulatorPayload,
  ) => {
    try {
      if (type === "staff") {
        if (!adminForm.username.trim() || !adminForm.password) return;
        await adminUsersService.registerAdmin(adminForm);
        setToastMsg(
          `Akun Staf Lapangan "${adminForm.username}" berhasil didaftarkan.`,
        );
      } else if (type === "superadmin") {
        if (!adminForm.username.trim() || !adminForm.password) return;
        await adminUsersService.registerAdmin(adminForm);
        setToastMsg(
          `Akun Super Admin "${adminForm.username}" berhasil didaftarkan.`,
        );
      } else {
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
      flex: 1.5,
      align: "center",
      render: (r) => {
        const roleStr = (r.role || "").toLowerCase();
        const posStr = (r.admin_profile?.position || "").toLowerCase();
        const isSuper = roleStr === "superadmin" || posStr.includes("super");
        return (
          <RoleBadge
            role={isSuper ? "superadmin" : "admin"}
            label={isSuper ? "Super Admin" : "Staf Lapangan"}
            size="md"
            variant="solid"
            fixedWidth
          />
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

  const handleToggleAccountStatus = async (account: PendingAccountItem) => {
    setTogglingUserId(account.id);
    setErrorMsg(null);
    try {
      const nextActive = !account.is_active;
      const res = await adminUsersService.setAccountActive(account.id, nextActive);
      setPendingAccounts((prev) =>
        prev.map((item) =>
          item.id === account.id ? { ...item, is_active: res.is_active } : item,
        ),
      );
      setToastMsg(
        res.email_sent
          ? `${res.message} Notifikasi email telah dikirim ke ${account.email}.`
          : res.message,
      );
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal memperbarui status akun.",
      );
    } finally {
      setTogglingUserId(null);
    }
  };

  const pendingCols: Column<PendingAccountItem>[] = [
    {
      key: "username",
      header: "Akun",
      flex: 1.5,
      render: (r) => (
        <div>
          <div className="font-semibold text-sm text-ink dark:text-white">
            {r.full_name}
          </div>
          <div className="text-xs text-subtext dark:text-slate-400">
            @{r.username} • {r.email || "Tanpa email"}
          </div>
        </div>
      ),
    },
    {
      key: "role",
      header: "Peran",
      flex: 1,
      render: (r) => (
        <RoleBadge
          role={r.role}
          label={r.role === "owner" ? "Pemilik Kapal" : "Nahkoda"}
          size="sm"
          variant="subtle"
        />
      ),
    },
    {
      key: "status",
      header: "Status",
      flex: 1,
      align: "center",
      render: (r) =>
        r.is_active ? (
          <StatusChip label="Aktif" fixedWidth />
        ) : (
          <StatusChip label="Menunggu / Nonaktif" fixedWidth />
        ),
    },
    {
      key: "action",
      header: "Aksi",
      flex: 1,
      align: "right",
      render: (r) => (
        <button
          type="button"
          disabled={togglingUserId === r.id}
          onClick={() => handleToggleAccountStatus(r)}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-50 ${
            r.is_active
              ? "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800"
              : "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800"
          }`}
        >
          {togglingUserId === r.id
            ? "Memproses..."
            : r.is_active
              ? "Nonaktifkan"
              : "Aktifkan"}
        </button>
      ),
    },
  ];

  return (
    <div>
      <PageToolbar
        searchPlaceholder="Cari pengguna admin..."
        searchValue={search}
        onSearchChange={setSearch}
        addLabel="Daftarkan Pengguna"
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
        emptyText="Belum ada akun admin yang terdaftar."
      />

      {pendingAccounts.length > 0 && (
        <div className="mt-8">
          <h3 className="text-base font-bold text-ink dark:text-white mb-1">
            Verifikasi &amp; Status Akun Pemilik Kapal / Nahkoda
          </h3>
          <p className="text-xs text-subtext dark:text-slate-400 mb-3">
            Aktifkan akun pendaftar yang sudah terverifikasi atau nonaktifkan akun bermasalah. Pengguna otomatis menerima notifikasi email.
          </p>
          <DataTable
            columns={pendingCols}
            rows={pendingAccounts}
            rowKey={(r) => `pending-${r.id}`}
            loading={loading}
            emptyText="Tidak ada akun pemilik atau nahkoda yang menunggu verifikasi."
          />
        </div>
      )}

      <AdminUserModal
        open={userModal.open}
        onClose={userModal.closeModal}
        onSubmit={handleUserSubmit}
        roles={roles}
      />
    </div>
  );
}
