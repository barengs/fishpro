import * as THREE from "three";

export interface AuthRegisterPeopleScene {
  group: THREE.Group;
  update: (elapsed: number, nightFactor: number) => void;
  dispose: () => void;
}

interface PersonRig {
  root: THREE.Group;
  head: THREE.Group;
  rightArm: THREE.Group;
  leftArm: THREE.Group;
  phase: number;
  role: "officer" | "applicant" | "waiting";
}

export function createAuthRegisterPeopleScene(): AuthRegisterPeopleScene {
  const group = new THREE.Group();
  // Posisi dermaga pendaftaran di sisi kiri kapal agar kamera bisa bertransisi halus
  group.position.set(-11.4, 0, -9.6);
  group.rotation.y = 0.36;

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  // Material dermaga & loket pendaftaran
  const deckMat = trackMat(
    new THREE.MeshStandardMaterial({ color: "#cbd5e1", roughness: 0.8 }),
  );
  const woodMat = trackMat(
    new THREE.MeshStandardMaterial({ color: "#8b5e3c", roughness: 0.85 }),
  );
  const pilingMat = trackMat(
    new THREE.MeshStandardMaterial({ color: "#334155", roughness: 0.85 }),
  );
  const kioskMat = trackMat(
    new THREE.MeshStandardMaterial({ color: "#1e3a8a", roughness: 0.45, metalness: 0.2 }),
  );
  const counterTopMat = trackMat(
    new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.35 }),
  );
  const screenMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#0f172a",
      emissive: new THREE.Color("#38bdf8"),
      emissiveIntensity: 0.85,
      roughness: 0.2,
    }),
  );
  const lampGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: "#fef9c3",
      emissive: new THREE.Color("#fde047"),
      emissiveIntensity: 0.9,
      roughness: 0.25,
    }),
  );

  // Dek dermaga
  const deckGeo = trackGeo(new THREE.BoxGeometry(8.4, 0.45, 5.2));
  const deckMesh = new THREE.Mesh(deckGeo, deckMat);
  deckMesh.position.set(0, 0.95, 0);
  deckMesh.receiveShadow = true;
  deckMesh.castShadow = true;
  group.add(deckMesh);

  // Tepi kayu dermaga
  const trimGeo = trackGeo(new THREE.BoxGeometry(8.55, 0.16, 5.35));
  const trimMesh = new THREE.Mesh(trimGeo, woodMat);
  trimMesh.position.set(0, 1.15, 0);
  trimMesh.receiveShadow = true;
  group.add(trimMesh);

  // Tiang pancang ke air
  const pilingGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.2, 3.2, 10));
  const pilingPositions: Array<[number, number]> = [
    [-3.8, -2.2],
    [0, -2.2],
    [3.8, -2.2],
    [-3.8, 2.2],
    [0, 2.2],
    [3.8, 2.2],
  ];
  for (const [px, pz] of pilingPositions) {
    const p = new THREE.Mesh(pilingGeo, pilingMat);
    p.position.set(px, -0.35, pz);
    p.castShadow = true;
    group.add(p);
  }

  // Loket / Meja Pendaftaran Pelabuhan
  const counterBaseGeo = trackGeo(new THREE.BoxGeometry(2.8, 0.95, 0.85));
  const counterBase = new THREE.Mesh(counterBaseGeo, kioskMat);
  counterBase.position.set(-0.2, 1.68, -0.7);
  counterBase.castShadow = true;
  counterBase.receiveShadow = true;
  group.add(counterBase);

  const counterTopGeo = trackGeo(new THREE.BoxGeometry(3.0, 0.08, 1.0));
  const counterTop = new THREE.Mesh(counterTopGeo, counterTopMat);
  counterTop.position.set(-0.2, 2.18, -0.7);
  counterTop.castShadow = true;
  group.add(counterTop);

  // Tiang kanopi + papan loket kecil
  const postGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 2.5, 8));
  for (const px of [-1.5, 1.1]) {
    const post = new THREE.Mesh(postGeo, pilingMat);
    post.position.set(px, 2.45, -1.1);
    post.castShadow = true;
    group.add(post);
  }
  const canopyGeo = trackGeo(new THREE.BoxGeometry(3.3, 0.14, 1.9));
  const canopy = new THREE.Mesh(canopyGeo, kioskMat);
  canopy.position.set(-0.2, 3.72, -0.55);
  canopy.castShadow = true;
  group.add(canopy);

  // Monitor pendaftaran di atas meja
  const monitorGeo = trackGeo(new THREE.BoxGeometry(0.62, 0.4, 0.05));
  const monitor = new THREE.Mesh(monitorGeo, screenMat);
  monitor.position.set(-0.5, 2.45, -0.68);
  monitor.rotation.y = 0.22;
  group.add(monitor);

  const standGeo = trackGeo(new THREE.CylinderGeometry(0.03, 0.05, 0.2, 8));
  const stand = new THREE.Mesh(standGeo, pilingMat);
  stand.position.set(-0.5, 2.26, -0.68);
  group.add(stand);

  // Lampu dermaga (menyala hangat saat senja/malam)
  const lampPoleGeo = trackGeo(new THREE.CylinderGeometry(0.05, 0.06, 2.8, 8));
  const lampPole = new THREE.Mesh(lampPoleGeo, pilingMat);
  lampPole.position.set(2.9, 2.55, -1.6);
  lampPole.castShadow = true;
  group.add(lampPole);

  const lampBulbGeo = trackGeo(new THREE.SphereGeometry(0.17, 12, 10));
  const lampBulb = new THREE.Mesh(lampBulbGeo, lampGlowMat);
  lampBulb.position.set(2.9, 4.02, -1.6);
  group.add(lampBulb);

  const dockLight = new THREE.PointLight("#ffd88a", 0.5, 12, 1.8);
  dockLight.position.set(2.9, 3.85, -1.4);
  group.add(dockLight);

  // Material karakter orang
  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({ color: "#d69e78", roughness: 0.65 }),
  );
  const pantsMat = trackMat(
    new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.8 }),
  );
  const officerJacketMat = trackMat(
    new THREE.MeshStandardMaterial({ color: "#1d4ed8", roughness: 0.55 }),
  );
  const vestMat = trackMat(
    new THREE.MeshStandardMaterial({ color: "#ea580c", roughness: 0.6 }),
  );
  const captainCoatMat = trackMat(
    new THREE.MeshStandardMaterial({ color: "#0f172a", roughness: 0.65 }),
  );
  const whiteCapMat = trackMat(
    new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.35 }),
  );
  const yellowCapMat = trackMat(
    new THREE.MeshStandardMaterial({ color: "#facc15", roughness: 0.35 }),
  );
  const folderMat = trackMat(
    new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.5 }),
  );

  // Geometri bersama karakter manusia
  const legGeo = trackGeo(new THREE.CapsuleGeometry(0.072, 0.52, 4, 8));
  const torsoGeo = trackGeo(new THREE.CapsuleGeometry(0.17, 0.34, 6, 10));
  const headGeo = trackGeo(new THREE.SphereGeometry(0.135, 14, 12));
  const capGeo = trackGeo(
    new THREE.SphereGeometry(0.145, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.54),
  );
  const armGeo = trackGeo(new THREE.CapsuleGeometry(0.052, 0.34, 4, 8));
  const handGeo = trackGeo(new THREE.SphereGeometry(0.055, 8, 8));
  const folderGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.03, 0.3));

  const createPerson = (
    torsoMat: THREE.Material,
    hatMat: THREE.Material,
    role: PersonRig["role"],
    phase: number,
  ): PersonRig => {
    const root = new THREE.Group();

    const leftLeg = new THREE.Mesh(legGeo, pantsMat);
    leftLeg.position.set(-0.09, 0.34, 0);
    leftLeg.castShadow = true;
    root.add(leftLeg);

    const rightLeg = new THREE.Mesh(legGeo, pantsMat);
    rightLeg.position.set(0.09, 0.34, 0);
    rightLeg.castShadow = true;
    root.add(rightLeg);

    const torso = new THREE.Mesh(torsoGeo, torsoMat);
    torso.position.set(0, 0.88, 0);
    torso.castShadow = true;
    root.add(torso);

    const head = new THREE.Group();
    head.position.set(0, 1.28, 0);
    const headMesh = new THREE.Mesh(headGeo, skinMat);
    headMesh.castShadow = true;
    head.add(headMesh);

    const capMesh = new THREE.Mesh(capGeo, hatMat);
    capMesh.position.y = 0.03;
    head.add(capMesh);
    root.add(head);

    const leftArm = new THREE.Group();
    leftArm.position.set(-0.23, 1.06, 0);
    const lArmMesh = new THREE.Mesh(armGeo, torsoMat);
    lArmMesh.position.y = -0.17;
    lArmMesh.castShadow = true;
    const lHand = new THREE.Mesh(handGeo, skinMat);
    lHand.position.y = -0.37;
    leftArm.add(lArmMesh, lHand);
    root.add(leftArm);

    const rightArm = new THREE.Group();
    rightArm.position.set(0.23, 1.06, 0);
    const rArmMesh = new THREE.Mesh(armGeo, torsoMat);
    rArmMesh.position.y = -0.17;
    rArmMesh.castShadow = true;
    const rHand = new THREE.Mesh(handGeo, skinMat);
    rHand.position.y = -0.37;
    rightArm.add(rArmMesh, rHand);

    if (role === "applicant") {
      const folder = new THREE.Mesh(folderGeo, folderMat);
      folder.position.set(0, -0.38, 0.12);
      folder.rotation.x = 0.25;
      rightArm.add(folder);
    }

    root.add(rightArm);
    return { root, head, rightArm, leftArm, phase, role };
  };

  const rigs: PersonRig[] = [];

  // 1. Petugas pendaftaran di belakang loket
  const officer = createPerson(officerJacketMat, whiteCapMat, "officer", 0.2);
  officer.root.position.set(-0.25, 1.2, -1.42);
  officer.root.rotation.y = 0.05;
  group.add(officer.root);
  rigs.push(officer);

  // 2. Pendaftar utama (pemilik/nahkoda) di depan loket membawa berkas
  const applicant1 = createPerson(vestMat, yellowCapMat, "applicant", 1.1);
  applicant1.root.position.set(0.15, 1.2, 0.2);
  applicant1.root.rotation.y = Math.PI - 0.18;
  group.add(applicant1.root);
  rigs.push(applicant1);

  // 3. Pendaftar kedua mengantre di samping/belakang sambil melihat loket & kapal
  const applicant2 = createPerson(captainCoatMat, whiteCapMat, "waiting", 2.4);
  applicant2.root.position.set(1.55, 1.2, 0.75);
  applicant2.root.rotation.y = Math.PI - 0.55;
  group.add(applicant2.root);
  rigs.push(applicant2);

  const update = (elapsed: number, nightFactor: number) => {
    // Lampu dermaga lebih terang saat malam
    lampGlowMat.emissiveIntensity = THREE.MathUtils.lerp(0.2, 1.35, nightFactor);
    dockLight.intensity = THREE.MathUtils.lerp(0.1, 2.4, nightFactor);
    screenMat.emissiveIntensity = THREE.MathUtils.lerp(0.55, 1.1, nightFactor);

    for (const rig of rigs) {
      const t = elapsed + rig.phase;
      // Gerakan bernapas halus
      rig.root.position.y = 1.2 + Math.sin(t * 1.9) * 0.012;

      if (rig.role === "officer") {
        // Petugas menoleh antara pendaftar dan layar monitor, tangan mengetik/menunjuk
        rig.head.rotation.y = Math.sin(t * 0.9) * 0.24;
        rig.head.rotation.x = Math.sin(t * 1.6) * 0.06 + 0.08;
        rig.rightArm.rotation.x = -0.78 + Math.sin(t * 3.1) * 0.12;
        rig.leftArm.rotation.x = -0.65 + Math.cos(t * 2.4) * 0.08;
      } else if (rig.role === "applicant") {
        // Pendaftar utama menyerahkan berkas & mengangguk saat berbicara dengan petugas
        rig.head.rotation.y = Math.sin(t * 0.75) * 0.14;
        rig.head.rotation.x = Math.sin(t * 2.1) * 0.07;
        rig.rightArm.rotation.x = -0.82 + Math.sin(t * 1.4) * 0.08;
        rig.leftArm.rotation.x = -0.22 + Math.sin(t * 1.2) * 0.07;
      } else {
        // Pendaftar kedua menoleh ke loket dan ke arah kapal
        rig.head.rotation.y = Math.sin(t * 0.55) * 0.35;
        rig.rightArm.rotation.x = Math.sin(t * 0.9) * 0.06;
        rig.leftArm.rotation.x = -0.15;
      }
    }
  };

  const dispose = () => {
    for (const g of geos) g.dispose();
    for (const m of mats) m.dispose();
  };

  return { group, update, dispose };
}
