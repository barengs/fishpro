import { ShieldCheck } from "lucide-react";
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
 * SuperAdmin-only inline section inside OwnerModal and CaptainModal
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
  return (
    <div className="rounded-xl border border-[#E5E7EB] dark:border-[#2a3753] bg-[#F8FAFC] dark:bg-[#131d33] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <ShieldCheck
            size={16}
            className="text-[#4F46E5] dark:text-indigo-400 shrink-0"
            aria-hidden="true"
          />
          <span className="text-[13px] font-bold text-ink dark:text-white">
            Akun Login &amp; Status ({roleLabel})
          </span>
        </div>
        {hasAccount && <StatusChip label={currentStatusLabel} size="sm" />}
      </div>

      {hasAccount ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-subtext dark:text-slate-300 bg-white dark:bg-[#0f1729] px-3 py-2 rounded-lg border border-[#E5E7EB] dark:border-[#23304c]">
            <span>Username tertaut</span>
            <span className="font-mono font-semibold text-ink dark:text-white">
              @{linkedUsername}
            </span>
          </div>

          <SelectField
            id="modal-account-status"
            label="Ubah status akun"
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
      ) : (
        <div className="space-y-3">
          <label className="flex items-start gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              disabled={disabled}
              checked={draft.createAccount}
              onChange={(e) =>
                onChange({
                  ...draft,
                  createAccount: e.target.checked,
                })
              }
              className="mt-0.5 w-4 h-4 rounded accent-[#4F46E5] cursor-pointer"
            />
            <span className="text-xs leading-relaxed text-ink dark:text-slate-200">
              <strong className="font-semibold">
                Buatkan akun login sekarang
              </strong>
              <span className="block text-subtext dark:text-slate-400 mt-0.5">
                Jika tidak dicentang, status awal adalah{" "}
                <strong>Nonaktif</strong> hingga user mendaftar sendiri lewat
                halaman Daftar (<strong>Diproses</strong> →{" "}
                <strong>Aktif</strong>).
              </span>
            </span>
          </label>

          {draft.createAccount && (
            <div className="space-y-3 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <TextField
                  id="modal-account-username"
                  label="Username akun"
                  required
                  disabled={disabled}
                  value={draft.username}
                  onChange={(e) =>
                    onChange({ ...draft, username: e.target.value })
                  }
                  placeholder="Tanpa spasi (mis. budi_kapal)"
                />
                <TextField
                  id="modal-account-password"
                  type="password"
                  label="Kata sandi akun"
                  required
                  disabled={disabled}
                  value={draft.password}
                  onChange={(e) =>
                    onChange({ ...draft, password: e.target.value })
                  }
                  placeholder="Minimal 8 karakter"
                />
              </div>
              <SelectField
                id="modal-account-initial-status"
                label="Status awal akun"
                disabled={disabled}
                value={draft.accountStatus === "inactive" ? "inactive" : "active"}
                onChange={(e) =>
                  onChange({
                    ...draft,
                    accountStatus:
                      e.target.value === "inactive" ? "inactive" : "active",
                  })
                }
                options={[
                  { value: "active", label: "Aktif (Siap Login)" },
                  { value: "inactive", label: "Nonaktif" },
                ]}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
