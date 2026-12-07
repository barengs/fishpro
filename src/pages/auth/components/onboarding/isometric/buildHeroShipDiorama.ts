import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  buildCrewFigure,
  createBrandPlaqueTexture,
  createGroundLabelTexture,
  createHullShape,
  createRoofRingTexture,
  createRoundedRectShape,
  sampleOceanWaveHeight,
  type ThemeReactiveMaterials,
} from "./isometricHelpers";

export interface HeroShipDioramaHandle {
  group: THREE.Group;
  update: (elapsed: number) => void;
}

export function buildHeroShipDiorama(reg: ThemeReactiveMaterials): HeroShipDioramaHandle {
  const root = new THREE.Group();
  root.position.set(1.8, 0, 0.55);

  const vesselGroup = new THREE.Group();
  // Broadside-forward angle: deck, crane, crates & bow extend clearly to the right while cabin faces camera
  vesselGroup.rotation.y = -Math.PI * 0.56;
  root.add(vesselGroup);

  // 1. Sleek Bevelled Outer Crimson Hull
  const hullShape = createHullShape(11.4, 4.35);
  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 1.05,
    bevelEnabled: true,
    bevelThickness: 0.18,
    bevelSize: 0.16,
    bevelSegments: 4,
    curveSegments: 20,
  });
  hullGeo.rotateX(-Math.PI / 2);

  const hullMat = new THREE.MeshStandardMaterial({
    color: "#c8372d",
    roughness: 0.8,
    metalness: 0.05,
  });
  const hullMesh = new THREE.Mesh(hullGeo, hullMat);
  hullMesh.position.y = -0.15;
  hullMesh.castShadow = true;
  hullMesh.receiveShadow = true;
  vesselGroup.add(hullMesh);

  // 2. White Architectural Gunwale Rim
  const rimShape = createHullShape(11.15, 4.18);
  const rimGeo = new THREE.ExtrudeGeometry(rimShape, {
    depth: 0.26,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.08,
    bevelSegments: 3,
    curveSegments: 20,
  });
  rimGeo.rotateX(-Math.PI / 2);
  const whiteMat = new THREE.MeshStandardMaterial({
    color: "#f8fafc",
    roughness: 0.82,
    metalness: 0.03,
  });
  reg.whiteWallMats.push(whiteMat);

  const rimMesh = new THREE.Mesh(rimGeo, whiteMat);
  rimMesh.position.y = 0.88;
  rimMesh.castShadow = true;
  rimMesh.receiveShadow = true;
  vesselGroup.add(rimMesh);

  // 3. Recessed Clean Deck Surface
  const deckShape = createHullShape(10.35, 3.6);
  const deckGeo = new THREE.ExtrudeGeometry(deckShape, {
    depth: 0.12,
    bevelEnabled: false,
    curveSegments: 16,
  });
  deckGeo.rotateX(-Math.PI / 2);
  const deckMat = new THREE.MeshStandardMaterial({
    color: "#dbeafe",
    roughness: 0.9,
    metalness: 0.02,
  });
  const deckMesh = new THREE.Mesh(deckGeo, deckMat);
  deckMesh.position.y = 1.1;
  deckMesh.receiveShadow = true;
  vesselGroup.add(deckMesh);

  // 4. Rounded Clay Wheelhouse Tower (stylized diorama centerpiece)
  const bridgeGroup = new THREE.Group();
  bridgeGroup.position.set(0, 1.2, 1.9);
  vesselGroup.add(bridgeGroup);

  const cabinGeo = new RoundedBoxGeometry(2.75, 2.35, 2.55, 5, 0.36);
  const cabinMesh = new THREE.Mesh(cabinGeo, whiteMat);
  cabinMesh.position.y = 1.18;
  cabinMesh.castShadow = true;
  cabinMesh.receiveShadow = true;
  bridgeGroup.add(cabinMesh);

  // Two wrap-around dark glass window ribbons (echoing rounded building strips)
  const windowMat = new THREE.MeshStandardMaterial({
    color: "#0f1e36",
    roughness: 0.3,
    metalness: 0.12,
  });
  reg.windowMats.push(windowMat);

  const upperWinGeo = new RoundedBoxGeometry(2.8, 0.34, 2.6, 4, 0.2);
  const upperWin = new THREE.Mesh(upperWinGeo, windowMat);
  upperWin.position.y = 1.46;
  bridgeGroup.add(upperWin);

  const lowerWinGeo = new RoundedBoxGeometry(2.8, 0.3, 2.6, 4, 0.2);
  const lowerWin = new THREE.Mesh(lowerWinGeo, windowMat);
  lowerWin.position.y = 0.96;
  bridgeGroup.add(lowerWin);

  // Lower stepped bridge helm wing on port-fore side
  const lowerWingGeo = new RoundedBoxGeometry(2.4, 0.95, 1.35, 4, 0.22);
  const lowerWing = new THREE.Mesh(lowerWingGeo, whiteMat);
  lowerWing.position.set(0, 0.48, -1.35);
  lowerWing.castShadow = true;
  lowerWing.receiveShadow = true;
  bridgeGroup.add(lowerWing);

  // Front "fishpro." forehead sign on +X (camera-facing) starboard bridge facade
  const brandTex = createBrandPlaqueTexture("fishpro.", "#f97316", "#0f172a");
  const brandNightTex = createBrandPlaqueTexture("fishpro.", "#fb923c", "#f8fafc");
  const brandMat = new THREE.MeshBasicMaterial({ map: brandTex, transparent: true });
  const brandGeo = new THREE.PlaneGeometry(1.6, 0.48);
  const brandFront = new THREE.Mesh(brandGeo, brandMat);
  brandFront.position.set(1.385, 1.88, 0.05);
  brandFront.rotation.y = Math.PI / 2;
  bridgeGroup.add(brandFront);
  reg.labelPlanes.push({ mesh: brandFront, dayTex: brandTex, nightTex: brandNightTex });

  // Circular radar / telemetry ring on cabin flat roof
  const roofRingTex = createRoofRingTexture("FP", "#2563eb", "#f97316");
  const roofRingMat = new THREE.MeshBasicMaterial({ map: roofRingTex, transparent: true });
  const roofRingGeo = new THREE.PlaneGeometry(1.55, 1.55);
  const roofRing = new THREE.Mesh(roofRingGeo, roofRingMat);
  roofRing.position.set(0, 2.36, 0.15);
  roofRing.rotation.x = -Math.PI / 2;
  bridgeGroup.add(roofRing);

  // Nav mast + spinning radar bar
  const mastGeo = new THREE.CylinderGeometry(0.05, 0.08, 1.25, 10);
  const navyMat = new THREE.MeshStandardMaterial({ color: "#1e3a8a", roughness: 0.65 });
  const mast = new THREE.Mesh(mastGeo, navyMat);
  mast.position.set(-0.55, 2.95, -0.55);
  mast.castShadow = true;
  bridgeGroup.add(mast);

  const radarPivot = new THREE.Group();
  radarPivot.position.set(-0.55, 3.22, -0.55);
  bridgeGroup.add(radarPivot);
  const radarBarGeo = new RoundedBoxGeometry(0.92, 0.1, 0.18, 2, 0.04);
  const radarBar = new THREE.Mesh(radarBarGeo, whiteMat);
  radarBar.castShadow = true;
  radarPivot.add(radarBar);

  const beaconMat = new THREE.MeshStandardMaterial({
    color: "#fef08a",
    emissive: "#fde047",
    emissiveIntensity: 0.9,
    roughness: 0.25,
  });
  reg.lampBulbMats.push(beaconMat);
  const beaconGeo = new THREE.SphereGeometry(0.11, 12, 10);
  const beacon = new THREE.Mesh(beaconGeo, beaconMat);
  beacon.position.set(-0.55, 3.62, -0.55);
  bridgeGroup.add(beacon);

  // 5. Tall Vertical Ribbed Orange Funnel / Telemetry Slab beside Wheelhouse (signature silhouette echo)
  const pylonMat = new THREE.MeshStandardMaterial({
    color: "#f97316",
    roughness: 0.78,
    metalness: 0.05,
  });
  reg.pylonMats.push(pylonMat);

  const pylonShape = createRoundedRectShape(0.46, 1.55, 0.12);
  const pylonGeo = new THREE.ExtrudeGeometry(pylonShape, {
    depth: 3.15,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 3,
  });
  pylonGeo.rotateX(-Math.PI / 2);
  const pylonMesh = new THREE.Mesh(pylonGeo, pylonMat);
  pylonMesh.position.set(-1.46, 1.15, 2.15);
  pylonMesh.castShadow = true;
  pylonMesh.receiveShadow = true;
  vesselGroup.add(pylonMesh);

  // Vertical cyan telemetry strip on top edge of orange funnel
  const iotStripMat = new THREE.MeshStandardMaterial({
    color: "#38bdf8",
    emissive: "#38bdf8",
    emissiveIntensity: 0.55,
    roughness: 0.25,
  });
  reg.skylightMats.push(iotStripMat);
  const iotStripGeo = new RoundedBoxGeometry(0.48, 0.16, 1.1, 2, 0.04);
  const iotStrip = new THREE.Mesh(iotStripGeo, iotStripMat);
  iotStrip.position.set(-1.46, 4.35, 2.15);
  vesselGroup.add(iotStrip);

  // 6. Foredeck Fish-Hold Hatch + Skylights + Crates + Knuckle Crane
  const hatchGeo = new RoundedBoxGeometry(2.15, 0.42, 2.45, 4, 0.14);
  const hatch = new THREE.Mesh(hatchGeo, whiteMat);
  hatch.position.set(-0.1, 1.38, -2.05);
  hatch.castShadow = true;
  hatch.receiveShadow = true;
  vesselGroup.add(hatch);

  const skyGeo = new RoundedBoxGeometry(0.68, 0.08, 0.85, 2, 0.03);
  [-0.52, 0.35].forEach((xPos) => {
    const s = new THREE.Mesh(skyGeo, iotStripMat);
    s.position.set(xPos, 1.61, -2.05);
    vesselGroup.add(s);
  });

  // Mini Deck Unloading Crane (safety orange + navy base)
  const craneBaseGeo = new THREE.CylinderGeometry(0.22, 0.28, 0.9, 12);
  const craneBase = new THREE.Mesh(craneBaseGeo, navyMat);
  craneBase.position.set(-1.15, 1.62, -0.5);
  craneBase.castShadow = true;
  vesselGroup.add(craneBase);

  const craneBoomGeo = new RoundedBoxGeometry(0.22, 0.22, 2.1, 2, 0.06);
  const craneBoom = new THREE.Mesh(craneBoomGeo, pylonMat);
  craneBoom.position.set(-0.65, 2.25, -1.25);
  craneBoom.rotation.set(0.32, -0.52, 0);
  craneBoom.castShadow = true;
  vesselGroup.add(craneBoom);

  // Insulated fish crates stacked cleanly on aft-port and foredeck
  const crateBlueMat = new THREE.MeshStandardMaterial({ color: "#0284c7", roughness: 0.78 });
  const crateGeo = new RoundedBoxGeometry(0.62, 0.38, 0.46, 3, 0.08);
  const cratePositions: Array<[number, number, number, boolean, number]> = [
    [-1.05, 1.36, -3.55, false, 0.15],
    [-0.35, 1.36, -3.68, true, -0.08],
    [-0.68, 1.74, -3.6, true, 0.05],
    [1.05, 1.36, -1.25, true, 0.18],
    [1.05, 1.36, -1.85, false, -0.1],
  ];
  cratePositions.forEach(([x, y, z, isOrange, rotY]) => {
    const m = new THREE.Mesh(crateGeo, isOrange ? pylonMat : crateBlueMat);
    m.position.set(x, y, z);
    m.rotation.y = rotY;
    m.castShadow = true;
    m.receiveShadow = true;
    vesselGroup.add(m);
  });

  // Two tiny miniature crew members on deck
  const crew1 = buildCrewFigure(reg, "#f97316", "#facc15");
  crew1.position.set(0.95, 1.18, -0.3);
  vesselGroup.add(crew1);

  const crew2 = buildCrewFigure(reg, "#1e3a8a", "#f8fafc");
  crew2.position.set(-1.12, 1.18, 0.45);
  vesselGroup.add(crew2);

  // 7. Gentle Animated V-Wake & Floating Channel Buoys on Water
  const wakeMat = new THREE.MeshBasicMaterial({
    color: "#e0f2fe",
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  const wakeRingGeo = new THREE.RingGeometry(1.1, 1.34, 24);
  wakeRingGeo.rotateX(-Math.PI / 2);
  const wake1 = new THREE.Mesh(wakeRingGeo, wakeMat);
  wake1.position.set(0, 0.42, 5.8);
  vesselGroup.add(wake1);

  const wake2 = new THREE.Mesh(wakeRingGeo, wakeMat.clone());
  wake2.position.set(0, 0.42, 7.2);
  vesselGroup.add(wake2);

  // Channel Buoys casting crisp shadows on undulating water
  const buoyGroup = new THREE.Group();
  buoyGroup.position.set(-4.6, 0, 4.2);
  const buoyFloatGeo = new THREE.CylinderGeometry(0.58, 0.65, 0.34, 16);
  const buoyFloat = new THREE.Mesh(buoyFloatGeo, pylonMat);
  buoyFloat.position.y = 0.15;
  buoyFloat.castShadow = true;
  buoyGroup.add(buoyFloat);
  const buoyTowerGeo = new THREE.CylinderGeometry(0.16, 0.34, 0.72, 12);
  const buoyTower = new THREE.Mesh(buoyTowerGeo, whiteMat);
  buoyTower.position.y = 0.65;
  buoyTower.castShadow = true;
  buoyGroup.add(buoyTower);
  const buoyLightGeo = new THREE.SphereGeometry(0.13, 10, 8);
  const buoyLight = new THREE.Mesh(buoyLightGeo, beaconMat);
  buoyLight.position.y = 1.06;
  buoyGroup.add(buoyLight);
  root.add(buoyGroup);

  // Clean angled ocean-surface callout kept well inside viewport beside foreground ship
  const labelDayTex = createGroundLabelTexture("Pantau dari laut.", "Akurat dan real-time.", "rgba(248, 250, 252, 0.88)");
  const labelNightTex = createGroundLabelTexture("Pantau dari laut.", "Akurat dan real-time.", "rgba(186, 230, 253, 0.8)");
  const labelMat = new THREE.MeshBasicMaterial({ map: labelDayTex, transparent: true, depthWrite: false });
  const labelGeo = new THREE.PlaneGeometry(4.1, 1.16);
  const labelMesh = new THREE.Mesh(labelGeo, labelMat);
  labelMesh.position.set(0.75, 0.52, 4.35);
  labelMesh.rotation.x = -Math.PI / 2;
  labelMesh.rotation.z = 0.12;
  root.add(labelMesh);
  reg.labelPlanes.push({ mesh: labelMesh, dayTex: labelDayTex, nightTex: labelNightTex });

  reg.disposables.geometries.push(
    hullGeo,
    rimGeo,
    deckGeo,
    cabinGeo,
    upperWinGeo,
    lowerWinGeo,
    lowerWingGeo,
    brandGeo,
    roofRingGeo,
    mastGeo,
    radarBarGeo,
    beaconGeo,
    pylonGeo,
    iotStripGeo,
    hatchGeo,
    skyGeo,
    craneBaseGeo,
    craneBoomGeo,
    crateGeo,
    wakeRingGeo,
    buoyFloatGeo,
    buoyTowerGeo,
    buoyLightGeo,
    labelGeo,
  );
  reg.disposables.materials.push(
    hullMat,
    deckMat,
    navyMat,
    crateBlueMat,
    wakeMat,
    wake2.material as THREE.Material,
    brandMat,
    roofRingMat,
    labelMat,
  );
  reg.disposables.textures.push(brandTex, brandNightTex, roofRingTex, labelDayTex, labelNightTex);

  return {
    group: root,
    update(elapsed: number) {
      vesselGroup.position.y = sampleOceanWaveHeight(1.8, 0.55, elapsed) * 0.65;
      vesselGroup.rotation.z = Math.sin(elapsed * 0.95) * 0.025;
      vesselGroup.rotation.x = Math.cos(elapsed * 0.8) * 0.018;
      radarPivot.rotation.y = elapsed * 1.1;

      buoyGroup.position.y = sampleOceanWaveHeight(-2.8, 4.75, elapsed) * 0.75;
      buoyGroup.rotation.z = Math.sin(elapsed * 1.4) * 0.065;

      labelMesh.position.y = 0.52 + sampleOceanWaveHeight(2.55, 4.9, elapsed) * 0.45;

      const phase1 = (elapsed * 0.42) % 1;
      wake1.scale.setScalar(0.85 + phase1 * 0.95);
      wakeMat.opacity = (1 - phase1) * 0.34;

      const phase2 = (elapsed * 0.42 + 0.5) % 1;
      wake2.scale.setScalar(0.85 + phase2 * 0.95);
      (wake2.material as THREE.MeshBasicMaterial).opacity = (1 - phase2) * 0.34;
    },
  };
}
