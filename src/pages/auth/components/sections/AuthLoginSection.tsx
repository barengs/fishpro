import React, { useState } from "react";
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

function focusField(id: string) {
  window.setTimeout(() => {
    document.getElementById(id)?.focus();
  }, 20);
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
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [capsLockActive, setCapsLockActive] = useState(false);

  const redirectTarget = searchParams.get("redirect");

  const clearFieldError = (key: string) => {
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const checkCapsLock = (e: React.KeyboardEvent) => {
    setCapsLockActive(e.getModifierState("CapsLock"));
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loginLoading || captain?.isLocked) return;

    const errors: Record<string, string> = {};
    let firstInvalidId = "";

    if (!loginUser.trim()) {
      errors.loginUser = "Isi nama pengguna atau nomor registrasi.";
      firstInvalidId = firstInvalidId || "m-user";
    }
    if (!loginPass) {
      errors.loginPass = "Isi kata sandi akun Anda.";
      firstInvalidId = firstInvalidId || "m-pass";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      captain?.triggerError();
      focusField(firstInvalidId);
      return;
    }

    const parsed = loginSchema.safeParse({
      username: loginUser,
      password: loginPass,
    });

    if (!parsed.success) {
      const zErrors: Record<string, string> = {};
      let firstId = "";
      parsed.error.issues.forEach((issue) => {
        const path = issue.path[0];
        if (path === "username" && !zErrors.loginUser) {
          zErrors.loginUser = issue.message;
          firstId = firstId || "m-user";
        }
        if (path === "password" && !zErrors.loginPass) {
          zErrors.loginPass = issue.message;
          firstId = firstId || "m-pass";
        }
      });
      setFieldErrors(zErrors);
      captain?.triggerError();
      focusField(firstId || "m-user");
      return;
    }

    setFieldErrors({});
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
      setFieldErrors({ loginPass: message });
      toast.error(message);
      captain?.triggerError();
      setLoginLoading(false);
      focusField("m-pass");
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

      {statusNotice && (
        <div role="status" className="auth-alert success mb-3.5">
          <CheckCircle2 size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
          <span>{statusNotice}</span>
        </div>
      )}

      <form className="auth-form" onSubmit={handleLoginSubmit} noValidate>
        <div className="auth-field">
          <label htmlFor="m-user" className="auth-label">
            Nama pengguna atau nomor registrasi
            <span className="auth-req" aria-hidden="true">*</span>
          </label>
          <div className="auth-input-wrap">
            <span className="auth-input-icon" aria-hidden="true">
              <User size={16} />
            </span>
            <input
              type="text"
              id="m-user"
              className={`auth-input has-icon ${fieldErrors.loginUser ? "invalid" : ""}`}
              aria-invalid={Boolean(fieldErrors.loginUser)}
              value={loginUser}
              onChange={(e) => {
                setLoginUser(e.target.value);
                clearFieldError("loginUser");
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
          {fieldErrors.loginUser && (
            <p className="auth-field-error" role="alert">
              <AlertCircle size={13} className="shrink-0" aria-hidden="true" />
              <span>{fieldErrors.loginUser}</span>
            </p>
          )}
        </div>

        <div className="auth-field">
          <label htmlFor="m-pass" className="auth-label">
            Kata sandi
            <span className="auth-req" aria-hidden="true">*</span>
          </label>
          <div className="auth-input-wrap">
            <span className="auth-input-icon" aria-hidden="true">
              <Lock size={16} />
            </span>
            <input
              type={showLoginPass ? "text" : "password"}
              id="m-pass"
              className={`auth-input has-icon has-toggle ${fieldErrors.loginPass ? "invalid" : ""}`}
              aria-invalid={Boolean(fieldErrors.loginPass)}
              value={loginPass}
              onChange={(e) => {
                setLoginPass(e.target.value);
                clearFieldError("loginPass");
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
          {fieldErrors.loginPass && (
            <p className="auth-field-error" role="alert">
              <AlertCircle size={13} className="shrink-0" aria-hidden="true" />
              <span>{fieldErrors.loginPass}</span>
            </p>
          )}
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
