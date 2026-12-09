export type RoleAvatarKey =
  | "superadmin"
  | "admin"
  | "regulator"
  | "owner"
  | "captain";

export interface RoleAvatarMeta {
  key: RoleAvatarKey;
  label: string;
  bgHex: string;
}

export const ROLE_AVATAR_META: Record<RoleAvatarKey, RoleAvatarMeta> = {
  superadmin: {
    key: "superadmin",
    label: "Super Admin",
    bgHex: "#AFA9EC",
  },
  admin: {
    key: "admin",
    label: "Staf / Admin",
    bgHex: "#9FE1CB",
  },
  regulator: {
    key: "regulator",
    label: "Regulator",
    bgHex: "#B4B2A9",
  },
  owner: {
    key: "owner",
    label: "Pemilik Kapal",
    bgHex: "#FAC775",
  },
  captain: {
    key: "captain",
    label: "Nahkoda",
    bgHex: "#378ADD",
  },
};

/**
 * Resolves any backend role slug or localized UI role label to one of the
 * 5 canonical FishPro circular role avatars (`superadmin`, `admin`,
 * `regulator`, `owner`, `captain`).
 */
export function resolveRoleAvatarKey(role?: string | null): RoleAvatarKey {
  const normalized = (role ?? "")
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ");

  if (!normalized) return "admin";

  if (
    normalized === "superadmin" ||
    normalized === "super admin" ||
    normalized.includes("super")
  ) {
    return "superadmin";
  }

  if (
    normalized === "regulator" ||
    normalized === "pengawas" ||
    normalized.includes("regulator") ||
    normalized.includes("pengawas")
  ) {
    return "regulator";
  }

  if (
    normalized === "owner" ||
    normalized === "pemilik" ||
    normalized === "pemilik kapal" ||
    normalized === "ship owner" ||
    normalized.includes("owner") ||
    normalized.includes("pemilik")
  ) {
    return "owner";
  }

  if (
    normalized === "captain" ||
    normalized === "nahkoda" ||
    normalized === "nakhoda" ||
    normalized === "kapten" ||
    normalized.includes("captain") ||
    normalized.includes("nahkoda") ||
    normalized.includes("nakhoda") ||
    normalized.includes("kapten")
  ) {
    return "captain";
  }

  if (
    normalized === "admin" ||
    normalized === "administrator" ||
    normalized === "staff" ||
    normalized === "staf" ||
    normalized === "staf lapangan" ||
    normalized === "petugas" ||
    normalized.includes("admin") ||
    normalized.includes("staf") ||
    normalized.includes("petugas")
  ) {
    return "admin";
  }

  return "admin";
}
