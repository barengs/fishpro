import { useEffect } from "react";
import { createPortal } from "react-dom";
import { AlertCircle, ShieldOff, X } from "lucide-react";
import type { LoginAccountBlockState } from "./loginAccountFeedback";

interface PendingVerificationNoticeProps {
  title?: string;
  message: string;
  username?: string;
  onClose?: () => void;
}

export function PendingVerificationNotice({
  title = "Akun Masih Dalam Tahap Proses",
  message,
  username,
  onClose,
}: PendingVerificationNoticeProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="mb-4 rounded-xl border border-blue-200 dark:border-blue-800/70 bg-blue-50/90 dark:bg-blue-950/35 px-3.5 py-3 text-left"
    >
      <div className="flex items-start gap-2.5">
        <div className="w-7 h-7 rounded-full bg-blue-100 dark:bg-blue-900/60 text-blue-600 dark:text-blue-300 flex items-center justify-center shrink-0 mt-0.5">
          <AlertCircle size={16} strokeWidth={2.2} aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="m-0 text-[13px] font-bold text-blue-950 dark:text-blue-100 leading-snug">
              {title}
            </p>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup informasi"
                className="p-0.5 rounded-md border-0 bg-transparent text-blue-600 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 cursor-pointer shrink-0"
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>
          {username && (
            <p className="m-0 mt-1 text-[11.5px] font-semibold text-blue-800 dark:text-blue-300">
              Akun: <span className="font-mono">@{username}</span>
            </p>
          )}
          <p className="m-0 mt-1 text-[12.5px] text-blue-900/90 dark:text-blue-200/90 leading-relaxed">
            {message}
          </p>
        </div>
      </div>
    </div>
  );
}

interface InactiveAccountPopupProps {
  state: LoginAccountBlockState | null;
  onClose: () => void;
}

export function InactiveAccountPopup({
  state,
  onClose,
}: InactiveAccountPopupProps) {
  useEffect(() => {
    if (!state) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [state, onClose]);

  if (!state) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="inactive-account-popup-title"
    >
      <div
        className="absolute inset-0 bg-[#09090B]/40 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div className="relative w-full max-w-[430px] rounded-[18px] bg-white dark:bg-[#0f1729] border border-[#e8ebf0] dark:border-[#1f2a42] shadow-2xl p-6 z-10">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-[12px] bg-rose-50 dark:bg-rose-950/50 text-[#e11d48] dark:text-rose-400 border border-rose-100 dark:border-rose-900 flex items-center justify-center shrink-0">
            <ShieldOff size={21} strokeWidth={2.1} aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <h2
              id="inactive-account-popup-title"
              className="m-0 text-base font-bold text-[#0f172a] dark:text-[#e8edf7] tracking-tight"
            >
              {state.title}
            </h2>
            {state.username && (
              <div className="mt-2 inline-flex items-center px-2.5 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/70 text-[12px] font-semibold font-mono text-rose-700 dark:text-rose-300">
                @{state.username}
              </div>
            )}
            <p className="m-0 mt-2.5 text-[13.5px] text-[#475569] dark:text-[#98a6c0] leading-relaxed">
              {state.message}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup popup"
            className="p-1 rounded-lg border-0 bg-transparent text-[#64748b] hover:bg-[#f1f5f9] dark:text-[#94a3b8] dark:hover:bg-[#1e293b] cursor-pointer shrink-0"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="flex justify-end mt-6">
          <button
            type="button"
            onClick={onClose}
            className="h-[40px] px-5 rounded-[10px] border-0 bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-sm font-semibold cursor-pointer transition-colors"
          >
            Mengerti
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
