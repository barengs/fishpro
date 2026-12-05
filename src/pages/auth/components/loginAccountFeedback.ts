import { ApiError } from "../../../services/api";

export type LoginAccountBlockKind = "inactive" | "pending";

export interface LoginAccountBlockState {
  kind: LoginAccountBlockKind;
  title: string;
  message: string;
  username?: string;
}

export function parseLoginAccountBlock(
  err: unknown,
): LoginAccountBlockState | null {
  if (!(err instanceof ApiError) || err.status !== 403) return null;

  if (err.code === "account_pending" || err.accountStatus === "pending") {
    return {
      kind: "pending",
      title: "Akun Masih Dalam Tahap Proses",
      message:
        err.message ||
        "Akun Anda masih dalam tahap proses verifikasi oleh admin/staf pelabuhan. Silakan tunggu konfirmasi sebelum dapat masuk ke sistem.",
      username: err.username,
    };
  }

  if (err.code === "account_inactive" || err.accountStatus === "inactive") {
    return {
      kind: "inactive",
      title: "Akun Sedang Dinonaktifkan",
      message:
        err.message ||
        "Akun Anda saat ini sedang dinonaktifkan oleh administrator. Silakan hubungi admin atau staf pelabuhan untuk informasi lebih lanjut.",
      username: err.username,
    };
  }

  return null;
}
