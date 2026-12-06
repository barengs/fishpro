import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  animateCrewStride,
  buildCrewFigure,
  createBrandPlaqueTexture,
  createGroundLabelTexture,
  createHullShape,
  createRoofRingTexture,
  createRoundedRectShape,
  createVerticalPylonTexture,
  sampleOceanWaveHeight,
  type ThemeReactiveMaterials,
} from "./isometricHelpers";

export interface RegistrationDeskDioramaHandle {
  group: THREE.Group;
  update: (elapsed: number) => void;
}

export const REGISTER_HUB_ORIGIN = new THREE.Vector3(34, 0, 12);

const QUAY_TOP_Y = 0.91;

function createBoothScreenTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#061529";
    ctx.fillRect(0, 0, 256, 160);
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 240, 144);

    ctx.fillStyle = "#22c55e";
    ctx.beginPath();
    ctx.arc(218, 34, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#38bdf8";
    ctx.font = "700 22px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText("LOKET DAFTAR", 24, 42);

    ctx.fillStyle = "#e0f2fe";
    ctx.fillRect(24, 68, 176, 12);
    ctx.fillStyle = "#93c5fd";
    ctx.fillRect(24, 94, 142, 10);
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(24, 118, 112, 10);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createDocumentFolder(reg: ThemeReactiveMaterials): THREE.Group {
  const folder = new THREE.Group();
  const coverGeo = new RoundedBoxGeometry(0.24, 0.04, 0.32, 2, 0.01);
  const paperGeo = new THREE.BoxGeometry(0.19, 0.05, 0.27);
  const accentGeo = new THREE.BoxGeometry(0.14, 0.015, 0.05);

  const coverMat = new THREE.MeshStandardMaterial({ color: "#1d4ed8", roughness: 0.72 });
  const paperMat = new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.85 });
  const accentMat = new THREE.MeshStandardMaterial({ color: "#f97316", roughness: 0.7 });

  const cover = new THREE.Mesh(coverGeo, coverMat);
  cover.castShadow = true;
  folder.add(cover);

  const paper = new THREE.Mesh(paperGeo, paperMat);
  paper.position.y = 0.008;
  folder.add(paper);

  const bar = new THREE.Mesh(accentGeo, accentMat);
  bar.position.set(0, 0.036, -0.06);
  folder.add(bar);

  reg.disposables.geometries.push(coverGeo, paperGeo, accentGeo);
  reg.disposables.materials.push(coverMat, paperMat, accentMat);
  return folder;
}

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

  // 1. Harbor Registration Pier Deck & Access Jetty on Pilings over 3D Ocean Waves
  const mainQuayGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(11.6, 8.8, 0.75), {
    depth: 0.78,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.08,
    bevelSegments: 3,
  });
  mainQuayGeo.rotateX(-Math.PI / 2);
  const mainQuay = new THREE.Mesh(mainQuayGeo, concreteMat);
  mainQuay.position.set(0.6, 0.05, -0.8);
  mainQuay.castShadow = true;
  mainQuay.receiveShadow = true;
  root.add(mainQuay);

  const jettyGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(4.4, 3.2, 0.35), {
    depth: 0.78,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.08,
    bevelSegments: 3,
  });
  jettyGeo.rotateX(-Math.PI / 2);
  const jetty = new THREE.Mesh(jettyGeo, concreteMat);
  jetty.position.set(-6.4, 0.05, 0.6);
  jetty.castShadow = true;
  jetty.receiveShadow = true;
  root.add(jetty);

  // Pilings beneath pier
  const pilingGeo = new THREE.CylinderGeometry(0.22, 0.24, 1.35, 10);
  [
    [-8.2, -0.8],
    [-8.2, 2.0],
    [-4.8, 3.5],
    [-1.2, 3.5],
    [2.6, 3.5],
    [6.1, 3.5],
    [6.1, -0.6],
    [6.1, -4.8],
  ].forEach(([x, z]) => {
    const p = new THREE.Mesh(pilingGeo, slateMat);
    p.position.set(x, 0.05, z);
    p.castShadow = true;
    root.add(p);
  });

  // Orange marine safety curb & mooring bollards along south/water edge (z = +3.55)
  const curbGeo = new RoundedBoxGeometry(11.0, 0.1, 0.22, 2, 0.03);
  const southCurb = new THREE.Mesh(curbGeo, pylonMat);
  southCurb.position.set(0.6, QUAY_TOP_Y + 0.04, 3.52);
  root.add(southCurb);

  const fenderGeo = new RoundedBoxGeometry(1.05, 0.34, 0.28, 2, 0.05);
  const bollardGeo = new THREE.CylinderGeometry(0.13, 0.17, 0.36, 12);
  [-2.6, 0.8, 4.2].forEach((xPos) => {
    const f = new THREE.Mesh(fenderGeo, slateMat);
    f.position.set(xPos, 0.5, 3.74);
    f.castShadow = true;
    root.add(f);
    const b = new THREE.Mesh(bollardGeo, slateMat);
    b.position.set(xPos, QUAY_TOP_Y + 0.18, 3.18);
    b.castShadow = true;
    root.add(b);
  });

  // Welcome Carpet & Queue Lane Leading from Pier Gate to Counter Window
  const queueMatGeo = new RoundedBoxGeometry(5.6, 0.04, 1.35, 2, 0.02);
  const queueMatMesh = new THREE.Mesh(queueMatGeo, carpetMat);
  queueMatMesh.position.set(-1.6, QUAY_TOP_Y + 0.02, 0.65);
  queueMatMesh.receiveShadow = true;
  root.add(queueMatMesh);

  // Queue barrier stanchions
  const postGeo = new THREE.CylinderGeometry(0.05, 0.07, 0.72, 8);
  const ropeGeo = new RoundedBoxGeometry(1.5, 0.05, 0.05, 2, 0.02);
  [-3.8, -2.3, -0.8].forEach((xPos, idx) => {
    const post = new THREE.Mesh(postGeo, navyMat);
    post.position.set(xPos, QUAY_TOP_Y + 0.36, 1.38);
    post.castShadow = true;
    root.add(post);
    if (idx < 2) {
      const belt = new THREE.Mesh(ropeGeo, pylonMat);
      belt.position.set(xPos + 0.75, QUAY_TOP_Y + 0.62, 1.38);
      root.add(belt);
    }
  });

  // 2. Centerpiece Loket Pendaftaran Kiosk / Counter Booth
  const kioskGroup = new THREE.Group();
  kioskGroup.position.set(1.25, QUAY_TOP_Y, -1.75);
  root.add(kioskGroup);

  // Main rounded booth rear shell (leaves open counter bay in front at +Z)
  const boothBackGeo = new RoundedBoxGeometry(5.4, 2.55, 1.55, 4, 0.28);
  const boothBack = new THREE.Mesh(boothBackGeo, whiteMat);
  boothBack.position.set(0, 1.28, -0.82);
  boothBack.castShadow = true;
  boothBack.receiveShadow = true;
  kioskGroup.add(boothBack);

  const boothWinGeo = new RoundedBoxGeometry(5.46, 0.48, 1.6, 3, 0.18);
  const boothWin = new THREE.Mesh(boothWinGeo, windowMat);
  boothWin.position.set(0, 1.78, -0.82);
  kioskGroup.add(boothWin);

  // Open Service Counter Desk jutting cleanly in front
  const counterBaseGeo = new RoundedBoxGeometry(4.4, 0.96, 0.86, 3, 0.14);
  const counterBase = new THREE.Mesh(counterBaseGeo, navyMat);
  counterBase.position.set(-0.1, 0.48, 0.56);
  counterBase.castShadow = true;
  counterBase.receiveShadow = true;
  kioskGroup.add(counterBase);

  const counterTopGeo = new RoundedBoxGeometry(4.75, 0.14, 1.12, 3, 0.06);
  const counterTop = new THREE.Mesh(counterTopGeo, curbMat);
  counterTop.position.set(-0.1, 1.0, 0.56);
  counterTop.castShadow = true;
  kioskGroup.add(counterTop);

  // Extended Canopy Roof supporting columns + 3 Cyan Skylights + Header Board "LOKET"
  const canopyGeo = new RoundedBoxGeometry(5.6, 0.32, 3.55, 4, 0.14);
  const canopy = new THREE.Mesh(canopyGeo, navyMat);
  canopy.position.set(0, 2.66, 0.18);
  canopy.castShadow = true;
  kioskGroup.add(canopy);

  const skyGeo = new RoundedBoxGeometry(1.15, 0.14, 1.5, 2, 0.05);
  [-1.6, 0, 1.6].forEach((xPos) => {
    const sk = new THREE.Mesh(skyGeo, skylightMat);
    sk.position.set(xPos, 2.84, 0.15);
    kioskGroup.add(sk);
  });

  // Front canopy columns framing the open loket window
  const frontColGeo = new RoundedBoxGeometry(0.24, 1.6, 0.24, 2, 0.05);
  [-2.35, 2.15].forEach((xCol) => {
    const col = new THREE.Mesh(frontColGeo, whiteMat);
    col.position.set(xCol, 1.75, 0.56);
    col.castShadow = true;
    kioskGroup.add(col);
  });

  // Circular badge emblem on kiosk roof
  const roofBadgeTex = createRoofRingTexture("REG", "#ffffff", "#38bdf8");
  const roofBadgeMat = new THREE.MeshBasicMaterial({ map: roofBadgeTex, transparent: true });
  const roofBadgeGeo = new THREE.PlaneGeometry(1.5, 1.5);
  const roofBadge = new THREE.Mesh(roofBadgeGeo, roofBadgeMat);
  roofBadge.position.set(0, 2.85, 0.18);
  roofBadge.rotation.x = -Math.PI / 2;
  kioskGroup.add(roofBadge);

  // Front Signboard "LOKET." mounted clearly on canopy edge
  const signDayTex = createBrandPlaqueTexture("LOKET", "#f97316", "#f8fafc");
  const signNightTex = createBrandPlaqueTexture("LOKET", "#fb923c", "#f8fafc");
  const signMat = new THREE.MeshBasicMaterial({ map: signDayTex, transparent: true });
  const signGeo = new THREE.PlaneGeometry(2.3, 0.68);
  const signMesh = new THREE.Mesh(signGeo, signMat);
  signMesh.position.set(0, 2.65, 1.98);
  kioskGroup.add(signMesh);
  reg.labelPlanes.push({ mesh: signMesh, dayTex: signDayTex, nightTex: signNightTex });

  // Glowing Registration Monitor sitting visibly on the open counter
  const monHousingGeo = new RoundedBoxGeometry(1.05, 0.68, 0.16, 2, 0.05);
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
  const pylonGeo = new RoundedBoxGeometry(1.35, 4.1, 0.42, 3, 0.08);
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
  const gatePillarGeo = new RoundedBoxGeometry(0.32, 2.25, 0.32, 2, 0.06);
  [-1.0, 1.0].forEach((zOff) => {
    const pillar = new THREE.Mesh(gatePillarGeo, navyMat);
    pillar.position.set(-4.7, QUAY_TOP_Y + 1.12, 0.65 + zOff);
    pillar.castShadow = true;
    root.add(pillar);
  });
  const gateBeamGeo = new RoundedBoxGeometry(0.42, 0.42, 2.65, 3, 0.08);
  const gateBeam = new THREE.Mesh(gateBeamGeo, boatBlueMat);
  gateBeam.position.set(-4.7, QUAY_TOP_Y + 2.35, 0.65);
  gateBeam.castShadow = true;
  root.add(gateBeam);

  // 4. Articulated Crew & Applicants Queueing at Loket Pendaftaran!
  //    a) Loket Officer standing clearly visible behind open service counter verifying forms
  const officer = buildCrewFigure(reg, "#1e3a8a", "#f8fafc", "#0f172a", "inspect");
  officer.position.set(0.85, QUAY_TOP_Y, -1.55);
  officer.rotation.y = 0.05;
  root.add(officer);

  //    b) Applicant 1 (Ship Owner in orange vest) standing directly at counter front submitting folder
  const applicant1 = buildCrewFigure(reg, "#f97316", "#facc15", "#1e293b", "carry");
  applicant1.position.set(0.85, QUAY_TOP_Y, -0.28);
  applicant1.rotation.y = Math.PI;
  root.add(applicant1);

  const folder1 = createDocumentFolder(reg);
  folder1.position.set(0, 0.56, 0.34);
  applicant1.add(folder1);

  //    c) Applicant 2 (Captain in sky-blue shirt) walking up along queue mat carrying document folder
  const applicant2 = buildCrewFigure(reg, "#0284c7", "#f8fafc", "#1e293b", "carry");
  applicant2.position.set(-2.9, QUAY_TOP_Y, 0.65);
  applicant2.rotation.y = Math.PI * 0.5;
  root.add(applicant2);

  const folder2 = createDocumentFolder(reg);
  folder2.position.set(0, 0.56, 0.34);
  applicant2.add(folder2);

  // 5. Moored Vessel beside Pier (the captain's boat awaiting registration approval!)
  const boat = new THREE.Group();
  boat.position.set(0.55, 0, 5.45);
  boat.rotation.y = Math.PI * 0.5;
  root.add(boat);

  const hullGeo = new THREE.ExtrudeGeometry(createHullShape(7.6, 2.85), {
    depth: 0.85,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.12,
    bevelSegments: 4,
    curveSegments: 16,
  });
  hullGeo.rotateX(-Math.PI / 2);
  const hull = new THREE.Mesh(hullGeo, boatBlueMat);
  hull.position.y = -0.15;
  hull.castShadow = true;
  hull.receiveShadow = true;
  boat.add(hull);

  const rimGeo = new THREE.ExtrudeGeometry(createHullShape(7.3, 2.66), {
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
  boat.add(rim);

  const cabGeo = new RoundedBoxGeometry(1.65, 1.45, 1.75, 4, 0.22);
  const cab = new THREE.Mesh(cabGeo, whiteMat);
  cab.position.set(0, 1.5, 1.35);
  cab.castShadow = true;
  boat.add(cab);

  const winGeo = new RoundedBoxGeometry(1.7, 0.3, 1.8, 3, 0.14);
  const win = new THREE.Mesh(winGeo, windowMat);
  win.position.set(0, 1.76, 1.35);
  boat.add(win);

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
    mainQuayGeo,
    jettyGeo,
    pilingGeo,
    curbGeo,
    fenderGeo,
    bollardGeo,
    queueMatGeo,
    postGeo,
    ropeGeo,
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
    hullGeo,
    rimGeo,
    cabGeo,
    winGeo,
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
