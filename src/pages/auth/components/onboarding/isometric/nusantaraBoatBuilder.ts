import * as THREE from "three";
import {
  sampleOceanWaveMotion,
  type ThemeReactiveMaterials,
} from "./isometricHelpers";
import {
  BoatYardGeometryBuilder,
  createBoatFinishMaterial,
  type SurfaceMaterialDef,
} from "./boatYardBuilder";
import { createWaterReflectionTexture } from "./oceanWaterEffects";

export interface NusantaraBoatOptions {
  position?: [number, number, number];
  headingRad?: number;
  scale?: number;
}

export interface NusantaraBoatHandle {
  group: THREE.Group;
  setNightAmount: (nightAmt: number) => void;
  setLightingDirections: (sunDir: THREE.Vector3, moonDir: THREE.Vector3) => void;
  update: (elapsed: number, worldX: number, worldZ: number, headingRad: number) => void;
}

const KEEL_BRICK: SurfaceMaterialDef = [0x9a3220, 0.56, 0.08];
const HULL_CREAM: SurfaceMaterialDef = [0xe4dccb, 0.52, 0.05];
const TEAK_WOOD: SurfaceMaterialDef = [0x8f5322, 0.54, 0.06];
const CRIMSON_BAND: SurfaceMaterialDef = [0xb62b1f, 0.44, 0.08];
const TEAL_ACCENT: SurfaceMaterialDef = [0x2a7275, 0.42, 0.1];
const DECK_TEAK: SurfaceMaterialDef = [0x6f4b2b, 0.62, 0.04];
const ROPE_HEMP: SurfaceMaterialDef = [0xa18e6c, 0.86, 0.0];
const TIRE_RUBBER: SurfaceMaterialDef = [0x15191f, 0.7, 0.06];
const SHADE_TARP: SurfaceMaterialDef = [0x31666c, 0.72, 0.04];
const CABIN_GLASS: SurfaceMaterialDef = [0x3d7388, 0.14, 0.22, 5.5];
const DECK_LAMP: SurfaceMaterialDef = [0xffc478, 0.22, 0.05, 11];

const halfBeamAt = (z: number): number => {
  // Stern at +5.2, Bow at -6.2 -> symmetric rounded timber belly
  const tBow = Math.max(0, -z / 6.2);
  const tStern = Math.max(0, z / 5.2);
  return Math.max(0.04, 1.98 - 1.94 * Math.pow(tBow, 2.35) - 0.52 * Math.pow(tStern, 2.2));
};

const sheerYAt = (z: number): number => {
  const tBow = Math.max(0, -z / 6.2);
  const tStern = Math.max(0, z / 5.2);
  return 1.38 - 0.02 * z + 1.45 * Math.pow(tBow, 2.5) + 0.34 * Math.pow(tStern, 2.2);
};

