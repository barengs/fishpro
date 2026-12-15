import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { buildStylizedFish, type ThemeReactiveMaterials } from "./isometricHelpers";
import {
  createIotScreenDisplay,
  createRoundedRectShape,
} from "./isometricTextures";
import {
  createCoastalConcreteMaps,
  createCorrugatedCladdingMaps,
  createPortSignTexture,
  createPortTarmacMaps,
  createTimberPlankMaps,
} from "./portPbrTextures";
import { buildCargoFreighterVessel } from "./portHarborVessels";
import {
  buildNusantaraTraditionalBoat,
  type NusantaraBoatHandle,
} from "./nusantaraBoatBuilder";

export const HARBOR_HUB_ORIGIN = new THREE.Vector3(58, 0, -48);
export const QUAY_TOP_Y = 1.16;

export interface PortHarborMaterials {
  whiteMat: THREE.MeshStandardMaterial;
  pylonMat: THREE.MeshStandardMaterial;
  slateMat: THREE.MeshStandardMaterial;
  galvSteelMat: THREE.MeshStandardMaterial;
  blueCrateMat: THREE.MeshStandardMaterial;
  fishBodyMat: THREE.MeshStandardMaterial;
  fishFinMat: THREE.MeshStandardMaterial;
  iotScreenMat: THREE.MeshStandardMaterial;
  lampBulbMat: THREE.MeshStandardMaterial;
}

export interface PortHarborStructuresResult {
  group: THREE.Group;
  radarPivot: THREE.Group;
  setIotWeight: (weightKg: number, locked: boolean) => void;
  weighedFishCrate: THREE.Group;
  vessel1: THREE.Group;
  vessel2: NusantaraBoatHandle;
  materials: PortHarborMaterials;
}

export function buildFishCrate(
  reg: ThemeReactiveMaterials,
  crateMat: THREE.Material,
  fishBodyMat: THREE.Material,
  fishFinMat: THREE.Material,
  scale = 1,
): THREE.Group {
  const crate = new THREE.Group();
  const baseGeo = new RoundedBoxGeometry(0.68, 0.24, 0.48, 2, 0.04);
  const base = new THREE.Mesh(baseGeo, crateMat);
  base.castShadow = true;
  crate.add(base);

  const rimGeo = new THREE.BoxGeometry(0.64, 0.06, 0.44);
  const rim = new THREE.Mesh(rimGeo, fishBodyMat);
  rim.position.y = 0.1;
  crate.add(rim);

  [-0.14, 0.14].forEach((fx, idx) => {
    const f = buildStylizedFish(reg, fishBodyMat, fishFinMat);
    f.scale.setScalar(0.72);
    f.position.set(fx, 0.15, idx === 0 ? -0.04 : 0.05);
    f.rotation.y = idx === 0 ? 0.25 : -2.85;
    f.rotation.z = idx === 0 ? 0.15 : -0.14;
    crate.add(f);
  });

  crate.scale.setScalar(scale);
  reg.disposables.geometries.push(baseGeo, rimGeo);
  return crate;
}

