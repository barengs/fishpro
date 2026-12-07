import { TextField } from "../../../../components/ui";

export interface UserAccountFormValues {
  username: string;
  password: string;
  full_name: string;
  email: string;
  phone: string;
  department: string;
  position: string;
}

export interface UserAccountFieldPlaceholders {
  usernamePlaceholder: string;
  fullNameLabel: string;
  fullNamePlaceholder: string;
  emailLabel: string;
  emailPlaceholder: string;
  departmentLabel: string;
  departmentPlaceholder: string;
  positionLabel: string;
  positionPlaceholder: string;
}

interface AdminRegisterFormProps {
  form: UserAccountFormValues;
  onChange: (updated: UserAccountFormValues) => void;
  placeholders: UserAccountFieldPlaceholders;
  disabled?: boolean;
}

export function AdminRegisterForm({
  form,
  onChange,
  placeholders,
  disabled = false,
}: AdminRegisterFormProps) {
  return (
    <div className="flex flex-col gap-3.5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <TextField
          label="Nama Pengguna (Username)"
          id="ad-user"
          required
          disabled={disabled}
          value={form.username}
          onChange={(e) => onChange({ ...form, username: e.target.value })}
          placeholder={placeholders.usernamePlaceholder}
        />
        <TextField
          label="Kata Sandi (Min. 6 Karakter)"
          id="ad-pass"
          type="password"
          required
          disabled={disabled}
          value={form.password}
          onChange={(e) => onChange({ ...form, password: e.target.value })}
          placeholder="••••••••"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <TextField
          label={placeholders.fullNameLabel}
          id="ad-fn"
          required
          disabled={disabled}
          value={form.full_name}
          onChange={(e) => onChange({ ...form, full_name: e.target.value })}
          placeholder={placeholders.fullNamePlaceholder}
        />
        <TextField
          label={placeholders.emailLabel}
          id="ad-mail"
          type="email"
          required
          disabled={disabled}
          value={form.email}
          onChange={(e) => onChange({ ...form, email: e.target.value })}
          placeholder={placeholders.emailPlaceholder}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-3 border-t border-fco-border-subtle dark:border-fco-border-dark">
        <TextField
          label="Nomor Telepon"
          id="ad-phone"
          optional
          disabled={disabled}
          value={form.phone}
          onChange={(e) => onChange({ ...form, phone: e.target.value })}
          placeholder="Contoh: 08123456789"
        />
        <TextField
          label={placeholders.departmentLabel}
          id="ad-dept"
          optional
          disabled={disabled}
          value={form.department}
          onChange={(e) => onChange({ ...form, department: e.target.value })}
          placeholder={placeholders.departmentPlaceholder}
        />
        <TextField
          label={placeholders.positionLabel}
          id="ad-pos"
          optional
          disabled={disabled}
          value={form.position}
          onChange={(e) => onChange({ ...form, position: e.target.value })}
          placeholder={placeholders.positionPlaceholder}
        />
      </div>
    </div>
  );
}
