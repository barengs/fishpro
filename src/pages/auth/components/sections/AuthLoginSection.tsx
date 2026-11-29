import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2, Lock, User } from "lucide-react";
import { useToast } from "../../../../components/toast";
import { authService } from "../../../../services/auth";
import { loginSchema } from "../../../../utils/schemas";
import { resolveSafeRedirect } from "../../../../utils";
import type { useCaptainState } from "../../hooks/useCaptainState";

interface AuthLoginSectionProps {
  onNavigateTo: (path: string) => void;
  externalLoginUser?: string;
  statusNotice?: string | null;
  onDiveStart?: () => void;
  captain?: ReturnType<typeof useCaptainState>;
}

export function AuthLoginSection({
  onNavigateTo,
  externalLoginUser,
  statusNotice,
  onDiveStart,
  captain,
}: AuthLoginSectionProps) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const toast = useToast();

  const [loginUser, setLoginUser] = useState(externalLoginUser || "");
  const [loginPass, setLoginPass] = useState("");
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loginLoading, setLoginLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [capsLockActive, setCapsLockActive] = useState(false);

  useEffect(() => {
    if (externalLoginUser) {
      setLoginUser(externalLoginUser);
    }
  }, [externalLoginUser]);

  const redirectTarget = searchParams.get("redirect");

  const checkCapsLock = (e: React.KeyboardEvent) => {
    setCapsLockActive(e.getModifierState("CapsLock"));
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loginLoading || captain?.isLocked) return;

    setFormError(null);

    if (!loginUser.trim() || !loginPass) {
      setFormError("Lengkapi nama pengguna dan kata sandi.");
      captain?.triggerError();
      return;
    }

    const parsed = loginSchema.safeParse({
      username: loginUser,
      password: loginPass,
    });

    if (!parsed.success) {
      const firstMsg =
        parsed.error.issues[0]?.message || "Lengkapi nama pengguna dan kata sandi.";
      setFormError(firstMsg);
      captain?.triggerError();
      return;
    }

    setLoginLoading(true);
    captain?.triggerLoad();

    const startedAt = Date.now();
    try {
      const data = await authService.login(parsed.data);
      const elapsed = Date.now() - startedAt;
      const minLoadRemaining = Math.max(0, 900 - elapsed);

      const targetDashboard = authService.getDashboardUrl();
      const safeRedirect = resolveSafeRedirect(redirectTarget, targetDashboard);

      const reducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      window.setTimeout(() => {
        toast.success(`Selamat datang, ${data.username}.`);
        if (reducedMotion) {
          captain?.triggerSuccess(() => {
            navigate(safeRedirect, { replace: true });
          }, 200);
          return;
        }

        // Jalankan animasi sukses karakter + efek menyelam sebelum masuk ke dasbor
        captain?.triggerSuccess(() => {
          onDiveStart?.();
          window.setTimeout(() => {
            navigate(safeRedirect, { replace: true });
          }, 650);
        }, 750);
      }, minLoadRemaining);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Gagal masuk. Periksa lagi nama pengguna dan kata sandi Anda.";
      setFormError(message);
      toast.error(message);
      captain?.triggerError();
      setLoginLoading(false);
    }
  };

  const togglePasswordVisibility = () => {
    const next = !showLoginPass;
    setShowLoginPass(next);
    captain?.onPasswordToggle(next);
  };

  return (
    <section aria-labelledby="h-masuk">
      <h1 id="h-masuk" className="auth-card-title">
        Masuk ke FishPro
      </h1>
      <p className="auth-card-sub">
        Masuk dengan nama pengguna atau nomor registrasi.
      </p>

      {statusNotice && !formError && (
        <div role="status" className="auth-alert success mb-3.5">
          <CheckCircle2 size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
          <span>{statusNotice}</span>
        </div>
      )}

      {formError && (
        <div role="alert" className="auth-alert error mb-3.5">
          <AlertCircle size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
          <span>{formError}</span>
        </div>
      )}

      <form className="auth-form" onSubmit={handleLoginSubmit} noValidate>
        <div className="auth-field">
          <label htmlFor="m-user" className="auth-label">
            Nama pengguna atau nomor registrasi
          </label>
          <div className="auth-input-wrap">
            <span className="auth-input-icon" aria-hidden="true">
              <User size={16} />
            </span>
            <input
              type="text"
              id="m-user"
              className="auth-input has-icon"
              value={loginUser}
              onChange={(e) => {
                setLoginUser(e.target.value);
                if (formError) setFormError(null);
              }}
              onFocus={() => captain?.onTextFocus()}
              onBlur={() => captain?.onFieldBlur()}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck="false"
              placeholder="REG-0412 atau budi_samudera"
              disabled={loginLoading}
            />
          </div>
        </div>

        <div className="auth-field">
          <label htmlFor="m-pass" className="auth-label">
            Kata sandi
          </label>
          <div className="auth-input-wrap">
            <span className="auth-input-icon" aria-hidden="true">
              <Lock size={16} />
            </span>
            <input
              type={showLoginPass ? "text" : "password"}
              id="m-pass"
              className="auth-input has-icon has-toggle"
              value={loginPass}
              onChange={(e) => {
                setLoginPass(e.target.value);
                if (formError) setFormError(null);
              }}
              onFocus={() => captain?.onPasswordFocus(showLoginPass)}
              onBlur={() => captain?.onFieldBlur()}
              onKeyUp={checkCapsLock}
              autoComplete="current-password"
              placeholder="Masukkan kata sandi"
              disabled={loginLoading}
            />
            <button
              type="button"
              className="auth-pass-toggle"
              onClick={togglePasswordVisibility}
              onFocus={() => captain?.onPasswordFocus(showLoginPass)}
              onBlur={() => captain?.onFieldBlur()}
              aria-label={showLoginPass ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
              aria-pressed={showLoginPass}
              disabled={loginLoading}
            >
              {showLoginPass ? (
                <EyeOff size={16} aria-hidden="true" />
              ) : (
                <Eye size={16} aria-hidden="true" />
              )}
            </button>
          </div>
          {capsLockActive && (
            <span className="text-xs text-amber-300 font-medium">
              Caps Lock sedang aktif.
            </span>
          )}
        </div>

        <div className="auth-row-between">
          <label className="auth-checkbox-label">
            <input
              type="checkbox"
              className="auth-checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              disabled={loginLoading}
            />
            <span>Ingat saya selama 30 hari</span>
          </label>

          <button
            type="button"
            className="auth-link-btn"
            onClick={() => onNavigateTo("/reset-password")}
            onMouseEnter={() => captain?.onForgotHoverOrFocus()}
            onMouseLeave={() => captain?.onFieldBlur()}
            onFocus={() => captain?.onForgotHoverOrFocus()}
            onBlur={() => captain?.onFieldBlur()}
            disabled={loginLoading}
          >
            Lupa kata sandi?
          </button>
        </div>

        <button
          type="submit"
          className="auth-btn-primary"
          disabled={loginLoading}
        >
          {loginLoading && (
            <Loader2 size={16} className="animate-spin" aria-hidden="true" />
          )}
          <span>{loginLoading ? "Sedang masuk..." : "Masuk"}</span>
        </button>

        <p className="auth-switch-text">
          Belum punya akun?{" "}
          <button
            type="button"
            className="auth-link-btn"
            onClick={() => onNavigateTo("/register")}
            disabled={loginLoading}
          >
            Daftar sekarang
          </button>
        </p>
      </form>
    </section>
  );
}
