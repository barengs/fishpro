import { useSyncExternalStore, type ReactNode } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { LogOut, ShieldAlert, User } from "lucide-react";
import { findFirstPermittedRoute } from "../../pages/rbac/rbacRegistry";
import { authService } from "../../services/auth";

interface PortalHomeGuardProps {
  portalHome: string;
  fallbackRoutes: readonly string[];
  children: ReactNode;
}

/**
 * Guards each role portal's index route (/staff, /regulator, /owner, /captain):
 * - Allows Super Admin unconditionally.
 * - Renders dashboard when the role is permitted to access portalHome.
 * - Redirects to the first permitted sub-route if dashboard itself wasn't granted.
 * - Renders an empty-access state (never an infinite redirect loop) when Super Admin
 *   has not assigned any menu to the role yet.
 */
export function PortalHomeGuard({
  portalHome,
  fallbackRoutes,
  children,
}: PortalHomeGuardProps) {
  const navigate = useNavigate();
  useSyncExternalStore(
    authService.subscribeUserChange,
    () => authService.getUserMenusSnapshot(),
    () => "",
  );

  const isSuperAdmin = authService.isSuperAdmin();
  if (isSuperAdmin || authService.hasMenuPermission(portalHome)) {
    return <>{children}</>;
  }

  const firstAllowed = findFirstPermittedRoute(
    fallbackRoutes,
    authService.getUserMenus(),
    false,
  );
  if (firstAllowed) {
    return <Navigate to={firstAllowed} replace />;
  }

  const handleLogout = async () => {
    await authService.logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-4">
      <div className="max-w-md w-full rounded-2xl surface-card border border-fco-border dark:border-fco-border-dark p-6 sm:p-8 text-center shadow-sm">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 flex items-center justify-center mb-4">
          <ShieldAlert size={28} aria-hidden="true" />
        </div>
        <h1 className="m-0 text-xl font-extrabold text-strong">
          Hak Akses Menu Belum Diatur
        </h1>
        <p className="m-0 mt-2 text-sm text-soft leading-relaxed">
          Peran akun Anda saat ini belum memiliki menu yang dibuka oleh{" "}
          <strong className="text-strong">Super Admin</strong>. Silakan hubungi
          Super Admin untuk menetapkan menu yang boleh Anda akses pada bagian{" "}
          <em>Peran & Hak Akses</em>.
        </p>

        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-2.5">
          <Link
            to={`${portalHome}/profile`}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-fco-border dark:border-fco-border-dark surface-page text-sm font-semibold text-strong no-underline hover:border-fco-blue/50 transition-colors"
          >
            <User size={16} aria-hidden="true" />
            <span>Buka Profil Saya</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border-0 bg-fco-blue hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer transition-colors"
          >
            <LogOut size={16} aria-hidden="true" />
            <span>Keluar Akun</span>
          </button>
        </div>
      </div>
    </div>
  );
}
