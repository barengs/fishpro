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
  const [state, setState] = useState<CaptainState>(baseState);
  const [locked, setLocked] = useState(false);

  const lockTimerRef = useRef<number | null>(null);
  const focusKindRef = useRef<"none" | "text" | "pass" | "peek" | "forgot">("none");

  const clearLockTimer = useCallback(() => {
    if (lockTimerRef.current !== null) {
      window.clearTimeout(lockTimerRef.current);
      lockTimerRef.current = null;
    }
  }, []);

  // Reset state saat berpindah halaman auth
  useEffect(() => {
    clearLockTimer();
    setLocked(false);
    focusKindRef.current = "none";
    setState(screen === "forgot" ? "forgot" : "idle");
  }, [screen, clearLockTimer]);

  useEffect(() => {
    return () => clearLockTimer();
  }, [clearLockTimer]);

  const onTextFocus = useCallback(() => {
    focusKindRef.current = "text";
    if (!locked) setState("user");
  }, [locked]);

  const onPasswordFocus = useCallback(
    (isVisible: boolean) => {
      focusKindRef.current = isVisible ? "peek" : "pass";
      if (!locked) setState(isVisible ? "peek" : "pass");
    },
    [locked],
  );

  const onPasswordToggle = useCallback(
    (nextVisible: boolean) => {
      focusKindRef.current = nextVisible ? "peek" : "pass";
      if (!locked) setState(nextVisible ? "peek" : "pass");
    },
    [locked],
  );

  const onForgotHoverOrFocus = useCallback(() => {
    focusKindRef.current = "forgot";
    if (!locked) setState("forgot");
  }, [locked]);

  const onFieldBlur = useCallback(() => {
    focusKindRef.current = "none";
    if (!locked) setState(baseState);
  }, [locked, baseState]);

  const triggerError = useCallback(() => {
    clearLockTimer();
    setLocked(true);
    setState("error");
    lockTimerRef.current = window.setTimeout(() => {
      setLocked(false);
      setState(baseState);
      lockTimerRef.current = null;
    }, 2200);
  }, [clearLockTimer, baseState]);

  const triggerLoad = useCallback(() => {
    clearLockTimer();
    setLocked(true);
    setState("load");
  }, [clearLockTimer]);

  const triggerSuccess = useCallback(
    (onAfterSuccess?: () => void, durationMs = 1400) => {
      clearLockTimer();
      setLocked(true);
      setState("success");
      lockTimerRef.current = window.setTimeout(() => {
        setLocked(false);
        lockTimerRef.current = null;
        onAfterSuccess?.();
      }, durationMs);
    },
    [clearLockTimer],
  );

  const resetToBase = useCallback(() => {
    clearLockTimer();
    setLocked(false);
    setState(baseState);
  }, [clearLockTimer, baseState]);

  return {
    state,
    isLocked: locked,
    bubbleText: getCaptainBubbleText(state, screen),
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
