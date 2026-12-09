import { createContext, useContext, useSyncExternalStore } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { authService } from "../../services/auth";
import { isReducedMotionPreferred } from "../../utils/lenis";
import { LockScreenOverlay } from "./LockScreenOverlay";
import { useAutoLockWatcher } from "./useAutoLockWatcher";

const LockOverlayContext = createContext(false);

interface ProtectedRouteProps {
  allowedRoles?: string[];
  requireMenuPermission?: boolean;
  children?: React.ReactNode;
}

/**
 * ProtectedRoute:
 * Melindungi rute privat agar hanya dapat diakses saat sesi aktif.
 * Jika sesi tidak valid, alihkan ke /login dengan replace: true.
 * Jika peran atau izin menu RBAC tidak sesuai, alihkan ke dashboard perannya sendiri.
 * Jika layar sedang dikunci, dashboard tetap dirender buram dengan transisi halus
 * di belakang overlay LockScreen.
 */
export function ProtectedRoute({
  allowedRoles,
  requireMenuPermission = false,
  children,
}: ProtectedRouteProps) {
  const isInsideLockOverlay = useContext(LockOverlayContext);
  const location = useLocation();
  const isAuthenticated = authService.isAuthenticated();
  useSyncExternalStore(
    authService.subscribeUserChange,
    () => authService.getUserMenusSnapshot(),
    () => "",
  );
  const isLocked = useSyncExternalStore(
    authService.subscribeLockChange,
    () => authService.isScreenLocked(),
    () => false,
  );

  useAutoLockWatcher({
    enabled: !isInsideLockOverlay && isAuthenticated,
    isLocked,
    currentPath: `${location.pathname}${location.search}`,
  });

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const userRole = authService.getUserRole();
  if (allowedRoles && allowedRoles.length > 0 && userRole) {
    if (!allowedRoles.includes(userRole)) {
      return <Navigate to={authService.getDashboardUrl()} replace />;
    }
  }

  if (requireMenuPermission && !authService.hasMenuPermission(location.pathname)) {
    return <Navigate to={authService.getDashboardUrl()} replace />;
  }

  const content = children ? <>{children}</> : <Outlet />;

  if (isInsideLockOverlay) {
    return content;
  }

  const transitionDuration = isReducedMotionPreferred() ? 0.01 : 0.34;

  return (
    <LockOverlayContext.Provider value={isLocked}>
      <motion.div
        animate={{
          filter: isLocked ? "blur(3px)" : "blur(0px)",
          transitionEnd: {
            filter: isLocked ? "blur(3px)" : "none",
          },
        }}
        transition={{ duration: transitionDuration, ease: [0.22, 1, 0.36, 1] }}
        className={`min-h-screen ${
          isLocked ? "pointer-events-none select-none" : ""
        }`}
        aria-hidden={isLocked || undefined}
        inert={isLocked || undefined}
      >
        {content}
      </motion.div>

      <AnimatePresence>
        {isLocked && <LockScreenOverlay key="fishpro-lock-overlay" />}
      </AnimatePresence>
    </LockOverlayContext.Provider>
  );
}
