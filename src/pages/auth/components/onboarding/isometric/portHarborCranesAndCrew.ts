import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { STANDARD_CREW_SCALE } from "./isometricFigures";
import {
  animateCrewStride,
  buildCrewFigure,
  sampleOceanWaveHeight,
  type ThemeReactiveMaterials,
} from "./isometricHelpers";
import {
  buildFishCrate,
  HARBOR_HUB_ORIGIN,
  QUAY_TOP_Y,
  type PortHarborMaterials,
  type PortHarborStructuresResult,
} from "./portHarborStructures";

export interface PortHarborCranesAndCrewRefs {
  crane1Swing: THREE.Group;
  crane1Cable: THREE.Mesh;
  crane1Basket: THREE.Group;
  crane2Swing: THREE.Group;
  crane2Cable: THREE.Mesh;
  crane2Basket: THREE.Group;
  officer: THREE.Group;
  carrierWorker: THREE.Group;
  carriedCrate: THREE.Group;
  southCarrier: THREE.Group;
  southCarriedCrate: THREE.Group;
}

export function buildPortHarborCranesAndCrew(
  reg: ThemeReactiveMaterials,
  root: THREE.Group,
  materials: PortHarborMaterials,
): PortHarborCranesAndCrewRefs {
  const { pylonMat, slateMat, galvSteelMat, blueCrateMat, fishBodyMat, fishFinMat } = materials;
  const cableMat = new THREE.MeshStandardMaterial({ color: "#141a21", roughness: 0.65, metalness: 0.45 });

  // 5. Two Industrial Hydraulic Unloading Jib Cranes with Wire Hoist & Counterweights
  const flangeGeo = new THREE.CylinderGeometry(0.42, 0.48, 0.22, 12);
  const craneColGeo = new THREE.CylinderGeometry(0.24, 0.34, 3.1, 12);
  const turretGeo = new THREE.BoxGeometry(0.74, 0.56, 0.68);
  const counterGeo = new THREE.BoxGeometry(0.62, 0.44, 0.58);
  const jibGeo = new RoundedBoxGeometry(3.25, 0.28, 0.26, 2, 0.04);
  const ramGeo = new THREE.CylinderGeometry(0.055, 0.07, 1.45, 8);
  const cableGeo = new THREE.CylinderGeometry(0.024, 0.024, 1.0, 6);

  // Crane 1 (West Quay): tall hydraulic pedestal crane swinging catch out of Hero vessel onto pier
  const crane1Root = new THREE.Group();
  crane1Root.position.set(-8.3, QUAY_TOP_Y, -1.9);
  root.add(crane1Root);
  const crane1Flange = new THREE.Mesh(flangeGeo, slateMat);
  crane1Flange.position.y = 0.11;
  crane1Root.add(crane1Flange);
  const crane1Col = new THREE.Mesh(craneColGeo, pylonMat);
  crane1Col.position.y = 1.65;
  crane1Col.castShadow = true;
  crane1Root.add(crane1Col);

  const crane1Swing = new THREE.Group();
  crane1Swing.position.y = 3.2;
  crane1Root.add(crane1Swing);

  const crane1Turret = new THREE.Mesh(turretGeo, slateMat);
  crane1Turret.position.y = 0.22;
  crane1Turret.castShadow = true;
  crane1Swing.add(crane1Turret);

  const crane1Counter = new THREE.Mesh(counterGeo, slateMat);
  crane1Counter.position.set(0.55, 0.25, 0);
  crane1Counter.castShadow = true;
  crane1Swing.add(crane1Counter);

  const crane1Jib = new THREE.Mesh(jibGeo, pylonMat);
  crane1Jib.position.set(-1.12, 0.62, 0);
  crane1Jib.rotation.z = -0.24;
  crane1Jib.castShadow = true;
  crane1Swing.add(crane1Jib);

  const crane1Ram = new THREE.Mesh(ramGeo, galvSteelMat);
  crane1Ram.position.set(-0.56, 0.12, 0);
  crane1Ram.rotation.z = 0.72;
  crane1Swing.add(crane1Ram);

  const crane1HoistAnchor = new THREE.Group();
  crane1HoistAnchor.position.set(-2.58, 0.96, 0);
  crane1Swing.add(crane1HoistAnchor);

  const crane1Cable = new THREE.Mesh(cableGeo, cableMat);
  crane1Cable.position.y = -0.9;
  crane1HoistAnchor.add(crane1Cable);

  const crane1Basket = buildFishCrate(reg, blueCrateMat, fishBodyMat, fishFinMat);
  crane1Basket.position.set(0, -1.96, 0);
  crane1HoistAnchor.add(crane1Basket);

  // Crane 2 (South Quay): swings fish basket near tugboat & south unloading lane
  const crane2Root = new THREE.Group();
  crane2Root.position.set(0.85, QUAY_TOP_Y, 2.05);
  root.add(crane2Root);
  const crane2Flange = new THREE.Mesh(flangeGeo, slateMat);
  crane2Flange.position.y = 0.1;
  crane2Flange.scale.setScalar(0.92);
  crane2Root.add(crane2Flange);
  const crane2Col = new THREE.Mesh(craneColGeo, pylonMat);
  crane2Col.position.y = 1.5;
  crane2Col.scale.setScalar(0.9);
  crane2Col.castShadow = true;
  crane2Root.add(crane2Col);

  const crane2Swing = new THREE.Group();
  crane2Swing.position.y = 2.95;
  crane2Swing.rotation.y = Math.PI / 2;
  crane2Root.add(crane2Swing);
  const crane2Turret = new THREE.Mesh(turretGeo, slateMat);
  crane2Turret.position.y = 0.2;
  crane2Turret.scale.setScalar(0.9);
  crane2Swing.add(crane2Turret);

  const crane2Jib = new THREE.Mesh(jibGeo, pylonMat);
  crane2Jib.position.set(-1.02, 0.56, 0);
  crane2Jib.rotation.z = -0.24;
  crane2Jib.scale.setScalar(0.9);
  crane2Jib.castShadow = true;
  crane2Swing.add(crane2Jib);

  const crane2Ram = new THREE.Mesh(ramGeo, galvSteelMat);
  crane2Ram.position.set(-0.5, 0.1, 0);
  crane2Ram.rotation.z = 0.72;
  crane2Ram.scale.setScalar(0.9);
  crane2Swing.add(crane2Ram);

  const crane2HoistAnchor = new THREE.Group();
  crane2HoistAnchor.position.set(-2.34, 0.86, 0);
  crane2Swing.add(crane2HoistAnchor);

  const crane2Cable = new THREE.Mesh(cableGeo, cableMat);
  crane2Cable.position.y = -0.82;
  crane2HoistAnchor.add(crane2Cable);

  const crane2Basket = buildFishCrate(reg, blueCrateMat, fishBodyMat, fishFinMat, 1.08);
  crane2Basket.position.set(0, -1.8, 0);
  crane2HoistAnchor.add(crane2Basket);

  // 6. Animated Port Workflow Crew (scaled to match the hero ship's human crew height ~1.56):
  const PORT_CREW_SCALE = STANDARD_CREW_SCALE;

  //    a) Syahbandar Officer stationed by the IoT scale checking readings on tablet
  const officer = buildCrewFigure(reg, "#1c3554", "#e5e7eb", "#111827", "inspect");
  officer.scale.setScalar(PORT_CREW_SCALE);
  officer.position.set(-3.25, QUAY_TOP_Y, -0.35);
  officer.rotation.y = -Math.PI * 0.48;
  root.add(officer);

  //    b) Boat deck worker on outer pier prepping next catch beside Crane 1
  const deckWorker = buildCrewFigure(reg, "#264e70", "#c99a1e", "#1e293b", "idle");
  deckWorker.scale.setScalar(PORT_CREW_SCALE);
  deckWorker.position.set(-7.65, QUAY_TOP_Y, -2.5);
  root.add(deckWorker);

  //    c) Animated Carrier Worker: picks up fish crate unloaded from boat -> walks to IoT scale -> weighs!
  const carrierWorker = buildCrewFigure(reg, "#b86b1b", "#c99a1e", "#1e293b", "carry");
  carrierWorker.scale.setScalar(PORT_CREW_SCALE);
  carrierWorker.position.set(-7.2, QUAY_TOP_Y, -0.3);
  root.add(carrierWorker);

  const carriedCrate = buildFishCrate(reg, pylonMat, fishBodyMat, fishFinMat, 1.05);
  carriedCrate.scale.setScalar(0.62);
  carriedCrate.position.set(0, 0.56, 0.34);
  carrierWorker.add(carriedCrate);

  //    d) Helper worker beside Crane 2 & Boat 2 unloading fresh fish crates onto south quay -> walking left toward scale
  const southCarrier = buildCrewFigure(reg, "#b86b1b", "#e5e7eb", "#1e293b", "carry");
  southCarrier.scale.setScalar(PORT_CREW_SCALE);
  southCarrier.position.set(-0.2, QUAY_TOP_Y, 1.35);
  root.add(southCarrier);

  const southCarriedCrate = buildFishCrate(reg, slateMat, fishBodyMat, fishFinMat, 1.05);
  southCarriedCrate.scale.setScalar(0.62);
  southCarriedCrate.position.set(0, 0.56, 0.34);
  southCarrier.add(southCarriedCrate);

  reg.disposables.geometries.push(
    flangeGeo,
    craneColGeo,
    turretGeo,
    counterGeo,
    jibGeo,
    ramGeo,
    cableGeo,
  );
  reg.disposables.materials.push(cableMat);

  return {
    crane1Swing,
    crane1Cable,
    crane1Basket,
    crane2Swing,
    crane2Cable,
    crane2Basket,
    officer,
    carrierWorker,
    carriedCrate,
    southCarrier,
    southCarriedCrate,
  };
}

