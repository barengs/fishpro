import React, { useState } from "react";
import { AlertCircle, Eye, EyeOff, Loader2, Lock, Mail, Phone, Ship, User } from "lucide-react";
import { useToast } from "../../../../components/toast";
import { authService } from "../../../../services/auth";
import type { useCaptainState } from "../../hooks/useCaptainState";

interface AuthRegisterWizardSectionProps {
  onNavigateTo: (path: string) => void;
  onRegisterSuccess: (username: string, notice?: string) => void;
  captain?: ReturnType<typeof useCaptainState>;
}

type RegisterRole = "captain" | "owner" | "regulator";

export function AuthRegisterWizardSection({
  onNavigateTo,
  onRegisterSuccess,
  captain,
}: AuthRegisterWizardSectionProps) {
  const toast = useToast();

  const [role, setRole] = useState<RegisterRole>("owner");
  const [fullName, setFullName] = useState("");
  const [regNumber, setRegNumber] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [showPassConfirm, setShowPassConfirm] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);

  const [formError, setFormError] = useState<string | null>(null);
  const [registerLoading, setRegisterLoading] = useState(false);

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (registerLoading || captain?.isLocked) return;

    setFormError(null);

    if (role === "regulator") {
      setFormError(
        "Akun Pengawas perikanan disiapkan oleh administrator dinas. Pilih Nahkoda atau Pemilik kapal untuk mendaftar.",
      );
      captain?.triggerError();
      return;
    }

    if (
      !fullName.trim() ||
      !role ||
      !regNumber.trim() ||
      !username.trim() ||
      !email.trim() ||
      !phone.trim()
    ) {
      setFormError("Lengkapi nama, peran, dan nomor registrasi.");
      captain?.triggerError();
      return;
    }

    if (/\s/.test(username)) {
      setFormError("Nama pengguna tidak boleh memakai spasi.");
      captain?.triggerError();
      return;
    }

    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setFormError("Alamat email tidak valid.");
      captain?.triggerError();
      return;
    }

    if (!/^[0-9+\-\s]{8,16}$/.test(phone.trim())) {
      setFormError("Nomor telepon minimal 8 digit angka.");
      captain?.triggerError();
      return;
    }

    if (password.length < 8) {
      setFormError("Kata sandi minimal 8 karakter.");
      captain?.triggerError();
      return;
    }

    if (password !== passwordConfirm) {
      setFormError("Kata sandi tidak sama. Ketik ulang.");
      captain?.triggerError();
      return;
    }

    if (!agreeTerms) {
      setFormError("Centang persetujuan untuk melanjutkan.");
      captain?.triggerError();
      return;
    }

    setRegisterLoading(true);
    captain?.triggerLoad();

    const startedAt = Date.now();
    try {
      await authService.register({
        username: username.trim(),
        email: email.trim(),
        password,
        password_confirm: passwordConfirm,
        role,
        full_name: fullName.trim(),
        phone: phone.trim(),
        contact_info: phone.trim(),
        owner_type: "individual",
        ship_code: regNumber.trim() || undefined,
      });

      const elapsed = Date.now() - startedAt;
      const minLoadRemaining = Math.max(0, 900 - elapsed);

      window.setTimeout(() => {
        const successMsg = "Akun berhasil dibuat. Silakan masuk.";
        toast.success(successMsg);
        captain?.triggerSuccess(() => {
          onRegisterSuccess(username.trim(), successMsg);
          onNavigateTo("/login");
        }, 1400);
      }, minLoadRemaining);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Pendaftaran gagal. Periksa lagi data yang Anda isi.";
      setFormError(msg);
      toast.error(msg);
      captain?.triggerError();
      setRegisterLoading(false);
    }
  };

  return (
    <section aria-labelledby="h-daftar">
      <h1 id="h-daftar" className="auth-card-title">
        Buat akun FishPro
      </h1>
      <p className="auth-card-sub">
        Pilih peran Anda, lalu isi data akun.
      </p>

      {formError && (
        <div role="alert" className="auth-alert error mb-3.5">
          <AlertCircle size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
          <span>{formError}</span>
        </div>
      )}

      <form className="auth-form" onSubmit={handleRegisterSubmit} noValidate>
        <div className="auth-field">
          <span className="auth-label" id="rg-role-label">
            Peran
          </span>
          <div
            className="auth-role-grid"
            role="radiogroup"
            aria-labelledby="rg-role-label"
          >
            {(
              [
                { value: "captain", label: "Nahkoda" },
                { value: "owner", label: "Pemilik kapal" },
                { value: "regulator", label: "Pengawas perikanan" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={role === opt.value}
                className={`auth-role-pill ${role === opt.value ? "selected" : ""}`}
                onClick={() => {
                  setRole(opt.value);
                  if (formError) setFormError(null);
                }}
                onFocus={() => captain?.onTextFocus()}
                onBlur={() => captain?.onFieldBlur()}
                disabled={registerLoading}
              >
                {opt.label}
              </button>
            ))}
          </div>
          {role === "regulator" && (
            <p className="m-0 text-xs text-amber-200/90 leading-snug">
              Akun pengawas perikanan dibuat oleh administrator dinas.
            </p>
          )}
        </div>

        <div className="auth-field">
          <label htmlFor="d-fullname" className="auth-label">
            Nama lengkap
          </label>
          <div className="auth-input-wrap">
            <span className="auth-input-icon" aria-hidden="true">
              <User size={16} />
            </span>
            <input
              type="text"
              id="d-fullname"
              className="auth-input has-icon"
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                if (formError) setFormError(null);
              }}
              onFocus={() => captain?.onTextFocus()}
              onBlur={() => captain?.onFieldBlur()}
              autoComplete="name"
              placeholder="Contoh: Budi Santoso"
              disabled={registerLoading}
            />
          </div>
        </div>

        <div className="auth-grid-2">
          <div className="auth-field">
            <label htmlFor="d-user" className="auth-label">
              Nama pengguna
            </label>
            <div className="auth-input-wrap">
              <span className="auth-input-icon" aria-hidden="true">
                <User size={16} />
              </span>
              <input
                type="text"
                id="d-user"
                className="auth-input has-icon"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value.toLowerCase().replace(/\s+/g, ""));
                  if (formError) setFormError(null);
                }}
                onFocus={() => captain?.onTextFocus()}
                onBlur={() => captain?.onFieldBlur()}
                autoComplete="username"
                autoCapitalize="none"
                spellCheck="false"
                placeholder="budi_samudera"
                disabled={registerLoading}
              />
            </div>
          </div>

          <div className="auth-field">
            <label htmlFor="d-reg" className="auth-label">
              Nomor registrasi
            </label>
            <div className="auth-input-wrap">
              <span className="auth-input-icon" aria-hidden="true">
                <Ship size={16} />
              </span>
              <input
                type="text"
                id="d-reg"
                className="auth-input has-icon"
                value={regNumber}
                onChange={(e) => {
                  setRegNumber(e.target.value);
                  if (formError) setFormError(null);
                }}
                onFocus={() => captain?.onTextFocus()}
                onBlur={() => captain?.onFieldBlur()}
                placeholder="REG-2026-0412"
                disabled={registerLoading}
              />
            </div>
          </div>
        </div>

        <div className="auth-grid-2">
          <div className="auth-field">
            <label htmlFor="d-email" className="auth-label">
              Email
            </label>
            <div className="auth-input-wrap">
              <span className="auth-input-icon" aria-hidden="true">
                <Mail size={16} />
              </span>
              <input
                type="email"
                id="d-email"
                className="auth-input has-icon"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (formError) setFormError(null);
                }}
                onFocus={() => captain?.onTextFocus()}
                onBlur={() => captain?.onFieldBlur()}
                autoComplete="email"
                placeholder="nama@contoh.com"
                disabled={registerLoading}
              />
            </div>
          </div>

          <div className="auth-field">
            <label htmlFor="d-phone" className="auth-label">
              Nomor telepon
            </label>
            <div className="auth-input-wrap">
              <span className="auth-input-icon" aria-hidden="true">
                <Phone size={16} />
              </span>
              <input
                type="tel"
                id="d-phone"
                className="auth-input has-icon"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  if (formError) setFormError(null);
                }}
                onFocus={() => captain?.onTextFocus()}
                onBlur={() => captain?.onFieldBlur()}
                autoComplete="tel"
                placeholder="081234567890"
                disabled={registerLoading}
              />
            </div>
          </div>
        </div>

        <div className="auth-grid-2">
          <div className="auth-field">
            <label htmlFor="d-pass" className="auth-label">
              Kata sandi
            </label>
            <div className="auth-input-wrap">
              <span className="auth-input-icon" aria-hidden="true">
                <Lock size={16} />
              </span>
              <input
                type={showPass ? "text" : "password"}
                id="d-pass"
                className="auth-input has-icon has-toggle"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (formError) setFormError(null);
                }}
                onFocus={() => captain?.onPasswordFocus(showPass)}
                onBlur={() => captain?.onFieldBlur()}
                autoComplete="new-password"
                placeholder="Minimal 8 karakter"
                disabled={registerLoading}
              />
              <button
                type="button"
                className="auth-pass-toggle"
                onClick={() => {
                  const next = !showPass;
                  setShowPass(next);
                  captain?.onPasswordToggle(next);
                }}
                onFocus={() => captain?.onPasswordFocus(showPass)}
                onBlur={() => captain?.onFieldBlur()}
                aria-label={showPass ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                aria-pressed={showPass}
                disabled={registerLoading}
              >
                {showPass ? (
                  <EyeOff size={16} aria-hidden="true" />
                ) : (
                  <Eye size={16} aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <div className="auth-field">
            <label htmlFor="d-pass2" className="auth-label">
              Ulangi kata sandi
            </label>
            <div className="auth-input-wrap">
              <span className="auth-input-icon" aria-hidden="true">
                <Lock size={16} />
              </span>
              <input
                type={showPassConfirm ? "text" : "password"}
                id="d-pass2"
                className="auth-input has-icon has-toggle"
                value={passwordConfirm}
                onChange={(e) => {
                  setPasswordConfirm(e.target.value);
                  if (formError) setFormError(null);
                }}
                onFocus={() => captain?.onPasswordFocus(showPassConfirm)}
                onBlur={() => captain?.onFieldBlur()}
                autoComplete="new-password"
                placeholder="Ketik ulang kata sandi"
                disabled={registerLoading}
              />
              <button
                type="button"
                className="auth-pass-toggle"
                onClick={() => {
                  const next = !showPassConfirm;
                  setShowPassConfirm(next);
                  captain?.onPasswordToggle(next);
                }}
                onFocus={() => captain?.onPasswordFocus(showPassConfirm)}
                onBlur={() => captain?.onFieldBlur()}
                aria-label={
                  showPassConfirm
                    ? "Sembunyikan konfirmasi kata sandi"
                    : "Tampilkan konfirmasi kata sandi"
                }
                aria-pressed={showPassConfirm}
                disabled={registerLoading}
              >
                {showPassConfirm ? (
                  <EyeOff size={16} aria-hidden="true" />
                ) : (
                  <Eye size={16} aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </div>

        <label className="auth-checkbox-label">
          <input
            type="checkbox"
            className="auth-checkbox"
            checked={agreeTerms}
            onChange={(e) => {
              setAgreeTerms(e.target.checked);
              if (formError) setFormError(null);
            }}
            disabled={registerLoading}
          />
          <span>
            Saya menyetujui Syarat &amp; Ketentuan serta Kebijakan Privasi FishPro.
          </span>
        </label>

        <button
          type="submit"
          className="auth-btn-primary"
          disabled={registerLoading}
        >
          {registerLoading && (
            <Loader2 size={16} className="animate-spin" aria-hidden="true" />
          )}
          <span>{registerLoading ? "Menyimpan..." : "Daftar"}</span>
        </button>

        <p className="auth-switch-text">
          Sudah punya akun?{" "}
          <button
            type="button"
            className="auth-link-btn"
            onClick={() => onNavigateTo("/login")}
            disabled={registerLoading}
          >
            Masuk
          </button>
        </p>
      </form>
    </section>
  );
}
