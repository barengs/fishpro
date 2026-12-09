import { PageToolbar } from "../../../components/layout";
import {
  DataTable,
  type Column,
  CrudActions,
  StatusChip,
  AlertBanner,
} from "../../../components/ui";
import { CrudModal, ConfirmDeleteModal, DetailModal } from "../../../components/modals";
import { ShipFormWizard } from "../../../components/ship-wizard";
import type { Ship } from "../../../services/ships";
import { useRbacPermission } from "../useRbacPermission";
import { useShipsManager } from "./useShipsManager";

export function ShipsPage() {
  const { canCreate, canEdit, canDelete } = useRbacPermission("ships");
  const {
    rows,
    loading,
    search,
    setSearch,
    errorMsg,
    setErrorMsg,
    toastMsg,
    setToastMsg,
    editingShip,
    isModalOpen,
    closeModal,
    handleOpenAdd,
    handleOpenEdit,
    handleSubmit,
    selectedShip,
    isDetailOpen,
    openDetail,
    closeDetail,
    deleteTarget,
    isDeleteOpen,
    deleting,
    requestDelete,
    cancelDelete,
    handleConfirmDelete,
  } = useShipsManager();

  const columns: Column<Ship>[] = [
    {
      key: "name",
      header: "Nama / Registrasi",
      flex: 3,
      render: (r) => (
        <div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <strong className="block font-semibold text-[15px] text-[#0f172a] dark:text-[#e8edf7]">{r.name}</strong>
            <span className="sm:hidden">
              <StatusChip
                label={r.active ? "Aktif" : "Nonaktif"}
                bg={r.active ? undefined : "#EEF1F6"}
                color={r.active ? undefined : "#4A5872"}
              />
            </span>
          </div>
          <small className="block text-[13px] text-[#64718a] dark:text-[#98a6c0] tabular-nums mt-0.5">
            {r.registration_number}
            {r.home_port && ` · ${r.home_port}`}
          </small>
        </div>
      ),
    },
    {
      key: "owner",
      header: "Pemilik",
      flex: 2,
      hideOnMobile: true,
      render: (r) => (
        <span className="text-sm">
          {r.owner_name || (r.owner ? `Owner #${r.owner}` : "—")}
        </span>
      ),
    },
    {
      key: "captain",
      header: "Nahkoda",
      flex: 2,
      hideOnMobile: true,
      render: (r) => (
        <span className="text-sm">
          {r.captain_name || (r.captain ? `Captain #${r.captain}` : "—")}
        </span>
      ),
    },
    {
      key: "gt",
      header: "GT",
      flex: 1,
      align: "right",
      hideOnMobile: true,
      render: (r) => (
        <span className="text-sm tabular-nums">{r.gross_tonnage ?? "—"}</span>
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
        r.active ? (
          <StatusChip label="Aktif" fixedWidth />
        ) : (
          <StatusChip label="Nonaktif" fixedWidth />
        ),
    },
    {
      key: "aksi",
      header: "Aksi",
      flex: 1,
      align: "right",
      render: (r) => (
        <CrudActions
          onDetail={() => openDetail(r)}
          onEdit={canEdit ? () => handleOpenEdit(r) : undefined}
          onDelete={canDelete ? () => requestDelete({ id: r.id, name: r.name }) : undefined}
        />
      ),
    },
  ];

  return (
    <div>
      <PageToolbar
        title="Data Kapal Perikanan"
        desc="Daftar seluruh kapal penangkap ikan yang terdaftar resmi beserta spesifikasi teknis, pemilik, dan nahkodanya."
        searchPlaceholder="Cari nama / nomor registrasi..."
        searchValue={search}
        onSearchChange={setSearch}
        addLabel="Tambah kapal"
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

      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(r) => String(r.id)}
        loading={loading}
        emptyText="Belum ada kapal yang terdaftar."
        onRowClick={openDetail}
      />

      <DetailModal
        open={isDetailOpen}
        title={selectedShip?.name || "Detail Kapal"}
        subtitle="Spesifikasi teknis, identitas registrasi, dan penugasan kapal."
        onClose={closeDetail}
        fields={[
          {
            label: "Nomor Registrasi",
            value: selectedShip?.registration_number,
          },
          {
            label: "Gross Tonnage (GT)",
            value: `${selectedShip?.gross_tonnage ?? "—"} GT`,
          },
          {
            label: "Pemilik (Owner)",
            value:
              selectedShip?.owner_name ||
              (selectedShip?.owner ? `#${selectedShip?.owner}` : "—"),
          },
          {
            label: "Nahkoda (Captain)",
            value:
              selectedShip?.captain_name ||
              (selectedShip?.captain ? `#${selectedShip?.captain}` : "—"),
          },
          {
            label: "Dimensi Kapal (P x L)",
            value:
              selectedShip?.length && selectedShip?.width
                ? `${selectedShip.length} m x ${selectedShip.width} m`
                : "—",
          },
          {
            label: "Tahun Pembuatan",
            value: selectedShip?.year_built || "—",
          },
          {
            label: "Pelabuhan Pangkalan",
            value: selectedShip?.home_port || "—",
            fullWidth: true,
          },
        ]}
      />

      <CrudModal
        open={isModalOpen}
        title={editingShip ? "Ubah Data Kapal" : "Tambah Kapal Baru"}
        subtitle="3 langkah: identitas, spesifikasi teknis, cek ringkasan."
        onClose={closeModal}
        hideFooter
      >
        <ShipFormWizard
          key={editingShip?.id ?? "new"}
          initialData={editingShip}
          onSubmit={handleSubmit}
        />
      </CrudModal>

      <ConfirmDeleteModal
        open={isDeleteOpen}
        title="Hapus Kapal Nasional"
        itemName={deleteTarget?.name}
        message="Yakin ingin menghapus kapal ini? Data operasional kapal yang sudah dihapus tidak bisa dikembalikan."
        loading={deleting}
        onClose={cancelDelete}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
