import { type ReactNode } from "react";
import { Eye, Scale, ShieldCheck, UserCog } from "lucide-react";
import { type Role } from "../../../../services/admin";
import { type UserAccountFieldPlaceholders } from "./AdminRegisterForm";

export type UserRegisterType = "staff" | "superadmin" | "regulator";

export interface RoleChoice {
  key: string;
  submitType: UserRegisterType;
  roleId: number | null;
  label: string;
  cardCaption: string;
  shortTag: string;
  badgeRole: string;
  description: string;
  icon: ReactNode;
  accentClass: string;
  cardClass: string;
  cardSelectedClass: string;
  iconBoxClass: string;
  iconBoxSelectedClass: string;
  checkClass: string;
  titleClass: string;
  defaultDepartment: string;
  defaultPosition: string;
  placeholders: UserAccountFieldPlaceholders;
  sortOrder: number;
}

const EXCLUDED_EXTERNAL_ROLES = new Set(["owner", "captain"]);

function buildStaffChoice(
  roleId: number | null,
  description?: string | null,
): RoleChoice {
  return {
    key: roleId !== null ? `role:${roleId}` : "fallback:staff",
    submitType: "staff",
    roleId,
    label: "Staf Lapangan & Operasional",
    cardCaption: "Staf",
    shortTag: "Staf (admin)",
    badgeRole: "admin",
    description:
      description?.trim() ||
      "Bertugas di lapangan & dermaga untuk penimbangan IoT, verifikasi kapal, dan pencatatan laporan tangkapan.",
    icon: <Scale size={22} strokeWidth={2} aria-hidden="true" />,
    accentClass:
      "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25",
    cardClass:
      "border-emerald-200/90 dark:border-emerald-500/25 bg-emerald-50/60 dark:bg-emerald-500/10 hover:border-emerald-400 dark:hover:border-emerald-400/60 hover:bg-emerald-50/90 dark:hover:bg-emerald-500/15",
    cardSelectedClass:
      "border-emerald-500 dark:border-emerald-400 bg-emerald-50 dark:bg-emerald-500/18 ring-2 ring-emerald-500/20 shadow-sm",
    iconBoxClass:
      "bg-emerald-500/15 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300 border border-emerald-500/25",
    iconBoxSelectedClass:
      "bg-emerald-600 dark:bg-emerald-500 text-white shadow-sm",
    checkClass:
      "border-emerald-600 bg-emerald-600 dark:border-emerald-400 dark:bg-emerald-500 text-white",
    titleClass: "text-emerald-950 dark:text-emerald-100",
    defaultDepartment: "Pelabuhan Perikanan",
    defaultPosition: "Staf Operasional Lapangan & Timbangan IoT",
    placeholders: {
      usernamePlaceholder: "Contoh: staf_pelabuhan",
      fullNameLabel: "Nama Lengkap Petugas",
      fullNamePlaceholder: "Nama lengkap sesuai SK",
      emailLabel: "Email Dinas KKP",
      emailPlaceholder: "staf@kkp.go.id",
      departmentLabel: "Pelabuhan / Unit",
      departmentPlaceholder: "Contoh: Pelabuhan Perikanan Samudera",
      positionLabel: "Jabatan / Posisi",
      positionPlaceholder: "Contoh: Staf Lapangan & Timbangan IoT",
    },
    sortOrder: 0,
  };
}

