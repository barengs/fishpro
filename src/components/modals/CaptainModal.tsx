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
import {
  type Captain,
  type CreateCaptainPayload,
  type Owner,
} from "../../services/owners";
import { captainSchema } from "../../utils/schemas";

interface CaptainModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: CreateCaptainPayload) => Promise<void>;
  editingCaptain?: Captain | null;
  ownersList?: Owner[];
  fixedOwnerId?: number;
}

function CaptainWizard({
  editingCaptain,
  ownersList,
  fixedOwnerId,
  onClose,
  onSubmit,
}: {
  editingCaptain?: Captain | null;
  ownersList: Owner[];
  fixedOwnerId?: number;
  onClose: () => void;
  onSubmit: (payload: CreateCaptainPayload) => Promise<void>;
}) {
  const canManageAccount = authService.isSuperAdmin() && !fixedOwnerId;
  const hasAccount = Boolean(editingCaptain?.has_account);
  const currentAcc = editingCaptain
    ? getAccountStatusDisplay(editingCaptain)
    : { status: "inactive" as const, label: "Nonaktif" };

  const [currentStep, setCurrentStep] = useState(1);
  const [form, setForm] = useState<CreateCaptainPayload>({
    full_name: editingCaptain?.full_name || "",
    license_number: editingCaptain?.license_number || "",
    owner:
      editingCaptain?.owner ||
      fixedOwnerId ||
      (ownersList.length > 0 ? ownersList[0].id : 0),
    date_of_birth: editingCaptain?.date_of_birth || null,
    contact_info: editingCaptain?.contact_info || "",
    email: editingCaptain?.email || "",
    phone: editingCaptain?.phone || "",
    address: editingCaptain?.address || "",
    years_of_experience: editingCaptain?.years_of_experience || null,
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
    { num: 2, title: canManageAccount ? "Akun" : "Kontak" },
    { num: 3, title: "Konfirmasi" },
  ];

  const handleNext = () => {
    setErrorMsg(null);
    const finalOwner = fixedOwnerId || form.owner;

    if (currentStep === 1) {
      const parsed = captainSchema
        .pick({ full_name: true, license_number: true, owner: true })
        .safeParse({
          full_name: form.full_name,
          license_number: form.license_number,
          owner: finalOwner,
        });
      if (!parsed.success) {
        setErrorMsg(
          parsed.error.issues[0]?.message || "Data identitas nahkoda belum valid.",
        );
        return;
      }
    }

    if (currentStep === 2) {
      const parsedContact = captainSchema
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
      if (canManageAccount) {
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
    const finalOwner = fixedOwnerId || form.owner;
    const parsed = captainSchema.safeParse({
      ...form,
      owner: finalOwner,
    });
    if (!parsed.success) {
      setErrorMsg(
        parsed.error.issues[0]?.message || "Input nahkoda tidak valid.",
      );
      return;
    }
    if (canManageAccount) {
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
        canManageAccount,
        form.email || "",
      );
      await onSubmit({
        ...form,
        owner: finalOwner,
        ...accountPayload,
      });
      onClose();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal menyimpan data nahkoda",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const selectedOwnerName =
    ownersList.find((o) => o.id === (fixedOwnerId || form.owner))?.full_name ||
    editingCaptain?.owner_name ||
    (fixedOwnerId ? "Armada Saya" : "—");

  const previewAcc = getAccountPreviewSummary({
    hasAccount,
    linkedUsername: editingCaptain?.username,
    currentLabel: currentAcc.label,
    draft: accountDraft,
  });

  return (
    <WizardModalForm
      steps={steps}
      currentStep={currentStep}
      errorMsg={errorMsg}
      submitting={submitting}
      loadingLabel="Menyimpan data nahkoda..."
      submitLabel={editingCaptain ? "Perbarui Nahkoda" : "Simpan Nahkoda"}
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
              label="Nama nahkoda"
              id="c-name"
              required
              disabled={submitting}
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              placeholder="Contoh: Budi Hartono"
            />

            <TextField
              label="Nomor lisensi (unik)"
              id="c-lic"
              required
              disabled={submitting}
              value={form.license_number}
              onChange={(e) =>
                setForm({ ...form, license_number: e.target.value })
              }
              placeholder="Contoh: SKN-2024-0012"
            />
          </div>

          {!fixedOwnerId && (
            <SelectField
              label="Pemilik kapal"
              id="c-owner"
              required
              searchable
              searchPlaceholder="Cari nama pemilik..."
              disabled={submitting || ownersList.length === 0}
              value={form.owner || ""}
              onChange={(e) =>
                setForm({ ...form, owner: Number(e.target.value) })
              }
              options={
                ownersList.length === 0
                  ? [
                      {
                        value: "",
                        label: "Belum ada pemilik (tambahkan pemilik dulu)",
                      },
                    ]
                  : ownersList.map((o) => ({
                      value: o.id,
                      label: `${o.full_name} (${o.owner_type === "company" ? "PT" : "Pribadi"})`,
                    }))
              }
            />
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <TextField
              label="Tanggal lahir"
              id="c-dob"
              type="date"
              optional
              disabled={submitting}
              value={form.date_of_birth || ""}
              onChange={(e) =>
                setForm({ ...form, date_of_birth: e.target.value || null })
              }
            />

            <TextField
              label="Pengalaman (tahun)"
              id="c-exp"
              type="number"
              min="0"
              optional
              disabled={submitting}
              value={form.years_of_experience ?? ""}
              onChange={(e) =>
                setForm({
                  ...form,
                  years_of_experience: e.target.value
                    ? Number(e.target.value)
                    : null,
                })
              }
              placeholder="Contoh: 5"
            />
          </div>

          <TextField
            label="Kontak tambahan"
            id="c-contact"
            optional
            disabled={submitting}
            value={form.contact_info || ""}
            onChange={(e) => setForm({ ...form, contact_info: e.target.value })}
            placeholder="Radio panggilan / SSB kapal"
          />

          <TextareaField
            label="Alamat / Pelabuhan Pangkalan"
            id="c-addr"
            rows={2}
            optional
            disabled={submitting}
            value={form.address || ""}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            placeholder="Alamat domisili nahkoda atau pelabuhan pangkalan..."
          />
        </div>
      )}

      {currentStep === 2 &&
        (canManageAccount ? (
          <AccountControlSection
            roleLabel="Nahkoda"
            hasAccount={hasAccount}
            linkedUsername={editingCaptain?.username}
            currentStatus={currentAcc.status}
            draft={accountDraft}
            email={form.email || ""}
            phone={form.phone || ""}
            emailPlaceholder="nahkoda@email.com"
            disabled={submitting}
            onChange={setAccountDraft}
            onContactChange={(patch) => setForm((prev) => ({ ...prev, ...patch }))}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <TextField
              label="Email"
              id="c-email"
              type="email"
              optional
              disabled={submitting}
              value={form.email || ""}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="nahkoda@email.com"
            />

            <TextField
              label="Telepon / WhatsApp"
              id="c-phone"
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
              label: "Nama Nahkoda",
              value: form.full_name || "—",
            },
            {
              label: "Nomor Lisensi",
              value: (
                <span className="font-mono text-xs font-semibold">
                  {form.license_number || "—"}
                </span>
              ),
            },
            {
              label: "Pemilik Kapal",
              value: selectedOwnerName,
            },
            {
              label: "Pengalaman / Lahir",
              value: [
                form.years_of_experience != null
                  ? `${form.years_of_experience} tahun`
                  : null,
                form.date_of_birth || null,
              ]
                .filter(Boolean)
                .join(" · ") || "—",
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
              label: "Alamat / Pangkalan",
              value: form.address || "—",
            },
            ...(canManageAccount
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

export function CaptainModal({
  open,
  onClose,
  onSubmit,
  editingCaptain,
  ownersList = [],
  fixedOwnerId,
}: CaptainModalProps) {
  if (!open) return null;

  return (
    <CrudModal
      open={open}
      title={editingCaptain ? "Ubah Data Nahkoda" : "Tambah Nahkoda Baru"}
      subtitle={
        editingCaptain
          ? "3 langkah: identitas, akun & kontak, konfirmasi pembaruan."
          : "3 langkah: identitas, akun & kontak, konfirmasi pendaftaran."
      }
      onClose={onClose}
      hideFooter
    >
      <CaptainWizard
        key={editingCaptain ? String(editingCaptain.id) : "new-captain"}
        editingCaptain={editingCaptain}
        ownersList={ownersList}
        fixedOwnerId={fixedOwnerId}
        onClose={onClose}
        onSubmit={onSubmit}
      />
    </CrudModal>
  );
}
