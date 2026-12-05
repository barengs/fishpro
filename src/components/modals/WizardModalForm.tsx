import type { ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, Loader2 } from "lucide-react";
import {
  ShipFormStepper,
  type WizardStepItem,
} from "../ship-wizard/components/ShipFormStepper";

export interface WizardReviewRow {
  label: string;
  value: ReactNode;
}

export function WizardReviewList({ rows }: { rows: WizardReviewRow[] }) {
  return (
    <dl className="m-0 divide-y divide-[#e8ebf0] dark:divide-[#1f2a42] bg-[#f8fafc] dark:bg-[#131d33] border border-[#e8ebf0] dark:border-[#1f2a42] rounded-xl px-4 py-1 text-sm">
      {rows.map((row) => (
        <div
          key={row.label}
          className="grid grid-cols-1 sm:grid-cols-[150px_minmax(0,1fr)] gap-0.5 sm:gap-3 items-baseline py-2.5"
        >
          <dt className="text-xs font-medium text-[#64718a] dark:text-[#98a6c0]">
            {row.label}
          </dt>
          <dd className="m-0 font-semibold text-[#0f172a] dark:text-[#e8edf7] [overflow-wrap:anywhere]">
            {row.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

interface WizardModalFormProps {
  steps: WizardStepItem[];
  currentStep: number;
  errorMsg: string | null;
  submitting: boolean;
  loadingLabel: string;
  submitLabel: string;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSubmit: () => void;
  children: ReactNode;
}

/**
 * Shared 3-step animated wizard container matching ShipFormWizard & RegisterStepWizard.
 */
export function WizardModalForm({
  steps,
  currentStep,
  errorMsg,
  submitting,
  loadingLabel,
  submitLabel,
  onClose,
  onPrev,
  onNext,
  onSubmit,
  children,
}: WizardModalFormProps) {
  const totalSteps = steps.length;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (currentStep < totalSteps) {
          onNext();
        } else {
          onSubmit();
        }
      }}
    >
      <ShipFormStepper steps={steps} currentStep={currentStep} />

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 p-3 px-4 rounded-xl bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 text-xs font-semibold mb-4 border border-red-200 dark:border-red-500/20"
        >
          <AlertCircle size={15} className="shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      <AnimatePresence mode="wait">
        <motion.div
          key={currentStep}
          initial={{ opacity: 0, x: 32 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -32 }}
          transition={{ duration: 0.22, ease: "easeOut" }}
        >
          {children}
        </motion.div>
      </AnimatePresence>

      {submitting && (
        <div className="flex items-center justify-center gap-2 text-sm text-fco-blue pt-3">
          <Loader2 size={16} className="animate-spin" aria-hidden="true" />
          <span>{loadingLabel}</span>
        </div>
      )}

      <div className="flex gap-3 mt-5 pt-4 border-t border-[#e8ebf0] dark:border-[#1f2a42]">
        <button
          type="button"
          onClick={currentStep > 1 ? onPrev : onClose}
          disabled={submitting}
          className="flex-1 h-[44px] rounded-[10px] border border-[#d9dee8] dark:border-[#2a3753] bg-white dark:bg-[#0f1729] hover:bg-[#f1f4f9] dark:hover:bg-[#141d33] text-[#0f172a] dark:text-[#e8edf7] text-sm font-semibold cursor-pointer transition-colors disabled:opacity-60"
        >
          {currentStep > 1 ? "Kembali" : "Batal"}
        </button>

        {currentStep < totalSteps ? (
          <motion.button
            type="button"
            onClick={onNext}
            whileTap={{ scale: 0.97 }}
            className="flex-1 h-[44px] rounded-[10px] border-0 bg-[#2563eb] hover:bg-[#1d4ed8] dark:bg-[#5b94ff] dark:hover:bg-[#78a7ff] text-white text-sm font-semibold cursor-pointer transition-colors"
          >
            Lanjut
          </motion.button>
        ) : (
          <motion.button
            type="submit"
            disabled={submitting}
            whileTap={{ scale: 0.97 }}
            className="flex-1 h-[44px] rounded-[10px] border-0 bg-[#2563eb] hover:bg-[#1d4ed8] dark:bg-[#5b94ff] dark:hover:bg-[#78a7ff] text-white text-sm font-semibold cursor-pointer transition-colors disabled:opacity-60"
          >
            {submitting ? "Menyimpan..." : submitLabel}
          </motion.button>
        )}
      </div>
    </form>
  );
}
