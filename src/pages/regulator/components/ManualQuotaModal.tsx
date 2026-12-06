import { useState } from "react";
import { AlertCircle, Ship as ShipIcon } from "lucide-react";
import { CrudModal } from "../../../components/modals";
import {
  LoadingButtonContent,
  SelectField,
  TextField,
  TextareaField,
  YearPickerField,
} from "../../../components/ui";
import { type Ship } from "../../../services/ships";

interface ManualQuotaModalProps {
  isOpen: boolean;
  onClose: () => void;
  ship?: Ship | null;
  ships?: Ship[];
  initialShipReg?: string;
  onSave: (data: {
    shipReg: string;
    year: number;
    newQuota: number;
    reason: string;
  }) => Promise<void> | void;
}

function ManualQuotaFormContent({
  ship,
  ships,
  initialShipReg,
  onClose,
  onSave,
}: {
  ship?: Ship | null;
  ships: Ship[];
  initialShipReg?: string;
  onClose: () => void;
  onSave: ManualQuotaModalProps["onSave"];
}) {
  const [selectedReg, setSelectedReg] = useState(() => {
    if (ship) return ship.registration_number;
    if (initialShipReg) return initialShipReg;
    if (ships.length > 0) return ships[0].registration_number;
    return "";
  });

  const [year, setYear] = useState(() => {
    const q = ship?.current_year_quota;
    if (q && typeof q === "object" && q.year) {
      return String(q.year);
    }
    return String(new Date().getFullYear());
  });

  const [newQuota, setNewQuota] = useState(() => {
    const q = ship?.current_year_quota;
    if (q && typeof q === "object" && q.total_quota) {
      return String(q.total_quota);
    }
    return "";
  });

  const [reason, setReason] = useState(
    "Penyesuaian kuota berdasarkan rekomendasi optimasi NSGA-III",
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Find active ship data
  const activeShip =
    ship || ships.find((s) => s.registration_number === selectedReg);
  const currentQuota = activeShip?.current_year_quota;

  const handleShipSelect = (reg: string) => {
    setSelectedReg(reg);
    const target = ships.find((s) => s.registration_number === reg);
    const q = target?.current_year_quota;
    if (q && typeof q === "object" && q.total_quota) {
      setNewQuota(String(q.total_quota));
      if (q.year) setYear(String(q.year));
    } else {
      setNewQuota("");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReg.trim()) {
      setErrorMsg("Pilih kapal yang akan disesuaikan kuotanya.");
      return;
    }
    const quotaVal = parseFloat(newQuota);
    if (isNaN(quotaVal) || quotaVal <= 0) {
      setErrorMsg(
        "Alokasi kuota baru harus berupa angka lebih besar dari 0 kg.",
      );
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      await onSave({
        shipReg: selectedReg.trim(),
        year: Number(year) || 2026,
        newQuota: quotaVal,
        reason: reason.trim(),
      });
      onClose();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Gagal menyimpan penyesuaian kuota.",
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
          className="p-3 px-4 rounded-lg bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 text-xs font-semibold border border-red-200 dark:border-red-500/20 flex items-center gap-2"
        >
          <AlertCircle
            size={15}
            className="shrink-0 text-red-600 dark:text-red-400"
            aria-hidden="true"
          />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Jika dipanggil dari baris kapal di tabel, tampilkan badge ringkasan otomatis */}
      {ship ? (
        <div className="p-3.5 rounded-lg surface-inset border dark:border-fco-border-dark flex items-center gap-3">
          <div className="w-10 h-10 rounded-md bg-fco-blue-light dark:bg-fco-blue/20 text-fco-blue flex items-center justify-center shrink-0">
            <ShipIcon size={20} aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-bold text-strong truncate">
              {ship.name}
            </div>
            <div className="text-xs text-soft font-mono truncate">
              {ship.registration_number} · {ship.gross_tonnage || 0} GT ·{" "}
              {ship.home_port || "Pangkalan —"}
            </div>
          </div>
        </div>
      ) : (
        <SelectField
          label="Pilih Kapal Terdaftar"
          id="man-ship-pick"
          required
          searchable
          searchPlaceholder="Ketik nama kapal atau nomor registrasi..."
          value={selectedReg}
          onChange={(e) => handleShipSelect(e.target.value)}
          options={ships.map((s) => ({
            value: s.registration_number,
            label: `${s.name} (${s.registration_number}) · ${s.gross_tonnage || 0} GT`,
          }))}
        />
      )}

      {/* Status Kuota Saat Ini */}
      {activeShip && (
        <div className="p-3.5 rounded-lg surface-inset border dark:border-fco-border-dark grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <div>
            <span className="text-2xs text-soft uppercase tracking-wider block">
              Total Kuota Saat Ini
            </span>
            <span className="font-bold text-strong text-sm tabular-nums">
              {currentQuota && typeof currentQuota === "object"
                ? `${Number(currentQuota.total_quota).toLocaleString("id-ID")} kg`
                : "Belum Ditetapkan"}
            </span>
          </div>
          <div>
            <span className="text-2xs text-soft uppercase tracking-wider block">
              Realisasi Terpakai
            </span>
            <span className="font-semibold text-strong text-sm tabular-nums">
              {currentQuota && typeof currentQuota === "object"
                ? `${Number(currentQuota.used_quota).toLocaleString("id-ID")} kg`
                : "0 kg"}
            </span>
          </div>
          <div>
            <span className="text-2xs text-soft uppercase tracking-wider block">
              Sisa Kuota
            </span>
            <span className="font-bold text-fco-blue text-sm tabular-nums">
              {currentQuota && typeof currentQuota === "object"
                ? `${Number(currentQuota.remaining_quota).toLocaleString("id-ID")} kg (${currentQuota.quota_percentage}%)`
                : "—"}
            </span>
          </div>
        </div>
      )}

      {/* Form Inputs: Tahun & Kuota Baru */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <YearPickerField
          label="Tahun Kuota"
          id="man-yr"
          required
          disabled={submitting}
          minYear={2020}
          maxYear={new Date().getFullYear() + 5}
          value={year}
          onChange={setYear}
        />

        <TextField
          label="Alokasi Kuota Baru (kg)"
          id="man-qty"
          type="number"
          step="0.01"
          required
          disabled={submitting}
          value={newQuota}
          onChange={(e) => setNewQuota(e.target.value)}
          placeholder="Contoh: 15000"
        />
      </div>

      {/* Alasan Penyesuaian */}
      <TextareaField
        label="Dasar Hukum / Alasan Penyesuaian"
        id="man-rsn"
        optional
        rows={2}
        disabled={submitting}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder="Rekomendasi model optimasi AI, SK perizinan KKP, dll..."
      />

      <div className="flex gap-3 mt-2 pt-4 border-t border-[#e8ebf0] dark:border-[#1f2a42]">
        <button
          type="button"
          onClick={onClose}
          disabled={submitting}
          className="flex-1 h-[44px] rounded-lg border border-[#d9dee8] dark:border-[#2a3753] bg-white dark:bg-[#0f1729] hover:bg-[#f1f4f9] dark:hover:bg-[#141d33] text-[#0f172a] dark:text-[#e8edf7] text-sm font-semibold cursor-pointer transition-colors"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={submitting}
          aria-busy={submitting || undefined}
          className="flex-1 h-[44px] rounded-lg border-0 bg-[#2563eb] hover:bg-[#1d4ed8] dark:bg-[#5b94ff] dark:hover:bg-[#78a7ff] text-white text-sm font-semibold cursor-pointer transition-colors disabled:opacity-60 inline-flex items-center justify-center"
        >
          <LoadingButtonContent loading={submitting}>
            Simpan Kuota
          </LoadingButtonContent>
        </button>
      </div>
    </form>
  );
}

export function ManualQuotaModal({
  isOpen,
  onClose,
  ship,
  ships = [],
  initialShipReg,
  onSave,
}: ManualQuotaModalProps) {
  if (!isOpen) return null;

  return (
    <CrudModal
      open={isOpen}
      title="Penyesuaian Manual Kuota Kapal"
      subtitle="Kewenangan resmi pengawas KKP menetapkan alokasi kuota kapal penangkap ikan."
      onClose={onClose}
      hideFooter
    >
      <ManualQuotaFormContent
        key={ship ? String(ship.id) : initialShipReg || "new"}
        ship={ship}
        ships={ships}
        initialShipReg={initialShipReg}
        onClose={onClose}
        onSave={onSave}
      />
    </CrudModal>
  );
}
