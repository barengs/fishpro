export type SceneQualityTier = "desktop" | "mobile";

export interface SceneMetrics {
  quality: SceneQualityTier;
  fishCount: number;
  waterSegments: number;
  seabedSegments: number;
  pixelRatio: number;
}

export function detectWebGLSupport(): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return false;
  }
  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("webgl", { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("experimental-webgl");
    return Boolean(gl);
  } catch {
    return false;
  }
}

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function getSceneMetrics(): SceneMetrics {
  const isMobile =
    typeof window !== "undefined" &&
    (window.innerWidth <= 768 ||
      /Android|iPhone|iPad|iPod/i.test(navigator.userAgent));

  const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;

  if (isMobile) {
    return {
      quality: "mobile",
      fishCount: 28,
      waterSegments: 84,
      seabedSegments: 64,
      pixelRatio: Math.min(dpr, 1.5),
    };
  }

  return {
    quality: "desktop",
    fishCount: 72,
    waterSegments: 160,
    seabedSegments: 112,
    pixelRatio: Math.min(dpr, 2),
  };
}
