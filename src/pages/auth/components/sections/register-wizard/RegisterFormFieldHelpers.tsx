import type { CSSProperties } from "react";

export function RequiredMark() {
  return (
    <span
      className="text-red-500 ml-1 font-bold"
      aria-label="wajib diisi"
      title="Wajib diisi"
    >
      *
    </span>
  );
}

interface FieldErrorTextProps {
  message?: string;
  style?: CSSProperties;
}

export function FieldErrorText({ message, style }: FieldErrorTextProps) {
  if (!message) return null;
  return (
    <p className="field-error-text" style={style}>
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="8" x2="12" y2="12" />
        <line x1="12" y1="16" x2="12.01" y2="16" />
      </svg>
      <span>{message}</span>
    </p>
  );
}

const WIZARD_STEPS = [
  { step: 1, label: "Identitas" },
  { step: 2, label: "Akun" },
  { step: 3, label: "Operasional" },
  { step: 4, label: "Konfirmasi" },
] as const;

export function RegisterWizardStepper({ wizStep }: { wizStep: number }) {
  return (
    <ol className="stepper" id="wiz-stepper" aria-label="Tahapan pendaftaran">
      {WIZARD_STEPS.map(({ step, label }) => {
        const stateClass =
          wizStep === step
            ? "active"
            : step < 4 && wizStep > step
              ? "done"
              : "";
        return (
          <li
            key={step}
            className={`step-item ${stateClass}`}
            data-step={step}
          >
            <span className="step-dot">
              <span className="step-num">{step}</span>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M20 6 9 17l-5-5" />
              </svg>
            </span>
            <span className="step-label">{label}</span>
          </li>
        );
      })}
    </ol>
  );
}
