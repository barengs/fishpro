import {
  Briefcase,
  Building2,
  KeyRound,
  Mail,
  Phone,
  Shield,
  User,
} from "lucide-react";
import { RoleBadge } from "../../../../components/ui";
import { type UserAccountFormValues } from "./AdminRegisterForm";
import { type RoleChoice } from "./roleCatalog";

interface StepUserReviewProps {
  selectedChoice: RoleChoice;
  form: UserAccountFormValues;
}

export function StepUserReview({ selectedChoice, form }: StepUserReviewProps) {
  const rows = [
    {
      label: "Peran Akses",
      icon: Shield,
      value: (
        <div className="flex items-center justify-end gap-2 flex-wrap">
          <span className="font-bold text-strong">{selectedChoice.label}</span>
          <RoleBadge
            role={selectedChoice.badgeRole}
            label={selectedChoice.shortTag}
            size="sm"
            variant="subtle"
          />
        </div>
      ),
    },
    {
      label: "Nama Pengguna (Username)",
      icon: User,
      value: (
        <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-sm surface-inset border border-fco-border-subtle dark:border-fco-border-dark text-strong">
          @{form.username.trim()}
        </span>
      ),
    },
    {
      label: "Kata Sandi",
      icon: KeyRound,
      value: (
        <span className="text-xs font-medium text-soft">
          •••••••• ({form.password.length} karakter)
        </span>
      ),
    },
    {
      label: "Nama Lengkap",
      icon: User,
      value: (
        <span className="font-semibold text-strong">
          {form.full_name.trim() || "—"}
        </span>
      ),
    },
    {
      label: "Email Dinas",
      icon: Mail,
      value: (
        <span className="font-medium text-strong break-all">
          {form.email.trim() || "—"}
        </span>
      ),
    },
    {
      label: "Nomor Telepon",
      icon: Phone,
      value: (
        <span className="text-strong tabular-nums">
          {form.phone.trim() || "—"}
        </span>
      ),
    },
    {
      label: "Departemen / Satuan Kerja",
      icon: Building2,
      value: (
        <span className="text-strong">{form.department.trim() || "—"}</span>
      ),
    },
    {
      label: "Jabatan / Posisi",
      icon: Briefcase,
      value: (
        <span className="text-strong">{form.position.trim() || "—"}</span>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-3.5">
      <div>
        <h3 className="m-0 text-sm font-bold text-strong">
          Konfirmasi Data Pendaftaran Akun
        </h3>
        <p className="m-0 mt-0.5 text-xs text-soft">
          Pastikan peran akses dan identitas petugas sudah sesuai sebelum akun dibuat.
        </p>
      </div>

      <div className="surface-card border border-slate-200/90 dark:border-fco-border-dark rounded-lg overflow-hidden shadow-2xs divide-y divide-slate-100 dark:divide-slate-800/80">
        {rows.map((row) => {
          const Icon = row.icon;
          return (
            <div
              key={row.label}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-4 px-4 py-3 text-sm"
            >
              <div className="flex items-center gap-2 text-soft text-xs font-semibold shrink-0">
                <Icon size={14} className="shrink-0 opacity-80" aria-hidden="true" />
                <span>{row.label}</span>
              </div>
              <div className="sm:text-right">{row.value}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
