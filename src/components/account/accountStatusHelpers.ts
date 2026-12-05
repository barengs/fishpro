import { z } from "zod";
import type {
  AccountStatus,
  AccountStatusSummary,
  AccountWritePayload,
} from "../../services/owners/types";

export type AccountFilterValue = "all" | AccountStatus;

export interface AccountFormDraft {
  username: string;
  password: string;
  passwordConfirm: string;
  accountStatus: AccountStatus;
}

const EMAIL_SCHEMA = z.string().trim().email("Alamat email tidak valid.");
const USERNAME_REGEX = /^[a-zA-Z0-9_.-]+$/;

export function shouldCreateAccount(
  hasAccount: boolean,
  draft: AccountFormDraft,
): boolean {
  if (hasAccount) return false;
  return (
    draft.accountStatus === "active" ||
    Boolean(draft.username.trim() || draft.password || draft.passwordConfirm)
  );
}

export function getAccountStatusDisplay(row: AccountStatusSummary): {
  status: AccountStatus;
  label: string;
} {
  if (row.account_status === "active" || row.is_active) {
    return { status: "active", label: row.account_status_label || "Aktif" };
  }
  if (row.account_status === "pending" || row.is_pending_verification) {
    return { status: "pending", label: row.account_status_label || "Diproses" };
  }
  return { status: "inactive", label: row.account_status_label || "Nonaktif" };
}

export function countAccountStatuses<T extends AccountStatusSummary>(rows: T[]) {
  let active = 0;
  let pending = 0;
  let inactive = 0;
  for (const r of rows) {
    const { status } = getAccountStatusDisplay(r);
    if (status === "active") active += 1;
    else if (status === "pending") pending += 1;
    else inactive += 1;
  }
  return { total: rows.length, active, pending, inactive };
}

export function filterRowsByAccountStatus<T extends AccountStatusSummary>(
  rows: T[],
  filter: AccountFilterValue,
): T[] {
  if (filter === "all") return rows;
  return rows.filter((r) => getAccountStatusDisplay(r).status === filter);
}

export function validateAccountDraft(
  hasAccount: boolean,
  draft: AccountFormDraft,
  contact?: { email?: string; phone?: string },
): string | null {
  const emailVal = (contact?.email || "").trim();
  const phoneVal = (contact?.phone || "").trim();

  if (emailVal && !EMAIL_SCHEMA.safeParse(emailVal).success) {
    return "Alamat email tidak valid.";
  }

  if (hasAccount || !shouldCreateAccount(false, draft)) {
    return null;
  }

  const uname = draft.username.trim();
  if (!uname) {
    return "Isi username akun untuk membuat akun login, atau pilih status Nonaktif agar user mendaftar mandiri.";
  }
  if (uname.length < 3) {
    return "Username akun minimal 3 karakter.";
  }
  if (!USERNAME_REGEX.test(uname)) {
    return "Username akun hanya boleh huruf, angka, titik (.), tanda hubung (-), atau garis bawah (_).";
  }
  if (!emailVal) {
    return "Alamat email aktif wajib diisi saat membuat akun login.";
  }
  if (!phoneVal || phoneVal.length < 8) {
    return "Nomor WhatsApp / telepon wajib diisi minimal 8 digit saat membuat akun login.";
  }
  if (draft.password.length < 8) {
    return "Kata sandi akun minimal 8 karakter.";
  }
  if (draft.password !== draft.passwordConfirm) {
    return "Konfirmasi kata sandi tidak cocok.";
  }
  return null;
}

export function buildAccountPayload(
  hasAccount: boolean,
  initialStatus: AccountStatus,
  draft: AccountFormDraft,
  isSuperAdmin: boolean,
  email?: string,
): AccountWritePayload {
  if (!isSuperAdmin) return {};

  const cleanEmail = (email || "").trim();

  if (hasAccount) {
    const payload: AccountWritePayload = {};
    if (draft.accountStatus !== initialStatus) {
      payload.account_status = draft.accountStatus;
    }
    if (cleanEmail) {
      payload.account_email = cleanEmail;
    }
    return payload;
  }

  if (!shouldCreateAccount(false, draft)) {
    return {};
  }

  return {
    create_account: true,
    account_username: draft.username.trim().toLowerCase(),
    account_password: draft.password,
    ...(cleanEmail ? { account_email: cleanEmail } : {}),
    account_status: draft.accountStatus === "inactive" ? "inactive" : "active",
  };
}

export function getAccountPreviewSummary({
  hasAccount,
  linkedUsername,
  currentLabel,
  draft,
}: {
  hasAccount: boolean;
  linkedUsername?: string | null;
  currentLabel?: string;
  draft: AccountFormDraft;
}): { usernameText: string; statusLabel: string } {
  if (hasAccount) {
    const statusLabel =
      draft.accountStatus === "active"
        ? "Aktif"
        : draft.accountStatus === "pending"
          ? currentLabel || "Diproses"
          : "Nonaktif";
    return {
      usernameText: linkedUsername ? `@${linkedUsername}` : "—",
      statusLabel,
    };
  }

  if (shouldCreateAccount(false, draft)) {
    const uname = draft.username.trim().toLowerCase();
    return {
      usernameText: uname ? `@${uname}` : "—",
      statusLabel: draft.accountStatus === "inactive" ? "Nonaktif" : "Aktif",
    };
  }

  return {
    usernameText: "Menunggu pendaftaran mandiri user",
    statusLabel: "Nonaktif",
  };
}
