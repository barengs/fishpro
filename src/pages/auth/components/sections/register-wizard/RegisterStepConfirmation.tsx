import type { OwnerType, RegisterRole } from "./registerWizardTypes";
import { FieldErrorText } from "./RegisterFormFieldHelpers";

interface RegisterStepConfirmationProps {
  active: boolean;
  role: RegisterRole;
  ownerType: OwnerType;
  regFullName: string;
  regCompanyName: string;
  regUsername: string;
  regEmail: string;
  regPhone: string;
  shipName: string;
  shipReg: string;
  homePort: string;
  selectedWppLabel: string;
  experienceYears: string;
  licenseNumber: string;
  agreeTerms: boolean;
  agreeTermsError?: string;
  onAgreeTermsChange: (checked: boolean) => void;
  clearFieldError: (fieldName: string) => void;
}

export function RegisterStepConfirmation({
  active,
  role,
  ownerType,
  regFullName,
  regCompanyName,
  regUsername,
  regEmail,
  regPhone,
  shipName,
  shipReg,
  homePort,
  selectedWppLabel,
  experienceYears,
  licenseNumber,
  agreeTerms,
  agreeTermsError,
  onAgreeTermsChange,
  clearFieldError,
}: RegisterStepConfirmationProps) {
  return (
    <div className={`wiz-step ${active ? "active" : ""}`} data-wiz="4">
      <div
        className="summary-box"
        id="d-summary"
        aria-label="Ringkasan data pendaftaran"
      >
        <div className="summary-group">
          <div className="summary-head">Identitas &amp; Peran</div>
          <div className="summary-row">
            <span className="summary-label">Peran Akun</span>
            <span className="summary-val">
              {role === "owner" ? "Pemilik Kapal" : "Nahkoda"}
            </span>
          </div>
          {role === "owner" && (
            <div className="summary-row">
              <span className="summary-label">Kepemilikan</span>
              <span className="summary-val">
                {ownerType === "badan-usaha" ? "Badan Usaha" : "Perorangan"}
              </span>
            </div>
          )}
          <div className="summary-row">
            <span className="summary-label">Nama Lengkap</span>
            <span className="summary-val">{regFullName || "—"}</span>
          </div>
          {role === "owner" && ownerType === "badan-usaha" && (
            <div className="summary-row">
              <span className="summary-label">Perusahaan</span>
              <span className="summary-val">{regCompanyName || "—"}</span>
            </div>
          )}
        </div>

        <div className="summary-group">
          <div className="summary-head">Akun &amp; Kontak</div>
          <div className="summary-row">
            <span className="summary-label">Nama Pengguna</span>
            <span className="summary-val">{regUsername || "—"}</span>
          </div>
          <div className="summary-row">
            <span className="summary-label">Email</span>
            <span className="summary-val">{regEmail || "—"}</span>
          </div>
          <div className="summary-row">
            <span className="summary-label">Nomor Telepon</span>
            <span className="summary-val">{regPhone || "—"}</span>
          </div>
        </div>

        <div className="summary-group">
          <div className="summary-head">
            {role === "owner" ? "Operasional Kapal" : "Operasional Nahkoda"}
          </div>
          {role === "owner" ? (
            <>
              <div className="summary-row">
                <span className="summary-label">Nama Kapal</span>
                <span className="summary-val">{shipName || "—"}</span>
              </div>
              <div className="summary-row">
                <span className="summary-label">No. Registrasi</span>
                <span className="summary-val">{shipReg || "—"}</span>
              </div>
              <div className="summary-row">
                <span className="summary-label">Pelabuhan Pangkalan</span>
                <span className="summary-val">{homePort || "—"}</span>
              </div>
              <div className="summary-row">
                <span className="summary-label">Wilayah Tangkap</span>
                <span className="summary-val">{selectedWppLabel || "—"}</span>
              </div>
            </>
          ) : (
            <>
              <div className="summary-row">
                <span className="summary-label">No. Registrasi Kapal</span>
                <span className="summary-val">{shipReg || "—"}</span>
              </div>
              <div className="summary-row">
                <span className="summary-label">Pengalaman Berlayar</span>
                <span className="summary-val">{experienceYears} Tahun</span>
              </div>
              <div className="summary-row">
                <span className="summary-label">No. Lisensi / Buku Pelaut</span>
                <span className="summary-val">{licenseNumber || "—"}</span>
              </div>
            </>
          )}
        </div>
      </div>

      <label className="check">
        <input
          type="checkbox"
          id="d-setuju"
          checked={agreeTerms}
          onChange={(e) => {
            onAgreeTermsChange(e.target.checked);
            clearFieldError("agreeTerms");
          }}
        />
        <span>
          Saya menyetujui{" "}
          <a
            className="link"
            href="#syarat"
            onClick={(e) => e.preventDefault()}
          >
            Syarat &amp; Ketentuan
          </a>{" "}
          serta{" "}
          <a
            className="link"
            href="#privasi"
            onClick={(e) => e.preventDefault()}
          >
            Kebijakan Privasi
          </a>{" "}
          FishPro.
        </span>
      </label>

      <FieldErrorText message={agreeTermsError} style={{ marginTop: "8px" }} />
    </div>
  );
}