export function animatePortHarborDiorama(
  elapsed: number,
  structures: PortHarborStructuresResult,
  crew: PortHarborCranesAndCrewRefs,
  flowStage?: number,
) {
  const { vessel1, vessel2, radarPivot, weighedFishCrate, materials } = structures;
  const { iotScreenMat } = materials;
  const {
    crane1Swing,
    crane1Cable,
    crane1Basket,
    crane2Swing,
    crane2Cable,
    crane2Basket,
    officer,
    carrierWorker,
    carriedCrate,
    southCarrier,
    southCarriedCrate,
  } = crew;

  // Ships riding waves
  vessel1.position.y =
    sampleOceanWaveHeight(HARBOR_HUB_ORIGIN.x - 11.8, HARBOR_HUB_ORIGIN.z - 0.9, elapsed) * 0.6;
  vessel1.rotation.z = Math.sin(elapsed * 0.9) * 0.018;

  vessel2.position.y =
    sampleOceanWaveHeight(HARBOR_HUB_ORIGIN.x + 1.2, HARBOR_HUB_ORIGIN.z + 4.65, elapsed) * 0.6;
  vessel2.rotation.x = Math.sin(elapsed * 1.05 + 0.7) * 0.018;

  radarPivot.rotation.y = elapsed * 0.95;

  // Scroll-driven 3-stage port staff simulation matching #alur cards 1, 2, 3
  if (flowStage !== undefined) {
    const p = THREE.MathUtils.clamp(flowStage, 0, 1);

  // Gentle idle motion for Crane 2 throughout (adjusted hoist stroke for taller 2.95m pedestal)
  crane2Swing.rotation.y = 0.72 + Math.sin(elapsed * 0.55) * 0.65;
  const hoist2 = 1.65 + Math.cos(elapsed * 1.1) * 0.25;
  crane2Cable.scale.y = hoist2;
  crane2Cable.position.y = -0.5 * hoist2;
  crane2Basket.position.y = -hoist2 - 0.16;

    if (p < 0.34) {
      // STAGE 1: Timbang saat bongkar muat
      const s1 = p / 0.34;

      // Crane 1 swings catch from vessel onto jetty in first 35% of Stage 1
      const craneT = Math.min(1, s1 / 0.35);
      crane1Swing.rotation.y = THREE.MathUtils.lerp(0.0, 2.25, craneT);
      const hoistLift = 1.88 + Math.sin(craneT * Math.PI) * 0.42;
      crane1Cable.scale.y = hoistLift;
      crane1Cable.position.y = -0.5 * hoistLift;
      crane1Basket.position.y = -hoistLift - 0.18;

      if (s1 < 0.35) {
        carrierWorker.position.set(-7.25, QUAY_TOP_Y, -0.35);
        carrierWorker.rotation.y = -Math.PI * 0.5;
        carrierWorker.rotation.x = Math.sin(craneT * Math.PI) * 0.16;
        animateCrewStride(carrierWorker, 0);
        carriedCrate.visible = s1 > 0.22;
        weighedFishCrate.visible = false;
        iotScreenMat.emissiveIntensity = 0.42;
        structures.setIotWeight(0, false);
      } else if (s1 < 0.82) {
        const walkT = (s1 - 0.35) / 0.47;
        const xPos = THREE.MathUtils.lerp(-7.25, -5.25, walkT);
        const zPos = THREE.MathUtils.lerp(-0.35, -0.46, walkT);
        const stepBounce = Math.abs(Math.sin(walkT * Math.PI * 5)) * 0.05;
        carrierWorker.position.set(xPos, QUAY_TOP_Y + stepBounce, zPos);
        carrierWorker.rotation.y = Math.PI * 0.5;
        carrierWorker.rotation.x = 0.06;
        animateCrewStride(carrierWorker, Math.sin(walkT * Math.PI * 5) * 0.48);
        carriedCrate.visible = true;
        weighedFishCrate.visible = false;
        iotScreenMat.emissiveIntensity = 0.48;
        structures.setIotWeight(0, false);
      } else {
        const weighRamp = Math.min(1, (s1 - 0.82) / 0.16);
        carrierWorker.position.set(-5.25, QUAY_TOP_Y, -0.46);
        carrierWorker.rotation.y = Math.PI * 0.5;
        carrierWorker.rotation.x = 0;
        animateCrewStride(carrierWorker, 0);
        carriedCrate.visible = false;
        weighedFishCrate.visible = true;
        weighedFishCrate.position.y = 0.16;
        iotScreenMat.emissiveIntensity = 0.92;
        structures.setIotWeight(38.2 * weighRamp, weighRamp >= 0.99);
      }

      // Officer waits by IoT scale inspecting reading
      officer.position.set(-3.35, QUAY_TOP_Y, -0.35);
      officer.rotation.y = -Math.PI * 0.48;
      officer.rotation.z = s1 >= 0.82 ? Math.sin(elapsed * 3) * 0.06 : 0;
      animateCrewStride(officer, 0);

      // South carrier waits by Crane 2
      southCarrier.position.set(0.15, QUAY_TOP_Y, 1.55);
      southCarrier.rotation.y = Math.atan2(-3.3, -1.1);
      animateCrewStride(southCarrier, 0);
      southCarriedCrate.visible = true;
    } else if (p < 0.68) {
      // STAGE 2: Kuota dan PNBP dihitung
      const s2 = (p - 0.34) / 0.34;
      crane1Swing.rotation.y = 2.25;
      carriedCrate.visible = false;
      weighedFishCrate.visible = true;
      weighedFishCrate.position.y = 0.16;
      carrierWorker.position.set(-5.25, QUAY_TOP_Y, -0.46);
      carrierWorker.rotation.y = Math.PI * 0.5;
      animateCrewStride(carrierWorker, 0);

      iotScreenMat.emissiveIntensity = 0.8 + Math.sin(elapsed * 4.5) * 0.25;
      structures.setIotWeight(38.2, true);

      // Officer walks from IoT scale (-3.35, -0.35) to TPI office (-1.9, -1.05) to process quota & PNBP
      const offWalk = Math.min(1, s2 / 0.72);
      const ox = THREE.MathUtils.lerp(-3.35, -1.9, offWalk);
      const oz = THREE.MathUtils.lerp(-0.35, -1.05, offWalk);
      const obounce = offWalk < 1 ? Math.abs(Math.sin(offWalk * Math.PI * 4)) * 0.045 : 0;
      officer.position.set(ox, QUAY_TOP_Y + obounce, oz);
      officer.rotation.y = offWalk < 1 ? Math.atan2(1.45, -0.7) : -Math.PI * 0.25;
      animateCrewStride(officer, offWalk < 1 ? Math.sin(offWalk * Math.PI * 4) * 0.42 : 0);

      // South carrier brings crate from Boat 2 toward scale queue
      const sx = THREE.MathUtils.lerp(0.15, -3.15, s2);
      const sz = THREE.MathUtils.lerp(1.55, 0.45, s2);
      const sbounce = Math.abs(Math.sin(s2 * Math.PI * 5)) * 0.045;
      southCarrier.position.set(sx, QUAY_TOP_Y + sbounce, sz);
      southCarrier.rotation.y = Math.atan2(-3.3, -1.1);
      animateCrewStride(southCarrier, Math.sin(s2 * Math.PI * 5) * 0.42);
      southCarriedCrate.visible = true;
    } else {
      // STAGE 3: Data tidak bisa diubah (Verifikasi akhir di TPI)
      crane1Swing.rotation.y = 2.25;
      carriedCrate.visible = false;
      weighedFishCrate.visible = true;
      weighedFishCrate.position.y = 0.16;
      carrierWorker.position.set(-5.25, QUAY_TOP_Y, -0.46);
      carrierWorker.rotation.y = Math.PI * 0.5;
      animateCrewStride(carrierWorker, 0);

      officer.position.set(-1.9, QUAY_TOP_Y, -1.05);
      officer.rotation.y = -Math.PI * 0.25;
      officer.rotation.z = Math.sin(elapsed * 2.5) * 0.05;
      animateCrewStride(officer, 0);

      southCarrier.position.set(-3.15, QUAY_TOP_Y, 0.45);
      southCarrier.rotation.y = -Math.PI * 0.65;
      animateCrewStride(southCarrier, 0);
      southCarriedCrate.visible = true;

      iotScreenMat.emissiveIntensity = 1.0;
      structures.setIotWeight(38.2, true);
    }
    return;
  }

  // Cycle: 0..0.22 crane drops catch on jetty -> 0.22..0.56 walk to IoT scale -> 0.56..0.86 weigh on scale -> return
  const cycle = (elapsed * 0.125) % 1;

  // 1) Crane 1 swings smoothly between crimson vessel1 (0.0 rad) and jetty landing spot (2.35 rad)
  const crane1Arc = 1.15 - Math.cos(cycle * Math.PI * 2) * 1.15;
  crane1Swing.rotation.y = crane1Arc;
  const hoistLift = 1.85 + Math.sin(cycle * Math.PI * 4) * 0.36;
  crane1Cable.scale.y = hoistLift;
  crane1Cable.position.y = -0.5 * hoistLift;
  crane1Basket.position.y = -hoistLift - 0.18;

  // Crane 2 swings smoothly between blue vessel2 (1.57 rad) and south quay apron (-0.12 rad)
  crane2Swing.rotation.y = 0.72 + Math.sin(elapsed * 0.55) * 0.84;
  const hoist2 = 1.65 + Math.cos(elapsed * 1.1) * 0.28;
  crane2Cable.scale.y = hoist2;
  crane2Cable.position.y = -0.5 * hoist2;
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
    structures.setIotWeight(0, false);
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
    structures.setIotWeight(0, false);
    officer.rotation.z = 0;
  } else if (cycle < 0.86) {
    const weighT = (cycle - 0.56) / 0.3;
    const weighRamp = Math.min(1, weighT / 0.45);
    const settle = Math.sin(weighT * Math.PI) * 0.04;
    carrierWorker.position.set(-5.25, QUAY_TOP_Y, -0.46);
    carrierWorker.rotation.y = Math.PI * 0.5;
    carrierWorker.rotation.x = 0;
    animateCrewStride(carrierWorker, 0);
    carriedCrate.visible = false;
    weighedFishCrate.visible = true;
    weighedFishCrate.position.y = 0.16 - settle;
    iotScreenMat.emissiveIntensity = 0.52 + Math.sin(weighT * Math.PI * 3) * 0.35;
    structures.setIotWeight(38.2 * weighRamp, weighRamp >= 0.99);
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
    structures.setIotWeight(0, false);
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
}
