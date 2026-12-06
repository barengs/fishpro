import { useEffect, useRef, useState } from "react";
import { useTheme } from "../../../components/theme/useTheme";
import { IsometricFallbackSvg } from "./onboarding/isometric/IsometricFallbackSvg";
import { hasWebGLContext } from "./onboarding/isometric/isometricHelpers";
import type {
  AuthDioramaView,
  IsometricDioramaHandle,
} from "./onboarding/isometric/mountIsometricDiorama";

interface AuthOceanArt2DProps {
  currentView: AuthDioramaView;
}

/**
 * Diorama 3D isometrik dari atas untuk AuthPanelSection (/login, /register, /reset-password).
 * Kamera berpindah mulus antar adegan:
 * - "masuk": Kapal nelayan FishPro di laut berombak
 * - "daftar": Pelabuhan TPI, derek bongkar muat, pekerja, dan timbangan IoT
 * - "lupa": Pulau mercusuar dengan sorot cahaya berputar
 */
export function AuthOceanArt2D({ currentView }: AuthOceanArt2DProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const handleRef = useRef<IsometricDioramaHandle | null>(null);
  const isDarkRef = useRef<boolean>(isDark);
  const viewRef = useRef<AuthDioramaView>(currentView);

  const [webglReady, setWebglReady] = useState<boolean>(() => hasWebGLContext());

  useEffect(() => {
    isDarkRef.current = isDark;
    handleRef.current?.setThemeMode(isDark);
  }, [isDark]);

  useEffect(() => {
    viewRef.current = currentView;
    handleRef.current?.setAuthView(currentView);
  }, [currentView]);

  useEffect(() => {
    if (!webglReady) return;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    let cancelled = false;
    let instance: IsometricDioramaHandle | undefined;

    const mountScene = (
      mountFn: typeof import("./onboarding/isometric/mountIsometricDiorama").mountIsometricDiorama,
    ) => {
      if (cancelled) return;
      const w = Math.max(1, container.clientWidth || Math.round(window.innerWidth * 0.5));
      const h = Math.max(1, container.clientHeight || window.innerHeight);
      instance?.dispose();
      instance = mountFn(canvas, () => setWebglReady(false), {
        initialDark: isDarkRef.current,
        cameraMode: "authPanel",
        initialAuthView: viewRef.current,
        initialWidth: w,
        initialHeight: h,
      });
      handleRef.current = instance;
    };

    import("./onboarding/isometric/mountIsometricDiorama")
      .then(({ mountIsometricDiorama }) => {
        mountScene(mountIsometricDiorama);
      })
      .catch(() => {
        if (!cancelled) {
          setWebglReady(false);
        }
      });

    const onHmr = (ev: Event) => {
      const mountFn = (ev as CustomEvent).detail;
      if (!cancelled && typeof mountFn === "function") {
        mountScene(mountFn);
      }
    };
    if (import.meta.hot) {
      window.addEventListener("fishpro:diorama-hmr", onHmr);
    }

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const { width: w, height: h } = entry.contentRect;
      if (w > 0 && h > 0) {
        instance?.resize(Math.round(w), Math.round(h));
      }
    });
    observer.observe(container);

    return () => {
      cancelled = true;
      observer.disconnect();
      if (import.meta.hot) {
        window.removeEventListener("fishpro:diorama-hmr", onHmr);
      }
      handleRef.current = null;
      instance?.dispose();
    };
  }, [webglReady]);

  const harborWeight = currentView === "daftar" || currentView === "lupa" ? 1 : 0;
  const lighthouseWeight = currentView === "lupa" ? 1 : 0;

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`auth-ocean-backdrop auth-ocean-2d ${isDark ? "is-night" : "is-day"}`}
      data-scene-view={currentView}
    >
      {webglReady ? (
        <canvas ref={canvasRef} className="auth-isometric-canvas" />
      ) : (
        <IsometricFallbackSvg
          isDark={isDark}
          harborWeight={harborWeight}
          lighthouseWeight={lighthouseWeight}
          faqWeight={0}
          variant="authPanel"
        />
      )}
    </div>
  );
}
