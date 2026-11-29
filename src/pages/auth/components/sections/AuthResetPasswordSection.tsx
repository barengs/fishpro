import React, { useState } from "react";
import { useToast } from "../../../../components/toast";

import type { useCaptainState } from "../../hooks/useCaptainState";

interface AuthResetPasswordSectionProps {
  onNavigateTo: (path: string) => void;
  onScreenKindChange?: (kind: "forgot" | "reset") => void;
  onResetSuccess?: (notice?: string) => void;
  captain?: ReturnType<typeof useCaptainState>;
}

export function AuthResetPasswordSection({ onNavigateTo }: AuthResetPasswordSectionProps) {
  const toast = useToast();

  const [resetInput, setResetInput] = useState("");
  const [resetSent, setResetSent] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);

  const handleResetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setResetError(null);
    if (!resetInput.trim()) {
      setResetError("Masukkan email atau nomor registrasi Anda.");
      return;
    }

    setResetLoading(true);
    setTimeout(() => {
      setResetLoading(false);
      setResetSent(true);
      toast.success("Tautan pemulihan sudah dikirim.");
    }, 800);
  };

  const handleResendReset = () => {
    setResetSent(false);
    setResetInput("");
    setResetError(null);
  };

  return (
    <section className="col col-lupa" id="col-lupa" aria-labelledby="h-lupa">
      <div className="center">
        <div className="form-wrap">
          <h1 id="h-lupa" tabIndex={-1}>
            Atur ulang kata sandi
          </h1>
          <p className="lead">
            Masukkan email atau nomor registrasi untuk menerima tautan pemulihan.
          </p>

          {!resetSent ? (
            <form id="form-lupa" onSubmit={handleResetSubmit} noValidate>
              <div className={`field ${resetError ? "invalid" : ""}`}>
                <label htmlFor="l-email">Email atau nomor registrasi</label>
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
                    type="text"
                    id="l-email"
                    value={resetInput}
                    onChange={(e) => {
                      setResetInput(e.target.value);
                      setResetError(null);
                    }}
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck="false"
                    placeholder="nama@contoh.com atau REG-0412"
                  />
                </div>
                {resetError && (
                  <p className="field-error-text">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" y1="8" x2="12" y2="12" />
                      <line x1="12" y1="16" x2="12.01" y2="16" />
                    </svg>
                    <span>{resetError}</span>
                  </p>
                )}
              </div>

              <button className={`btn-primary ${resetLoading ? "busy" : ""}`} type="submit" disabled={resetLoading}>
                <span className="spinner" aria-hidden="true" />
                <span className="label">{resetLoading ? "Mengirim..." : "Kirim tautan pemulihan"}</span>
              </button>

              <p className="switch">
                Ingat kata sandi Anda?{" "}
                <button
                  type="button"
                  className="link btn-text-link"
                  onClick={() => onNavigateTo("/login")}
                >
                  Kembali ke halaman masuk
                </button>
              </p>
            </form>
          ) : (
            /* Konfirmasi terkirim */
            <div className="success-card" id="lupa-success" role="status" aria-live="polite">
              <div className="success-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
              </div>
              <h2 className="success-title">Tautan pemulihan sudah dikirim</h2>
              <p className="success-desc">
                Tautan pemulihan kata sandi dikirim ke{" "}
                <strong>{resetInput}</strong>. Periksa kotak masuk atau folder spam Anda.
              </p>
              <div className="success-actions">
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => onNavigateTo("/login")}
                  style={{ textDecoration: "none", width: "100%", justifyContent: "center" }}
                >
                  Kembali ke halaman masuk
                </button>
                <button className="btn-secondary" type="button" onClick={handleResendReset}>
                  Kirim ulang tautan
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      <footer>
        <span>&copy; 2026 FishPro</span>
      </footer>
    </section>
  );
}
