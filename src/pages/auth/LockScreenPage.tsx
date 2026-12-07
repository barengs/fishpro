import { Navigate } from "react-router-dom";
import { authService } from "../../services/auth";
import { resolveSafeRedirect } from "../../utils";

const NON_DASHBOARD_PREFIXES = [
  "/lock-screen",
  "/login",
  "/register",
  "/reset-password",
  "/onboard",
];

/**
 * Compatibility route for `/lock-screen`: redirects into the user's active
 * protected dashboard route so `ProtectedRoute` renders the real workspace
 * blurred underneath the frosted translucent `LockScreenOverlay`.
 */
export function LockScreenPage() {
  if (!authService.isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }

  const dashboardFallback = authService.getDashboardUrl();
  if (!authService.isScreenLocked()) {
    return <Navigate to={dashboardFallback} replace />;
  }

  const candidate = resolveSafeRedirect(
    authService.getLockedReturnTo(),
    dashboardFallback,
  );
  const isBlockedTarget = NON_DASHBOARD_PREFIXES.some((prefix) =>
    candidate.startsWith(prefix),
  );

  return (
    <Navigate to={isBlockedTarget ? dashboardFallback : candidate} replace />
  );
}
