import { useEffect, useRef, useState } from "react";
import { useTheme } from "../../../../components/theme/useTheme";
import { IsometricFallbackSvg } from "./isometric/IsometricFallbackSvg";
import { hasWebGLContext } from "./isometric/hasWebGLContext";
import type { IsometricDioramaHandle } from "./isometric/mountIsometricDiorama";

/**
 * Ilustrasi diorama isometrik 3/4 dari atas untuk halaman onboarding:
 * - Section 1 (Hero): Kapal nelayan FishPro di laut bergrid arsitektural
 * - Section 2 (#alur): Pelabuhan TPI & timbangan IoT dari atas
 * - Section 3-4 (#peran, #tanya): Transisi halus ke laut dalam agar teks tetap kontras
 */
export function HeroOceanArt() {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const handleRef = useRef<IsometricDioramaHandle | null>(null);
  const isDarkRef = useRef<boolean>(isDark);
  const stagesRef = useRef({ route: 0, harbor: 0, flow: 0, lighthouse: 0, faq: 0 });

  const [webglReady, setWebglReady] = useState<boolean>(true);
  const [sceneMounted, setSceneMounted] = useState<boolean>(false);
  const [stageState, setStageState] = useState<{
    harbor: number;
    lighthouse: number;
    faq: number;
  }>({
    harbor: 0,
    lighthouse: 0,
    faq: 0,
  });

  useEffect(() => {
    isDarkRef.current = isDark;
    handleRef.current?.setThemeMode(isDark);
  }, [isDark]);

  useEffect(() => {
    if (!webglReady) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    let cancelled = false;
    let instance: IsometricDioramaHandle | undefined;
    let revealRaf = 0;
    let loaded = false;

    const mountScene = (
      mountFn: typeof import("./isometric/mountIsometricDiorama").mountIsometricDiorama,
    ) => {
      if (cancelled) return;
      instance?.dispose();
      instance = mountFn(canvas, () => setWebglReady(false), isDarkRef.current);
      handleRef.current = instance;
      instance.setScrollStage(
        stagesRef.current.harbor,
        stagesRef.current.lighthouse,
        stagesRef.current.faq,
        stagesRef.current.route,
        stagesRef.current.flow,
      );
      // Reveal canvas smoothly once yielded 3D boot draws its first frame
      revealRaf = window.requestAnimationFrame(() => {
        revealRaf = window.requestAnimationFrame(() => {
          revealRaf = window.requestAnimationFrame(() => {
            if (!cancelled) setSceneMounted(true);
          });
        });
      });
    };

    const loadDiorama = () => {
      if (cancelled || loaded) return;
      loaded = true;
      if (!hasWebGLContext()) {
        setWebglReady(false);
        return;
      }
      import("./isometric/mountIsometricDiorama")
        .then(({ mountIsometricDiorama }) => {
          mountScene(mountIsometricDiorama);
        })
        .catch(() => {
          if (!cancelled) {
            setWebglReady(false);
          }
        });
    };

    let rafSchedule = 0;
    let timerSchedule = 0;
    let idleSchedule = 0;

    const triggerDeferredMobile = () => {
      window.removeEventListener("pointerdown", triggerDeferredMobile);
      window.removeEventListener("touchstart", triggerDeferredMobile);
      window.removeEventListener("scroll", triggerDeferredMobile);
      loadDiorama();
    };

    const isMobileViewport = typeof window !== "undefined" && window.innerWidth <= 920;
    if (!isMobileViewport) {
      // Desktop loads full 3D WebGL scene immediately
      loadDiorama();
    } else {
      // Mobile yields until hero text paints (or user interacts) so LCP & main-thread TBT stay fast
      window.addEventListener("pointerdown", triggerDeferredMobile, { once: true, passive: true });
      window.addEventListener("touchstart", triggerDeferredMobile, { once: true, passive: true });
      window.addEventListener("scroll", triggerDeferredMobile, { once: true, passive: true });
      rafSchedule = window.requestAnimationFrame(() => {
        const idleWin = window as Window & {
          requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
        };
        if (typeof idleWin.requestIdleCallback === "function") {
          idleSchedule = idleWin.requestIdleCallback(() => loadDiorama(), { timeout: 650 });
        } else {
          timerSchedule = window.setTimeout(() => loadDiorama(), 220);
        }
      });
    }

    const onHmr = (ev: Event) => {
      const mountFn = (ev as CustomEvent).detail;
      if (!cancelled && typeof mountFn === "function") {
        mountScene(mountFn);
      }
    };
    if (import.meta.hot) {
      window.addEventListener("fishpro:diorama-hmr", onHmr);
    }

    const onResize = () => {
      instance?.resize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener("resize", onResize, { passive: true });

    return () => {
      cancelled = true;
      if (rafSchedule) window.cancelAnimationFrame(rafSchedule);
      if (timerSchedule) window.clearTimeout(timerSchedule);
      if (idleSchedule && "cancelIdleCallback" in window) window.cancelIdleCallback(idleSchedule);
      if (revealRaf) window.cancelAnimationFrame(revealRaf);
      window.removeEventListener("pointerdown", triggerDeferredMobile);
      window.removeEventListener("touchstart", triggerDeferredMobile);
      window.removeEventListener("scroll", triggerDeferredMobile);
      window.removeEventListener("resize", onResize);
      if (import.meta.hot) {
        window.removeEventListener("fishpro:diorama-hmr", onHmr);
      }
      handleRef.current = null;
      instance?.dispose();
    };
  }, [webglReady]);

  useEffect(() => {
    const computeStages = () => {
      const vh = Math.max(1, window.innerHeight);
      const alurEl = document.getElementById("alur");
      const peranEl = document.getElementById("peran");
      const tanyaEl = document.getElementById("tanya");

      let route = 0;
      let harbor = 0;
      let flow = 0;
      let lighthouse = 0;
      let faq = 0;

      const scrollEngage = Math.min(1, Math.max(0, (window.scrollY - 40) / 220));

      if (alurEl) {
        const rect = alurEl.getBoundingClientRect();
        // Transisi 0 -> 1 bertahap sejak #alur masuk dari bawah hingga kapal bersandar di awal #alur
        const rawHarbor = Math.min(1, Math.max(0, (vh * 0.95 - rect.top) / (vh * 1.03)));
        harbor = scrollEngage * rawHarbor;
        const flowSpan = Math.max(1, rect.height - vh);
        flow = Math.min(1, Math.max(0, -rect.top / flowSpan));
      } else {
        const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
        const p = Math.min(1, Math.max(0, window.scrollY / maxScroll));
        harbor = Math.min(1, p * 3.2);
      }

      if (peranEl) {
        const rect = peranEl.getBoundingClientRect();
        lighthouse = Math.min(1, Math.max(0, (vh * 0.85 - rect.top) / (vh * 0.65)));
        const peranSpan = Math.max(1, rect.height - vh);
        route = Math.min(1, Math.max(0, -rect.top / peranSpan));
      }

      if (tanyaEl) {
        const rect = tanyaEl.getBoundingClientRect();
        faq = Math.min(1, Math.max(0, (vh * 0.85 - rect.top) / (vh * 0.65)));
      }

      stagesRef.current = { route, harbor, flow, lighthouse, faq };
      handleRef.current?.setScrollStage(harbor, lighthouse, faq, route, flow);

      if (wrapRef.current) {
        wrapRef.current.style.setProperty("--harbor-stage", harbor.toFixed(3));
        wrapRef.current.style.setProperty("--deep-stage", lighthouse.toFixed(3));
      }

      if (!webglReady) {
        setStageState((prev) =>
          Math.abs(prev.harbor - harbor) > 0.05 ||
          Math.abs(prev.lighthouse - lighthouse) > 0.05 ||
          Math.abs(prev.faq - faq) > 0.05
            ? { harbor, lighthouse, faq }
            : prev,
        );
      }
    };

    computeStages();
    window.addEventListener("scroll", computeStages, { passive: true });
    window.addEventListener("resize", computeStages, { passive: true });

    return () => {
      window.removeEventListener("scroll", computeStages);
      window.removeEventListener("resize", computeStages);
    };
  }, [webglReady]);

  return (
    <div
      ref={wrapRef}
      className={`hero-art-backdrop is-fixed ${isDark ? "is-night" : "is-day"}`}
      aria-hidden="true"
    >
      {webglReady ? (
        <canvas
          ref={canvasRef}
          className={`hero-isometric-canvas ${sceneMounted ? "is-ready" : ""}`}
        />
      ) : (
        <IsometricFallbackSvg
          isDark={isDark}
          harborWeight={stageState.harbor}
          lighthouseWeight={stageState.lighthouse}
          faqWeight={stageState.faq}
        />
      )}

      {/* Scrim lembut di kiri & bawah untuk menjaga keterbacaan teks */}
      <div className="hero-art-scrim hero-isometric-scrim" />
    </div>
  );
}
