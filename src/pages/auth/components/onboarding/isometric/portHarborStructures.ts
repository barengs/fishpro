import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  createBrandPlaqueTexture,
  createGroundLabelTexture,
  createIotScreenDisplay,
  createRoofRingTexture,
  createRoundedRectShape,
  createVerticalPylonTexture,
  type ThemeReactiveMaterials,
} from "./isometricHelpers";
import {
  buildCargoFreighterVessel,
  buildFishCrate,
  buildMooredVessel,
  buildTugboatVessel,
} from "./portHarborVessels";

export { buildFishCrate, buildMooredVessel };

export const HARBOR_HUB_ORIGIN = new THREE.Vector3(58, 0, -48);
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
  setIotWeight: (weightKg: number, locked: boolean) => void;
  materials: PortHarborMaterials;
}

export function buildPortHarborStructures(
  reg: ThemeReactiveMaterials,
  root: THREE.Group,
): PortHarborStructuresResult {
  const concreteMat = new THREE.MeshStandardMaterial({
    color: "#cbd5e1",
    map: reg.concreteDayTex,
    roughness: 0.92,
    metalness: 0.03,
  });
  reg.concreteMats.push(concreteMat);

  const whiteMat = new THREE.MeshStandardMaterial({
    color: "#d6ccb8",
    roughness: 0.86,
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
  const slateMat = new THREE.MeshStandardMaterial({ color: "#33474a", roughness: 0.82 });
  const redMat = new THREE.MeshStandardMaterial({ color: "#2f4f52", roughness: 0.65 });
  const boatBlueMat = new THREE.MeshStandardMaterial({ color: "#264653", roughness: 0.68 });
  const pierTimberMat = new THREE.MeshStandardMaterial({ color: "#6e5439", roughness: 0.88 });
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

  // 1. Expansive T-Shaped Harbor Pier & Quay Platform (grand scale relative to vessels)
  const mainQuayGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(22.5, 13.6, 0.9), {
    depth: 0.78,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.08,
    bevelSegments: 3,
  });
  mainQuayGeo.rotateX(-Math.PI / 2);
  const mainQuay = new THREE.Mesh(mainQuayGeo, concreteMat);
  mainQuay.position.set(5.4, 0.05, -3.4);
  mainQuay.castShadow = true;
  mainQuay.receiveShadow = true;
  root.add(mainQuay);

  const bridgeJettyGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(6.8, 4.8, 0.35), {
    depth: 0.78,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.08,
    bevelSegments: 3,
  });
  bridgeJettyGeo.rotateX(-Math.PI / 2);
  const bridgeJetty = new THREE.Mesh(bridgeJettyGeo, concreteMat);
  bridgeJetty.position.set(-6.2, 0.05, -1.6);
  bridgeJetty.castShadow = true;
  bridgeJetty.receiveShadow = true;
  root.add(bridgeJetty);

  const outerPierGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(3.9, 18.8, 0.55), {
    depth: 0.78,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.08,
    bevelSegments: 3,
  });
  outerPierGeo.rotateX(-Math.PI / 2);
  const outerPier = new THREE.Mesh(outerPierGeo, concreteMat);
  outerPier.position.set(-9.1, 0.05, -1.8);
  outerPier.castShadow = true;
  outerPier.receiveShadow = true;
  root.add(outerPier);

  // Pier Concrete/Steel Pilings (tiang pancang) visible along outer pier & south quay walls
  const pilingGeo = new THREE.CylinderGeometry(0.22, 0.24, 1.35, 10);
  const pilingSpots: Array<[number, number]> = [
    [-10.95, -9.6],
    [-10.95, -6.0],
    [-10.95, -2.4],
    [-10.95, 1.2],
    [-10.95, 4.8],
    [-10.95, 7.2],
    [-7.4, 7.2],
    [-3.6, 3.4],
    [0.2, 3.4],
    [4.0, 3.4],
    [8.2, 3.4],
    [12.4, 3.4],
    [16.0, 3.4],
  ];
  pilingSpots.forEach(([x, z]) => {
    const p = new THREE.Mesh(pilingGeo, slateMat);
    p.position.set(x, 0.05, z);
    p.castShadow = true;
    root.add(p);
  });

  // Safety-Orange Marine Edge Strips, Rubber Fenders & Mooring Bollards along water edges
  const outerCurbGeo = new RoundedBoxGeometry(0.22, 0.1, 17.8, 2, 0.03);
  const outerCurb = new THREE.Mesh(outerCurbGeo, pylonMat);
  outerCurb.position.set(-10.88, QUAY_TOP_Y + 0.04, -1.8);
  root.add(outerCurb);

  const southCurbGeo = new RoundedBoxGeometry(21.6, 0.1, 0.22, 2, 0.03);
  const southCurb = new THREE.Mesh(southCurbGeo, pylonMat);
  southCurb.position.set(5.4, QUAY_TOP_Y + 0.04, 3.28);
  root.add(southCurb);

  const fenderGeo = new RoundedBoxGeometry(0.28, 0.34, 1.05, 2, 0.05);
  const bollardGeo = new THREE.CylinderGeometry(0.13, 0.17, 0.36, 12);
  [-7.2, -3.0, 1.2, 5.2].forEach((zPos) => {
    const f = new THREE.Mesh(fenderGeo, slateMat);
    f.position.set(-11.15, 0.5, zPos);
    f.castShadow = true;
    root.add(f);
    const b = new THREE.Mesh(bollardGeo, slateMat);
    b.position.set(-10.45, QUAY_TOP_Y + 0.18, zPos);
    b.castShadow = true;
    root.add(b);
  });
  [-2.5, 2.0, 6.5, 11.0, 15.0].forEach((xPos) => {
    const f = new THREE.Mesh(fenderGeo, slateMat);
    f.position.set(xPos, 0.5, 3.52);
    f.rotation.y = Math.PI / 2;
    f.castShadow = true;
    root.add(f);
    const b = new THREE.Mesh(bollardGeo, slateMat);
    b.position.set(xPos, QUAY_TOP_Y + 0.18, 2.9);
    b.castShadow = true;
    root.add(b);
  });

  // 2. Crisp Angular Anime-Style TPI & Cold Storage Harbor Building (with rooftop water tank, canopy & exterior stairs)
  const mintSteelMat = new THREE.MeshStandardMaterial({ color: "#6ec7a7", roughness: 0.75 });
  const tankGreenMat = new THREE.MeshStandardMaterial({ color: "#7cc992", roughness: 0.72 });
  const shutterMat = new THREE.MeshStandardMaterial({ color: "#8b9ca3", roughness: 0.8 });
  const sageRoofMat = new THREE.MeshStandardMaterial({ color: "#5e7d7c", roughness: 0.82 });
  reg.disposables.materials.push(mintSteelMat, tankGreenMat, shutterMat, sageRoofMat);

  const tpiGroup = new THREE.Group();
  tpiGroup.position.set(3.6, QUAY_TOP_Y, -3.5);
  root.add(tpiGroup);

  const hangarGeo = new THREE.BoxGeometry(7.0, 2.25, 3.8);
  const hangarMesh = new THREE.Mesh(hangarGeo, whiteMat);
  hangarMesh.position.y = 1.125;
  hangarMesh.castShadow = true;
  hangarMesh.receiveShadow = true;
  tpiGroup.add(hangarMesh);

  // Flat parapet roof slab + rooftop chiller units
  const roofTrimGeo = new THREE.BoxGeometry(7.35, 0.22, 4.15);
  const roofTrim = new THREE.Mesh(roofTrimGeo, sageRoofMat);
  roofTrim.position.y = 2.34;
  roofTrim.castShadow = true;
  tpiGroup.add(roofTrim);

  const skyGeo = new THREE.BoxGeometry(0.95, 0.45, 0.85);
  [-1.8, -0.4].forEach((xPos) => {
    const ac = new THREE.Mesh(skyGeo, shutterMat);
    ac.position.set(xPos, 2.68, -0.35);
    ac.castShadow = true;
    tpiGroup.add(ac);
  });

  // Signature rooftop mint-green cylindrical water/ice tank on steel platform (matching reference left art)
  const tankPlatformGeo = new THREE.BoxGeometry(1.75, 0.16, 1.75);
  const tankPlatform = new THREE.Mesh(tankPlatformGeo, slateMat);
  tankPlatform.position.set(2.05, 2.66, -0.2);
  tpiGroup.add(tankPlatform);
  const tankLegGeo = new THREE.BoxGeometry(0.12, 0.26, 0.12);
  [
    [1.35, -0.9],
    [2.75, -0.9],
    [1.35, 0.5],
    [2.75, 0.5],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(tankLegGeo, slateMat);
    leg.position.set(lx, 2.52, lz);
    tpiGroup.add(leg);
  });
  const tankGeo = new THREE.CylinderGeometry(0.68, 0.68, 1.35, 16);
  const tank = new THREE.Mesh(tankGeo, tankGreenMat);
  tank.position.set(2.05, 3.42, -0.2);
  tank.castShadow = true;
  tpiGroup.add(tank);

  // Mint-green steel loading canopy + roll-up harbor bay doors + framed upper windows
  const awningGeo = new THREE.BoxGeometry(5.1, 0.14, 1.2);
  const awning = new THREE.Mesh(awningGeo, mintSteelMat);
  awning.position.set(-0.35, 1.36, 2.45);
  awning.castShadow = true;
  tpiGroup.add(awning);

  const bayDoorGeo = new THREE.BoxGeometry(1.25, 1.15, 0.08);
  [-2.1, -0.45, 1.2].forEach((bx) => {
    const door = new THREE.Mesh(bayDoorGeo, shutterMat);
    door.position.set(bx, 0.58, 1.92);
    tpiGroup.add(door);
  });

  const tpiWinGeo = new THREE.BoxGeometry(1.15, 0.36, 0.08);
  [-2.1, -0.45, 1.2, 2.55].forEach((wx) => {
    const win = new THREE.Mesh(tpiWinGeo, windowMat);
    win.position.set(wx, 1.82, 1.92);
    tpiGroup.add(win);
  });

  // Mint-green exterior staircase on right side of TPI building
  const stairStepGeo = new THREE.BoxGeometry(0.65, 0.16, 0.32);
  for (let i = 0; i < 6; i++) {
    const st = new THREE.Mesh(stairStepGeo, mintSteelMat);
    st.position.set(3.85, 0.18 + i * 0.34, 1.4 - i * 0.34);
    st.castShadow = true;
    tpiGroup.add(st);
  }
  reg.disposables.geometries.push(
    tankPlatformGeo,
    tankLegGeo,
    tankGeo,
    bayDoorGeo,
    tpiWinGeo,
    stairStepGeo,
  );

  // 3. Crisp Angular Anime-Style Harbormaster Office (Syahbandar) + Balcony & Radar
  const watchGroup = new THREE.Group();
  watchGroup.position.set(-1.75, QUAY_TOP_Y, -3.85);
  root.add(watchGroup);

  const towerGeo = new THREE.BoxGeometry(2.65, 3.35, 2.45);
  const tower = new THREE.Mesh(towerGeo, whiteMat);
  tower.position.y = 1.68;
  tower.castShadow = true;
  tower.receiveShadow = true;
  watchGroup.add(tower);

  const watchRoofGeo = new THREE.BoxGeometry(2.9, 0.2, 2.7);
  const watchRoof = new THREE.Mesh(watchRoofGeo, sageRoofMat);
  watchRoof.position.y = 3.45;
  watchRoof.castShadow = true;
  watchGroup.add(watchRoof);

  // Balcony ledge on front-left facade
  const balconyGeo = new THREE.BoxGeometry(1.5, 0.14, 0.65);
  const balcony = new THREE.Mesh(balconyGeo, mintSteelMat);
  balcony.position.set(-0.35, 1.65, 1.52);
  balcony.castShadow = true;
  watchGroup.add(balcony);

  const deckWinGeo = new THREE.BoxGeometry(2.1, 0.48, 2.5);
  const deckWin = new THREE.Mesh(deckWinGeo, windowMat);
  deckWin.position.y = 2.45;
  watchGroup.add(deckWin);

  const lowerBandGeo = new THREE.BoxGeometry(2.1, 0.42, 2.5);
  const lowerBand = new THREE.Mesh(lowerBandGeo, windowMat);
  lowerBand.position.y = 1.15;
  watchGroup.add(lowerBand);

  const plaqueDayTex = createBrandPlaqueTexture("TPI · FP", "#f97316", "#0f172a");
  const plaqueNightTex = createBrandPlaqueTexture("TPI · FP", "#fb923c", "#f8fafc");
  const plaqueMat = new THREE.MeshBasicMaterial({ map: plaqueDayTex, transparent: true });
  const plaqueGeo = new THREE.PlaneGeometry(1.7, 0.52);
  const plaque = new THREE.Mesh(plaqueGeo, plaqueMat);
  plaque.position.set(0, 3.02, 1.24);
  watchGroup.add(plaque);
  reg.labelPlanes.push({ mesh: plaque, dayTex: plaqueDayTex, nightTex: plaqueNightTex });

  const roofTex = createRoofRingTexture("TPI", "#2563eb", "#f97316");
  const roofMat = new THREE.MeshBasicMaterial({ map: roofTex, transparent: true });
  const roofGeo = new THREE.PlaneGeometry(1.45, 1.45);
  const roofRing = new THREE.Mesh(roofGeo, roofMat);
  roofRing.position.set(0, 3.57, 0);
  roofRing.rotation.x = -Math.PI / 2;
  watchGroup.add(roofRing);

  const radarPivot = new THREE.Group();
  radarPivot.position.set(0, 3.85, 0);
  watchGroup.add(radarPivot);
  const radarMastGeo = new THREE.CylinderGeometry(0.06, 0.08, 0.4, 8);
  const radarMast = new THREE.Mesh(radarMastGeo, slateMat);
  radarMast.position.y = -0.1;
  radarPivot.add(radarMast);
  const radarBarGeo = new THREE.BoxGeometry(0.9, 0.1, 0.16);
  const radarBar = new THREE.Mesh(radarBarGeo, whiteMat);
  radarBar.castShadow = true;
  radarPivot.add(radarBar);

  reg.disposables.geometries.push(watchRoofGeo, balconyGeo);

  const pylonTex = createVerticalPylonTexture(["Tercatat,", "Terukur,", "Pasti."]);
  const pylonSignMat = new THREE.MeshStandardMaterial({
    map: pylonTex,
    roughness: 0.78,
    metalness: 0.04,
  });
  const pylonGeo = new THREE.BoxGeometry(1.35, 4.45, 0.42);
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

  const iotDisplay = createIotScreenDisplay();
  const iotTex = iotDisplay.texture;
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

  // Wooden pier deck walkways (inset cleanly inside expanded concrete curbs) & timber dock bumpers
  const woodWalkGeo = new RoundedBoxGeometry(3.2, 0.05, 17.2, 2, 0.02);
  const woodWalk = new THREE.Mesh(woodWalkGeo, pierTimberMat);
  woodWalk.position.set(-9.05, QUAY_TOP_Y + 0.015, -1.8);
  woodWalk.receiveShadow = true;
  root.add(woodWalk);

  const southWalkGeo = new RoundedBoxGeometry(20.6, 0.05, 2.3, 2, 0.02);
  const southWalk = new THREE.Mesh(southWalkGeo, pierTimberMat);
  southWalk.position.set(5.4, QUAY_TOP_Y + 0.015, 2.0);
  southWalk.receiveShadow = true;
  root.add(southWalk);

  const bumperGeo = new RoundedBoxGeometry(0.18, 0.24, 1.8, 2, 0.04);
  [-6.2, -1.8, 2.8].forEach((bz) => {
    const b = new THREE.Mesh(bumperGeo, pierTimberMat);
    b.position.set(-10.85, 0.55, bz);
    root.add(b);
  });
  reg.disposables.geometries.push(woodWalkGeo, southWalkGeo, bumperGeo);
  reg.disposables.materials.push(pierTimberMat);

  // Coastal Harbor Containers at expanded pier apron + Sleek Blue Harbor Crane
  const craneBlueMat = new THREE.MeshStandardMaterial({ color: "#2563eb", roughness: 0.6 });
  const containerGreenMat = new THREE.MeshStandardMaterial({ color: "#2f855a", roughness: 0.78 });
  const containerRedMat = new THREE.MeshStandardMaterial({ color: "#9a4a2c", roughness: 0.78 });
  reg.disposables.materials.push(craneBlueMat, containerGreenMat, containerRedMat);

  const yardContGeo = new RoundedBoxGeometry(1.45, 0.72, 0.82, 2, 0.04);
  const pierContainers: Array<[number, number, number, boolean]> = [
    [11.2, QUAY_TOP_Y + 0.36, 1.5, false],
    [9.6, QUAY_TOP_Y + 0.36, 1.65, true],
    [10.4, QUAY_TOP_Y + 1.08, 1.58, false],
    [12.8, QUAY_TOP_Y + 0.36, -0.5, true],
    [12.8, QUAY_TOP_Y + 0.36, -1.5, false],
  ];
  pierContainers.forEach(([x, y, z, isGreen]) => {
    const c = new THREE.Mesh(yardContGeo, isGreen ? containerGreenMat : containerRedMat);
    c.position.set(x, y, z);
    c.castShadow = true;
    root.add(c);
  });

  // Sleek Blue Harbor Crane beside cargo berth
  const bigCraneGroup = new THREE.Group();
  bigCraneGroup.position.set(-7.8, QUAY_TOP_Y, -6.8);
  root.add(bigCraneGroup);
  const bigBaseGeo = new RoundedBoxGeometry(1.25, 0.65, 1.25, 2, 0.08);
  const bigBase = new THREE.Mesh(bigBaseGeo, craneBlueMat);
  bigBase.position.y = 0.32;
  bigBase.castShadow = true;
  bigCraneGroup.add(bigBase);
  const bigTowerGeo = new THREE.CylinderGeometry(0.24, 0.36, 2.5, 8);
  const bigTower = new THREE.Mesh(bigTowerGeo, craneBlueMat);
  bigTower.position.y = 1.85;
  bigTower.castShadow = true;
  bigCraneGroup.add(bigTower);
  const craneCabGeo = new RoundedBoxGeometry(0.95, 0.68, 1.15, 2, 0.08);
  const craneCab = new THREE.Mesh(craneCabGeo, whiteMat);
  craneCab.position.set(0.15, 3.05, 0);
  craneCab.castShadow = true;
  bigCraneGroup.add(craneCab);
  const bigBoomGeo = new RoundedBoxGeometry(0.16, 0.18, 4.4, 2, 0.03);
  const bigBoom = new THREE.Mesh(bigBoomGeo, craneBlueMat);
  bigBoom.position.set(-1.15, 4.2, 0.15);
  bigBoom.rotation.set(0.5, 0.45, 0);
  bigBoom.castShadow = true;
  bigCraneGroup.add(bigBoom);

  reg.disposables.geometries.push(
    yardContGeo,
    bigBaseGeo,
    bigTowerGeo,
    craneCabGeo,
    bigBoomGeo,
  );

  // Outer pier berth (-12.7, 0, -1.6) is reserved for the Hero FISHPRO ship sailing in on scroll!
  // 1) Large Cargo / Reefer Freighter ("TOL LAUT" style) moored along east quay berth
  const vessel1 = buildCargoFreighterVessel(reg, whiteMat, windowMat, pylonMat);
  vessel1.scale.setScalar(0.8);
  vessel1.position.set(18.6, 0, -2.4);
  vessel1.rotation.y = Math.PI * 0.04;
  root.add(vessel1);

  // 2) Harbor Tugboat at south quay pier
  const vessel2 = buildTugboatVessel(reg, whiteMat, windowMat, pylonMat);
  vessel2.scale.setScalar(0.84);
  vessel2.position.set(3.2, 0, 5.15);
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
    setIotWeight: iotDisplay.setReading,
    materials: {
      pylonMat,
      slateMat,
      fishBodyMat,
      fishFinMat,
      iotScreenMat,
    },
  };
}
