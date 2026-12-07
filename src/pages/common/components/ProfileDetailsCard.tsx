import { useState, type FormEvent } from "react";
import { useToast } from "../../../components/toast";
import {
  AlertBanner,
  LoadingButtonContent,
  SelectField,
  TextField,
} from "../../../components/ui";
import {
  authService,
  type UpdateProfilePayload,
  type UserProfile,
} from "../../../services/auth";
import { extractApiError } from "../profileHelpers";

export interface ProfileDetailsCardProps {
  profile?: UserProfile;
  email?: string;
  roleKey: string;
  username: string;
  displayName: string;
  onProfileUpdated: (nextProfile: UserProfile, nextEmail: string) => void;
}

export function ProfileDetailsCard({
  profile,
  email: initialEmail,
  roleKey,
  username,
  displayName,
  onProfileUpdated,
}: ProfileDetailsCardProps) {
  const toast = useToast();

  const [fullName, setFullName] = useState(
    () => profile?.full_name || profile?.name || displayName || "",
  );
  const [email, setEmail] = useState(() => {
    const mail = profile?.email || initialEmail || "";
    return mail.startsWith("@") ? "" : mail;
  });
  const [phone, setPhone] = useState(() => profile?.phone || "");
  const [department, setDepartment] = useState(
    () => profile?.department || "",
  );
  const [position, setPosition] = useState(() => profile?.position || "");
  const [ownerType, setOwnerType] = useState<"individual" | "company">(() =>
    profile?.owner_type === "company" ? "company" : "individual",
  );
  const [address, setAddress] = useState(() => profile?.address || "");
  const [contactInfo, setContactInfo] = useState(
    () => profile?.contact_info || "",
  );
  const [experienceYears, setExperienceYears] = useState(() =>
    String(profile?.years_of_experience ?? 0),
  );
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();

    setSavingProfile(true);
    setProfileError(null);
    try {
      const trimmedName = fullName.trim();
      const payload: UpdateProfilePayload = {
        ...(trimmedName ? { full_name: trimmedName } : {}),
        email: email.trim(),
        phone: phone.trim(),
      };

      if (
        roleKey === "superadmin" ||
        roleKey === "admin" ||
        roleKey === "regulator"
      ) {
        payload.department = department.trim();
        payload.position = position.trim();
      } else if (roleKey === "owner") {
        payload.owner_type = ownerType;
        payload.address = address.trim();
        payload.contact_info = contactInfo.trim();
      } else if (roleKey === "captain") {
        payload.address = address.trim();
        payload.contact_info = contactInfo.trim();
        payload.years_of_experience = Math.max(
          0,
          parseInt(experienceYears || "0", 10) || 0,
        );
      }

      const res = await authService.updateProfile(payload);
      onProfileUpdated(
        res.profile,
        res.profile?.email || res.email || `@${username}`,
      );
      toast.success(res.message || "Profil berhasil diperbarui.");
    } catch (err) {
      setProfileError(extractApiError(err, "Gagal menyimpan perubahan profil."));
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <section className="lg:col-span-8 bg-white dark:bg-[#0f1729] border border-[#E5E7EB] dark:border-[#1f2a42] rounded-xl p-5 sm:p-6 shadow-subtle">
      <h3 className="m-0 text-[15px] font-bold text-ink dark:text-white mb-4">
        Data &amp; Informasi
      </h3>

      <form onSubmit={handleSaveProfile} className="space-y-4">
        <AlertBanner
          variant="error"
          message={profileError || ""}
          onDismiss={() => setProfileError(null)}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <TextField
            id="page-profile-full-name"
            label="Nama Lengkap"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
          <TextField
            id="page-profile-username"
            label="Username"
            value={`@${username}`}
            disabled
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <TextField
            id="page-profile-email"
            type="email"
            label="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@domain.com"
          />
          <TextField
            id="page-profile-phone"
            label="Nomor Telepon"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="08xxxxxxxxxx"
          />
        </div>

        {(roleKey === "superadmin" ||
          roleKey === "admin" ||
          roleKey === "regulator") && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <TextField
              id="page-profile-department"
              label="Departemen"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
            />
            <TextField
              id="page-profile-position"
              label="Jabatan"
              value={position}
              onChange={(e) => setPosition(e.target.value)}
            />
          </div>
        )}

        {roleKey === "owner" && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <SelectField
                id="page-profile-owner-type"
                label="Tipe Pemilik"
                value={ownerType}
                onChange={(e) =>
                  setOwnerType(
                    e.target.value === "company" ? "company" : "individual",
                  )
                }
                options={[
                  { value: "individual", label: "Perorangan" },
                  { value: "company", label: "Perusahaan" },
                ]}
              />
              <TextField
                id="page-profile-owner-contact"
                label="Info Kontak Tambahan"
                value={contactInfo}
                onChange={(e) => setContactInfo(e.target.value)}
                placeholder="WhatsApp / kontak kantor"
              />
            </div>
            <TextField
              id="page-profile-owner-address"
              label="Alamat"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </>
        )}

        {roleKey === "captain" && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <TextField
                id="page-profile-captain-license"
                label="Nomor Lisensi"
                value={profile?.license_number || ""}
                disabled
                hint="Dikelola oleh admin atau pemilik kapal"
              />
              <TextField
                id="page-profile-captain-exp"
                type="number"
                formatThousand={false}
                label="Pengalaman Melaut (tahun)"
                value={experienceYears}
                onChange={(e) => setExperienceYears(e.target.value)}
                min={0}
              />
            </div>
            <TextField
              id="page-profile-captain-contact"
              label="Info Kontak Tambahan"
              value={contactInfo}
              onChange={(e) => setContactInfo(e.target.value)}
            />
            <TextField
              id="page-profile-captain-address"
              label="Alamat"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </>
        )}

        <div className="flex justify-start pt-1">
          <button
            type="submit"
            disabled={savingProfile}
            aria-busy={savingProfile || undefined}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border-0 bg-[#4F46E5] hover:bg-[#4338CA] disabled:opacity-60 text-[13px] font-semibold text-white cursor-pointer transition-colors shadow-subtle"
          >
            <LoadingButtonContent loading={savingProfile} spinnerSize={15}>
              <span>Simpan Perubahan</span>
            </LoadingButtonContent>
          </button>
        </div>
      </form>
    </section>
  );
}
