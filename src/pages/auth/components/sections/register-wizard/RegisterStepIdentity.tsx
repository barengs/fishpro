import type { OwnerType, RegisterRole } from "./registerWizardTypes";
import { FieldErrorText, RequiredMark } from "./RegisterFormFieldHelpers";

interface RegisterStepIdentityProps {
  active: boolean;
  role: RegisterRole;
  ownerType: OwnerType;
  regFullName: string;
  regCompanyName: string;
  fieldErrors: Record<string, string>;
  onRoleChange: (role: RegisterRole) => void;
  onOwnerTypeChange: (ownerType: OwnerType) => void;
  onFullNameChange: (value: string) => void;
  onCompanyNameChange: (value: string) => void;
  clearFieldError: (fieldName: string) => void;
}

export function RegisterStepIdentity({
  active,
  role,
  ownerType,
  regFullName,
  regCompanyName,
  fieldErrors,
  onRoleChange,
  onOwnerTypeChange,
  onFullNameChange,
  onCompanyNameChange,
  clearFieldError,
}: RegisterStepIdentityProps) {
  return (
    <div className={`wiz-step ${active ? "active" : ""}`} data-wiz="1">
      <div className="field">
        <label>Daftar sebagai</label>
        <div className="role-grid" role="radiogroup" aria-label="Pilihan peran">
          <label
            className={`role-card ${role === "owner" ? "selected" : ""}`}
            onClick={() => onRoleChange("owner")}
          >
            <input
              type="radio"
              name="d-role"
              value="owner"
              checked={role === "owner"}
              onChange={() => onRoleChange("owner")}
            />
            <div className="role-top">
              <span className="role-icon" aria-hidden="true">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M2 21c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1 .6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1" />
                  <path d="M19.38 20A11.6 11.6 0 0 0 21 14l-9-4-9 4c0 2.9.94 5.34 2.81 7.76" />
                  <path d="M19 13V7a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v6" />
                  <path d="M12 10v4" />
                  <path d="M12 2v3" />
                </svg>
              </span>
              <span className="role-radio" aria-hidden="true" />
            </div>
            <div className="role-title">Pemilik Kapal</div>
            <div className="role-desc">Kelola armada, kuota &amp; PNBP</div>
          </label>

          <label
            className={`role-card ${role === "captain" ? "selected" : ""}`}
            onClick={() => onRoleChange("captain")}
          >
            <input
              type="radio"
              name="d-role"
              value="captain"
              checked={role === "captain"}
              onChange={() => onRoleChange("captain")}
            />
            <div className="role-top">
              <span className="role-icon" aria-hidden="true">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="12" r="9" />
                  <circle cx="12" cy="12" r="2.5" />
                  <path d="M12 3v6.5M12 14.5V21M3 12h6.5M14.5 12H21M5.6 5.6l4.6 4.6M13.8 13.8l4.6 4.6M18.4 5.6l-4.6 4.6M10.2 13.8l-4.6 4.6" />
                </svg>
              </span>
              <span className="role-radio" aria-hidden="true" />
            </div>
            <div className="role-title">Nahkoda</div>
            <div className="role-desc">Catatan tangkapan &amp; kuota kapal</div>
          </label>
        </div>
      </div>

      {role === "owner" && (
        <div className="field" id="own-group">
          <span className="lbl" id="l-own">
            Tipe kepemilikan
          </span>
          <div role="radiogroup" aria-labelledby="l-own" id="seg" className="seg">
            <button
              type="button"
              role="radio"
              aria-checked={ownerType === "perorangan"}
              data-v="person"
              onClick={() => onOwnerTypeChange("perorangan")}
            >
              Perorangan
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={ownerType === "badan-usaha"}
              data-v="company"
              onClick={() => onOwnerTypeChange("badan-usaha")}
            >
              Badan usaha (PT / CV)
            </button>
          </div>
        </div>
      )}

      <div className={`field ${fieldErrors.regFullName ? "invalid" : ""}`}>
        <label htmlFor="d-nama">
          Nama lengkap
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
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21a8 8 0 0 1 16 0" />
          </svg>
          <input
            type="text"
            id="d-nama"
            value={regFullName}
            onChange={(e) => {
              onFullNameChange(e.target.value);
              clearFieldError("regFullName");
            }}
            autoComplete="name"
            placeholder="Contoh: Budi Santoso"
          />
        </div>
        <FieldErrorText message={fieldErrors.regFullName} />
      </div>

      {role === "owner" && ownerType === "badan-usaha" && (
        <div
          className={`field ${fieldErrors.regCompanyName ? "invalid" : ""}`}
          id="wrap-perusahaan"
        >
          <label htmlFor="d-perusahaan">
            Nama perusahaan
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
              <path d="M3 21h18M5 21V7l8-4v18M13 21V3l6 4v14" />
            </svg>
            <input
              type="text"
              id="d-perusahaan"
              value={regCompanyName}
              onChange={(e) => {
                onCompanyNameChange(e.target.value);
                clearFieldError("regCompanyName");
              }}
              placeholder="Contoh: PT Samudera Bahari Nusantara"
            />
          </div>
          <FieldErrorText message={fieldErrors.regCompanyName} />
        </div>
      )}
    </div>
  );
}
