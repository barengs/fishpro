import { useEffect, useRef, useState } from "react";
import { detectWebGLSupport } from "./types";

export function OceanScrollCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [fallbackActive, setFallbackActive] = useState<boolean>(
    () => !detectWebGLSupport(),
  );

  useEffect(() => {
    if (fallbackActive) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    let cancelled = false;
    let teardown: (() => void) | undefined;

    import("./sceneOrchestrator")
      .then(({ mountOceanExperience }) => {
        if (cancelled) return;
        teardown = mountOceanExperience(canvas, () => {
          setFallbackActive(true);
        });
      })
      .catch(() => {
        if (!cancelled) {
          setFallbackActive(true);
        }
      });

    return () => {
      cancelled = true;
      teardown?.();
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
