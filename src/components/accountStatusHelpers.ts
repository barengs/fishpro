import type {
  AccountStatus,
  AccountStatusSummary,
  AccountWritePayload,
} from "../services/owners/types";

export type AccountFilterValue = "all" | AccountStatus;

export interface AccountFormDraft {
  createAccount: boolean;
  username: string;
  password: string;
  accountStatus: AccountStatus;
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
): string | null {
  if (hasAccount || !draft.createAccount) {
    return null;
  }
  const uname = draft.username.trim();
  if (!uname) {
    return "Username akun wajib diisi saat membuat akun login.";
  }
  if (uname.length < 3) {
    return "Username akun minimal 3 karakter.";
  }
  if (/\s/.test(uname)) {
    return "Username akun tidak boleh mengandung spasi.";
  }
  if (draft.password.length < 8) {
    return "Kata sandi akun minimal 8 karakter.";
  }
  return null;
}

export function buildAccountPayload(
  hasAccount: boolean,
  initialStatus: AccountStatus,
  draft: AccountFormDraft,
  isSuperAdmin: boolean,
): AccountWritePayload {
  if (!isSuperAdmin) return {};

  if (hasAccount) {
    if (draft.accountStatus !== initialStatus) {
      return { account_status: draft.accountStatus };
    }
    return {};
  }

  if (!draft.createAccount) {
    return {};
  }

  return {
    create_account: true,
    account_username: draft.username.trim(),
    account_password: draft.password,
    account_status: draft.accountStatus === "inactive" ? "inactive" : "active",
  };
}
