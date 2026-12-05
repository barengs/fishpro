import { useEffect } from "react";
import { createPortal } from "react-dom";
import { Clock, ShieldOff } from "lucide-react";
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
    userPill: string;
    Icon: typeof Clock;
  }
> = {
  pending: {
    iconBg:
      "bg-[#fef3c7] dark:bg-amber-950/55 text-[#b45309] dark:text-amber-400",
    userPill:
      "bg-[#eff6ff] dark:bg-blue-950/50 text-[#2563eb] dark:text-blue-300",
    Icon: Clock,
  },
  inactive: {
    iconBg:
      "bg-[#ffe4e6] dark:bg-rose-950/55 text-[#e11d48] dark:text-rose-400",
    userPill:
      "bg-rose-50 dark:bg-rose-950/45 text-[#e11d48] dark:text-rose-300",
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
      <div className="relative w-full max-w-[440px] rounded-[20px] bg-white dark:bg-[#0f1729] border border-[#e8ebf0] dark:border-[#1f2a42] shadow-2xl p-6 z-10">
        <div className="flex items-center gap-3.5">
          <div
            className={`w-12 h-12 rounded-[14px] ${theme.iconBg} flex items-center justify-center shrink-0`}
          >
            <StatusIcon size={22} strokeWidth={2} aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <h2
              id="account-status-popup-title"
              className="m-0 text-[16.5px] font-bold text-[#0f172a] dark:text-[#e8edf7] tracking-tight leading-snug"
            >
              {state.title}
            </h2>
            {state.username && (
              <div
                className={`mt-1.5 inline-flex items-center px-3 py-0.5 rounded-full text-[12.5px] font-medium font-mono ${theme.userPill}`}
              >
                @{state.username}
              </div>
            )}
          </div>
        </div>

        <p className="m-0 mt-4 text-[14px] text-[#475569] dark:text-[#98a6c0] leading-relaxed">
          {state.message}
        </p>

        <div className="flex justify-end mt-6">
          <button
            type="button"
            onClick={onClose}
            className="h-[40px] px-6 rounded-[10px] border-0 bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-sm font-semibold cursor-pointer transition-colors"
          >
            Mengerti
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
