import { useSearchParams } from "react-router-dom";
import { PageBreadcrumb } from "../../components/layout";
import { RoleAvatar, type RoleAvatarKey } from "../../components/ui";
import { OwnersManagementPage } from "../rbac/owners/OwnersManagementPage";
import { CaptainsManagementPage } from "../rbac/captains/CaptainsManagementPage";
import { AdminUsersTab } from "./roles-menus/AdminUsersTab";

type UserTab = "superadmin" | "admin" | "regulator" | "owners" | "captains";

const tabs: {
  key: UserTab;
  label: string;
  avatarRole: RoleAvatarKey;
}[] = [
  { key: "superadmin", label: "Super Admin", avatarRole: "superadmin" },
  { key: "admin", label: "Staf Lapangan", avatarRole: "admin" },
  { key: "regulator", label: "Regulator", avatarRole: "regulator" },
  { key: "owners", label: "Pemilik Kapal", avatarRole: "owner" },
  { key: "captains", label: "Nahkoda", avatarRole: "captain" },
];

function resolveUserTab(rawTab: string | null): UserTab {
  if (rawTab === "staff") return "admin";
  if (rawTab && tabs.some((t) => t.key === rawTab)) {
    return rawTab as UserTab;
  }
  return "superadmin";
}

export function UsersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = resolveUserTab(searchParams.get("tab"));

  const handleTabChange = (nextTab: UserTab) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set("tab", nextTab);
        return next;
      },
      { replace: true },
    );
  };

  return (
    <div>
      <div className="mb-6">
        <PageBreadcrumb />
        <h1 className="m-0 text-2xl sm:text-3xl font-extrabold tracking-tight text-strong">
          Manajemen Pengguna
        </h1>
        <p className="m-0 text-sm text-soft mt-1">
          Lihat dan kelola daftar akun pengguna pada masing-masing peran: Super
          Admin, Staf Lapangan, Regulator, Pemilik Kapal, dan Nahkoda.
        </p>

        <div className="border-b border-fco-border dark:border-fco-border-dark mt-6">
          <nav
            className="-mb-px flex gap-5 overflow-x-auto"
            role="tablist"
            aria-label="Manajemen Pengguna per Peran"
          >
            {tabs.map((t) => {
              const active = tab === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleTabChange(t.key)}
                  className={`group inline-flex items-center gap-2 py-3 px-1 border-b-2 font-semibold text-sm transition-all cursor-pointer bg-transparent border-t-0 border-x-0 ${
                    active
                      ? "border-b-fco-blue text-fco-blue"
                      : "border-b-transparent text-soft hover:text-strong hover:border-b-fco-border dark:hover:border-b-fco-border-dark"
                  }`}
                >
                  <RoleAvatar role={t.avatarRole} size="xs" decorative />
                  <span className="whitespace-nowrap">{t.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {tab === "superadmin" && (
        <AdminUsersTab key="superadmin" roleFilter="superadmin" />
      )}
      {tab === "admin" && <AdminUsersTab key="admin" roleFilter="admin" />}
      {tab === "regulator" && (
        <AdminUsersTab key="regulator" roleFilter="regulator" />
      )}
      {tab === "owners" && <OwnersManagementPage hideHeader />}
      {tab === "captains" && <CaptainsManagementPage hideHeader />}
    </div>
  );
}
