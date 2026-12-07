import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  createBrandPlaqueTexture,
  createGroundLabelTexture,
  createIotScreenTexture,
  createRoofRingTexture,
  createRoundedRectShape,
  createVerticalPylonTexture,
  type ThemeReactiveMaterials,
} from "./isometricHelpers";
import { buildFishCrate, buildMooredVessel } from "./portHarborVessels";

export { buildFishCrate, buildMooredVessel };

export const HARBOR_HUB_ORIGIN = new THREE.Vector3(28, 0, -32);
export const QUAY_TOP_Y = 0.91;

export interface PortHarborMaterials {
  pylonMat: THREE.MeshStandardMaterial;
  slateMat: THREE.MeshStandardMaterial;
  fishBodyMat: THREE.MeshStandardMaterial;
  fishFinMat: THREE.MeshStandardMaterial;
  iotScreenMat: THREE.MeshStandardMaterial;
}

export interface PortHarborStructuresResult {
  radarPivot: THREE.Group;
  weighedFishCrate: THREE.Group;
  vessel1: THREE.Group;
  vessel2: THREE.Group;
  materials: PortHarborMaterials;
}

export function buildPortHarborStructures(
  reg: ThemeReactiveMaterials,
  root: THREE.Group,
): PortHarborStructuresResult {
  const concreteMat = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    map: reg.concreteDayTex,
    roughness: 0.9,
    metalness: 0.02,
  });
  reg.concreteMats.push(concreteMat);

  const whiteMat = new THREE.MeshStandardMaterial({
    color: "#f8fafc",
    roughness: 0.84,
    metalness: 0.02,
  });
  reg.whiteWallMats.push(whiteMat);

  const windowMat = new THREE.MeshStandardMaterial({
    color: "#0f1e36",
    roughness: 0.28,
    metalness: 0.12,
  });
  reg.windowMats.push(windowMat);

  const pylonMat = new THREE.MeshStandardMaterial({
    color: "#f97316",
    roughness: 0.78,
    metalness: 0.04,
  });
  reg.pylonMats.push(pylonMat);

  const skylightMat = new THREE.MeshStandardMaterial({
    color: "#1e3a5f",
    emissive: "#0284c7",
    emissiveIntensity: 0.16,
    roughness: 0.25,
  });
  reg.skylightMats.push(skylightMat);

  const navyMat = new THREE.MeshStandardMaterial({ color: "#1e3a8a", roughness: 0.72 });
  const slateMat = new THREE.MeshStandardMaterial({ color: "#334155", roughness: 0.82 });
  const redMat = new THREE.MeshStandardMaterial({ color: "#c8372d", roughness: 0.8 });
  const boatBlueMat = new THREE.MeshStandardMaterial({ color: "#0369a1", roughness: 0.78 });
  const blueCrateMat = new THREE.MeshStandardMaterial({ color: "#0284c7", roughness: 0.76 });
  const fishBodyMat = new THREE.MeshStandardMaterial({
    color: "#e0f2fe",
    roughness: 0.3,
    metalness: 0.2,
  });
  const fishFinMat = new THREE.MeshStandardMaterial({ color: "#0284c7", roughness: 0.5 });
  const curbMat = new THREE.MeshStandardMaterial({ color: "#e2e8f0", roughness: 0.88 });
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: "#fffbeb",
    emissive: "#fde047",
    emissiveIntensity: 0.4,
    roughness: 0.2,
  });
  reg.lampBulbMats.push(lampBulbMat);

  // 1. T-Shaped Harbor Pier & Quay Platform jutting over ocean waves (flush top at QUAY_TOP_Y = 0.91)
  const mainQuayGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(13.2, 9.6, 0.75), {
    depth: 0.78,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.08,
    bevelSegments: 3,
  });
  mainQuayGeo.rotateX(-Math.PI / 2);
  const mainQuay = new THREE.Mesh(mainQuayGeo, concreteMat);
  mainQuay.position.set(1.6, 0.05, -2.0);
  mainQuay.castShadow = true;
  mainQuay.receiveShadow = true;
  root.add(mainQuay);

  const bridgeJettyGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(5.2, 3.8, 0.35), {
    depth: 0.78,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.08,
    bevelSegments: 3,
  });
  bridgeJettyGeo.rotateX(-Math.PI / 2);
  const bridgeJetty = new THREE.Mesh(bridgeJettyGeo, concreteMat);
  bridgeJetty.position.set(-6.0, 0.05, -1.6);
  bridgeJetty.castShadow = true;
  bridgeJetty.receiveShadow = true;
  root.add(bridgeJetty);

  const outerPierGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(2.8, 10.6, 0.45), {
    depth: 0.78,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.08,
    bevelSegments: 3,
  });
  outerPierGeo.rotateX(-Math.PI / 2);
  const outerPier = new THREE.Mesh(outerPierGeo, concreteMat);
  outerPier.position.set(-8.6, 0.05, -0.6);
  outerPier.castShadow = true;
  outerPier.receiveShadow = true;
  root.add(outerPier);

  // Pier Concrete/Steel Pilings (tiang pancang) visible along outer pier & south quay walls
  const pilingGeo = new THREE.CylinderGeometry(0.22, 0.24, 1.35, 10);
  const pilingSpots: Array<[number, number]> = [
    [-9.9, -5.2],
    [-9.9, -2.0],
    [-9.9, 1.2],
    [-9.9, 4.2],
    [-7.3, 4.2],
    [-3.6, 2.7],
    [0.2, 2.7],
    [4.0, 2.7],
    [7.5, 2.7],
  ];
  pilingSpots.forEach(([x, z]) => {
    const p = new THREE.Mesh(pilingGeo, slateMat);
    p.position.set(x, 0.05, z);
    p.castShadow = true;
    root.add(p);
  });

  // Safety-Orange Marine Edge Strips, Rubber Fenders & Mooring Bollards along water edges
  const outerCurbGeo = new RoundedBoxGeometry(0.22, 0.1, 10.0, 2, 0.03);
  const outerCurb = new THREE.Mesh(outerCurbGeo, pylonMat);
  outerCurb.position.set(-9.82, QUAY_TOP_Y + 0.04, -0.6);
  root.add(outerCurb);

  const southCurbGeo = new RoundedBoxGeometry(12.4, 0.1, 0.22, 2, 0.03);
  const southCurb = new THREE.Mesh(southCurbGeo, pylonMat);
  southCurb.position.set(1.6, QUAY_TOP_Y + 0.04, 2.68);
  root.add(southCurb);

  const fenderGeo = new RoundedBoxGeometry(0.28, 0.34, 1.05, 2, 0.05);
  const bollardGeo = new THREE.CylinderGeometry(0.13, 0.17, 0.36, 12);
  [-4.0, -0.8, 2.5].forEach((zPos) => {
    const f = new THREE.Mesh(fenderGeo, slateMat);
    f.position.set(-10.08, 0.5, zPos);
    f.castShadow = true;
    root.add(f);
    const b = new THREE.Mesh(bollardGeo, slateMat);
    b.position.set(-9.45, QUAY_TOP_Y + 0.18, zPos);
    b.castShadow = true;
    root.add(b);
  });
  [-2.5, 1.2, 4.8].forEach((xPos) => {
    const f = new THREE.Mesh(fenderGeo, slateMat);
    f.position.set(xPos, 0.5, 2.88);
    f.rotation.y = Math.PI / 2;
    f.castShadow = true;
    root.add(f);
    const b = new THREE.Mesh(bollardGeo, slateMat);
    b.position.set(xPos, QUAY_TOP_Y + 0.18, 2.35);
    b.castShadow = true;
    root.add(b);
  });

  // 2. Low Maritime TPI Fish Auction Hangar (Gedung TPI & Cold Storage)
  const tpiGroup = new THREE.Group();
  tpiGroup.position.set(3.5, QUAY_TOP_Y, -3.5);
  root.add(tpiGroup);

  const hangarGeo = new RoundedBoxGeometry(6.8, 1.95, 3.6, 4, 0.3);
  const hangarMesh = new THREE.Mesh(hangarGeo, whiteMat);
  hangarMesh.position.y = 0.98;
  hangarMesh.castShadow = true;
  hangarMesh.receiveShadow = true;
  tpiGroup.add(hangarMesh);

  const roofTrimGeo = new RoundedBoxGeometry(7.1, 0.24, 3.9, 3, 0.1);
  const roofTrim = new THREE.Mesh(roofTrimGeo, navyMat);
  roofTrim.position.y = 1.98;
  roofTrim.castShadow = true;
  tpiGroup.add(roofTrim);

  const skyGeo = new RoundedBoxGeometry(1.15, 0.14, 1.65, 2, 0.05);
  [-2.1, -0.7, 0.7, 2.1].forEach((xPos) => {
    const sk = new THREE.Mesh(skyGeo, skylightMat);
    sk.position.set(xPos, 2.12, 0);
    tpiGroup.add(sk);
  });

  const awningGeo = new RoundedBoxGeometry(4.4, 0.18, 1.1, 2, 0.06);
  const awning = new THREE.Mesh(awningGeo, whiteMat);
  awning.position.set(-0.2, 1.38, 2.18);
  awning.castShadow = true;
  tpiGroup.add(awning);

  // 3. Compact Harbormaster Watchtower (Syahbandar) + Orange Telemetry Pylon
  const watchGroup = new THREE.Group();
  watchGroup.position.set(-1.6, QUAY_TOP_Y, -3.9);
  root.add(watchGroup);

  const towerGeo = new RoundedBoxGeometry(2.45, 3.65, 2.35, 5, 0.34);
  const tower = new THREE.Mesh(towerGeo, whiteMat);
  tower.position.y = 1.82;
  tower.castShadow = true;
  tower.receiveShadow = true;
  watchGroup.add(tower);

  const deckWinGeo = new RoundedBoxGeometry(2.52, 0.46, 2.42, 4, 0.2);
  const deckWin = new THREE.Mesh(deckWinGeo, windowMat);
  deckWin.position.y = 2.65;
  watchGroup.add(deckWin);

  const lowerBandGeo = new RoundedBoxGeometry(2.5, 0.26, 2.4, 4, 0.16);
  const lowerBand = new THREE.Mesh(lowerBandGeo, windowMat);
  lowerBand.position.y = 1.45;
  watchGroup.add(lowerBand);

  const plaqueDayTex = createBrandPlaqueTexture("TPI · FP", "#f97316", "#0f172a");
  const plaqueNightTex = createBrandPlaqueTexture("TPI · FP", "#fb923c", "#f8fafc");
  const plaqueMat = new THREE.MeshBasicMaterial({ map: plaqueDayTex, transparent: true });
  const plaqueGeo = new THREE.PlaneGeometry(1.7, 0.52);
  const plaque = new THREE.Mesh(plaqueGeo, plaqueMat);
  plaque.position.set(0, 3.22, 1.19);
  watchGroup.add(plaque);
  reg.labelPlanes.push({ mesh: plaque, dayTex: plaqueDayTex, nightTex: plaqueNightTex });

  const roofTex = createRoofRingTexture("TPI", "#2563eb", "#f97316");
  const roofMat = new THREE.MeshBasicMaterial({ map: roofTex, transparent: true });
  const roofGeo = new THREE.PlaneGeometry(1.45, 1.45);
  const roofRing = new THREE.Mesh(roofGeo, roofMat);
  roofRing.position.set(0, 3.66, 0);
  roofRing.rotation.x = -Math.PI / 2;
  watchGroup.add(roofRing);

  const radarPivot = new THREE.Group();
  radarPivot.position.set(0, 3.92, 0);
  watchGroup.add(radarPivot);
  const radarMastGeo = new THREE.CylinderGeometry(0.06, 0.08, 0.4, 8);
  const radarMast = new THREE.Mesh(radarMastGeo, slateMat);
  radarMast.position.y = -0.1;
  radarPivot.add(radarMast);
  const radarBarGeo = new RoundedBoxGeometry(0.9, 0.1, 0.16, 2, 0.04);
  const radarBar = new THREE.Mesh(radarBarGeo, whiteMat);
  radarBar.castShadow = true;
  radarPivot.add(radarBar);

  const pylonTex = createVerticalPylonTexture(["Tercatat,", "Terukur,", "Pasti."]);
  const pylonSignMat = new THREE.MeshStandardMaterial({
    map: pylonTex,
    roughness: 0.78,
    metalness: 0.04,
  });
  const pylonGeo = new RoundedBoxGeometry(1.35, 4.45, 0.42, 3, 0.08);
  const portPylon = new THREE.Mesh(pylonGeo, [
    pylonMat,
    pylonMat,
    pylonMat,
    pylonMat,
    pylonSignMat,
    pylonMat,
  ]);
  portPylon.position.set(0.35, QUAY_TOP_Y + 2.22, -4.1);
  portPylon.rotation.y = -0.12;
  portPylon.castShadow = true;
  portPylon.receiveShadow = true;
  root.add(portPylon);

  // 4. Prominent IoT Digital Scale Station ("38.2kg") cleanly seated on QUAY_TOP_Y
  const scaleStation = new THREE.Group();
  scaleStation.position.set(-4.35, QUAY_TOP_Y, -0.55);
  root.add(scaleStation);

  const platformGeo = new RoundedBoxGeometry(1.75, 0.2, 1.5, 3, 0.06);
  const platform = new THREE.Mesh(platformGeo, slateMat);
  platform.position.y = 0.1;
  platform.castShadow = true;
  platform.receiveShadow = true;
  scaleStation.add(platform);

  const plateGeo = new RoundedBoxGeometry(1.35, 0.06, 1.15, 2, 0.03);
  const plate = new THREE.Mesh(plateGeo, curbMat);
  plate.position.set(-0.08, 0.22, 0.04);
  plate.receiveShadow = true;
  scaleStation.add(plate);

  const postGeo = new THREE.CylinderGeometry(0.08, 0.1, 1.35, 10);
  const scalePost = new THREE.Mesh(postGeo, curbMat);
  scalePost.position.set(0.66, 0.72, -0.48);
  scalePost.castShadow = true;
  scaleStation.add(scalePost);

  const housingGeo = new RoundedBoxGeometry(1.6, 0.85, 0.22, 3, 0.06);
  const housing = new THREE.Mesh(housingGeo, slateMat);
  housing.position.set(0.66, 1.56, -0.4);
  housing.rotation.set(-0.42, -0.38, 0);
  housing.castShadow = true;
  scaleStation.add(housing);

  const iotTex = createIotScreenTexture();
  const iotScreenMat = new THREE.MeshStandardMaterial({
    map: iotTex,
    emissiveMap: iotTex,
    emissive: "#ffffff",
    emissiveIntensity: 0.5,
    roughness: 0.22,
  });
  const iotScreenGeo = new THREE.PlaneGeometry(1.46, 0.72);
  const iotScreen = new THREE.Mesh(iotScreenGeo, iotScreenMat);
  iotScreen.position.set(0.61, 1.61, -0.29);
  iotScreen.rotation.set(-0.42, -0.38, 0);
  scaleStation.add(iotScreen);

  const weighedFishCrate = buildFishCrate(reg, slateMat, fishBodyMat, fishFinMat, 1.24);
  weighedFishCrate.position.set(-0.12, 0.25, 0.05);
  scaleStation.add(weighedFishCrate);

  // Dock Crate Stacks & Life Rings
  const crateGeo = new RoundedBoxGeometry(0.62, 0.38, 0.48, 3, 0.07);
  const crateStacks: Array<[number, number, number, boolean]> = [
    [-8.1, QUAY_TOP_Y + 0.19, 2.0, true],
    [-8.75, QUAY_TOP_Y + 0.19, 2.15, false],
    [-8.4, QUAY_TOP_Y + 0.57, 2.08, true],
    [-2.5, QUAY_TOP_Y + 0.19, -1.65, false],
    [-1.85, QUAY_TOP_Y + 0.19, -1.55, true],
    [2.1, QUAY_TOP_Y + 0.19, -1.3, true],
    [2.8, QUAY_TOP_Y + 0.19, -1.38, false],
  ];
  crateStacks.forEach(([x, y, z, isOrange]) => {
    const c = new THREE.Mesh(crateGeo, isOrange ? pylonMat : blueCrateMat);
    c.position.set(x, y, z);
    c.castShadow = true;
    c.receiveShadow = true;
    root.add(c);
  });

  const torusGeo = new THREE.TorusGeometry(0.2, 0.06, 8, 16);
  [
    [-8.65, QUAY_TOP_Y + 0.3, -4.6],
    [4.4, QUAY_TOP_Y + 0.3, 2.25],
  ].forEach(([x, y, z]) => {
    const ring = new THREE.Mesh(torusGeo, pylonMat);
    ring.position.set(x, y, z);
    ring.castShadow = true;
    root.add(ring);
  });

  // Two Moored Fishing Vessels docked beside T-Pier & South Quay in Wavy Sea
  const vessel1 = buildMooredVessel(reg, redMat, whiteMat, windowMat, pylonMat, 8.2, 3.1);
  vessel1.position.set(-11.8, 0, -0.9);
  root.add(vessel1);

  const vessel2 = buildMooredVessel(reg, boatBlueMat, whiteMat, windowMat, pylonMat, 7.2, 2.75);
  vessel2.position.set(1.2, 0, 4.65);
  vessel2.rotation.y = Math.PI * 0.5;
  root.add(vessel2);

  // Marine Floodlight Poles & Clear Quay Ground Quote
  const poleGeo = new THREE.CylinderGeometry(0.04, 0.06, 2.2, 8);
  const lampHeadGeo = new THREE.SphereGeometry(0.14, 10, 8);
  [
    [-8.9, -4.6],
    [-8.9, 3.6],
    [6.9, -1.2],
  ].forEach(([x, z]) => {
    const pole = new THREE.Mesh(poleGeo, slateMat);
    pole.position.set(x, QUAY_TOP_Y + 1.06, z);
    pole.castShadow = true;
    root.add(pole);
    const bulb = new THREE.Mesh(lampHeadGeo, lampBulbMat);
    bulb.position.set(x, QUAY_TOP_Y + 2.2, z);
    root.add(bulb);
  });

  const quoteDayTex = createGroundLabelTexture("Dari dermaga", "ke data.", "#334155");
  const quoteNightTex = createGroundLabelTexture("Dari dermaga", "ke data.", "#94a3b8");
  const quoteMat = new THREE.MeshBasicMaterial({ map: quoteDayTex, transparent: true, depthWrite: false });
  const quoteGeo = new THREE.PlaneGeometry(3.4, 0.96);
  const quoteMesh = new THREE.Mesh(quoteGeo, quoteMat);
  quoteMesh.position.set(5.75, QUAY_TOP_Y + 0.02, 0.88);
  quoteMesh.rotation.x = -Math.PI / 2;
  quoteMesh.rotation.z = 0.06;
  root.add(quoteMesh);
  reg.labelPlanes.push({ mesh: quoteMesh, dayTex: quoteDayTex, nightTex: quoteNightTex });

  reg.disposables.geometries.push(
    mainQuayGeo,
    bridgeJettyGeo,
    outerPierGeo,
    pilingGeo,
    outerCurbGeo,
    southCurbGeo,
    fenderGeo,
    bollardGeo,
    hangarGeo,
    roofTrimGeo,
    skyGeo,
    awningGeo,
    towerGeo,
    deckWinGeo,
    lowerBandGeo,
    plaqueGeo,
    roofGeo,
    radarMastGeo,
    radarBarGeo,
    pylonGeo,
    platformGeo,
    plateGeo,
    postGeo,
    housingGeo,
    iotScreenGeo,
    crateGeo,
    torusGeo,
    poleGeo,
    lampHeadGeo,
    quoteGeo,
  );
  reg.disposables.materials.push(
    concreteMat,
    navyMat,
    slateMat,
    redMat,
    boatBlueMat,
    blueCrateMat,
    fishBodyMat,
    fishFinMat,
    curbMat,
    pylonSignMat,
    iotScreenMat,
    plaqueMat,
    roofMat,
    quoteMat,
  );
  reg.disposables.textures.push(
    plaqueDayTex,
    plaqueNightTex,
    roofTex,
    pylonTex,
    iotTex,
    quoteDayTex,
    quoteNightTex,
  );

  return {
    radarPivot,
    weighedFishCrate,
    vessel1,
    vessel2,
    materials: {
      pylonMat,
      slateMat,
      fishBodyMat,
      fishFinMat,
      iotScreenMat,
    },
  };
}
