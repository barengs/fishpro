import { useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { Clock } from "lucide-react";
import { PageBreadcrumb } from "../../components/layout";
import { useToast } from "../../components/toast";
import {
  AlertBanner,
  LoadingButtonContent,
  SelectField,
  TextField,
} from "../../components/ui";
import {
  authService,
  getUserDisplayInfo,
  type UpdateProfilePayload,
  type UserProfile,
} from "../../services/auth";

type ProfileTab = "profile" | "settings";

const AUTO_LOCK_PRESETS = ["0", "1", "5", "10", "15", "30", "60"] as const;

function resolvePresetFromMinutes(minutes: number): {
  preset: string;
  customValue: string;
} {
  const safe = Number.isFinite(minutes) ? Math.max(0, Math.trunc(minutes)) : 0;
  const asStr = String(safe);
  if ((AUTO_LOCK_PRESETS as readonly string[]).includes(asStr)) {
    return { preset: asStr, customValue: safe > 0 ? asStr : "10" };
  }
  return { preset: "custom", customValue: String(safe) };
}

function getOwnerTypeLabel(ownerType?: string): string {
  if (ownerType === "company") return "Perusahaan";
  if (ownerType === "individual") return "Perorangan";
  return "—";
}

function extractApiError(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

/**
 * Full-page Profile & Account Settings view supporting all FishPro roles.
 * Synchronizes active tab (`profile` | `settings`) via `?tab=` query param.
 */
export function ProfilePage() {
  const [searchParams] = useSearchParams();
  const toast = useToast();

  const currentTabParam = searchParams.get("tab") as ProfileTab | null;
  const activeTab: ProfileTab =
    currentTabParam === "settings" ? "settings" : "profile";

  const displayInfo = getUserDisplayInfo();
  const roleKey = displayInfo.rawRole;

  const [liveProfile, setLiveProfile] = useState<UserProfile | undefined>(
    () => authService.getStoredUser()?.profile,
  );
  const [liveEmail, setLiveEmail] = useState<string>(displayInfo.email);

  // Profile form state
  const [fullName, setFullName] = useState(
    () =>
      authService.getStoredUser()?.profile?.full_name ||
      authService.getStoredUser()?.profile?.name ||
      displayInfo.name ||
      "",
  );
  const [email, setEmail] = useState(() => {
    const mail =
      authService.getStoredUser()?.profile?.email || displayInfo.email || "";
    return mail.startsWith("@") ? "" : mail;
  });
  const [phone, setPhone] = useState(
    () => authService.getStoredUser()?.profile?.phone || "",
  );
  const [department, setDepartment] = useState(
    () => authService.getStoredUser()?.profile?.department || "",
  );
  const [position, setPosition] = useState(
    () => authService.getStoredUser()?.profile?.position || "",
  );
  const [ownerType, setOwnerType] = useState<"individual" | "company">(() =>
    authService.getStoredUser()?.profile?.owner_type === "company"
      ? "company"
      : "individual",
  );
  const [address, setAddress] = useState(
    () => authService.getStoredUser()?.profile?.address || "",
  );
  const [contactInfo, setContactInfo] = useState(
    () => authService.getStoredUser()?.profile?.contact_info || "",
  );
  const [experienceYears, setExperienceYears] = useState(() =>
    String(authService.getStoredUser()?.profile?.years_of_experience ?? 0),
  );
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Change password form state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPwd, setSavingPwd] = useState(false);
  const [pwdError, setPwdError] = useState<string | null>(null);

  // Auto-lock preference state (persisted in backend CustomUser)
  const [initialLock] = useState(() =>
    resolvePresetFromMinutes(authService.getAutoLockMinutes()),
  );
  const [autoLockPreset, setAutoLockPreset] = useState<string>(
    initialLock.preset,
  );
  const [autoLockCustomMinutes, setAutoLockCustomMinutes] = useState<string>(
    initialLock.customValue,
  );
  const [savingAutoLock, setSavingAutoLock] = useState(false);
  const [autoLockError, setAutoLockError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadProfile() {
      try {
        const res = await authService.getProfile();
        if (!active) return;
        const p = res.profile;
        setLiveProfile(p);
        const resolvedMail = p?.email || res.email || "";
        if (resolvedMail) setLiveEmail(resolvedMail);
        setFullName(p?.full_name || p?.name || displayInfo.name || "");
        setEmail(resolvedMail);
        setPhone(p?.phone || "");
        setDepartment(p?.department || "");
        setPosition(p?.position || "");
        setOwnerType(p?.owner_type === "company" ? "company" : "individual");
        setAddress(p?.address || "");
        setContactInfo(p?.contact_info || "");
        setExperienceYears(String(p?.years_of_experience ?? 0));
        const serverAutoLock =
          p?.auto_lock_minutes ?? res.auto_lock_minutes ?? 0;
        const resolvedLock = resolvePresetFromMinutes(serverAutoLock);
        setAutoLockPreset(resolvedLock.preset);
        setAutoLockCustomMinutes(resolvedLock.customValue);
      } catch {
        // Keep cached localStorage profile gracefully
      }
    }

    loadProfile();
    return () => {
      active = false;
    };
  }, [displayInfo.name]);

  const p = liveProfile || authService.getStoredUser()?.profile;
  const shownName = p?.full_name || p?.name || displayInfo.name;
  const shownEmail = p?.email || liveEmail;

  const ownerTypeLabel = getOwnerTypeLabel(p?.owner_type);
  const roleSubtitle =
    roleKey === "owner"
      ? ownerTypeLabel !== "—"
        ? `Pemilik Kapal · ${ownerTypeLabel}`
        : "Pemilik Kapal"
      : roleKey === "captain"
        ? p?.license_number
          ? `Nahkoda · ${p.license_number}`
          : "Nahkoda Kapal"
        : [p?.position || displayInfo.shortRole, p?.department]
            .filter(Boolean)
            .join(" · ");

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
      setLiveProfile(res.profile);
      setLiveEmail(res.profile?.email || res.email || `@${displayInfo.username}`);
      toast.success(res.message || "Profil berhasil diperbarui.");
    } catch (err) {
      setProfileError(extractApiError(err, "Gagal menyimpan perubahan profil."));
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setPwdError(null);

    if (!currentPassword) {
      setPwdError("Masukkan kata sandi Anda saat ini.");
      return;
    }
    if (newPassword.length < 8) {
      setPwdError("Kata sandi baru minimal 8 karakter.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdError("Konfirmasi kata sandi baru belum cocok.");
      return;
    }

    setSavingPwd(true);
    try {
      const res = await authService.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success(res.message || "Kata sandi berhasil diperbarui.");
    } catch (err) {
      setPwdError(extractApiError(err, "Gagal mengganti kata sandi."));
    } finally {
      setSavingPwd(false);
    }
  };

  const parsedCustomLockMinutes = parseInt(autoLockCustomMinutes || "0", 10);
  const effectiveAutoLockMinutes =
    autoLockPreset === "custom"
      ? Number.isFinite(parsedCustomLockMinutes)
        ? parsedCustomLockMinutes
        : 0
      : parseInt(autoLockPreset, 10) || 0;

  const handleAutoLockSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAutoLockError(null);

    if (
      autoLockPreset === "custom" &&
      (!Number.isFinite(parsedCustomLockMinutes) ||
        parsedCustomLockMinutes < 1 ||
        parsedCustomLockMinutes > 1440)
    ) {
      setAutoLockError(
        "Masukkan durasi kustom antara 1 hingga 1.440 menit (24 jam).",
      );
      return;
    }

    const minutesToSave =
      autoLockPreset === "custom"
        ? parsedCustomLockMinutes
        : Math.max(0, parseInt(autoLockPreset, 10) || 0);

    setSavingAutoLock(true);
    try {
      await authService.updateProfile({ auto_lock_minutes: minutesToSave });
      toast.success(
        minutesToSave > 0
          ? `Kunci layar otomatis diatur ke ${minutesToSave} menit.`
          : "Kunci layar otomatis dinonaktifkan.",
      );
    } catch (err) {
      setAutoLockError(
        extractApiError(err, "Gagal menyimpan pengaturan kunci layar otomatis."),
      );
    } finally {
      setSavingAutoLock(false);
    }
  };


  return (
    <div className="flex flex-col gap-5">
      {/* Breadcrumb & Header */}
      <div>
        <PageBreadcrumb />
        <h1 className="m-0 text-[22px] sm:text-[24px] font-bold tracking-tight text-ink dark:text-[#e8edf7] leading-tight">
          {activeTab === "settings" ? "Pengaturan Akun" : "Profil Pengguna"}
        </h1>
        <p className="m-0 text-[13px] text-subtext dark:text-[#98a6c0] mt-1">
          {activeTab === "settings"
            ? "Kelola kata sandi dan keamanan kunci layar otomatis akun Anda."
            : "Kelola informasi profil dan data akun Anda."}
        </p>
      </div>

      {/* Two-Column Profile Layout matching DropX Admin */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Avatar Summary Card */}
        <section className="lg:col-span-4 bg-white dark:bg-[#0f1729] border border-[#E5E7EB] dark:border-[#1f2a42] rounded-xl px-6 py-8 shadow-subtle flex flex-col items-center text-center">
          <div className="w-20 h-20 rounded-full bg-[#E0E7FF] dark:bg-indigo-500/20 text-[#4F46E5] dark:text-indigo-300 font-bold text-2xl flex items-center justify-center mb-4">
            {displayInfo.initials}
          </div>
          <h2 className="m-0 text-[17px] font-bold text-ink dark:text-white leading-snug">
            {shownName}
          </h2>
          <p className="m-0 text-[13px] text-subtext dark:text-slate-400 mt-1 break-all">
            {shownEmail && !shownEmail.startsWith("@")
              ? shownEmail
              : `@${displayInfo.username}`}
          </p>
          <p className="m-0 text-[13px] text-[#64748B] dark:text-slate-400 mt-0.5">
            {roleSubtitle}
          </p>
        </section>

        {/* Right Form Card */}
        {activeTab === "profile" ? (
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
                  value={`@${displayInfo.username}`}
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
                      value={p?.license_number || ""}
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
        ) : (
          <div className="lg:col-span-8 flex flex-col gap-5">
            <section className="bg-white dark:bg-[#0f1729] border border-[#E5E7EB] dark:border-[#1f2a42] rounded-xl p-5 sm:p-6 shadow-subtle">
              <div className="mb-4">
                <h3 className="m-0 text-[15px] font-bold text-ink dark:text-white">
                  Kunci Layar Otomatis
                </h3>
                <p className="m-0 mt-1 text-[12.5px] text-subtext dark:text-slate-400">
                  Kunci sesi layar secara otomatis setelah tidak ada aktivitas selama durasi yang dipilih (tersimpan di server untuk semua perangkat Anda).
                </p>
              </div>

              <form onSubmit={handleAutoLockSubmit} className="space-y-4">
                <AlertBanner
                  variant="error"
                  message={autoLockError || ""}
                  onDismiss={() => setAutoLockError(null)}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                  <SelectField
                    id="page-settings-autolock-preset"
                    label="Batas Waktu Menganggur"
                    value={autoLockPreset}
                    disabled={savingAutoLock}
                    onChange={(e) => {
                      setAutoLockError(null);
                      setAutoLockPreset(e.target.value);
                    }}
                    options={[
                      { value: "0", label: "Nonaktif (hanya kunci manual)" },
                      { value: "1", label: "1 menit" },
                      { value: "5", label: "5 menit" },
                      { value: "10", label: "10 menit" },
                      { value: "15", label: "15 menit" },
                      { value: "30", label: "30 menit" },
                      { value: "60", label: "60 menit (1 jam)" },
                      { value: "custom", label: "Atur menit kustom..." },
                    ]}
                  />

                  {autoLockPreset === "custom" && (
                    <TextField
                      id="page-settings-autolock-custom"
                      type="number"
                      formatThousand={false}
                      min={1}
                      max={1440}
                      label="Durasi Kustom (Menit)"
                      disabled={savingAutoLock}
                      value={autoLockCustomMinutes}
                      onChange={(e) => {
                        setAutoLockError(null);
                        setAutoLockCustomMinutes(e.target.value);
                      }}
                      placeholder="Contoh: 12"
                      hint="Rentang 1 hingga 1.440 menit (24 jam)."
                    />
                  )}
                </div>

                <div className="p-3 rounded-lg surface-inset border border-fco-border-subtle dark:border-fco-border-dark flex items-center gap-2.5 text-xs text-soft">
                  <Clock
                    size={15}
                    className="text-[#4F46E5] dark:text-indigo-400 shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    {effectiveAutoLockMinutes > 0 ? (
                      <>
                        Layar akan terkunci otomatis setelah{" "}
                        <strong className="text-strong tabular-nums">
                          {effectiveAutoLockMinutes} menit
                        </strong>{" "}
                        tanpa aktivitas.
                      </>
                    ) : (
                      "Kunci layar otomatis sedang nonaktif. Anda masih bisa mengunci secara manual dari menu profil."
                    )}
                  </span>
                </div>

                <div className="flex justify-start pt-1">
                  <button
                    type="submit"
                    disabled={savingAutoLock}
                    aria-busy={savingAutoLock || undefined}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border-0 bg-[#4F46E5] hover:bg-[#4338CA] disabled:opacity-60 text-[13px] font-semibold text-white cursor-pointer transition-colors shadow-subtle"
                  >
                    <LoadingButtonContent
                      loading={savingAutoLock}
                      spinnerSize={15}
                    >
                      <span>Simpan Pengaturan</span>
                    </LoadingButtonContent>
                  </button>
                </div>
              </form>
            </section>

            <section className="bg-white dark:bg-[#0f1729] border border-[#E5E7EB] dark:border-[#1f2a42] rounded-xl p-5 sm:p-6 shadow-subtle">
              <h3 className="m-0 text-[15px] font-bold text-ink dark:text-white mb-4">
                Ganti Kata Sandi
              </h3>

              <form onSubmit={handlePasswordSubmit} className="space-y-4">
                <AlertBanner
                  variant="error"
                  message={pwdError || ""}
                  onDismiss={() => setPwdError(null)}
                />

                <TextField
                  id="page-settings-current-password"
                  type="password"
                  label="Kata Sandi Saat Ini"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Masukkan kata sandi lama"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <TextField
                    id="page-settings-new-password"
                    type="password"
                    label="Kata Sandi Baru"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimal 8 karakter"
                  />
                  <TextField
                    id="page-settings-confirm-password"
                    type="password"
                    label="Konfirmasi Kata Sandi"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Ulangi kata sandi baru"
                  />
                </div>

                <div className="flex justify-start pt-1">
                  <button
                    type="submit"
                    disabled={savingPwd}
                    aria-busy={savingPwd || undefined}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border-0 bg-[#4F46E5] hover:bg-[#4338CA] disabled:opacity-60 text-[13px] font-semibold text-white cursor-pointer transition-colors shadow-subtle"
                  >
                    <LoadingButtonContent
                      loading={savingPwd}
                      spinnerSize={15}
                    >
                      <span>Simpan Kata Sandi</span>
                    </LoadingButtonContent>
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
