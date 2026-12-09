import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, ArrowRight } from "lucide-react";
import { CrudModal } from "../../../components/modals";
import { LoadingButtonContent, RoleAvatar } from "../../../components/ui";
import {
  type RegisterAdminPayload,
  type RegisterRegulatorPayload,
  type Role,
} from "../../../services/admin";
import {
  buttonTapVariants,
  wizardStepVariants,
} from "../../../utils/motionVariants";
import { adminUserSchema } from "../../../utils/schemas";
import {
  AdminRegisterForm,
  type UserAccountFormValues,
} from "./forms/AdminRegisterForm";
import {
  AdminUserStepper,
  type AdminUserStepItem,
} from "./forms/AdminUserStepper";
import { StepRoleCards } from "./forms/StepRoleCards";
import { StepUserReview } from "./forms/StepUserReview";
import { buildRoleChoices, type UserRegisterType } from "./forms/roleCatalog";

export type { UserRegisterType };

const WIZARD_STEPS: AdminUserStepItem[] = [
  { num: 1, title: "Pilih Peran" },
  { num: 2, title: "Data Akun" },
  { num: 3, title: "Konfirmasi" },
];

const LOCKED_ROLE_WIZARD_STEPS: AdminUserStepItem[] = [
  { num: 1, title: "Data Akun" },
  { num: 2, title: "Konfirmasi" },
];

interface AdminUserModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (
    type: UserRegisterType,
    adminPayload: RegisterAdminPayload,
    regulatorPayload: RegisterRegulatorPayload,
    roleLabel?: string,
  ) => Promise<void>;
  roles: Role[];
  /** When set, locks the modal to this role and hides the role-selection step */
  lockedRoleType?: UserRegisterType;
}

