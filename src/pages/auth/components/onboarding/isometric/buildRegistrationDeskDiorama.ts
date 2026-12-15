import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { STANDARD_CREW_SCALE } from "./isometricFigures";
import {
  animateCrewStride,
  buildCrewFigure,
  type ThemeReactiveMaterials,
} from "./isometricHelpers";
import { buildNusantaraTraditionalBoat } from "./nusantaraBoatBuilder";
import {
  createCoastalConcreteMaps,
  createCorrugatedCladdingMaps,
  createPortSignTexture,
  createPortTarmacMaps,
  createTimberPlankMaps,
} from "./portPbrTextures";
import {
  buildRegistrationPier,
  createBoothScreenTexture,
  createDocumentFolder,
} from "./registrationDeskProps";

export interface RegistrationDeskDioramaHandle {
  group: THREE.Group;
  setNightAmount: (nightAmt: number) => void;
  setLightingDirections: (sunDir: THREE.Vector3, moonDir: THREE.Vector3) => void;
  update: (elapsed: number) => void;
}

export const REGISTER_HUB_ORIGIN = new THREE.Vector3(34, 0, 12);

const QUAY_TOP_Y = 1.12;

export function buildRegistrationDeskDiorama(
  reg: ThemeReactiveMaterials,
): RegistrationDeskDioramaHandle {
  const root = new THREE.Group();
  root.position.copy(REGISTER_HUB_ORIGIN);

  const concreteTex = createCoastalConcreteMaps(reg, 4, 4);
  const tarmacTex = createPortTarmacMaps(reg, 4, 3);
  const timberTex = createTimberPlankMaps(reg, 2, 1);
  const wallTex = createCorrugatedCladdingMaps(reg, "#dad6cd", 22, 2, 1);
  const roofTex = createCorrugatedCladdingMaps(reg, "#354656", 26, 2, 1);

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

  const wallMat = new THREE.MeshStandardMaterial({
    map: wallTex.map,
    bumpMap: wallTex.bumpMap,
    bumpScale: 0.018,
    roughness: 0.8,
    metalness: 0.08,
  });

  const roofMetalMat = new THREE.MeshStandardMaterial({
    map: roofTex.map,
    bumpMap: roofTex.bumpMap,
    bumpScale: 0.026,
    roughness: 0.56,
    metalness: 0.44,
  });

  const windowMat = new THREE.MeshStandardMaterial({
    color: "#152536",
    roughness: 0.08,
    metalness: 0.36,
    emissive: "#000000",
  });
  reg.windowMats.push(windowMat);

  const skylightMat = new THREE.MeshStandardMaterial({
    color: "#1a3c5a",
    roughness: 0.16,
    metalness: 0.25,
  });
  reg.skylightMats.push(skylightMat);

  const hazardMat = new THREE.MeshStandardMaterial({ color: "#b88a1e", roughness: 0.86 });
  const navySteelMat = new THREE.MeshStandardMaterial({
    color: "#22364d",
    roughness: 0.62,
    metalness: 0.38,
  });
  const slateMat = new THREE.MeshStandardMaterial({
    color: "#222b35",
    roughness: 0.78,
    metalness: 0.3,
  });
  const galvMat = new THREE.MeshStandardMaterial({
    color: "#808b94",
    roughness: 0.44,
    metalness: 0.56,
  });
  const walkwayMat = new THREE.MeshStandardMaterial({
    map: timberTex.map,
    bumpMap: timberTex.bumpMap,
    bumpScale: 0.024,
    roughness: 0.88,
  });
  const ochreMat = new THREE.MeshStandardMaterial({
    color: "#b37316",
    roughness: 0.62,
    metalness: 0.28,
  });
  const crateBlueMat = new THREE.MeshStandardMaterial({ color: "#1b4965", roughness: 0.74 });
  const stoneCounterMat = new THREE.MeshStandardMaterial({ color: "#cfd4da", roughness: 0.82 });

  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: "#fff8db",
    emissive: "#ffdf85",
    emissiveIntensity: 0.35,
    roughness: 0.22,
  });
  reg.lampBulbMats.push(lampBulbMat);

  // 1. Coastal Concrete Wharf, Basalt Rip-Rap Breakwater, Timber Fender Piles & Walkway
  buildRegistrationPier(reg, root, QUAY_TOP_Y, {
    concreteMat,
    slateMat,
    hazardMat,
    walkwayMat,
    galvMat,
  });

  const apronGeo = new THREE.BoxGeometry(14.5, 0.07, 6.2);
  const apron = new THREE.Mesh(apronGeo, roadMat);
  apron.position.set(2.4, QUAY_TOP_Y + 0.02, -0.6);
  apron.receiveShadow = true;
  root.add(apron);

  // 2. Proportionally Scaled Loket Pendaftaran Office & Service Shelter
  const kioskGroup = new THREE.Group();
  kioskGroup.position.set(1.25, QUAY_TOP_Y, -1.85);
  root.add(kioskGroup);

  const plinthGeo = new THREE.BoxGeometry(6.1, 0.34, 2.3);
  const plinth = new THREE.Mesh(plinthGeo, concreteMat);
  plinth.position.set(0, 0.17, -0.78);
  plinth.receiveShadow = true;
  kioskGroup.add(plinth);

  const boothBackGeo = new THREE.BoxGeometry(5.85, 3.15, 1.95);
  const boothBack = new THREE.Mesh(boothBackGeo, wallMat);
  boothBack.position.set(0, 1.72, -0.82);
  boothBack.castShadow = true;
  boothBack.receiveShadow = true;
  kioskGroup.add(boothBack);

  const boothWinGeo = new THREE.BoxGeometry(5.92, 0.68, 2.02);
  const boothWin = new THREE.Mesh(boothWinGeo, windowMat);
  boothWin.position.set(0, 2.38, -0.82);
  kioskGroup.add(boothWin);

  const counterBaseGeo = new THREE.BoxGeometry(4.6, 1.05, 0.88);
  const counterBase = new THREE.Mesh(counterBaseGeo, navySteelMat);
  counterBase.position.set(-0.1, 0.525, 0.62);
  counterBase.castShadow = true;
  counterBase.receiveShadow = true;
  kioskGroup.add(counterBase);

  const counterTopGeo = new THREE.BoxGeometry(4.9, 0.14, 1.15);
  const counterTop = new THREE.Mesh(counterTopGeo, stoneCounterMat);
  counterTop.position.set(-0.1, 1.08, 0.62);
  counterTop.castShadow = true;
  kioskGroup.add(counterTop);

  const canopyGeo = new THREE.BoxGeometry(6.25, 0.16, 4.15);
  const canopy = new THREE.Mesh(canopyGeo, roofMetalMat);
  canopy.position.set(0, 3.38, 0.08);
  canopy.rotation.x = 0.08;
  canopy.castShadow = true;
  canopy.receiveShadow = true;
  kioskGroup.add(canopy);

  const frontColGeo = new THREE.BoxGeometry(0.2, 3.25, 0.2);
  [-2.55, 2.35].forEach((xCol) => {
    const col = new THREE.Mesh(frontColGeo, slateMat);
    col.position.set(xCol, 1.62, 1.72);
    col.castShadow = true;
    kioskGroup.add(col);
  });

  const roofAcGeo = new THREE.BoxGeometry(1.15, 0.56, 0.8);
  const roofAc = new THREE.Mesh(roofAcGeo, galvMat);
  roofAc.position.set(-1.75, 3.74, -0.82);
  roofAc.castShadow = true;
  kioskGroup.add(roofAc);

  const skyGeo = new THREE.BoxGeometry(1.25, 0.08, 0.95);
  [-0.1, 1.35].forEach((xPos) => {
    const sk = new THREE.Mesh(skyGeo, skylightMat);
    sk.position.set(xPos, 3.54, -0.78);
    sk.rotation.x = 0.08;
    kioskGroup.add(sk);
  });

  const signTex = createPortSignTexture(reg, "LOKET · FISHPRO", "REGISTRASI ARMADA");
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    roughness: 0.42,
    metalness: 0.25,
  });
  const signGeo = new THREE.PlaneGeometry(2.8, 0.72);
  const signMesh = new THREE.Mesh(signGeo, signMat);
  signMesh.position.set(-0.05, 3.28, 2.18);
  kioskGroup.add(signMesh);

  const monHousingGeo = new THREE.BoxGeometry(0.95, 0.62, 0.12);
  const monHousing = new THREE.Mesh(monHousingGeo, slateMat);
  monHousing.position.set(1.05, 1.48, 0.62);
  monHousing.rotation.set(-0.24, -0.35, 0);
  monHousing.castShadow = true;
  kioskGroup.add(monHousing);

  const screenTex = createBoothScreenTexture();
  const screenMat = new THREE.MeshStandardMaterial({
    map: screenTex,
    emissiveMap: screenTex,
    emissive: "#ffffff",
    emissiveIntensity: 0.55,
    roughness: 0.22,
  });
  const screenGeo = new THREE.PlaneGeometry(0.84, 0.5);
  const screenMesh = new THREE.Mesh(screenGeo, screenMat);
  screenMesh.position.set(1.02, 1.5, 0.69);
  screenMesh.rotation.set(-0.24, -0.35, 0);
  kioskGroup.add(screenMesh);

  // Compact Harbor Notice Board beside Kiosk
  const boardPostsGeo = new THREE.CylinderGeometry(0.05, 0.06, 2.35, 8);
  [-0.55, 0.55].forEach((bx) => {
    const bp = new THREE.Mesh(boardPostsGeo, galvMat);
    bp.position.set(4.95 + bx, QUAY_TOP_Y + 1.17, -1.65);
    bp.castShadow = true;
    root.add(bp);
  });
  const noticeTex = createPortSignTexture(reg, "IZIN MELAUT", "VERIFIKASI DOKUMEN");
  const noticeMat = new THREE.MeshStandardMaterial({
    map: noticeTex,
    roughness: 0.46,
    metalness: 0.2,
  });
  const noticeGeo = new THREE.BoxGeometry(1.45, 0.75, 0.1);
  const noticeBoard = new THREE.Mesh(noticeGeo, [
    slateMat,
    slateMat,
    slateMat,
    slateMat,
    noticeMat,
    slateMat,
  ]);
  noticeBoard.position.set(4.95, QUAY_TOP_Y + 1.9, -1.65);
  noticeBoard.rotation.y = -0.22;
  noticeBoard.castShadow = true;
  root.add(noticeBoard);

  // 3. Industrial Steel Port Access Gate Portal on Jetty Entrance
  const gatePillarGeo = new THREE.BoxGeometry(0.28, 3.15, 0.28);
  [-1.05, 1.05].forEach((zOff) => {
    const pillar = new THREE.Mesh(gatePillarGeo, navySteelMat);
    pillar.position.set(-5.2, QUAY_TOP_Y + 1.58, 0.65 + zOff);
    pillar.castShadow = true;
    root.add(pillar);
  });
  const gateBeamGeo = new THREE.BoxGeometry(0.36, 0.36, 2.75);
  const gateBeam = new THREE.Mesh(gateBeamGeo, galvMat);
  gateBeam.position.set(-5.2, QUAY_TOP_Y + 3.22, 0.65);
  gateBeam.castShadow = true;
  root.add(gateBeam);

  // 4. Articulated Officer & Applicants Queueing at Loket Pendaftaran!
  const officer = buildCrewFigure(reg, "#1c3554", "#e5e7eb", "#111827", "inspect");
  officer.scale.setScalar(STANDARD_CREW_SCALE);
  officer.position.set(0.85, QUAY_TOP_Y, -1.55);
  officer.rotation.y = 0.05;
  root.add(officer);

  const applicant1 = buildCrewFigure(reg, "#b86b1b", "#c99a1e", "#1e293b", "carry");
  applicant1.scale.setScalar(STANDARD_CREW_SCALE);
  applicant1.position.set(0.85, QUAY_TOP_Y, -0.32);
  applicant1.rotation.y = Math.PI;
  root.add(applicant1);

  const folder1 = createDocumentFolder(reg);
  folder1.scale.setScalar(0.72);
  folder1.position.set(0, 0.58, 0.3);
  applicant1.add(folder1);

  const applicant2 = buildCrewFigure(reg, "#264e70", "#e5e7eb", "#1e293b", "carry");
  applicant2.scale.setScalar(STANDARD_CREW_SCALE);
  applicant2.position.set(-2.9, QUAY_TOP_Y, 0.65);
  applicant2.rotation.y = Math.PI * 0.5;
  root.add(applicant2);

  const folder2 = createDocumentFolder(reg);
  folder2.scale.setScalar(0.72);
  folder2.position.set(0, 0.58, 0.3);
  applicant2.add(folder2);

  // 5. Authentic Nusantara Traditional Fishing Boat Moored beside Quay Berth
  const sisterVessel = buildNusantaraTraditionalBoat(reg, {
    position: [0.35, 0, 5.95],
    headingRad: Math.PI - 0.08,
    scale: 0.88,
  });
  root.add(sisterVessel.group);

  // 6. Insulated Marine Fish Boxes, Lifebuoy & Galvanized Harbor Lamp Standards
  const crateGeo = new RoundedBoxGeometry(0.68, 0.36, 0.48, 2, 0.04);
  [
    [4.45, QUAY_TOP_Y + 0.18, 0.9, true],
    [5.18, QUAY_TOP_Y + 0.18, 0.98, false],
  ].forEach(([x, y, z, isOchre]) => {
    const c = new THREE.Mesh(crateGeo, (isOchre as boolean) ? ochreMat : crateBlueMat);
    c.position.set(x as number, y as number, z as number);
    c.castShadow = true;
    root.add(c);
  });

  const torusGeo = new THREE.TorusGeometry(0.22, 0.065, 8, 16);
  const lifeRing = new THREE.Mesh(torusGeo, ochreMat);
  lifeRing.position.set(-2.5, QUAY_TOP_Y + 0.32, 3.12);
  lifeRing.castShadow = true;
  root.add(lifeRing);

  const lampPoleGeo = new THREE.CylinderGeometry(0.045, 0.08, 4.1, 8);
  const lampFixGeo = new THREE.BoxGeometry(0.36, 0.09, 0.2);
  const lampLensGeo = new THREE.BoxGeometry(0.28, 0.04, 0.14);
  [
    [-4.1, 2.85],
    [3.85, 2.75],
  ].forEach(([x, z]) => {
    const pole = new THREE.Mesh(lampPoleGeo, galvMat);
    pole.position.set(x, QUAY_TOP_Y + 2.05, z);
    pole.castShadow = true;
    root.add(pole);

    const fix = new THREE.Mesh(lampFixGeo, slateMat);
    fix.position.set(x, QUAY_TOP_Y + 4.1, z);
    root.add(fix);

    const lens = new THREE.Mesh(lampLensGeo, lampBulbMat);
    lens.position.set(x, QUAY_TOP_Y + 4.05, z);
    root.add(lens);
  });

  reg.disposables.geometries.push(
    apronGeo,
    plinthGeo,
    boothBackGeo,
    boothWinGeo,
    counterBaseGeo,
    counterTopGeo,
    canopyGeo,
    frontColGeo,
    roofAcGeo,
    skyGeo,
    signGeo,
    monHousingGeo,
    screenGeo,
    boardPostsGeo,
    noticeGeo,
    gatePillarGeo,
    gateBeamGeo,
    crateGeo,
    torusGeo,
    lampPoleGeo,
    lampFixGeo,
    lampLensGeo,
  );
  reg.disposables.materials.push(
    concreteMat,
    roadMat,
    wallMat,
    roofMetalMat,
    windowMat,
    skylightMat,
    hazardMat,
    navySteelMat,
    slateMat,
    galvMat,
    walkwayMat,
    ochreMat,
    crateBlueMat,
    stoneCounterMat,
    lampBulbMat,
    signMat,
    screenMat,
    noticeMat,
  );
  reg.disposables.textures.push(screenTex);

  return {
    group: root,
    setNightAmount(nightAmt: number) {
      sisterVessel.setNightAmount(nightAmt);
    },
    setLightingDirections(sunDir: THREE.Vector3, moonDir: THREE.Vector3) {
      sisterVessel.setLightingDirections(sunDir, moonDir);
    },
    update(elapsed: number) {
      sisterVessel.update(
        elapsed,
        REGISTER_HUB_ORIGIN.x + 0.35,
        REGISTER_HUB_ORIGIN.z + 5.95,
        Math.PI - 0.08,
      );

      officer.rotation.z = Math.sin(elapsed * 1.6) * 0.05;
      applicant1.rotation.z = Math.cos(elapsed * 1.4) * 0.04;
      screenMat.emissiveIntensity = 0.5 + Math.sin(elapsed * 2.2) * 0.22;

      const qCycle = (elapsed * 0.11) % 1;
      if (qCycle < 0.45) {
        const t = qCycle / 0.45;
        const x = THREE.MathUtils.lerp(-3.8, -0.85, t);
        const bounce = Math.abs(Math.sin(t * Math.PI * 5)) * 0.045;
        applicant2.position.set(x, QUAY_TOP_Y + bounce, 0.65);
        applicant2.rotation.y = Math.PI * 0.5;
        animateCrewStride(applicant2, Math.sin(t * Math.PI * 5) * 0.4);
      } else if (qCycle < 0.72) {
        applicant2.position.set(-0.85, QUAY_TOP_Y, 0.65);
        applicant2.rotation.y = Math.PI * 0.65;
        animateCrewStride(applicant2, 0);
      } else {
        const t = (qCycle - 0.72) / 0.28;
        const x = THREE.MathUtils.lerp(-0.85, -3.8, t);
        const bounce = Math.abs(Math.sin(t * Math.PI * 4)) * 0.045;
        applicant2.position.set(x, QUAY_TOP_Y + bounce, 0.65);
        applicant2.rotation.y = -Math.PI * 0.5;
        animateCrewStride(applicant2, Math.sin(t * Math.PI * 4) * 0.38);
      }
    },
  };
}
