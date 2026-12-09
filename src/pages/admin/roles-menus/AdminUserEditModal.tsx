import { useState } from "react";
import { AlertCircle } from "lucide-react";
import { CrudModal } from "../../../components/modals";
import { RoleAvatar, TextField } from "../../../components/ui";
import type { AdminUser, UpdateAdminUserPayload } from "../../../services/admin";

interface AdminUserEditModalProps {
  open: boolean;
  user: AdminUser | null;
  roleKey: "superadmin" | "admin" | "regulator";
  roleLabel: string;
  isSelf: boolean;
  onClose: () => void;
  onSave: (id: number, payload: UpdateAdminUserPayload) => Promise<void>;
}

function AdminUserEditModalContent({
  user,
  roleKey,
  roleLabel,
  isSelf,
  onClose,
  onSave,
}: Omit<AdminUserEditModalProps, "open"> & { user: AdminUser }) {
  const [fullName, setFullName] = useState(
    () => user.admin_profile?.full_name || "",
  );
  const [email, setEmail] = useState(
    () => user.email || user.admin_profile?.email || "",
  );
  const [phone, setPhone] = useState(() => user.admin_profile?.phone || "");
  const [department, setDepartment] = useState(
    () => user.admin_profile?.department || "",
  );
  const [position, setPosition] = useState(
    () => user.admin_profile?.position || "",
  );
  const [isActive, setIsActive] = useState(() => user.is_active);
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (newPassword && newPassword.length < 8) {
      setErrorMsg("Kata sandi baru minimal 8 karakter.");
      return;
    }

    const payload: UpdateAdminUserPayload = {
      full_name: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      department: department.trim(),
      position: position.trim(),
      ...(isSelf ? {} : { is_active: isActive }),
      ...(newPassword ? { password: newPassword } : {}),
    };

    setSaving(true);
    try {
      await onSave(user.id, payload);
      onClose();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal memperbarui data akun.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <CrudModal
      open
      title={`Ubah Akun ${roleLabel}`}
      subtitle={`Perbarui profil, kontak, atau status aktif akun @${user.username}.`}
      submitLabel="Simpan Perubahan"
      onClose={onClose}
      onSubmit={handleSubmit}
      loading={saving}
      wide
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-fco-border-subtle dark:border-fco-border-dark">
          <div className="flex items-center gap-2.5 min-w-0">
            <RoleAvatar role={roleKey} size="md" decorative />
            <div className="min-w-0">
              <div className="text-sm font-bold text-strong truncate">
                {user.admin_profile?.full_name || user.username}
              </div>
              <div className="text-xs text-soft truncate">
                @{user.username} · {roleLabel}
              </div>
            </div>
          </div>
          {!isSelf && (
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-strong cursor-pointer select-none shrink-0">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                disabled={saving}
                className="w-4 h-4 accent-fco-blue rounded cursor-pointer"
              />
              <span>Akun Aktif</span>
            </label>
          )}
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="flex items-center gap-2 p-3 rounded-lg bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 text-xs font-semibold border border-red-200 dark:border-red-500/20"
          >
            <AlertCircle size={15} className="shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <TextField
            id="edit-admin-user-full-name"
            label="Nama Lengkap"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Nama lengkap petugas"
            disabled={saving}
          />
          <TextField
            id="edit-admin-user-email"
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@fishpro.id"
            disabled={saving}
          />
          <TextField
            id="edit-admin-user-department"
            label="Departemen"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            placeholder="Contoh: Pelabuhan Perikanan"
            disabled={saving}
          />
          <TextField
            id="edit-admin-user-position"
            label="Posisi / Jabatan"
            value={position}
            onChange={(e) => setPosition(e.target.value)}
            placeholder="Contoh: Staf Operasional Lapangan"
            disabled={saving}
          />
          <TextField
            id="edit-admin-user-phone"
            label="Nomor Telepon"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="08xxxxxxxxxx"
            disabled={saving}
          />
          <TextField
            id="edit-admin-user-password"
            label="Kata Sandi Baru (Opsional)"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Kosongkan bila tidak diubah"
            disabled={saving}
          />
        </div>
      </div>
    </CrudModal>
  );
}

export function AdminUserEditModal({
  open,
  user,
  ...rest
}: AdminUserEditModalProps) {
  if (!open || !user) return null;
  return <AdminUserEditModalContent key={user.id} user={user} {...rest} />;
}
