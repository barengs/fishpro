import { useEffect, useRef, useState } from "react";
import { CheckCircle2, MapPin, Send, ShieldAlert, X } from "lucide-react";
import type { WppPotentialItem } from "../../services/dashboard/types";
import { LoadingButtonContent } from "../ui";

interface WppRelocationModalProps {
  selectedRelocation: WppPotentialItem;
  shipName?: string;
  shipReg?: string;
  currentWpp: string;
  onClose: () => void;
}

export function WppRelocationModal({
  selectedRelocation,
  shipName,
  shipReg,
  currentWpp,
  onClose,
}: WppRelocationModalProps) {
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  const handleConfirmRelocation = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 800));
      setSuccessMsg(
        `Permohonan mutasi kapal ke WPP ${selectedRelocation.wpp_code} (${selectedRelocation.ocean}) berhasil diajukan! Menunggu verifikasi regulator KKP.`,
      );
      closeTimerRef.current = setTimeout(() => {
        onClose();
      }, 2500);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#09090B]/35 backdrop-blur-[2px] animate-in fade-in duration-150"
    >
      <div className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-slate-800 rounded-xl w-full max-w-md p-5 sm:p-6 shadow-popover relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup modal"
          className="absolute top-4 right-4 text-subtext hover:text-ink dark:text-slate-400 dark:hover:text-white p-1 rounded-md hover:bg-[#F9FAFB] dark:hover:bg-slate-800 transition-colors border-none bg-transparent cursor-pointer"
        >
          <X size={18} />
        </button>

        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-8 h-8 rounded-md bg-[#F9FAFB] dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 text-charcoal dark:text-slate-200 flex items-center justify-center shrink-0">
            <MapPin size={16} />
          </div>
          <div>
            <h3 className="m-0 text-base font-bold text-ink dark:text-white">
              Permohonan Mutasi WPP
            </h3>
            <p className="m-0 text-xs text-subtext dark:text-slate-400">
              Ajukan perpindahan zona tangkapan ke regulator KKP.
            </p>
          </div>
        </div>

        {successMsg ? (
          <div className="p-3.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs flex items-center gap-3">
            <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
        ) : (
          <form onSubmit={handleConfirmRelocation} className="flex flex-col gap-3.5">
            <div className="p-3 rounded-lg bg-[#F9FAFB] dark:bg-slate-800/60 border border-[#E5E7EB] dark:border-slate-800 text-xs flex flex-col gap-1.5">
              <div className="flex justify-between">
                <span className="text-subtext dark:text-slate-400">Kapal:</span>
                <span className="font-semibold text-ink dark:text-white">
                  {shipName || "Armada Utama"} ({shipReg || "REG-AKTIF"})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-subtext dark:text-slate-400">WPP Asal Saat Ini:</span>
                <span className="font-semibold text-ink dark:text-white">{currentWpp}</span>
              </div>
              <div className="flex justify-between border-t border-[#E5E7EB] dark:border-slate-800 pt-1.5">
                <span className="text-subtext dark:text-slate-400">WPP Tujuan Rekomendasi:</span>
                <span className="font-semibold text-brand-600 dark:text-brand-400">
                  WPP {selectedRelocation.wpp_code} ({selectedRelocation.ocean})
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink dark:text-white mb-1">
                Alasan Pengajuan Pemindahan:
              </label>
              <textarea
                rows={2}
                defaultValue={`Mengoptimalkan tangkapan mengikuti musim puncak biomassa di WPP ${selectedRelocation.wpp_code} (Potensi AI: ${selectedRelocation.score}%).`}
                className="w-full text-xs p-2.5 rounded-md border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-800 text-ink dark:text-white focus:outline-hidden focus:border-brand-600"
              />
            </div>

            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-900/50 text-[11px] text-amber-800 dark:text-amber-300">
              <ShieldAlert size={14} className="shrink-0" />
              <span>
                Pengajuan ini akan diperiksa oleh pengawas pelabuhan sesuai sisa kuota di WPP tujuan.
              </span>
            </div>

            <div className="flex items-center justify-end gap-2 mt-2">
              <button
                type="button"
                disabled={submitting}
                onClick={onClose}
                className="px-3 py-1.5 rounded-md border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-gray-50 text-xs font-medium text-ink dark:text-white cursor-pointer disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                aria-busy={submitting || undefined}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-subtle disabled:opacity-50 cursor-pointer"
              >
                <LoadingButtonContent
                  loading={submitting}
                  spinnerSize={14}
                  gapClassName="gap-1.5"
                >
                  <Send size={13} />
                  <span>Kirim Permohonan</span>
                </LoadingButtonContent>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
