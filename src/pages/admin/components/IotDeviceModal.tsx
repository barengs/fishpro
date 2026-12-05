import { useState } from "react";
import { AlertCircle } from "lucide-react";
import { CrudModal } from "../../../components/modals";
import { LoadingButtonContent, TextField, ToggleSwitch } from "../../../components/ui";
import {
  type CreateSmartScalePayload,
  type SmartScale,
} from "../../../services/iot";

interface IotDeviceModalProps {
  open: boolean;
  editingDevice: SmartScale | null;
  onClose: () => void;
  onSubmit: (payload: CreateSmartScalePayload) => Promise<void>;
}

function IotDeviceFormContent({
  editingDevice,
  onClose,
  onSubmit,
}: {
  editingDevice: SmartScale | null;
  onClose: () => void;
  onSubmit: (payload: CreateSmartScalePayload) => Promise<void>;
}) {
  const [form, setForm] = useState<CreateSmartScalePayload>({
    device_id: editingDevice?.device_id || "",
    name: editingDevice?.name || "",
    port_name: editingDevice?.port_name || "",
    is_active: editingDevice?.is_active ?? true,
  });
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.device_id.trim()) {
      setErrorMsg("ID Perangkat timbangan wajib diisi.");
      return;
    }
    if (!form.name.trim()) {
      setErrorMsg("Nama timbangan wajib diisi.");
      return;
    }
    if (!form.port_name.trim()) {
      setErrorMsg("Nama pelabuhan lokasi timbangan wajib diisi.");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      await onSubmit(form);
      onClose();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Gagal menyimpan data perangkat timbangan.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 p-3 px-4 rounded-xl bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 text-xs font-semibold border border-red-200 dark:border-red-500/20"
        >
          <AlertCircle size={15} className="shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Baris 1: ID Perangkat & Nama Timbangan */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <TextField
          label="ID Perangkat (Device ID)"
          id="dev-id"
          required
          disabled={submitting || Boolean(editingDevice)}
          value={form.device_id}
          onChange={(e) =>
            setForm({
              ...form,
              device_id: e.target.value.toUpperCase().replace(/\s+/g, "-"),
            })
          }
          placeholder="Contoh: SCALE-BENOAS-01"
        />

        <TextField
          label="Nama Timbangan"
          id="dev-name"
          required
          disabled={submitting}
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          placeholder="Contoh: Timbangan Dermaga Barat 01"
        />
      </div>

      {/* Baris 2: Lokasi Pelabuhan */}
      <TextField
        label="Lokasi Pelabuhan / Dermaga"
        id="dev-port"
        required
        disabled={submitting}
        value={form.port_name}
        onChange={(e) => setForm({ ...form, port_name: e.target.value })}
        placeholder="Contoh: Pelabuhan Benoa, Bali"
      />

      {/* Baris 3: Toggle Status Operasional */}
      <ToggleSwitch
        id="dev-status-toggle"
        checked={Boolean(form.is_active)}
        disabled={submitting}
        onChange={(checked) => setForm({ ...form, is_active: checked })}
        label="Status Operasional Timbangan"
      />

      <div className="flex gap-3 mt-2 pt-4 border-t border-[#e8ebf0] dark:border-[#1f2a42]">
        <button
          type="button"
          onClick={onClose}
          disabled={submitting}
          className="flex-1 h-[44px] rounded-[10px] border border-[#d9dee8] dark:border-[#2a3753] bg-white dark:bg-[#0f1729] hover:bg-[#f1f4f9] dark:hover:bg-[#141d33] text-[#0f172a] dark:text-[#e8edf7] text-sm font-semibold cursor-pointer transition-colors"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={submitting}
          aria-busy={submitting || undefined}
          className="flex-1 h-[44px] rounded-[10px] border-0 bg-[#2563eb] hover:bg-[#1d4ed8] dark:bg-[#5b94ff] dark:hover:bg-[#78a7ff] text-white text-sm font-semibold cursor-pointer transition-colors disabled:opacity-60 inline-flex items-center justify-center"
        >
          <LoadingButtonContent loading={submitting}>
            {editingDevice ? "Perbarui Perangkat" : "Daftarkan Perangkat"}
          </LoadingButtonContent>
        </button>
      </div>
    </form>
  );
}

export function IotDeviceModal({
  open,
  editingDevice,
  onClose,
  onSubmit,
}: IotDeviceModalProps) {
  if (!open) return null;

  return (
    <CrudModal
      open={open}
      title={
        editingDevice
          ? "Ubah Perangkat IoT"
          : "Tambah Perangkat IoT"
      }
      subtitle="Hubungkan timbangan dermaga agar data berat masuk ke sistem."
      onClose={onClose}
      hideFooter
    >
      <IotDeviceFormContent
        key={editingDevice ? String(editingDevice.id) : "new"}
        editingDevice={editingDevice}
        onClose={onClose}
        onSubmit={onSubmit}
      />
    </CrudModal>
  );
}
