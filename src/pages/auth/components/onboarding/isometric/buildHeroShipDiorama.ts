import * as THREE from "three";
import {
  sampleOceanWaveMotion,
  type ThemeReactiveMaterials,
} from "./isometricHelpers";
import {
  BoatYardGeometryBuilder,
  buildRotatingRadarGeo,
  buildStormCabinAndForedeck,
  buildStormHullAndRigging,
  buildStormRadarTruss,
  createBoatFinishMaterial,
} from "./boatYardBuilder";
import { createWaterReflectionTexture } from "./oceanWaterEffects";

export interface HeroShipOptions {
  position?: [number, number, number];
  headingRad?: number;
  scale?: number;
}

export interface HeroShipDioramaHandle {
  group: THREE.Group;
  setNightAmount: (nightAmt: number) => void;
  setLightingDirections: (sunDir: THREE.Vector3, moonDir: THREE.Vector3) => void;
  update: (elapsed: number, worldX?: number, worldZ?: number, headingRad?: number) => void;
}

/**
 * Builds the detailed realistic Indonesian fishing vessel ported from Storm Passage's
 * multi-part BoatYard geometry (chamfered red/white/blue swept hull, perimeter rails,
 * coiled ropes, marine fenders, two-tier bridge, squid-luring lamp rack, 16 buoys,
 * lattice radar mast) shaded with custom marine weathering, contact AO & night glass glow.
 */