function AdminUserModalContent({
  onClose,
  onSubmit,
  roles,
  lockedRoleType,
}: Omit<AdminUserModalProps, "open">) {
  const roleChoices = useMemo(() => buildRoleChoices(roles), [roles]);
  const isRoleLocked = Boolean(lockedRoleType);
  const wizardSteps = isRoleLocked ? LOCKED_ROLE_WIZARD_STEPS : WIZARD_STEPS;
  const totalSteps = wizardSteps.length;

  const [{ step, direction }, setStepState] = useState<{
    step: number;
    direction: number;
  }>({ step: 1, direction: 1 });

  const [selectedRoleKey, setSelectedRoleKey] = useState<string>(() => {
    if (lockedRoleType) {
      const matched = roleChoices.find(
        (choice) => choice.submitType === lockedRoleType,
      );
      if (matched) return matched.key;
    }
    return roleChoices[0]?.key || "fallback:staff";
  });

  const selectedChoice =
    roleChoices.find((choice) => choice.key === selectedRoleKey) || roleChoices[0];

  const [form, setForm] = useState<UserAccountFormValues>(() => ({
    username: "",
    password: "",
    full_name: "",
    email: "",
    phone: "",
    department: selectedChoice?.defaultDepartment || "Pelabuhan Perikanan",
    position:
      selectedChoice?.defaultPosition ||
      "Staf Operasional Lapangan & Timbangan IoT",
  }));
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const defaultDepartments = useMemo(
    () => new Set(roleChoices.map((c) => c.defaultDepartment)),
    [roleChoices],
  );
  const defaultPositions = useMemo(
    () => new Set(roleChoices.map((c) => c.defaultPosition)),
    [roleChoices],
  );

  const goToStep = (targetStep: number) => {
    setErrorMsg(null);
    setStepState((prev) => ({
      step: targetStep,
      direction: targetStep >= prev.step ? 1 : -1,
    }));
  };

  const handleRoleSelect = (nextKey: string) => {
    const nextChoice = roleChoices.find((choice) => choice.key === nextKey);
    if (!nextChoice) return;

    setSelectedRoleKey(nextKey);
    setErrorMsg(null);

    setForm((prev) => ({
      ...prev,
      department:
        !prev.department.trim() || defaultDepartments.has(prev.department)
          ? nextChoice.defaultDepartment
          : prev.department,
      position:
        !prev.position.trim() || defaultPositions.has(prev.position)
          ? nextChoice.defaultPosition
          : prev.position,
    }));
  };

  const activePhase: "role" | "account" | "review" = isRoleLocked
    ? step === 1
      ? "account"
      : "review"
    : step === 1
      ? "role"
      : step === 2
        ? "account"
        : "review";

  const handleNext = () => {
    setErrorMsg(null);
    if (activePhase === "role") {
      goToStep(2);
      return;
    }

    if (activePhase === "account") {
      const parsed = adminUserSchema.safeParse(form);
      if (!parsed.success) {
        setErrorMsg(
          parsed.error.issues[0]?.message || "Input akun belum lengkap/valid.",
        );
        return;
      }
      goToStep(step + 1);
    }
  };

  const handlePrev = () => {
    if (step > 1 && !submitting) {
      goToStep(step - 1);
    }
  };

  const handleFinalSubmit = async () => {
    const parsed = adminUserSchema.safeParse(form);
    if (!parsed.success) {
      setErrorMsg(
        parsed.error.issues[0]?.message || "Input akun belum lengkap/valid.",
      );
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const adminPayload: RegisterAdminPayload = {
        username: form.username.trim(),
        password: form.password,
        email: form.email.trim(),
        full_name: form.full_name.trim(),
        phone: form.phone.trim(),
        department: form.department.trim(),
        position: form.position.trim(),
        role: selectedChoice.roleId,
      };

      const regulatorPayload: RegisterRegulatorPayload = {
        username: form.username.trim(),
        email: form.email.trim(),
        password: form.password,
        full_name: form.full_name.trim(),
        phone: form.phone.trim(),
        department: form.department.trim(),
        position: form.position.trim(),
      };

      await onSubmit(
        selectedChoice.submitType,
        adminPayload,
        regulatorPayload,
        selectedChoice.label,
      );
      onClose();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal mendaftarkan akun petugas.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (step < totalSteps) {
      handleNext();
      return;
    }
    void handleFinalSubmit();
  };

  const modalTitle = isRoleLocked
    ? `Tambah Akun ${selectedChoice.label}`
    : "Daftarkan Staf & Pengguna Sistem";
  const modalSubtitle = isRoleLocked
    ? `2 langkah: lengkapi data akun ${selectedChoice.label}, lalu konfirmasi.`
    : "3 langkah: pilih peran akses, lengkapi data akun, lalu konfirmasi.";

  return (
    <CrudModal
      open
      title={modalTitle}
      subtitle={modalSubtitle}
      onClose={onClose}
      loading={submitting}
      hideFooter
      wide
    >
      <form onSubmit={handleFormSubmit} className="flex flex-col">
        <AdminUserStepper
          steps={wizardSteps}
          currentStep={step}
          onStepClick={(target) => {
            if (!submitting && target < step) {
              goToStep(target);
            }
          }}
        />

        {errorMsg && (
          <div
            role="alert"
            className="flex items-center gap-2 p-3 px-4 rounded-lg bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 text-xs font-semibold mb-4 border border-red-200 dark:border-red-500/20"
          >
            <AlertCircle size={15} className="shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={step}
            custom={direction}
            variants={wizardStepVariants}
            initial="enter"
            animate="center"
            exit="exit"
          >
            {activePhase === "role" && (
              <StepRoleCards
                choices={roleChoices}
                selectedKey={selectedChoice.key}
                onSelect={handleRoleSelect}
                disabled={submitting}
              />
            )}

            {activePhase === "account" && (
              <div className="flex flex-col gap-3.5">
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-fco-border-subtle dark:border-fco-border-dark">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <RoleAvatar
                      role={selectedChoice.badgeRole}
                      size="sm"
                      decorative
                    />
                    <div className="min-w-0">
                      <span className="text-[11px] font-medium text-soft block leading-none">
                        Peran Akun
                      </span>
                      <span className="text-sm font-semibold text-strong truncate block mt-0.5">
                        {selectedChoice.label}
                      </span>
                    </div>
                  </div>
                  {!isRoleLocked && (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => goToStep(1)}
                      className="text-xs font-semibold text-fco-blue hover:underline bg-transparent border-0 p-0 cursor-pointer shrink-0 disabled:opacity-50"
                    >
                      Ubah Peran
                    </button>
                  )}
                </div>

                <AdminRegisterForm
                  form={form}
                  onChange={setForm}
                  placeholders={selectedChoice.placeholders}
                  disabled={submitting}
                />
              </div>
            )}

            {activePhase === "review" && (
              <StepUserReview selectedChoice={selectedChoice} form={form} />
            )}
          </motion.div>
        </AnimatePresence>

        <div className="flex gap-3 mt-6 pt-4 border-t border-[#e8ebf0] dark:border-[#1f2a42]">
          {step === 1 ? (
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="flex-1 h-[44px] rounded-lg text-sm border border-[#d9dee8] dark:border-[#2a3753] bg-white dark:bg-[#0f1729] hover:bg-[#f1f4f9] dark:hover:bg-[#141d33] text-[#0f172a] dark:text-[#e8edf7] font-semibold cursor-pointer transition-colors disabled:opacity-60"
            >
              Batal
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={handlePrev}
              className="flex-1 h-[44px] rounded-lg text-sm border border-[#d9dee8] dark:border-[#2a3753] bg-white dark:bg-[#0f1729] hover:bg-[#f1f4f9] dark:hover:bg-[#141d33] text-[#0f172a] dark:text-[#e8edf7] font-semibold cursor-pointer transition-colors disabled:opacity-60"
            >
              Kembali
            </button>
          )}

          {step < totalSteps ? (
            <motion.button
              type="submit"
              whileTap={buttonTapVariants}
              className="flex-1 h-[44px] rounded-lg text-sm border-0 bg-[#2563eb] hover:bg-[#1d4ed8] dark:bg-[#5b94ff] dark:hover:bg-[#78a7ff] text-white font-semibold cursor-pointer transition-colors inline-flex items-center justify-center gap-2"
            >
              <span>Lanjut</span>
              <ArrowRight size={16} aria-hidden="true" />
            </motion.button>
          ) : (
            <motion.button
              type="submit"
              disabled={submitting}
              aria-busy={submitting || undefined}
              whileTap={buttonTapVariants}
              className="flex-1 h-[44px] rounded-lg text-sm border-0 bg-[#2563eb] hover:bg-[#1d4ed8] dark:bg-[#5b94ff] dark:hover:bg-[#78a7ff] text-white font-semibold cursor-pointer transition-colors disabled:opacity-60 inline-flex items-center justify-center"
            >
              <LoadingButtonContent loading={submitting}>
                Daftarkan Akun
              </LoadingButtonContent>
            </motion.button>
          )}
        </div>
      </form>
    </CrudModal>
  );
}

export function AdminUserModal({ open, ...rest }: AdminUserModalProps) {
  if (!open) return null;
  return <AdminUserModalContent {...rest} />;
}
