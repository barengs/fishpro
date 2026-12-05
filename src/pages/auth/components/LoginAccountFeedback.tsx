import { useEffect } from "react";
import { createPortal } from "react-dom";
import { AlertCircle, ShieldOff, X } from "lucide-react";
import type {
  LoginAccountBlockKind,
  LoginAccountBlockState,
} from "./loginAccountFeedback";

interface AccountStatusPopupProps {
  state: LoginAccountBlockState | null;
  onClose: () => void;
}

const POPUP_THEME: Record<
  LoginAccountBlockKind,
  {
    iconBg: string;
    cardBorder: string;
    userPill: string;
    statusLabel: string;
    Icon: typeof AlertCircle;
  }
> = {
  pending: {
    iconBg:
      "bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800",
    cardBorder: "border-blue-200 dark:border-blue-800/70",
    userPill:
      "bg-blue-50 dark:bg-blue-950/45 border border-blue-200 dark:border-blue-800/70 text-blue-700 dark:text-blue-300",
    statusLabel: "Menunggu Verifikasi Admin",
    Icon: AlertCircle,
  },
  inactive: {
    iconBg:
      "bg-rose-50 dark:bg-rose-950/50 text-[#e11d48] dark:text-rose-400 border border-rose-200 dark:border-rose-900",
    cardBorder: "border-rose-200/80 dark:border-rose-900/60",
    userPill:
      "bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/70 text-rose-700 dark:text-rose-300",
    statusLabel: "Status Nonaktif",
    Icon: ShieldOff,
  },
};

export function AccountStatusPopup({
  state,
  onClose,
}: AccountStatusPopupProps) {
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

  const theme = POPUP_THEME[state.kind];
  const StatusIcon = theme.Icon;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-status-popup-title"
    >
      <div
        className="absolute inset-0 bg-[#09090B]/40 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div
        className={`relative w-full max-w-[440px] rounded-[18px] bg-white dark:bg-[#0f1729] border ${theme.cardBorder} shadow-2xl p-6 z-10`}
      >
        <div className="flex items-start gap-3.5">
          <div
            className={`w-11 h-11 rounded-full ${theme.iconBg} flex items-center justify-center shrink-0`}
          >
            <StatusIcon size={22} strokeWidth={2.1} aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#64748b] dark:text-[#94a3b8]">
              {theme.statusLabel}
            </span>
            <h2
              id="account-status-popup-title"
              className="m-0 mt-0.5 text-base font-bold text-[#0f172a] dark:text-[#e8edf7] tracking-tight"
            >
              {state.title}
            </h2>
            {state.username && (
              <div
                className={`mt-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-[12px] font-semibold font-mono ${theme.userPill}`}
              >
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
