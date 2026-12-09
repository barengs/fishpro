import { useMemo } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Brain, FileCheck, LayoutDashboard, Link2, Scale } from "lucide-react";
import {
  RoleShellLayout,
  type QuickSearchItem,
  SidebarNavGroups,
  type SidebarNavGroup,
  createAccountNavGroup,
  createAccountSearchItems,
} from "../../../components/layout";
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
        alwaysVisible: true,
        prefetch: () => import("../RegulatorDashboard"),
      },
      {
        label: "Audit Kuota",
        to: "/regulator/audit",
        end: true,
        Icon: FileCheck,
        alwaysVisible: true,
        prefetch: () => import("../QuotaAuditPage"),
      },
      {
        label: "Prediksi Kuota AI",
        to: "/regulator/predict-quota",
        Icon: Brain,
        alwaysVisible: true,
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
        alwaysVisible: true,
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
  const visibleGroups = useMemo(
    () =>
      regulatorNavGroups
        .map((group) => ({
          ...group,
          items: group.items.filter(
            (item) =>
              item.alwaysVisible || authService.hasMenuPermission(item.to),
          ),
        }))
        .filter((group) => group.items.length > 0),
    [],
  );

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
  const visibleSearchItems = useMemo(
    () =>
      regulatorSearchItems.filter(
        (item) =>
          item.to !== "/regulator/scales" || authService.hasMenuPermission(item.to),
      ),
    [],
  );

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
        <div className="flex items-center justify-between p-2 rounded-lg bg-[#F9FAFB] dark:bg-slate-800/60 border border-[#E5E7EB] dark:border-slate-700">
          <div className="min-w-0">
            <p className="text-[10px] font-medium text-subtext leading-none">
              Otoritas
            </p>
            <p className="text-[12px] font-semibold text-ink dark:text-white truncate mt-0.5">
              Pengawasan KKP
            </p>
          </div>
          <span className="text-[9.5px] font-mono text-subtext px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700">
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
      }}
      avatarBg="#0284C7"
      footerLeft="FishPro Pengawasan"
      footerRight="Otoritas Audit & Kuota KKP"
      onLogout={handleLogout}
    />
  );
}
