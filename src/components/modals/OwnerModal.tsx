import { useState } from "react";
import { CrudModal } from "./CrudModal";
import { WizardModalForm, WizardReviewList } from "./WizardModalForm";
import { SelectField, TextField, TextareaField } from "../ui";
import { AccountControlSection } from "../AccountControlSection";
import { StatusChip } from "../StatusChip";
import {
  buildAccountPayload,
  getAccountPreviewSummary,
  getAccountStatusDisplay,
  validateAccountDraft,
  type AccountFormDraft,
} from "../accountStatusHelpers";
import { authService } from "../../services/auth";
import { type CreateOwnerPayload, type Owner } from "../../services/owners";
import { ownerSchema } from "../../utils/schemas";

interface OwnerModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: CreateOwnerPayload) => Promise<void>;
  editingOwner?: Owner | null;
}

function OwnerWizard({
  editingOwner,
  onClose,
  onSubmit,
}: {
  editingOwner?: Owner | null;
  onClose: () => void;
  onSubmit: (payload: CreateOwnerPayload) => Promise<void>;
}) {
  const isSuperAdmin = authService.isSuperAdmin();
  const hasAccount = Boolean(editingOwner?.has_account);
  const currentAcc = editingOwner
    ? getAccountStatusDisplay(editingOwner)
    : { status: "inactive" as const, label: "Nonaktif" };

  const [currentStep, setCurrentStep] = useState(1);
  const [form, setForm] = useState<CreateOwnerPayload>({
    full_name: editingOwner?.full_name || "",
    owner_type:
      (editingOwner?.owner_type as "individual" | "company") || "individual",
    contact_info: editingOwner?.contact_info || "",
    email: editingOwner?.email || "",
    phone: editingOwner?.phone || "",
    address: editingOwner?.address || "",
  });
  const [accountDraft, setAccountDraft] = useState<AccountFormDraft>({
    username: "",
    password: "",
    passwordConfirm: "",
    accountStatus: currentAcc.status,
  });
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const steps = [
    { num: 1, title: "Identitas" },
    { num: 2, title: isSuperAdmin ? "Akun" : "Kontak" },
    { num: 3, title: "Konfirmasi" },
  ];

  const handleNext = () => {
    setErrorMsg(null);
    if (currentStep === 1) {
      const parsed = ownerSchema.pick({ full_name: true }).safeParse({
        full_name: form.full_name,
      });
      if (!parsed.success) {
        setErrorMsg(
          parsed.error.issues[0]?.message || "Nama pemilik tidak valid.",
        );
        return;
      }
    }

    if (currentStep === 2) {
      const parsedContact = ownerSchema
        .pick({ email: true, phone: true })
        .safeParse({
          email: form.email || "",
          phone: form.phone || "",
        });
      if (!parsedContact.success) {
        setErrorMsg(
          parsedContact.error.issues[0]?.message ||
            "Email atau telepon tidak valid.",
        );
        return;
      }
      if (isSuperAdmin) {
        const accountErr = validateAccountDraft(hasAccount, accountDraft, {
          email: form.email || "",
          phone: form.phone || "",
        });
        if (accountErr) {
          setErrorMsg(accountErr);
          return;
        }
      }
    }

    setCurrentStep((prev) => Math.min(3, prev + 1));
  };

  const handleSubmit = async () => {
    const parsed = ownerSchema.safeParse(form);
    if (!parsed.success) {
      setErrorMsg(
        parsed.error.issues[0]?.message || "Input pemilik tidak valid.",
      );
      return;
    }
    if (isSuperAdmin) {
      const accountErr = validateAccountDraft(hasAccount, accountDraft, {
        email: form.email || "",
        phone: form.phone || "",
      });
      if (accountErr) {
        setErrorMsg(accountErr);
        return;
      }
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const accountPayload = buildAccountPayload(
        hasAccount,
        currentAcc.status,
        accountDraft,
        isSuperAdmin,
        form.email || "",
      );
      await onSubmit({ ...form, ...accountPayload });
      onClose();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal menyimpan data pemilik",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const previewAcc = getAccountPreviewSummary({
    hasAccount,
    linkedUsername: editingOwner?.username,
    currentLabel: currentAcc.label,
    draft: accountDraft,
  });

  return (
    <WizardModalForm
      steps={steps}
      currentStep={currentStep}
      errorMsg={errorMsg}
      submitting={submitting}
      loadingLabel="Menyimpan data pemilik..."
      submitLabel={editingOwner ? "Perbarui Pemilik" : "Simpan Pemilik"}
      onClose={onClose}
      onPrev={() => {
        setErrorMsg(null);
        setCurrentStep((prev) => Math.max(1, prev - 1));
      }}
      onNext={handleNext}
      onSubmit={() => {
        void handleSubmit();
      }}
    >
      {currentStep === 1 && (
        <div className="flex flex-col gap-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <TextField
              label={
                form.owner_type === "company"
                  ? "Nama Perusahaan / PJ"
                  : "Nama Lengkap Pemilik"
              }
              id="o-name"
              required
              disabled={submitting}
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              placeholder={
                form.owner_type === "company"
                  ? "Contoh: PT Samudra Makmur"
                  : "Contoh: Budi Santoso"
              }
            />

            <SelectField
              label="Tipe pemilik"
              id="o-type"
              required
              disabled={submitting}
              value={form.owner_type}
              onChange={(e) =>
                setForm({
                  ...form,
                  owner_type: e.target.value as "individual" | "company",
                })
              }
              options={[
                { value: "individual", label: "Perorangan" },
                { value: "company", label: "Badan Usaha / Perusahaan" },
              ]}
            />
          </div>

          <TextField
            label="Kontak tambahan"
            id="o-contact"
            optional
            disabled={submitting}
            value={form.contact_info || ""}
            onChange={(e) => setForm({ ...form, contact_info: e.target.value })}
            placeholder="WhatsApp / Telepon kantor alternatif"
          />

          <TextareaField
            label="Alamat / Pelabuhan Pangkalan"
            id="o-addr"
            rows={2}
            optional
            disabled={submitting}
            value={form.address || ""}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            placeholder="Alamat domisili, kantor, atau pelabuhan pangkalan"
          />
        </div>
      )}

      {currentStep === 2 &&
        (isSuperAdmin ? (
          <AccountControlSection
            roleLabel="Pemilik Kapal"
            hasAccount={hasAccount}
            linkedUsername={editingOwner?.username}
            currentStatus={currentAcc.status}
            draft={accountDraft}
            email={form.email || ""}
            phone={form.phone || ""}
            emailPlaceholder="pemilik@samudera.co.id"
            disabled={submitting}
            onChange={setAccountDraft}
            onContactChange={(patch) => setForm((prev) => ({ ...prev, ...patch }))}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <TextField
              label="Email"
              id="o-email"
              type="email"
              optional
              disabled={submitting}
              value={form.email || ""}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="nama@email.com"
            />

            <TextField
              label="Telepon / WhatsApp"
              id="o-phone"
              type="tel"
              optional
              disabled={submitting}
              value={form.phone || ""}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="08xxxxxxxxxx"
            />
          </div>
        ))}

      {currentStep === 3 && (
        <WizardReviewList
          rows={[
            {
              label: "Nama / Perusahaan",
              value: form.full_name || "—",
            },
            {
              label: "Tipe Pemilik",
              value:
                form.owner_type === "company"
                  ? "Badan Usaha / Perusahaan"
                  : "Perorangan",
            },
            {
              label: "Email",
              value: form.email || "—",
            },
            {
              label: "Telepon / WhatsApp",
              value: form.phone || "—",
            },
            {
              label: "Kontak Tambahan",
              value: form.contact_info || "—",
            },
            {
              label: "Alamat / Pangkalan",
              value: form.address || "—",
            },
            ...(isSuperAdmin
              ? [
                  {
                    label: "Username Akun",
                    value: previewAcc.usernameText,
                  },
                  {
                    label: "Status Akun",
                    value: <StatusChip label={previewAcc.statusLabel} size="sm" />,
                  },
                ]
              : []),
          ]}
        />
      )}
    </WizardModalForm>
  );
}

export function OwnerModal({
  open,
  onClose,
  onSubmit,
  editingOwner,
}: OwnerModalProps) {
  if (!open) return null;

  return (
    <CrudModal
      open={open}
      title={editingOwner ? "Ubah Data Pemilik" : "Tambah Pemilik Baru"}
      subtitle={
        editingOwner
          ? "3 langkah: identitas, akun & kontak, konfirmasi pembaruan."
          : "3 langkah: identitas, akun & kontak, konfirmasi pendaftaran."
      }
      onClose={onClose}
      hideFooter
    >
      <OwnerWizard
        key={editingOwner ? String(editingOwner.id) : "new-owner"}
        editingOwner={editingOwner}
        onClose={onClose}
        onSubmit={onSubmit}
      />
    </CrudModal>
  );
}
