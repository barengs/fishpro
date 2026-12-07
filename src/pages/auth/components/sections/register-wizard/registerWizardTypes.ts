export type RegisterRole = "owner" | "captain";
export type OwnerType = "perorangan" | "badan-usaha";

export interface AuthRegisterWizardSectionProps {
  onNavigateTo: (path: string) => void;
  onRegisterSuccess: (
    username: string,
    options?: { pendingVerification?: boolean; message?: string },
  ) => void;
}

export type ShipRegCheckState =
  | { status: "idle" }
  | { status: "checking" }
  | { status: "not_found"; message: string }
  | { status: "unassigned"; shipName: string; message?: string }
  | { status: "taken"; shipName: string; message?: string };

export type CaptainCheckState =
  | { status: "idle" }
  | { status: "checking" }
  | { status: "available"; message?: string }
  | { status: "unassigned"; fullName: string; message?: string }
  | { status: "taken"; fullName: string; message?: string };

export interface PasswordStrengthInfo {
  score: number;
  label: string;
  colorClass: string;
  textClass: string;
}

export function getPasswordStrength(password: string): PasswordStrengthInfo {
  if (!password) {
    return { score: 0, label: "", colorClass: "", textClass: "" };
  }

  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[a-zA-Z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^a-zA-Z0-9]/.test(password)) score += 1;

  if (score <= 1) {
    return {
      score: 1,
      label: "Sangat Lemah",
      colorClass: "bg-red-500",
      textClass: "text-red-500",
    };
  }
  if (score === 2) {
    return {
      score: 2,
      label: "Cukup",
      colorClass: "bg-amber-500",
      textClass: "text-amber-500",
    };
  }
  if (score === 3) {
    return {
      score: 3,
      label: "Kuat",
      colorClass: "bg-blue-600",
      textClass: "text-blue-600",
    };
  }
  return {
    score: 4,
    label: "Sangat Kuat",
    colorClass: "bg-emerald-600",
    textClass: "text-emerald-600",
  };
}

export interface ValidateRegisterStepInput {
  step: number;
  role: RegisterRole;
  ownerType: OwnerType;
  regFullName: string;
  regCompanyName: string;
  regUsername: string;
  regEmail: string;
  regPhone: string;
  regPassword: string;
  regPasswordConfirm: string;
  shipName: string;
  shipReg: string;
  homePort: string;
  wpp: string;
  experienceYears: string;
  licenseNumber: string;
  agreeTerms: boolean;
  shipRegCheck: ShipRegCheckState;
  captainCheck: CaptainCheckState;
}

export function validateRegisterStep(
  input: ValidateRegisterStepInput,
): Record<string, string> {
  const errors: Record<string, string> = {};
  const {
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
  } = input;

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
      errors.agreeTerms =
        "Centang persetujuan syarat & ketentuan untuk melanjutkan.";
    }
  }

  return errors;
}
