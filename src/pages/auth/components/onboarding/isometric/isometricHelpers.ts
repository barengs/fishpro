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

function harborDamping(wx: number, wz: number): number {
  const smoothstep01 = (edge0: number, edge1: number, x: number) => {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  };
  const dHarbor = Math.hypot(wx - 58, wz + 48);
  const dRegister = Math.hypot(wx - 34, wz - 12);
  const dLighthouse = Math.hypot(wx + 8, wz + 54);
  const cH = 0.14 + 0.86 * smoothstep01(19, 36, dHarbor);
  const cR = 0.22 + 0.78 * smoothstep01(10, 22, dRegister);
  const cL = 0.24 + 0.76 * smoothstep01(12, 25, dLighthouse);
  return Math.min(cH, cR, cL);
}

export function sampleOceanWaveHeight(wx: number, wz: number, elapsed: number): number {
  const damp = harborDamping(wx, wz);
  const swell1 = Math.sin(wx * 0.21 + wz * 0.12 + elapsed * 1.18) * 0.24;
  const swell2 = Math.cos(wx * 0.14 - wz * 0.26 + elapsed * 0.88) * 0.16;
  const chop1 = Math.sin(wx * 0.44 + wz * 0.34 - elapsed * 1.65) * 0.075;
  const chop2 = Math.cos(wx * 0.31 - wz * 0.49 + elapsed * 1.38) * 0.055;
  return (swell1 + swell2 + chop1 + chop2) * damp;
}

export function sampleOceanWaveMotion(
  wx: number,
  wz: number,
  elapsed: number,
  headingRad = 0,
): { y: number; pitch: number; roll: number } {
  const step = 1.6;
  const cosH = Math.cos(headingRad);
  const sinH = Math.sin(headingRad);
  // Forward along local +X rotated by rotation.y = headingRad -> (cosH, -sinH)
  const fx = cosH * step;
  const fz = -sinH * step;
  // Starboard side along local +Z rotated -> (sinH, cosH)
  const sx = sinH * step;
  const sz = cosH * step;

  const yCenter = sampleOceanWaveHeight(wx, wz, elapsed);
  const yBow = sampleOceanWaveHeight(wx + fx, wz + fz, elapsed);
  const yStern = sampleOceanWaveHeight(wx - fx, wz - fz, elapsed);
  const yPort = sampleOceanWaveHeight(wx - sx, wz - sz, elapsed);
  const yStbd = sampleOceanWaveHeight(wx + sx, wz + sz, elapsed);

  // Positive rotation.z pitches bow (+X) upward; rotation.x tilts port/starboard (+Z)
  const pitch = Math.atan2(yBow - yStern, step * 2) * 0.65;
  const roll = -Math.atan2(yStbd - yPort, step * 2) * 0.65;
  return { y: yCenter, pitch, roll };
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
    m.roughness = 0.88;
    m.metalness = 0.04;
    m.envMapIntensity = isDark ? 0.45 : 0.75;
    m.needsUpdate = true;
  }
  for (const m of reg.whiteWallMats) {
    m.color.set(isDark ? "#cbd5e1" : "#f1f5f9");
    m.roughness = 0.76;
    m.metalness = 0.05;
    m.envMapIntensity = 0.85;
  }
  for (const m of reg.windowMats) {
    m.color.set(isDark ? "#1e293b" : "#12293d");
    m.roughness = 0.06;
    m.metalness = 0.34;
    m.envMapIntensity = 2.1;
    m.emissive.set(isDark ? "#ffd166" : "#000000");
    m.emissiveIntensity = isDark ? 2.4 : 0;
  }
  for (const m of reg.skylightMats) {
    m.color.set(isDark ? "#0f294a" : "#1e4b73");
    m.roughness = 0.12;
    m.metalness = 0.22;
    m.envMapIntensity = 1.6;
    m.emissive.set(isDark ? "#38bdf8" : "#0284c7");
    m.emissiveIntensity = isDark ? 0.55 : 0.1;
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
    m.color.set(isDark ? "#fff3c4" : "#fffbeb");
    m.emissive.set("#ffdf85");
    m.emissiveIntensity = isDark ? 3.2 : 0.35;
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
