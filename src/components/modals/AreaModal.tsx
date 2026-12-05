import { useState } from "react";
import { AlertCircle } from "lucide-react";
import { CrudModal } from "./CrudModal";
import { LoadingButtonContent, TextField, TextareaField } from "../ui";
import {
  type CreateFishingAreaPayload,
  type FishingArea,
} from "../../services/regions";
import { areaSchema } from "../../utils/schemas";

interface AreaModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: CreateFishingAreaPayload) => Promise<void>;
  editingArea?: FishingArea | null;
}

function AreaForm({
  editingArea,
  onClose,
  onSubmit,
}: {
  editingArea?: FishingArea | null;
  onClose: () => void;
  onSubmit: (payload: CreateFishingAreaPayload) => Promise<void>;
}) {
  const [f, setF] = useState<CreateFishingAreaPayload>({
    nama: editingArea?.nama || "",
    code: editingArea?.code || "",
    deskripsi: editingArea?.deskripsi || "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = areaSchema.safeParse(f);
    if (!parsed.success) {
      setErrorMsg(
        parsed.error.issues[0]?.message || "Input wilayah tidak valid.",
      );
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await onSubmit(f);
      onClose();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal menyimpan wilayah",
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
          className="flex items-center gap-2 p-3 px-4 rounded-xl bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 text-xs font-semibold mb-1 border border-red-200 dark:border-red-500/20"
        >
          <AlertCircle size={15} className="shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      <TextField
        label="Nama wilayah"
        id="ar-nama"
        required
        disabled={submitting}
        value={f.nama}
        onChange={(e) => setF({ ...f, nama: e.target.value })}
        placeholder="Contoh: Laut Jawa"
      />
      <TextField
        label="Kode wilayah (unik)"
        id="ar-code"
        required
        disabled={submitting}
        value={f.code}
        onChange={(e) => setF({ ...f, code: e.target.value })}
        placeholder="WPP 712"
        hint="Format: WPP 571 – WPP 718"
      />
      <TextareaField
        label="Deskripsi cakupan perairan"
        id="ar-desc"
        optional
        rows={3}
        disabled={submitting}
        value={f.deskripsi || ""}
        onChange={(e) => setF({ ...f, deskripsi: e.target.value })}
        placeholder="Cakupan selat, teluk, atau zona penangkapan ikan..."
      />

      <div className="flex gap-3 mt-2 pt-4 border-t border-[#e8ebf0] dark:border-[#1f2a42]">
        <button
          type="button"
          disabled={submitting}
          onClick={onClose}
          className="flex-1 h-[44px] rounded-[10px] border border-[#d9dee8] dark:border-[#2a3753] bg-white dark:bg-[#0f1729] hover:bg-[#f1f4f9] dark:hover:bg-[#141d33] text-[#0f172a] dark:text-[#e8edf7] text-sm font-semibold cursor-pointer transition-colors disabled:opacity-50"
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
            {editingArea ? "Perbarui Wilayah" : "Simpan Wilayah"}
          </LoadingButtonContent>
        </button>
      </div>
    </form>
  );
}

export function AreaModal({
  open,
  onClose,
  onSubmit,
  editingArea,
}: AreaModalProps) {
  if (!open) return null;

  return (
    <CrudModal
      open={open}
      title={editingArea ? "Ubah Wilayah Penangkapan" : "Tambah Wilayah (WPP)"}
      subtitle="Daftarkan wilayah WPPNRI dengan kode unik (contoh: WPP 571 - WPP 718)."
      onClose={onClose}
      hideFooter
    >
      <AreaForm
        key={editingArea ? String(editingArea.id) : "new-area"}
        editingArea={editingArea}
        onClose={onClose}
        onSubmit={onSubmit}
      />
    </CrudModal>
  );
}
