import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  buildStylizedFish,
  type ThemeReactiveMaterials,
} from "./isometricHelpers";
import { createCorrugatedCladdingMaps } from "./portPbrTextures";

/**
 * Builds a moored D609-style traditional Indonesian fishing boat scaled to (length, beam),
 * aligned with bow along -Z so it fits directly into existing harbor berth transforms.
 */
export function buildMooredVessel(
  reg: ThemeReactiveMaterials,
  hullMat: THREE.Material,
  _whiteMat: THREE.Material,
  windowMat: THREE.Material,
  crateMat: THREE.Material,
  length: number,
  beam: number,
): THREE.Group {
  const ship = new THREE.Group();

  // Internal boat built along +X (bow) -> rotated +PI/2 so bow points along -Z
  const boat = new THREE.Group();
  const scaleX = length / 10;
  const scaleZ = beam / 3.0;
  const scaleY = (scaleX + scaleZ) * 0.5;
  boat.scale.set(scaleX, scaleY, scaleZ);
  boat.position.y = 0.66 * scaleY;
  boat.rotation.y = Math.PI / 2;
  ship.add(boat);

  const L = 10;
  const PI = Math.PI;
  const V3 = THREE.Vector3;
  const T = (t: number) => 1.25 * Math.pow(t, 5) + 0.18 * (1 - t) * (1 - t);
  const K = (t: number) =>
    t < 0.5
      ? -(0.8 + 0.8 * Math.sin((t / 0.5) * (PI / 2)))
      : -(0.1 + 1.5 * Math.pow(Math.cos(((t - 0.5) / 0.5) * (PI / 2)), 0.7));
  const B = (t: number) =>
    1.5 *
    (t < 0.45
      ? 0.55 + 0.45 * Math.sin((t / 0.45) * (PI / 2))
      : Math.pow(Math.cos(((t - 0.45) / 0.55) * (PI / 2)), 0.9));
  const PR = (v: number) => Math.pow(Math.sin((v * PI) / 2), 0.55);
  const P = (t: number, v: number, s: number) => {
    const k = K(t);
    const y = k + v * (T(t) - k);
    return new V3((t - 0.5) * L + 0.6 * Math.pow(t, 8) * v, y, s * B(t) * PR(v));
  };
  const deckY = (t: number) => P(t, 0.72, 0).y;

  const makeMat = (color: number, roughness = 0.8, metalness = 0) => {
    const mat = new THREE.MeshStandardMaterial({ color, roughness, metalness });
    reg.disposables.materials.push(mat);
    return mat;
  };

  const mRed = makeMat(0x9a4a2c, 0.8);
  const mIn = makeMat(0x3b3328, 0.9);
  mIn.side = THREE.BackSide;
  const mDeck = makeMat(0x6e5439, 0.9);
  mDeck.side = THREE.DoubleSide;
  const mWood = makeMat(0xb99a6a, 0.7);
  const mCream = makeMat(0xd9c9a0, 0.8);
  const mLight = makeMat(0xefe6cf, 0.7);
  const mRoof = makeMat(0x33474a, 0.7);
  const mDark = makeMat(0x2b2b2b, 0.7);
  const mMast = makeMat(0x7a5a40, 0.8);
  const mRig = makeMat(0x3b2f27, 0.9);
  const mFend = makeMat(0xc27846, 0.9);

  const surf = (
    fn: (u: number, v: number) => THREE.Vector3,
    nu: number,
    nv: number,
    flip: boolean,
    mat: THREE.Material,
    back?: THREE.Material,
  ) => {
    const pos: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i <= nu; i++) {
      for (let j = 0; j <= nv; j++) {
        const p = fn(i / nu, j / nv);
        pos.push(p.x, p.y, p.z);
      }
    }
    for (let i = 0; i < nu; i++) {
      for (let j = 0; j < nv; j++) {
        const a = i * (nv + 1) + j;
        const b = a + nv + 1;
        if (flip) idx.push(a, a + 1, b, a + 1, b + 1, b);
        else idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    reg.disposables.geometries.push(g);
    const m = new THREE.Mesh(g, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    boat.add(m);
    if (back) boat.add(new THREE.Mesh(g, back));
  };

  // Sculpted two-tone hull + closed stern + solid wooden deck
  [1, -1].forEach((s) => {
    surf((u, v) => P(u, 0.4 * v, s), 32, 4, s < 0, mRed, mIn);
    surf((u, v) => P(u, 0.4 + 0.6 * v, s), 32, 6, s < 0, hullMat, mIn);
  });
  surf((u, v) => P(0, 0.4 * v, -1 + 2 * u), 6, 4, false, mRed);
  surf((u, v) => P(0, 0.4 + 0.6 * v, -1 + 2 * u), 6, 6, false, hullMat);
  surf((u, v) => P(u, 0.72, -1 + 2 * v), 32, 4, true, mDeck);

  // Gunwale & rubbing strake tubes
  const edge = (v: number, s: number, o = 0) => {
    const a: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      const p = P(i / 24, v, s);
      p.z += s * o;
      a.push(p);
    }
    return a;
  };
  const tube = (pts: THREE.Vector3[], r: number, mat: THREE.Material, seg = 36) => {
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, 6, false);
    reg.disposables.geometries.push(geo);
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    boat.add(m);
  };
  [1, -1].forEach((s) => {
    tube(edge(1, s), 0.06, mWood);
    tube(edge(0.62, s, 0.01), 0.045, mWood);
  });
  tube([P(0, 1, -1), P(0, 1, 0), P(0, 1, 1)], 0.06, mWood, 6);

  // Cream wooden cabin with framed windows & dark roof + smokestack
  const box = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    par?: THREE.Object3D,
  ) => {
    const geo = new THREE.BoxGeometry(w, h, d);
    reg.disposables.geometries.push(geo);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    (par || boat).add(m);
  };

  const cab = new THREE.Group();
  cab.position.set(-0.1, 0, 0);
  boat.add(cab);
  box(3.3, 1.5, 1.95, 0, 0.35, 0, mCream, cab);
  box(3.6, 0.12, 2.15, 0, 1.15, 0, mRoof, cab);
  [1, -1].forEach((s) => {
    [-1.1, -0.38, 0.35, 1.08].forEach((x) => {
      box(0.48, 0.48, 0.06, x, 0.62, s * 0.99, mLight, cab);
      box(0.36, 0.36, 0.08, x, 0.62, s * 0.995, windowMat, cab);
    });
  });

  const chGeo = new THREE.CylinderGeometry(0.15, 0.16, 0.5, 12);
  reg.disposables.geometries.push(chGeo);
  const ch = new THREE.Mesh(chGeo, mDark);
  ch.position.set(-0.8, 1.45, 0);
  ch.castShadow = true;
  cab.add(ch);

  // Wooden mast + Merah-Putih Indonesian flag
  const mastGeo = new THREE.CylinderGeometry(0.05, 0.09, 5.4, 8);
  reg.disposables.geometries.push(mastGeo);
  const mast = new THREE.Mesh(mastGeo, mMast);
  mast.position.set(-2.6, 2.4, 0);
  mast.castShadow = true;
  boat.add(mast);

  const flagTex = (() => {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#e0101e";
      ctx.fillRect(0, 0, 64, 32);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 32, 64, 32);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  })();
  const flagGeo = new THREE.PlaneGeometry(1.0, 0.52);
  flagGeo.translate(-0.5, 0, 0);
  const flagMat = new THREE.MeshStandardMaterial({
    map: flagTex,
    roughness: 0.75,
    side: THREE.DoubleSide,
  });
  reg.disposables.geometries.push(flagGeo);
  reg.disposables.materials.push(flagMat);
  reg.disposables.textures.push(flagTex);
  const flag = new THREE.Mesh(flagGeo, flagMat);
  flag.position.set(-2.6, 4.82, 0);
  boat.add(flag);

  // Simple rigging stays
  const UY = new V3(0, 1, 0);
  const cylG = new THREE.CylinderGeometry(1, 1, 1, 5);
  reg.disposables.geometries.push(cylG);
  const addStay = (a: THREE.Vector3, b: THREE.Vector3) => {
    const d = b.clone().sub(a);
    const len = d.length();
    const m = new THREE.Mesh(cylG, mRig);
    m.position.copy(a).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(UY, d.normalize());
    m.scale.set(0.015, len, 0.015);
    boat.add(m);
  };
  const mastTop = new V3(-2.6, 4.95, 0);
  [1, -1].forEach((s) => {
    addStay(mastTop, P(0.05, 1, s));
    addStay(mastTop, P(0.26, 1, s));
  });
  addStay(mastTop, P(1, 1, 0));

  // Side fenders & deck crate
  const fendGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.4, 8);
  reg.disposables.geometries.push(fendGeo);
  [0.12, 0.35, 0.55].forEach((t) =>
    [1, -1].forEach((s) => {
      const p = P(t, 0.52, s);
      p.z += s * 0.11;
      const f = new THREE.Mesh(fendGeo, mFend);
      f.position.copy(p);
      boat.add(f);
    }),
  );

  box(0.85, 0.38, 0.7, -3.3, deckY(0.16) + 0.19, 0.2, crateMat);

  return ship;
}

