import { useState } from "react";
import {
  Calculator,
  Info,
  Pencil,
  Receipt,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { CrudModal } from "../../../components/modals";
import { useCrudModal } from "../../../hooks";
import { StatusChip, TextField, ToggleSwitch } from "../../../components/ui";
import { formatRupiah } from "../../../utils";

interface TariffDraft {
  name: string;
  gt_threshold: string;
  rate_small: string;
  rate_large: string;
  is_active: boolean;
}

const DEFAULT_TARIFF: TariffDraft = {
  name: "Tarif Nasional 2026",
  gt_threshold: "60",
  rate_small: "0.05",
  rate_large: "0.10",
  is_active: true,
};

const STORAGE_KEY = "fishpro_pnbp_tariff_draft_v1";

function loadInitialTariff(): TariffDraft {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_TARIFF;
    const parsed = JSON.parse(raw) as Partial<TariffDraft>;
    return {
      name: typeof parsed.name === "string" && parsed.name.trim() ? parsed.name : DEFAULT_TARIFF.name,
      gt_threshold:
        typeof parsed.gt_threshold === "string" && parsed.gt_threshold !== ""
          ? parsed.gt_threshold
          : DEFAULT_TARIFF.gt_threshold,
      rate_small:
        typeof parsed.rate_small === "string" && parsed.rate_small !== ""
          ? parsed.rate_small
          : DEFAULT_TARIFF.rate_small,
      rate_large:
        typeof parsed.rate_large === "string" && parsed.rate_large !== ""
          ? parsed.rate_large
          : DEFAULT_TARIFF.rate_large,
      is_active: typeof parsed.is_active === "boolean" ? parsed.is_active : DEFAULT_TARIFF.is_active,
    };
  } catch {
    return DEFAULT_TARIFF;
  }
}

function formatRatePercent(rateDecimal: string): string {
  const num = Number(rateDecimal);
  if (!Number.isFinite(num) || num < 0) return "0%";
  const pct = Number((num * 100).toFixed(2));
  return `${pct}%`;
}

