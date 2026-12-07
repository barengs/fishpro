import * as THREE from "three";

export interface FishMeshEntry {
  mesh: THREE.Mesh;
  fallbackTail: THREE.Mesh;
}

export interface DockWorkerRig {
  root: THREE.Group;
  upperBody: THREE.Group;
  headGroup: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
}

export interface DockCrewResult {
  fishMeshes: FishMeshEntry[];
  scaleCrate: THREE.Group;
  loaderWorker: DockWorkerRig;
  inspectorWorker: DockWorkerRig;
}

export function buildDockCratesAndWorkers(
  dockAnchor: THREE.Group,
  tempGeos: THREE.BufferGeometry[],
  tempMats: THREE.Material[],
): DockCrewResult {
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
  const iceMat = new THREE.MeshStandardMaterial({
    color: "#e2e8f0",
    roughness: 0.35,
    metalness: 0.1,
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
    iceMat,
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

  const fishMeshes: FishMeshEntry[] = [];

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
  ): DockWorkerRig => {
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

  return {
    fishMeshes,
    scaleCrate,
    loaderWorker,
    inspectorWorker,
  };
}

export function animateDockWorkers(elapsed: number, crew: DockCrewResult): void {
  const { scaleCrate, loaderWorker, inspectorWorker } = crew;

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
}
