import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
} from "lucide-react";
import { useToast } from "../../../../components/toast";
import { authService } from "../../../../services/auth";
import type { useCaptainState } from "../../hooks/useCaptainState";

interface AuthResetPasswordSectionProps {
  onNavigateTo: (path: string) => void;
  onScreenKindChange?: (kind: "forgot" | "reset") => void;
  onResetSuccess?: (notice?: string) => void;
  captain?: ReturnType<typeof useCaptainState>;
}

type ResetStage = "request" | "verify" | "new_password";

function focusField(id: string) {
  window.setTimeout(() => {
    document.getElementById(id)?.focus();
  }, 20);
}

export function AuthResetPasswordSection({
  onNavigateTo,
  onScreenKindChange,
  onResetSuccess,
  captain,
}: AuthResetPasswordSectionProps) {
  const toast = useToast();

  const [stage, setStage] = useState<ResetStage>("request");
  const [identifier, setIdentifier] = useState("");
  const [maskedEmail, setMaskedEmail] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState("");
  const [resetToken, setResetToken] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);

  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    onScreenKindChange?.(stage === "new_password" ? "reset" : "forgot");
  }, [stage, onScreenKindChange]);

  const clearFieldError = (key: string) => {
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || captain?.isLocked) return;

    setFieldErrors({});
    setStatusMessage(null);
    const cleanId = identifier.trim();
    if (!cleanId) {
      setFieldErrors({ identifier: "Isi nama pengguna atau nomor registrasi." });
      captain?.triggerError();
      focusField("l-email");
      return;
    }

    setLoading(true);
    captain?.triggerLoad();
    const startedAt = Date.now();

    try {
      const res = await authService.requestPasswordReset(cleanId);
      const elapsed = Date.now() - startedAt;
      const minLoadRemaining = Math.max(0, 900 - elapsed);

      window.setTimeout(() => {
        if (res.masked_email) setMaskedEmail(res.masked_email);
        const msg = res.masked_email
          ? `Kode verifikasi dikirim ke ${res.masked_email}.`
          : "Kode verifikasi dikirim ke email akun Anda.";
        setStatusMessage(msg);
        toast.success(msg);
        captain?.triggerSuccess(() => {
          setLoading(false);
          setStage("verify");
        }, 1400);
      }, minLoadRemaining);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Gagal mengirim tautan atur ulang.";
      setFieldErrors({ identifier: msg });
      toast.error(msg);
      captain?.triggerError();
      setLoading(false);
      focusField("l-email");
    }
  };

  const handleVerifyOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || captain?.isLocked) return;

    setFieldErrors({});
    const cleanOtp = otpCode.trim();
    if (cleanOtp.length < 6) {
      setFieldErrors({ otp: "Masukkan 6 digit kode verifikasi." });
      captain?.triggerError();
      focusField("l-otp");
      return;
    }

    setLoading(true);
    captain?.triggerLoad();
    const startedAt = Date.now();

    try {
      const res = await authService.verifyPasswordResetOtp(identifier.trim(), cleanOtp);
      const elapsed = Date.now() - startedAt;
      const minLoadRemaining = Math.max(0, 900 - elapsed);

      window.setTimeout(() => {
        if (res.reset_token) setResetToken(res.reset_token);
        setStatusMessage(null);
        captain?.triggerSuccess(() => {
          setLoading(false);
          setStage("new_password");
        }, 900);
      }, minLoadRemaining);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Kode verifikasi tidak valid.";
      setFieldErrors({ otp: msg });
      captain?.triggerError();
      setLoading(false);
      focusField("l-otp");
    }
  };

  const handleNewPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || captain?.isLocked) return;

    const errors: Record<string, string> = {};
    let firstInvalidId = "";

    if (newPassword.length < 8) {
      errors.newPassword = "Kata sandi minimal 8 karakter.";
      firstInvalidId = firstInvalidId || "l-newpass";
    }

    if (newPassword !== confirmPassword) {
      errors.confirmPassword = "Kata sandi tidak sama. Ketik ulang.";
      firstInvalidId = firstInvalidId || "l-confirmpass";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      captain?.triggerError();
      focusField(firstInvalidId);
      return;
    }

    setFieldErrors({});
    setLoading(true);
    captain?.triggerLoad();
    const startedAt = Date.now();

    try {
      await authService.confirmPasswordReset({
        identifier: identifier.trim(),
        reset_token: resetToken || undefined,
        otp: otpCode.trim(),
        new_password: newPassword,
        confirm_password: confirmPassword,
      });

      const elapsed = Date.now() - startedAt;
      const minLoadRemaining = Math.max(0, 900 - elapsed);

      window.setTimeout(() => {
        const successMsg = "Kata sandi diperbarui. Silakan masuk.";
        toast.success(successMsg);
        captain?.triggerSuccess(() => {
          onResetSuccess?.(successMsg);
          onNavigateTo("/login");
        }, 1400);
      }, minLoadRemaining);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Gagal menyimpan kata sandi baru.";
      setFieldErrors({ confirmPassword: msg });
      toast.error(msg);
      captain?.triggerError();
      setLoading(false);
      focusField("l-confirmpass");
    }
  };

  const renderFieldError = (key: string) =>
    fieldErrors[key] ? (
      <p className="auth-field-error" role="alert">
        <AlertCircle size={13} className="shrink-0" aria-hidden="true" />
        <span>{fieldErrors[key]}</span>
      </p>
    ) : null;

  return (
    <section aria-labelledby="h-lupa">
      <h1 id="h-lupa" className="auth-card-title">
        {stage === "new_password" ? "Atur kata sandi baru" : "Lupa kata sandi?"}
      </h1>
      <p className="auth-card-sub">
        {stage === "new_password"
          ? "Gunakan minimal 8 karakter."
          : stage === "verify"
            ? `Masukkan 6 digit kode verifikasi yang dikirim ke ${maskedEmail || "email akun Anda"}.`
            : "Masukkan nama pengguna atau nomor registrasi. Kami kirim tautan untuk mengatur ulang."}
      </p>

      {statusMessage && (
        <div role="status" className="auth-alert success mb-3.5">
          <CheckCircle2 size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
          <span>{statusMessage}</span>
        </div>
      )}

      {stage === "request" && (
        <form className="auth-form" onSubmit={handleRequestSubmit} noValidate>
          <div className="auth-field">
            <label htmlFor="l-email" className="auth-label">
              Nama pengguna atau nomor registrasi
              <span className="auth-req" aria-hidden="true">*</span>
            </label>
            <div className="auth-input-wrap">
              <span className="auth-input-icon" aria-hidden="true">
                <Mail size={16} />
              </span>
              <input
                type="text"
                id="l-email"
                className={`auth-input has-icon ${fieldErrors.identifier ? "invalid" : ""}`}
                aria-invalid={Boolean(fieldErrors.identifier)}
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  clearFieldError("identifier");
                }}
                onFocus={() => captain?.onTextFocus()}
                onBlur={() => captain?.onFieldBlur()}
                autoComplete="username"
                autoCapitalize="none"
                spellCheck="false"
                placeholder="budi_samudera atau REG-0412"
                disabled={loading}
              />
            </div>
            {renderFieldError("identifier")}
          </div>

          <button type="submit" className="auth-btn-primary" disabled={loading}>
            {loading && (
              <Loader2 size={16} className="animate-spin" aria-hidden="true" />
            )}
            <span>{loading ? "Mengirim..." : "Kirim tautan atur ulang"}</span>
          </button>

          <p className="auth-switch-text">
            Ingat kata sandi Anda?{" "}
            <button
              type="button"
              className="auth-link-btn"
              onClick={() => onNavigateTo("/login")}
              disabled={loading}
            >
              Kembali ke halaman masuk
            </button>
          </p>
        </form>
      )}

      {stage === "verify" && (
        <form className="auth-form" onSubmit={handleVerifyOtpSubmit} noValidate>
          <div className="auth-field">
            <label htmlFor="l-otp" className="auth-label">
              Kode verifikasi (6 digit)
              <span className="auth-req" aria-hidden="true">*</span>
            </label>
            <div className="auth-input-wrap">
              <span className="auth-input-icon" aria-hidden="true">
                <KeyRound size={16} />
              </span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                id="l-otp"
                className={`auth-input has-icon tracking-widest font-mono ${fieldErrors.otp ? "invalid" : ""}`}
                aria-invalid={Boolean(fieldErrors.otp)}
                value={otpCode}
                onChange={(e) => {
                  setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                  clearFieldError("otp");
                }}
                onFocus={() => captain?.onTextFocus()}
                onBlur={() => captain?.onFieldBlur()}
                placeholder="000000"
                disabled={loading}
              />
            </div>
            {renderFieldError("otp")}
          </div>

          <button type="submit" className="auth-btn-primary" disabled={loading}>
            {loading && (
              <Loader2 size={16} className="animate-spin" aria-hidden="true" />
            )}
            <span>{loading ? "Memeriksa..." : "Verifikasi kode"}</span>
          </button>

          <button
            type="button"
            className="auth-btn-secondary"
            onClick={() => {
              setStage("request");
              setFieldErrors({});
              setStatusMessage(null);
            }}
            disabled={loading}
          >
            Ganti nama pengguna / nomor registrasi
          </button>
        </form>
      )}

      {stage === "new_password" && (
        <form className="auth-form" onSubmit={handleNewPasswordSubmit} noValidate>
          <div className="auth-field">
            <label htmlFor="l-newpass" className="auth-label">
              Kata sandi baru
              <span className="auth-req" aria-hidden="true">*</span>
            </label>
            <div className="auth-input-wrap">
              <span className="auth-input-icon" aria-hidden="true">
                <Lock size={16} />
              </span>
              <input
                type={showNewPass ? "text" : "password"}
                id="l-newpass"
                className={`auth-input has-icon has-toggle ${fieldErrors.newPassword ? "invalid" : ""}`}
                aria-invalid={Boolean(fieldErrors.newPassword)}
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  clearFieldError("newPassword");
                }}
                onFocus={() => captain?.onPasswordFocus(showNewPass)}
                onBlur={() => captain?.onFieldBlur()}
                autoComplete="new-password"
                placeholder="Minimal 8 karakter"
                disabled={loading}
              />
              <button
                type="button"
                className="auth-pass-toggle"
                onClick={() => {
                  const next = !showNewPass;
                  setShowNewPass(next);
                  captain?.onPasswordToggle(next);
                }}
                onFocus={() => captain?.onPasswordFocus(showNewPass)}
                onBlur={() => captain?.onFieldBlur()}
                aria-label={showNewPass ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                aria-pressed={showNewPass}
                disabled={loading}
              >
                {showNewPass ? (
                  <EyeOff size={16} aria-hidden="true" />
                ) : (
                  <Eye size={16} aria-hidden="true" />
                )}
              </button>
            </div>
            {renderFieldError("newPassword")}
          </div>

          <div className="auth-field">
            <label htmlFor="l-confirmpass" className="auth-label">
              Ulangi kata sandi
              <span className="auth-req" aria-hidden="true">*</span>
            </label>
            <div className="auth-input-wrap">
              <span className="auth-input-icon" aria-hidden="true">
                <Lock size={16} />
              </span>
              <input
                type={showConfirmPass ? "text" : "password"}
                id="l-confirmpass"
                className={`auth-input has-icon has-toggle ${fieldErrors.confirmPassword ? "invalid" : ""}`}
                aria-invalid={Boolean(fieldErrors.confirmPassword)}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  clearFieldError("confirmPassword");
                }}
                onFocus={() => captain?.onPasswordFocus(showConfirmPass)}
                onBlur={() => captain?.onFieldBlur()}
                autoComplete="new-password"
                placeholder="Ketik ulang kata sandi baru"
                disabled={loading}
              />
              <button
                type="button"
                className="auth-pass-toggle"
                onClick={() => {
                  const next = !showConfirmPass;
                  setShowConfirmPass(next);
                  captain?.onPasswordToggle(next);
                }}
                onFocus={() => captain?.onPasswordFocus(showConfirmPass)}
                onBlur={() => captain?.onFieldBlur()}
                aria-label={
                  showConfirmPass
                    ? "Sembunyikan konfirmasi kata sandi"
                    : "Tampilkan konfirmasi kata sandi"
                }
                aria-pressed={showConfirmPass}
                disabled={loading}
              >
                {showConfirmPass ? (
                  <EyeOff size={16} aria-hidden="true" />
                ) : (
                  <Eye size={16} aria-hidden="true" />
                )}
              </button>
            </div>
            {renderFieldError("confirmPassword")}
          </div>

          <button type="submit" className="auth-btn-primary" disabled={loading}>
            {loading && (
              <Loader2 size={16} className="animate-spin" aria-hidden="true" />
            )}
            <span>{loading ? "Menyimpan..." : "Simpan kata sandi baru"}</span>
          </button>

          <p className="auth-switch-text">
            <button
              type="button"
              className="auth-link-btn"
              onClick={() => onNavigateTo("/login")}
              disabled={loading}
            >
              Kembali ke halaman masuk
            </button>
          </p>
        </form>
      )}
    </section>
  );
}
