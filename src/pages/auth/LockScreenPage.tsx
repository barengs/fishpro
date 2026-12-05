import { useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { LoadingButtonContent, Logo } from "../../components/ui";
import { useToast } from "../../components/toast";
import { authService, getUserDisplayInfo } from "../../services/auth";
import { parseLoginAccountBlock } from "./components/loginAccountFeedback";

/**
 * Full-screen session lock view styled after DropX Admin's Lock Screen,
 * verifying the current user's password via `authService.login` before unlocking.
 */
export function LockScreenPage() {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const navigate = useNavigate();
  const toast = useToast();

  if (!authService.isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }

  if (!authService.isScreenLocked()) {
    return <Navigate to={authService.getDashboardUrl()} replace />;
  }

  const userInfo = getUserDisplayInfo();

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
      const target =
        authService.getLockedReturnTo() || authService.getDashboardUrl();
      authService.clearScreenLock();
      toast.success("Sesi berhasil dibuka kembali.");
      navigate(target, { replace: true });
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
    <div className="min-h-screen w-full bg-[#F8FAFC] dark:bg-[#0b1220] relative overflow-hidden flex flex-col justify-between px-4 py-8">
      {/* Subtle ambient background glow matching DropX Lock Screen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_25%,rgba(99,102,241,0.06),transparent_45%),radial-gradient(circle_at_75%_70%,rgba(6,182,212,0.05),transparent_45%)]"
      />

      <div aria-hidden="true" />

      <div className="relative z-10 w-full max-w-[340px] mx-auto flex flex-col items-center text-center">
        {/* Brand Header */}
        <div className="flex flex-col items-center mb-6">
          <Logo variant="light" size={30} />
          <span className="text-[10px] font-semibold tracking-[0.14em] uppercase text-faint dark:text-slate-400 mt-1">
            Tata Kelola Perikanan
          </span>
        </div>

        {/* Circular Initials Avatar */}
        <div className="w-16 h-16 rounded-full bg-[#E0E7FF] dark:bg-indigo-500/20 text-[#4F46E5] dark:text-indigo-300 font-bold text-xl flex items-center justify-center shadow-subtle">
          {userInfo.initials}
        </div>

        <h1 className="m-0 mt-4 text-[18px] font-bold text-ink dark:text-white tracking-tight">
          {userInfo.name}
        </h1>
        <p className="m-0 mt-1 text-[13px] text-subtext dark:text-slate-400">
          Sesi Anda sedang dikunci
        </p>

        <form onSubmit={handleUnlock} className="w-full mt-6 space-y-3.5">
          <div>
            <label
              htmlFor="lock-screen-password"
              className="block text-center text-[12.5px] font-semibold text-ink dark:text-slate-200 mb-2"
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
                className="w-full h-10 px-3.5 pr-10 rounded-lg border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-[#111827] text-[13.5px] text-ink dark:text-white placeholder:text-faint focus:outline-none focus:border-[#6366F1] focus:ring-2 focus:ring-indigo-500/20 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={
                  showPassword
                    ? "Sembunyikan kata sandi"
                    : "Tampilkan kata sandi"
                }
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-subtext hover:text-ink dark:text-slate-400 dark:hover:text-white border-0 bg-transparent cursor-pointer"
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          {errorMsg && (
            <p className="m-0 text-[12px] font-medium text-rose-600 dark:text-rose-400">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            aria-busy={submitting || undefined}
            className="w-full h-10 rounded-lg border-0 bg-[#6366F1] hover:bg-[#4F46E5] disabled:opacity-60 text-white text-[13.5px] font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-subtle"
          >
            <LoadingButtonContent loading={submitting} spinnerSize={15}>
              <span>Buka Kunci</span>
            </LoadingButtonContent>
          </button>

          <button
            type="button"
            onClick={handleSwitchAccount}
            className="w-full py-1.5 text-[12px] font-medium text-subtext hover:text-ink dark:text-slate-400 dark:hover:text-white border-0 bg-transparent cursor-pointer transition-colors"
          >
            Keluar &amp; masuk dengan akun lain
          </button>
        </form>
      </div>

      <footer className="relative z-10 text-center text-[12px] text-subtext dark:text-slate-400">
        © {new Date().getFullYear()} FishPro · Sistem Pengawasan Perikanan Nasional
      </footer>
    </div>
  );
}