function buildSuperAdminChoice(
  roleId: number | null,
  description?: string | null,
): RoleChoice {
  return {
    key: roleId !== null ? `role:${roleId}` : "fallback:superadmin",
    submitType: "superadmin",
    roleId,
    label: "Super Admin",
    cardCaption: "Super Admin",
    shortTag: "Super Admin",
    badgeRole: "superadmin",
    description:
      description?.trim() ||
      "Wewenang penuh tata kelola kuota nasional, ledger blockchain, konfigurasi sistem, serta manajemen peran & hak akses.",
    icon: <ShieldCheck size={22} strokeWidth={2} aria-hidden="true" />,
    accentClass:
      "bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/25",
    cardClass:
      "border-purple-200/90 dark:border-purple-500/25 bg-purple-50/60 dark:bg-purple-500/10 hover:border-purple-400 dark:hover:border-purple-400/60 hover:bg-purple-50/90 dark:hover:bg-purple-500/15",
    cardSelectedClass:
      "border-purple-500 dark:border-purple-400 bg-purple-50 dark:bg-purple-500/18 ring-2 ring-purple-500/20 shadow-sm",
    iconBoxClass:
      "bg-purple-500/15 text-purple-600 dark:bg-purple-500/20 dark:text-purple-300 border border-purple-500/25",
    iconBoxSelectedClass:
      "bg-purple-600 dark:bg-purple-500 text-white shadow-sm",
    checkClass:
      "border-purple-600 bg-purple-600 dark:border-purple-400 dark:bg-purple-500 text-white",
    titleClass: "text-purple-950 dark:text-purple-100",
    defaultDepartment: "Tata Kelola Sistem & IT KKP",
    defaultPosition: "Super Administrator",
    placeholders: {
      usernamePlaceholder: "Contoh: admin_pusat",
      fullNameLabel: "Nama Lengkap Administrator",
      fullNamePlaceholder: "Nama lengkap sesuai SK",
      emailLabel: "Email Dinas KKP",
      emailPlaceholder: "admin@kkp.go.id",
      departmentLabel: "Direktorat / Unit IT",
      departmentPlaceholder: "Contoh: Pusat Data & Informasi KKP",
      positionLabel: "Jabatan / Posisi",
      positionPlaceholder: "Contoh: Super Administrator",
    },
    sortOrder: 1,
  };
}

function buildRegulatorChoice(
  roleId: number | null,
  description?: string | null,
): RoleChoice {
  return {
    key: "regulator",
    submitType: "regulator",
    roleId,
    label: "Regulator Kuota",
    cardCaption: "Regulator",
    shortTag: "Regulator",
    badgeRole: "regulator",
    description:
      description?.trim() ||
      "Pengawas resmi KKP untuk audit kepatuhan kuota penangkapan ikan dan verifikasi hasil tangkapan pelabuhan.",
    icon: <Eye size={22} strokeWidth={2} aria-hidden="true" />,
    accentClass:
      "bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/25",
    cardClass:
      "border-blue-200/90 dark:border-blue-500/25 bg-blue-50/60 dark:bg-blue-500/10 hover:border-blue-400 dark:hover:border-blue-400/60 hover:bg-blue-50/90 dark:hover:bg-blue-500/15",
    cardSelectedClass:
      "border-blue-600 dark:border-blue-400 bg-blue-50 dark:bg-blue-500/18 ring-2 ring-blue-500/20 shadow-sm",
    iconBoxClass:
      "bg-blue-500/15 text-blue-600 dark:bg-blue-500/20 dark:text-blue-300 border border-blue-500/25",
    iconBoxSelectedClass:
      "bg-blue-600 dark:bg-blue-500 text-white shadow-sm",
    checkClass:
      "border-blue-600 bg-blue-600 dark:border-blue-400 dark:bg-blue-500 text-white",
    titleClass: "text-blue-950 dark:text-blue-100",
    defaultDepartment: "Direktorat Pengawasan SDKP",
    defaultPosition: "Pengawas Kuota Perikanan",
    placeholders: {
      usernamePlaceholder: "Contoh: pengawas.benoa",
      fullNameLabel: "Nama Lengkap Pengawas",
      fullNamePlaceholder: "Nama lengkap pengawas",
      emailLabel: "Email Dinas Pengawas",
      emailPlaceholder: "pengawas@kkp.go.id",
      departmentLabel: "Satuan Kerja / UPT",
      departmentPlaceholder: "PSDKP Pangkalan Benoa",
      positionLabel: "Jabatan Pengawas",
      positionPlaceholder: "Pengawas Kuota & Kepatuhan Kapal",
    },
    sortOrder: 2,
  };
}

