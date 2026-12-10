import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { STANDARD_CREW_SCALE } from "./isometricFigures";
import {
  animateCrewStride,
  buildCrewFigure,
  createBrandPlaqueTexture,
  createGroundLabelTexture,
  createRoofRingTexture,
  createVerticalPylonTexture,
  sampleOceanWaveHeight,
  type ThemeReactiveMaterials,
} from "./isometricHelpers";
import {
  buildMooredRegistrationBoat,
  buildRegistrationPier,
  createBoothScreenTexture,
  createDocumentFolder,
} from "./registrationDeskProps";

export interface RegistrationDeskDioramaHandle {
  group: THREE.Group;
  update: (elapsed: number) => void;
}

export const REGISTER_HUB_ORIGIN = new THREE.Vector3(34, 0, 12);

const QUAY_TOP_Y = 0.91;

export function buildRegistrationDeskDiorama(
  reg: ThemeReactiveMaterials,
): RegistrationDeskDioramaHandle {
  const root = new THREE.Group();
  root.position.copy(REGISTER_HUB_ORIGIN);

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
  const boatBlueMat = new THREE.MeshStandardMaterial({ color: "#0284c7", roughness: 0.78 });
  const curbMat = new THREE.MeshStandardMaterial({ color: "#e2e8f0", roughness: 0.88 });
  const carpetMat = new THREE.MeshStandardMaterial({ color: "#1d4ed8", roughness: 0.85 });
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: "#fffbeb",
    emissive: "#fde047",
    emissiveIntensity: 0.4,
    roughness: 0.2,
  });
  reg.lampBulbMats.push(lampBulbMat);

  buildRegistrationPier(reg, root, QUAY_TOP_Y, {
    concreteMat,
    slateMat,
    pylonMat,
    carpetMat,
    navyMat,
  });

  // 2. Centerpiece Loket Pendaftaran Kiosk / Counter Booth (crisp anime BoxGeometry architecture)
  const kioskGroup = new THREE.Group();
  kioskGroup.position.set(1.25, QUAY_TOP_Y, -1.75);
  root.add(kioskGroup);

  const wallAnimeMat = new THREE.MeshStandardMaterial({ color: "#e8e6df", roughness: 0.86 });
  const mintCanopyMat = new THREE.MeshStandardMaterial({ color: "#59cbb7", roughness: 0.72 });
  const roofTrimMat = new THREE.MeshStandardMaterial({ color: "#cbd5e1", roughness: 0.82 });
  reg.disposables.materials.push(wallAnimeMat, mintCanopyMat, roofTrimMat);

  // Crisp concrete booth rear shell
  const boothBackGeo = new THREE.BoxGeometry(5.5, 2.55, 1.55);
  const boothBack = new THREE.Mesh(boothBackGeo, wallAnimeMat);
  boothBack.position.set(0, 1.28, -0.82);
  boothBack.castShadow = true;
  boothBack.receiveShadow = true;
  kioskGroup.add(boothBack);

  // Dark-framed multi-pane rear/side window band
  const boothWinGeo = new THREE.BoxGeometry(5.56, 0.56, 1.6);
  const boothWin = new THREE.Mesh(boothWinGeo, windowMat);
  boothWin.position.set(0, 1.76, -0.82);
  kioskGroup.add(boothWin);

  // Open Service Counter Desk jutting cleanly in front
  const counterBaseGeo = new THREE.BoxGeometry(4.4, 0.96, 0.86);
  const counterBase = new THREE.Mesh(counterBaseGeo, navyMat);
  counterBase.position.set(-0.1, 0.48, 0.56);
  counterBase.castShadow = true;
  counterBase.receiveShadow = true;
  kioskGroup.add(counterBase);

  const counterTopGeo = new THREE.BoxGeometry(4.75, 0.14, 1.12);
  const counterTop = new THREE.Mesh(counterTopGeo, curbMat);
  counterTop.position.set(-0.1, 1.0, 0.56);
  counterTop.castShadow = true;
  kioskGroup.add(counterTop);

  // Crisp Anime Parapet Roof + Mint-Teal Front Awning Canopy
  const canopyGeo = new THREE.BoxGeometry(5.7, 0.24, 1.85);
  const canopy = new THREE.Mesh(canopyGeo, roofTrimMat);
  canopy.position.set(0, 2.66, -0.68);
  canopy.castShadow = true;
  kioskGroup.add(canopy);

  const mintAwningGeo = new THREE.BoxGeometry(5.76, 0.18, 1.75);
  const mintAwning = new THREE.Mesh(mintAwningGeo, mintCanopyMat);
  mintAwning.position.set(0, 2.56, 1.04);
  mintAwning.rotation.x = 0.12;
  mintAwning.castShadow = true;
  kioskGroup.add(mintAwning);

  // Rooftop AC unit & cylindrical mint water tank (anime building signature)
  const roofAcGeo = new THREE.BoxGeometry(0.85, 0.48, 0.65);
  const roofAc = new THREE.Mesh(roofAcGeo, roofTrimMat);
  roofAc.position.set(-1.7, 3.0, -0.75);
  roofAc.castShadow = true;
  kioskGroup.add(roofAc);

  const roofTankGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.9, 10);
  const roofTank = new THREE.Mesh(roofTankGeo, mintCanopyMat);
  roofTank.position.set(1.85, 3.22, -0.8);
  roofTank.castShadow = true;
  kioskGroup.add(roofTank);

  const skyGeo = new THREE.BoxGeometry(1.15, 0.1, 1.15);
  [-0.55, 0.85].forEach((xPos) => {
    const sk = new THREE.Mesh(skyGeo, skylightMat);
    sk.position.set(xPos, 2.82, -0.68);
    kioskGroup.add(sk);
  });

  // Crisp front canopy columns framing the open loket window
  const frontColGeo = new THREE.BoxGeometry(0.22, 1.6, 0.22);
  [-2.35, 2.15].forEach((xCol) => {
    const col = new THREE.Mesh(frontColGeo, wallAnimeMat);
    col.position.set(xCol, 1.75, 0.56);
    col.castShadow = true;
    kioskGroup.add(col);
  });

  reg.disposables.geometries.push(mintAwningGeo, roofAcGeo, roofTankGeo);

  // Circular badge emblem on kiosk roof
  const roofBadgeTex = createRoofRingTexture("REG", "#ffffff", "#38bdf8");
  const roofBadgeMat = new THREE.MeshBasicMaterial({ map: roofBadgeTex, transparent: true });
  const roofBadgeGeo = new THREE.PlaneGeometry(1.3, 1.3);
  const roofBadge = new THREE.Mesh(roofBadgeGeo, roofBadgeMat);
  roofBadge.position.set(-0.6, 2.81, -0.68);
  roofBadge.rotation.x = -Math.PI / 2;
  kioskGroup.add(roofBadge);

  // Front Signboard "LOKET" mounted cleanly on canopy edge
  const signDayTex = createBrandPlaqueTexture("LOKET", "#0f766e", "#f8fafc");
  const signNightTex = createBrandPlaqueTexture("LOKET", "#14b8a6", "#f8fafc");
  const signMat = new THREE.MeshBasicMaterial({ map: signDayTex, transparent: true });
  const signGeo = new THREE.PlaneGeometry(2.3, 0.68);
  const signMesh = new THREE.Mesh(signGeo, signMat);
  signMesh.position.set(0, 2.55, 1.92);
  kioskGroup.add(signMesh);
  reg.labelPlanes.push({ mesh: signMesh, dayTex: signDayTex, nightTex: signNightTex });

  // Glowing Registration Monitor sitting visibly on the open counter
  const monHousingGeo = new THREE.BoxGeometry(1.05, 0.68, 0.16);
  const monHousing = new THREE.Mesh(monHousingGeo, slateMat);
  monHousing.position.set(1.05, 1.4, 0.58);
  monHousing.rotation.set(-0.28, -0.35, 0);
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
  const screenGeo = new THREE.PlaneGeometry(0.94, 0.56);
  const screenMesh = new THREE.Mesh(screenGeo, screenMat);
  screenMesh.position.set(1.02, 1.42, 0.67);
  screenMesh.rotation.set(-0.28, -0.35, 0);
  kioskGroup.add(screenMesh);

  // Signature Tall Safety-Orange Pylon beside Loket ("Daftar Mudah, Cepat, Resmi.")
  const pylonTex = createVerticalPylonTexture(["Daftar", "Cepat,", "Resmi."]);
  const pylonSignMat = new THREE.MeshStandardMaterial({
    map: pylonTex,
    roughness: 0.78,
    metalness: 0.04,
  });
  const pylonGeo = new THREE.BoxGeometry(1.35, 4.1, 0.42);
  const regPylon = new THREE.Mesh(pylonGeo, [
    pylonMat,
    pylonMat,
    pylonMat,
    pylonMat,
    pylonSignMat,
    pylonMat,
  ]);
  regPylon.position.set(4.55, QUAY_TOP_Y + 2.05, -2.0);
  regPylon.rotation.y = -0.14;
  regPylon.castShadow = true;
  regPylon.receiveShadow = true;
  root.add(regPylon);

  // 3. Port Registration Gate Arch on Pier Jetty Entrance
  const gatePillarGeo = new THREE.BoxGeometry(0.32, 2.25, 0.32);
  [-1.0, 1.0].forEach((zOff) => {
    const pillar = new THREE.Mesh(gatePillarGeo, navyMat);
    pillar.position.set(-4.7, QUAY_TOP_Y + 1.12, 0.65 + zOff);
    pillar.castShadow = true;
    root.add(pillar);
  });
  const gateBeamGeo = new THREE.BoxGeometry(0.42, 0.42, 2.65);
  const gateBeam = new THREE.Mesh(gateBeamGeo, mintCanopyMat);
  gateBeam.position.set(-4.7, QUAY_TOP_Y + 2.35, 0.65);
  gateBeam.castShadow = true;
  root.add(gateBeam);

  // 4. Articulated Crew & Applicants Queueing at Loket Pendaftaran!
  //    a) Loket Officer standing clearly visible behind open service counter verifying forms
  const officer = buildCrewFigure(reg, "#1e3a8a", "#f8fafc", "#0f172a", "inspect");
  officer.scale.setScalar(STANDARD_CREW_SCALE);
  officer.position.set(0.85, QUAY_TOP_Y, -1.55);
  officer.rotation.y = 0.05;
  root.add(officer);

  //    b) Applicant 1 (Ship Owner in orange vest) standing directly at counter front submitting folder
  const applicant1 = buildCrewFigure(reg, "#f97316", "#facc15", "#1e293b", "carry");
  applicant1.scale.setScalar(STANDARD_CREW_SCALE);
  applicant1.position.set(0.85, QUAY_TOP_Y, -0.28);
  applicant1.rotation.y = Math.PI;
  root.add(applicant1);

  const folder1 = createDocumentFolder(reg);
  folder1.scale.setScalar(0.72);
  folder1.position.set(0, 0.58, 0.3);
  applicant1.add(folder1);

  //    c) Applicant 2 (Captain in sky-blue shirt) walking up along queue mat carrying document folder
  const applicant2 = buildCrewFigure(reg, "#0284c7", "#f8fafc", "#1e293b", "carry");
  applicant2.scale.setScalar(STANDARD_CREW_SCALE);
  applicant2.position.set(-2.9, QUAY_TOP_Y, 0.65);
  applicant2.rotation.y = Math.PI * 0.5;
  root.add(applicant2);

  const folder2 = createDocumentFolder(reg);
  folder2.scale.setScalar(0.72);
  folder2.position.set(0, 0.58, 0.3);
  applicant2.add(folder2);

  // 5. Moored Vessel beside Pier (the captain's boat awaiting registration approval!)
  const boat = buildMooredRegistrationBoat(reg, root, boatBlueMat, whiteMat, windowMat);

  // 6. Crates, Life Ring, Lamp Posts & Floor Text
  const crateGeo = new RoundedBoxGeometry(0.6, 0.38, 0.46, 3, 0.07);
  [
    [4.45, QUAY_TOP_Y + 0.19, 0.85, true],
    [5.12, QUAY_TOP_Y + 0.19, 0.92, false],
  ].forEach(([x, y, z, isOrange]) => {
    const c = new THREE.Mesh(crateGeo, (isOrange as boolean) ? pylonMat : boatBlueMat);
    c.position.set(x as number, y as number, z as number);
    c.castShadow = true;
    root.add(c);
  });

  const torusGeo = new THREE.TorusGeometry(0.2, 0.06, 8, 16);
  const lifeRing = new THREE.Mesh(torusGeo, pylonMat);
  lifeRing.position.set(-2.5, QUAY_TOP_Y + 0.3, 3.02);
  lifeRing.castShadow = true;
  root.add(lifeRing);

  const lampPoleGeo = new THREE.CylinderGeometry(0.04, 0.06, 2.2, 8);
  const lampHeadGeo = new THREE.SphereGeometry(0.14, 10, 8);
  [
    [-3.9, 2.75],
    [3.55, 2.6],
  ].forEach(([x, z]) => {
    const pole = new THREE.Mesh(lampPoleGeo, slateMat);
    pole.position.set(x, QUAY_TOP_Y + 1.06, z);
    pole.castShadow = true;
    root.add(pole);
    const bulb = new THREE.Mesh(lampHeadGeo, lampBulbMat);
    bulb.position.set(x, QUAY_TOP_Y + 2.2, z);
    root.add(bulb);
  });

  const quoteDayTex = createGroundLabelTexture("Daftar cepat,", "siap melaut.", "#334155");
  const quoteNightTex = createGroundLabelTexture("Daftar cepat,", "siap melaut.", "#94a3b8");
  const quoteMat = new THREE.MeshBasicMaterial({ map: quoteDayTex, transparent: true, depthWrite: false });
  const quoteGeo = new THREE.PlaneGeometry(3.4, 0.96);
  const quoteMesh = new THREE.Mesh(quoteGeo, quoteMat);
  quoteMesh.position.set(3.4, QUAY_TOP_Y + 0.02, 1.9);
  quoteMesh.rotation.x = -Math.PI / 2;
  quoteMesh.rotation.z = 0.06;
  root.add(quoteMesh);
  reg.labelPlanes.push({ mesh: quoteMesh, dayTex: quoteDayTex, nightTex: quoteNightTex });

  reg.disposables.geometries.push(
    boothBackGeo,
    boothWinGeo,
    counterBaseGeo,
    counterTopGeo,
    canopyGeo,
    skyGeo,
    frontColGeo,
    roofBadgeGeo,
    signGeo,
    monHousingGeo,
    screenGeo,
    pylonGeo,
    gatePillarGeo,
    gateBeamGeo,
    crateGeo,
    torusGeo,
    lampPoleGeo,
    lampHeadGeo,
    quoteGeo,
  );
  reg.disposables.materials.push(
    concreteMat,
    navyMat,
    slateMat,
    boatBlueMat,
    curbMat,
    carpetMat,
    pylonSignMat,
    roofBadgeMat,
    signMat,
    screenMat,
    quoteMat,
  );
  reg.disposables.textures.push(
    roofBadgeTex,
    signDayTex,
    signNightTex,
    screenTex,
    pylonTex,
    quoteDayTex,
    quoteNightTex,
  );

  return {
    group: root,
    update(elapsed: number) {
      boat.position.y =
        sampleOceanWaveHeight(REGISTER_HUB_ORIGIN.x + 0.55, REGISTER_HUB_ORIGIN.z + 5.45, elapsed) *
        0.6;
      boat.rotation.x = Math.sin(elapsed * 1.0) * 0.018;

      // Subtle animated conversation / document check at Loket
      officer.rotation.z = Math.sin(elapsed * 1.6) * 0.05;
      applicant1.rotation.z = Math.cos(elapsed * 1.4) * 0.04;
      screenMat.emissiveIntensity = 0.5 + Math.sin(elapsed * 2.2) * 0.22;

      // Queue applicant walking steadily along welcome carpet to counter queue & back
      const qCycle = (elapsed * 0.11) % 1;
      if (qCycle < 0.45) {
        const t = qCycle / 0.45;
        const x = THREE.MathUtils.lerp(-3.4, -0.85, t);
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
        const x = THREE.MathUtils.lerp(-0.85, -3.4, t);
        const bounce = Math.abs(Math.sin(t * Math.PI * 4)) * 0.045;
        applicant2.position.set(x, QUAY_TOP_Y + bounce, 0.65);
        applicant2.rotation.y = -Math.PI * 0.5;
        animateCrewStride(applicant2, Math.sin(t * Math.PI * 4) * 0.38);
      }
    },
  };
}
