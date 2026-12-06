import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  animateCrewStride,
  buildCrewFigure,
  buildStylizedFish,
  createBrandPlaqueTexture,
  createGroundLabelTexture,
  createHullShape,
  createIotScreenTexture,
  createRoofRingTexture,
  createRoundedRectShape,
  createVerticalPylonTexture,
  sampleOceanWaveHeight,
  type ThemeReactiveMaterials,
} from "./isometricHelpers";

export interface PortHarborDioramaHandle {
  group: THREE.Group;
  update: (elapsed: number) => void;
}

export const HARBOR_HUB_ORIGIN = new THREE.Vector3(28, 0, -32);

const QUAY_TOP_Y = 0.91;

function buildMooredVessel(
  reg: ThemeReactiveMaterials,
  hullMat: THREE.Material,
  whiteMat: THREE.Material,
  windowMat: THREE.Material,
  crateMat: THREE.Material,
  length: number,
  beam: number,
): THREE.Group {
  const ship = new THREE.Group();

  const hullGeo = new THREE.ExtrudeGeometry(createHullShape(length, beam), {
    depth: 0.85,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.12,
    bevelSegments: 4,
    curveSegments: 16,
  });
  hullGeo.rotateX(-Math.PI / 2);
  const hull = new THREE.Mesh(hullGeo, hullMat);
  hull.position.y = -0.15;
  hull.castShadow = true;
  hull.receiveShadow = true;
  ship.add(hull);

  const rimGeo = new THREE.ExtrudeGeometry(createHullShape(length * 0.96, beam * 0.93), {
    depth: 0.2,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 3,
    curveSegments: 16,
  });
  rimGeo.rotateX(-Math.PI / 2);
  const rim = new THREE.Mesh(rimGeo, whiteMat);
  rim.position.y = 0.72;
  rim.castShadow = true;
  ship.add(rim);

  const cabGeo = new RoundedBoxGeometry(beam * 0.56, 1.45, length * 0.22, 4, 0.22);
  const cab = new THREE.Mesh(cabGeo, whiteMat);
  cab.position.set(0, 1.52, length * 0.18);
  cab.castShadow = true;
  ship.add(cab);

  const winGeo = new RoundedBoxGeometry(beam * 0.58, 0.28, length * 0.23, 3, 0.14);
  const win = new THREE.Mesh(winGeo, windowMat);
  win.position.set(0, 1.78, length * 0.18);
  ship.add(win);

  const crateGeo = new RoundedBoxGeometry(0.58, 0.36, 0.44, 3, 0.07);
  const c1 = new THREE.Mesh(crateGeo, crateMat);
  c1.position.set(0.2, 1.04, -length * 0.18);
  c1.castShadow = true;
  ship.add(c1);

  reg.disposables.geometries.push(hullGeo, rimGeo, cabGeo, winGeo, crateGeo);
  return ship;
}