export function buildFishCrate(
  reg: ThemeReactiveMaterials,
  trayMat: THREE.Material,
  fishMat: THREE.Material,
  finMat: THREE.Material,
  fishScale = 1.0,
): THREE.Group {
  const group = new THREE.Group();

  // Low shallow open unloading tray so fishes inside are unmistakably visible from above
  const tubGeo = new RoundedBoxGeometry(0.68, 0.14, 0.5, 3, 0.04);
  const tub = new THREE.Mesh(tubGeo, trayMat);
  tub.position.y = 0.07;
  tub.castShadow = true;
  tub.receiveShadow = true;
  group.add(tub);

  const f1 = buildStylizedFish(reg, fishMat, finMat);
  f1.scale.setScalar(1.12 * fishScale);
  f1.position.set(0.02, 0.21, -0.09);
  f1.rotation.set(-Math.PI * 0.36, 0.14, 0.05);
  group.add(f1);

  const f2 = buildStylizedFish(reg, fishMat, finMat);
  f2.scale.setScalar(0.98 * fishScale);
  f2.position.set(-0.03, 0.22, 0.1);
  f2.rotation.set(-Math.PI * 0.36, -0.22, -0.08);
  group.add(f2);

  reg.disposables.geometries.push(tubGeo);
  return group;
}

