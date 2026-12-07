import type { PasswordStrengthInfo } from "./registerWizardTypes";
import { FieldErrorText, RequiredMark } from "./RegisterFormFieldHelpers";

interface RegisterStepAccountProps {
  active: boolean;
  regUsername: string;
  regEmail: string;
  regPhone: string;
  regPassword: string;
  regPasswordConfirm: string;
  showRegPass: boolean;
  showRegPass2: boolean;
  passStrength: PasswordStrengthInfo;
  passwordsMatch: boolean;
  passwordsMismatch: boolean;
  fieldErrors: Record<string, string>;
  onUsernameChange: (value: string) => void;
  onEmailChange: (value: string) => void;
  onPhoneChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onPasswordConfirmChange: (value: string) => void;
  onToggleShowPass: () => void;
  onToggleShowPass2: () => void;
  clearFieldError: (fieldName: string) => void;
}

function EyeToggleIcon({ shown }: { shown: boolean }) {
  if (shown) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
        <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
        <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
        <line x1="2" x2="22" y1="2" y2="22" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export function RegisterStepAccount({
  active,
  regUsername,
  regEmail,
  regPhone,
  regPassword,
  regPasswordConfirm,
  showRegPass,
  showRegPass2,
  passStrength,
  passwordsMatch,
  passwordsMismatch,
  fieldErrors,
  onUsernameChange,
  onEmailChange,
  onPhoneChange,
  onPasswordChange,
  onPasswordConfirmChange,
  onToggleShowPass,
  onToggleShowPass2,
  clearFieldError,
}: RegisterStepAccountProps) {
  return (
    <div className={`wiz-step ${active ? "active" : ""}`} data-wiz="2">
      <div className={`field ${fieldErrors.regUsername ? "invalid" : ""}`}>
        <label htmlFor="d-user">
          Nama pengguna
          <RequiredMark />
        </label>
        <div className="control">
          <svg
            className="lead-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="4" />
            <path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8" />
          </svg>
          <input
            type="text"
            id="d-user"
            value={regUsername}
            onChange={(e) => {
              onUsernameChange(e.target.value);
              clearFieldError("regUsername");
            }}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck="false"
            placeholder="Contoh: budi_samudera"
          />
        </div>
        <FieldErrorText message={fieldErrors.regUsername} />
      </div>

      <div className="field-row">
        <div className={`field ${fieldErrors.regEmail ? "invalid" : ""}`}>
          <label htmlFor="d-email">
            Email
            <RequiredMark />
          </label>
          <div className="control">
            <svg
              className="lead-icon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <path d="m3 7 9 6 9-6" />
            </svg>
            <input
              type="email"
              id="d-email"
              value={regEmail}
              onChange={(e) => {
                onEmailChange(e.target.value);
                clearFieldError("regEmail");
              }}
              autoComplete="email"
              placeholder="nama@contoh.com"
            />
          </div>
          <FieldErrorText message={fieldErrors.regEmail} />
        </div>

        <div className={`field ${fieldErrors.regPhone ? "invalid" : ""}`}>
          <label htmlFor="d-telp">
            Nomor telepon
            <RequiredMark />
          </label>
          <div className="control">
            <svg
              className="lead-icon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
            </svg>
            <input
              type="tel"
              id="d-telp"
              value={regPhone}
              onChange={(e) => {
                onPhoneChange(e.target.value);
                clearFieldError("regPhone");
              }}
              autoComplete="tel"
              placeholder="081234567890"
            />
          </div>
          <FieldErrorText message={fieldErrors.regPhone} />
        </div>
      </div>

      <div className={`field ${fieldErrors.regPassword ? "invalid" : ""}`}>
        <label htmlFor="d-pass">
          Kata sandi
          <RequiredMark />
        </label>
        <div className="control">
          <svg
            className="lead-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="4" y="11" width="16" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
          <input
            type={showRegPass ? "text" : "password"}
            id="d-pass"
            value={regPassword}
            onChange={(e) => {
              onPasswordChange(e.target.value);
              clearFieldError("regPassword");
            }}
            autoComplete="new-password"
            placeholder="Buat kata sandi"
          />
          <button
            className="toggle"
            type="button"
            onClick={onToggleShowPass}
            aria-label={
              showRegPass ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"
            }
          >
            <EyeToggleIcon shown={showRegPass} />
          </button>
        </div>

        <FieldErrorText message={fieldErrors.regPassword} />

        {/* 4 Bar Segment Minimalis Sesuai Desain */}
        <div
          className="grid grid-cols-4 gap-2"
          style={{ marginTop: "12px", marginBottom: "8px" }}
        >
          {[1, 2, 3, 4].map((threshold) => (
            <div
              key={threshold}
              className={`h-[3px] rounded-full transition-all duration-200 ${
                regPassword && passStrength.score >= threshold
                  ? passStrength.colorClass
                  : "bg-[#e2e8f0] dark:bg-[#1e293b]"
              }`}
            />
          ))}
        </div>

        <p
          className="hint"
          style={{ marginTop: "0px", fontSize: "13px", color: "var(--muted)" }}
        >
          Gunakan min. 8 karakter dengan huruf, angka, dan simbol.
        </p>
      </div>

      <div
        className={`field ${fieldErrors.regPasswordConfirm ? "invalid" : ""}`}
      >
        <label htmlFor="d-pass2">
          Ulangi kata sandi
          <RequiredMark />
        </label>
        <div className="control">
          <svg
            className="lead-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="4" y="11" width="16" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
          <input
            type={showRegPass2 ? "text" : "password"}
            id="d-pass2"
            value={regPasswordConfirm}
            onChange={(e) => {
              onPasswordConfirmChange(e.target.value);
              clearFieldError("regPasswordConfirm");
            }}
            autoComplete="new-password"
            placeholder="Ketik ulang kata sandi"
          />
          <button
            className="toggle"
            type="button"
            onClick={onToggleShowPass2}
            aria-label={
              showRegPass2
                ? "Sembunyikan konfirmasi kata sandi"
                : "Tampilkan konfirmasi kata sandi"
            }
          >
            <EyeToggleIcon shown={showRegPass2} />
          </button>
        </div>

        <FieldErrorText message={fieldErrors.regPasswordConfirm} />

        {/* Password Match Status */}
        {passwordsMatch && (
          <p className="mt-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1.5">
            <svg
              className="w-3.5 h-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M20 6 9 17l-5-5" />
            </svg>
            Kata sandi cocok
          </p>
        )}
        {passwordsMismatch && (
          <p className="mt-1.5 text-xs text-rose-500 dark:text-rose-400 font-medium flex items-center gap-1.5">
            <svg
              className="w-3.5 h-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="15" y1="9" x2="9" y2="15" />
              <line x1="9" y1="9" x2="15" y2="15" />
            </svg>
            Kata sandi belum cocok
          </p>
        )}
      </div>
    </div>
  );
}
