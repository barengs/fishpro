import React, { useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Phone,
  Ship,
  User,
} from "lucide-react";
import { useToast } from "../../../../components/toast";
import { authService } from "../../../../services/auth";
import type { useCaptainState } from "../../hooks/useCaptainState";

interface AuthRegisterWizardSectionProps {
  onNavigateTo: (path: string) => void;
  onRegisterSuccess: (username: string, notice?: string) => void;
  captain?: ReturnType<typeof useCaptainState>;
}

type RegisterRole = "captain" | "owner";

const WIZARD_STEPS = [
  { id: 1, label: "Peran" },
  { id: 2, label: "Akun" },
  { id: 3, label: "Kapal" },
  { id: 4, label: "Selesai" },
] as const;

const WPP_OPTIONS = [
  "WPPNRI 571 — Selat Malaka & Laut Andaman",
  "WPPNRI 572 — Samudera Hindia (Barat Sumatera)",
  "WPPNRI 573 — Samudera Hindia (Selatan Jawa–Nusa Tenggara)",
  "WPPNRI 711 — Selat Karimata & Laut Natuna",
  "WPPNRI 712 — Laut Jawa",
  "WPPNRI 713 — Selat Makassar & Laut Flores",
  "WPPNRI 714 — Teluk Tolo & Laut Banda",
  "WPPNRI 715 — Teluk Tomini & Laut Maluku",
  "WPPNRI 716 — Laut Sulawesi",
  "WPPNRI 717 — Teluk Cenderawasih & Samudera Pasifik",
  "WPPNRI 718 — Laut Aru, Laut Arafuru & Laut Timor",
];

function focusField(id: string) {
  window.setTimeout(() => {
    document.getElementById(id)?.focus();
  }, 20);
}

