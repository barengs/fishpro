import { useEffect, useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Clock, Eye, EyeOff } from "lucide-react";
import { LoadingButtonContent, Logo } from "../ui";
import { useToast } from "../toast";
import { authService, getUserDisplayInfo } from "../../services/auth";
import { isReducedMotionPreferred } from "../../utils/lenis";
import { parseLoginAccountBlock } from "../../pages/auth/components/loginAccountFeedback";

function formatLockTimestamp(iso: string | null, includeSeconds = false): string {
  if (!iso) return "";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "";
  const datePart = parsed.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const timePart = parsed.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    ...(includeSeconds ? { second: "2-digit" } : {}),
  });
  return `${datePart}, ${timePart}`;
}

function formatElapsedDuration(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;

  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");

  if (hours > 0) {
    return `${String(hours).padStart(2, "0")}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

/**
 * Translucent frosted-glass session lock overlay rendered above the blurred
 * active dashboard with smooth enter/exit lock and unlock transitions.
 */
export function LockScreenOverlay() {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lockedAtIso] = useState<string | null>(() =>
    authService.isAuthenticated() && authService.isScreenLocked()
      ? authService.ensureLockedAt()
      : null,
  );
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  useEffect(() => {
    if (!lockedAtIso) return;
    const intervalId = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, [lockedAtIso]);

  const userInfo = getUserDisplayInfo();
  const lockedTimeText = formatLockTimestamp(lockedAtIso);
  const lockedFullTimeText = formatLockTimestamp(lockedAtIso, true);
  const lockedAtMs = lockedAtIso ? Date.parse(lockedAtIso) : NaN;
  const elapsedText = !Number.isNaN(lockedAtMs)
    ? formatElapsedDuration((nowMs - lockedAtMs) / 1000)
    : "00:00";

  const reduced = isReducedMotionPreferred();
  const backdropDuration = reduced ? 0.01 : 0.34;
  const contentDuration = reduced ? 0.01 : 0.32;

  const handleUnlock = async (e: FormEvent) => {
    e.preventDefault();
    if (!password.trim()) {
      setErrorMsg("Masukkan kata sandi Anda terlebih dahulu.");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      await authService.login({
        username: userInfo.username,
        password,
      });
      const returnTo = authService.getLockedReturnTo();
      authService.clearScreenLock();
      toast.success("Sesi berhasil dibuka kembali.");

      const currentPath = `${location.pathname}${location.search}`;
      if (
        returnTo &&
        returnTo !== currentPath &&
        returnTo !== "/lock-screen" &&
        /^\/(?!\/|\\)/.test(returnTo)
      ) {
        navigate(returnTo, { replace: true });
      }
    } catch (err: unknown) {
      const blocked = parseLoginAccountBlock(err);
      setErrorMsg(
        blocked
          ? blocked.message
          : "Kata sandi tidak sesuai. Silakan coba lagi.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSwitchAccount = async () => {
    await authService.logout();
    navigate("/login", { replace: true });
  };

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Layar sesi terkunci"
      data-lenis-prevent
      initial={{ opacity: 0, backdropFilter: "blur(0px)" }}
      animate={{ opacity: 1, backdropFilter: "blur(12px)" }}
      exit={{ opacity: 0, backdropFilter: "blur(0px)" }}
      transition={{ duration: backdropDuration, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-[200] overflow-y-auto flex flex-col justify-between px-4 py-8 bg-[radial-gradient(circle_at_center,rgba(248,250,252,0.82)_0%,rgba(248,250,252,0.50)_52%,rgba(248,250,252,0.28)_100%)] dark:bg-[radial-gradient(circle_at_center,rgba(11,18,32,0.86)_0%,rgba(11,18,32,0.62)_52%,rgba(11,18,32,0.42)_100%)]"
    >
      <div aria-hidden="true" />

      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 18 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 1.04, y: -16 }}
        transition={{ duration: contentDuration, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-[440px] mx-auto px-2 flex flex-col items-center text-center"
      >
        {/* Brand Header */}
        <div className="flex flex-col items-center mb-7">
          <Logo variant="light" size={38} />
          <span className="text-[11px] font-semibold tracking-[0.14em] uppercase text-faint dark:text-slate-400 mt-1.5">
            Tata Kelola Perikanan
          </span>
        </div>

        {/* Circular Initials Avatar */}
        <div className="w-20 h-20 rounded-full bg-[#E0E7FF]/90 dark:bg-indigo-500/25 text-[#4F46E5] dark:text-indigo-300 font-bold text-2xl flex items-center justify-center shadow-subtle backdrop-blur-md">
          {userInfo.initials}
        </div>

        <h1 className="m-0 mt-5 text-[22px] font-bold text-ink dark:text-white tracking-tight">
          {userInfo.name}
        </h1>
        <p className="m-0 mt-1 text-[14.5px] text-subtext dark:text-slate-300">
          Sesi Anda sedang dikunci
        </p>

        {lockedTimeText && (
          <div
            className="mt-4 flex flex-col items-center gap-1.5"
            title={`Waktu sesi mulai dikunci: ${lockedFullTimeText}`}
          >
            <div
              className="text-4xl sm:text-5xl font-extrabold font-mono tracking-tight text-[#4F46E5] dark:text-indigo-300 tabular-nums leading-none drop-shadow-2xs"
              aria-label={`Durasi terkunci ${elapsedText}`}
            >
              {elapsedText}
            </div>
            <div className="inline-flex items-center gap-1.5 text-[13px] font-medium text-subtext dark:text-slate-300">
              <Clock
                size={13.5}
                className="text-[#6366F1] dark:text-indigo-400 shrink-0"
                aria-hidden="true"
              />
              <span>Dikunci sejak {lockedTimeText}</span>
            </div>
          </div>
        )}

        <form onSubmit={handleUnlock} className="w-full mt-6 space-y-4">
          <div>
            <label
              htmlFor="lock-screen-password"
              className="block text-center text-[13.5px] font-semibold text-ink dark:text-slate-200 mb-2"
            >
              Kata Sandi
            </label>
            <div className="relative">
              <input
                id="lock-screen-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="Masukkan kata sandi Anda"
                autoFocus
                autoComplete="current-password"
                className="w-full h-12 px-4 pr-11 rounded-lg border border-slate-200/90 dark:border-slate-700/80 bg-white/85 dark:bg-[#111827]/80 backdrop-blur-md text-[15px] text-ink dark:text-white placeholder:text-faint focus:outline-none focus:border-[#6366F1] focus:ring-2 focus:ring-indigo-500/20 transition-all shadow-2xs"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={
                  showPassword
                    ? "Sembunyikan kata sandi"
                    : "Tampilkan kata sandi"
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-subtext hover:text-ink dark:text-slate-400 dark:hover:text-white border-0 bg-transparent cursor-pointer"
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          {errorMsg && (
            <p className="m-0 text-[13px] font-medium text-rose-600 dark:text-rose-400">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            aria-busy={submitting || undefined}
            className="w-full h-12 rounded-lg border-0 bg-[#6366F1] hover:bg-[#4F46E5] disabled:opacity-60 text-white text-[15px] font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-subtle"
          >
            <LoadingButtonContent loading={submitting} spinnerSize={17}>
              <span>Buka Kunci</span>
            </LoadingButtonContent>
          </button>

          <button
            type="button"
            onClick={handleSwitchAccount}
            className="w-full py-2 text-[13px] font-medium text-subtext hover:text-ink dark:text-slate-300 dark:hover:text-white border-0 bg-transparent cursor-pointer transition-colors"
          >
            Keluar &amp; masuk dengan akun lain
          </button>
        </form>
      </motion.div>

      <motion.footer
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 8 }}
        transition={{ duration: contentDuration, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 text-center text-[13px] text-subtext dark:text-slate-400"
      >
        © {new Date().getFullYear()} FishPro · Sistem Pengawasan Perikanan Nasional
      </motion.footer>
    </motion.div>
  );
}
