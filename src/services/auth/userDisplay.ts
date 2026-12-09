import { authService } from "./authService";

export interface UserDisplayInfo {
  name: string;
  initials: string;
  roleLabel: string;
  shortRole: string;
  rawRole: string;
  username: string;
  email: string;
  avatarUrl: string | null;
}

export function getUserDisplayInfo(): UserDisplayInfo {
  const user = authService.getStoredUser();

  if (!user) {
    return {
      name: "Tamu",
      initials: "TM",
      roleLabel: "Belum Masuk",
      shortRole: "Tamu",
      rawRole: "guest",
      username: "guest",
      email: "guest@fishpro.id",
      avatarUrl: null,
    };
  }

  const profile = user.profile;
  const fullName =
    profile?.full_name || profile?.name || user.username || "Pengguna";

  // Calculate initials from name
  const words = fullName.trim().split(/\s+/);
  let initials = "US";
  if (words.length >= 2) {
    initials = (words[0][0] + words[1][0]).toUpperCase();
  } else if (words.length === 1 && words[0].length > 0) {
    initials = words[0].slice(0, 2).toUpperCase();
  }

  // Format human-friendly role label
  let roleLabel = "Pengguna FISHPRO";
  const rawRole = (user.role || "").toLowerCase();
  const rawRoles = (user.roles || []).map((r) => r.toLowerCase());

  const isSuperAdmin = authService.isSuperAdmin();

  const isRegulator =
    rawRole === "regulator" ||
    rawRoles.includes("regulator");

  const isAdmin =
    !isSuperAdmin &&
    (rawRole === "admin" ||
      rawRoles.includes("admin"));

  const isCaptain =
    rawRole === "captain" ||
    rawRoles.includes("captain");

  const isOwner = rawRole === "owner" || rawRoles.includes("owner");

  if (isSuperAdmin) {
    roleLabel = profile?.position
      ? `Super Admin · ${profile.position}`
      : "Super Admin (IT Governance)";
  } else if (isAdmin) {
    roleLabel = profile?.department
      ? `Staf · ${profile.department}`
      : "Staf (Operasional Lapangan)";
  } else if (isRegulator) {
    roleLabel = profile?.department
      ? `Pengawas · ${profile.department}`
      : "Pengawas Kuota KKP";
  } else if (isCaptain) {
    roleLabel = profile?.license_number
      ? `Nahkoda (${profile.license_number})`
      : "Nahkoda Kapal";
  } else if (isOwner) {
    roleLabel =
      profile?.owner_type === "company"
        ? "Pemilik (Perusahaan)"
        : "Pemilik Kapal";
  }

  const rawRoleKey = isSuperAdmin
    ? "superadmin"
    : isRegulator
      ? "regulator"
      : isCaptain
        ? "captain"
        : isOwner
          ? "owner"
          : "admin";

  const shortRole = isSuperAdmin
    ? "Super Admin"
    : isRegulator
      ? "Regulator"
      : isCaptain
        ? "Nahkoda"
        : isOwner
          ? "Pemilik"
          : "Admin";

  const email = profile?.email || `@${user.username}`;
  const avatarUrl =
    profile?.avatar_url ||
    profile?.avatar ||
    user.avatar_url ||
    user.avatar ||
    null;

  return {
    name: fullName,
    initials,
    roleLabel,
    shortRole,
    rawRole: rawRoleKey,
    username: user.username,
    email,
    avatarUrl,
  };
}
