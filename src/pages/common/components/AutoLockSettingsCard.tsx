import { useState, type FormEvent } from "react";
import { Clock } from "lucide-react";
import { useToast } from "../../../components/toast";
import {
  AlertBanner,
  LoadingButtonContent,
  SelectField,
  TextField,
} from "../../../components/ui";
import { authService } from "../../../services/auth";
import { extractApiError, resolvePresetFromMinutes } from "../profileHelpers";

export interface AutoLockSettingsCardProps {
  autoLockMinutes: number;
  onAutoLockUpdated: (minutes: number) => void;
}

export function AutoLockSettingsCard({
  autoLockMinutes,
  onAutoLockUpdated,
}: AutoLockSettingsCardProps) {
  const toast = useToast();

  const [initialLock] = useState(() =>
    resolvePresetFromMinutes(autoLockMinutes),
  );
  const [autoLockPreset, setAutoLockPreset] = useState<string>(
    initialLock.preset,
  );
  const [autoLockCustomMinutes, setAutoLockCustomMinutes] = useState<string>(
    initialLock.customValue,
  );
  const [savingAutoLock, setSavingAutoLock] = useState(false);
  const [autoLockError, setAutoLockError] = useState<string | null>(null);

  const parsedCustomLockMinutes = parseInt(autoLockCustomMinutes || "0", 10);
  const effectiveAutoLockMinutes =
    autoLockPreset === "custom"
      ? Number.isFinite(parsedCustomLockMinutes)
        ? parsedCustomLockMinutes
        : 0
      : parseInt(autoLockPreset, 10) || 0;

  const handleAutoLockSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAutoLockError(null);

    if (
      autoLockPreset === "custom" &&
      (!Number.isFinite(parsedCustomLockMinutes) ||
        parsedCustomLockMinutes < 1 ||
        parsedCustomLockMinutes > 1440)
    ) {
      setAutoLockError(
        "Masukkan durasi kustom antara 1 hingga 1.440 menit (24 jam).",
      );
      return;
    }

    const minutesToSave =
      autoLockPreset === "custom"
        ? parsedCustomLockMinutes
        : Math.max(0, parseInt(autoLockPreset, 10) || 0);

    setSavingAutoLock(true);
    try {
      await authService.updateProfile({ auto_lock_minutes: minutesToSave });
      onAutoLockUpdated(minutesToSave);
      toast.success(
        minutesToSave > 0
          ? `Kunci layar otomatis diatur ke ${minutesToSave} menit.`
          : "Kunci layar otomatis dinonaktifkan.",
      );
    } catch (err) {
      setAutoLockError(
        extractApiError(err, "Gagal menyimpan pengaturan kunci layar otomatis."),
      );
    } finally {
      setSavingAutoLock(false);
    }
  };

  return (
    <section className="bg-white dark:bg-[#0f1729] border border-[#E5E7EB] dark:border-[#1f2a42] rounded-xl p-5 sm:p-6 shadow-subtle">
      <div className="mb-4">
        <h3 className="m-0 text-[15px] font-bold text-ink dark:text-white">
          Kunci Layar Otomatis
        </h3>
        <p className="m-0 mt-1 text-[12.5px] text-subtext dark:text-slate-400">
          Kunci sesi layar secara otomatis setelah tidak ada aktivitas selama durasi yang dipilih (tersimpan di server untuk semua perangkat Anda).
        </p>
      </div>

      <form onSubmit={handleAutoLockSubmit} className="space-y-4">
        <AlertBanner
          variant="error"
          message={autoLockError || ""}
          onDismiss={() => setAutoLockError(null)}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
          <SelectField
            id="page-settings-autolock-preset"
            label="Batas Waktu Menganggur"
            value={autoLockPreset}
            disabled={savingAutoLock}
            onChange={(e) => {
              setAutoLockError(null);
              setAutoLockPreset(e.target.value);
            }}
            options={[
              { value: "0", label: "Nonaktif (hanya kunci manual)" },
              { value: "1", label: "1 menit" },
              { value: "5", label: "5 menit" },
              { value: "10", label: "10 menit" },
              { value: "15", label: "15 menit" },
              { value: "30", label: "30 menit" },
              { value: "60", label: "60 menit (1 jam)" },
              { value: "custom", label: "Atur menit kustom..." },
            ]}
          />

          {autoLockPreset === "custom" && (
            <TextField
              id="page-settings-autolock-custom"
              type="number"
              formatThousand={false}
              min={1}
              max={1440}
              label="Durasi Kustom (Menit)"
              disabled={savingAutoLock}
              value={autoLockCustomMinutes}
              onChange={(e) => {
                setAutoLockError(null);
                setAutoLockCustomMinutes(e.target.value);
              }}
              placeholder="Contoh: 12"
              hint="Rentang 1 hingga 1.440 menit (24 jam)."
            />
          )}
        </div>

        <div className="p-3 rounded-lg surface-inset border border-fco-border-subtle dark:border-fco-border-dark flex items-center gap-2.5 text-xs text-soft">
          <Clock
            size={15}
            className="text-[#4F46E5] dark:text-indigo-400 shrink-0"
            aria-hidden="true"
          />
          <span>
            {effectiveAutoLockMinutes > 0 ? (
              <>
                Layar akan terkunci otomatis setelah{" "}
                <strong className="text-strong tabular-nums">
                  {effectiveAutoLockMinutes} menit
                </strong>{" "}
                tanpa aktivitas.
              </>
            ) : (
              "Kunci layar otomatis sedang nonaktif. Anda masih bisa mengunci secara manual dari menu profil."
            )}
          </span>
        </div>

        <div className="flex justify-start pt-1">
          <button
            type="submit"
            disabled={savingAutoLock}
            aria-busy={savingAutoLock || undefined}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border-0 bg-[#4F46E5] hover:bg-[#4338CA] disabled:opacity-60 text-[13px] font-semibold text-white cursor-pointer transition-colors shadow-subtle"
          >
            <LoadingButtonContent loading={savingAutoLock} spinnerSize={15}>
              <span>Simpan Pengaturan</span>
            </LoadingButtonContent>
          </button>
        </div>
      </form>
    </section>
  );
}
