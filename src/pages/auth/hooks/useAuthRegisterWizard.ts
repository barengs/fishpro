import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useToast } from "../../../components/toast";
import { authService } from "../../../services/auth";
import {
  formatFishingAreaOption,
  regionsService,
  type FishingArea,
} from "../../../services/regions";
import { shipsService } from "../../../services/ships";
import {
  getPasswordStrength,
  validateRegisterStep,
  type AuthRegisterWizardSectionProps,
  type CaptainCheckState,
  type OwnerType,
  type RegisterRole,
  type ShipRegCheckState,
} from "../components/sections/register-wizard/registerWizardTypes";

export function useAuthRegisterWizard({
  onNavigateTo,
  onRegisterSuccess,
}: AuthRegisterWizardSectionProps) {
  const toast = useToast();

  const [wizStep, setWizStep] = useState<number>(1);
  const [role, setRole] = useState<RegisterRole>("owner");
  const [ownerType, setOwnerType] = useState<OwnerType>("perorangan");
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
  const [experienceYears, setExperienceYears] = useState("5");
  const [licenseNumber, setLicenseNumber] = useState("");

  const [agreeTerms, setAgreeTerms] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [registerLoading, setRegisterLoading] = useState(false);
  const [shipRegCheck, setShipRegCheck] = useState<ShipRegCheckState>({
    status: "idle",
  });
  const [captainCheck, setCaptainCheck] = useState<CaptainCheckState>({
    status: "idle",
  });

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
      try {
        const areas = await regionsService.getAll(undefined, true);
        if (ignore) return;
        const safeAreas = Array.isArray(areas) ? areas : [];
        setWppAreas(safeAreas);
        setWppLoadError(false);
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

  const applyShipCheckResult = useCallback(
    (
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
        (!res.status &&
          (role === "owner" ? ownerHasAccount : captainHasAccount));

      if (isTaken) {
        const msg =
          res.message ||
          "No. registrasi ini sudah digunakan di kapal lain. Mohon gunakan nomor registrasi milik Anda sendiri.";
        setShipRegCheck({
          status: "taken",
          shipName: foundShip.name,
          message: msg,
        });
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
    },
    [role],
  );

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
  }, [shipReg, wizStep, role, applyShipCheckResult]);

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
        setCaptainCheck({
          status: "taken",
          fullName: foundCaptain.full_name,
          message: msg,
        });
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

  const handleShipRegChange = (val: string) => {
    setShipReg(val);
    clearFieldError("shipReg");
    setShipRegCheck(
      val.trim().length > 0 ? { status: "checking" } : { status: "idle" },
    );
  };

  const handleLicenseNumberChange = (val: string) => {
    setLicenseNumber(val);
    clearFieldError("licenseNumber");
    setCaptainCheck(
      val.trim().length >= 3 ? { status: "checking" } : { status: "idle" },
    );
  };

  const passStrength = getPasswordStrength(regPassword);
  const passwordsMatch =
    regPasswordConfirm.length > 0 && regPassword === regPasswordConfirm;
  const passwordsMismatch =
    regPasswordConfirm.length > 0 && regPassword !== regPasswordConfirm;

  const validateStep = (step: number): boolean => {
    const errors = validateRegisterStep({
      step,
      role,
      ownerType,
      regFullName,
      regCompanyName,
      regUsername,
      regEmail,
      regPhone,
      regPassword,
      regPasswordConfirm,
      shipName,
      shipReg,
      homePort,
      wpp,
      experienceYears,
      licenseNumber,
      agreeTerms,
      shipRegCheck,
      captainCheck,
    });
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleNextStep = () => {
    if (validateStep(wizStep)) {
      setWizStep(wizStep + 1);
    }
  };

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (wizStep < 4) {
      if (!validateStep(wizStep)) return;
      if (wizStep === 3 && shipRegCheck.status !== "unassigned") {
        setShipRegCheck({ status: "checking" });
        const res = await shipsService.checkRegistration(shipReg.trim(), role);
        const check = applyShipCheckResult(res);
        if (!check.ok) return;
      }
      setWizStep(wizStep + 1);
      return;
    }
    if (!validateStep(4)) return;

    setRegisterLoading(true);
    try {
      const res = await authService.register({
        username: regUsername.trim(),
        email: regEmail.trim(),
        password: regPassword,
        password_confirm: regPasswordConfirm,
        role: role,
        full_name:
          role === "owner" &&
          ownerType === "badan-usaha" &&
          regCompanyName.trim()
            ? regCompanyName.trim()
            : regFullName.trim(),
        phone: regPhone.trim(),
        contact_info: regPhone.trim(),
        owner_type:
          role === "owner"
            ? ownerType === "badan-usaha"
              ? "company"
              : "individual"
            : "individual",
        ship_code: shipReg.trim() ? shipReg.trim() : undefined,
        license_number:
          role === "captain" && licenseNumber.trim()
            ? licenseNumber.trim()
            : undefined,
        years_of_experience:
          role === "captain" ? Number(experienceYears) || 0 : undefined,
        address:
          role === "owner" && homePort.trim() ? homePort.trim() : undefined,
      });

      if (res.pending_verification) {
        const pendingMsg =
          res.message ||
          "Admin atau staf pelabuhan sedang memeriksa akun Anda. Anda bisa masuk ke sistem setelah verifikasi disetujui.";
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
      const msg =
        err instanceof Error
          ? err.message
          : "Pendaftaran gagal. Periksa lagi data yang Anda isi.";
      toast.error(msg);
    } finally {
      setRegisterLoading(false);
    }
  };

  return {
    wizStep,
    setWizStep,
    role,
    setRole,
    ownerType,
    setOwnerType,
    regFullName,
    setRegFullName,
    regCompanyName,
    setRegCompanyName,
    regUsername,
    setRegUsername,
    regEmail,
    setRegEmail,
    regPhone,
    setRegPhone,
    regPassword,
    setRegPassword,
    regPasswordConfirm,
    setRegPasswordConfirm,
    showRegPass,
    setShowRegPass,
    showRegPass2,
    setShowRegPass2,
    shipName,
    setShipName,
    shipReg,
    handleShipRegChange,
    homePort,
    setHomePort,
    wpp,
    setWpp,
    wppOptions,
    selectedWppLabel,
    loadingWpp,
    wppLoadError,
    experienceYears,
    setExperienceYears,
    licenseNumber,
    handleLicenseNumberChange,
    agreeTerms,
    setAgreeTerms,
    fieldErrors,
    clearFieldError,
    registerLoading,
    shipRegCheck,
    captainCheck,
    passStrength,
    passwordsMatch,
    passwordsMismatch,
    handleNextStep,
    handleRegisterSubmit,
  };
}