export function buildHeroShipDiorama(
  reg: ThemeReactiveMaterials,
  options: HeroShipOptions = {},
): HeroShipDioramaHandle {
  const [px, py, pz] = options.position ?? [1.55, 0, 0.65];
  const headingRad = options.headingRad ?? 0.16;
  const shipScale = options.scale ?? 1;

  const root = new THREE.Group();
  root.position.set(px, py, pz);

  const boat = new THREE.Group();
  boat.position.y = -0.06;
  boat.rotation.y = headingRad;
  if (shipScale !== 1) boat.scale.setScalar(shipScale);
  root.add(boat);

  // Align Storm Passage ship coordinates (-Z bow, +Z stern) to FishPro (+X bow, -X stern)
  const modelGroup = new THREE.Group();
  modelGroup.rotation.y = -Math.PI / 2;
  modelGroup.scale.setScalar(0.86);
  boat.add(modelGroup);

  const yard = new BoatYardGeometryBuilder();
  buildStormHullAndRigging(yard);
  buildStormCabinAndForedeck(yard);
  buildStormRadarTruss(yard);

  const shipGeo = yard.finish();
  const radarGeo = buildRotatingRadarGeo();
  reg.disposables.geometries.push(shipGeo, radarGeo);

  const finish = createBoatFinishMaterial(reg, 0);

  const hullMesh = new THREE.Mesh(shipGeo, finish.material);
  hullMesh.castShadow = true;
  hullMesh.receiveShadow = true;
  modelGroup.add(hullMesh);

  const radarMesh = new THREE.Mesh(radarGeo, finish.material);
  radarMesh.position.set(0, 6.98, 1.054);
  radarMesh.castShadow = true;
  modelGroup.add(radarMesh);

  /* ---------- Aft Flagpole & Fluttering Indonesian Flag (Merah-Putih) ---------- */
  const flagPoleMat = new THREE.MeshStandardMaterial({
    color: 0x8897a2,
    roughness: 0.32,
    metalness: 0.8,
  });
  const poleGeo = new THREE.CylinderGeometry(0.024, 0.032, 2.75, 8);
  reg.disposables.geometries.push(poleGeo);
  reg.disposables.materials.push(flagPoleMat);

  const flagpole = new THREE.Mesh(poleGeo, flagPoleMat);
  flagpole.position.set(-5.25, 3.05, -0.78);
  flagpole.castShadow = true;
  boat.add(flagpole);

  const flagG = new THREE.PlaneGeometry(1.05, 0.54, 12, 2);
  flagG.translate(-0.525, 0, 0);
  const fp = flagG.attributes.position as THREE.BufferAttribute;
  const fb: Array<[number, number]> = [];
  for (let i = 0; i < fp.count; i++) {
    const u = -fp.getX(i) / 1.05;
    fp.setY(i, fp.getY(i) * (1 - 0.36 * u));
    fb.push([fp.getX(i), u]);
  }
  const flagTex = (() => {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const x = c.getContext("2d");
    if (x) {
      x.fillStyle = "#d91421";
      x.fillRect(0, 0, 64, 32);
      x.fillStyle = "#f8fafc";
      x.fillRect(0, 32, 64, 32);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  })();
  const flagMat = new THREE.MeshStandardMaterial({
    map: flagTex,
    roughness: 0.72,
    side: THREE.DoubleSide,
    emissive: new THREE.Color(0x202020),
    emissiveMap: flagTex,
  });
  reg.disposables.geometries.push(flagG);
  reg.disposables.materials.push(flagMat);
  reg.disposables.textures.push(flagTex);

  const flag = new THREE.Mesh(flagG, flagMat);
  flag.position.set(-5.25, 4.12, -0.78);
  boat.add(flag);

  /* ---------- Soft Night Cabin & Canopy Halation Sprites ---------- */
  const glowTex = createWaterReflectionTexture(reg);
  const windowHaloMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: "#ffb444",
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  reg.disposables.materials.push(windowHaloMat);

  const portCabinHalo = new THREE.Sprite(windowHaloMat);
  portCabinHalo.position.set(-1.85, 3.05, 3.1);
  portCabinHalo.scale.set(4.8, 3.0, 1);
  modelGroup.add(portCabinHalo);

  const stbdCabinHalo = new THREE.Sprite(windowHaloMat);
  stbdCabinHalo.position.set(1.85, 3.05, 3.1);
  stbdCabinHalo.scale.set(4.8, 3.0, 1);
  modelGroup.add(stbdCabinHalo);

  const canopyHalo = new THREE.Sprite(windowHaloMat);
  canopyHalo.position.set(0, 5.48, 3.1);
  canopyHalo.scale.set(4.6, 2.2, 1);
  modelGroup.add(canopyHalo);

  const worldMatInv = new THREE.Matrix3();
  const hullOriginWorld = new THREE.Vector3();

  return {
    group: root,
    setNightAmount(nightAmt: number) {
      finish.setNightAmount(nightAmt);
      windowHaloMat.opacity = THREE.MathUtils.smoothstep(nightAmt, 0.15, 0.9) * 0.44;
    },
    setLightingDirections(sunDir: THREE.Vector3, moonDir: THREE.Vector3) {
      finish.setLightDirs(sunDir, moonDir);
    },
    update(elapsed: number, worldX = 0.95, worldZ = 0.9, headingRad = 0) {
      const motion = sampleOceanWaveMotion(worldX, worldZ, elapsed, headingRad);
      boat.position.y = -0.06 + motion.y * 0.85;
      boat.rotation.z = motion.pitch + Math.sin(elapsed * 0.88) * 0.014;
      boat.rotation.x = motion.roll + Math.sin(elapsed * 0.72) * 0.011;

      radarMesh.rotation.y = elapsed * 1.65;

      // Sync Storm Passage local matrix uniforms so patina/AO/lights follow wave pitch & roll
      modelGroup.updateWorldMatrix(true, false);
      hullOriginWorld.setFromMatrixPosition(modelGroup.matrixWorld);
      finish.uHull.copy(hullOriginWorld);
      worldMatInv.setFromMatrix4(modelGroup.matrixWorld).invert();
      finish.toHull.copy(worldMatInv);

      // Flutter Indonesian flag vertices smoothly in the breeze
      for (let i = 0; i < fp.count; i++) {
        fp.setZ(i, Math.sin(fb[i][1] * 7 - elapsed * 6) * 0.1 * fb[i][1]);
      }
      fp.needsUpdate = true;
    },
  };
}
