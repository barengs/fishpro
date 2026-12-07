import { useEffect, useRef, useSyncExternalStore } from "react";
import { authService } from "../../services/auth";

const ACTIVITY_EVENTS = [
  "mousedown",
  "mousemove",
  "keydown",
  "scroll",
  "touchstart",
  "wheel",
] as const;

const ACTIVITY_THROTTLE_MS = 1000;
const CHECK_INTERVAL_MS = 1000;

/**
 * Watches user activity on authenticated protected routes and locks the screen
 * automatically after `auto_lock_minutes` of inactivity.
 */
export function useAutoLockWatcher({
  enabled,
  isLocked,
  currentPath,
}: {
  enabled: boolean;
  isLocked: boolean;
  currentPath: string;
}) {
  const autoLockMinutes = useSyncExternalStore(
    authService.subscribeAutoLockMinutes,
    () => authService.getAutoLockMinutes(),
    () => 0,
  );

  const currentPathRef = useRef(currentPath);
  useEffect(() => {
    currentPathRef.current = currentPath;
  }, [currentPath]);

  // Sync account preference from Django backend once per unlocked mount
  useEffect(() => {
    if (!enabled || isLocked) return;
    void authService.getProfile().catch(() => {
      // Fallback gracefully to cached localStorage preference when offline
    });
  }, [enabled, isLocked]);

  useEffect(() => {
    if (!enabled || isLocked || autoLockMinutes <= 0) return;

    const timeoutMs = autoLockMinutes * 60 * 1000;
    let lastWriteMs = 0;

    if (authService.getLastActivityAt() === null) {
      const now = Date.now();
      authService.touchLastActivity(now);
      lastWriteMs = now;
    }

    const handleActivity = () => {
      const now = Date.now();
      if (now - lastWriteMs >= ACTIVITY_THROTTLE_MS) {
        authService.touchLastActivity(now);
        lastWriteMs = now;
      }
    };

    const checkInactivity = () => {
      if (authService.isScreenLocked()) return;
      const latestActivity = authService.getLastActivityAt();
      if (latestActivity === null) {
        authService.touchLastActivity();
        return;
      }
      if (Date.now() - latestActivity >= timeoutMs) {
        authService.lockScreen(currentPathRef.current);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        checkInactivity();
      }
    };

    for (const evt of ACTIVITY_EVENTS) {
      window.addEventListener(evt, handleActivity, { passive: true });
    }
    document.addEventListener("visibilitychange", handleVisibilityChange);
    const intervalId = window.setInterval(checkInactivity, CHECK_INTERVAL_MS);

    return () => {
      for (const evt of ACTIVITY_EVENTS) {
        window.removeEventListener(evt, handleActivity);
      }
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.clearInterval(intervalId);
    };
  }, [enabled, isLocked, autoLockMinutes]);
}
