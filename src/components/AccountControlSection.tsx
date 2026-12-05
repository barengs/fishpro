import { useState } from "react";
import { AlertCircle, Eye, EyeOff } from "lucide-react";
import { FormField, inputCls } from "./FormField";
import { SelectField, TextField } from "./ui";
import type { AccountStatus } from "../services/owners/types";
import {
  shouldCreateAccount,
  type AccountFormDraft,
} from "./accountStatusHelpers";

interface AccountControlSectionProps {
  roleLabel: string;
  hasAccount: boolean;
  linkedUsername?: string | null;
  currentStatus: AccountStatus;
  draft: AccountFormDraft;
  email: string;
  phone: string;
  emailPlaceholder?: string;
  disabled?: boolean;
  onChange: (next: AccountFormDraft) => void;
  onContactChange: (patch: { email?: string; phone?: string }) => void;
}

function PasswordInput({
  id,
  label,
  required,
  optional,
  value,
  placeholder,
  disabled,
  onChange,
}: {
  id: string;
  label: string;
  required?: boolean;
  optional?: boolean;
  value: string;
  placeholder: string;
  disabled?: boolean;
  onChange: (val: string) => void;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <FormField label={label} htmlFor={id} required={required} optional={optional}>
      <div className="relative">
        <input
          id={id}
          type={visible ? "text" : "password"}
          autoComplete="new-password"
          required={required}
          disabled={disabled}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`${inputCls} pr-10`}
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          disabled={disabled}
          aria-label={visible ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-soft hover:text-strong border-none bg-transparent cursor-pointer disabled:opacity-50"
        >
          {visible ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
        </button>
      </div>
    </FormField>
  );
}

/**
 * Flat SuperAdmin contact & optional account creation/confirmation section in Step 2.
 * Leaving username/password empty lets users self-register via /register; filling them creates an account directly.
 */
export function AccountControlSection({
  roleLabel,
  hasAccount,
  linkedUsername,
  currentStatus,
  draft,
  email,
  phone,
  emailPlaceholder = "nama@email.com",
  disabled = false,
  onChange,
  onContactChange,
}: AccountControlSectionProps) {
  if (hasAccount) {
    return (
      <div className="flex flex-col gap-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <TextField
            id="modal-linked-username"
            label="Username (Akun Tertaut)"
            disabled
            value={linkedUsername ? `@${linkedUsername}` : "—"}
          />

          <SelectField
            id="modal-account-status"
            label={`Status Akun (${roleLabel})`}
            disabled={disabled}
            value={draft.accountStatus}
            onChange={(e) =>
              onChange({
                ...draft,
                accountStatus: e.target.value as AccountStatus,
              })
            }
            options={[
              ...(currentStatus === "pending"
                ? [
                    {
                      value: "pending",
                      label: "Diproses (Menunggu Aktivasi)",
                    },
                  ]
                : []),
              { value: "active", label: "Aktif (Diaktifkan)" },
              { value: "inactive", label: "Nonaktif" },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <TextField
            id="modal-account-email"
            label="Email"
            type="email"
            optional
            disabled={disabled}
            value={email}
            onChange={(e) => onContactChange({ email: e.target.value })}
            placeholder={emailPlaceholder}
          />
          <TextField
            id="modal-account-phone"
            label="Telepon / WhatsApp"
            type="tel"
            optional
            disabled={disabled}
            value={phone}
            onChange={(e) => onContactChange({ phone: e.target.value })}
            placeholder="08xxxxxxxxxx"
          />
        </div>
      </div>
    );
  }

  const requireCredentials = shouldCreateAccount(false, draft);

  return (
    <div className="flex flex-col gap-3.5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <TextField
          id="modal-account-username"
          label="Username akun"
          required={requireCredentials}
          optional={!requireCredentials}
          disabled={disabled}
          value={draft.username}
          onChange={(e) =>
            onChange({
              ...draft,
              username: e.target.value.toLowerCase().replace(/\s+/g, ""),
            })
          }
          placeholder="Contoh: kapalsamudera"
        />

        <TextField
          id="modal-account-phone"
          label="Nomor WhatsApp / Telepon"
          type="tel"
          required={requireCredentials}
          optional={!requireCredentials}
          disabled={disabled}
          value={phone}
          onChange={(e) => onContactChange({ phone: e.target.value })}
          placeholder="081234567890"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <TextField
          id="modal-account-email"
          label="Alamat Email"
          type="email"
          required={requireCredentials}
          optional={!requireCredentials}
          disabled={disabled}
          value={email}
          onChange={(e) => onContactChange({ email: e.target.value })}
          placeholder={emailPlaceholder}
        />

        <SelectField
          id="modal-account-status"
          label={`Status Akun (${roleLabel})`}
          disabled={disabled}
          value={draft.accountStatus}
          onChange={(e) =>
            onChange({
              ...draft,
              accountStatus: e.target.value as AccountStatus,
            })
          }
          options={[
            {
              value: "inactive",
              label: "Nonaktif (Daftar sendiri / Nonaktif)",
            },
            { value: "active", label: "Aktif (Langsung diaktifkan)" },
          ]}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <PasswordInput
          id="modal-account-password"
          label="Kata sandi akun"
          required={requireCredentials}
          optional={!requireCredentials}
          value={draft.password}
          placeholder="Minimal 8 karakter"
          disabled={disabled}
          onChange={(val) => onChange({ ...draft, password: val })}
        />
        <PasswordInput
          id="modal-account-password-confirm"
          label="Konfirmasi kata sandi"
          required={requireCredentials}
          optional={!requireCredentials}
          value={draft.passwordConfirm}
          placeholder="Ulangi kata sandi"
          disabled={disabled}
          onChange={(val) => onChange({ ...draft, passwordConfirm: val })}
        />
      </div>

      {!requireCredentials && (
        <div
          role="note"
          className="flex items-start gap-2.5 rounded-xl border border-blue-200/80 dark:border-blue-800/60 bg-blue-50/90 dark:bg-blue-950/30 px-3.5 py-2.5 text-xs leading-relaxed text-blue-800 dark:text-blue-200"
        >
          <AlertCircle
            size={16}
            className="shrink-0 mt-0.5 text-blue-600 dark:text-blue-400"
            aria-hidden="true"
          />
          <span>
            Biarkan username dan kata sandi kosong jika{" "}
            {roleLabel.toLowerCase()} ingin mendaftar sendiri. Saat mendaftar dan
            menautkan nomor registrasi kapalnya, akun akan berstatus{" "}
            <strong className="font-semibold">Diproses</strong> dan menunggu
            konfirmasi Anda.
          </span>
        </div>
      )}
    </div>
  );
}