function buildCustomChoice(role: Role): RoleChoice {
  return {
    key: `role:${role.id}`,
    submitType: "staff",
    roleId: role.id,
    label: role.name,
    cardCaption: role.name,
    shortTag: "Peran Kustom",
    badgeRole: role.name,
    description:
      role.description?.trim() ||
      `Peran internal "${role.name}" dengan hak akses menu sesuai pengaturan pada menu Peran & Hak Akses.`,
    icon: <UserCog size={22} strokeWidth={2} aria-hidden="true" />,
    accentClass:
      "bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25",
    cardClass:
      "border-amber-200/90 dark:border-amber-500/25 bg-amber-50/60 dark:bg-amber-500/10 hover:border-amber-400 dark:hover:border-amber-400/60 hover:bg-amber-50/90 dark:hover:bg-amber-500/15",
    cardSelectedClass:
      "border-amber-500 dark:border-amber-400 bg-amber-50 dark:bg-amber-500/18 ring-2 ring-amber-500/20 shadow-sm",
    iconBoxClass:
      "bg-amber-500/15 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300 border border-amber-500/25",
    iconBoxSelectedClass:
      "bg-amber-600 dark:bg-amber-500 text-white shadow-sm",
    checkClass:
      "border-amber-600 bg-amber-600 dark:border-amber-400 dark:bg-amber-500 text-white",
    titleClass: "text-amber-950 dark:text-amber-100",
    defaultDepartment: "Unit Pelaksana Teknis (UPT)",
    defaultPosition: role.name,
    placeholders: {
      usernamePlaceholder: "Contoh: petugas_upt",
      fullNameLabel: "Nama Lengkap Petugas",
      fullNamePlaceholder: "Nama lengkap sesuai SK",
      emailLabel: "Email Dinas KKP",
      emailPlaceholder: "petugas@kkp.go.id",
      departmentLabel: "Departemen / UPT",
      departmentPlaceholder: "Contoh: Unit Pelaksana Teknis (UPT)",
      positionLabel: "Jabatan / Posisi",
      positionPlaceholder: `Contoh: ${role.name}`,
    },
    sortOrder: 3,
  };
}

/**
 * Normalizes backend RBAC roles into selectable wizard cards, keeping core roles
 * ordered first and surfacing any dynamic custom roles added via Peran & Hak Akses.
 */
export function buildRoleChoices(roles: Role[]): RoleChoice[] {
  const choices: RoleChoice[] = [];
  const seenNormalized = new Set<string>();

  for (const role of roles) {
    const norm = role.name.toLowerCase().trim();
    if (!norm || EXCLUDED_EXTERNAL_ROLES.has(norm) || seenNormalized.has(norm)) {
      continue;
    }
    seenNormalized.add(norm);

    if (norm === "admin" || norm === "staff" || norm === "staf") {
      choices.push(buildStaffChoice(role.id, role.description));
    } else if (norm === "superadmin" || norm === "super_admin") {
      choices.push(buildSuperAdminChoice(role.id, role.description));
    } else if (norm === "regulator" || norm === "pengawas") {
      choices.push(buildRegulatorChoice(role.id, role.description));
    } else {
      choices.push(buildCustomChoice(role));
    }
  }

  if (
    !seenNormalized.has("admin") &&
    !seenNormalized.has("staff") &&
    !seenNormalized.has("staf")
  ) {
    choices.push(buildStaffChoice(null));
  }
  if (!seenNormalized.has("superadmin") && !seenNormalized.has("super_admin")) {
    choices.push(buildSuperAdminChoice(null));
  }
  if (!seenNormalized.has("regulator") && !seenNormalized.has("pengawas")) {
    choices.push(buildRegulatorChoice(null));
  }

  return choices.sort((a, b) => {
    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    return a.label.localeCompare(b.label, "id");
  });
}
