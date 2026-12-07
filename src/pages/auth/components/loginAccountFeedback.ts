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
      title: "Akun Anda sedang diverifikasi",
      message:
        err.message ||
        "Admin atau staf pelabuhan sedang memeriksa akun Anda. Anda bisa masuk ke sistem setelah verifikasi disetujui.",
      username: err.username,
    };
  }

  if (err.code === "account_inactive" || err.accountStatus === "inactive") {
    return {
      kind: "inactive",
      title: "Akun Anda sedang dinonaktifkan",
      message:
        err.message ||
        "Akun Anda sementara dinonaktifkan oleh admin atau staf pelabuhan. Silakan hubungi admin pelabuhan untuk mengaktifkannya kembali.",
      username: err.username,
    };
  }

  return null;
}
