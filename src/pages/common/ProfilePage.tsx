import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { PageBreadcrumb } from "../../components/layout";
import { RoleAvatar } from "../../components/ui";
import {
  authService,
  getUserDisplayInfo,
  type UserProfile,
} from "../../services/auth";
import { AutoLockSettingsCard } from "./components/AutoLockSettingsCard";
import { ChangePasswordCard } from "./components/ChangePasswordCard";
import { ProfileDetailsCard } from "./components/ProfileDetailsCard";
import { getOwnerTypeLabel, type ProfileTab } from "./profileHelpers";

/**
 * Full-page Profile & Account Settings view supporting all FishPro roles.
 * Synchronizes active tab (`profile` | `settings`) via `?tab=` query param.
 */
export function ProfilePage() {
  const [searchParams] = useSearchParams();

  const currentTabParam = searchParams.get("tab") as ProfileTab | null;
  const activeTab: ProfileTab =
    currentTabParam === "settings" ? "settings" : "profile";

  const displayInfo = getUserDisplayInfo();
  const roleKey = displayInfo.rawRole;

  const [liveProfile, setLiveProfile] = useState<UserProfile | undefined>(
    () => authService.getStoredUser()?.profile,
  );
  const [liveEmail, setLiveEmail] = useState<string>(displayInfo.email);
  const [liveAutoLockMinutes, setLiveAutoLockMinutes] = useState<number>(() =>
    authService.getAutoLockMinutes(),
  );
  const [profileLoadVersion, setProfileLoadVersion] = useState(0);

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
        const serverAutoLock =
          p?.auto_lock_minutes ?? res.auto_lock_minutes ?? 0;
        setLiveAutoLockMinutes(serverAutoLock);
        setProfileLoadVersion((v) => v + 1);
      } catch {
        // Keep cached localStorage profile gracefully
      }
    }

    loadProfile();
    return () => {
      active = false;
    };
  }, []);

  const p = liveProfile || authService.getStoredUser()?.profile;
  const shownName = p?.full_name || p?.name || displayInfo.name;
  const shownEmail = p?.email || liveEmail;
  const shownAvatarUrl = p?.avatar_url || p?.avatar || displayInfo.avatarUrl;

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

  const handleProfileUpdated = (
    nextProfile: UserProfile,
    nextEmail: string,
  ) => {
    setLiveProfile(nextProfile);
    setLiveEmail(nextEmail);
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
          <RoleAvatar
            role={roleKey}
            avatarUrl={shownAvatarUrl}
            name={shownName}
            size="xl"
            className="mb-4 shadow-subtle"
          />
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
          <ProfileDetailsCard
            key={profileLoadVersion}
            profile={p}
            email={liveEmail}
            roleKey={roleKey}
            username={displayInfo.username}
            displayName={displayInfo.name}
            onProfileUpdated={handleProfileUpdated}
          />
        ) : (
          <div className="lg:col-span-8 flex flex-col gap-5">
            <AutoLockSettingsCard
              key={profileLoadVersion}
              autoLockMinutes={liveAutoLockMinutes}
              onAutoLockUpdated={setLiveAutoLockMinutes}
            />
            <ChangePasswordCard />
          </div>
        )}
      </div>
    </div>
  );
}
