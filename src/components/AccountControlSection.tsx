import { SelectField, TextField } from "./ui";
import { StatusChip } from "./StatusChip";
import type { AccountStatus } from "../services/owners/types";
import type { AccountFormDraft } from "./accountStatusHelpers";

interface AccountControlSectionProps {
  roleLabel: string;
  hasAccount: boolean;
  linkedUsername?: string | null;
  currentStatus: AccountStatus;
  currentStatusLabel: string;
  draft: AccountFormDraft;
  disabled?: boolean;
  onChange: (next: AccountFormDraft) => void;
}

/**
 * SuperAdmin-only dropdown section inside OwnerModal and CaptainModal
 * for creating login credentials directly or toggling account status.
 */
export function AccountControlSection({
  roleLabel,
  hasAccount,
  linkedUsername,
  currentStatus,
  currentStatusLabel,
  draft,
  disabled = false,
  onChange,
}: AccountControlSectionProps) {
  const createModeValue = !draft.createAccount
    ? "none"
    : draft.accountStatus === "inactive"
      ? "inactive"
      : "active";

  if (hasAccount) {
    return (
      <div className="space-y-3 pt-1">
        <div className="flex items-center justify-between text-xs text-subtext dark:text-slate-300 bg-[#F8FAFC] dark:bg-[#131d33] px-3.5 py-2.5 rounded-[10px] border border-[#E5E7EB] dark:border-[#23304c]">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-medium">Akun tertaut:</span>
            <span className="font-mono font-semibold text-ink dark:text-white truncate">
              @{linkedUsername}
            </span>
          </div>
          <StatusChip label={currentStatusLabel} size="sm" />
        </div>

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
    );
  }

  return (
    <div className="space-y-3">
      <SelectField
        id="modal-account-mode"
        label={`Akun Login & Status (${roleLabel})`}
        disabled={disabled}
        value={createModeValue}
        onChange={(e) => {
          const val = e.target.value;
          if (val === "none") {
            onChange({ ...draft, createAccount: false, accountStatus: "active" });
          } else {
            onChange({
              ...draft,
              createAccount: true,
              accountStatus: val === "inactive" ? "inactive" : "active",
            });
          }
        }}
        options={[
          {
            value: "none",
            label: "Belum dibuat — Status Nonaktif (user daftar sendiri)",
          },
          {
            value: "active",
            label: "Buatkan akun login — Langsung Aktif",
          },
          {
            value: "inactive",
            label: "Buatkan akun login — Status Nonaktif",
          },
        ]}
      />

      {draft.createAccount && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-[#E5E7EB] dark:border-[#2a3753] bg-[#F8FAFC] dark:bg-[#131d33] p-3.5">
          <TextField
            id="modal-account-username"
            label="Username akun"
            required
            disabled={disabled}
            value={draft.username}
            onChange={(e) => onChange({ ...draft, username: e.target.value })}
            placeholder="Tanpa spasi (mis. budi_kapal)"
          />
          <TextField
            id="modal-account-password"
            type="password"
            label="Kata sandi akun"
            required
            disabled={disabled}
            value={draft.password}
            onChange={(e) => onChange({ ...draft, password: e.target.value })}
            placeholder="Minimal 8 karakter"
          />
        </div>
      )}
    </div>
  );
}
