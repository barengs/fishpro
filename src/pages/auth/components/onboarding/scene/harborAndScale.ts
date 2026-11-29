import * as THREE from "three";

export interface HarborAndScaleHandle {
  group: THREE.Group;
  shipAnchor: THREE.Group;
  dockAnchor: THREE.Group;
  scaleScreenMesh: THREE.Mesh;
  update: (elapsed: number) => void;
  setShipModel: (model: THREE.Object3D) => void;
  setDockModel: (model: THREE.Object3D) => void;
  setWeighedFishGeometry: (
    geometry: THREE.BufferGeometry,
    material: THREE.Material | THREE.Material[],
  ) => void;
  dispose: () => void;
}

function createScaleDisplayTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#040d1a";
    ctx.fillRect(0, 0, 512, 256);

    // Subtle glass bezel inner border
    ctx.strokeStyle = "#2563eb";
    ctx.lineWidth = 6;
    ctx.strokeRect(12, 12, 488, 232);

    // Header label
    ctx.fillStyle = "#60a5fa";
    ctx.font = "600 22px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText("TIMBANGAN DERMAGA · IoT", 32, 58);

    // Status pill
    ctx.fillStyle = "rgba(16, 185, 129, 0.18)";
    ctx.fillRect(365, 34, 115, 32);
    ctx.fillStyle = "#34d399";
    ctx.font = "700 18px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText("TERCATAT", 378, 56);

    // Main digital weight reading: 38,2 kg
    ctx.fillStyle = "#f8fafc";
    ctx.font = "800 96px ui-monospace, Menlo, Consolas, monospace";
    ctx.fillText("38,2 kg", 44, 174);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "500 20px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText("KM NUSANTARA 01 · PNBP OTOMATIS", 32, 218);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createHarborAndScale(): HarborAndScaleHandle {
  const group = new THREE.Group();
  const shipAnchor = new THREE.Group();
  const dockAnchor = new THREE.Group();

  shipAnchor.position.set(10.5, 0.0, -24.5);
  shipAnchor.rotation.y = -0.35;

  dockAnchor.position.set(9.5, 0.0, -5.0);
  dockAnchor.rotation.y = -0.22;

  group.add(shipAnchor);
  group.add(dockAnchor);

  // Stage 2 placeholder hull/deck primitives (replaced by realistic .glb in Stage 3)
  const tempObjects: THREE.Object3D[] = [];
  const tempGeos: THREE.BufferGeometry[] = [];
  const tempMats: THREE.Material[] = [];

  const shipGeo = new THREE.BoxGeometry(3.4, 1.4, 9.2);
  const shipMat = new THREE.MeshStandardMaterial({
    color: "#c8372d",
    metalness: 0.35,
    roughness: 0.45,
  });
  const shipPlaceholder = new THREE.Mesh(shipGeo, shipMat);
  shipPlaceholder.position.y = 0.45;
  shipPlaceholder.castShadow = true;
  shipAnchor.add(shipPlaceholder);
  tempObjects.push(shipPlaceholder);
  tempGeos.push(shipGeo);
  tempMats.push(shipMat);

  const dockGeo = new THREE.BoxGeometry(5.5, 0.35, 11.0);
  const dockMat = new THREE.MeshStandardMaterial({
    color: "#334155",
    metalness: 0.1,
    roughness: 0.85,
  });
  const dockPlaceholder = new THREE.Mesh(dockGeo, dockMat);
  dockPlaceholder.position.set(1.2, 0.9, 0);
  dockPlaceholder.castShadow = true;
  dockPlaceholder.receiveShadow = true;
  dockAnchor.add(dockPlaceholder);
  tempObjects.push(dockPlaceholder);
  tempGeos.push(dockGeo);
  tempMats.push(dockMat);

  // Digital scale housing + glowing 38,2 kg display mounted on the dock edge facing camera
  const screenTex = createScaleDisplayTexture();
  const screenGeo = new THREE.PlaneGeometry(1.15, 0.575);
  const screenMat = new THREE.MeshStandardMaterial({
    map: screenTex,
    emissiveMap: screenTex,
    emissive: new THREE.Color("#ffffff"),
    emissiveIntensity: 0.88,
    roughness: 0.2,
    metalness: 0.1,
  });
  const scaleScreenMesh = new THREE.Mesh(screenGeo, screenMat);
  scaleScreenMesh.position.set(-0.35, 2.02, 0.36);
  scaleScreenMesh.rotation.y = -0.35;
  dockAnchor.add(scaleScreenMesh);

  // Warm dock work lamp
  const dockLamp = new THREE.PointLight("#ffbe78", 5.5, 16, 1.6);
  dockLamp.position.set(0.4, 3.6, 0.5);
  dockAnchor.add(dockLamp);

  // Realistic Harbor Pier Causeway & Shoreline Quay extending to the right (connects dock to land)
  const pierConcreteMat = new THREE.MeshStandardMaterial({
    color: "#4b5563",
    roughness: 0.9,
    metalness: 0.05,
  });
  const pierWallMat = new THREE.MeshStandardMaterial({
    color: "#334155",
    roughness: 0.92,
    metalness: 0.04,
  });
  const safetyStripeMat = new THREE.MeshStandardMaterial({
    color: "#d97706",
    roughness: 0.65,
    metalness: 0.05,
  });
  const bollardMat = new THREE.MeshStandardMaterial({
    color: "#1e293b",
    roughness: 0.5,
    metalness: 0.6,
  });
  const lampPostMat = new THREE.MeshStandardMaterial({
    color: "#94a3b8",
    roughness: 0.35,
    metalness: 0.75,
  });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: "#ffe4b5",
    emissive: new THREE.Color("#ffb347"),
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });
  const warehouseMat = new THREE.MeshStandardMaterial({
    color: "#3b495e",
    roughness: 0.8,
    metalness: 0.15,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: "#1e3a5f",
    roughness: 0.65,
    metalness: 0.3,
  });
  tempMats.push(
    pierConcreteMat,
    pierWallMat,
    safetyStripeMat,
    bollardMat,
    lampPostMat,
    lampGlowMat,
    warehouseMat,
    roofMat,
  );

  // Main pier causeway deck extending from dock (+4.5m) all the way to shoreline (+68m)
  const causewayGeo = new THREE.BoxGeometry(64, 0.45, 7.2);
  const causewayMesh = new THREE.Mesh(causewayGeo, pierConcreteMat);
  causewayMesh.position.set(36, 0.72, -1.2);
  causewayMesh.castShadow = true;
  causewayMesh.receiveShadow = true;
  dockAnchor.add(causewayMesh);
  tempGeos.push(causewayGeo);

  // Harbor safety curb along sea-facing edge
  const curbGeo = new THREE.BoxGeometry(64, 0.16, 0.28);
  const curbMesh = new THREE.Mesh(curbGeo, safetyStripeMat);
  curbMesh.position.set(36, 1.0, 2.26);
  curbMesh.receiveShadow = true;
  dockAnchor.add(curbMesh);
  tempGeos.push(curbGeo);

  // Pier support pilings into seabed
  const pilingGeo = new THREE.CylinderGeometry(0.28, 0.3, 9.0, 10);
  tempGeos.push(pilingGeo);
  for (let px = 8; px <= 56; px += 6) {
    for (const pz of [-4.2, 1.8]) {
      const piling = new THREE.Mesh(pilingGeo, pierWallMat);
      piling.position.set(px, -3.5, pz);
      piling.castShadow = true;
      piling.receiveShadow = true;
      dockAnchor.add(piling);
    }
  }

  // Harbor bollards & pier street lamps
  const bollardGeo = new THREE.CylinderGeometry(0.14, 0.18, 0.42, 10);
  const poleGeo = new THREE.CylinderGeometry(0.06, 0.08, 3.6, 8);
  const fixtureGeo = new THREE.BoxGeometry(0.5, 0.12, 0.22);
  tempGeos.push(bollardGeo, poleGeo, fixtureGeo);

  for (const bx of [8, 16, 24, 32]) {
    const bollard = new THREE.Mesh(bollardGeo, bollardMat);
    bollard.position.set(bx, 1.15, 1.9);
    bollard.castShadow = true;
    dockAnchor.add(bollard);
  }

  for (const lx of [14, 28, 42]) {
    const pole = new THREE.Mesh(poleGeo, lampPostMat);
    pole.position.set(lx, 2.7, -4.3);
    pole.castShadow = true;
    dockAnchor.add(pole);

    const fixture = new THREE.Mesh(fixtureGeo, lampGlowMat);
    fixture.position.set(lx, 4.5, -4.05);
    dockAnchor.add(fixture);
  }

  // Mainland harbor quay / shoreline embankment on the far right (extends off-screen)
  const quayGeo = new THREE.BoxGeometry(68, 6.0, 64);
  const quayMesh = new THREE.Mesh(quayGeo, pierWallMat);
  quayMesh.position.set(62, -1.7, -14);
  quayMesh.receiveShadow = true;
  dockAnchor.add(quayMesh);
  tempGeos.push(quayGeo);

  const quayTopGeo = new THREE.BoxGeometry(68, 0.35, 64);
  const quayTopMesh = new THREE.Mesh(quayTopGeo, pierConcreteMat);
  quayTopMesh.position.set(62, 1.4, -14);
  quayTopMesh.receiveShadow = true;
  dockAnchor.add(quayTopMesh);
  tempGeos.push(quayTopGeo);

  // Port warehouse / TPI building on the shoreline apron
  const warehouseGeo = new THREE.BoxGeometry(14, 4.2, 10);
  const warehouseMesh = new THREE.Mesh(warehouseGeo, warehouseMat);
  warehouseMesh.position.set(39, 3.6, -12);
  warehouseMesh.castShadow = true;
  warehouseMesh.receiveShadow = true;
  dockAnchor.add(warehouseMesh);
  tempGeos.push(warehouseGeo);

  const roofGeo = new THREE.BoxGeometry(14.8, 0.5, 10.8);
  const roofMesh = new THREE.Mesh(roofGeo, roofMat);
  roofMesh.position.set(39, 5.9, -12);
  roofMesh.castShadow = true;
  dockAnchor.add(roofMesh);
  tempGeos.push(roofGeo);

  // Dock Workers & Fish Weighing Activity beside the 38,2 kg scale
  const skinMat = new THREE.MeshStandardMaterial({ color: "#d69e78", roughness: 0.65 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: "#334155", roughness: 0.75 });
  const vestMat = new THREE.MeshStandardMaterial({ color: "#ea580c", roughness: 0.6 });
  const reflectiveMat = new THREE.MeshStandardMaterial({
    color: "#fef08a",
    emissive: new THREE.Color("#fde047"),
    emissiveIntensity: 0.18,
    roughness: 0.35,
  });
  const inspectorMat = new THREE.MeshStandardMaterial({ color: "#1d4ed8", roughness: 0.6 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.82 });
  const bootsMat = new THREE.MeshStandardMaterial({ color: "#0f172a", roughness: 0.45 });
  const gloveMat = new THREE.MeshStandardMaterial({ color: "#1e3a8a", roughness: 0.55 });
  const helmetYellowMat = new THREE.MeshStandardMaterial({ color: "#facc15", roughness: 0.3 });
  const helmetWhiteMat = new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.3 });
  const crateMat = new THREE.MeshStandardMaterial({ color: "#0284c7", roughness: 0.5 });
  const fishBodyMat = new THREE.MeshStandardMaterial({
    color: "#cbd5e1",
    metalness: 0.75,
    roughness: 0.25,
  });
  const tabletMat = new THREE.MeshStandardMaterial({
    color: "#0f172a",
    emissive: new THREE.Color("#38bdf8"),
    emissiveIntensity: 0.65,
    roughness: 0.2,
  });
  tempMats.push(
    skinMat,
    shirtMat,
    vestMat,
    reflectiveMat,
    inspectorMat,
    pantsMat,
    bootsMat,
    gloveMat,
    helmetYellowMat,
    helmetWhiteMat,
    crateMat,
    fishBodyMat,
    tabletMat,
  );

  const thighGeo = new THREE.CapsuleGeometry(0.075, 0.26, 4, 10);
  const calfGeo = new THREE.CapsuleGeometry(0.062, 0.26, 4, 10);
  const bootGeo = new THREE.CapsuleGeometry(0.065, 0.10, 4, 8);
  const torsoGeo = new THREE.CapsuleGeometry(0.165, 0.28, 6, 12);
  const shoulderGeo = new THREE.CapsuleGeometry(0.085, 0.24, 4, 10);
  const stripeGeo = new THREE.CylinderGeometry(0.172, 0.172, 0.045, 14);
  const neckGeo = new THREE.CylinderGeometry(0.055, 0.062, 0.10, 10);
  const headGeo = new THREE.SphereGeometry(0.125, 14, 12);
  const helmetGeo = new THREE.SphereGeometry(0.14, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56);
  const brimGeo = new THREE.CylinderGeometry(0.14, 0.145, 0.02, 12, 1, false, -0.7, 1.4);
  const upperArmGeo = new THREE.CapsuleGeometry(0.055, 0.18, 4, 8);
  const forearmGeo = new THREE.CapsuleGeometry(0.046, 0.18, 4, 8);
  const handGeo = new THREE.SphereGeometry(0.052, 10, 8);
  const crateGeo = new THREE.BoxGeometry(0.68, 0.04, 0.46);
  const crateWallXGeo = new THREE.BoxGeometry(0.68, 0.11, 0.035);
  const crateWallZGeo = new THREE.BoxGeometry(0.035, 0.11, 0.46);
  const iceGeo = new THREE.BoxGeometry(0.60, 0.035, 0.38);
  const fishGeo = new THREE.CapsuleGeometry(0.055, 0.28, 4, 8);
  const tailGeo = new THREE.ConeGeometry(0.065, 0.12, 4);
  const tabletGeo = new THREE.BoxGeometry(0.24, 0.02, 0.18);
  const iceMat = new THREE.MeshStandardMaterial({
    color: "#e2e8f0",
    roughness: 0.35,
    metalness: 0.1,
  });
  tempMats.push(iceMat);
  tempGeos.push(
    thighGeo,
    calfGeo,
    bootGeo,
    torsoGeo,
    shoulderGeo,
    stripeGeo,
    neckGeo,
    headGeo,
    helmetGeo,
    brimGeo,
    upperArmGeo,
    forearmGeo,
    handGeo,
    crateGeo,
    crateWallXGeo,
    crateWallZGeo,
    iceGeo,
    fishGeo,
    tailGeo,
    tabletGeo,
  );

  const fishMeshes: { mesh: THREE.Mesh; fallbackTail: THREE.Mesh }[] = [];

  const buildCrateWithFish = (fishScale = 0.55) => {
    const crateGroup = new THREE.Group();
    const bottom = new THREE.Mesh(crateGeo, crateMat);
    bottom.position.y = 0.02;
    bottom.castShadow = true;
    bottom.receiveShadow = true;
    crateGroup.add(bottom);

    const frontWall = new THREE.Mesh(crateWallXGeo, crateMat);
    frontWall.position.set(0, 0.07, 0.212);
    const backWall = new THREE.Mesh(crateWallXGeo, crateMat);
    backWall.position.set(0, 0.07, -0.212);
    const leftWall = new THREE.Mesh(crateWallZGeo, crateMat);
    leftWall.position.set(-0.322, 0.07, 0);
    const rightWall = new THREE.Mesh(crateWallZGeo, crateMat);
    rightWall.position.set(0.322, 0.07, 0);
    crateGroup.add(frontWall, backWall, leftWall, rightWall);

    const iceBed = new THREE.Mesh(iceGeo, iceMat);
    iceBed.position.y = 0.055;
    iceBed.receiveShadow = true;
    crateGroup.add(iceBed);

    const offsets: [number, number, number][] = [
      [-0.14, 0.12, -0.05],
      [0.02, 0.135, 0.05],
      [0.16, 0.125, -0.02],
    ];
    offsets.forEach(([fx, fy, fz], idx) => {
      const fishWrap = new THREE.Group();
      fishWrap.position.set(fx, fy, fz);
      fishWrap.rotation.y = (idx - 1) * 0.28 + 0.15;
      fishWrap.rotation.z = idx === 1 ? 0.08 : -0.06;

      const fish = new THREE.Mesh(fishGeo, fishBodyMat);
      fish.rotation.z = Math.PI / 2;
      fish.scale.setScalar(fishScale);
      fish.castShadow = true;

      const tail = new THREE.Mesh(tailGeo, fishBodyMat);
      tail.rotation.z = -Math.PI / 2;
      tail.position.set(-0.21 * fishScale, 0, 0);
      tail.scale.setScalar(fishScale);
      fish.add(tail);

      fishWrap.add(fish);
      crateGroup.add(fishWrap);
      fishMeshes.push({ mesh: fish, fallbackTail: tail });
    });

    return crateGroup;
  };

  // Stacked & waiting open fish trays on the dock
  const crateA = buildCrateWithFish(0.58);
  crateA.position.set(2.05, 1.06, 1.35);
  crateA.rotation.y = 0.28;
  dockAnchor.add(crateA);

  const crateB = buildCrateWithFish(0.55);
  crateB.position.set(2.82, 1.06, 1.02);
  crateB.rotation.y = -0.18;
  dockAnchor.add(crateB);

  const scaleCrate = buildCrateWithFish(0.68);
  scaleCrate.position.set(-0.32, 1.12, 0.85);
  scaleCrate.rotation.y = -0.15;
  dockAnchor.add(scaleCrate);

  // Helper to build a natural, proportional articulated dock worker
  const buildWorker = (
    jacketMat: THREE.Material,
    helmetMat: THREE.Material,
    hasReflectiveVest: boolean,
  ) => {
    const root = new THREE.Group();

    const buildLeg = (side: -1 | 1) => {
      const leg = new THREE.Group();
      leg.position.set(side * 0.105, 0.78, 0);

      const thigh = new THREE.Mesh(thighGeo, pantsMat);
      thigh.position.y = -0.18;
      thigh.castShadow = true;

      const calf = new THREE.Mesh(calfGeo, pantsMat);
      calf.position.set(0, -0.50, -0.02);
      calf.castShadow = true;

      const boot = new THREE.Mesh(bootGeo, bootsMat);
      boot.rotation.x = Math.PI / 2;
      boot.position.set(0, -0.71, 0.05);
      boot.castShadow = true;

      leg.add(thigh, calf, boot);
      return leg;
    };

    root.add(buildLeg(-1), buildLeg(1));

    const upperBody = new THREE.Group();
    upperBody.position.set(0, 0.79, 0);
    root.add(upperBody);

    const torso = new THREE.Mesh(torsoGeo, jacketMat);
    torso.position.y = 0.27;
    torso.scale.set(1.08, 1.0, 0.78);
    torso.castShadow = true;
    upperBody.add(torso);

    const shoulders = new THREE.Mesh(shoulderGeo, jacketMat);
    shoulders.rotation.z = Math.PI / 2;
    shoulders.position.y = 0.45;
    shoulders.scale.set(1.0, 1.0, 0.85);
    shoulders.castShadow = true;
    upperBody.add(shoulders);

    if (hasReflectiveVest) {
      const stripe1 = new THREE.Mesh(stripeGeo, reflectiveMat);
      stripe1.position.y = 0.19;
      stripe1.scale.set(1.06, 1.0, 0.80);
      const stripe2 = new THREE.Mesh(stripeGeo, reflectiveMat);
      stripe2.position.y = 0.32;
      stripe2.scale.set(1.06, 1.0, 0.80);
      upperBody.add(stripe1, stripe2);
    }

    const neck = new THREE.Mesh(neckGeo, skinMat);
    neck.position.y = 0.56;
    upperBody.add(neck);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.70, 0.01);
    upperBody.add(headGroup);

    const head = new THREE.Mesh(headGeo, skinMat);
    head.scale.set(0.95, 1.08, 1.0);
    head.castShadow = true;

    const helmet = new THREE.Mesh(helmetGeo, helmetMat);
    helmet.position.y = 0.035;
    helmet.castShadow = true;

    const brim = new THREE.Mesh(brimGeo, helmetMat);
    brim.position.set(0, 0.035, 0.045);
    brim.rotation.x = 0.12;
    headGroup.add(head, helmet, brim);

    const buildArm = (side: -1 | 1) => {
      const shoulderJoint = new THREE.Group();
      shoulderJoint.position.set(side * 0.23, 0.46, 0);

      const upperArm = new THREE.Mesh(
        upperArmGeo,
        hasReflectiveVest ? shirtMat : jacketMat,
      );
      upperArm.position.y = -0.12;
      upperArm.castShadow = true;
      shoulderJoint.add(upperArm);

      const elbowJoint = new THREE.Group();
      elbowJoint.position.set(0, -0.25, 0);
      elbowJoint.rotation.x = -0.45;
      shoulderJoint.add(elbowJoint);

      const forearm = new THREE.Mesh(
        forearmGeo,
        hasReflectiveVest ? skinMat : jacketMat,
      );
      forearm.position.y = -0.11;
      forearm.castShadow = true;

      const hand = new THREE.Mesh(
        handGeo,
        hasReflectiveVest ? gloveMat : skinMat,
      );
      hand.position.y = -0.24;

      elbowJoint.add(forearm, hand);
      return shoulderJoint;
    };

    const armL = buildArm(-1);
    const armR = buildArm(1);

    upperBody.add(armL, armR);
    return { root, upperBody, headGroup, armL, armR };
  };

  // Worker 1 (Fisherman / Loader standing firmly on concrete dock placing fish tray)
  const loaderWorker = buildWorker(vestMat, helmetYellowMat, true);
  loaderWorker.root.position.set(-1.12, 1.06, 1.18);
  loaderWorker.root.rotation.y = 1.25;
  dockAnchor.add(loaderWorker.root);

  // Worker 2 (Port Inspector holding digital tablet checking 38,2 kg reading)
  const inspectorWorker = buildWorker(inspectorMat, helmetWhiteMat, false);
  inspectorWorker.root.position.set(1.12, 1.06, 1.05);
  inspectorWorker.root.rotation.y = -0.98;
  const tablet = new THREE.Mesh(tabletGeo, tabletMat);
  tablet.position.set(-0.08, -0.46, 0.24);
  tablet.rotation.x = 0.55;
  inspectorWorker.armR.add(tablet);
  inspectorWorker.armL.rotation.x = -0.45;
  inspectorWorker.armR.rotation.x = -0.62;
  dockAnchor.add(inspectorWorker.root);

  let shipLoaded = false;
  let dockLoaded = false;

  return {
    group,
    shipAnchor,
    dockAnchor,
    scaleScreenMesh,
    update(elapsed) {
      // Gentle realistic ocean heave & roll for the fishing boat
      shipAnchor.position.y = Math.sin(elapsed * 1.05) * 0.14;
      shipAnchor.rotation.z = Math.sin(elapsed * 0.85 + 0.6) * 0.025;
      shipAnchor.rotation.x = Math.cos(elapsed * 0.7) * 0.014;

      // Animated fish-weighing activity on the dock
      const weighCycle = Math.sin(elapsed * 1.15);
      loaderWorker.upperBody.rotation.x = 0.14 + Math.max(0, weighCycle) * 0.18;
      loaderWorker.armL.rotation.x = -0.75 - Math.max(0, weighCycle) * 0.35;
      loaderWorker.armR.rotation.x = -0.75 - Math.max(0, weighCycle) * 0.35;
      loaderWorker.headGroup.rotation.y = Math.sin(elapsed * 0.7) * 0.18;
      scaleCrate.position.y = 1.12 + Math.max(0, weighCycle) * 0.06;

      // Port inspector nodding & checking digital reading on tablet vs scale
      inspectorWorker.headGroup.rotation.y = Math.sin(elapsed * 0.55 + 1.2) * 0.22;
      inspectorWorker.headGroup.rotation.x = 0.12 + Math.sin(elapsed * 1.4) * 0.06;
      inspectorWorker.armR.rotation.x = -0.85 + Math.sin(elapsed * 2.2) * 0.05;
    },
    setShipModel(model) {
      if (!shipLoaded) {
        shipAnchor.remove(shipPlaceholder);
        shipLoaded = true;
      }
      model.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
        }
      });
      shipAnchor.add(model);
    },
    setDockModel(model) {
      if (!dockLoaded) {
        dockAnchor.remove(dockPlaceholder);
        dockLoaded = true;
      }
      model.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
        }
      });
      dockAnchor.add(model);
    },
    setWeighedFishGeometry(geometry, material) {
      fishMeshes.forEach(({ mesh, fallbackTail }) => {
        mesh.remove(fallbackTail);
        mesh.geometry = geometry;
        mesh.material = material;
        mesh.rotation.set(Math.PI / 2, 0, 0);
        mesh.scale.setScalar(0.42);
      });
    },
    dispose() {
      tempGeos.forEach((g) => g.dispose());
      tempMats.forEach((m) => m.dispose());
      screenGeo.dispose();
      screenMat.dispose();
      screenTex.dispose();
    },
  };
}
