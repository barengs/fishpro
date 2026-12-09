import { PageToolbar } from "../../../components/layout";
import { DataTable, type Column, CrudActions, AlertBanner } from "../../../components/ui";
import { ConfirmDeleteModal, DetailModal } from "../../../components/modals";
import { CaptainModal } from "../../../components/modals/CaptainModal";
import {
  AccountQuickToggleButton,
  AccountStatusCell,
  AccountStatusFilterBar,
  getAccountStatusDisplay,
} from "../../../components/account";
import { authService } from "../../../services/auth";
import type { Captain } from "../../../services/captains";
import { useRbacPermission } from "../useRbacPermission";
import { useCaptainsManager } from "./useCaptainsManager";

export function CaptainsManagementPage({
  hideHeader = false,
}: { hideHeader?: boolean } = {}) {
  const isSuperAdmin = authService.isSuperAdmin();
  const { canCreate, canEdit, canDelete } = useRbacPermission("captains");
  const {
    rows,
    filteredRows,
    statusFilter,
    setStatusFilter,
    togglingId,
    handleToggleAccountStatus,
    ownersList,
    loading,
    search,
    setSearch,
    errorMsg,
    setErrorMsg,
    toastMsg,
    setToastMsg,
    editingCaptain,
    isModalOpen,
    closeModal,
    handleOpenAdd,
    handleOpenEdit,
    handleModalSubmit,
    selectedCaptain,
    isDetailOpen,
    openDetail,
    closeDetail,
    deleteTarget,
    isDeleteOpen,
    deleting,
    requestDelete,
    cancelDelete,
    handleConfirmDelete,
  } = useCaptainsManager();

  const cols: Column<Captain>[] = [
    {
      key: "name",
      header: "Nahkoda / Lisensi",
      flex: 3,
      render: (r) => (
        <div>
          <div className="text-sm font-semibold">{r.full_name}</div>
          <div className="text-xs text-soft tabular-nums">
            {r.license_number}
            {r.ships &&
              r.ships.length > 0 &&
              ` · ${r.ships.map((s) => s.name).join(", ")}`}
          </div>
        </div>
      ),
    },
    {
      key: "owner",
      header: "Pemilik",
      flex: 2,
      hideOnMobile: true,
      render: (r) => (
        <span className="text-sm">{r.owner_name || `Owner #${r.owner}`}</span>
      ),
    },
    {
      key: "exp",
      header: "Pengalaman",
      flex: 1.5,
      align: "center",
      hideOnMobile: true,
      render: (r) => (
        <span className="text-sm tabular-nums">
          {r.years_of_experience ? `${r.years_of_experience} th` : "—"}
        </span>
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
      flex: 1.8,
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
            onEdit={canEdit ? () => handleOpenEdit(r) : undefined}
            onDelete={canDelete ? () => requestDelete({ id: r.id, name: r.full_name }) : undefined}
          />
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageToolbar
        title={hideHeader ? undefined : "Daftar Nahkoda"}
        desc={
          hideHeader
            ? undefined
            : "Data nahkoda resmi, surat izin kecakapan, dan penugasan armada."
        }
        searchPlaceholder="Cari nahkoda / lisensi..."
        searchValue={search}
        onSearchChange={setSearch}
        addLabel="Tambah nahkoda"
        onAdd={canCreate ? handleOpenAdd : undefined}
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
        emptyText="Belum ada nahkoda yang terdaftar."
        minWidthClassName="min-w-[900px]"
        onRowClick={openDetail}
      />

      <DetailModal
        open={isDetailOpen}
        title={selectedCaptain?.full_name || "Detail Nahkoda"}
        subtitle="Profil nahkoda kapal, nomor lisensi resmi, dan penugasan armada."
        onClose={closeDetail}
        fields={[
          {
            label: "Nama Lengkap",
            value: selectedCaptain?.full_name,
          },
          {
            label: "Status Akun",
            value: selectedCaptain
              ? getAccountStatusDisplay(selectedCaptain).label
              : "Nonaktif",
          },
          {
            label: "Username Akun",
            value:
              selectedCaptain?.has_account && selectedCaptain?.username
                ? `@${selectedCaptain.username}`
                : "Belum punya akun login",
          },
          {
            label: "Nomor Lisensi Pelaut",
            value: (
              <span className="font-mono font-bold text-strong">
                {selectedCaptain?.license_number}
              </span>
            ),
          },
          {
            label: "Pemilik / Perusahaan",
            value:
              selectedCaptain?.owner_name ||
              (selectedCaptain?.owner
                ? `Owner #${selectedCaptain?.owner}`
                : "—"),
          },
          {
            label: "Pengalaman Berlayar",
            value: selectedCaptain?.years_of_experience
              ? `${selectedCaptain.years_of_experience} Tahun`
              : "—",
          },
          {
            label: "Nomor Telepon",
            value: selectedCaptain?.phone || "—",
          },
          {
            label: "Email",
            value: selectedCaptain?.email || "—",
          },
          {
            label: "Alamat Domisili",
            value: selectedCaptain?.address || "Tidak ada data alamat.",
            fullWidth: true,
          },
          {
            label: "Kapal yang Dinahkodai",
            value:
              (selectedCaptain?.ships || []).length > 0
                ? (selectedCaptain?.ships || []).map((s) => s.name).join(", ")
                : "Belum ditugaskan ke kapal aktif",
            fullWidth: true,
          },
        ]}
      />

      <CaptainModal
        open={isModalOpen}
        onClose={closeModal}
        onSubmit={handleModalSubmit}
        editingCaptain={editingCaptain}
        ownersList={ownersList}
      />

      <ConfirmDeleteModal
        open={isDeleteOpen}
        title="Hapus Data Nahkoda"
        itemName={deleteTarget?.name}
        message="Apakah Anda yakin ingin menghapus data nahkoda ini? Kapal yang sedang dinahkodai oleh akun ini akan kehilangan relasi nahkoda."
        loading={deleting}
        onClose={cancelDelete}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
