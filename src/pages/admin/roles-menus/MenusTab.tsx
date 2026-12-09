import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import {
  DataTable,
  type Column,
  CrudActions,
  StatusChip,
  AlertBanner,
} from "../../../components/ui";
import { useCrudModal, useConfirmDelete } from "../../../hooks";
import { ConfirmDeleteModal } from "../../../components/modals";
import { PageToolbar } from "../../../components/layout";
import { MenuModal } from "./MenuModal";
import { iconMap } from "./menuIcons";
import { resolveRbacModuleKey } from "../../rbac/rbacRegistry";
import {
  menusService,
  type CreateMenuPayload,
  type Menu,
} from "../../../services/admin";

export function MenusTab() {
  const [menus, setMenus] = useState<Menu[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [editingMenu, setEditingMenu] = useState<Menu | null>(null);
  const {
    target: deleteTarget,
    open: isDeleteOpen,
    requestDelete,
    cancelDelete,
  } = useConfirmDelete<{ id: number; name: string }>();

  const menuModal = useCrudModal();

  const fetchMenus = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await menusService.getAll();
      setMenus(data);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal memuat menu");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let ignore = false;
    async function loadInitial() {
      try {
        const data = await menusService.getAll();
        if (!ignore) setMenus(data);
      } catch (err: unknown) {
        if (!ignore) {
          setErrorMsg(err instanceof Error ? err.message : "Gagal memuat menu");
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    loadInitial();
    return () => {
      ignore = true;
    };
  }, []);

  const handleMenuSubmit = async (payload: CreateMenuPayload) => {
    if (editingMenu) {
      await menusService.update(editingMenu.id, payload);
      setToastMsg(`Menu "${payload.name}" berhasil diperbarui.`);
    } else {
      await menusService.create(payload);
      setToastMsg(`Menu baru "${payload.name}" berhasil dibuat.`);
    }
    setTimeout(() => setToastMsg(null), 3000);
    fetchMenus();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const targetId = deleteTarget.id;
    try {
      await menusService.delete(targetId);
      setMenus((prev) => prev.filter((r) => r.id !== targetId));
      setToastMsg(`Menu "${deleteTarget.name}" berhasil dihapus.`);
      setTimeout(() => setToastMsg(null), 3000);
      cancelDelete();
      fetchMenus();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal menghapus menu");
    } finally {
      setDeleting(false);
    }
  };

  const menuCols: Column<Menu>[] = [
    {
      key: "name",
      header: "Nama Menu",
      flex: 2,
      render: (r) => {
        const modKey = r.url ? resolveRbacModuleKey(r.url) : null;
        return (
          <div className="flex items-center gap-2.5 min-w-0">
            {r.icon && iconMap[r.icon] && (
              <span className="w-7 h-7 rounded-md surface-inset flex items-center justify-center text-fco-blue shrink-0">
                {iconMap[r.icon]}
              </span>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-sm font-semibold truncate">{r.name}</span>
                {modKey && (
                  <code className="text-[10.5px] px-1.5 py-0.5 rounded bg-fco-blue-light/50 dark:bg-fco-blue/15 text-fco-blue font-mono">
                    {modKey}
                  </code>
                )}
              </div>
              <div className="sm:hidden text-2xs text-soft font-mono truncate">
                {r.url || "—"}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      key: "url",
      header: "URL Rute",
      flex: 2,
      hideOnMobile: true,
      render: (r) => (
        <code className="text-xs bg-fco-blue-light/50 dark:bg-fco-blue/15 px-2 py-1 rounded-sm text-fco-blue font-mono">
          {r.url || "—"}
        </code>
      ),
    },
    {
      key: "order",
      header: "Urutan",
      flex: 1,
      align: "center",
      hideOnMobile: true,
      render: (r) => (
        <span className="text-sm tabular-nums font-semibold">{r.order}</span>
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
    {
      key: "aksi",
      header: "Aksi",
      flex: 1,
      align: "right",
      render: (r) => (
        <CrudActions
          onEdit={() => {
            setEditingMenu(r);
            menuModal.openModal();
          }}
          onDelete={() => requestDelete({ id: r.id, name: r.name })}
        />
      ),
    },
  ];

  const [syncing, setSyncing] = useState(false);

  const handleSyncCatalog = async () => {
    setSyncing(true);
    setErrorMsg(null);
    try {
      const res = await menusService.syncDefaults();
      setToastMsg(
        res.message ||
          `Katalog disinkronkan (${res.created_menus ?? 0} menu ditambah, ${res.merged_duplicates ?? 0} duplikat digabung).`,
      );
      setTimeout(() => setToastMsg(null), 4000);
      fetchMenus();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Gagal menyinkronkan katalog menu dengan server.",
      );
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div>
      <PageToolbar
        addLabel="Tambah Menu"
        onAdd={() => {
          setEditingMenu(null);
          menuModal.openModal();
        }}
        extraActions={
          <button
            type="button"
            disabled={syncing}
            onClick={handleSyncCatalog}
            className="inline-flex items-center gap-1.5 h-[46px] px-4 rounded-lg border border-fco-border dark:border-fco-border-dark surface-card hover:surface-page text-xs font-semibold text-strong cursor-pointer transition-colors disabled:opacity-60 whitespace-nowrap"
            title="Tambahkan menu bawaan portal (Staf, Regulator, Pemilik, Nahkoda) dan gabungkan duplikat"
          >
            <RefreshCw
              size={15}
              className={syncing ? "animate-spin" : ""}
              aria-hidden="true"
            />
            <span>{syncing ? "Menyinkronkan..." : "Sinkronkan Katalog Menu"}</span>
          </button>
        }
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
        columns={menuCols}
        rows={menus}
        rowKey={(r) => String(r.id)}
        loading={loading}
        emptyText="Belum ada menu yang terdaftar."
      />

      <MenuModal
        open={menuModal.open}
        editingMenu={editingMenu}
        onClose={menuModal.closeModal}
        onSubmit={handleMenuSubmit}
      />

      <ConfirmDeleteModal
        open={isDeleteOpen}
        title="Hapus Menu Navigasi"
        itemName={deleteTarget?.name}
        message="Apakah Anda yakin ingin menghapus menu navigasi ini? Seluruh konfigurasi hak akses menu pada setiap peran akan dihapus."
        loading={deleting}
        onClose={cancelDelete}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