function buildNusantaraHullAndSuperstructure(yard: BoatYardGeometryBuilder): void {
  const pt = (side: number, z: number, bf: number, hf: number): [number, number, number] => {
    const d = Math.max(0, 1 - hf);
    const bowSweep = Math.pow(Math.max(0, -z / 6.2), 4.2) * d * 0.85;
    const sternRake = Math.pow(Math.max(0, z / 5.2), 3.0) * Math.max(0, 0.36 - hf) * 0.42;
    return [side * halfBeamAt(z) * bf, sheerYAt(z) * hf, z + bowSweep - sternRake];
  };

  // Curved hull plank bands (-6.2 bow to +5.2 stern)
  const zs: number[] = [];
  for (let i = 0; i <= 32; i++) zs.push(-6.2 + (i / 32) * 11.4);

  const hullStrips = (vMin: number, vMax: number, mat: SurfaceMaterialDef) => {
    const r0Port = zs.map((z) => pt(-1, z, Math.pow(Math.max(0, vMin), 0.45), vMin));
    const r1Port = zs.map((z) => pt(-1, z, Math.pow(Math.max(0, vMax), 0.45), vMax));
    const r0Stbd = zs.map((z) => pt(1, z, Math.pow(Math.max(0, vMin), 0.45), vMin));
    const r1Stbd = zs.map((z) => pt(1, z, Math.pow(Math.max(0, vMax), 0.45), vMax));
    yard.panel(r0Port, r1Port, mat, false);
    yard.panel(r0Stbd, r1Stbd, mat, true);
  };

  hullStrips(0.0, 0.35, KEEL_BRICK);
  hullStrips(0.35, 0.78, HULL_CREAM);
  hullStrips(0.78, 0.9, CRIMSON_BAND);
  hullStrips(0.9, 1.0, TEAK_WOOD);

  // Decorative sea-teal bow cheek band near forward sheer
  const bowZs = zs.filter((z) => z <= -1.9);
  const bowR0P = bowZs.map((z) => pt(-1, z, Math.pow(0.76, 0.45) * 1.015, 0.76));
  const bowR1P = bowZs.map((z) => pt(-1, z, Math.pow(0.89, 0.45) * 1.015, 0.89));
  const bowR0S = bowZs.map((z) => pt(1, z, Math.pow(0.76, 0.45) * 1.015, 0.76));
  const bowR1S = bowZs.map((z) => pt(1, z, Math.pow(0.89, 0.45) * 1.015, 0.89));
  yard.panel(bowR0P, bowR1P, TEAL_ACCENT, false);
  yard.panel(bowR0S, bowR1S, TEAL_ACCENT, true);

  // Transom stern closure (+5.2)
  const sternLevels = [0.0, 0.35, 0.78, 0.9, 1.0];
  for (let i = 0; i < sternLevels.length - 1; i++) {
    const v0 = sternLevels[i];
    const v1 = sternLevels[i + 1];
    const m = i === 0 ? KEEL_BRICK : i === 1 ? HULL_CREAM : i === 2 ? CRIMSON_BAND : TEAK_WOOD;
    yard.panel(
      [pt(-1, 5.2, Math.pow(v0, 0.45), v0), pt(1, 5.2, Math.pow(v0, 0.45), v0)],
      [pt(-1, 5.2, Math.pow(v1, 0.45), v1), pt(1, 5.2, Math.pow(v1, 0.45), v1)],
      m,
      false,
    );
  }

  // Timber Plank Deck
  const deckPort = zs.map((z): [number, number, number] => [
    -halfBeamAt(z) * 0.9,
    sheerYAt(z) * 0.72,
    z,
  ]);
  const deckStbd = zs.map((z): [number, number, number] => [
    halfBeamAt(z) * 0.9,
    sheerYAt(z) * 0.72,
    z,
  ]);
  yard.panel(deckPort, deckStbd, DECK_TEAK, false);

  // Teak Gunwale Caprails + Rubbing Strakes
  ([-1, 1] as const).forEach((s) => {
    yard.wire(
      zs.map((z) => pt(s, z, 1.02, 1.0)),
      0.075,
      TEAK_WOOD,
      36,
    );
    yard.wire(
      zs.map((z) => pt(s, z, 0.98, 0.79)),
      0.045,
      CRIMSON_BAND,
      32,
    );
  });

  // Iconic Carved S-Curved Bow Linggi Stempost (Haluan Nusantara)
  yard.wire(
    [
      [0, 0.1, -5.55],
      [0, 1.4, -6.1],
      [0, 2.75, -6.36],
      [0, 3.8, -6.48],
      [0, 4.32, -6.28],
      [0, 4.18, -5.88],
    ],
    0.135,
    TEAK_WOOD,
    24,
  );
  yard.wire(
    [
      [0, 1.85, -6.24],
      [0, 3.55, -6.54],
      [0, 4.28, -6.34],
    ],
    0.07,
    CRIMSON_BAND,
    14,
  );

  // Coiled Hemp Rope Collar wrapped around base of Carved Linggi Stempost
  [2.58, 2.7, 2.82].forEach((ry) => {
    yard.ring([0, ry, -6.24], 0.16, 0.045, ROPE_HEMP, [Math.PI / 2 - 0.15, 0, 0]);
  });

  // Open Wooden Balustrade Bulwark Rail along Mid-to-Stern Deck (-1.4 .. +5.15)
  const railZs = [-1.2, -0.35, 0.5, 1.35, 2.2, 3.05, 3.9, 4.75];
  ([-1, 1] as const).forEach((s) => {
    const railPts = railZs.map((z): [number, number, number] => [
      s * halfBeamAt(z) * 0.94,
      sheerYAt(z) + 0.42,
      z,
    ]);
    yard.wire(railPts, 0.048, TEAK_WOOD, 24);
    railZs.forEach((z) => {
      const bx = s * halfBeamAt(z) * 0.94;
      yard.rod([bx, sheerYAt(z), z], [bx, sheerYAt(z) + 0.42, z], 0.032, TEAK_WOOD);
    });
  });

  // 4 Suspended Black Rubber Tire Fenders per Flank
  ([-1, 1] as const).forEach((s) => {
    [-2.4, -0.4, 1.7, 3.8].forEach((fz) => {
      const rx = s * (halfBeamAt(fz) * 0.96 + 0.1);
      const ry = sheerYAt(fz) * 0.68;
      yard.ring([rx, ry, fz], 0.25, 0.095, TIRE_RUBBER, [0, Math.PI / 2, 0]);
      yard.rod([rx - s * 0.06, ry + 0.2, fz], [s * halfBeamAt(fz) * 0.94, sheerYAt(fz), fz], 0.018, ROPE_HEMP);
    });
  });

  // Traditional Teak & Teal Wheelhouse Cabin (z: 0.1 .. 3.05)
  const cabZ0 = 0.05;
  const cabZ1 = 3.0;
  const cabZMid = (cabZ0 + cabZ1) / 2;
  const deckY = 1.02;

  // Lower Sea-Teal Wainscot Skirt + Teak Upper Cabin Shell
  yard.box([0, deckY + 0.36, cabZMid], [2.2, 0.72, 2.95], TEAL_ACCENT, 0.03);
  yard.box([0, deckY + 1.24, cabZMid], [2.16, 1.08, 2.9], TEAK_WOOD, 0.03);

  // Dark Teak Corner Pilasters & Roof Cornice Trim
  ([-1.05, 1.05] as const).forEach((cx) => {
    [cabZ0 + 0.06, cabZ1 - 0.06].forEach((cz) => {
      yard.box([cx, deckY + 0.92, cz], [0.12, 1.78, 0.12], CRIMSON_BAND);
    });
  });

  // Three Framed Front Bridge Windshields (emit warm amber light at night)
  [-0.64, 0, 0.64].forEach((wx) => {
    yard.box([wx, deckY + 1.28, cabZ0 - 0.02], [0.5, 0.5, 0.08], CABIN_GLASS);
    yard.box([wx, deckY + 1.28, cabZ0 - 0.01], [0.56, 0.56, 0.04], DECK_TEAK);
  });

  // Side Wheelhouse Glazing + Louvre Shutters
  ([-1, 1] as const).forEach((s) => {
    [0.65, 1.35, 2.15].forEach((wz) => {
      yard.box([s * 1.08, deckY + 1.28, wz], [0.06, 0.48, 0.54], CABIN_GLASS);
    });
  });

  // Curved Overhanging Coastal Visor Roof (Sea-Teal Rim + Teak Trim)
  yard.box([0, deckY + 1.84, cabZMid - 0.35], [2.58, 0.12, 3.85], TEAL_ACCENT, 0.04, [-0.04, 0, 0]);
  yard.box([0, deckY + 1.9, cabZMid - 0.05], [2.46, 0.08, 3.25], TEAK_WOOD, 0.03);

  // Warm Interior / Eave Cabin Lamp Bulbs for Night Mood
  yard.sphere([0, deckY + 1.72, cabZ0 - 0.42], [0.08, 0.08, 0.08], DECK_LAMP);
  yard.sphere([0, deckY + 1.72, cabZ1 + 0.25], [0.08, 0.08, 0.08], DECK_LAMP);

  // Aft Wooden-Framed Canvas Shade Awning over Stern Working Deck (z: 3.0 .. 4.75)
  yard.box([0, deckY + 1.66, 3.88], [2.15, 0.07, 1.75], SHADE_TARP, 0.02, [0.06, 0, 0]);
  ([-0.96, 0.96] as const).forEach((sx) => {
    yard.rod([sx, deckY, 4.68], [sx, deckY + 1.62, 4.68], 0.038, TEAK_WOOD);
  });

  // Tall Tapered Teak Foremast (-1.15) with Teal Decorative Bands & Stays to Carved Bow
  yard.rod([0, deckY, -1.15], [0, 7.65, -1.05], 0.105, TEAK_WOOD, 0.048, 12);
  [2.1, 4.6, 6.9].forEach((by) => {
    yard.ring([0, by, -1.15 + ((by - deckY) / 6.6) * 0.1], 0.095, 0.025, TEAL_ACCENT, [Math.PI / 2, 0, 0]);
  });

  // Rigging Stays (Forestay to Carved Linggi + Twin Shrouds to Hull Bulwark)
  yard.wire(
    [
      [0, 7.25, -1.06],
      [0, 3.65, -6.32],
    ],
    0.018,
    ROPE_HEMP,
    8,
  );
  ([-1, 1] as const).forEach((s) => {
    yard.wire(
      [
        [s * 0.06, 7.1, -1.07],
        [s * halfBeamAt(-1.2) * 0.92, sheerYAt(-1.2), -1.2],
      ],
      0.016,
      ROPE_HEMP,
      8,
    );
    yard.wire(
      [
        [s * 0.06, 7.1, -1.07],
        [s * halfBeamAt(-0.1) * 0.92, sheerYAt(-0.1), -0.1],
      ],
      0.016,
      ROPE_HEMP,
      8,
    );
  });

  // Slender Wooden Aft Signal Mast over Wheelhouse Roof + Yardarm
  yard.rod([0, deckY + 1.9, 2.35], [0, deckY + 4.05, 2.45], 0.042, TEAK_WOOD, 0.022, 8);
  yard.rod([-0.72, deckY + 3.45, 2.42], [0.72, deckY + 3.45, 2.42], 0.024, TEAK_WOOD, 0.024, 6);
}

