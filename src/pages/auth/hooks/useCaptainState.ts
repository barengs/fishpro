import { useCallback, useEffect, useRef, useState } from "react";

export type CaptainState =
  | "idle"
  | "user"
  | "pass"
  | "peek"
  | "forgot"
  | "error"
  | "load"
  | "success";

export type AuthScreenKind = "login" | "register" | "forgot" | "reset";

interface UseCaptainStateOptions {
  screen: AuthScreenKind;
}

const IDLE_BUBBLES: Record<AuthScreenKind, string> = {
  login: "Halo! Silakan masuk.",
  register: "Ayo bergabung di kapal kami.",
  forgot: "Tenang, kita atur ulang.",
  reset: "Buat sandi baru yang kuat.",
};

const SUCCESS_BUBBLES: Record<AuthScreenKind, string> = {
  login: "Selamat datang di kapal!",
  register: "Akun dibuat. Selamat bergabung!",
  forgot: "Tautan sudah terkirim.",
  reset: "Kata sandi baru tersimpan.",
};

export function getCaptainBubbleText(
  state: CaptainState,
  screen: AuthScreenKind,
): string {
  switch (state) {
    case "idle":
      return IDLE_BUBBLES[screen];
    case "user":
      return "Tulis dengan teliti, ya.";
    case "pass":
      return "Saya tidak melihat. Tenang saja.";
    case "peek":
      return "Sandi Anda terlihat di layar.";
    case "forgot":
      return "Lupa sandi? Bisa diatur ulang.";
    case "error":
      return "Ada yang kurang. Cek lagi, ya.";
    case "load":
      return "Sebentar, saya periksa…";
    case "success":
      return SUCCESS_BUBBLES[screen];
  }
}

export function useCaptainState({ screen }: UseCaptainStateOptions) {
  const baseState: CaptainState = screen === "forgot" ? "forgot" : "idle";
  const [internal, setInternal] = useState<{
    screen: AuthScreenKind;
    state: CaptainState;
    locked: boolean;
  }>({
    screen,
    state: baseState,
    locked: false,
  });

  const activeState = internal.screen === screen ? internal.state : baseState;
  const activeLocked = internal.screen === screen ? internal.locked : false;

  const lockTimerRef = useRef<number | null>(null);

  const clearLockTimer = useCallback(() => {
    if (lockTimerRef.current !== null) {
      window.clearTimeout(lockTimerRef.current);
      lockTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    clearLockTimer();
    return () => clearLockTimer();
  }, [screen, clearLockTimer]);

  const setPose = useCallback(
    (nextState: CaptainState) => {
      setInternal((prev) => {
        const isSameScreen = prev.screen === screen;
        if (isSameScreen && prev.locked) return prev;
        return { screen, state: nextState, locked: false };
      });
    },
    [screen],
  );

  const onTextFocus = useCallback(() => {
    setPose("user");
  }, [setPose]);

  const onPasswordFocus = useCallback(
    (isVisible: boolean) => {
      setPose(isVisible ? "peek" : "pass");
    },
    [setPose],
  );

  const onPasswordToggle = useCallback(
    (nextVisible: boolean) => {
      setPose(nextVisible ? "peek" : "pass");
    },
    [setPose],
  );

  const onForgotHoverOrFocus = useCallback(() => {
    setPose("forgot");
  }, [setPose]);

  const onFieldBlur = useCallback(() => {
    setPose(baseState);
  }, [setPose, baseState]);

  const triggerError = useCallback(() => {
    clearLockTimer();
    setInternal({ screen, state: "error", locked: true });
    lockTimerRef.current = window.setTimeout(() => {
      setInternal({ screen, state: baseState, locked: false });
      lockTimerRef.current = null;
    }, 2200);
  }, [clearLockTimer, screen, baseState]);

  const triggerLoad = useCallback(() => {
    clearLockTimer();
    setInternal({ screen, state: "load", locked: true });
  }, [clearLockTimer, screen]);

  const triggerSuccess = useCallback(
    (onAfterSuccess?: () => void, durationMs = 1400) => {
      clearLockTimer();
      setInternal({ screen, state: "success", locked: true });
      lockTimerRef.current = window.setTimeout(() => {
        setInternal({ screen, state: baseState, locked: false });
        lockTimerRef.current = null;
        onAfterSuccess?.();
      }, durationMs);
    },
    [clearLockTimer, screen, baseState],
  );

  const resetToBase = useCallback(() => {
    clearLockTimer();
    setInternal({ screen, state: baseState, locked: false });
  }, [clearLockTimer, screen, baseState]);

  return {
    state: activeState,
    isLocked: activeLocked,
    bubbleText: getCaptainBubbleText(activeState, screen),
    onTextFocus,
    onPasswordFocus,
    onPasswordToggle,
    onForgotHoverOrFocus,
    onFieldBlur,
    triggerError,
    triggerLoad,
    triggerSuccess,
    resetToBase,
  };
}
