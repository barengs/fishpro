import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ChevronRight, Eye, SlidersHorizontal } from "lucide-react";
import {
  AlertBanner,
  DataTable,
  RoleBadge,
  type Column,
} from "../../../components/ui";
import { PageToolbar } from "../../../components/layout";
import {
  buildEffectiveRoleAccessProfiles,
  doesRoleNameMatch,
  type RoleEffectiveAccessProfile,
} from "../../rbac/rbacRegistry";
import {
  menusService,
  roleMenusService,
  rolesService,
  type Menu,
  type Role,
  type RoleMenu,
} from "../../../services/admin";
import { RoleAccessEditorWorkspace } from "./RoleAccessEditorWorkspace";

export function RoleMenusTab() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [roleMenus, setRoleMenus] = useState<RoleMenu[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [menus, setMenus] = useState<Menu[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const selectedRoleParam = searchParams.get("role")?.trim() || "";

  const fetchData = async () => {
    setErrorMsg(null);
    try {
      const [rmData, rData, mData] = await Promise.all([
        roleMenusService.getAll(),
        rolesService.getAll(),
        menusService.getAll(),
      ]);
      setRoleMenus(rmData);
      setRoles(rData);
      setMenus(mData);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal memuat data hak akses peran",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let ignore = false;
    async function loadInitial() {
      try {
        const [rmData, rData, mData] = await Promise.all([
          roleMenusService.getAll(),
          rolesService.getAll(),
          menusService.getAll(),
        ]);
        if (!ignore) {
          setRoleMenus(rmData);
          setRoles(rData);
          setMenus(mData);
        }
      } catch (err: unknown) {
        if (!ignore) {
          setErrorMsg(
            err instanceof Error
              ? err.message
              : "Gagal memuat data hak akses peran",
          );
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    loadInitial();
    return () => {
      ignore = true;
    };
  }, []);

  const roleProfiles = useMemo(
    () => buildEffectiveRoleAccessProfiles({ roles, menus, roleMenus }),
    [roles, menus, roleMenus],
  );

  const selectedProfile = useMemo(() => {
    if (!selectedRoleParam) return null;
    return (
      roleProfiles.find((p) =>
        doesRoleNameMatch(p.roleName, selectedRoleParam),
      ) || null
    );
  }, [roleProfiles, selectedRoleParam]);

  const filteredRoles = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return roleProfiles;
    return roleProfiles.filter(
      (p) =>
        p.roleName.toLowerCase().includes(q) ||
        p.roleLabel.toLowerCase().includes(q) ||
        p.summaryModeLabel.toLowerCase().includes(q) ||
        p.entries.some(
          (e) =>
            e.menuName.toLowerCase().includes(q) ||
            (e.moduleKey || "").toLowerCase().includes(q),
        ),
    );
  }, [roleProfiles, search]);

  const openRoleEditor = (roleName: string) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set("role", roleName);
        return next;
      },
      { replace: false },
    );
  };

  const closeRoleEditor = () => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete("role");
        return next;
      },
      { replace: true },
    );
  };

  const handleSaved = async (message: string) => {
    setToastMsg(message);
    setTimeout(() => setToastMsg(null), 3500);
    await fetchData();
  };

  const roleCols: Column<RoleEffectiveAccessProfile>[] = [
    {
      key: "role",
      header: "Peran",
      flex: 1.8,
      minWidth: 165,
      render: (p) => {
        const isSuperAdmin = p.canonicalRole === "superadmin";
        const activeCount = p.entries.filter((e) => e.canView).length;
        return (
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <RoleBadge
                role={p.roleName}
                label={p.roleLabel}
                size="sm"
                variant="subtle"
              />
              {p.roleLabel.toLowerCase() !== p.roleName.toLowerCase() && (
                <code className="text-[11px] font-mono text-soft">
                  {p.roleName}
                </code>
              )}
            </div>
            <div className="sm:hidden mt-1.5 text-xs text-soft">
              {isSuperAdmin
                ? `Kendali Penuh Sistem · ${activeCount} akses`
                : activeCount > 0
                  ? `${activeCount} menu aktif`
                  : "Kosong (0 menu)"}
            </div>
          </div>
        );
      },
    },
    {
      key: "mode",
      header: "Status & Mode Akses",
      flex: 1.6,
      minWidth: 165,
      hideOnMobile: true,
      render: (p) => {
        const isSuperAdmin = p.canonicalRole === "superadmin";
        const activeCount = p.entries.filter((e) => e.canView).length;

        const badgeCls = isSuperAdmin
          ? "bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-500/20"
          : activeCount > 0
            ? "bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/20"
            : "bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20";

        return (
          <div className="space-y-1">
            <span
              className={`inline-block text-[11px] leading-4 font-semibold px-2 py-0.5 rounded whitespace-nowrap ${badgeCls}`}
            >
              {p.summaryModeLabel}
            </span>
          </div>
        );
      },
    },
    {
      key: "menus",
      header: "Menu yang Dapat Diakses",
      flex: 3,
      minWidth: 230,
      hideOnMobile: true,
      render: (p) => {
        const isSuperAdmin = p.canonicalRole === "superadmin";
        const activeEntries = p.entries.filter((e) => e.canView);

        if (isSuperAdmin) {
          return (
            <span className="text-xs text-soft">
              Seluruh {activeEntries.length} halaman tata kelola &amp; modul
              operasional (otomatis oleh sistem)
            </span>
          );
        }

        if (activeEntries.length === 0) {
          return (
            <span className="text-xs text-soft italic">
              Belum ada menu yang dibuka — klik baris untuk mengatur
            </span>
          );
        }

        const previewSlice = activeEntries.slice(0, 3);
        const remaining = activeEntries.length - previewSlice.length;

        return (
          <div className="flex items-center gap-1.5 flex-wrap">
            {previewSlice.map((entry) => (
              <span
                key={entry.key}
                className="text-[11px] leading-4 font-medium px-2 py-0.5 rounded surface-inset border border-fco-border dark:border-fco-border-dark text-strong whitespace-nowrap"
              >
                {entry.menuName}
              </span>
            ))}
            {remaining > 0 && (
              <span className="text-[11px] font-semibold text-fco-blue whitespace-nowrap">
                +{remaining} lainnya
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: "aksi",
      header: "Aksi",
      minWidth: 145,
      align: "right",
      render: (p) => {
        const isSuperAdmin = p.canonicalRole === "superadmin";
        return (
          <div
            className="flex justify-end"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => openRoleEditor(p.roleName)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                isSuperAdmin
                  ? "border-purple-300 dark:border-purple-500/30 bg-purple-50 dark:bg-purple-500/10 text-purple-700 dark:text-purple-300 hover:bg-purple-100/80 dark:hover:bg-purple-500/20"
                  : "border-fco-border dark:border-slate-700 surface-card hover:border-fco-blue text-strong hover:text-fco-blue"
              }`}
            >
              {isSuperAdmin ? (
                <Eye size={13} aria-hidden="true" />
              ) : (
                <SlidersHorizontal size={13} aria-hidden="true" />
              )}
              <span>{isSuperAdmin ? "Lihat Sistem" : "Atur Akses"}</span>
              <ChevronRight size={13} aria-hidden="true" />
            </button>
          </div>
        );
      },
    },
  ];

  if (selectedProfile) {
    return (
      <div>
        <AlertBanner
          variant="success"
          message={toastMsg || ""}
          onDismiss={() => setToastMsg(null)}
        />
        <AlertBanner
          variant="error"
          message={errorMsg || ""}
          onDismiss={() => setErrorMsg(null)}
        />
        <RoleAccessEditorWorkspace
          key={`${selectedProfile.roleName}-${menus.length}-${roleMenus.length}`}
          profile={selectedProfile}
          menus={menus}
          roleMenus={roleMenus}
          onBack={closeRoleEditor}
          onSaved={handleSaved}
          onCatalogUpdated={fetchData}
        />
      </div>
    );
  }

  return (
    <div>
      <PageToolbar
        searchPlaceholder="Cari peran (admin, regulator, owner, nahkoda)..."
        searchValue={search}
        onSearchChange={setSearch}
      />

      <AlertBanner
        variant="success"
        message={toastMsg || ""}
        onDismiss={() => setToastMsg(null)}
      />
      <AlertBanner
        variant="error"
        message={errorMsg || ""}
        onDismiss={() => setErrorMsg(null)}
      />

      <DataTable
        columns={roleCols}
        rows={filteredRoles}
        rowKey={(p) => p.roleName}
        loading={loading}
        pagination={false}
        onRowClick={(p) => openRoleEditor(p.roleName)}
        emptyText="Belum ada peran pengguna yang terdaftar."
      />
    </div>
  );
}