/**
 * Builds a sleek parametric sculpted hull (shared by cargo freighter and tugboat)
 * aligned with bow at -Z and stern at +Z.
 */
export function buildSculptedBoatHull(
  reg: ThemeReactiveMaterials,
  parent: THREE.Group,
  length: number,
  halfBeam: number,
  lowerMat: THREE.Material,
  upperMat: THREE.Material,
  deckMat: THREE.Material,
  bowSheerBoost = 0.45,
) {
  const segsZ = 28;
  const PI = Math.PI;
  const sample = (t: number) => {
    const z = (t - 0.5) * length;
    const beamF =
      t < 0.45
        ? Math.pow(Math.max(0, Math.sin((t / 0.45) * (PI / 2))), 0.85)
        : Math.max(0, Math.cos(((t - 0.45) / 0.55) * (PI / 2) * 0.72));
    const hb = Math.max(0.03, halfBeam * beamF);
    const sheerY =
      0.95 + Math.pow(Math.max(0, 1 - t), 2.3) * bowSheerBoost + Math.pow(Math.max(0, t), 2.2) * 0.16;
    const keelY = -0.35 + Math.pow(Math.max(0, 1 - t), 3.0) * 0.22;
    return { z, hb, sheerY, keelY };
  };

  const addBand = (vMin: number, vMax: number, mat: THREE.Material) => {
    const pos: number[] = [];
    const idx: number[] = [];
    const segsV = 4;
    ([-1, 1] as const).forEach((side) => {
      const base = pos.length / 3;
      for (let iz = 0; iz <= segsZ; iz++) {
        const { z, hb, sheerY, keelY } = sample(iz / segsZ);
        for (let iv = 0; iv <= segsV; iv++) {
          const v = THREE.MathUtils.lerp(vMin, vMax, iv / segsV);
          const flare = Math.pow(v, 0.52);
          pos.push(side * hb * flare, THREE.MathUtils.lerp(keelY, sheerY, v), z);
        }
      }
      const stride = segsV + 1;
      for (let iz = 0; iz < segsZ; iz++) {
        for (let iv = 0; iv < segsV; iv++) {
          const a = base + iz * stride + iv;
          const b = a + 1;
          const c = a + stride;
          const d = c + 1;
          if (side === 1) idx.push(a, c, b, b, c, d);
          else idx.push(a, b, c, b, d, c);
        }
      }
    });
    // Close stern transom (t = 1)
    const tBase = pos.length / 3;
    const { z: sz, hb: shb, sheerY: sSheer, keelY: sKeel } = sample(1);
    for (let iv = 0; iv <= segsV; iv++) {
      const v = THREE.MathUtils.lerp(vMin, vMax, iv / segsV);
      const x = shb * Math.pow(v, 0.52);
      const y = THREE.MathUtils.lerp(sKeel, sSheer, v);
      pos.push(-x, y, sz, x, y, sz);
    }
    for (let iv = 0; iv < segsV; iv++) {
      const a = tBase + iv * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    reg.disposables.geometries.push(geo);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
  };

  addBand(0, 0.42, lowerMat);
  addBand(0.42, 1.0, upperMat);

  // Solid deck sealing hull at v = 0.84
  const dPos: number[] = [];
  const dIdx: number[] = [];
  const dFlare = Math.pow(0.84, 0.52);
  for (let iz = 0; iz <= segsZ; iz++) {
    const { z, hb, sheerY, keelY } = sample(iz / segsZ);
    const y = THREE.MathUtils.lerp(keelY, sheerY, 0.84);
    const ex = hb * dFlare * 1.01;
    dPos.push(-ex, y, z, 0, y + 0.03, z, ex, y, z);
  }
  for (let iz = 0; iz < segsZ; iz++) {
    const r0 = iz * 3;
    const r1 = (iz + 1) * 3;
    dIdx.push(r0, r1, r0 + 1, r0 + 1, r1, r1 + 1, r0 + 1, r1 + 1, r0 + 2, r0 + 2, r1 + 1, r1 + 2);
  }
  const dGeo = new THREE.BufferGeometry();
  dGeo.setAttribute("position", new THREE.Float32BufferAttribute(dPos, 3));
  dGeo.setIndex(dIdx);
  dGeo.computeVertexNormals();
  reg.disposables.geometries.push(dGeo);
  const deckMesh = new THREE.Mesh(dGeo, deckMat);
  deckMesh.receiveShadow = true;
  parent.add(deckMesh);
}

/**
 * Builds a coastal cargo / reefer freighter ("TOL LAUT" style) with a sculpted hull,
 * tiered white aft bridge, orange deck cranes, and stacked containers.
 */
export function buildCargoFreighterVessel(
  reg: ThemeReactiveMaterials,
  whiteMat: THREE.Material,
  windowMat: THREE.Material,
  orangeMat: THREE.Material,
): THREE.Group {
  const ship = new THREE.Group();

  const hullTex = createCorrugatedCladdingMaps(reg, "#1c2734", 8, 2, 1);
  const darkHullMat = new THREE.MeshStandardMaterial({
    color: "#222e3d",
    bumpMap: hullTex.bumpMap,
    bumpScale: 0.014,
    roughness: 0.68,
    metalness: 0.25,
    side: THREE.DoubleSide,
  });
  const redBootMat = new THREE.MeshStandardMaterial({
    color: "#7f2d24",
    roughness: 0.78,
    metalness: 0.12,
    side: THREE.DoubleSide,
  });
  const deckGreyMat = new THREE.MeshStandardMaterial({
    color: "#3f4a56",
    bumpMap: hullTex.bumpMap,
    bumpScale: 0.015,
    roughness: 0.88,
    side: THREE.DoubleSide,
  });
  const hatchTex = createCorrugatedCladdingMaps(reg, "#9ca6b0", 16, 1, 1);
  const hatchMat = new THREE.MeshStandardMaterial({
    map: hatchTex.map,
    bumpMap: hatchTex.bumpMap,
    bumpScale: 0.02,
    roughness: 0.78,
    metalness: 0.25,
  });
  const redContTex = createCorrugatedCladdingMaps(reg, "#8b2e26", 18, 1, 1);
  const blueContTex = createCorrugatedCladdingMaps(reg, "#1f4970", 18, 1, 1);
  const greenContTex = createCorrugatedCladdingMaps(reg, "#38523d", 18, 1, 1);
  const redContMat = new THREE.MeshStandardMaterial({
    map: redContTex.map,
    bumpMap: redContTex.bumpMap,
    bumpScale: 0.025,
    roughness: 0.72,
    metalness: 0.28,
  });
  const blueContMat = new THREE.MeshStandardMaterial({
    map: blueContTex.map,
    bumpMap: blueContTex.bumpMap,
    bumpScale: 0.025,
    roughness: 0.72,
    metalness: 0.28,
  });
  const greenContMat = new THREE.MeshStandardMaterial({
    map: greenContTex.map,
    bumpMap: greenContTex.bumpMap,
    bumpScale: 0.025,
    roughness: 0.72,
    metalness: 0.28,
  });
  reg.disposables.materials.push(
    darkHullMat,
    redBootMat,
    deckGreyMat,
    hatchMat,
    redContMat,
    blueContMat,
    greenContMat,
  );

  buildSculptedBoatHull(reg, ship, 15.6, 2.35, redBootMat, darkHullMat, deckGreyMat, 0.78);

  // Steel hatch coamings along foredeck
  const hatchGeo = new THREE.BoxGeometry(2.75, 0.36, 3.05);
  [-2.9, 0.75].forEach((hz) => {
    const h = new THREE.Mesh(hatchGeo, hatchMat);
    h.position.set(0, 1.32, hz);
    h.castShadow = true;
    h.receiveShadow = true;
    ship.add(h);
  });

  // Corrugated ISO reefer & cargo containers stacked on hatches
  const contGeo = new THREE.BoxGeometry(1.18, 0.86, 2.45);
  const contConfigs: Array<[number, number, number, THREE.Material]> = [
    [-0.64, 1.92, -2.9, redContMat],
    [0.64, 1.92, -2.9, blueContMat],
    [-0.64, 1.92, 0.75, greenContMat],
    [0.64, 1.92, 0.75, redContMat],
    [-0.64, 2.78, 0.75, blueContMat],
    [0.64, 2.78, 0.75, hatchMat],
  ];
  contConfigs.forEach(([x, y, z, mat]) => {
    const c = new THREE.Mesh(contGeo, mat);
    c.position.set(x, y, z);
    c.castShadow = true;
    c.receiveShadow = true;
    ship.add(c);
  });

  // Two hydraulic shipboard cargo derrick cranes
  const cranePostGeo = new THREE.CylinderGeometry(0.18, 0.22, 1.95, 10);
  const craneArmGeo = new THREE.BoxGeometry(0.2, 0.2, 3.3);
  [-1.15, 2.45].forEach((cz) => {
    const post = new THREE.Mesh(cranePostGeo, orangeMat);
    post.position.set(1.26, 2.15, cz);
    post.castShadow = true;
    ship.add(post);

    const arm = new THREE.Mesh(craneArmGeo, orangeMat);
    arm.position.set(0.65, 3.38, cz - 1.15);
    arm.rotation.set(-0.34, 0.35, 0);
    arm.castShadow = true;
    ship.add(arm);
  });

  // Multi-deck aft navigation bridge superstructure (+Z)
  const bridge1Geo = new THREE.BoxGeometry(3.25, 1.65, 2.6);
  const bridge1 = new THREE.Mesh(bridge1Geo, whiteMat);
  bridge1.position.set(0, 2.02, 4.7);
  bridge1.castShadow = true;
  bridge1.receiveShadow = true;
  ship.add(bridge1);

  const bridge2Geo = new THREE.BoxGeometry(2.85, 1.18, 2.05);
  const bridge2 = new THREE.Mesh(bridge2Geo, whiteMat);
  bridge2.position.set(0, 3.42, 4.75);
  bridge2.castShadow = true;
  bridge2.receiveShadow = true;
  ship.add(bridge2);

  const winBandGeo = new THREE.BoxGeometry(2.92, 0.42, 2.12);
  const winBand = new THREE.Mesh(winBandGeo, windowMat);
  winBand.position.set(0, 3.55, 4.75);
  ship.add(winBand);

  const funnelGeo = new THREE.CylinderGeometry(0.28, 0.34, 1.25, 12);
  const funnel = new THREE.Mesh(funnelGeo, orangeMat);
  funnel.position.set(0, 4.55, 5.45);
  funnel.castShadow = true;
  ship.add(funnel);

  const mastGeo = new THREE.CylinderGeometry(0.05, 0.08, 1.95, 8);
  const mast = new THREE.Mesh(mastGeo, darkHullMat);
  mast.position.set(0, 4.95, 4.45);
  ship.add(mast);

  reg.disposables.geometries.push(
    hatchGeo,
    contGeo,
    cranePostGeo,
    craneArmGeo,
    bridge1Geo,
    bridge2Geo,
    winBandGeo,
    funnelGeo,
    mastGeo,
  );

  return ship;
}

/**
 * Builds a harbor tugboat / support vessel with a sculpted hull,
 * rubber bow fenders, tiered white/crimson wheelhouse, and twin funnels.
 */
export function buildTugboatVessel(
  reg: ThemeReactiveMaterials,
  whiteMat: THREE.Material,
  windowMat: THREE.Material,
  accentMat: THREE.Material,
): THREE.Group {
  const ship = new THREE.Group();

  const hullMat = new THREE.MeshStandardMaterial({
    color: "#1e2732",
    roughness: 0.72,
    metalness: 0.24,
    side: THREE.DoubleSide,
  });
  const trimRedMat = new THREE.MeshStandardMaterial({
    color: "#8f2c23",
    roughness: 0.74,
    metalness: 0.14,
    side: THREE.DoubleSide,
  });
  const deckMat = new THREE.MeshStandardMaterial({
    color: "#36414d",
    roughness: 0.88,
    side: THREE.DoubleSide,
  });
  const rubberMat = new THREE.MeshStandardMaterial({
    color: "#16191d",
    roughness: 0.92,
  });
  reg.disposables.materials.push(hullMat, trimRedMat, deckMat, rubberMat);

  buildSculptedBoatHull(reg, ship, 8.2, 1.62, trimRedMat, hullMat, deckMat, 0.45);

  // Heavy rubber tire fenders mounted along both sides & pushing bow
  const tireGeo = new THREE.TorusGeometry(0.24, 0.09, 8, 14);
  [-1.8, -0.5, 0.8, 2.0].forEach((tz) => {
    [1.58, -1.58].forEach((tx) => {
      const tire = new THREE.Mesh(tireGeo, rubberMat);
      tire.position.set(tx, 0.62, tz);
      tire.rotation.y = Math.PI / 2;
      tire.castShadow = true;
      ship.add(tire);
    });
  });

  // Tiered wheelhouse forward-midships
  const cab1Geo = new THREE.BoxGeometry(1.92, 1.15, 2.25);
  const cab1 = new THREE.Mesh(cab1Geo, whiteMat);
  cab1.position.set(0, 1.48, -0.45);
  cab1.castShadow = true;
  ship.add(cab1);

  const cab2Geo = new THREE.BoxGeometry(1.58, 0.92, 1.62);
  const cab2 = new THREE.Mesh(cab2Geo, whiteMat);
  cab2.position.set(0, 2.5, -0.45);
  cab2.castShadow = true;
  ship.add(cab2);

  const winGeo = new THREE.BoxGeometry(1.64, 0.36, 1.68);
  const win = new THREE.Mesh(winGeo, windowMat);
  win.position.set(0, 2.6, -0.45);
  ship.add(win);

  const mastGeo = new THREE.CylinderGeometry(0.04, 0.07, 1.45, 8);
  const mast = new THREE.Mesh(mastGeo, accentMat);
  mast.position.set(0, 3.62, -0.45);
  ship.add(mast);

  const funnelGeo = new THREE.CylinderGeometry(0.15, 0.18, 0.82, 10);
  [-0.46, 0.46].forEach((fx) => {
    const f = new THREE.Mesh(funnelGeo, trimRedMat);
    f.position.set(fx, 1.98, 0.92);
    f.castShadow = true;
    ship.add(f);
  });

  reg.disposables.geometries.push(tireGeo, cab1Geo, cab2Geo, winGeo, mastGeo, funnelGeo);

  return ship;
}
