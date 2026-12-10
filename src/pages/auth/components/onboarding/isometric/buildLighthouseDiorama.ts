import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { STANDARD_CREW_SCALE } from "./isometricFigures";
import {
  buildCrewFigure,
  createGroundLabelTexture,
  createHullShape,
  createRoundedRectShape,
  sampleOceanWaveHeight,
  type ThemeReactiveMaterials,
} from "./isometricHelpers";

export interface LighthouseDioramaHandle {
  group: THREE.Group;
  setNightAmount: (nightAmt: number) => void;
  update: (elapsed: number) => void;
}

export const LIGHTHOUSE_HUB_ORIGIN = new THREE.Vector3(-8, 0, -54);

export function buildLighthouseDiorama(reg: ThemeReactiveMaterials): LighthouseDioramaHandle {
  const root = new THREE.Group();
  root.position.copy(LIGHTHOUSE_HUB_ORIGIN);

  const concreteMat = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    map: reg.concreteDayTex,
    roughness: 0.9,
    metalness: 0.02,
  });
  reg.concreteMats.push(concreteMat);

  const whiteMat = new THREE.MeshStandardMaterial({
    color: "#d8d4c8",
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

  const rockMat = new THREE.MeshStandardMaterial({ color: "#475569", roughness: 0.92, metalness: 0.03 });
  const sandMat = new THREE.MeshStandardMaterial({ color: "#e2e8f0", roughness: 0.88, metalness: 0.02 });
  const slateMat = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.82 });
  const redMat = new THREE.MeshStandardMaterial({ color: "#c8372d", roughness: 0.78 });
  const shrubMat = new THREE.MeshStandardMaterial({ color: "#4d7c0f", roughness: 0.86 });
  const timberMat = new THREE.MeshStandardMaterial({ color: "#7a5a40", roughness: 0.85 });
  const mintSteelMat = new THREE.MeshStandardMaterial({ color: "#6ec7a7", roughness: 0.75 });
  const sageRoofMat = new THREE.MeshStandardMaterial({ color: "#5e7d7c", roughness: 0.82 });
  const tankGreenMat = new THREE.MeshStandardMaterial({ color: "#7cc992", roughness: 0.72 });
  reg.disposables.materials.push(mintSteelMat, sageRoofMat, tankGreenMat);

  const beaconMat = new THREE.MeshStandardMaterial({
    color: "#fef08a",
    emissive: "#fde047",
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });
  reg.lampBulbMats.push(beaconMat);

  // 1. Rocky Coastal Reef Island surrounded by undulating ocean
  const reefGeo = new THREE.CylinderGeometry(4.75, 5.5, 0.85, 20);
  const reef = new THREE.Mesh(reefGeo, rockMat);
  reef.position.set(0, 0.12, 0);
  reef.scale.set(1.05, 1, 0.92);
  reef.castShadow = true;
  reef.receiveShadow = true;
  root.add(reef);

  const terraceGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(7.6, 6.4, 2.2), {
    depth: 0.55,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.14,
    bevelSegments: 4,
  });
  terraceGeo.rotateX(-Math.PI / 2);
  const terrace = new THREE.Mesh(terraceGeo, sandMat);
  terrace.position.set(0, 0.52, 0);
  terrace.castShadow = true;
  terrace.receiveShadow = true;
  root.add(terrace);

  // Accent coastal boulders tucked along non-berthing shorelines
  const boulderGeo = new THREE.DodecahedronGeometry(0.95, 1);
  [
    [-1.55, 0.26, 3.65, 0.86],
    [-3.35, 0.28, -2.95, 0.88],
    [4.15, 0.3, 1.35, 0.95],
    [3.65, 0.25, -2.75, 0.78],
  ].forEach(([x, y, z, s]) => {
    const b = new THREE.Mesh(boulderGeo, rockMat);
    b.position.set(x, y, z);
    b.scale.set(s, s * 0.62, s * 0.9);
    b.castShadow = true;
    b.receiveShadow = true;
    root.add(b);
  });

  // 2. Crisp Angular Anime-Style Keeper Cottage / Radar Relay House
  const cottageGroup = new THREE.Group();
  cottageGroup.position.set(1.75, 1.15, 0.65);
  root.add(cottageGroup);

  const cottageGeo = new THREE.BoxGeometry(2.75, 1.5, 2.15);
  const cottage = new THREE.Mesh(cottageGeo, whiteMat);
  cottage.position.y = 0.75;
  cottage.castShadow = true;
  cottage.receiveShadow = true;
  cottageGroup.add(cottage);

  const cottageRoofGeo = new THREE.BoxGeometry(2.98, 0.16, 2.38);
  const cottageRoof = new THREE.Mesh(cottageRoofGeo, sageRoofMat);
  cottageRoof.position.y = 1.56;
  cottageRoof.castShadow = true;
  cottageGroup.add(cottageRoof);

  const cottageWinGeo = new THREE.BoxGeometry(2.8, 0.34, 0.55);
  [-0.45, 0.45].forEach((wz) => {
    const win = new THREE.Mesh(cottageWinGeo, windowMat);
    win.position.set(0, 0.88, wz);
    cottageGroup.add(win);
  });

  // Mint-green canopy & small rooftop water tank on keeper cottage
  const cottageCanopyGeo = new THREE.BoxGeometry(1.6, 0.1, 0.65);
  const cottageCanopy = new THREE.Mesh(cottageCanopyGeo, mintSteelMat);
  cottageCanopy.position.set(-0.3, 1.18, 1.38);
  cottageGroup.add(cottageCanopy);

  const solarGeo = new THREE.BoxGeometry(0.85, 0.1, 1.1);
  const panel = new THREE.Mesh(solarGeo, skylightMat);
  panel.position.set(-0.55, 1.69, 0);
  cottageGroup.add(panel);

  const miniTankGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.72, 10);
  const miniTank = new THREE.Mesh(miniTankGeo, tankGreenMat);
  miniTank.position.set(0.65, 2.0, -0.2);
  miniTank.castShadow = true;
  cottageGroup.add(miniTank);

  // Crisp angular orange signal fin flanking the keeper cottage
  const finGeo = new THREE.BoxGeometry(0.38, 2.45, 0.95);
  const fin = new THREE.Mesh(finGeo, pylonMat);
  fin.position.set(1.42, 1.22, -0.55);
  fin.castShadow = true;
  fin.receiveShadow = true;
  cottageGroup.add(fin);

  reg.disposables.geometries.push(cottageRoofGeo, cottageCanopyGeo, miniTankGeo);

  // 3. Crisp Octagonal Anime-Style Lighthouse Tower (Mercusuar FishPro)
  const towerGroup = new THREE.Group();
  towerGroup.position.set(-0.9, 1.15, -0.55);
  root.add(towerGroup);

  const plinthGeo = new THREE.CylinderGeometry(1.62, 1.78, 0.55, 8);
  const plinth = new THREE.Mesh(plinthGeo, concreteMat);
  plinth.position.y = 0.27;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  towerGroup.add(plinth);

  const shaftGeo = new THREE.CylinderGeometry(0.98, 1.42, 4.9, 8);
  const shaft = new THREE.Mesh(shaftGeo, whiteMat);
  shaft.position.y = 2.95;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  towerGroup.add(shaft);

  // Base entrance vestibule with mint-green roof
  const entryGeo = new THREE.BoxGeometry(1.0, 1.15, 0.85);
  const entry = new THREE.Mesh(entryGeo, whiteMat);
  entry.position.set(0, 0.95, 1.35);
  entry.castShadow = true;
  towerGroup.add(entry);
  const entryRoofGeo = new THREE.BoxGeometry(1.16, 0.12, 1.0);
  const entryRoof = new THREE.Mesh(entryRoofGeo, mintSteelMat);
  entryRoof.position.set(0, 1.56, 1.35);
  towerGroup.add(entryRoof);
  reg.disposables.geometries.push(entryGeo, entryRoofGeo);

  // Two crisp maritime crimson collar bands around octagonal tower shaft
  const band1Geo = new THREE.CylinderGeometry(1.24, 1.32, 0.72, 8);
  const band1 = new THREE.Mesh(band1Geo, redMat);
  band1.position.y = 2.1;
  band1.castShadow = true;
  towerGroup.add(band1);

  const band2Geo = new THREE.CylinderGeometry(1.07, 1.15, 0.72, 8);
  const band2 = new THREE.Mesh(band2Geo, redMat);
  band2.position.y = 4.0;
  band2.castShadow = true;
  towerGroup.add(band2);

  // Octagonal Gallery Balcony Deck
  const galleryGeo = new THREE.CylinderGeometry(1.28, 1.12, 0.28, 8);
  const gallery = new THREE.Mesh(galleryGeo, slateMat);
  gallery.position.y = 5.48;
  gallery.castShadow = true;
  towerGroup.add(gallery);

  const railGeo = new THREE.TorusGeometry(1.22, 0.045, 6, 8);
  railGeo.rotateX(Math.PI / 2);
  const rail = new THREE.Mesh(railGeo, whiteMat);
  rail.position.y = 5.75;
  towerGroup.add(rail);

  // Lantern Room Glass + Glowing Core
  const lanternGlassMat = new THREE.MeshStandardMaterial({
    color: "#bae6fd",
    emissive: "#fde68a",
    emissiveIntensity: 0.45,
    roughness: 0.18,
    metalness: 0.1,
    transparent: true,
    opacity: 0.82,
  });
  const lanternGeo = new THREE.CylinderGeometry(0.84, 0.84, 0.96, 8);
  const lantern = new THREE.Mesh(lanternGeo, lanternGlassMat);
  lantern.position.y = 6.08;
  towerGroup.add(lantern);

  const coreGeo = new THREE.SphereGeometry(0.44, 16, 14);
  const core = new THREE.Mesh(coreGeo, beaconMat);
  core.position.y = 6.08;
  towerGroup.add(core);

  // Octagonal Crimson Dome Cap & Finial
  const domeGeo = new THREE.CylinderGeometry(0.08, 1.02, 0.88, 8);
  const dome = new THREE.Mesh(domeGeo, redMat);
  dome.position.y = 6.95;
  dome.castShadow = true;
  towerGroup.add(dome);

  const rodGeo = new THREE.CylinderGeometry(0.03, 0.04, 0.55, 8);
  const rod = new THREE.Mesh(rodGeo, slateMat);
  rod.position.y = 7.62;
  towerGroup.add(rod);

  // 4. Sweeping Dual Volumetric Light Beams (rotating 360 across ocean)
  const beamPivot = new THREE.Group();
  beamPivot.position.y = 6.08;
  towerGroup.add(beamPivot);

  const beamMat = new THREE.MeshBasicMaterial({
    color: "#fef08a",
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const beamConeGeo = new THREE.ConeGeometry(2.5, 13.5, 24, 1, true);
  // Point apex at tower lantern, flaring outward horizontally & slightly downward toward waves
  beamConeGeo.translate(0, -6.75, 0);
  beamConeGeo.rotateZ(Math.PI / 2);

  const beamRight = new THREE.Mesh(beamConeGeo, beamMat);
  beamRight.rotation.z = -0.18;
  beamPivot.add(beamRight);

  const beamLeft = new THREE.Mesh(beamConeGeo, beamMat);
  beamLeft.rotation.order = "ZYX";
  beamLeft.rotation.y = Math.PI;
  beamLeft.rotation.z = -0.18;
  beamPivot.add(beamLeft);

  // 5. Crisp Timber Supply Pier & Cleanly Berthed Patrol Boat in Deep Water
  const miniPierGeo = new THREE.BoxGeometry(2.95, 0.24, 1.4);
  const miniPier = new THREE.Mesh(miniPierGeo, timberMat);
  miniPier.position.set(-5.05, 0.82, 0.85);
  miniPier.castShadow = true;
  miniPier.receiveShadow = true;
  root.add(miniPier);

  const pierPilingGeo = new THREE.CylinderGeometry(0.11, 0.12, 1.15, 10);
  [
    [-5.35, 0.3],
    [-5.35, 1.4],
    [-6.3, 0.3],
    [-6.3, 1.4],
  ].forEach(([px, pz]) => {
    const piling = new THREE.Mesh(pierPilingGeo, slateMat);
    piling.position.set(px, 0.22, pz);
    piling.castShadow = true;
    root.add(piling);
  });

  const pierBollardGeo = new THREE.CylinderGeometry(0.08, 0.105, 0.24, 10);
  const bollardPosA = new THREE.Vector3(-6.28, 1.1, 0.34);
  const bollardPosB = new THREE.Vector3(-6.28, 1.1, 1.36);
  [bollardPosA, bollardPosB].forEach((pos) => {
    const bollard = new THREE.Mesh(pierBollardGeo, slateMat);
    bollard.position.set(pos.x, 1.06, pos.z);
    bollard.castShadow = true;
    root.add(bollard);
  });

  const pierFenderGeo = new RoundedBoxGeometry(0.16, 0.22, 0.42, 2, 0.04);
  [0.48, 1.22].forEach((fz) => {
    const fender = new THREE.Mesh(pierFenderGeo, slateMat);
    fender.position.set(-6.58, 0.72, fz);
    fender.castShadow = true;
    root.add(fender);
  });

  const boatPos = new THREE.Vector3(-7.62, 0, 0.85);
  const keeperBoat = new THREE.Group();
  keeperBoat.position.copy(boatPos);
  keeperBoat.rotation.y = 0;
  root.add(keeperBoat);

  const boatHullGeo = new THREE.ExtrudeGeometry(createHullShape(3.5, 1.48), {
    depth: 0.52,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.07,
    bevelSegments: 3,
    curveSegments: 14,
  });
  boatHullGeo.rotateX(-Math.PI / 2);
  const boatHull = new THREE.Mesh(boatHullGeo, pylonMat);
  boatHull.position.y = -0.1;
  boatHull.castShadow = true;
  keeperBoat.add(boatHull);

  const boatRimGeo = new THREE.ExtrudeGeometry(createHullShape(3.34, 1.34), {
    depth: 0.13,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.035,
    bevelSegments: 3,
    curveSegments: 14,
  });
  boatRimGeo.rotateX(-Math.PI / 2);
  const boatRim = new THREE.Mesh(boatRimGeo, whiteMat);
  boatRim.position.y = 0.48;
  boatRim.castShadow = true;
  keeperBoat.add(boatRim);

  const boatCabGeo = new RoundedBoxGeometry(0.86, 0.68, 0.94, 3, 0.12);
  const boatCab = new THREE.Mesh(boatCabGeo, whiteMat);
  boatCab.position.set(0, 0.88, 0.28);
  boatCab.castShadow = true;
  keeperBoat.add(boatCab);

  const boatWinGeo = new RoundedBoxGeometry(0.9, 0.18, 0.97, 2, 0.05);
  const boatWin = new THREE.Mesh(boatWinGeo, windowMat);
  boatWin.position.set(0, 0.98, 0.28);
  keeperBoat.add(boatWin);

  const boatMastGeo = new THREE.CylinderGeometry(0.03, 0.04, 0.36, 8);
  const boatMast = new THREE.Mesh(boatMastGeo, slateMat);
  boatMast.position.set(0, 1.38, 0.28);
  keeperBoat.add(boatMast);

  const boatSupplyGeo = new RoundedBoxGeometry(0.46, 0.26, 0.38, 2, 0.05);
  const boatSupply = new THREE.Mesh(boatSupplyGeo, slateMat);
  boatSupply.position.set(0.04, 0.72, -0.62);
  boatSupply.castShadow = true;
  keeperBoat.add(boatSupply);

  const ropeGeo = new THREE.CylinderGeometry(0.025, 0.025, 1, 6);
  const ropeA = new THREE.Mesh(ropeGeo, slateMat);
  const ropeB = new THREE.Mesh(ropeGeo, slateMat);
  root.add(ropeA, ropeB);

  const cleatLocalA = new THREE.Vector3(0.6, 0.64, -0.52);
  const cleatLocalB = new THREE.Vector3(0.6, 0.64, 0.52);
  const upAxis = new THREE.Vector3(0, 1, 0);
  const tmpCleatWorld = new THREE.Vector3();
  const tmpRopeDir = new THREE.Vector3();
  const syncMooringRope = (ropeMesh: THREE.Mesh, from: THREE.Vector3, cleatLocal: THREE.Vector3) => {
    const rz = keeperBoat.rotation.z;
    const cosZ = Math.cos(rz);
    const sinZ = Math.sin(rz);
    tmpCleatWorld.set(
      keeperBoat.position.x + cleatLocal.x * cosZ - cleatLocal.y * sinZ,
      keeperBoat.position.y + cleatLocal.x * sinZ + cleatLocal.y * cosZ,
      keeperBoat.position.z + cleatLocal.z,
    );
    tmpRopeDir.subVectors(tmpCleatWorld, from);
    const dist = tmpRopeDir.length();
    if (dist < 1e-4) return;
    ropeMesh.position.addVectors(from, tmpCleatWorld).multiplyScalar(0.5);
    ropeMesh.scale.set(1, dist, 1);
    ropeMesh.quaternion.setFromUnitVectors(upAxis, tmpRopeDir.divideScalar(dist));
  };
  syncMooringRope(ropeA, bollardPosA, cleatLocalA);
  syncMooringRope(ropeB, bollardPosB, cleatLocalB);

  // Lighthouse Keeper + Coastal Shrubs
  const keeper = buildCrewFigure(reg, "#1e3a8a", "#f8fafc");
  keeper.scale.setScalar(STANDARD_CREW_SCALE);
  keeper.position.set(0.25, 1.15, 2.15);
  root.add(keeper);

  const shrubGeo = new THREE.SphereGeometry(0.38, 12, 10);
  [
    [3.1, 1.25, -1.6],
    [3.45, 1.18, -1.15],
    [-2.5, 1.22, -2.0],
  ].forEach(([x, y, z], idx) => {
    const sh = new THREE.Mesh(shrubGeo, shrubMat);
    sh.position.set(x, y, z);
    sh.scale.setScalar(idx === 1 ? 0.78 : 1.0);
    sh.castShadow = true;
    root.add(sh);
  });

  // Water callout beside island
  const quoteDayTex = createGroundLabelTexture("Terawasi penuh.", "Siang dan malam.", "rgba(248, 250, 252, 0.88)");
  const quoteNightTex = createGroundLabelTexture("Terawasi penuh.", "Siang dan malam.", "rgba(186, 230, 253, 0.82)");
  const quoteMat = new THREE.MeshBasicMaterial({ map: quoteDayTex, transparent: true, depthWrite: false });
  const quoteGeo = new THREE.PlaneGeometry(4.0, 1.14);
  const quoteMesh = new THREE.Mesh(quoteGeo, quoteMat);
  quoteMesh.position.set(-1.6, 0.54, 5.25);
  quoteMesh.rotation.x = -Math.PI / 2;
  quoteMesh.rotation.z = 0.1;
  root.add(quoteMesh);
  reg.labelPlanes.push({ mesh: quoteMesh, dayTex: quoteDayTex, nightTex: quoteNightTex });

  reg.disposables.geometries.push(
    reefGeo,
    terraceGeo,
    boulderGeo,
    cottageGeo,
    cottageWinGeo,
    solarGeo,
    finGeo,
    plinthGeo,
    shaftGeo,
    band1Geo,
    band2Geo,
    galleryGeo,
    railGeo,
    lanternGeo,
    coreGeo,
    domeGeo,
    rodGeo,
    beamConeGeo,
    miniPierGeo,
    pierPilingGeo,
    pierBollardGeo,
    pierFenderGeo,
    boatHullGeo,
    boatRimGeo,
    boatCabGeo,
    boatWinGeo,
    boatMastGeo,
    boatSupplyGeo,
    ropeGeo,
    shrubGeo,
    quoteGeo,
  );
  reg.disposables.materials.push(
    concreteMat,
    rockMat,
    sandMat,
    slateMat,
    redMat,
    shrubMat,
    timberMat,
    lanternGlassMat,
    beamMat,
    quoteMat,
  );
  reg.disposables.textures.push(quoteDayTex, quoteNightTex);

  return {
    group: root,
    setNightAmount(nightAmt: number) {
      const beamStrength = THREE.MathUtils.smoothstep(nightAmt, 0.25, 0.85);
      beamPivot.visible = beamStrength > 0.01;
      beamMat.opacity = beamStrength * 0.36;
      lanternGlassMat.emissiveIntensity = beamStrength * 1.35;
    },
    update(elapsed: number) {
      beamPivot.rotation.y = elapsed * 0.52;
      keeperBoat.position.y =
        sampleOceanWaveHeight(
          LIGHTHOUSE_HUB_ORIGIN.x + boatPos.x,
          LIGHTHOUSE_HUB_ORIGIN.z + boatPos.z,
          elapsed,
        ) * 0.7;
      keeperBoat.rotation.z = Math.sin(elapsed * 1.1) * 0.03;
      syncMooringRope(ropeA, bollardPosA, cleatLocalA);
      syncMooringRope(ropeB, bollardPosB, cleatLocalB);
      quoteMesh.position.y =
        0.54 +
        sampleOceanWaveHeight(
          LIGHTHOUSE_HUB_ORIGIN.x - 1.6,
          LIGHTHOUSE_HUB_ORIGIN.z + 5.25,
          elapsed,
        ) *
          0.45;
    },
  };
}
