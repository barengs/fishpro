import { useMemo, useSyncExternalStore } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Brain, FileCheck, LayoutDashboard, Link2, Scale } from "lucide-react";
import {
  RoleShellLayout,
  filterPermittedNavGroups,
  type QuickSearchItem,
  SidebarNavGroups,
  type SidebarNavGroup,
  createAccountNavGroup,
  createAccountSearchItems,
} from "../../../components/layout";
import { RoleAvatar } from "../../../components/ui";
import { authService, getUserDisplayInfo } from "../../../services/auth";
import { useToast } from "../../../components/toast";

const regulatorSearchItems: QuickSearchItem[] = [
  {
    label: "Beranda",
    to: "/regulator",
    category: "Ringkasan",
    icon: LayoutDashboard,
    keywords: ["ringkasan", "beranda", "overview", "statistik"],
  },
  {
    label: "Audit Kuota",
    to: "/regulator/audit",
    category: "Pengawasan",
    icon: FileCheck,
    keywords: [
      "audit",
      "kuota",
      "kepatuhan",
      "kapal",
      "sisa kuota",
      "monitoring",
    ],
  },
  {
    label: "Prediksi Kuota AI",
    to: "/regulator/predict-quota",
    category: "AI & Analitik",
    icon: Brain,
    keywords: ["prediksi", "ai", "lstm", "nsga", "rekomendasi", "optimasi"],
  },
  {
    label: "Timbangan IoT",
    to: "/regulator/scales",
    category: "Operasional Dermaga",
    icon: Scale,
    keywords: [
      "timbangan",
      "iot",
      "dermaga",
      "pelabuhan",
      "smart scale",
      "sensor",
    ],
  },
  {
    label: "Verifikasi Blockchain",
    to: "/regulator/verify",
    category: "Audit & Keamanan",
    icon: Link2,
    keywords: [
      "blockchain",
      "verifikasi",
      "validasi",
      "hash",
      "sha256",
      "ledger",
    ],
  },
  ...createAccountSearchItems("/regulator"),
];

const regulatorNavGroups: SidebarNavGroup[] = [
  {
    title: "Pengawasan",
    items: [
      {
        label: "Beranda",
        to: "/regulator",
        end: true,
        Icon: LayoutDashboard,
        prefetch: () => import("../RegulatorDashboard"),
      },
      {
        label: "Audit Kuota",
        to: "/regulator/audit",
        end: true,
        Icon: FileCheck,
        prefetch: () => import("../QuotaAuditPage"),
      },
      {
        label: "Prediksi Kuota AI",
        to: "/regulator/predict-quota",
        Icon: Brain,
        prefetch: () => import("../PredictQuotaPage"),
      },
      {
        label: "Timbangan IoT",
        to: "/regulator/scales",
        Icon: Scale,
        prefetch: () => import("../../rbac/scales/IotScalesPage"),
      },
      {
        label: "Verifikasi Blockchain",
        to: "/regulator/verify",
        Icon: Link2,
        prefetch: () => import("../VerifyBlockchainPage"),
      },
    ],
  },
  createAccountNavGroup("/regulator"),
];

export function RegulatorSidebarNav({
  onNavigate,
}: {
  onNavigate?: () => void;
}) {
  const userSnapshot = useSyncExternalStore(
    authService.subscribeUserChange,
    () => authService.getUserMenusSnapshot(),
    () => "",
  );
  const visibleGroups = useMemo(() => {
    void userSnapshot;
    return filterPermittedNavGroups(
      regulatorNavGroups,
      (path) => authService.hasMenuPermission(path),
      authService.isSuperAdmin(),
    );
  }, [userSnapshot]);

  return (
    <SidebarNavGroups
      groups={visibleGroups}
      ariaLabel="Navigasi Regulator"
      onNavigate={onNavigate}
    />
  );
}

export const SidebarBody = RegulatorSidebarNav;
export const RegulatorSidebar = RegulatorSidebarNav;

export function RegulatorLayout() {
  const navigate = useNavigate();
  const toast = useToast();
  const userInfo = getUserDisplayInfo();
  const userSnapshot = useSyncExternalStore(
    authService.subscribeUserChange,
    () => authService.getUserMenusSnapshot(),
    () => "",
  );
  const visibleSearchItems = useMemo(() => {
    void userSnapshot;
    return regulatorSearchItems.filter(
      (item) =>
        item.to.startsWith("/regulator/profile") ||
        authService.hasMenuPermission(item.to),
    );
  }, [userSnapshot]);

  if (!authService.isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }

  const userRole = authService.getUserRole();

  if (userRole === "owner") {
    return <Navigate to="/owner" replace />;
  }
  if (userRole === "captain") {
    return <Navigate to="/captain" replace />;
  }

  const handleLogout = async () => {
    await authService.logout();
    toast.success("Anda sudah keluar dari akun.");
    navigate("/login", { replace: true });
  };

  return (
    <RoleShellLayout
      homePath="/regulator"
      brandSublabel="Pengawasan"
      sidebarAriaLabel="Menu Navigasi Regulator"
      storageKey="fco-regulator-sidebar-open"
      searchItems={visibleSearchItems}
      searchPlaceholder="Cari audit / menu... (Ctrl+K)"
      renderNav={(onNavigate) => <RegulatorSidebarNav onNavigate={onNavigate} />}
      desktopBottomSlot={
        <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#F9FAFB] dark:bg-slate-800/60 border border-[#E5E7EB] dark:border-slate-700">
          <div className="flex items-center gap-2 min-w-0">
            <RoleAvatar
              role={userInfo.rawRole || "regulator"}
              avatarUrl={userInfo.avatarUrl}
              name={userInfo.name}
              size="sm"
              decorative
            />
            <div className="min-w-0">
              <p className="text-[10px] font-medium text-subtext leading-none">
                Otoritas
              </p>
              <p className="text-[12px] font-semibold text-ink dark:text-white truncate mt-0.5">
                Pengawasan KKP
              </p>
            </div>
          </div>
          <span className="text-[9.5px] font-mono text-subtext px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 shrink-0">
            v1.0.0
          </span>
        </div>
      }
      userInfo={{
        initials: userInfo.initials,
        name: userInfo.name,
        role: userInfo.roleLabel,
        email: userInfo.email,
        rawRole: userInfo.rawRole,
        avatarUrl: userInfo.avatarUrl,
      }}
      avatarBg="#0284C7"
      footerLeft="FishPro Pengawasan"
      footerRight="Otoritas Audit & Kuota KKP"
      onLogout={handleLogout}
    />
  );
}