function buildFishCrate(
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

export function buildPortHarborDiorama(reg: ThemeReactiveMaterials): PortHarborDioramaHandle {
  const root = new THREE.Group();
  root.position.copy(HARBOR_HUB_ORIGIN);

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
  const cableMat = new THREE.MeshStandardMaterial({ color: "#0f172a", roughness: 0.7 });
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

  // Inner metallic weighing plate on top of platform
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

  // Active fish crate resting right on the digital scale plate (animated bounce when weighed)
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

  // 5. Two Unloading Cranes with Suspended Hoist Cables + Fish Crates Lifted from Boats!
  const craneColGeo = new THREE.CylinderGeometry(0.22, 0.3, 2.1, 12);
  const jibGeo = new RoundedBoxGeometry(2.85, 0.22, 0.26, 2, 0.06);
  const cableGeo = new THREE.CylinderGeometry(0.03, 0.03, 1.0, 6);

  // Crane 1 (Jetty Head): swings fish basket out of crimson vessel1 onto outerPier landing spot
  const crane1Root = new THREE.Group();
  crane1Root.position.set(-8.3, QUAY_TOP_Y, -1.9);
  root.add(crane1Root);
  const crane1Col = new THREE.Mesh(craneColGeo, pylonMat);
  crane1Col.position.y = 1.05;
  crane1Col.castShadow = true;
  crane1Root.add(crane1Col);

  const crane1Swing = new THREE.Group();
  crane1Swing.position.y = 2.05;
  crane1Root.add(crane1Swing);
  const crane1Jib = new THREE.Mesh(jibGeo, pylonMat);
  crane1Jib.position.set(-0.85, 0.38, 0);
  crane1Jib.rotation.z = -0.26;
  crane1Jib.castShadow = true;
  crane1Swing.add(crane1Jib);

  const crane1HoistAnchor = new THREE.Group();
  crane1HoistAnchor.position.set(-2.1, 0.65, 0);
  crane1Swing.add(crane1HoistAnchor);

  const crane1Cable = new THREE.Mesh(cableGeo, cableMat);
  crane1Cable.position.y = -0.5;
  crane1HoistAnchor.add(crane1Cable);

  const crane1Basket = buildFishCrate(reg, pylonMat, fishBodyMat, fishFinMat);
  crane1Basket.position.set(0, -1.18, 0);
  crane1HoistAnchor.add(crane1Basket);

  // Crane 2 (South Quay): swings fish basket out of blue vessel2 toward dock unloading area
  const crane2Root = new THREE.Group();
  crane2Root.position.set(0.85, QUAY_TOP_Y, 2.05);
  root.add(crane2Root);
  const crane2Col = new THREE.Mesh(craneColGeo, pylonMat);
  crane2Col.position.y = 0.95;
  crane2Col.scale.setScalar(0.88);
  crane2Col.castShadow = true;
  crane2Root.add(crane2Col);

  const crane2Swing = new THREE.Group();
  crane2Swing.position.y = 1.85;
  crane2Swing.rotation.y = Math.PI / 2;
  crane2Root.add(crane2Swing);
  const crane2Jib = new THREE.Mesh(jibGeo, pylonMat);
  crane2Jib.position.set(-0.8, 0.34, 0);
  crane2Jib.rotation.z = -0.26;
  crane2Jib.scale.setScalar(0.88);
  crane2Jib.castShadow = true;
  crane2Swing.add(crane2Jib);

  const crane2HoistAnchor = new THREE.Group();
  crane2HoistAnchor.position.set(-1.95, 0.56, 0);
  crane2Swing.add(crane2HoistAnchor);

  const crane2Cable = new THREE.Mesh(cableGeo, cableMat);
  crane2Cable.position.y = -0.45;
  crane2HoistAnchor.add(crane2Cable);

  const crane2Basket = buildFishCrate(reg, pylonMat, fishBodyMat, fishFinMat, 1.15);
  crane2Basket.position.set(0, -1.08, 0);
  crane2HoistAnchor.add(crane2Basket);

  // 6. Animated Port Workflow Crew:
  //    a) Syahbandar Officer stationed by the IoT scale checking readings on tablet
  const officer = buildCrewFigure(reg, "#1e3a8a", "#f8fafc", "#0f172a", "inspect");
  officer.position.set(-3.25, QUAY_TOP_Y, -0.35);
  officer.rotation.y = -Math.PI * 0.48;
  root.add(officer);

  //    b) Boat deck worker on outer pier prepping next catch beside Crane 1
  const deckWorker = buildCrewFigure(reg, "#0284c7", "#facc15", "#1e293b", "idle");
  deckWorker.position.set(-7.65, QUAY_TOP_Y, -2.5);
  root.add(deckWorker);

  //    c) Animated Carrier Worker: picks up fish crate unloaded from boat -> walks to IoT scale -> weighs!
  const carrierWorker = buildCrewFigure(reg, "#f97316", "#facc15", "#1e293b", "carry");
  carrierWorker.position.set(-7.2, QUAY_TOP_Y, -0.3);
  root.add(carrierWorker);

  const carriedCrate = buildFishCrate(reg, pylonMat, fishBodyMat, fishFinMat, 1.05);
  carriedCrate.scale.setScalar(0.86);
  carriedCrate.position.set(0, 0.46, 0.44);
  carrierWorker.add(carriedCrate);

  //    d) Helper worker beside Crane 2 & Boat 2 unloading fresh fish crates onto south quay -> walking left toward scale
  const southCarrier = buildCrewFigure(reg, "#f97316", "#f8fafc", "#1e293b", "carry");
  southCarrier.position.set(-0.2, QUAY_TOP_Y, 1.35);
  root.add(southCarrier);

  const southCarriedCrate = buildFishCrate(reg, slateMat, fishBodyMat, fishFinMat, 1.05);
  southCarriedCrate.scale.setScalar(0.86);
  southCarriedCrate.position.set(0, 0.46, 0.44);
  southCarrier.add(southCarriedCrate);

  // 7. Two Moored Fishing Vessels docked beside T-Pier & South Quay in Wavy Sea
  const vessel1 = buildMooredVessel(reg, redMat, whiteMat, windowMat, pylonMat, 8.2, 3.1);
  vessel1.position.set(-11.8, 0, -0.9);
  root.add(vessel1);

  const vessel2 = buildMooredVessel(reg, boatBlueMat, whiteMat, windowMat, pylonMat, 7.2, 2.75);
  vessel2.position.set(1.2, 0, 4.65);
  vessel2.rotation.y = Math.PI * 0.5;
  root.add(vessel2);

  // 8. Marine Floodlight Poles & Clear Quay Ground Quote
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
    craneColGeo,
    jibGeo,
    cableGeo,
    poleGeo,
    lampHeadGeo,
    quoteGeo,
  );
  reg.disposables.materials.push(
    concreteMat,
    navyMat,
    slateMat,
    cableMat,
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
    group: root,
    update(elapsed: number) {
      // Ships riding waves
      vessel1.position.y =
        sampleOceanWaveHeight(HARBOR_HUB_ORIGIN.x - 11.8, HARBOR_HUB_ORIGIN.z - 0.9, elapsed) * 0.6;
      vessel1.rotation.z = Math.sin(elapsed * 0.9) * 0.018;

      vessel2.position.y =
        sampleOceanWaveHeight(HARBOR_HUB_ORIGIN.x + 1.2, HARBOR_HUB_ORIGIN.z + 4.65, elapsed) * 0.6;
      vessel2.rotation.x = Math.sin(elapsed * 1.05 + 0.7) * 0.018;

      radarPivot.rotation.y = elapsed * 0.95;

      // Cycle: 0..0.22 crane drops catch on jetty -> 0.22..0.56 walk to IoT scale -> 0.56..0.86 weigh on scale -> return
      const cycle = (elapsed * 0.125) % 1;

      // 1) Crane 1 swings smoothly between crimson vessel1 (0.0 rad) and jetty landing spot (2.35 rad)
      const crane1Arc = 1.15 - Math.cos(cycle * Math.PI * 2) * 1.15;
      crane1Swing.rotation.y = crane1Arc;
      const hoistLift = 0.82 + Math.sin(cycle * Math.PI * 4) * 0.28;
      crane1Cable.scale.y = hoistLift;
      crane1Cable.position.y = -0.5 * hoistLift;
      crane1Basket.position.y = -hoistLift - 0.18;

      // Crane 2 swings smoothly between blue vessel2 (1.57 rad) and south quay apron (-0.12 rad)
      crane2Swing.rotation.y = 0.72 + Math.sin(elapsed * 0.55) * 0.84;
      const hoist2 = 0.78 + Math.cos(elapsed * 1.1) * 0.24;
      crane2Cable.scale.y = hoist2;
      crane2Cable.position.y = -0.45 * hoist2;
      crane2Basket.position.y = -hoist2 - 0.16;

      // 2) Main Carrier Worker: picks fish crate from jetty (-7.25) -> walks to IoT Scale (-5.25) -> weighs!
      if (cycle < 0.22) {
        const bend = Math.sin((cycle / 0.22) * Math.PI);
        carrierWorker.position.set(-7.25, QUAY_TOP_Y, -0.35);
        carrierWorker.rotation.y = -Math.PI * 0.5;
        carrierWorker.rotation.x = bend * 0.18;
        animateCrewStride(carrierWorker, 0);
        carriedCrate.visible = cycle > 0.12;
        weighedFishCrate.visible = false;
        iotScreenMat.emissiveIntensity = 0.42;
        officer.rotation.z = 0;
      } else if (cycle < 0.56) {
        const walkT = (cycle - 0.22) / 0.34;
        const xPos = THREE.MathUtils.lerp(-7.25, -5.25, walkT);
        const zPos = THREE.MathUtils.lerp(-0.35, -0.46, walkT);
        const stepBounce = Math.abs(Math.sin(walkT * Math.PI * 5)) * 0.05;
        carrierWorker.position.set(xPos, QUAY_TOP_Y + stepBounce, zPos);
        carrierWorker.rotation.y = Math.PI * 0.5;
        carrierWorker.rotation.x = 0.06;
        animateCrewStride(carrierWorker, Math.sin(walkT * Math.PI * 5) * 0.45);
        carriedCrate.visible = true;
        weighedFishCrate.visible = false;
        iotScreenMat.emissiveIntensity = 0.44;
        officer.rotation.z = 0;
      } else if (cycle < 0.86) {
        const weighT = (cycle - 0.56) / 0.3;
        const settle = Math.sin(weighT * Math.PI) * 0.04;
        carrierWorker.position.set(-5.25, QUAY_TOP_Y, -0.46);
        carrierWorker.rotation.y = Math.PI * 0.5;
        carrierWorker.rotation.x = 0;
        animateCrewStride(carrierWorker, 0);
        carriedCrate.visible = false;
        weighedFishCrate.visible = true;
        weighedFishCrate.position.y = 0.27 - settle;
        iotScreenMat.emissiveIntensity = 0.52 + Math.sin(weighT * Math.PI * 3) * 0.35;
        officer.rotation.z = Math.sin(weighT * Math.PI * 2) * 0.07;
      } else {
        const backT = (cycle - 0.86) / 0.14;
        const xPos = THREE.MathUtils.lerp(-5.25, -7.25, backT);
        const zPos = THREE.MathUtils.lerp(-0.46, -0.35, backT);
        const stepBounce = Math.abs(Math.sin(backT * Math.PI * 3)) * 0.04;
        carrierWorker.position.set(xPos, QUAY_TOP_Y + stepBounce, zPos);
        carrierWorker.rotation.y = -Math.PI * 0.5;
        carrierWorker.rotation.x = 0;
        animateCrewStride(carrierWorker, Math.sin(backT * Math.PI * 3) * 0.4);
        carriedCrate.visible = false;
        weighedFishCrate.visible = false;
        iotScreenMat.emissiveIntensity = 0.45;
        officer.rotation.z = 0;
      }

      // 3) South Quay Carrier Worker: brings crates from blue vessel2 apron toward scale weighing queue
      const southCycle = (elapsed * 0.11 + 0.35) % 1;
      if (southCycle < 0.45) {
        const t = southCycle / 0.45;
        const xPos = THREE.MathUtils.lerp(0.15, -3.15, t);
        const zPos = THREE.MathUtils.lerp(1.55, 0.45, t);
        const bounce = Math.abs(Math.sin(t * Math.PI * 5)) * 0.045;
        southCarrier.position.set(xPos, QUAY_TOP_Y + bounce, zPos);
        southCarrier.rotation.y = Math.atan2(-3.3, -1.1);
        animateCrewStride(southCarrier, Math.sin(t * Math.PI * 5) * 0.42);
        southCarriedCrate.visible = true;
      } else if (southCycle < 0.65) {
        southCarrier.position.set(-3.15, QUAY_TOP_Y, 0.45);
        southCarrier.rotation.y = -Math.PI * 0.65;
        animateCrewStride(southCarrier, 0);
        southCarriedCrate.visible = true;
      } else {
        const t = (southCycle - 0.65) / 0.35;
        const xPos = THREE.MathUtils.lerp(-3.15, 0.15, t);
        const zPos = THREE.MathUtils.lerp(0.45, 1.55, t);
        const bounce = Math.abs(Math.sin(t * Math.PI * 4)) * 0.045;
        southCarrier.position.set(xPos, QUAY_TOP_Y + bounce, zPos);
        southCarrier.rotation.y = Math.atan2(3.3, 1.1);
        animateCrewStride(southCarrier, Math.sin(t * Math.PI * 4) * 0.42);
        southCarriedCrate.visible = false;
      }
    },
  };
}
