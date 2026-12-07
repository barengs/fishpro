import type {
  CaptainCheckState,
  RegisterRole,
  ShipRegCheckState,
} from "./registerWizardTypes";
import { FieldErrorText, RequiredMark } from "./RegisterFormFieldHelpers";

interface WppOption {
  value: string;
  label: string;
}

interface RegisterStepOperationalProps {
  active: boolean;
  role: RegisterRole;
  shipName: string;
  shipReg: string;
  homePort: string;
  wpp: string;
  wppOptions: WppOption[];
  loadingWpp: boolean;
  wppLoadError: boolean;
  experienceYears: string;
  licenseNumber: string;
  shipRegCheck: ShipRegCheckState;
  captainCheck: CaptainCheckState;
  fieldErrors: Record<string, string>;
  onShipNameChange: (value: string) => void;
  onShipRegChange: (value: string) => void;
  onHomePortChange: (value: string) => void;
  onWppChange: (value: string) => void;
  onExperienceYearsChange: (value: string) => void;
  onLicenseNumberChange: (value: string) => void;
  clearFieldError: (fieldName: string) => void;
}

export function RegisterStepOperational({
  active,
  role,
  shipName,
  shipReg,
  homePort,
  wpp,
  wppOptions,
  loadingWpp,
  wppLoadError,
  experienceYears,
  licenseNumber,
  shipRegCheck,
  captainCheck,
  fieldErrors,
  onShipNameChange,
  onShipRegChange,
  onHomePortChange,
  onWppChange,
  onExperienceYearsChange,
  onLicenseNumberChange,
  clearFieldError,
}: RegisterStepOperationalProps) {
  return (
    <div className={`wiz-step ${active ? "active" : ""}`} data-wiz="3">
      {role === "owner" ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div className="field-row">
            <div className={`field ${fieldErrors.shipName ? "invalid" : ""}`}>
              <label htmlFor="d-kapal">
                Nama kapal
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
                  <path d="M2 21c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1 .6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1" />
                  <path d="M19.38 20A11.6 11.6 0 0 0 21 14l-9-4-9 4c0 2.9.94 5.34 2.81 7.76" />
                </svg>
                <input
                  type="text"
                  id="d-kapal"
                  value={shipName}
                  onChange={(e) => {
                    onShipNameChange(e.target.value);
                    clearFieldError("shipName");
                  }}
                  placeholder="Contoh: KM Bahari 01"
                />
              </div>
              <FieldErrorText message={fieldErrors.shipName} />
            </div>

            <div className={`field ${fieldErrors.shipReg ? "invalid" : ""}`}>
              <label htmlFor="d-reg-kapal">
                Nomor registrasi kapal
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
                  <rect x="3" y="4" width="18" height="16" rx="2" />
                  <path d="M7 8h10M7 12h10M7 16h6" />
                </svg>
                <input
                  type="text"
                  id="d-reg-kapal"
                  value={shipReg}
                  onChange={(e) => {
                    onShipRegChange(e.target.value);
                    clearFieldError("shipReg");
                  }}
                  placeholder="Contoh: REG-99421-ID"
                />
              </div>
              <FieldErrorText message={fieldErrors.shipReg} />
              {!fieldErrors.shipReg && shipRegCheck.status === "checking" && (
                <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                  Memeriksa nomor registrasi kapal di database...
                </p>
              )}
              {!fieldErrors.shipReg && shipRegCheck.status === "unassigned" && (
                <p className="mt-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                  {shipRegCheck.message ||
                    `Kapal "${shipRegCheck.shipName}" ditemukan. Setelah mendaftar, akun pemilik kapal akan berstatus Diproses menunggu konfirmasi Super Admin.`}
                </p>
              )}
            </div>
          </div>

          <div className={`field ${fieldErrors.homePort ? "invalid" : ""}`}>
            <label htmlFor="d-pelabuhan">
              Pelabuhan pangkalan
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
                <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              <input
                type="text"
                id="d-pelabuhan"
                value={homePort}
                onChange={(e) => {
                  onHomePortChange(e.target.value);
                  clearFieldError("homePort");
                }}
                placeholder="Contoh: Pelabuhan Muara Baru, Jakarta"
              />
            </div>
            <FieldErrorText message={fieldErrors.homePort} />
          </div>

          <div className={`field ${fieldErrors.wpp ? "invalid" : ""}`}>
            <label htmlFor="d-wpp">
              Wilayah Pengelolaan Perikanan (WPPNRI)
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
                <circle cx="12" cy="12" r="10" />
                <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
                <path d="M2 12h20" />
              </svg>
              <select
                id="d-wpp"
                value={wpp}
                disabled={loadingWpp || wppOptions.length === 0}
                onChange={(e) => {
                  onWppChange(e.target.value);
                  clearFieldError("wpp");
                }}
              >
                {loadingWpp ? (
                  <option value="">Memuat daftar wilayah WPP...</option>
                ) : wppOptions.length === 0 ? (
                  <option value="">
                    {wppLoadError
                      ? "Gagal memuat wilayah WPP"
                      : "Belum ada wilayah WPP terdaftar"}
                  </option>
                ) : (
                  wppOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))
                )}
              </select>
              <svg
                className="trail-icon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </div>
            <FieldErrorText message={fieldErrors.wpp} />
          </div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div className={`field ${fieldErrors.shipReg ? "invalid" : ""}`}>
            <label htmlFor="d-reg-kapal-nahkoda">
              Nomor registrasi kapal yang dinahkodai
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
                <rect x="3" y="4" width="18" height="16" rx="2" />
                <path d="M7 8h10M7 12h10M7 16h6" />
              </svg>
              <input
                type="text"
                id="d-reg-kapal-nahkoda"
                value={shipReg}
                onChange={(e) => {
                  onShipRegChange(e.target.value);
                  clearFieldError("shipReg");
                }}
                placeholder="Contoh: REG-99421-ID"
              />
            </div>
            <FieldErrorText message={fieldErrors.shipReg} />
            {!fieldErrors.shipReg && shipRegCheck.status === "checking" && (
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                Memeriksa nomor registrasi kapal di database...
              </p>
            )}
            {!fieldErrors.shipReg && shipRegCheck.status === "unassigned" && (
              <p className="mt-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                {shipRegCheck.message ||
                  `Kapal "${shipRegCheck.shipName}" ditemukan. Setelah mendaftar, akun nahkoda akan berstatus Diproses menunggu konfirmasi Super Admin.`}
              </p>
            )}
          </div>

          <div
            className={`field ${fieldErrors.experienceYears ? "invalid" : ""}`}
          >
            <label htmlFor="d-pengalaman">
              Pengalaman berlayar (tahun)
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
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
              <input
                type="number"
                id="d-pengalaman"
                min="0"
                max="70"
                step="1"
                value={experienceYears}
                onChange={(e) => {
                  onExperienceYearsChange(e.target.value);
                  clearFieldError("experienceYears");
                }}
                placeholder="Contoh: 5"
              />
            </div>
            <FieldErrorText message={fieldErrors.experienceYears} />
          </div>

          <div
            className={`field ${fieldErrors.licenseNumber ? "invalid" : ""}`}
          >
            <label htmlFor="d-lisensi">
              Nomor lisensi pelaut / buku pelaut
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
                <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z" />
                <path d="M6 6h10M6 10h10" />
              </svg>
              <input
                type="text"
                id="d-lisensi"
                value={licenseNumber}
                onChange={(e) => {
                  onLicenseNumberChange(e.target.value);
                  clearFieldError("licenseNumber");
                }}
                placeholder="Contoh: 62-XXXXX-BST"
              />
            </div>
            <FieldErrorText message={fieldErrors.licenseNumber} />
            {!fieldErrors.licenseNumber && captainCheck.status === "checking" && (
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                Memeriksa nomor lisensi nahkoda...
              </p>
            )}
            {!fieldErrors.licenseNumber && captainCheck.status === "unassigned" && (
              <p className="mt-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                {captainCheck.message ||
                  `Profil nahkoda "${captainCheck.fullName}" ditemukan dan akun login belum aktif.`}
              </p>
            )}
            {!fieldErrors.licenseNumber && captainCheck.status === "available" && (
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                {captainCheck.message ||
                  "Nomor lisensi belum terdaftar di sistem dan akan dibuatkan profil baru menunggu konfirmasi Super Admin."}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
