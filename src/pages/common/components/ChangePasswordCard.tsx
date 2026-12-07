import { useState, type FormEvent } from "react";
import { useToast } from "../../../components/toast";
import {
  AlertBanner,
  LoadingButtonContent,
  TextField,
} from "../../../components/ui";
import { authService } from "../../../services/auth";
import { extractApiError } from "../profileHelpers";

export function ChangePasswordCard() {
  const toast = useToast();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPwd, setSavingPwd] = useState(false);
  const [pwdError, setPwdError] = useState<string | null>(null);

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setPwdError(null);

    if (!currentPassword) {
      setPwdError("Masukkan kata sandi Anda saat ini.");
      return;
    }
    if (newPassword.length < 8) {
      setPwdError("Kata sandi baru minimal 8 karakter.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdError("Konfirmasi kata sandi baru belum cocok.");
      return;
    }

    setSavingPwd(true);
    try {
      const res = await authService.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success(res.message || "Kata sandi berhasil diperbarui.");
    } catch (err) {
      setPwdError(extractApiError(err, "Gagal mengganti kata sandi."));
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <section className="bg-white dark:bg-[#0f1729] border border-[#E5E7EB] dark:border-[#1f2a42] rounded-xl p-5 sm:p-6 shadow-subtle">
      <h3 className="m-0 text-[15px] font-bold text-ink dark:text-white mb-4">
        Ganti Kata Sandi
      </h3>

      <form onSubmit={handlePasswordSubmit} className="space-y-4">
        <AlertBanner
          variant="error"
          message={pwdError || ""}
          onDismiss={() => setPwdError(null)}
        />

        <TextField
          id="page-settings-current-password"
          type="password"
          label="Kata Sandi Saat Ini"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          placeholder="Masukkan kata sandi lama"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <TextField
            id="page-settings-new-password"
            type="password"
            label="Kata Sandi Baru"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Minimal 8 karakter"
          />
          <TextField
            id="page-settings-confirm-password"
            type="password"
            label="Konfirmasi Kata Sandi"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Ulangi kata sandi baru"
          />
        </div>

        <div className="flex justify-start pt-1">
          <button
            type="submit"
            disabled={savingPwd}
            aria-busy={savingPwd || undefined}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border-0 bg-[#4F46E5] hover:bg-[#4338CA] disabled:opacity-60 text-[13px] font-semibold text-white cursor-pointer transition-colors shadow-subtle"
          >
            <LoadingButtonContent loading={savingPwd} spinnerSize={15}>
              <span>Simpan Kata Sandi</span>
            </LoadingButtonContent>
          </button>
        </div>
      </form>
    </section>
  );
}
