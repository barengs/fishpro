import { AlertCircle, Check, Lock, Mail } from "lucide-react";
import { LoadingButtonContent } from "../../../components/ui";
import { useResetPassword, type ResetStep } from "../hooks/useResetPassword";

interface ResetPasswordWizardProps {
  step: ResetStep;
  setStep: (step: ResetStep) => void;
}

export function ResetPasswordWizard({
  step,
  setStep,
}: ResetPasswordWizardProps) {
  const {
    identifier,
    setIdentifier,
    maskedEmail,
    otp,
    setOtp,
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    error,
    setError,
    loading,
    handleSendOtp,
    handleVerifyOtp,
    handleSavePassword,
    handleOtpChange,
    handleOtpKeyDown,
    goToLogin,
  } = useResetPassword(step, setStep);

  // Perhitungan kekuatan kata sandi
  const getPasswordStrength = (pass: string) => {
    if (!pass) return { score: 0, colorClass: "" };
    let score = 0;
    if (pass.length >= 8) score += 1;
    if (/[a-zA-Z]/.test(pass)) score += 1;
    if (/[0-9]/.test(pass)) score += 1;
    if (/[^a-zA-Z0-9]/.test(pass)) score += 1;

    if (score <= 1) return { score: 1, colorClass: "bg-red-500" };
    if (score === 2) return { score: 2, colorClass: "bg-amber-500" };
    if (score === 3) return { score: 3, colorClass: "bg-blue-600" };
    return { score: 4, colorClass: "bg-emerald-600" };
  };

  const passStrength = getPasswordStrength(newPassword);
  const passwordsMatch = confirmPassword.length > 0 && newPassword === confirmPassword;
  const passwordsMismatch = confirmPassword.length > 0 && newPassword !== confirmPassword;

  return (
    <div>
      {/* Header card: judul & deskripsi singkat */}
      <div className="mb-5 sm:mb-6 text-center">
        <h1 className="m-0 mb-1 text-xl sm:text-2xl font-extrabold tracking-tight">
          {step === 1 && "Atur Ulang Kata Sandi"}
          {step === 2 && "Verifikasi Kode"}
          {step === 3 && "Kata Sandi Baru"}
          {step === 4 && "Kata Sandi Diperbarui"}
        </h1>
        <p className="m-0 text-sm sm:text-fco-md text-soft">
          {step === 1 && "Masukkan email atau nomor registrasi akun Anda."}
          {step === 2 && (
            <>
              Kode 6 digit dikirim ke{" "}
              <span className="font-semibold text-strong">{maskedEmail || identifier}</span>
            </>
          )}
          {step === 3 && "Buat kata sandi baru minimal 8 karakter."}
          {step === 4 && "Kata sandi baru sudah disimpan. Silakan masuk lagi."}
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="px-4 py-3 rounded-xs bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 text-sm font-semibold mb-5 border border-red-200 dark:border-red-500/20 flex items-center gap-2.5"
        >
          <AlertCircle
            size={16}
            className="shrink-0 text-red-600 dark:text-red-400"
            aria-hidden="true"
          />
          <span>{error}</span>
        </div>
      )}

      {/* Step 1: Input email / registrasi */}
      {step === 1 && (
        <form onSubmit={handleSendOtp} className="flex flex-col gap-5">
          <div>
            <label
              htmlFor="reset-id"
              className="block text-sm font-semibold text-strong mb-2"
            >
              Email atau nomor registrasi
              <span
                className="text-red-500 ml-1 font-bold"
                aria-label="wajib diisi"
                title="Wajib diisi"
              >
                *
              </span>
            </label>
            <div className="relative">
              <Mail
                size={18}
                className="text-fco-placeholder absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="reset-id"
                type="text"
                required
                disabled={loading}
                autoComplete="email"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="nama@contoh.com atau REG-0412"
                className="w-full h-11 border-2 border-fco-border dark:border-fco-border-dark rounded-lg pl-11 pr-4 text-sm field-input focus:outline-hidden focus:border-fco-blue focus:ring-2 focus:ring-fco-blue/15 transition-all surface-card text-strong placeholder:text-soft disabled:opacity-60"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            aria-busy={loading || undefined}
            className="h-12 rounded-lg border-none bg-fco-blue hover:bg-fco-blue-hover text-white text-sm sm:text-fco-md font-semibold cursor-pointer transition-colors disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            <LoadingButtonContent loading={loading}>
              <span>Kirim kode verifikasi</span>
            </LoadingButtonContent>
          </button>
        </form>
      )}

      {/* Step 2: OTP */}
      {step === 2 && (
        <form onSubmit={handleVerifyOtp} className="flex flex-col gap-5">
          <div className="flex gap-2 justify-center py-1">
            {otp.map((digit, i) => (
              <input
                key={i}
                id={`otp-${i}`}
                type="text"
                disabled={loading}
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleOtpChange(i, e.target.value)}
                onKeyDown={(e) => handleOtpKeyDown(i, e)}
                aria-label={`Digit ${i + 1}`}
                className="w-11 sm:w-12 h-13 sm:h-14 border border-fco-border rounded-lg text-center text-xl font-bold field-input focus:outline-hidden focus:border-fco-blue transition disabled:opacity-60"
              />
            ))}
          </div>

          <div className="flex items-center justify-between text-xs sm:text-sm">
            <button
              type="button"
              disabled={loading}
              onClick={() => {
                setError(null);
                setStep(1);
              }}
              className="inline-flex items-center gap-1.5 bg-transparent border-none text-soft hover:text-strong font-medium cursor-pointer p-0 transition-colors disabled:opacity-60"
            >
              Ubah email
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={(e) => {
                setError(null);
                setOtp(["", "", "", "", "", ""]);
                handleSendOtp(e);
              }}
              className="bg-transparent border-none text-fco-blue hover:text-fco-blue-hover font-semibold cursor-pointer p-0 transition-colors disabled:opacity-60"
            >
              Kirim ulang
            </button>
          </div>

          <button
            type="submit"
            disabled={loading}
            aria-busy={loading || undefined}
            className="h-12 rounded-lg border-none bg-fco-blue hover:bg-fco-blue-hover text-white text-sm sm:text-fco-md font-semibold cursor-pointer transition-colors disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            <LoadingButtonContent loading={loading}>
              <span>Verifikasi</span>
            </LoadingButtonContent>
          </button>
        </form>
      )}

      {/* Step 3: Kata sandi baru */}
      {step === 3 && (
        <form onSubmit={handleSavePassword} className="flex flex-col gap-5">
          <div>
            <label
              htmlFor="new-pass"
              className="block text-sm font-semibold text-strong mb-2"
            >
              Kata sandi baru
              <span
                className="text-red-500 ml-1 font-bold"
                aria-label="wajib diisi"
                title="Wajib diisi"
              >
                *
              </span>
            </label>
            <div className="relative">
              <Lock
                size={18}
                className="text-fco-placeholder absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="new-pass"
                type="password"
                required
                disabled={loading}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Buat kata sandi baru"
                className="w-full h-11 border-2 border-fco-border dark:border-fco-border-dark rounded-lg pl-11 pr-4 text-sm field-input focus:outline-hidden focus:border-fco-blue focus:ring-2 focus:ring-fco-blue/15 transition-all surface-card text-strong placeholder:text-soft disabled:opacity-60"
              />
            </div>

            {/* 4 Bar Segment Minimalis Sesuai Desain */}
            <div
              className="grid grid-cols-4 gap-2"
              style={{ marginTop: "12px", marginBottom: "8px" }}
            >
              <div
                className={`h-[3px] rounded-full transition-all duration-200 ${
                  newPassword && passStrength.score >= 1
                    ? passStrength.colorClass
                    : "bg-[#e2e8f0] dark:bg-[#1e293b]"
                }`}
              />
              <div
                className={`h-[3px] rounded-full transition-all duration-200 ${
                  newPassword && passStrength.score >= 2
                    ? passStrength.colorClass
                    : "bg-[#e2e8f0] dark:bg-[#1e293b]"
                }`}
              />
              <div
                className={`h-[3px] rounded-full transition-all duration-200 ${
                  newPassword && passStrength.score >= 3
                    ? passStrength.colorClass
                    : "bg-[#e2e8f0] dark:bg-[#1e293b]"
                }`}
              />
              <div
                className={`h-[3px] rounded-full transition-all duration-200 ${
                  newPassword && passStrength.score >= 4
                    ? passStrength.colorClass
                    : "bg-[#e2e8f0] dark:bg-[#1e293b]"
                }`}
              />
            </div>

            <p style={{ margin: "0 0 16px 0", fontSize: "13px", color: "var(--muted, #64748b)" }}>
              Gunakan min. 8 karakter dengan huruf, angka, dan simbol.
            </p>
          </div>
          <div>
            <label
              htmlFor="confirm-pass"
              className="block text-sm font-semibold text-strong mb-2"
            >
              Ulangi kata sandi baru
              <span
                className="text-red-500 ml-1 font-bold"
                aria-label="wajib diisi"
                title="Wajib diisi"
              >
                *
              </span>
            </label>
            <div className="relative">
              <Lock
                size={18}
                className="text-fco-placeholder absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="confirm-pass"
                type="password"
                required
                disabled={loading}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Ulangi kata sandi baru"
                className="w-full h-11 border-2 border-fco-border dark:border-fco-border-dark rounded-lg pl-11 pr-4 text-sm field-input focus:outline-hidden focus:border-fco-blue focus:ring-2 focus:ring-fco-blue/15 transition-all surface-card text-strong placeholder:text-soft disabled:opacity-60"
              />
            </div>

            {/* Password Match Status */}
            {passwordsMatch && (
              <p className="mt-2 text-xs text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1.5">
                <Check size={14} className="shrink-0" />
                Kata sandi cocok
              </p>
            )}
            {passwordsMismatch && (
              <p className="mt-2 text-xs text-rose-500 dark:text-rose-400 font-medium flex items-center gap-1.5">
                <AlertCircle size={14} className="shrink-0" />
                Kata sandi belum cocok
              </p>
            )}
          </div>
          <button
            type="submit"
            disabled={loading}
            aria-busy={loading || undefined}
            className="h-12 rounded-lg border-none bg-fco-blue hover:bg-fco-blue-hover text-white text-sm sm:text-fco-md font-semibold cursor-pointer transition-colors disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            <LoadingButtonContent loading={loading}>
              <span>Simpan kata sandi</span>
            </LoadingButtonContent>
          </button>
        </form>
      )}

      {/* Step 4: Berhasil */}
      {step === 4 && (
        <div className="flex flex-col items-center text-center py-2">
          <div className="w-14 h-14 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-5">
            <Check size={28} strokeWidth={2.5} aria-hidden="true" />
          </div>
          <button
            type="button"
            onClick={goToLogin}
            className="w-full h-12 rounded-lg border-none bg-fco-blue hover:bg-fco-blue-hover text-white text-sm sm:text-fco-md font-semibold cursor-pointer transition-colors"
          >
            Masuk
          </button>
        </div>
      )}
    </div>
  );
}
