import { useAuthRegisterWizard } from "../../hooks/useAuthRegisterWizard";
import { RegisterWizardStepper } from "./register-wizard/RegisterFormFieldHelpers";
import { RegisterStepAccount } from "./register-wizard/RegisterStepAccount";
import { RegisterStepConfirmation } from "./register-wizard/RegisterStepConfirmation";
import { RegisterStepIdentity } from "./register-wizard/RegisterStepIdentity";
import { RegisterStepOperational } from "./register-wizard/RegisterStepOperational";
import type { AuthRegisterWizardSectionProps } from "./register-wizard/registerWizardTypes";

export function AuthRegisterWizardSection({
  onNavigateTo,
  onRegisterSuccess,
}: AuthRegisterWizardSectionProps) {
  const wizard = useAuthRegisterWizard({ onNavigateTo, onRegisterSuccess });

  return (
    <section
      className="col col-daftar"
      id="col-daftar"
      aria-labelledby="h-daftar"
    >
      <div className="center">
        <div className="form-wrap">
          <h1 id="h-daftar" tabIndex={-1}>
            Buat akun FishPro
          </h1>
          <p className="lead">
            Ikuti 4 langkah singkat untuk membuat akun FishPro.
          </p>

          <RegisterWizardStepper wizStep={wizard.wizStep} />

          <form
            id="form-daftar"
            onSubmit={wizard.handleRegisterSubmit}
            noValidate
          >
            <RegisterStepIdentity
              active={wizard.wizStep === 1}
              role={wizard.role}
              ownerType={wizard.ownerType}
              regFullName={wizard.regFullName}
              regCompanyName={wizard.regCompanyName}
              fieldErrors={wizard.fieldErrors}
              onRoleChange={wizard.setRole}
              onOwnerTypeChange={wizard.setOwnerType}
              onFullNameChange={wizard.setRegFullName}
              onCompanyNameChange={wizard.setRegCompanyName}
              clearFieldError={wizard.clearFieldError}
            />

            <RegisterStepAccount
              active={wizard.wizStep === 2}
              regUsername={wizard.regUsername}
              regEmail={wizard.regEmail}
              regPhone={wizard.regPhone}
              regPassword={wizard.regPassword}
              regPasswordConfirm={wizard.regPasswordConfirm}
              showRegPass={wizard.showRegPass}
              showRegPass2={wizard.showRegPass2}
              passStrength={wizard.passStrength}
              passwordsMatch={wizard.passwordsMatch}
              passwordsMismatch={wizard.passwordsMismatch}
              fieldErrors={wizard.fieldErrors}
              onUsernameChange={wizard.setRegUsername}
              onEmailChange={wizard.setRegEmail}
              onPhoneChange={wizard.setRegPhone}
              onPasswordChange={wizard.setRegPassword}
              onPasswordConfirmChange={wizard.setRegPasswordConfirm}
              onToggleShowPass={() =>
                wizard.setShowRegPass(!wizard.showRegPass)
              }
              onToggleShowPass2={() =>
                wizard.setShowRegPass2(!wizard.showRegPass2)
              }
              clearFieldError={wizard.clearFieldError}
            />

            <RegisterStepOperational
              active={wizard.wizStep === 3}
              role={wizard.role}
              shipName={wizard.shipName}
              shipReg={wizard.shipReg}
              homePort={wizard.homePort}
              wpp={wizard.wpp}
              wppOptions={wizard.wppOptions}
              loadingWpp={wizard.loadingWpp}
              wppLoadError={wizard.wppLoadError}
              experienceYears={wizard.experienceYears}
              licenseNumber={wizard.licenseNumber}
              shipRegCheck={wizard.shipRegCheck}
              captainCheck={wizard.captainCheck}
              fieldErrors={wizard.fieldErrors}
              onShipNameChange={wizard.setShipName}
              onShipRegChange={wizard.handleShipRegChange}
              onHomePortChange={wizard.setHomePort}
              onWppChange={wizard.setWpp}
              onExperienceYearsChange={wizard.setExperienceYears}
              onLicenseNumberChange={wizard.handleLicenseNumberChange}
              clearFieldError={wizard.clearFieldError}
            />

            <RegisterStepConfirmation
              active={wizard.wizStep === 4}
              role={wizard.role}
              ownerType={wizard.ownerType}
              regFullName={wizard.regFullName}
              regCompanyName={wizard.regCompanyName}
              regUsername={wizard.regUsername}
              regEmail={wizard.regEmail}
              regPhone={wizard.regPhone}
              shipName={wizard.shipName}
              shipReg={wizard.shipReg}
              homePort={wizard.homePort}
              selectedWppLabel={wizard.selectedWppLabel}
              experienceYears={wizard.experienceYears}
              licenseNumber={wizard.licenseNumber}
              agreeTerms={wizard.agreeTerms}
              agreeTermsError={wizard.fieldErrors.agreeTerms}
              onAgreeTermsChange={wizard.setAgreeTerms}
              clearFieldError={wizard.clearFieldError}
            />

            <div className={`wiz-nav ${wizard.wizStep > 1 ? "has-back" : ""}`}>
              {wizard.wizStep > 1 && (
                <button
                  className="btn-secondary"
                  type="button"
                  onClick={() => wizard.setWizStep(wizard.wizStep - 1)}
                  disabled={wizard.registerLoading}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="w-4 h-4"
                    aria-hidden="true"
                  >
                    <path d="m15 18-6-6 6-6" />
                  </svg>
                  <span>Kembali</span>
                </button>
              )}
              {wizard.wizStep < 4 ? (
                <button
                  className="btn-primary"
                  type="button"
                  onClick={wizard.handleNextStep}
                >
                  <span>Lanjut</span>
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="w-4 h-4"
                    aria-hidden="true"
                  >
                    <path d="m9 18 6-6-6-6" />
                  </svg>
                </button>
              ) : (
                <button
                  className={`btn-primary ${wizard.registerLoading ? "busy" : ""}`}
                  type="submit"
                  disabled={wizard.registerLoading}
                  aria-busy={wizard.registerLoading || undefined}
                >
                  <span className="spinner" aria-hidden="true" />
                  <span className="label">Buat akun</span>
                </button>
              )}
            </div>

            <p className="switch">
              Sudah punya akun?{" "}
              <button
                type="button"
                className="link btn-text-link"
                onClick={() => onNavigateTo("/login")}
              >
                Masuk di sini
              </button>
            </p>
          </form>
        </div>
      </div>
      <footer>
        <span>&copy; 2026 FishPro</span>
      </footer>
    </section>
  );
}
