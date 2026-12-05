import { useEffect, useMemo, useState } from "react";
import { PageToolbar } from "../../components/PageToolbar";
import { DataTable, type Column } from "../../components/DataTable";
import { CrudActions } from "../../components/FormField";
import { useCrudModal } from "../../components/useCrudModal";
import { ConfirmDeleteModal } from "../../components/ConfirmDeleteModal";
import { useConfirmDelete } from "../../components/useConfirmDelete";
import { DetailModal } from "../../components/DetailModal";
import { useDetailModal } from "../../components/useDetailModal";
import { AlertBanner } from "../../components/ui";
import { OwnerModal } from "../../components/modals/OwnerModal";
import {
  AccountQuickToggleButton,
  AccountStatusCell,
  AccountStatusFilterBar,
} from "../../components/AccountStatusUi";
import {
  filterRowsByAccountStatus,
  getAccountStatusDisplay,
  type AccountFilterValue,
} from "../../components/accountStatusHelpers";
import { authService } from "../../services/auth";
import {
  ownersService,
  type Owner,
  type CreateOwnerPayload,
} from "../../services/owners";

export function OwnersTab({ hideHeader = false }: { hideHeader?: boolean } = {}) {
  const [rows, setRows] = useState<Owner[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<AccountFilterValue>("all");
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [editingOwner, setEditingOwner] = useState<Owner | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const isSuperAdmin = authService.isSuperAdmin();
  const {
    target: deleteTarget,
    open: isDeleteOpen,
    requestDelete,
    cancelDelete,
  } = useConfirmDelete<{ id: number; name: string }>();
  const {
    selected: selectedOwner,
    open: isDetailOpen,
    openDetail,
    closeDetail,
  } = useDetailModal<Owner>();

  const ownerModal = useCrudModal();

  const fetchOwners = async (query?: string) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await ownersService.getAll(query);
      setRows(data);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Gagal memuat data pemilik";
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchOwners(search);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const handleOpenAdd = () => {
    setEditingOwner(null);
    setErrorMsg(null);
    ownerModal.openModal();
  };

  const handleOpenEdit = (owner: Owner) => {
    setEditingOwner(owner);
    setErrorMsg(null);
    ownerModal.openModal();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const targetId = deleteTarget.id;
    try {
      await ownersService.delete(targetId);
      setRows((prev) => prev.filter((r) => r.id !== targetId));
      setToastMsg(`Pemilik "${deleteTarget.name}" berhasil dihapus.`);
      setTimeout(() => setToastMsg(null), 3000);
      cancelDelete();
      fetchOwners(search);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Gagal menghapus data pemilik";
      setErrorMsg(msg);
    } finally {
      setDeleting(false);
    }
  };

  const filteredRows = useMemo(
    () => filterRowsByAccountStatus(rows, statusFilter),
    [rows, statusFilter],
  );

  const handleToggleAccountStatus = async (owner: Owner) => {
    if (!owner.has_account) return;
    const nextActive = getAccountStatusDisplay(owner).status !== "active";
    setTogglingId(owner.id);
    setErrorMsg(null);
    try {
      const res = await ownersService.setAccountStatus(owner.id, nextActive);
      setRows((prev) =>
        prev.map((item) =>
          item.id === owner.id
            ? {
                ...item,
                is_active: res.is_active,
                is_pending_verification: false,
                account_status: res.account_status,
                account_status_label: res.account_status_label,
              }
            : item,
        ),
      );
      setToastMsg(
        res.email_sent && owner.email
          ? `${res.message} Notifikasi email dikirim ke ${owner.email}.`
          : res.message,
      );
      setTimeout(() => setToastMsg(null), 4000);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Gagal memperbarui status akun pemilik.",
      );
    } finally {
      setTogglingId(null);
    }
  };

  const handleModalSubmit = async (payload: CreateOwnerPayload) => {
    if (editingOwner) {
      await ownersService.update(editingOwner.id, payload);
      setToastMsg(`Data pemilik "${payload.full_name}" berhasil diperbarui.`);
    } else {
      await ownersService.create(payload);
      setToastMsg(`Pemilik baru "${payload.full_name}" berhasil didaftarkan.`);
    }
    setTimeout(() => setToastMsg(null), 3000);
    fetchOwners(search);
  };

  const cols: Column<Owner>[] = [
    {
      key: "name",
      header: "Nama / Tipe",
      flex: 3,
      render: (r) => (
        <div className="min-w-0">
          <strong className="block font-semibold text-[15px] text-[#0f172a] dark:text-[#e8edf7] truncate" title={r.full_name}>
            {r.full_name}
          </strong>
          <small className="block text-[13px] text-[#64718a] dark:text-[#98a6c0] mt-0.5">
            {r.owner_type === "company" ? "Perusahaan" : "Perorangan"}
            {r.ships && r.ships.length > 0 && ` · ${r.ships.length} Kapal`}
          </small>
        </div>
      ),
    },
    {
      key: "email",
      header: "Email",
      flex: 2,
      hideOnMobile: true,
      render: (r) => (
        <span
          className="text-sm truncate block max-w-full"
          title={r.email || ""}
        >
          {r.email || "—"}
        </span>
      ),
    },
    {
      key: "phone",
      header: "Telepon",
      flex: 2,
      hideOnMobile: true,
      render: (r) => (
        <span
          className="text-sm tabular-nums truncate block max-w-full"
          title={r.phone || ""}
        >
          {r.phone || "—"}
        </span>
      ),
    },
    {
      key: "address",
      header: "Alamat",
      flex: 2,
      hideOnMobile: true,
      render: (r) => (
        <span
          className="text-xs text-soft truncate block max-w-full"
          title={r.address || ""}
        >
          {r.address || "—"}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status Akun",
      flex: 1.4,
      minWidth: 128,
      align: "center",
      render: (r) => <AccountStatusCell row={r} />,
    },
    {
      key: "aksi",
      header: "Aksi",
      minWidth: isSuperAdmin ? 188 : 136,
      align: "right",
      render: (r) => (
        <div className="flex items-center gap-2 justify-end">
          {isSuperAdmin && (
            <AccountQuickToggleButton
              row={r}
              loading={togglingId === r.id}
              onToggle={() => handleToggleAccountStatus(r)}
            />
          )}
          <CrudActions
            onDetail={() => openDetail(r)}
            onEdit={() => handleOpenEdit(r)}
            onDelete={() => requestDelete({ id: r.id, name: r.full_name })}
          />
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageToolbar
        title={hideHeader ? undefined : "Pemilik Kapal"}
        desc={
          hideHeader
            ? undefined
            : "Daftar pemilik perorangan dan perusahaan pengelola armada kapal."
        }
        searchPlaceholder="Cari pemilik kapal..."
        searchValue={search}
        onSearchChange={setSearch}
        addLabel="Tambah pemilik"
        onAdd={handleOpenAdd}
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

      <AccountStatusFilterBar
        rows={rows}
        value={statusFilter}
        onChange={setStatusFilter}
      />

      <DataTable
        columns={cols}
        rows={filteredRows}
        rowKey={(r) => String(r.id)}
        loading={loading}
        emptyText="Belum ada pemilik kapal yang terdaftar."
        minWidthClassName="min-w-[820px]"
        onRowClick={openDetail}
      />

      <DetailModal
        open={isDetailOpen}
        title={selectedOwner?.full_name || "Detail Pemilik Kapal"}
        subtitle="Identitas legalitas pemilik kapal atau perusahaan perikanan."
        onClose={closeDetail}
        fields={[
          {
            label: "Nama Lengkap / Perusahaan",
            value: selectedOwner?.full_name,
          },
          {
            label: "Tipe Kepemilikan",
            value:
              selectedOwner?.owner_type === "company"
                ? "Perusahaan Resmi"
                : "Perorangan / Pribadi",
          },
          {
            label: "Status Akun",
            value: selectedOwner
              ? getAccountStatusDisplay(selectedOwner).label
              : "Nonaktif",
          },
          {
            label: "Username Akun",
            value:
              selectedOwner?.has_account && selectedOwner?.username
                ? `@${selectedOwner.username}`
                : "Belum punya akun login",
          },
          {
            label: "Email",
            value: selectedOwner?.email || "—",
          },
          {
            label: "Nomor Telepon",
            value: selectedOwner?.phone || "—",
          },
          {
            label: "Alamat Kantor / Domisili",
            value: selectedOwner?.address || "Tidak ada alamat terdaftar.",
            fullWidth: true,
          },
          {
            label: "Armada Kapal Terdaftar",
            value:
              (selectedOwner?.ships || []).length > 0
                ? `${selectedOwner?.ships?.length} Kapal Terdaftar`
                : "Belum memiliki kapal",
            fullWidth: true,
          },
        ]}
      />

      <OwnerModal
        open={ownerModal.open}
        onClose={ownerModal.closeModal}
        onSubmit={handleModalSubmit}
        editingOwner={editingOwner}
      />

      <ConfirmDeleteModal
        open={isDeleteOpen}
        title="Hapus Data Pemilik"
        itemName={deleteTarget?.name}
        message="Apakah Anda yakin ingin menghapus data pemilik ini? Seluruh kapal yang terhubung akan kehilangan data relasi pemilik."
        loading={deleting}
        onClose={cancelDelete}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
