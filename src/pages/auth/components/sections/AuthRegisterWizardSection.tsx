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

  // Step 3: Data Kapal / Operasional
  const [regNumber, setRegNumber] = useState("");
  const [shipName, setShipName] = useState("");
  const [homePort, setHomePort] = useState("");
  const [wpp, setWpp] = useState("WPPNRI 573");

  // Step 4: Konfirmasi
  const [agreeTerms, setAgreeTerms] = useState(false);

  const [formError, setFormError] = useState<string | null>(null);
  const [registerLoading, setRegisterLoading] = useState(false);

  const validateCurrentStep = (step: number): boolean => {
    setFormError(null);

    if (step === 1) {
      if (!fullName.trim()) {
        setFormError("Lengkapi nama lengkap Anda.");
        captain?.triggerError();
        return false;
      }
      if (role === "owner" && ownerType === "badan-usaha" && !companyName.trim()) {
        setFormError("Isi nama perusahaan atau badan usaha Anda.");
        captain?.triggerError();
        return false;
      }
      return true;
    }

    if (step === 2) {
      if (!username.trim()) {
        setFormError("Isi nama pengguna.");
        captain?.triggerError();
        return false;
      }
      if (/\s/.test(username)) {
        setFormError("Nama pengguna tidak boleh memakai spasi.");
        captain?.triggerError();
        return false;
      }
      if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
        setFormError("Alamat email tidak valid.");
        captain?.triggerError();
        return false;
      }
      if (!/^[0-9+\-\s]{8,16}$/.test(phone.trim())) {
        setFormError("Nomor telepon minimal 8 digit angka.");
        captain?.triggerError();
        return false;
      }
      if (password.length < 8) {
        setFormError("Kata sandi minimal 8 karakter.");
        captain?.triggerError();
        return false;
      }
      if (password !== passwordConfirm) {
        setFormError("Kata sandi tidak sama. Ketik ulang.");
        captain?.triggerError();
        return false;
      }
      return true;
    }

    if (step === 3) {
      if (!regNumber.trim()) {
        setFormError("Lengkapi nama, peran, dan nomor registrasi.");
        captain?.triggerError();
        return false;
      }
      return true;
    }

    if (step === 4) {
      if (!agreeTerms) {
        setFormError("Centang persetujuan untuk melanjutkan.");
        captain?.triggerError();
        return false;
      }
      return true;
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
    setFormError(null);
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
      setFormError(msg);
      toast.error(msg);
      captain?.triggerError();
      setRegisterLoading(false);
    }
  };

  const roleLabel = role === "captain" ? "Nahkoda" : "Pemilik kapal";

  return (
    <section aria-labelledby="h-daftar">
      <h1 id="h-daftar" className="auth-card-title">
        Buat akun FishPro
      </h1>
      <p className="auth-card-sub">
        Pilih peran Anda, lalu isi data akun.
      </p>

      {/* Stepper 4 Langkah */}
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

      {formError && (
        <div role="alert" className="auth-alert error mb-3.5">
          <AlertCircle size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
          <span>{formError}</span>
        </div>
      )}

      <form className="auth-form" onSubmit={handleRegisterSubmit} noValidate>
        {/* LANGKAH 1: PERAN & NAMA LENGKAP */}
        {wizStep === 1 && (
          <>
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
            </div>

            <div className="auth-field">
              <label htmlFor="d-fullname" className="auth-label">
                {role === "owner" && ownerType === "badan-usaha"
                  ? "Nama penanggung jawab"
                  : "Nama lengkap"}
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

            {role === "owner" && (
              <>
                <div className="auth-field">
                  <span className="auth-label" id="rg-owntype-label">
                    Tipe kepemilikan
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
                </div>

                {ownerType === "badan-usaha" && (
                  <div className="auth-field">
                    <label htmlFor="d-company" className="auth-label">
                      Nama perusahaan (PT / CV)
                    </label>
                    <div className="auth-input-wrap">
                      <span className="auth-input-icon" aria-hidden="true">
                        <Building2 size={16} />
                      </span>
                      <input
                        type="text"
                        id="d-company"
                        className="auth-input has-icon"
                        value={companyName}
                        onChange={(e) => {
                          setCompanyName(e.target.value);
                          if (formError) setFormError(null);
                        }}
                        onFocus={() => captain?.onTextFocus()}
                        onBlur={() => captain?.onFieldBlur()}
                        placeholder="Contoh: PT Samudra Nusantara"
                        disabled={registerLoading}
                      />
                    </div>
                  </div>
                )}
              </>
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
          </>
        )}

        {/* Navigasi Wizard */}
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
