import * as THREE from "three";
import { createGridTexture, createOceanBumpTexture, createOceanSurfaceTexture } from "./isometricTextures";

export * from "./isometricTextures";
export * from "./isometricFigures";

export interface ThemeReactiveMaterials {
  concreteMats: THREE.MeshStandardMaterial[];
  whiteWallMats: THREE.MeshStandardMaterial[];
  windowMats: THREE.MeshStandardMaterial[];
  roadMats: THREE.MeshStandardMaterial[];
  pylonMats: THREE.MeshStandardMaterial[];
  lampBulbMats: THREE.MeshStandardMaterial[];
  headlightMats: THREE.MeshStandardMaterial[];
  skylightMats: THREE.MeshStandardMaterial[];
  oceanMat: THREE.MeshStandardMaterial;
  oceanGridDayTex: THREE.CanvasTexture;
  oceanGridNightTex: THREE.CanvasTexture;
  concreteDayTex: THREE.CanvasTexture;
  concreteNightTex: THREE.CanvasTexture;
  labelPlanes: Array<{
    mesh: THREE.Mesh;
    dayTex: THREE.CanvasTexture;
    nightTex: THREE.CanvasTexture;
  }>;
  disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
    textures: THREE.Texture[];
  };
}

export function sampleOceanWaveHeight(wx: number, wz: number, elapsed: number): number {
  const swell1 = Math.sin(wx * 0.36 + wz * 0.22 + elapsed * 1.15) * 0.26;
  const swell2 = Math.cos(wx * 0.24 - wz * 0.38 + elapsed * 0.9) * 0.18;
  const ripple = Math.sin((wx - wz) * 0.62 - elapsed * 1.6) * 0.07;
  return swell1 + swell2 + ripple;
}

export function createMaterialRegistry(initialDark = false): ThemeReactiveMaterials {
  let _oceanGridDayTex: THREE.CanvasTexture | null = null;
  let _oceanGridNightTex: THREE.CanvasTexture | null = null;
  let _concreteDayTex: THREE.CanvasTexture | null = null;
  let _concreteNightTex: THREE.CanvasTexture | null = null;

  const disposables: ThemeReactiveMaterials["disposables"] = {
    geometries: [],
    materials: [],
    textures: [],
  };

  const getOceanGridDayTex = () => {
    if (!_oceanGridDayTex) {
      _oceanGridDayTex = createOceanSurfaceTexture(false);
      _oceanGridDayTex.repeat.set(16, 16);
      disposables.textures.push(_oceanGridDayTex);
    }
    return _oceanGridDayTex;
  };

  const getOceanGridNightTex = () => {
    if (!_oceanGridNightTex) {
      _oceanGridNightTex = createOceanSurfaceTexture(true);
      _oceanGridNightTex.repeat.set(16, 16);
      disposables.textures.push(_oceanGridNightTex);
    }
    return _oceanGridNightTex;
  };

  const getConcreteDayTex = () => {
    if (!_concreteDayTex) {
      _concreteDayTex = createGridTexture(
        "#94a3b8",
        "rgba(71, 85, 105, 0.36)",
        "rgba(100, 116, 139, 0.20)",
      );
      _concreteDayTex.repeat.set(16, 16);
      disposables.textures.push(_concreteDayTex);
    }
    return _concreteDayTex;
  };

  const getConcreteNightTex = () => {
    if (!_concreteNightTex) {
      _concreteNightTex = createGridTexture(
        "#1e293b",
        "rgba(51, 65, 85, 0.45)",
        "rgba(30, 41, 59, 0.25)",
      );
      _concreteNightTex.repeat.set(16, 16);
      disposables.textures.push(_concreteNightTex);
    }
    return _concreteNightTex;
  };

  const oceanBumpTex = createOceanBumpTexture();
  disposables.textures.push(oceanBumpTex);

  const oceanMat = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    map: initialDark ? getOceanGridNightTex() : getOceanGridDayTex(),
    bumpMap: oceanBumpTex,
    bumpScale: 0.14,
    roughness: 0.16,
    metalness: 0.22,
    envMapIntensity: 1.15,
  });
  disposables.materials.push(oceanMat);

  return {
    concreteMats: [],
    whiteWallMats: [],
    windowMats: [],
    roadMats: [],
    pylonMats: [],
    lampBulbMats: [],
    headlightMats: [],
    skylightMats: [],
    oceanMat,
    get oceanGridDayTex() {
      return getOceanGridDayTex();
    },
    get oceanGridNightTex() {
      return getOceanGridNightTex();
    },
    get concreteDayTex() {
      return getConcreteDayTex();
    },
    get concreteNightTex() {
      return getConcreteNightTex();
    },
    labelPlanes: [],
    disposables,
  };
}

export function applyDioramaTheme(reg: ThemeReactiveMaterials, isDark: boolean) {
  reg.oceanMat.map = isDark ? reg.oceanGridNightTex : reg.oceanGridDayTex;
  reg.oceanMat.needsUpdate = true;

  for (const m of reg.concreteMats) {
    m.map = isDark ? reg.concreteNightTex : reg.concreteDayTex;
    m.color.set(isDark ? "#94a3b8" : "#cbd5e1");
    m.needsUpdate = true;
  }
  for (const m of reg.whiteWallMats) {
    m.color.set(isDark ? "#cbd5e1" : "#f8fafc");
  }
  for (const m of reg.windowMats) {
    m.color.set(isDark ? "#1e293b" : "#0f1e36");
    m.emissive.set(isDark ? "#fde68a" : "#000000");
    m.emissiveIntensity = isDark ? 0.65 : 0;
  }
  for (const m of reg.skylightMats) {
    m.color.set(isDark ? "#0f294a" : "#1e3a5f");
    m.emissive.set(isDark ? "#38bdf8" : "#0284c7");
    m.emissiveIntensity = isDark ? 0.45 : 0.12;
  }
  for (const m of reg.roadMats) {
    m.color.set(isDark ? "#0f172a" : "#222c3c");
  }
  for (const m of reg.pylonMats) {
    m.color.set(isDark ? "#ea580c" : "#f97316");
    m.emissive.set(isDark ? "#c2410c" : "#000000");
    m.emissiveIntensity = isDark ? 0.22 : 0;
  }
  for (const m of reg.lampBulbMats) {
    m.color.set(isDark ? "#fef08a" : "#fffbeb");
    m.emissive.set("#fde047");
    m.emissiveIntensity = isDark ? 1.8 : 0.35;
  }
  for (const m of reg.headlightMats) {
    m.color.set("#ffffff");
    m.emissive.set("#fef08a");
    m.emissiveIntensity = isDark ? 1.8 : 0.2;
  }
  for (const entry of reg.labelPlanes) {
    const mat = entry.mesh.material as THREE.MeshBasicMaterial;
    mat.map = isDark ? entry.nightTex : entry.dayTex;
    mat.needsUpdate = true;
  }
}

export { hasWebGLContext } from "./hasWebGLContext";

export function disposeGroupResources(reg: ThemeReactiveMaterials) {
  reg.disposables.geometries.forEach((g) => g.dispose());
  reg.disposables.materials.forEach((m) => m.dispose());
  reg.disposables.textures.forEach((t) => t.dispose());
}