/**
 * Builds an authentic Nusantara traditional carved-linggi Indonesian fishing boat
 * inspired by the timber hull/teak wheelhouse/teal trim reference model, shaded with
 * the Storm Passage marine weathering & night lighting shader.
 */
export function buildNusantaraTraditionalBoat(
  reg: ThemeReactiveMaterials,
  options: NusantaraBoatOptions = {},
): NusantaraBoatHandle {
  const [px, py, pz] = options.position ?? [0, 0, 0];
  const headingRad = options.headingRad ?? 0;
  const shipScale = options.scale ?? 1;

  const root = new THREE.Group();
  root.position.set(px, py, pz);

  const boat = new THREE.Group();
  boat.position.y = -0.04;
  boat.rotation.y = headingRad;
  if (shipScale !== 1) boat.scale.setScalar(shipScale);
  root.add(boat);

  // Align (-Z bow, +Z stern) to (+X bow, -X stern)
  const modelGroup = new THREE.Group();
  modelGroup.rotation.y = -Math.PI / 2;
  modelGroup.scale.setScalar(0.84);
  boat.add(modelGroup);

  const yard = new BoatYardGeometryBuilder();
  buildNusantaraHullAndSuperstructure(yard);
  const shipGeo = yard.finish();
  reg.disposables.geometries.push(shipGeo);

  const finish = createBoatFinishMaterial(reg, 0);
  const hullMesh = new THREE.Mesh(shipGeo, finish.material);
  hullMesh.castShadow = true;
  hullMesh.receiveShadow = true;
  modelGroup.add(hullMesh);

  // Night warm cabin window glow halo sprite
  const glowTex = createWaterReflectionTexture(reg);
  const haloMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: "#ffbe5c",
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  reg.disposables.materials.push(haloMat);

  const cabHalo = new THREE.Sprite(haloMat);
  cabHalo.position.set(0, 2.25, 1.25);
  cabHalo.scale.set(4.0, 2.4, 1);
  modelGroup.add(cabHalo);

  const worldMatInv = new THREE.Matrix3();
  const hullOriginWorld = new THREE.Vector3();

  return {
    group: root,
    setNightAmount(nightAmt: number) {
      finish.setNightAmount(nightAmt);
      haloMat.opacity = THREE.MathUtils.smoothstep(nightAmt, 0.15, 0.9) * 0.36;
    },
    setLightingDirections(sunDir: THREE.Vector3, moonDir: THREE.Vector3) {
      finish.setLightDirs(sunDir, moonDir);
    },
    update(elapsed: number, worldX: number, worldZ: number, heading: number) {
      const motion = sampleOceanWaveMotion(worldX, worldZ, elapsed, heading);
      boat.position.y = -0.04 + motion.y * 0.72;
      boat.rotation.z = motion.pitch + Math.sin(elapsed * 0.92) * 0.015;
      boat.rotation.x = motion.roll + Math.sin(elapsed * 0.78) * 0.012;

      modelGroup.updateWorldMatrix(true, false);
      hullOriginWorld.setFromMatrixPosition(modelGroup.matrixWorld);
      finish.uHull.copy(hullOriginWorld);
      worldMatInv.setFromMatrix4(modelGroup.matrixWorld).invert();
      finish.toHull.copy(worldMatInv);
    },
  };
}