export function buildPortHarborStructures(
  reg: ThemeReactiveMaterials,
  rootGroup?: THREE.Group,
): PortHarborStructuresResult {
  const root = rootGroup ?? new THREE.Group();
  if (!rootGroup) {
    root.position.copy(HARBOR_HUB_ORIGIN);
  }

  const concreteTex = createCoastalConcreteMaps(reg, 4, 4);
  const tarmacTex = createPortTarmacMaps(reg, 4, 3);
  const timberTex = createTimberPlankMaps(reg, 3, 2);
  const tpiWallTex = createCorrugatedCladdingMaps(reg, "#d9d6ce", 26, 2, 1);
  const tpiRoofTex = createCorrugatedCladdingMaps(reg, "#354554", 30, 3, 2);
  const shutterTex = createCorrugatedCladdingMaps(reg, "#636e7a", 18, 1, 1);

  const concreteMat = new THREE.MeshStandardMaterial({
    map: concreteTex.map,
    bumpMap: concreteTex.bumpMap,
    bumpScale: 0.028,
    roughness: 0.9,
    metalness: 0.03,
  });

  const roadMat = new THREE.MeshStandardMaterial({
    map: tarmacTex.map,
    bumpMap: tarmacTex.bumpMap,
    bumpScale: 0.024,
    roughness: 0.92,
    metalness: 0.04,
  });

  const whiteMat = new THREE.MeshStandardMaterial({
    map: tpiWallTex.map,
    bumpMap: tpiWallTex.bumpMap,
    bumpScale: 0.018,
    roughness: 0.78,
    metalness: 0.08,
  });

  const windowMat = new THREE.MeshStandardMaterial({
    color: "#152536",
    roughness: 0.08,
    metalness: 0.36,
    emissive: "#000000",
  });
  reg.windowMats.push(windowMat);

  // Industrial weathered crane/safety ochre enamel (instead of plastic orange)
  const pylonMat = new THREE.MeshStandardMaterial({
    color: "#b37316",
    roughness: 0.56,
    metalness: 0.36,
  });

  const slateMat = new THREE.MeshStandardMaterial({
    color: "#222b35",
    roughness: 0.78,
    metalness: 0.3,
  });
  const galvSteelMat = new THREE.MeshStandardMaterial({
    color: "#808b94",
    roughness: 0.44,
    metalness: 0.56,
  });
  const marineSteelMat = new THREE.MeshStandardMaterial({
    color: "#2b3e50",
    roughness: 0.62,
    metalness: 0.4,
  });
  const pierTimberMat = new THREE.MeshStandardMaterial({
    map: timberTex.map,
    bumpMap: timberTex.bumpMap,
    bumpScale: 0.024,
    roughness: 0.88,
  });
  const blueCrateMat = new THREE.MeshStandardMaterial({
    color: "#1b4965",
    roughness: 0.72,
    metalness: 0.08,
  });
  const fishBodyMat = new THREE.MeshStandardMaterial({
    color: "#d8e3eb",
    roughness: 0.32,
    metalness: 0.22,
  });
  const fishFinMat = new THREE.MeshStandardMaterial({ color: "#2c536e", roughness: 0.5 });
  const curbMat = new THREE.MeshStandardMaterial({ color: "#b88a1e", roughness: 0.86 });
  const skylightMat = new THREE.MeshStandardMaterial({
    color: "#1a3c5a",
    roughness: 0.16,
    metalness: 0.25,
  });
  reg.skylightMats.push(skylightMat);

  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: "#fff8db",
    emissive: "#ffdf85",
    emissiveIntensity: 0.35,
    roughness: 0.22,
  });
  reg.lampBulbMats.push(lampBulbMat);

  // 1. Concrete T-Quay Deck & West Unloading Apron (QUAY_TOP_Y = 1.16)
  const mainQuayGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(20.6, 14.8, 0.9), {
    depth: 0.96,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.12,
    bevelSegments: 3,
  });
  mainQuayGeo.rotateX(-Math.PI / 2);
  const mainQuay = new THREE.Mesh(mainQuayGeo, concreteMat);
  mainQuay.position.set(1.2, 0.08, -3.7);
  mainQuay.castShadow = true;
  mainQuay.receiveShadow = true;
  root.add(mainQuay);

  const westPierGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(3.6, 13.8, 0.7), {
    depth: 0.96,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.12,
    bevelSegments: 3,
  });
  westPierGeo.rotateX(-Math.PI / 2);
  const westPier = new THREE.Mesh(westPierGeo, concreteMat);
  westPier.position.set(-8.6, 0.08, -1.6);
  westPier.castShadow = true;
  westPier.receiveShadow = true;
  root.add(westPier);

  // Submerged concrete seawall pilings + rubber fenders + bollards
  const pilingGeo = new THREE.CylinderGeometry(0.24, 0.26, 2.1, 10);
  const fenderGeo = new THREE.BoxGeometry(0.28, 0.44, 0.95);
  const bollardGeo = new THREE.CylinderGeometry(0.11, 0.15, 0.34, 10);
  const bollardCapGeo = new THREE.CylinderGeometry(0.145, 0.145, 0.07, 10);

  const pilingCoords: Array<[number, number]> = [
    [-10.2, -7.8],
    [-10.2, -3.8],
    [-10.2, 0.4],
    [-10.2, 4.4],
    [-6.6, 3.6],
    [-1.4, 3.6],
    [4.4, 3.6],
    [10.2, 3.6],
    [10.8, -3.5],
    [10.2, -10.4],
    [3.8, -10.8],
    [-3.6, -10.8],
  ];
  pilingCoords.forEach(([px, pz]) => {
    const p = new THREE.Mesh(pilingGeo, slateMat);
    p.position.set(px, -0.05, pz);
    p.castShadow = true;
    root.add(p);
  });

  // Heavy rubber fenders & bollards along west boat berth
  [-5.6, -2.0, 1.4].forEach((fz) => {
    const fender = new THREE.Mesh(fenderGeo, slateMat);
    fender.position.set(-10.48, 0.72, fz);
    fender.castShadow = true;
    root.add(fender);

    const b = new THREE.Mesh(bollardGeo, slateMat);
    b.position.set(-9.95, QUAY_TOP_Y + 0.17, fz);
    b.castShadow = true;
    const cap = new THREE.Mesh(bollardCapGeo, slateMat);
    cap.position.set(-9.95, QUAY_TOP_Y + 0.35, fz);
    root.add(b, cap);
  });

  // Rubber fenders along south & north harbor quays
  [
    [-4.8, 3.74],
    [-0.5, 3.74],
    [4.2, 3.74],
    [8.2, 3.74],
  ].forEach(([fx, fz]) => {
    const f = new THREE.Mesh(fenderGeo, slateMat);
    f.rotation.y = Math.PI / 2;
    f.position.set(fx, 0.72, fz);
    f.castShadow = true;
    root.add(f);
  });

  // Port Apron Tarmac & Weathered Hazard Edge Curbs
  const roadGeo = new THREE.BoxGeometry(17.4, 0.08, 6.2);
  const road = new THREE.Mesh(roadGeo, roadMat);
  road.position.set(1.2, QUAY_TOP_Y + 0.02, 0.05);
  road.receiveShadow = true;
  root.add(road);

  const safetyCurbGeo = new THREE.BoxGeometry(17.2, 0.11, 0.18);
  const safetyCurb = new THREE.Mesh(safetyCurbGeo, curbMat);
  safetyCurb.position.set(1.4, QUAY_TOP_Y + 0.05, 3.5);
  root.add(safetyCurb);

  const westCurbGeo = new THREE.BoxGeometry(0.18, 0.11, 12.6);
  const westCurb = new THREE.Mesh(westCurbGeo, curbMat);
  westCurb.position.set(-10.22, QUAY_TOP_Y + 0.05, -1.6);
  root.add(westCurb);

  // 2. Gedung TPI & Cold Storage Warehouse (Industrial Real Scale vs 11.4m Boat!)
  const masonryBaseMat = new THREE.MeshStandardMaterial({
    color: "#9da4aa",
    bumpMap: concreteTex.bumpMap,
    bumpScale: 0.024,
    roughness: 0.9,
  });
  const roofSheetMat = new THREE.MeshStandardMaterial({
    map: tpiRoofTex.map,
    bumpMap: tpiRoofTex.bumpMap,
    bumpScale: 0.028,
    roughness: 0.56,
    metalness: 0.44,
  });
  const shutterMat = new THREE.MeshStandardMaterial({
    map: shutterTex.map,
    bumpMap: shutterTex.bumpMap,
    bumpScale: 0.022,
    roughness: 0.54,
    metalness: 0.48,
  });
  reg.disposables.materials.push(concreteMat, roadMat, masonryBaseMat, roofSheetMat, shutterMat);

  const tpiGroup = new THREE.Group();
  tpiGroup.position.set(4.8, QUAY_TOP_Y, -4.1);
  root.add(tpiGroup);

  // Reinforced concrete base datum (8.2m x 1.35m x 4.5m)
  const tpiBaseGeo = new THREE.BoxGeometry(8.2, 1.35, 4.5);
  const tpiBase = new THREE.Mesh(tpiBaseGeo, masonryBaseMat);
  tpiBase.position.y = 0.675;
  tpiBase.castShadow = true;
  tpiBase.receiveShadow = true;
  tpiGroup.add(tpiBase);

  // Upper insulated corrugated steel warehouse shell (total wall eave = 3.95m above quay)
  const hangarGeo = new THREE.BoxGeometry(8.05, 2.6, 4.35);
  const hangar = new THREE.Mesh(hangarGeo, whiteMat);
  hangar.position.y = 2.65;
  hangar.castShadow = true;
  hangar.receiveShadow = true;
  tpiGroup.add(hangar);

  // Pitched corrugated steel gable roof (apex ~5.1m above quay = 6.26m above water!)
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-2.38, 0);
  gableShape.lineTo(0, 1.12);
  gableShape.lineTo(2.38, 0);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, {
    depth: 8.35,
    bevelEnabled: false,
  });
  gableGeo.rotateY(Math.PI / 2);
  gableGeo.translate(-4.175, 3.95, 0);
  const gableRoof = new THREE.Mesh(gableGeo, roofSheetMat);
  gableRoof.castShadow = true;
  gableRoof.receiveShadow = true;
  tpiGroup.add(gableRoof);

  // Dark steel H-column pilasters framing 3 loading shutter bays
  const columnGeo = new THREE.BoxGeometry(0.24, 3.95, 0.22);
  [-3.85, -1.35, 1.35, 3.85].forEach((cx) => {
    const col = new THREE.Mesh(columnGeo, slateMat);
    col.position.set(cx, 1.975, 2.21);
    col.castShadow = true;
    tpiGroup.add(col);
  });

  // Three ribbed galvanized shutter loading bays + steel loading canopy awning
  const shutterGeo = new THREE.BoxGeometry(1.92, 2.35, 0.14);
  const shutterLintelGeo = new THREE.BoxGeometry(2.08, 0.16, 0.22);
  [-2.6, 0.0, 2.6].forEach((bx) => {
    const sh = new THREE.Mesh(shutterGeo, shutterMat);
    sh.position.set(bx, 1.18, 2.26);
    tpiGroup.add(sh);

    const lin = new THREE.Mesh(shutterLintelGeo, slateMat);
    lin.position.set(bx, 2.42, 2.26);
    tpiGroup.add(lin);
  });

  const canopyGeo = new THREE.BoxGeometry(8.2, 0.14, 1.05);
  const canopy = new THREE.Mesh(canopyGeo, roofSheetMat);
  canopy.position.set(0, 2.75, 2.68);
  canopy.rotation.x = 0.12;
  canopy.castShadow = true;
  tpiGroup.add(canopy);

  // Upper clerestory ventilation windows along front facade
  const clerestoryGeo = new THREE.BoxGeometry(2.05, 0.45, 0.12);
  [-2.6, 0.0, 2.6].forEach((cx) => {
    const cw = new THREE.Mesh(clerestoryGeo, windowMat);
    cw.position.set(cx, 3.32, 2.18);
    tpiGroup.add(cw);
  });

  // Industrial galvanized rooftop HVAC chiller & roof vents (instead of cartoonish green drum)
  const chillerGeo = new THREE.BoxGeometry(1.35, 0.72, 0.92);
  const chiller = new THREE.Mesh(chillerGeo, galvSteelMat);
  chiller.position.set(2.35, 4.42, -0.55);
  chiller.castShadow = true;
  tpiGroup.add(chiller);

  const ridgeVentGeo = new THREE.BoxGeometry(2.8, 0.26, 0.42);
  const ridgeVent = new THREE.Mesh(ridgeVentGeo, galvSteelMat);
  ridgeVent.position.set(-0.6, 5.14, 0);
  ridgeVent.castShadow = true;
  tpiGroup.add(ridgeVent);

  // Galvanized steel side service stairs beside TPI
  const stairStepGeo = new THREE.BoxGeometry(0.55, 0.1, 0.28);
  for (let s = 0; s < 7; s++) {
    const st = new THREE.Mesh(stairStepGeo, slateMat);
    st.position.set(-4.45, 0.22 + s * 0.34, 1.35 - s * 0.26);
    st.castShadow = true;
    tpiGroup.add(st);
  }

  // 3. Syahbandar Harbormaster Watch Tower (-0.45, QUAY_TOP_Y, -4.95)
  const towerGroup = new THREE.Group();
  towerGroup.position.set(-0.45, QUAY_TOP_Y, -4.95);
  root.add(towerGroup);

  const lowerTowerGeo = new THREE.BoxGeometry(3.2, 2.35, 2.65);
  const lowerTower = new THREE.Mesh(lowerTowerGeo, masonryBaseMat);
  lowerTower.position.y = 1.175;
  lowerTower.castShadow = true;
  lowerTower.receiveShadow = true;
  towerGroup.add(lowerTower);

  // Recessed dispatch glazing + steel door on ground level
  const lowerWinGeo = new THREE.BoxGeometry(1.65, 0.82, 0.14);
  const lowerWin = new THREE.Mesh(lowerWinGeo, windowMat);
  lowerWin.position.set(-0.45, 1.42, 1.33);
  towerGroup.add(lowerWin);

  const steelDoorGeo = new THREE.BoxGeometry(0.88, 1.85, 0.12);
  const steelDoor = new THREE.Mesh(steelDoorGeo, marineSteelMat);
  steelDoor.position.set(0.95, 0.94, 1.32);
  towerGroup.add(steelDoor);

  // Upper cantilevered observation control bridge (roof reaches 4.45m above quay)
  const bridgeBodyGeo = new THREE.BoxGeometry(3.55, 1.85, 2.95);
  const bridgeBody = new THREE.Mesh(bridgeBodyGeo, whiteMat);
  bridgeBody.position.y = 3.28;
  bridgeBody.castShadow = true;
  bridgeBody.receiveShadow = true;
  towerGroup.add(bridgeBody);

  const bridgeBandGeo = new THREE.BoxGeometry(3.64, 0.72, 3.04);
  const bridgeBand = new THREE.Mesh(bridgeBandGeo, windowMat);
  bridgeBand.position.y = 3.42;
  towerGroup.add(bridgeBand);

  const visorGeo = new THREE.BoxGeometry(3.92, 0.16, 3.32);
  const visor = new THREE.Mesh(visorGeo, roofSheetMat);
  visor.position.y = 4.28;
  visor.castShadow = true;
  towerGroup.add(visor);

  // Port Fascia Sign ("TPI · FISHPRO") in weathered steel frame
  const signTex = createPortSignTexture(reg, "TPI · FISHPRO", "DERMAGA PENGENDALIAN");
  const signGeo = new THREE.PlaneGeometry(2.45, 0.76);
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    roughness: 0.42,
    metalness: 0.25,
  });
  const signMesh = new THREE.Mesh(signGeo, signMat);
  signMesh.position.set(0, 2.38, 1.54);
  towerGroup.add(signMesh);

  // Rooftop AIS dome & spinning X-band marine radar scanner (preserves radarPivot API)
  const mastBaseGeo = new THREE.CylinderGeometry(0.11, 0.14, 1.05, 8);
  const mastBase = new THREE.Mesh(mastBaseGeo, galvSteelMat);
  mastBase.position.set(-0.4, 4.82, -0.2);
  towerGroup.add(mastBase);

  const aisDomeGeo = new THREE.SphereGeometry(0.28, 12, 10);
  const aisDome = new THREE.Mesh(aisDomeGeo, whiteMat);
  aisDome.position.set(0.95, 4.54, 0.25);
  towerGroup.add(aisDome);

  const radarPivot = new THREE.Group();
  radarPivot.position.set(-0.4, 5.42, -0.2);
  towerGroup.add(radarPivot);
  const radarBarGeo = new RoundedBoxGeometry(1.18, 0.14, 0.24, 2, 0.04);
  const radarBar = new THREE.Mesh(radarBarGeo, whiteMat);
  radarPivot.add(radarBar);

  // 4. Compact Industrial IoT Floor Scale Station (-4.35, QUAY_TOP_Y, -0.55)
  const scaleStation = new THREE.Group();
  scaleStation.position.set(-4.35, QUAY_TOP_Y, -0.55);
  root.add(scaleStation);

  const scaleFrameGeo = new THREE.BoxGeometry(1.42, 0.09, 1.14);
  const scaleFrame = new THREE.Mesh(scaleFrameGeo, slateMat);
  scaleFrame.position.y = 0.045;
  scaleFrame.receiveShadow = true;
  scaleStation.add(scaleFrame);

  const scalePadGeo = new THREE.BoxGeometry(1.28, 0.07, 1.0);
  const scalePad = new THREE.Mesh(scalePadGeo, galvSteelMat);
  scalePad.position.y = 0.095;
  scalePad.receiveShadow = true;
  scaleStation.add(scalePad);

  const postGeo = new THREE.CylinderGeometry(0.04, 0.045, 1.52, 8);
  [-0.36, 0.36].forEach((px) => {
    const post = new THREE.Mesh(postGeo, galvSteelMat);
    post.position.set(px, 0.8, -0.62);
    post.castShadow = true;
    scaleStation.add(post);
  });

  const bezelGeo = new RoundedBoxGeometry(1.06, 0.56, 0.14, 2, 0.03);
  const bezel = new THREE.Mesh(bezelGeo, slateMat);
  bezel.position.set(0, 1.56, -0.62);
  bezel.rotation.x = -0.14;
  bezel.castShadow = true;
  scaleStation.add(bezel);

  const iotDisplay = createIotScreenDisplay();
  const screenGeo = new THREE.PlaneGeometry(0.94, 0.46);
  const iotScreenMat = new THREE.MeshStandardMaterial({
    map: iotDisplay.texture,
    emissiveMap: iotDisplay.texture,
    emissive: "#ffffff",
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.1,
  });
  const screenMesh = new THREE.Mesh(screenGeo, iotScreenMat);
  screenMesh.position.set(0, 1.56, -0.542);
  screenMesh.rotation.x = -0.14;
  scaleStation.add(screenMesh);

  // Fish Crate placed cleanly flush on top of steel floor scale pad during weighing stages
  const weighedFishCrate = buildFishCrate(reg, pylonMat, fishBodyMat, fishFinMat, 1.05);
  weighedFishCrate.scale.setScalar(0.68);
  weighedFishCrate.position.set(0, 0.16, 0);
  weighedFishCrate.visible = false;
  scaleStation.add(weighedFishCrate);

  // 5. Timber Dock Apron Walkway, Realistically Proportioned Reefers & Fish Totes
  const fishCrate1 = buildFishCrate(reg, blueCrateMat, fishBodyMat, fishFinMat, 1.05);
  fishCrate1.position.set(-2.9, QUAY_TOP_Y + 0.12, -2.55);
  root.add(fishCrate1);

  const fishCrate2 = buildFishCrate(reg, pylonMat, fishBodyMat, fishFinMat, 0.95);
  fishCrate2.position.set(2.85, QUAY_TOP_Y + 0.12, 2.35);
  root.add(fishCrate2);

  const walkGeo = new THREE.BoxGeometry(10.8, 0.07, 1.48);
  const walk = new THREE.Mesh(walkGeo, pierTimberMat);
  walk.position.set(-2.2, QUAY_TOP_Y + 0.035, 2.75);
  walk.receiveShadow = true;
  root.add(walk);

  const contRedTex = createCorrugatedCladdingMaps(reg, "#7f2d24", 18, 1, 1);
  const contBlueTex = createCorrugatedCladdingMaps(reg, "#1f4569", 18, 1, 1);
  const contOliveTex = createCorrugatedCladdingMaps(reg, "#3b4d3b", 18, 1, 1);
  const contRedMat = new THREE.MeshStandardMaterial({
    map: contRedTex.map,
    bumpMap: contRedTex.bumpMap,
    bumpScale: 0.025,
    roughness: 0.72,
    metalness: 0.28,
  });
  const contBlueMat = new THREE.MeshStandardMaterial({
    map: contBlueTex.map,
    bumpMap: contBlueTex.bumpMap,
    bumpScale: 0.025,
    roughness: 0.72,
    metalness: 0.28,
  });
  const contOliveMat = new THREE.MeshStandardMaterial({
    map: contOliveTex.map,
    bumpMap: contOliveTex.bumpMap,
    bumpScale: 0.025,
    roughness: 0.72,
    metalness: 0.28,
  });

  // 20-ft proportional harbor containers (height ~1.62m matches human workers ~1.58m!)
  const reeferGeo = new THREE.BoxGeometry(3.15, 1.62, 1.45);
  const pierContainers: Array<[number, number, number, number, THREE.Material]> = [
    [6.6, QUAY_TOP_Y + 0.81, 1.45, 0, contRedMat],
    [6.6, QUAY_TOP_Y + 2.43, 1.45, 0, contOliveMat],
    [-8.6, QUAY_TOP_Y + 0.81, -5.85, Math.PI / 2, contBlueMat],
  ];
  pierContainers.forEach(([x, y, z, ry, mat]) => {
    const c = new THREE.Mesh(reeferGeo, mat);
    c.position.set(x, y, z);
    c.rotation.y = ry;
    c.castShadow = true;
    c.receiveShadow = true;
    root.add(c);
  });

  // 6. Heavy Industrial Dock Jib Crane overlooking Freighter berth
  const bigCraneGroup = new THREE.Group();
  bigCraneGroup.position.set(-2.6, QUAY_TOP_Y, -9.6);
  root.add(bigCraneGroup);

  const cranePedestalGeo = new THREE.CylinderGeometry(0.55, 0.72, 2.2, 12);
  const cranePedestal = new THREE.Mesh(cranePedestalGeo, marineSteelMat);
  cranePedestal.position.y = 1.1;
  cranePedestal.castShadow = true;
  bigCraneGroup.add(cranePedestal);

  const craneHouseGeo = new THREE.BoxGeometry(1.75, 1.35, 1.9);
  const craneHouse = new THREE.Mesh(craneHouseGeo, pylonMat);
  craneHouse.position.y = 2.85;
  craneHouse.castShadow = true;
  bigCraneGroup.add(craneHouse);

  const craneCabWinGeo = new THREE.BoxGeometry(0.65, 0.72, 0.82);
  const craneCabWin = new THREE.Mesh(craneCabWinGeo, windowMat);
  craneCabWin.position.set(-0.78, 2.92, -0.78);
  bigCraneGroup.add(craneCabWin);

  const craneMastGeo = new THREE.BoxGeometry(0.42, 2.25, 0.42);
  const craneMast = new THREE.Mesh(craneMastGeo, marineSteelMat);
  craneMast.position.set(0, 4.4, 0.25);
  craneMast.castShadow = true;
  bigCraneGroup.add(craneMast);

  const bigJibGeo = new THREE.BoxGeometry(0.36, 0.42, 6.2);
  const bigJib = new THREE.Mesh(bigJibGeo, pylonMat);
  bigJib.position.set(0, 5.1, -2.55);
  bigJib.rotation.x = 0.26;
  bigJib.castShadow = true;
  bigCraneGroup.add(bigJib);

  const bigCableGeo = new THREE.CylinderGeometry(0.035, 0.035, 2.6, 8);
  const bigCable = new THREE.Mesh(bigCableGeo, slateMat);
  bigCable.position.set(0, 4.5, -5.2);
  bigCraneGroup.add(bigCable);

  // 7. Moored Freighter (North Quay) & Traditional Nusantara Fishing Vessel (South Quay)
  const vessel1 = buildCargoFreighterVessel(reg, whiteMat, windowMat, pylonMat);
  vessel1.position.set(1.8, 0, -14.2);
  vessel1.rotation.y = Math.PI / 2;
  root.add(vessel1);

  const vessel2 = buildNusantaraTraditionalBoat(reg, {
    position: [1.2, 0, 6.05],
    headingRad: Math.PI,
    scale: 1.06,
  });
  root.add(vessel2.group);

  // 8. Tapered Galvanized Harbor High-Mast Lamp Standards
  const poleGeo = new THREE.CylinderGeometry(0.05, 0.09, 4.65, 8);
  const fixtureGeo = new THREE.BoxGeometry(0.42, 0.1, 0.22);
  const lampLensGeo = new THREE.BoxGeometry(0.34, 0.05, 0.16);
  [
    [-9.9, 1.4],
    [-9.9, -4.6],
    [-1.6, 3.3],
    [8.2, 3.3],
  ].forEach(([lx, lz]) => {
    const pole = new THREE.Mesh(poleGeo, galvSteelMat);
    pole.position.set(lx, QUAY_TOP_Y + 2.32, lz);
    pole.castShadow = true;
    root.add(pole);

    const fixture = new THREE.Mesh(fixtureGeo, slateMat);
    fixture.position.set(lx, QUAY_TOP_Y + 4.65, lz);
    root.add(fixture);

    const lens = new THREE.Mesh(lampLensGeo, lampBulbMat);
    lens.position.set(lx, QUAY_TOP_Y + 4.59, lz);
    root.add(lens);
  });

  reg.disposables.geometries.push(
    mainQuayGeo,
    westPierGeo,
    pilingGeo,
    fenderGeo,
    bollardGeo,
    bollardCapGeo,
    roadGeo,
    safetyCurbGeo,
    westCurbGeo,
    tpiBaseGeo,
    hangarGeo,
    gableGeo,
    columnGeo,
    shutterGeo,
    shutterLintelGeo,
    canopyGeo,
    clerestoryGeo,
    chillerGeo,
    ridgeVentGeo,
    stairStepGeo,
    lowerTowerGeo,
    lowerWinGeo,
    steelDoorGeo,
    bridgeBodyGeo,
    bridgeBandGeo,
    visorGeo,
    signGeo,
    mastBaseGeo,
    aisDomeGeo,
    radarBarGeo,
    scaleFrameGeo,
    scalePadGeo,
    postGeo,
    bezelGeo,
    screenGeo,
    walkGeo,
    reeferGeo,
    cranePedestalGeo,
    craneHouseGeo,
    craneCabWinGeo,
    craneMastGeo,
    bigJibGeo,
    bigCableGeo,
    poleGeo,
    fixtureGeo,
    lampLensGeo,
  );
  reg.disposables.materials.push(
    whiteMat,
    windowMat,
    pylonMat,
    slateMat,
    galvSteelMat,
    marineSteelMat,
    pierTimberMat,
    blueCrateMat,
    fishBodyMat,
    fishFinMat,
    curbMat,
    skylightMat,
    lampBulbMat,
    signMat,
    iotScreenMat,
    contRedMat,
    contBlueMat,
    contOliveMat,
  );
  reg.disposables.textures.push(iotDisplay.texture);

  return {
    group: root,
    radarPivot,
    setIotWeight: iotDisplay.setReading,
    weighedFishCrate,
    vessel1,
    vessel2,
    materials: {
      whiteMat,
      pylonMat,
      slateMat,
      galvSteelMat,
      blueCrateMat,
      fishBodyMat,
      fishFinMat,
      iotScreenMat,
      lampBulbMat,
    },
  };
}
