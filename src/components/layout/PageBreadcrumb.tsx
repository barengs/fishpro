import { Link, useLocation } from "react-router-dom";
import { ChevronRight, Home } from "lucide-react";

interface BreadcrumbMeta {
  homePath: string;
  segments: string[];
}

const ROLE_HOME_PATHS: Record<string, string> = {
  admin: "/admin",
  staff: "/staff",
  regulator: "/regulator",
  owner: "/owner",
  captain: "/captain",
};

const ROUTE_SEGMENTS: Record<string, string[]> = {
  // Owner
  "/owner/fleet": ["Menu Utama", "Armada Kapal"],
  "/owner/captains": ["Menu Utama", "Nahkoda"],
  "/owner/catches": ["Menu Utama", "Laporan Tangkapan"],

  // Captain
  "/captain/catches": ["Menu Utama", "Riwayat Tangkapan"],
  "/captain/ship": ["Menu Utama", "Kapal Saya"],

  // Regulator
  "/regulator/audit": ["Pengawasan", "Audit Kuota"],
  "/regulator/predict-quota": ["Pengawasan", "Prediksi Kuota AI"],
  "/regulator/scales": ["Pengawasan", "Timbangan IoT"],
  "/regulator/verify": ["Pengawasan", "Verifikasi Blockchain"],

  // Staff
  "/staff/scales": ["Operasional Lapangan", "Timbangan IoT"],
  "/staff/catches": ["Operasional Lapangan", "Laporan Tangkapan"],
  "/staff/ships": ["Administrasi Armada", "Kapal"],
  "/staff/owners": ["Administrasi Armada", "Pemilik Kapal"],
  "/staff/captains": ["Administrasi Armada", "Nahkoda"],
  "/staff/species": ["Katalog & Wilayah", "Spesies Ikan"],
  "/staff/areas": ["Katalog & Wilayah", "Wilayah (WPP)"],

  // Admin / SuperAdmin
  "/admin/ships": ["Pelayanan Armada", "Kapal"],
  "/admin/owners": ["Pelayanan Armada", "Pemilik Kapal"],
  "/admin/captains": ["Pelayanan Armada", "Nahkoda"],
  "/admin/scales": ["Operasional & Penimbangan", "Timbangan IoT"],
  "/admin/catches": ["Operasional & Penimbangan", "Laporan Tangkapan"],
  "/admin/species": ["Operasional & Penimbangan", "Spesies Ikan"],
  "/admin/areas": ["Operasional & Penimbangan", "Wilayah (WPP)"],
  "/admin/quota": ["Tata Kelola Sistem", "Kuota & PNBP"],
  "/admin/blockchain": ["Tata Kelola Sistem", "Blockchain"],
  "/admin/iot-devices": ["Tata Kelola Sistem", "Perangkat IoT"],
  "/admin/users": ["Tata Kelola Sistem", "Manajemen Pengguna"],
  "/admin/roles": ["Tata Kelola Sistem", "Peran & Hak Akses"],
};

const TAB_LABELS: Record<string, { defaultTab: string; labels: Record<string, string> }> = {
  profile: {
    defaultTab: "profile",
    labels: {
      profile: "Profil",
      settings: "Ganti Kata Sandi",
    },
  },
  species: {
    defaultTab: "species",
    labels: {
      species: "Katalog Spesies",
      individual: "Sampel Ikan Individu",
    },
  },
  quota: {
    defaultTab: "quota",
    labels: {
      quota: "Kuota Kapal",
      tariff: "Tarif PNBP",
      predictions: "Prediksi AI (4 Model)",
    },
  },
  users: {
    defaultTab: "superadmin",
    labels: {
      superadmin: "Super Admin",
      admin: "Staf Lapangan",
      staff: "Staf Lapangan",
      regulator: "Regulator",
      owners: "Pemilik Kapal",
      captains: "Nahkoda",
    },
  },
  roles: {
    defaultTab: "roles",
    labels: {
      roles: "Peran Pengguna",
      menus: "Menu Navigasi",
      "role-menus": "Hak Akses Menu",
      "admin-users": "Akun Petugas",
    },
  },
};

function resolveBreadcrumbMeta(
  pathname: string,
  search: string,
  fallbackTitle?: string,
): BreadcrumbMeta {
  const cleanPath = pathname.replace(/\/+$/, "") || "/";
  const parts = cleanPath.split("/").filter(Boolean);
  const rolePrefix = parts[0] || "";
  const homePath = ROLE_HOME_PATHS[rolePrefix] || "/";
  const leafRoute = parts[1] || "";

  if (leafRoute === "profile") {
    const tabParam = new URLSearchParams(search).get("tab") || "profile";
    const profileLabel = TAB_LABELS.profile.labels[tabParam] || "Profil";
    return {
      homePath,
      segments: ["Akun", profileLabel],
    };
  }

  const baseSegments = ROUTE_SEGMENTS[cleanPath];
  if (baseSegments) {
    const tabConfig = TAB_LABELS[leafRoute];
    if (tabConfig) {
      const tabParam = new URLSearchParams(search).get("tab") || tabConfig.defaultTab;
      const tabLabel =
        tabConfig.labels[tabParam] || tabConfig.labels[tabConfig.defaultTab];
      return {
        homePath,
        segments: tabLabel ? [...baseSegments, tabLabel] : baseSegments,
      };
    }
    return {
      homePath,
      segments: baseSegments,
    };
  }

  if (fallbackTitle) {
    return {
      homePath,
      segments: [fallbackTitle],
    };
  }

  return {
    homePath,
    segments: ["Dashboard"],
  };
}

interface PageBreadcrumbProps {
  items?: string[];
  homePath?: string;
  fallbackTitle?: string;
  className?: string;
}

/**
 * Shared DropX-styled page breadcrumb trail (`Home > Section > Page`)
 * automatically derived from the active route or overridden via `items`.
 */
export function PageBreadcrumb({
  items,
  homePath: customHomePath,
  fallbackTitle,
  className = "mb-1.5",
}: PageBreadcrumbProps) {
  const { pathname, search } = useLocation();
  const resolved = resolveBreadcrumbMeta(pathname, search, fallbackTitle);
  const finalHome = customHomePath || resolved.homePath;
  const finalSegments = items && items.length > 0 ? items : resolved.segments;

  return (
    <nav
      aria-label="Breadcrumb"
      className={`flex flex-wrap items-center gap-1.5 text-[12.5px] font-medium text-subtext dark:text-[#98a6c0] ${className}`}
    >
      <Link
        to={finalHome}
        aria-label="Kembali ke Beranda"
        className="inline-flex items-center text-subtext dark:text-[#98a6c0] hover:text-[#2563eb] dark:hover:text-[#5b94ff] transition-colors no-underline"
      >
        <Home size={13} aria-hidden="true" />
      </Link>

      {finalSegments.map((seg, idx) => {
        const isLast = idx === finalSegments.length - 1;
        return (
          <span key={`${seg}-${idx}`} className="inline-flex items-center gap-1.5">
            <ChevronRight
              size={13}
              className="text-slate-400 shrink-0"
              aria-hidden="true"
            />
            <span
              className={
                isLast ? "text-ink dark:text-[#e8edf7] font-semibold" : ""
              }
            >
              {seg}
            </span>
          </span>
        );
      })}
    </nav>
  );
}