export function TariffConfigTab() {
  const [tariff, setTariff] = useState<TariffDraft>(loadInitialTariff);
  const [draft, setDraft] = useState<TariffDraft>(tariff);

  // Interactive PNBP calculator state (PP No. 85 Tahun 2021)
  const [simGt, setSimGt] = useState("45");
  const [simVolumeKg, setSimVolumeKg] = useState("1500");
  const [simPricePerKg, setSimPricePerKg] = useState("20000");

  const tariffModal = useCrudModal();

  const thresholdNum = Math.max(0, Number(tariff.gt_threshold) || 0);
  const rateSmallNum = Math.max(0, Number(tariff.rate_small) || 0);
  const rateLargeNum = Math.max(0, Number(tariff.rate_large) || 0);

  const simGtNum = Math.max(0, Number(simGt) || 0);
  const simVolumeNum = Math.max(0, Number(simVolumeKg) || 0);
  const simPriceNum = Math.max(0, Number(simPricePerKg) || 0);

  const isSmallBracket = simGtNum <= thresholdNum;
  const activeRate = isSmallBracket ? rateSmallNum : rateLargeNum;
  const pnkp = Math.round(simVolumeNum * simPriceNum);
  const estimatedPnbp = Math.round(pnkp * activeRate);

  const isModified =
    tariff.name !== DEFAULT_TARIFF.name ||
    tariff.gt_threshold !== DEFAULT_TARIFF.gt_threshold ||
    tariff.rate_small !== DEFAULT_TARIFF.rate_small ||
    tariff.rate_large !== DEFAULT_TARIFF.rate_large ||
    tariff.is_active !== DEFAULT_TARIFF.is_active;

  const persistTariff = (next: TariffDraft) => {
    setTariff(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota restrictions
    }
  };

  const handleOpenEdit = () => {
    setDraft(tariff);
    tariffModal.openModal();
  };

  const handleResetDefault = () => {
    setDraft(DEFAULT_TARIFF);
    persistTariff(DEFAULT_TARIFF);
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Primary Active Tariff Configuration Card */}
      <section className="bg-white dark:bg-[#0f1729] border border-[#E5E7EB] dark:border-[#1f2a42] rounded-xl p-5 sm:p-6 shadow-subtle">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-[#E5E7EB]/80 dark:border-[#1f2a42]">
          <div className="flex items-start gap-3">
            <span className="w-9 h-9 rounded-md bg-[#EEF2FF] dark:bg-indigo-500/15 text-[#2563eb] dark:text-[#5b94ff] flex items-center justify-center shrink-0 mt-0.5">
              <Receipt size={18} strokeWidth={2} aria-hidden="true" />
            </span>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="m-0 text-base font-bold text-strong tracking-tight">
                  Konfigurasi Tarif PNBP
                </h2>
                <StatusChip
                  label={tariff.is_active ? "Aktif" : "Nonaktif"}
                  size="sm"
                />
              </div>
              <p className="m-0 mt-1 text-xs sm:text-sm text-soft">
                Mengacu PP No. 85 Tahun 2021 · GT ≤ {thresholdNum}:{" "}
                <span className="font-semibold text-strong">
                  {formatRatePercent(tariff.rate_small)}
                </span>{" "}
                dan GT &gt; {thresholdNum}:{" "}
                <span className="font-semibold text-strong">
                  {formatRatePercent(tariff.rate_large)}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {isModified && (
              <button
                type="button"
                onClick={handleResetDefault}
                className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg border border-[#d9dee8] dark:border-[#2a3753] bg-white dark:bg-[#0f1729] hover:bg-[#f1f4f9] dark:hover:bg-[#141d33] text-xs sm:text-sm font-semibold text-strong cursor-pointer transition-colors"
              >
                <RotateCcw size={14} aria-hidden="true" />
                <span>Reset Standar</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleOpenEdit}
              className="inline-flex items-center gap-2 h-10 px-4 rounded-lg border-0 bg-[#2563eb] hover:bg-[#1d4ed8] dark:bg-[#5b94ff] dark:hover:bg-[#78a7ff] text-white text-xs sm:text-sm font-semibold cursor-pointer transition-colors"
            >
              <Pencil size={15} aria-hidden="true" />
              <span>Ubah Tarif</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-5">
          <div className="surface-inset border rounded-lg p-4">
            <div className="text-xs font-medium text-soft mb-1">
              Nama Skema Tarif
            </div>
            <div className="text-sm sm:text-base font-bold text-strong truncate">
              {tariff.name}
            </div>
            <div className="text-[11px] text-soft mt-1">
              Standar pascaproduksi KKP
            </div>
          </div>

          <div className="surface-inset border rounded-lg p-4">
            <div className="text-xs font-medium text-soft mb-1">
              Batas Tonase (GT)
            </div>
            <div className="text-sm sm:text-base font-bold text-strong tabular-nums">
              {thresholdNum} GT
            </div>
            <div className="text-[11px] text-soft mt-1">
              Pemisah kelas kapal kecil &amp; besar
            </div>
          </div>

          <div className="surface-inset border rounded-lg p-4">
            <div className="text-xs font-medium text-soft mb-1">
              Tarif GT Kecil (≤ {thresholdNum} GT)
            </div>
            <div className="text-base sm:text-lg font-extrabold text-[#2563eb] dark:text-[#5b94ff] tabular-nums">
              {formatRatePercent(tariff.rate_small)}
            </div>
            <div className="text-[11px] text-soft mt-1">
              Rasio indeks: {rateSmallNum}
            </div>
          </div>

          <div className="surface-inset border rounded-lg p-4">
            <div className="text-xs font-medium text-soft mb-1">
              Tarif GT Besar (&gt; {thresholdNum} GT)
            </div>
            <div className="text-base sm:text-lg font-extrabold text-amber-600 dark:text-amber-400 tabular-nums">
              {formatRatePercent(tariff.rate_large)}
            </div>
            <div className="text-[11px] text-soft mt-1">
              Rasio indeks: {rateLargeNum}
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Interactive Grid: Calculator + Regulatory Reference */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 bg-white dark:bg-[#0f1729] border border-[#E5E7EB] dark:border-[#1f2a42] rounded-xl p-5 sm:p-6 shadow-subtle flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center gap-2.5 mb-1">
              <span className="w-7 h-7 rounded-md bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <Calculator size={15} strokeWidth={2} aria-hidden="true" />
              </span>
              <h3 className="m-0 text-[15px] font-bold text-strong tracking-tight">
                Simulasi Perhitungan PNBP
              </h3>
            </div>
            <p className="m-0 text-xs text-soft">
              Hitung estimasi tagihan PNBP berdasarkan ukuran kapal (GT), volume
              hasil tangkapan, dan Harga Patokan Ikan (HPI).
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <TextField
              label="Ukuran Kapal (GT)"
              id="sim-gt"
              type="number"
              min="0"
              step="1"
              value={simGt}
              onChange={(e) => setSimGt(e.target.value)}
            />
            <TextField
              label="Volume Tangkapan (kg)"
              id="sim-vol"
              type="number"
              min="0"
              step="10"
              value={simVolumeKg}
              onChange={(e) => setSimVolumeKg(e.target.value)}
            />
            <TextField
              label="Harga Patokan / kg (Rp)"
              id="sim-hpi"
              type="number"
              min="0"
              step="1000"
              value={simPricePerKg}
              onChange={(e) => setSimPricePerKg(e.target.value)}
            />
          </div>

          <div className="surface-inset border rounded-lg p-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <div className="text-[11.5px] text-soft mb-0.5">
                Tarif Indeks Terpakai
              </div>
              <div className="text-sm font-bold text-strong tabular-nums">
                {Number((activeRate * 100).toFixed(2))}%
              </div>
              <div className="text-[11px] text-soft mt-0.5">
                {isSmallBracket
                  ? `Kelas Kecil (≤ ${thresholdNum} GT)`
                  : `Kelas Besar (> ${thresholdNum} GT)`}
              </div>
            </div>

            <div>
              <div className="text-[11.5px] text-soft mb-0.5">
                Nilai Produksi (PNKP)
              </div>
              <div className="text-sm font-bold text-strong tabular-nums">
                {formatRupiah(pnkp, false)}
              </div>
              <div className="text-[11px] text-soft mt-0.5">
                Volume × HPI
              </div>
            </div>

            <div>
              <div className="text-[11.5px] text-soft mb-0.5">
                Estimasi Tagihan PNBP
              </div>
              <div className="text-base font-extrabold text-[#2563eb] dark:text-[#5b94ff] tabular-nums">
                {formatRupiah(estimatedPnbp, false)}
              </div>
              <div className="text-[11px] text-soft mt-0.5">
                PNKP × {Number((activeRate * 100).toFixed(2))}%
              </div>
            </div>
          </div>
        </section>

        <section className="lg:col-span-5 bg-white dark:bg-[#0f1729] border border-[#E5E7EB] dark:border-[#1f2a42] rounded-xl p-5 sm:p-6 shadow-subtle flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-md bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <ShieldCheck size={15} strokeWidth={2} aria-hidden="true" />
              </span>
              <h3 className="m-0 text-[15px] font-bold text-strong tracking-tight">
                Ketentuan &amp; Rumus Tarif
              </h3>
            </div>

            <div className="surface-inset border rounded-lg p-3.5 text-xs font-mono text-strong leading-relaxed">
              PNBP = Volume (kg) × HPI (Rp/kg) × Tarif Indeks (%)
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between py-2 border-b border-[#E5E7EB]/80 dark:border-[#1f2a42]">
                <span className="text-soft">
                  Kapal Kecil (GT ≤ {thresholdNum})
                </span>
                <span className="font-bold text-strong tabular-nums">
                  Indeks {formatRatePercent(tariff.rate_small)}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-[#E5E7EB]/80 dark:border-[#1f2a42]">
                <span className="text-soft">
                  Kapal Besar (GT &gt; {thresholdNum})
                </span>
                <span className="font-bold text-strong tabular-nums">
                  Indeks {formatRatePercent(tariff.rate_large)}
                </span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-soft">Dasar Regulasi</span>
                <span className="font-semibold text-strong">
                  PP No. 85 Tahun 2021
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2.5 p-3 rounded-lg bg-blue-50/80 dark:bg-blue-950/30 border border-blue-200/70 dark:border-blue-800/50 text-[11.5px] leading-relaxed text-blue-900 dark:text-blue-200">
            <Info size={15} className="shrink-0 mt-0.5 text-[#2563eb] dark:text-[#5b94ff]" aria-hidden="true" />
            <span>
              Parameter di halaman ini disimpan sebagai pratinjau lokal browser
              untuk simulasi tarif; pencatatan PNBP resmi otomatis mengikuti
              tabel tarif aktif di server.
            </span>
          </div>
        </section>
      </div>

      {/* Edit Modal */}
      <CrudModal
        open={tariffModal.open}
        title="Ubah Parameter Tarif PNBP"
        subtitle="GT ≤ batas memakai tarif kecil, sedangkan GT > batas memakai tarif besar."
        onClose={tariffModal.closeModal}
        onSubmit={(e) => {
          e.preventDefault();
          persistTariff(draft);
          tariffModal.closeModal();
        }}
        submitLabel="Simpan Parameter"
      >
        <div className="flex flex-col gap-4">
          <TextField
            label="Nama Skema Tarif"
            id="tf-name"
            required
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
          />
          <TextField
            label="Batas Gross Tonnage (GT)"
            id="tf-gt"
            type="number"
            min="0"
            step="0.01"
            required
            value={draft.gt_threshold}
            onChange={(e) =>
              setDraft({ ...draft, gt_threshold: e.target.value })
            }
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <TextField
              label="Tarif GT Kecil (Desimal, mis. 0.05)"
              id="tf-s"
              type="number"
              formatThousand={false}
              min="0"
              max="1"
              step="0.0001"
              required
              value={draft.rate_small}
              onChange={(e) =>
                setDraft({ ...draft, rate_small: e.target.value })
              }
            />
            <TextField
              label="Tarif GT Besar (Desimal, mis. 0.10)"
              id="tf-l"
              type="number"
              formatThousand={false}
              min="0"
              max="1"
              step="0.0001"
              required
              value={draft.rate_large}
              onChange={(e) =>
                setDraft({ ...draft, rate_large: e.target.value })
              }
            />
          </div>
          <ToggleSwitch
            id="tf-status-toggle"
            checked={draft.is_active}
            onChange={(checked) => setDraft({ ...draft, is_active: checked })}
            label="Status Tarif Berlaku"
          />
        </div>
      </CrudModal>
    </div>
  );
}
