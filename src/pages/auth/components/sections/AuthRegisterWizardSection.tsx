import React, { useEffect, useMemo, useState } from "react";
import { useToast } from "../../../../components/toast";
import { authService } from "../../../../services/auth";
import {
  formatFishingAreaOption,
  regionsService,
  type FishingArea,
} from "../../../../services/regions";
import { shipsService } from "../../../../services/ships";

interface AuthRegisterWizardSectionProps {
  onNavigateTo: (path: string) => void;
  onRegisterSuccess: (
    username: string,
    options?: { pendingVerification?: boolean; message?: string },
  ) => void;
}

function RequiredMark() {
  return (
    <span
      className="text-red-500 ml-1 font-bold"
      aria-label="wajib diisi"
      title="Wajib diisi"
    >
      *
    </span>
  );
}

export function AuthRegisterWizardSection({
  onNavigateTo,
  onRegisterSuccess,
}: AuthRegisterWizardSectionProps) {
  const toast = useToast();

  const [wizStep, setWizStep] = useState<number>(1);
  const [role, setRole] = useState<"owner" | "captain">("owner");
  const [ownerType, setOwnerType] = useState<"perorangan" | "badan-usaha">("perorangan");
  const [regFullName, setRegFullName] = useState("");
  const [regCompanyName, setRegCompanyName] = useState("");

  const [regUsername, setRegUsername] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regPasswordConfirm, setRegPasswordConfirm] = useState("");
  const [showRegPass, setShowRegPass] = useState(false);
  const [showRegPass2, setShowRegPass2] = useState(false);

  // Operational fields
  const [shipName, setShipName] = useState("");
  const [shipReg, setShipReg] = useState("");
  const [homePort, setHomePort] = useState("");
  const [wpp, setWpp] = useState("");
  const [wppAreas, setWppAreas] = useState<FishingArea[]>([]);
  const [loadingWpp, setLoadingWpp] = useState(true);
  const [wppLoadError, setWppLoadError] = useState(false);

  const wppOptions = useMemo(
    () => wppAreas.map(formatFishingAreaOption),
    [wppAreas],
  );
  const selectedWppLabel = useMemo(
    () => wppOptions.find((option) => option.value === wpp)?.label || wpp,
    [wppOptions, wpp],
  );

  useEffect(() => {
    let ignore = false;
    async function loadFishingAreas() {
      setLoadingWpp(true);
      setWppLoadError(false);
      try {
        const areas = await regionsService.getAll(undefined, true);
        if (ignore) return;
        const safeAreas = Array.isArray(areas) ? areas : [];
        setWppAreas(safeAreas);
        if (safeAreas.length > 0) {
          setWpp((prev) => prev || formatFishingAreaOption(safeAreas[0]).value);
        }
      } catch {
        if (!ignore) {
          setWppAreas([]);
          setWppLoadError(true);
        }
      } finally {
        if (!ignore) setLoadingWpp(false);
      }
    }
    void loadFishingAreas();
    return () => {
      ignore = true;
    };
  }, []);
  const [experienceYears, setExperienceYears] = useState("5");
  const [licenseNumber, setLicenseNumber] = useState("");

  const [agreeTerms, setAgreeTerms] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [registerLoading, setRegisterLoading] = useState(false);
  const [shipRegCheck, setShipRegCheck] = useState<
    | { status: "idle" }
    | { status: "checking" }
    | { status: "not_found"; message: string }
    | { status: "unassigned"; shipName: string; message?: string }
    | { status: "taken"; shipName: string; message?: string }
  >({ status: "idle" });
  const [captainCheck, setCaptainCheck] = useState<
    | { status: "idle" }
    | { status: "checking" }
    | { status: "available"; message?: string }
    | { status: "unassigned"; fullName: string; message?: string }
    | { status: "taken"; fullName: string; message?: string }
  >({ status: "idle" });

  const applyShipCheckResult = (
    res: Awaited<ReturnType<typeof shipsService.checkRegistration>>,
  ): { ok: boolean; errorMsg?: string } => {
    if (!res.exists || !res.ship) {
      const msg =
        res.message ||
        "Nomor registrasi kapal tidak ditemukan di sistem. Data kapal harus didaftarkan terlebih dahulu oleh Super Admin atau Staf Pelabuhan.";
      setShipRegCheck({ status: "not_found", message: msg });
      setFieldErrors((prev) => ({ ...prev, shipReg: msg }));
      return { ok: false, errorMsg: msg };
    }

    const foundShip = res.ship;
    const ownerHasAccount = Boolean(foundShip.owner_has_account);
    const captainHasAccount = Boolean(foundShip.captain_has_account);
    const isTaken =
      res.status === "taken" ||
      (!res.status && (role === "owner" ? ownerHasAccount : captainHasAccount));

    if (isTaken) {
      const msg =
        res.message ||
        "No. registrasi ini sudah digunakan di kapal lain. Mohon gunakan nomor registrasi milik Anda sendiri.";
      setShipRegCheck({ status: "taken", shipName: foundShip.name, message: msg });
      setFieldErrors((prev) => ({
        ...prev,
        shipReg: msg,
      }));
      return { ok: false, errorMsg: msg };
    }

    if (foundShip.name) {
      setShipName(foundShip.name);
      setFieldErrors((prev) => {
        if (!prev.shipName) return prev;
        const next = { ...prev };
        delete next.shipName;
        return next;
      });
    }
    if (foundShip.home_port) {
      setHomePort((prev) => prev.trim() || foundShip.home_port || "");
    }
    setShipRegCheck({
      status: "unassigned",
      shipName: foundShip.name,
      message: res.message,
    });
    setFieldErrors((prev) => {
      if (!prev.shipReg) return prev;
      const next = { ...prev };
      delete next.shipReg;
      return next;
    });
    return { ok: true };
  };

  useEffect(() => {
    if (wizStep !== 3) return;
    const trimmed = shipReg.trim();
    if (!trimmed) return;

    let cancelled = false;

    const timer = window.setTimeout(async () => {
      const res = await shipsService.checkRegistration(trimmed, role);
      if (cancelled) return;
      applyShipCheckResult(res);
    }, 450);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shipReg, wizStep, role]);

  useEffect(() => {
    if (wizStep !== 3 || role !== "captain") return;
    const trimmed = licenseNumber.trim();
    if (trimmed.length < 3) return;

    let cancelled = false;

    const timer = window.setTimeout(async () => {
      const res = await shipsService.checkCaptainLicense(trimmed);
      if (cancelled) return;

      if (!res.exists || !res.captain) {
        setCaptainCheck({ status: "available", message: res.message });
        return;
      }

      const foundCaptain = res.captain;
      const isTaken = res.status === "taken" || foundCaptain.has_account;

      if (isTaken) {
        const msg =
          res.message ||
          "Akun resmi nahkoda untuk nomor lisensi ini sudah aktif. Silakan masuk atau gunakan nomor lisensi milik Anda sendiri.";
        setCaptainCheck({ status: "taken", fullName: foundCaptain.full_name, message: msg });
        setFieldErrors((prev) => ({
          ...prev,
          licenseNumber: msg,
        }));
      } else {
        if (foundCaptain.full_name) {
          setRegFullName((prev) => prev.trim() || foundCaptain.full_name);
        }
        if (
          typeof foundCaptain.years_of_experience === "number" &&
          foundCaptain.years_of_experience >= 0
        ) {
          setExperienceYears(String(foundCaptain.years_of_experience));
        }
        setCaptainCheck({
          status: "unassigned",
          fullName: foundCaptain.full_name,
          message: res.message,
        });
        setFieldErrors((prev) => {
          if (!prev.licenseNumber) return prev;
          const next = { ...prev };
          delete next.licenseNumber;
          return next;
        });
      }
    }, 450);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [licenseNumber, wizStep, role]);

  const clearFieldError = (fieldName: string) => {
    if (fieldErrors[fieldName]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[fieldName];
        return next;
      });
    }
  };

  // Password strength calculation
  const passHasMinLength = regPassword.length >= 8;
  const passHasLetter = /[a-zA-Z]/.test(regPassword);
  const passHasNumber = /[0-9]/.test(regPassword);
  const passHasSpecial = /[^a-zA-Z0-9]/.test(regPassword);

  const getPasswordStrength = () => {
    if (!regPassword) return { score: 0, label: "", colorClass: "", textClass: "" };
    let score = 0;
    if (passHasMinLength) score += 1;
    if (passHasLetter) score += 1;
    if (passHasNumber) score += 1;
    if (passHasSpecial) score += 1;

    if (score <= 1) return { score: 1, label: "Sangat Lemah", colorClass: "bg-red-500", textClass: "text-red-500" };
    if (score === 2) return { score: 2, label: "Cukup", colorClass: "bg-amber-500", textClass: "text-amber-500" };
    if (score === 3) return { score: 3, label: "Kuat", colorClass: "bg-blue-600", textClass: "text-blue-600" };
    return { score: 4, label: "Sangat Kuat", colorClass: "bg-emerald-600", textClass: "text-emerald-600" };
  };

  const passStrength = getPasswordStrength();
  const passwordsMatch = regPasswordConfirm.length > 0 && regPassword === regPasswordConfirm;
  const passwordsMismatch = regPasswordConfirm.length > 0 && regPassword !== regPasswordConfirm;

  const validateRegisterStep = (step: number): boolean => {
    const errors: Record<string, string> = {};

    if (step === 1) {
      if (!regFullName.trim()) {
        errors.regFullName = "Isi nama lengkap Anda.";
      }
      if (role === "owner" && ownerType === "badan-usaha" && !regCompanyName.trim()) {
        errors.regCompanyName = "Isi nama badan usaha atau perusahaan Anda.";
      }
    } else if (step === 2) {
      if (!regUsername.trim()) {
        errors.regUsername = "Buat nama pengguna terlebih dahulu.";
      } else if (/\s/.test(regUsername)) {
        errors.regUsername = "Nama pengguna tidak boleh memakai spasi.";
      }

      if (!/^\S+@\S+\.\S+$/.test(regEmail.trim())) {
        errors.regEmail = "Masukkan alamat email yang benar (mis. nama@contoh.com).";
      }

      if (!/^[0-9+\-\s]{8,16}$/.test(regPhone.trim())) {
        errors.regPhone = "Masukkan nomor telepon yang valid (mis. 081234567890).";
      }

      if (regPassword.length < 8) {
        errors.regPassword = "Kata sandi minimal 8 karakter.";
      }

      if (regPasswordConfirm !== regPassword) {
        errors.regPasswordConfirm = "Konfirmasi kata sandi tidak sama.";
      }
    } else if (step === 3) {
      if (role === "owner") {
        if (!shipName.trim()) {
          errors.shipName = "Isi nama kapal Anda.";
        }
        if (!shipReg.trim()) {
          errors.shipReg = "Isi nomor registrasi kapal.";
        } else if (shipRegCheck.status === "not_found") {
          errors.shipReg = shipRegCheck.message;
        } else if (shipRegCheck.status === "taken") {
          errors.shipReg =
            shipRegCheck.message ||
            "No. registrasi ini sudah digunakan di kapal lain. Mohon gunakan nomor registrasi milik Anda sendiri.";
        }
        if (!homePort.trim()) {
          errors.homePort = "Isi pelabuhan pangkalan kapal.";
        }
        if (!wpp) {
          errors.wpp = "Pilih wilayah tangkap (WPPNRI).";
        }
      } else {
        if (!shipReg.trim()) {
          errors.shipReg = "Isi nomor registrasi kapal yang Anda nahkodai.";
        } else if (shipRegCheck.status === "not_found") {
          errors.shipReg = shipRegCheck.message;
        } else if (shipRegCheck.status === "taken") {
          errors.shipReg =
            shipRegCheck.message ||
            "Akun resmi nahkoda untuk nomor registrasi kapal ini sudah aktif.";
        }
        if (experienceYears === "" || Number(experienceYears) < 0) {
          errors.experienceYears = "Isi pengalaman berlayar dalam tahun.";
        }
        if (!licenseNumber.trim()) {
          errors.licenseNumber = "Isi nomor lisensi atau buku pelaut Anda.";
        } else if (captainCheck.status === "taken") {
          errors.licenseNumber =
            captainCheck.message ||
            "Akun resmi nahkoda untuk nomor lisensi ini sudah aktif. Silakan masuk atau gunakan nomor lisensi milik Anda sendiri.";
        }
      }
    } else if (step === 4) {
      if (!agreeTerms) {
        errors.agreeTerms = "Centang persetujuan syarat & ketentuan untuk melanjutkan.";
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (wizStep < 4) {
      if (!validateRegisterStep(wizStep)) return;
      if (wizStep === 3 && shipRegCheck.status !== "unassigned") {
        setShipRegCheck({ status: "checking" });
        const res = await shipsService.checkRegistration(shipReg.trim(), role);
        const check = applyShipCheckResult(res);
        if (!check.ok) return;
      }
      setWizStep(wizStep + 1);
      return;
    }
    if (!validateRegisterStep(4)) return;

    setRegisterLoading(true);
    try {
      const res = await authService.register({
        username: regUsername.trim(),
        email: regEmail.trim(),
        password: regPassword,
        password_confirm: regPasswordConfirm,
        role: role,
        full_name: (role === "owner" && ownerType === "badan-usaha" && regCompanyName.trim() ? regCompanyName.trim() : regFullName.trim()),
        phone: regPhone.trim(),
        contact_info: regPhone.trim(),
        owner_type: role === "owner" ? (ownerType === "badan-usaha" ? "company" : "individual") : "individual",
        ship_code: shipReg.trim() ? shipReg.trim() : undefined,
        license_number: role === "captain" && licenseNumber.trim() ? licenseNumber.trim() : undefined,
        years_of_experience: role === "captain" ? Number(experienceYears) || 0 : undefined,
        address: role === "owner" && homePort.trim() ? homePort.trim() : undefined,
      });

      if (res.pending_verification) {
        const pendingMsg =
          res.message ||
          "Pendaftaran berhasil dikirim. Akun Anda saat ini berada dalam tahap proses verifikasi admin; pemberitahuan akan dikirim ke email Anda.";
        toast.success(pendingMsg);
        onRegisterSuccess(regUsername.trim(), {
          pendingVerification: true,
          message: pendingMsg,
        });
      } else {
        toast.success("Akun berhasil dibuat. Sekarang Anda bisa masuk.");
        onRegisterSuccess(regUsername.trim(), { pendingVerification: false });
      }
      onNavigateTo("/login");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Pendaftaran gagal. Periksa lagi data yang Anda isi.";
      toast.error(msg);
    } finally {
      setRegisterLoading(false);
    }
  };

  return (
    <section className="col col-daftar" id="col-daftar" aria-labelledby="h-daftar">
      <div className="center">
        <div className="form-wrap">
          <h1 id="h-daftar" tabIndex={-1}>
            Buat akun FishPro
          </h1>
          <p className="lead">
            Ikuti 4 langkah singkat untuk membuat akun FishPro.
          </p>

          {/* Stepper Progress Indicator */}
          <ol className="stepper" id="wiz-stepper" aria-label="Tahapan pendaftaran">
            <li className={`step-item ${wizStep === 1 ? "active" : wizStep > 1 ? "done" : ""}`} data-step="1">
              <span className="step-dot">
                <span className="step-num">1</span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
              </span>
              <span className="step-label">Identitas</span>
            </li>
            <li className={`step-item ${wizStep === 2 ? "active" : wizStep > 2 ? "done" : ""}`} data-step="2">
              <span className="step-dot">
                <span className="step-num">2</span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
              </span>
              <span className="step-label">Akun</span>
            </li>
            <li className={`step-item ${wizStep === 3 ? "active" : wizStep > 3 ? "done" : ""}`} data-step="3">
              <span className="step-dot">
                <span className="step-num">3</span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
              </span>
              <span className="step-label">Operasional</span>
            </li>
            <li className={`step-item ${wizStep === 4 ? "active" : ""}`} data-step="4">
              <span className="step-dot">
                <span className="step-num">4</span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
              </span>
              <span className="step-label">Konfirmasi</span>
            </li>
          </ol>

          <form id="form-daftar" onSubmit={handleRegisterSubmit} noValidate>
            {/* STEP 1: IDENTITAS */}
            <div className={`wiz-step ${wizStep === 1 ? "active" : ""}`} data-wiz="1">
              <div className="field">
                <label>Daftar sebagai</label>
                <div className="role-grid" role="radiogroup" aria-label="Pilihan peran">
                  <label
                    className={`role-card ${role === "owner" ? "selected" : ""}`}
                    onClick={() => setRole("owner")}
                  >
                    <input
                      type="radio"
                      name="d-role"
                      value="owner"
                      checked={role === "owner"}
                      onChange={() => setRole("owner")}
                    />
                    <div className="role-top">
                      <span className="role-icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M2 21c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1 .6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1" />
                          <path d="M19.38 20A11.6 11.6 0 0 0 21 14l-9-4-9 4c0 2.9.94 5.34 2.81 7.76" />
                          <path d="M19 13V7a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v6" />
                          <path d="M12 10v4" />
                          <path d="M12 2v3" />
                        </svg>
                      </span>
                      <span className="role-radio" aria-hidden="true" />
                    </div>
                    <div className="role-title">Pemilik Kapal</div>
                    <div className="role-desc">Kelola armada, kuota &amp; PNBP</div>
                  </label>

                  <label
                    className={`role-card ${role === "captain" ? "selected" : ""}`}
                    onClick={() => setRole("captain")}
                  >
                    <input
                      type="radio"
                      name="d-role"
                      value="captain"
                      checked={role === "captain"}
                      onChange={() => setRole("captain")}
                    />
                    <div className="role-top">
                      <span className="role-icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="12" cy="12" r="9" />
                          <circle cx="12" cy="12" r="2.5" />
                          <path d="M12 3v6.5M12 14.5V21M3 12h6.5M14.5 12H21M5.6 5.6l4.6 4.6M13.8 13.8l4.6 4.6M18.4 5.6l-4.6 4.6M10.2 13.8l-4.6 4.6" />
                        </svg>
                      </span>
                      <span className="role-radio" aria-hidden="true" />
                    </div>
                    <div className="role-title">Nahkoda</div>
                    <div className="role-desc">Catatan tangkapan &amp; kuota kapal</div>
                  </label>
                </div>
              </div>

              {role === "owner" && (
                <div className="field" id="own-group">
                  <span className="lbl" id="l-own">Tipe kepemilikan</span>
                  <div
                    role="radiogroup"
                    aria-labelledby="l-own"
                    id="seg"
                    className="seg"
                  >
                    <button
                      type="button"
                      role="radio"
                      aria-checked={ownerType === "perorangan"}
                      data-v="person"
                      onClick={() => setOwnerType("perorangan")}
                    >
                      Perorangan
                    </button>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={ownerType === "badan-usaha"}
                      data-v="company"
                      onClick={() => setOwnerType("badan-usaha")}
                    >
                      Badan usaha (PT / CV)
                    </button>
                  </div>
                </div>
              )}

              <div className={`field ${fieldErrors.regFullName ? "invalid" : ""}`}>
                <label htmlFor="d-nama">
                  Nama lengkap
                  <RequiredMark />
                </label>
                <div className="control">
                  <svg className="lead-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="8" r="4" />
                    <path d="M4 21a8 8 0 0 1 16 0" />
                  </svg>
                  <input
                    type="text"
                    id="d-nama"
                    value={regFullName}
                    onChange={(e) => {
                      setRegFullName(e.target.value);
                      clearFieldError("regFullName");
                    }}
                    autoComplete="name"
                    placeholder="Contoh: Budi Santoso"
                  />
                </div>
                {fieldErrors.regFullName && (
                  <p className="field-error-text">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" y1="8" x2="12" y2="12" />
                      <line x1="12" y1="16" x2="12.01" y2="16" />
                    </svg>
                    <span>{fieldErrors.regFullName}</span>
                  </p>
                )}
              </div>

              {role === "owner" && ownerType === "badan-usaha" && (
                <div className={`field ${fieldErrors.regCompanyName ? "invalid" : ""}`} id="wrap-perusahaan">
                  <label htmlFor="d-perusahaan">
                    Nama perusahaan
                    <RequiredMark />
                  </label>
                  <div className="control">
                    <svg className="lead-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M3 21h18M5 21V7l8-4v18M13 21V3l6 4v14" />
                    </svg>
                    <input
                      type="text"
                      id="d-perusahaan"
                      value={regCompanyName}
                      onChange={(e) => {
                        setRegCompanyName(e.target.value);
                        clearFieldError("regCompanyName");
                      }}
                      placeholder="Contoh: PT Samudera Bahari Nusantara"
                    />
                  </div>
                  {fieldErrors.regCompanyName && (
                    <p className="field-error-text">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="10" />
                        <line x1="12" y1="8" x2="12" y2="12" />
                        <line x1="12" y1="16" x2="12.01" y2="16" />
                      </svg>
                      <span>{fieldErrors.regCompanyName}</span>
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* STEP 2: AKUN */}
            <div className={`wiz-step ${wizStep === 2 ? "active" : ""}`} data-wiz="2">
              <div className={`field ${fieldErrors.regUsername ? "invalid" : ""}`}>
                <label htmlFor="d-user">
                  Nama pengguna
                  <RequiredMark />
                </label>
                <div className="control">
                  <svg className="lead-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="4" />
                    <path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8" />
                  </svg>
                  <input
                    type="text"
                    id="d-user"
                    value={regUsername}
                    onChange={(e) => {
                      setRegUsername(e.target.value);
                      clearFieldError("regUsername");
                    }}
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck="false"
                    placeholder="Contoh: budi_samudera"
                  />
                </div>
                {fieldErrors.regUsername && (
                  <p className="field-error-text">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" y1="8" x2="12" y2="12" />
                      <line x1="12" y1="16" x2="12.01" y2="16" />
                    </svg>
                    <span>{fieldErrors.regUsername}</span>
                  </p>
                )}
              </div>

              <div className="field-row">
                <div className={`field ${fieldErrors.regEmail ? "invalid" : ""}`}>
                  <label htmlFor="d-email">
                    Email
                    <RequiredMark />
                  </label>
                  <div className="control">
                    <svg className="lead-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect x="3" y="5" width="18" height="14" rx="2" />
                      <path d="m3 7 9 6 9-6" />
                    </svg>
                    <input
                      type="email"
                      id="d-email"
                      value={regEmail}
                      onChange={(e) => {
                        setRegEmail(e.target.value);
                        clearFieldError("regEmail");
                      }}
                      autoComplete="email"
                      placeholder="nama@contoh.com"
                    />
                  </div>
                  {fieldErrors.regEmail && (
                    <p className="field-error-text">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="10" />
                        <line x1="12" y1="8" x2="12" y2="12" />
                        <line x1="12" y1="16" x2="12.01" y2="16" />
                      </svg>
                      <span>{fieldErrors.regEmail}</span>
                    </p>
                  )}
                </div>

                <div className={`field ${fieldErrors.regPhone ? "invalid" : ""}`}>
                  <label htmlFor="d-telp">
                    Nomor telepon
                    <RequiredMark />
                  </label>
                  <div className="control">
                    <svg className="lead-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                    </svg>
                    <input
                      type="tel"
                      id="d-telp"
                      value={regPhone}
                      onChange={(e) => {
                        setRegPhone(e.target.value);
                        clearFieldError("regPhone");
                      }}
                      autoComplete="tel"
                      placeholder="081234567890"
                    />
                  </div>
                  {fieldErrors.regPhone && (
                    <p className="field-error-text">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="10" />
                        <line x1="12" y1="8" x2="12" y2="12" />
                        <line x1="12" y1="16" x2="12.01" y2="16" />
                      </svg>
                      <span>{fieldErrors.regPhone}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className={`field ${fieldErrors.regPassword ? "invalid" : ""}`}>
                <label htmlFor="d-pass">
                  Kata sandi
                  <RequiredMark />
                </label>
                <div className="control">
                  <svg className="lead-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="4" y="11" width="16" height="10" rx="2" />
                    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                  </svg>
                  <input
                    type={showRegPass ? "text" : "password"}
                    id="d-pass"
                    value={regPassword}
                    onChange={(e) => {
                      setRegPassword(e.target.value);
                      clearFieldError("regPassword");
                    }}
                    autoComplete="new-password"
                    placeholder="Buat kata sandi"
                  />
                  <button
                    className="toggle"
                    type="button"
                    onClick={() => setShowRegPass(!showRegPass)}
                    aria-label={showRegPass ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                  >
                    {showRegPass ? (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                        <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                        <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                        <line x1="2" x2="22" y1="2" y2="22" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>

                {fieldErrors.regPassword && (
                  <p className="field-error-text">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" y1="8" x2="12" y2="12" />
                      <line x1="12" y1="16" x2="12.01" y2="16" />
                    </svg>
                    <span>{fieldErrors.regPassword}</span>
                  </p>
                )}

                {/* 4 Bar Segment Minimalis Sesuai Desain */}
                <div
                  className="grid grid-cols-4 gap-2"
                  style={{ marginTop: "12px", marginBottom: "8px" }}
                >
                  <div
                    className={`h-[3px] rounded-full transition-all duration-200 ${
                      regPassword && passStrength.score >= 1
                        ? passStrength.colorClass
                        : "bg-[#e2e8f0] dark:bg-[#1e293b]"
                    }`}
                  />
                  <div
                    className={`h-[3px] rounded-full transition-all duration-200 ${
                      regPassword && passStrength.score >= 2
                        ? passStrength.colorClass
                        : "bg-[#e2e8f0] dark:bg-[#1e293b]"
                    }`}
                  />
                  <div
                    className={`h-[3px] rounded-full transition-all duration-200 ${
                      regPassword && passStrength.score >= 3
                        ? passStrength.colorClass
                        : "bg-[#e2e8f0] dark:bg-[#1e293b]"
                    }`}
                  />
                  <div
                    className={`h-[3px] rounded-full transition-all duration-200 ${
                      regPassword && passStrength.score >= 4
                        ? passStrength.colorClass
                        : "bg-[#e2e8f0] dark:bg-[#1e293b]"
                    }`}
                  />
                </div>

                <p className="hint" style={{ marginTop: "0px", fontSize: "13px", color: "var(--muted)" }}>
                  Gunakan min. 8 karakter dengan huruf, angka, dan simbol.
                </p>
              </div>

              <div className={`field ${fieldErrors.regPasswordConfirm ? "invalid" : ""}`}>
                <label htmlFor="d-pass2">
                  Ulangi kata sandi
                  <RequiredMark />
                </label>
                <div className="control">
                  <svg className="lead-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="4" y="11" width="16" height="10" rx="2" />
                    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                  </svg>
                  <input
                    type={showRegPass2 ? "text" : "password"}
                    id="d-pass2"
                    value={regPasswordConfirm}
                    onChange={(e) => {
                      setRegPasswordConfirm(e.target.value);
                      clearFieldError("regPasswordConfirm");
                    }}
                    autoComplete="new-password"
                    placeholder="Ketik ulang kata sandi"
                  />
                  <button
                    className="toggle"
                    type="button"
                    onClick={() => setShowRegPass2(!showRegPass2)}
                    aria-label={showRegPass2 ? "Sembunyikan konfirmasi kata sandi" : "Tampilkan konfirmasi kata sandi"}
                  >
                    {showRegPass2 ? (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                        <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                        <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                        <line x1="2" x2="22" y1="2" y2="22" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>

                {fieldErrors.regPasswordConfirm && (
                  <p className="field-error-text">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" y1="8" x2="12" y2="12" />
                      <line x1="12" y1="16" x2="12.01" y2="16" />
                    </svg>
                    <span>{fieldErrors.regPasswordConfirm}</span>
                  </p>
                )}

                {/* Password Match Status */}
                {passwordsMatch && (
                  <p className="mt-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1.5">
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 6 9 17l-5-5" />
                    </svg>
                    Kata sandi cocok
                  </p>
                )}
                {passwordsMismatch && (
                  <p className="mt-1.5 text-xs text-rose-500 dark:text-rose-400 font-medium flex items-center gap-1.5">
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="15" y1="9" x2="9" y2="15" />
                      <line x1="9" y1="9" x2="15" y2="15" />
                    </svg>
                    Kata sandi belum cocok
                  </p>
                )}
              </div>
            </div>

            {/* STEP 3: OPERASIONAL */}
            <div className={`wiz-step ${wizStep === 3 ? "active" : ""}`} data-wiz="3">
              {role === "owner" ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  <div className="field-row">
                    <div className={`field ${fieldErrors.shipName ? "invalid" : ""}`}>
                      <label htmlFor="d-kapal">
                        Nama kapal
                        <RequiredMark />
                      </label>
                      <div className="control">
                        <svg className="lead-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M2 21c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1 .6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1" />
                          <path d="M19.38 20A11.6 11.6 0 0 0 21 14l-9-4-9 4c0 2.9.94 5.34 2.81 7.76" />
                        </svg>
                        <input
                          type="text"
                          id="d-kapal"
                          value={shipName}
                          onChange={(e) => {
                            setShipName(e.target.value);
                            clearFieldError("shipName");
                          }}
                          placeholder="Contoh: KM Bahari 01"
                        />
                      </div>
                      {fieldErrors.shipName && (
                        <p className="field-error-text">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="12" cy="12" r="10" />
                            <line x1="12" y1="8" x2="12" y2="12" />
                            <line x1="12" y1="16" x2="12.01" y2="16" />
                          </svg>
                          <span>{fieldErrors.shipName}</span>
                        </p>
                      )}
                    </div>

                    <div className={`field ${fieldErrors.shipReg ? "invalid" : ""}`}>
                      <label htmlFor="d-reg-kapal">
                        Nomor registrasi kapal
                        <RequiredMark />
                      </label>
                      <div className="control">
                        <svg className="lead-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <rect x="3" y="4" width="18" height="16" rx="2" />
                          <path d="M7 8h10M7 12h10M7 16h6" />
                        </svg>
                        <input
                          type="text"
                          id="d-reg-kapal"
                          value={shipReg}
                          onChange={(e) => {
                            const val = e.target.value;
                            setShipReg(val);
                            clearFieldError("shipReg");
                          setShipRegCheck(
                            val.trim().length > 0 ? { status: "checking" } : { status: "idle" }
                          );
                          }}
                          placeholder="Contoh: REG-99421-ID"
                        />
                      </div>
                      {fieldErrors.shipReg && (
                        <p className="field-error-text">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="12" cy="12" r="10" />
                            <line x1="12" y1="8" x2="12" y2="12" />
                            <line x1="12" y1="16" x2="12.01" y2="16" />
                          </svg>
                          <span>{fieldErrors.shipReg}</span>
                        </p>
                      )}
                      {!fieldErrors.shipReg && shipRegCheck.status === "checking" && (
                        <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                          Memeriksa nomor registrasi kapal di database...
                        </p>
                      )}
                      {!fieldErrors.shipReg && shipRegCheck.status === "unassigned" && (
                        <p className="mt-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                          {shipRegCheck.message ||
                            `Kapal "${shipRegCheck.shipName}" ditemukan. Setelah mendaftar, akun pemilik kapal akan berstatus Diproses menunggu konfirmasi Super Admin.`}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className={`field ${fieldErrors.homePort ? "invalid" : ""}`}>
                    <label htmlFor="d-pelabuhan">
                      Pelabuhan pangkalan
                      <RequiredMark />
                    </label>
                    <div className="control">
                      <svg className="lead-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                        <circle cx="12" cy="10" r="3" />
                      </svg>
                      <input
                        type="text"
                        id="d-pelabuhan"
                        value={homePort}
                        onChange={(e) => {
                          setHomePort(e.target.value);
                          clearFieldError("homePort");
                        }}
                        placeholder="Contoh: Pelabuhan Muara Baru, Jakarta"
                      />
                    </div>
                    {fieldErrors.homePort && (
                      <p className="field-error-text">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="12" cy="12" r="10" />
                          <line x1="12" y1="8" x2="12" y2="12" />
                          <line x1="12" y1="16" x2="12.01" y2="16" />
                        </svg>
                        <span>{fieldErrors.homePort}</span>
                      </p>
                    )}
                  </div>

                  <div className={`field ${fieldErrors.wpp ? "invalid" : ""}`}>
                    <label htmlFor="d-wpp">
                      Wilayah Pengelolaan Perikanan (WPPNRI)
                      <RequiredMark />
                    </label>
                    <div className="control">
                      <svg className="lead-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <circle cx="12" cy="12" r="10" />
                        <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
                        <path d="M2 12h20" />
                      </svg>
                      <select
                        id="d-wpp"
                        value={wpp}
                        disabled={loadingWpp || wppOptions.length === 0}
                        onChange={(e) => {
                          setWpp(e.target.value);
                          clearFieldError("wpp");
                        }}
                      >
                        {loadingWpp ? (
                          <option value="">Memuat daftar wilayah WPP...</option>
                        ) : wppOptions.length === 0 ? (
                          <option value="">
                            {wppLoadError
                              ? "Gagal memuat wilayah WPP"
                              : "Belum ada wilayah WPP terdaftar"}
                          </option>
                        ) : (
                          wppOptions.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))
                        )}
                      </select>
                      <svg className="trail-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="m6 9 6 6 6-6" />
                      </svg>
                    </div>
                    {fieldErrors.wpp && (
                      <p className="field-error-text">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="12" cy="12" r="10" />
                          <line x1="12" y1="8" x2="12" y2="12" />
                          <line x1="12" y1="16" x2="12.01" y2="16" />
                        </svg>
                        <span>{fieldErrors.wpp}</span>
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  <div className={`field ${fieldErrors.shipReg ? "invalid" : ""}`}>
                    <label htmlFor="d-reg-kapal-nahkoda">
                      Nomor registrasi kapal yang dinahkodai
                      <RequiredMark />
                    </label>
                    <div className="control">
                      <svg className="lead-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <rect x="3" y="4" width="18" height="16" rx="2" />
                        <path d="M7 8h10M7 12h10M7 16h6" />
                      </svg>
                      <input
                        type="text"
                        id="d-reg-kapal-nahkoda"
                        value={shipReg}
                        onChange={(e) => {
                          const val = e.target.value;
                          setShipReg(val);
                          clearFieldError("shipReg");
                          setShipRegCheck(
                            val.trim().length > 0 ? { status: "checking" } : { status: "idle" }
                          );
                        }}
                        placeholder="Contoh: REG-99421-ID"
                      />
                    </div>
                    {fieldErrors.shipReg && (
                      <p className="field-error-text">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="12" cy="12" r="10" />
                          <line x1="12" y1="8" x2="12" y2="12" />
                          <line x1="12" y1="16" x2="12.01" y2="16" />
                        </svg>
                        <span>{fieldErrors.shipReg}</span>
                      </p>
                    )}
                    {!fieldErrors.shipReg && shipRegCheck.status === "checking" && (
                      <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                        Memeriksa nomor registrasi kapal di database...
                      </p>
                    )}
                    {!fieldErrors.shipReg && shipRegCheck.status === "unassigned" && (
                      <p className="mt-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                        {shipRegCheck.message ||
                          `Kapal "${shipRegCheck.shipName}" ditemukan. Setelah mendaftar, akun nahkoda akan berstatus Diproses menunggu konfirmasi Super Admin.`}
                      </p>
                    )}
                  </div>

                  <div className={`field ${fieldErrors.experienceYears ? "invalid" : ""}`}>
                    <label htmlFor="d-pengalaman">
                      Pengalaman berlayar (tahun)
                      <RequiredMark />
                    </label>
                    <div className="control">
                      <svg className="lead-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <circle cx="12" cy="12" r="10" />
                        <polyline points="12 6 12 12 16 14" />
                      </svg>
                      <input
                        type="number"
                        id="d-pengalaman"
                        min="0"
                        max="70"
                        step="1"
                        value={experienceYears}
                        onChange={(e) => {
                          setExperienceYears(e.target.value);
                          clearFieldError("experienceYears");
                        }}
                        placeholder="Contoh: 5"
                      />
                    </div>
                    {fieldErrors.experienceYears && (
                      <p className="field-error-text">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="12" cy="12" r="10" />
                          <line x1="12" y1="8" x2="12" y2="12" />
                          <line x1="12" y1="16" x2="12.01" y2="16" />
                        </svg>
                        <span>{fieldErrors.experienceYears}</span>
                      </p>
                    )}
                  </div>

                  <div className={`field ${fieldErrors.licenseNumber ? "invalid" : ""}`}>
                    <label htmlFor="d-lisensi">
                      Nomor lisensi pelaut / buku pelaut
                      <RequiredMark />
                    </label>
                    <div className="control">
                      <svg className="lead-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z" />
                        <path d="M6 6h10M6 10h10" />
                      </svg>
                      <input
                        type="text"
                        id="d-lisensi"
                        value={licenseNumber}
                        onChange={(e) => {
                          const val = e.target.value;
                          setLicenseNumber(val);
                          clearFieldError("licenseNumber");
                          setCaptainCheck(
                            val.trim().length >= 3 ? { status: "checking" } : { status: "idle" }
                          );
                        }}
                        placeholder="Contoh: 62-XXXXX-BST"
                      />
                    </div>
                    {fieldErrors.licenseNumber && (
                      <p className="field-error-text">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="12" cy="12" r="10" />
                          <line x1="12" y1="8" x2="12" y2="12" />
                          <line x1="12" y1="16" x2="12.01" y2="16" />
                        </svg>
                        <span>{fieldErrors.licenseNumber}</span>
                      </p>
                    )}
                    {!fieldErrors.licenseNumber && captainCheck.status === "checking" && (
                      <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                        Memeriksa nomor lisensi nahkoda...
                      </p>
                    )}
                    {!fieldErrors.licenseNumber && captainCheck.status === "unassigned" && (
                      <p className="mt-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                        {captainCheck.message ||
                          `Profil nahkoda "${captainCheck.fullName}" ditemukan dan akun login belum aktif.`}
                      </p>
                    )}
                    {!fieldErrors.licenseNumber && captainCheck.status === "available" && (
                      <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                        {captainCheck.message ||
                          "Nomor lisensi belum terdaftar di sistem dan akan dibuatkan profil baru menunggu konfirmasi Super Admin."}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* STEP 4: KONFIRMASI */}
            <div className={`wiz-step ${wizStep === 4 ? "active" : ""}`} data-wiz="4">
              <div className="summary-box" id="d-summary" aria-label="Ringkasan data pendaftaran">
                <div className="summary-group">
                  <div className="summary-head">Identitas &amp; Peran</div>
                  <div className="summary-row">
                    <span className="summary-label">Peran Akun</span>
                    <span className="summary-val">{role === "owner" ? "Pemilik Kapal" : "Nahkoda"}</span>
                  </div>
                  {role === "owner" && (
                    <div className="summary-row">
                      <span className="summary-label">Kepemilikan</span>
                      <span className="summary-val">{ownerType === "badan-usaha" ? "Badan Usaha" : "Perorangan"}</span>
                    </div>
                  )}
                  <div className="summary-row">
                    <span className="summary-label">Nama Lengkap</span>
                    <span className="summary-val">{regFullName || "—"}</span>
                  </div>
                  {role === "owner" && ownerType === "badan-usaha" && (
                    <div className="summary-row">
                      <span className="summary-label">Perusahaan</span>
                      <span className="summary-val">{regCompanyName || "—"}</span>
                    </div>
                  )}
                </div>

                <div className="summary-group">
                  <div className="summary-head">Akun &amp; Kontak</div>
                  <div className="summary-row">
                    <span className="summary-label">Nama Pengguna</span>
                    <span className="summary-val">{regUsername || "—"}</span>
                  </div>
                  <div className="summary-row">
                    <span className="summary-label">Email</span>
                    <span className="summary-val">{regEmail || "—"}</span>
                  </div>
                  <div className="summary-row">
                    <span className="summary-label">Nomor Telepon</span>
                    <span className="summary-val">{regPhone || "—"}</span>
                  </div>
                </div>

                <div className="summary-group">
                  <div className="summary-head">
                    {role === "owner" ? "Operasional Kapal" : "Operasional Nahkoda"}
                  </div>
                  {role === "owner" ? (
                    <>
                      <div className="summary-row">
                        <span className="summary-label">Nama Kapal</span>
                        <span className="summary-val">{shipName || "—"}</span>
                      </div>
                      <div className="summary-row">
                        <span className="summary-label">No. Registrasi</span>
                        <span className="summary-val">{shipReg || "—"}</span>
                      </div>
                      <div className="summary-row">
                        <span className="summary-label">Pelabuhan Pangkalan</span>
                        <span className="summary-val">{homePort || "—"}</span>
                      </div>
                      <div className="summary-row">
                        <span className="summary-label">Wilayah Tangkap</span>
                        <span className="summary-val">{selectedWppLabel || "—"}</span>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="summary-row">
                        <span className="summary-label">No. Registrasi Kapal</span>
                        <span className="summary-val">{shipReg || "—"}</span>
                      </div>
                      <div className="summary-row">
                        <span className="summary-label">Pengalaman Berlayar</span>
                        <span className="summary-val">{experienceYears} Tahun</span>
                      </div>
                      <div className="summary-row">
                        <span className="summary-label">No. Lisensi / Buku Pelaut</span>
                        <span className="summary-val">{licenseNumber || "—"}</span>
                      </div>
                    </>
                  )}
                </div>
              </div>

              <label className="check">
                <input
                  type="checkbox"
                  id="d-setuju"
                  checked={agreeTerms}
                  onChange={(e) => {
                    setAgreeTerms(e.target.checked);
                    clearFieldError("agreeTerms");
                  }}
                />
                <span>
                  Saya menyetujui <a className="link" href="#syarat" onClick={(e) => e.preventDefault()}>Syarat &amp; Ketentuan</a> serta{" "}
                  <a className="link" href="#privasi" onClick={(e) => e.preventDefault()}>Kebijakan Privasi</a> FishPro.
                </span>
              </label>

              {fieldErrors.agreeTerms && (
                <p className="field-error-text" style={{ marginTop: "8px" }}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                  <span>{fieldErrors.agreeTerms}</span>
                </p>
              )}
            </div>

            {/* Navigasi Wizard */}
            <div className={`wiz-nav ${wizStep > 1 ? "has-back" : ""}`}>
              {wizStep > 1 && (
                <button
                  className="btn-secondary"
                  type="button"
                  onClick={() => setWizStep(wizStep - 1)}
                  disabled={registerLoading}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="w-4 h-4"
                    aria-hidden="true"
                  >
                    <path d="m15 18-6-6 6-6" />
                  </svg>
                  <span>Kembali</span>
                </button>
              )}
              {wizStep < 4 ? (
                <button
                  className="btn-primary"
                  type="button"
                  onClick={() => {
                    if (validateRegisterStep(wizStep)) setWizStep(wizStep + 1);
                  }}
                >
                  <span>Lanjut</span>
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="w-4 h-4"
                    aria-hidden="true"
                  >
                    <path d="m9 18 6-6-6-6" />
                  </svg>
                </button>
              ) : (
                <button
                  className={`btn-primary ${registerLoading ? "busy" : ""}`}
                  type="submit"
                  disabled={registerLoading}
                  aria-busy={registerLoading || undefined}
                >
                  <span className="spinner" aria-hidden="true" />
                  <span className="label">Buat akun</span>
                </button>
              )}
            </div>

            <p className="switch">
              Sudah punya akun?{" "}
              <button
                type="button"
                className="link btn-text-link"
                onClick={() => onNavigateTo("/login")}
              >
                Masuk di sini
              </button>
            </p>
          </form>
        </div>
      </div>
      <footer>
        <span>&copy; 2026 FishPro</span>
      </footer>
    </section>
  );
}
