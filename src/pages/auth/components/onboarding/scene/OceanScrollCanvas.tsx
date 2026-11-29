import { useEffect, useRef, useState } from "react";
import { useTheme } from "../../../../../components/theme/useTheme";
import type { OceanExperienceHandle } from "./sceneOrchestrator";
import { detectWebGLSupport } from "./types";

export function OceanScrollCanvas() {
  const { theme } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const experienceRef = useRef<OceanExperienceHandle | null>(null);
  const isDarkRef = useRef(theme === "dark");
  const [fallbackActive, setFallbackActive] = useState<boolean>(
    () => !detectWebGLSupport(),
  );

  useEffect(() => {
    const isDark = theme === "dark";
    isDarkRef.current = isDark;
    experienceRef.current?.setThemeMode(isDark);
  }, [theme]);

  useEffect(() => {
    if (fallbackActive) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    let cancelled = false;
    let handle: OceanExperienceHandle | undefined;

    import("./sceneOrchestrator")
      .then(({ mountOceanExperience }) => {
        if (cancelled) return;
        handle = mountOceanExperience(
          canvas,
          () => {
            setFallbackActive(true);
          },
          isDarkRef.current,
        );
        experienceRef.current = handle;
      })
      .catch(() => {
        if (!cancelled) {
          setFallbackActive(true);
        }
      });

    return () => {
      cancelled = true;
      experienceRef.current = null;
      handle?.dispose();
    };
  }, [fallbackActive]);

  if (fallbackActive) {
    return (
      <div className="ocean-canvas-wrap ocean-fallback" aria-hidden="true">
        <div className="ocean-fallback-img" />
        <div className="ocean-fallback-scrim" />
      </div>
    );
  }

  return (
    <div className="ocean-canvas-wrap" aria-hidden="true">
      <canvas ref={canvasRef} className="ocean-canvas" />
      <div className="ocean-vignette" />
    </div>
  );
}