export function AuthRegisterWizardSection({
  onNavigateTo,
  onRegisterSuccess,
  captain,
}: AuthRegisterWizardSectionProps) {
  const toast = useToast();

  const [wizStep, setWizStep] = useState<number>(1);
  const [role, setRole] = useState<RegisterRole>("owner");
  const [ownerType, setOwnerType] = useState<"perorangan" | "badan-usaha">("perorangan");
  const [fullName, setFullName] = useState("");
  const [companyName, setCompanyName] = useState("");

  // Step 2: Akun
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [showPassConfirm, setShowPassConfirm] = useState(false);

  // Step 3: Data Kapal
  const [regNumber, setRegNumber] = useState("");
  const [shipName, setShipName] = useState("");
  const [homePort, setHomePort] = useState("");
  const [wpp, setWpp] = useState("WPPNRI 573");

  // Step 4: Konfirmasi
  const [agreeTerms, setAgreeTerms] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [registerLoading, setRegisterLoading] = useState(false);

  const clearFieldError = (key: string) => {
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const validateCurrentStep = (step: number): boolean => {
    const errors: Record<string, string> = {};
    let firstInvalidId = "";

    if (step === 1) {
      if (!fullName.trim()) {
        errors.fullName = "Lengkapi nama lengkap Anda.";
        firstInvalidId = firstInvalidId || "d-fullname";
      }
      if (role === "owner" && ownerType === "badan-usaha" && !companyName.trim()) {
        errors.companyName = "Isi nama perusahaan atau badan usaha Anda.";
        firstInvalidId = firstInvalidId || "d-company";
      }
    } else if (step === 2) {
      if (!username.trim()) {
        errors.username = "Isi nama pengguna.";
        firstInvalidId = firstInvalidId || "d-user";
      } else if (/\s/.test(username)) {
        errors.username = "Nama pengguna tidak boleh memakai spasi.";
        firstInvalidId = firstInvalidId || "d-user";
      }

      if (!/^[0-9+\-\s]{8,16}$/.test(phone.trim())) {
        errors.phone = "Nomor telepon minimal 8 digit angka.";
        firstInvalidId = firstInvalidId || "d-phone";
      }

      if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
        errors.email = "Alamat email tidak valid.";
        firstInvalidId = firstInvalidId || "d-email";
      }

      if (password.length < 8) {
        errors.password = "Kata sandi minimal 8 karakter.";
        firstInvalidId = firstInvalidId || "d-pass";
      }

      if (password !== passwordConfirm) {
        errors.passwordConfirm = "Kata sandi tidak sama. Ketik ulang.";
        firstInvalidId = firstInvalidId || "d-pass2";
      }
    } else if (step === 3) {
      if (!regNumber.trim()) {
        errors.regNumber = "Isi nomor registrasi kapal.";
        firstInvalidId = firstInvalidId || "d-reg";
      }
    } else if (step === 4) {
      if (!agreeTerms) {
        errors.agreeTerms = "Centang persetujuan untuk melanjutkan.";
        firstInvalidId = firstInvalidId || "d-agree";
      }
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      captain?.triggerError();
      if (firstInvalidId) focusField(firstInvalidId);
      return false;
    }

    return true;
  };

  const handleNextStep = () => {
    if (registerLoading || captain?.isLocked) return;
    if (validateCurrentStep(wizStep)) {
      setWizStep((prev) => Math.min(4, prev + 1));
      captain?.resetToBase();
    }
  };

  const handlePrevStep = () => {
    if (registerLoading) return;
    setFieldErrors({});
    setWizStep((prev) => Math.max(1, prev - 1));
    captain?.resetToBase();
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (registerLoading || captain?.isLocked) return;

    if (wizStep < 4) {
      handleNextStep();
      return;
    }

    if (!validateCurrentStep(4)) return;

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
        full_name:
          role === "owner" && ownerType === "badan-usaha" && companyName.trim()
            ? companyName.trim()
            : fullName.trim(),
        phone: phone.trim(),
        contact_info: phone.trim(),
        owner_type:
          role === "owner"
            ? ownerType === "badan-usaha"
              ? "company"
              : "individual"
            : "individual",
        ship_code: regNumber.trim() || undefined,
        address: homePort.trim() || undefined,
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
      setFieldErrors({ agreeTerms: msg });
      toast.error(msg);
      captain?.triggerError();
      setRegisterLoading(false);
      focusField("d-agree");
    }
  };

  const roleLabel = role === "captain" ? "Nahkoda" : "Pemilik kapal";

  const renderFieldError = (key: string) =>
    fieldErrors[key] ? (
      <p className="auth-field-error" role="alert">
        <AlertCircle size={13} className="shrink-0" aria-hidden="true" />
        <span>{fieldErrors[key]}</span>
      </p>
    ) : null;

  return (
    <section aria-labelledby="h-daftar">
      <h1 id="h-daftar" className="auth-card-title">
        Buat akun FishPro
      </h1>
      <p className="auth-card-sub">
        Pilih peran Anda, lalu isi data akun.
      </p>

      <ol className="auth-stepper" aria-label="Tahapan pendaftaran">
        {WIZARD_STEPS.map((st) => {
          const isActive = wizStep === st.id;
          const isDone = wizStep > st.id;
          return (
            <li
              key={st.id}
              className={`auth-step-item ${isActive ? "active" : ""} ${isDone ? "done" : ""}`}
              aria-current={isActive ? "step" : undefined}
            >
              <span className="auth-step-bar" aria-hidden="true" />
              <span className="auth-step-label">
                {st.id}. {st.label}
              </span>
            </li>
          );
        })}
      </ol>

      <form className="auth-form" onSubmit={handleRegisterSubmit} noValidate>
        {/* LANGKAH 1: PILIH PERAN -> TIPE KEPEMILIKAN -> NAMA */}
        {wizStep === 1 && (
          <>
            <div className="auth-field">
              <span className="auth-label" id="rg-role-label">
                Peran
                <span className="auth-req" aria-hidden="true">*</span>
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
                      setFieldErrors({});
                    }}
                    onFocus={() => captain?.onTextFocus()}
                    onBlur={() => captain?.onFieldBlur()}
                    disabled={registerLoading}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {role === "owner" && (
              <div className="auth-field">
                <span className="auth-label" id="rg-owntype-label">
                  Tipe kepemilikan
                  <span className="auth-req" aria-hidden="true">*</span>
                </span>
                <div
                  className="auth-role-grid"
                  role="radiogroup"
                  aria-labelledby="rg-owntype-label"
                >
                  {(
                    [
                      { value: "perorangan", label: "Perorangan" },
                      { value: "badan-usaha", label: "Badan usaha (PT / CV)" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={ownerType === opt.value}
                      className={`auth-role-pill ${ownerType === opt.value ? "selected" : ""}`}
                      onClick={() => {
                        setOwnerType(opt.value);
                        clearFieldError("companyName");
                      }}
                      onFocus={() => captain?.onTextFocus()}
                      onBlur={() => captain?.onFieldBlur()}
                      disabled={registerLoading}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="auth-field">
              <label htmlFor="d-fullname" className="auth-label">
                {role === "owner" && ownerType === "badan-usaha"
                  ? "Nama penanggung jawab"
                  : "Nama lengkap"}
                <span className="auth-req" aria-hidden="true">*</span>
              </label>
              <div className="auth-input-wrap">
                <span className="auth-input-icon" aria-hidden="true">
                  <User size={16} />
                </span>
                <input
                  type="text"
                  id="d-fullname"
                  className={`auth-input has-icon ${fieldErrors.fullName ? "invalid" : ""}`}
                  aria-invalid={Boolean(fieldErrors.fullName)}
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    clearFieldError("fullName");
                  }}
                  onFocus={() => captain?.onTextFocus()}
                  onBlur={() => captain?.onFieldBlur()}
                  autoComplete="name"
                  placeholder="Contoh: Budi Santoso"
                  disabled={registerLoading}
                />
              </div>
              {renderFieldError("fullName")}
            </div>

            {role === "owner" && ownerType === "badan-usaha" && (
              <div className="auth-field">
                <label htmlFor="d-company" className="auth-label">
                  Nama perusahaan (PT / CV)
                  <span className="auth-req" aria-hidden="true">*</span>
                </label>
                <div className="auth-input-wrap">
                  <span className="auth-input-icon" aria-hidden="true">
                    <Building2 size={16} />
                  </span>
                  <input
                    type="text"
                    id="d-company"
                    className={`auth-input has-icon ${fieldErrors.companyName ? "invalid" : ""}`}
                    aria-invalid={Boolean(fieldErrors.companyName)}
                    value={companyName}
                    onChange={(e) => {
                      setCompanyName(e.target.value);
                      clearFieldError("companyName");
                    }}
                    onFocus={() => captain?.onTextFocus()}
                    onBlur={() => captain?.onFieldBlur()}
                    placeholder="Contoh: PT Samudra Nusantara"
                    disabled={registerLoading}
                  />
                </div>
                {renderFieldError("companyName")}
              </div>
            )}
          </>
        )}

        {/* LANGKAH 2: AKUN & KATA SANDI */}
        {wizStep === 2 && (
          <>
            <div className="auth-grid-2">
              <div className="auth-field">
                <label htmlFor="d-user" className="auth-label">
                  Nama pengguna
                  <span className="auth-req" aria-hidden="true">*</span>
                </label>
                <div className="auth-input-wrap">
                  <span className="auth-input-icon" aria-hidden="true">
                    <User size={16} />
                  </span>
                  <input
                    type="text"
                    id="d-user"
                    className={`auth-input has-icon ${fieldErrors.username ? "invalid" : ""}`}
                    aria-invalid={Boolean(fieldErrors.username)}
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value.toLowerCase().replace(/\s+/g, ""));
                      clearFieldError("username");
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
                {renderFieldError("username")}
              </div>

              <div className="auth-field">
                <label htmlFor="d-phone" className="auth-label">
                  Nomor telepon
                  <span className="auth-req" aria-hidden="true">*</span>
                </label>
                <div className="auth-input-wrap">
                  <span className="auth-input-icon" aria-hidden="true">
                    <Phone size={16} />
                  </span>
                  <input
                    type="tel"
                    id="d-phone"
                    className={`auth-input has-icon ${fieldErrors.phone ? "invalid" : ""}`}
                    aria-invalid={Boolean(fieldErrors.phone)}
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      clearFieldError("phone");
                    }}
                    onFocus={() => captain?.onTextFocus()}
                    onBlur={() => captain?.onFieldBlur()}
                    autoComplete="tel"
                    placeholder="081234567890"
                    disabled={registerLoading}
                  />
                </div>
                {renderFieldError("phone")}
              </div>
            </div>

            <div className="auth-field">
              <label htmlFor="d-email" className="auth-label">
                Email
                <span className="auth-req" aria-hidden="true">*</span>
              </label>
              <div className="auth-input-wrap">
                <span className="auth-input-icon" aria-hidden="true">
                  <Mail size={16} />
                </span>
                <input
                  type="email"
                  id="d-email"
                  className={`auth-input has-icon ${fieldErrors.email ? "invalid" : ""}`}
                  aria-invalid={Boolean(fieldErrors.email)}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearFieldError("email");
                  }}
                  onFocus={() => captain?.onTextFocus()}
                  onBlur={() => captain?.onFieldBlur()}
                  autoComplete="email"
                  placeholder="nama@contoh.com"
                  disabled={registerLoading}
                />
              </div>
              {renderFieldError("email")}
            </div>

            <div className="auth-grid-2">
              <div className="auth-field">
                <label htmlFor="d-pass" className="auth-label">
                  Kata sandi
                  <span className="auth-req" aria-hidden="true">*</span>
                </label>
                <div className="auth-input-wrap">
                  <span className="auth-input-icon" aria-hidden="true">
                    <Lock size={16} />
                  </span>
                  <input
                    type={showPass ? "text" : "password"}
                    id="d-pass"
                    className={`auth-input has-icon has-toggle ${fieldErrors.password ? "invalid" : ""}`}
                    aria-invalid={Boolean(fieldErrors.password)}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      clearFieldError("password");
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
                {renderFieldError("password")}
              </div>

              <div className="auth-field">
                <label htmlFor="d-pass2" className="auth-label">
                  Ulangi kata sandi
                  <span className="auth-req" aria-hidden="true">*</span>
                </label>
                <div className="auth-input-wrap">
                  <span className="auth-input-icon" aria-hidden="true">
                    <Lock size={16} />
                  </span>
                  <input
                    type={showPassConfirm ? "text" : "password"}
                    id="d-pass2"
                    className={`auth-input has-icon has-toggle ${fieldErrors.passwordConfirm ? "invalid" : ""}`}
                    aria-invalid={Boolean(fieldErrors.passwordConfirm)}
                    value={passwordConfirm}
                    onChange={(e) => {
                      setPasswordConfirm(e.target.value);
                      clearFieldError("passwordConfirm");
                    }}
                    onFocus={() => captain?.onPasswordFocus(showPassConfirm)}
                    onBlur={() => captain?.onFieldBlur()}
                    autoComplete="new-password"
                    placeholder="Ketik ulang"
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
                {renderFieldError("passwordConfirm")}
              </div>
            </div>
          </>
        )}

        {/* LANGKAH 3: DATA KAPAL */}
        {wizStep === 3 && (
          <>
            <div className="auth-grid-2">
              <div className="auth-field">
                <label htmlFor="d-reg" className="auth-label">
                  Nomor registrasi kapal
                  <span className="auth-req" aria-hidden="true">*</span>
                </label>
                <div className="auth-input-wrap">
                  <span className="auth-input-icon" aria-hidden="true">
                    <Ship size={16} />
                  </span>
                  <input
                    type="text"
                    id="d-reg"
                    className={`auth-input has-icon ${fieldErrors.regNumber ? "invalid" : ""}`}
                    aria-invalid={Boolean(fieldErrors.regNumber)}
                    value={regNumber}
                    onChange={(e) => {
                      setRegNumber(e.target.value);
                      clearFieldError("regNumber");
                    }}
                    onFocus={() => captain?.onTextFocus()}
                    onBlur={() => captain?.onFieldBlur()}
                    placeholder="REG-2026-0412"
                    disabled={registerLoading}
                  />
                </div>
                {renderFieldError("regNumber")}
              </div>

              <div className="auth-field">
                <label htmlFor="d-shipname" className="auth-label">
                  Nama kapal (opsional)
                </label>
                <div className="auth-input-wrap">
                  <span className="auth-input-icon" aria-hidden="true">
                    <Ship size={16} />
                  </span>
                  <input
                    type="text"
                    id="d-shipname"
                    className="auth-input has-icon"
                    value={shipName}
                    onChange={(e) => setShipName(e.target.value)}
                    onFocus={() => captain?.onTextFocus()}
                    onBlur={() => captain?.onFieldBlur()}
                    placeholder="KM Bahari 01"
                    disabled={registerLoading}
                  />
                </div>
              </div>
            </div>

            <div className="auth-field">
              <label htmlFor="d-port" className="auth-label">
                Pelabuhan pangkalan (opsional)
              </label>
              <div className="auth-input-wrap">
                <span className="auth-input-icon" aria-hidden="true">
                  <MapPin size={16} />
                </span>
                <input
                  type="text"
                  id="d-port"
                  className="auth-input has-icon"
                  value={homePort}
                  onChange={(e) => setHomePort(e.target.value)}
                  onFocus={() => captain?.onTextFocus()}
                  onBlur={() => captain?.onFieldBlur()}
                  placeholder="Muara Baru, Jakarta"
                  disabled={registerLoading}
                />
              </div>
            </div>

            <div className="auth-field">
              <label htmlFor="d-wpp" className="auth-label">
                Wilayah pengelolaan perikanan (WPP)
              </label>
              <select
                id="d-wpp"
                className="auth-select"
                value={wpp}
                onChange={(e) => setWpp(e.target.value)}
                onFocus={() => captain?.onTextFocus()}
                onBlur={() => captain?.onFieldBlur()}
                disabled={registerLoading}
              >
                {WPP_OPTIONS.map((opt) => {
                  const code = opt.split(" — ")[0];
                  return (
                    <option key={code} value={code}>
                      {opt}
                    </option>
                  );
                })}
              </select>
            </div>
          </>
        )}

        {/* LANGKAH 4: KONFIRMASI */}
        {wizStep === 4 && (
          <>
            <dl className="auth-review-list">
              <div className="auth-review-row">
                <dt>Peran</dt>
                <dd>
                  {roleLabel}
                  {role === "owner"
                    ? ownerType === "badan-usaha"
                      ? " · Badan usaha"
                      : " · Perorangan"
                    : ""}
                </dd>
              </div>
              <div className="auth-review-row">
                <dt>Nama</dt>
                <dd>
                  {fullName}
                  {role === "owner" && ownerType === "badan-usaha" && companyName
                    ? ` (${companyName})`
                    : ""}
                </dd>
              </div>
              <div className="auth-review-row">
                <dt>Nama pengguna</dt>
                <dd>{username}</dd>
              </div>
              <div className="auth-review-row">
                <dt>Kontak</dt>
                <dd>
                  {email} · {phone}
                </dd>
              </div>
              <div className="auth-review-row">
                <dt>Kapal / WPP</dt>
                <dd>
                  {shipName ? `${shipName} (${regNumber})` : regNumber} · {wpp}
                </dd>
              </div>
            </dl>

            <div className="auth-field">
              <label className="auth-checkbox-label">
                <input
                  id="d-agree"
                  type="checkbox"
                  className="auth-checkbox"
                  checked={agreeTerms}
                  aria-invalid={Boolean(fieldErrors.agreeTerms)}
                  onChange={(e) => {
                    setAgreeTerms(e.target.checked);
                    clearFieldError("agreeTerms");
                  }}
                  disabled={registerLoading}
                />
                <span>
                  Saya menyetujui Syarat &amp; Ketentuan serta Kebijakan Privasi FishPro.
                  <span className="auth-req" aria-hidden="true">*</span>
                </span>
              </label>
              {renderFieldError("agreeTerms")}
            </div>
          </>
        )}

        <div className="auth-wizard-actions">
          {wizStep > 1 && (
            <button
              type="button"
              className="auth-btn-secondary inline-flex items-center justify-center gap-1.5"
              onClick={handlePrevStep}
              disabled={registerLoading}
            >
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Kembali</span>
            </button>
          )}

          {wizStep < 4 ? (
            <button
              type="submit"
              className="auth-btn-primary"
              disabled={registerLoading}
            >
              <span>Lanjut</span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          ) : (
            <button
              type="submit"
              className="auth-btn-primary"
              disabled={registerLoading}
            >
              {registerLoading ? (
                <Loader2 size={16} className="animate-spin" aria-hidden="true" />
              ) : (
                <Check size={16} aria-hidden="true" />
              )}
              <span>{registerLoading ? "Menyimpan..." : "Daftar"}</span>
            </button>
          )}
        </div>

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
