import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { ThemeReactiveMaterials } from "./isometricHelpers";
import { createBasaltRockMaps } from "./portPbrTextures";

export function createBoothScreenTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#081729";
    ctx.fillRect(0, 0, 256, 160);
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 240, 144);

    ctx.fillStyle = "#22c55e";
    ctx.beginPath();
    ctx.arc(218, 34, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#7dd3fc";
    ctx.font = "700 20px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText("LOKET DAFTAR", 22, 42);

    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(22, 68, 176, 10);
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(22, 92, 142, 9);
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(22, 116, 112, 9);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createDocumentFolder(reg: ThemeReactiveMaterials): THREE.Group {
  const folder = new THREE.Group();
  const coverGeo = new RoundedBoxGeometry(0.24, 0.04, 0.32, 2, 0.01);
  const paperGeo = new THREE.BoxGeometry(0.19, 0.05, 0.27);
  const accentGeo = new THREE.BoxGeometry(0.14, 0.015, 0.05);

  const coverMat = new THREE.MeshStandardMaterial({ color: "#1e3a5f", roughness: 0.72 });
  const paperMat = new THREE.MeshStandardMaterial({ color: "#f1f5f9", roughness: 0.85 });
  const accentMat = new THREE.MeshStandardMaterial({ color: "#b37316", roughness: 0.65 });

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

export interface RegistrationPierMaterials {
  concreteMat: THREE.Material;
  slateMat: THREE.Material;
  hazardMat: THREE.Material;
  walkwayMat: THREE.Material;
  galvMat: THREE.Material;
}

export function buildRegistrationPier(
  reg: ThemeReactiveMaterials,
  root: THREE.Group,
  quayTopY: number,
  mats: RegistrationPierMaterials,
): void {
  const { concreteMat, slateMat, hazardMat, walkwayMat, galvMat } = mats;
  const rockTex = createBasaltRockMaps(reg, 2, 2);
  const ripRapMat = new THREE.MeshStandardMaterial({
    map: rockTex.map,
    bumpMap: rockTex.bumpMap,
    bumpScale: 0.05,
    roughness: 0.94,
    metalness: 0.04,
  });
  const ropeMat = new THREE.MeshStandardMaterial({ color: "#8c7456", roughness: 0.9 });
  reg.disposables.materials.push(ripRapMat, ropeMat);

  // 1. Crisp Architectural Seawall Quay Extending Inland (+X and -Z) instead of a toy pill island
  const mainQuayGeo = new THREE.BoxGeometry(22.0, 1.32, 13.5);
  const mainQuay = new THREE.Mesh(mainQuayGeo, concreteMat);
  mainQuay.position.set(4.5, quayTopY - 0.66, -3.15);
  mainQuay.castShadow = true;
  mainQuay.receiveShadow = true;
  root.add(mainQuay);

  // Stone coping slab along seaward concrete quay cap
  const copingGeo = new THREE.BoxGeometry(22.15, 0.14, 0.42);
  const coping = new THREE.Mesh(copingGeo, concreteMat);
  coping.position.set(4.5, quayTopY - 0.04, 3.52);
  coping.castShadow = true;
  coping.receiveShadow = true;
  root.add(coping);

  const westCopingGeo = new THREE.BoxGeometry(0.42, 0.14, 13.6);
  const westCoping = new THREE.Mesh(westCopingGeo, concreteMat);
  westCoping.position.set(-6.4, quayTopY - 0.04, -3.15);
  westCoping.castShadow = true;
  root.add(westCoping);

  // Heavy Timber Finger Jetty Extension on Pilings (west entrance walkway)
  const jettyDeckGeo = new THREE.BoxGeometry(4.6, 0.18, 3.2);
  const jettyDeck = new THREE.Mesh(jettyDeckGeo, walkwayMat);
  jettyDeck.position.set(-8.7, quayTopY - 0.08, 0.65);
  jettyDeck.castShadow = true;
  jettyDeck.receiveShadow = true;
  root.add(jettyDeck);

  // Heavy timber stringer beams & X-braced harbor pilings into ocean swells
  const beamGeo = new THREE.BoxGeometry(4.6, 0.22, 0.24);
  [-0.75, 2.05].forEach((zOff) => {
    const beam = new THREE.Mesh(beamGeo, slateMat);
    beam.position.set(-8.7, quayTopY - 0.26, zOff);
    root.add(beam);
  });

  const pilingGeo = new THREE.CylinderGeometry(0.18, 0.21, 2.2, 10);
  const collarGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.14, 10);
  [
    [-10.6, -0.7],
    [-10.6, 2.0],
    [-8.5, -0.7],
    [-8.5, 2.0],
    [-6.6, 3.62],
  ].forEach(([x, z]) => {
    const p = new THREE.Mesh(pilingGeo, walkwayMat);
    p.position.set(x, 0.08, z);
    p.castShadow = true;
    root.add(p);

    const col = new THREE.Mesh(collarGeo, slateMat);
    col.position.set(x, 0.85, z);
    root.add(col);
  });

  // Clustered Timber Dolphin Fender Piles protecting ship berth + rubber fenders & bollards
  const dolphinGeo = new THREE.CylinderGeometry(0.15, 0.17, 2.55, 10);
  const fenderGeo = new THREE.BoxGeometry(1.15, 0.42, 0.28);
  const bollardGeo = new THREE.CylinderGeometry(0.11, 0.15, 0.34, 10);
  const bollardCapGeo = new THREE.CylinderGeometry(0.145, 0.145, 0.07, 10);
  [-3.8, 0.6, 4.6].forEach((xPos) => {
    const f = new THREE.Mesh(fenderGeo, slateMat);
    f.position.set(xPos, 0.68, 3.74);
    f.castShadow = true;
    root.add(f);

    const b = new THREE.Mesh(bollardGeo, slateMat);
    b.position.set(xPos, quayTopY + 0.17, 3.24);
    b.castShadow = true;
    const cap = new THREE.Mesh(bollardCapGeo, slateMat);
    cap.position.set(xPos, quayTopY + 0.35, 3.24);
    root.add(b, cap);
  });

  // Dolphin fender cluster off port bow & stern
  [-4.4, 5.2].forEach((dx) => {
    [
      [-0.14, 0],
      [0.14, 0],
      [0, 0.18],
    ].forEach(([ox, oz]) => {
      const dp = new THREE.Mesh(dolphinGeo, walkwayMat);
      dp.position.set(dx + ox, 0.28, 3.95 + oz);
      dp.castShadow = true;
      root.add(dp);
    });
    const band = new THREE.Mesh(collarGeo, galvMat);
    band.position.set(dx, 1.38, 4.0);
    band.scale.set(1.5, 1, 1.5);
    root.add(band);
  });

  // Breakwater Basalt Rip-Rap Boulders tucked along West Concrete Wing
  const rockGeo = new THREE.DodecahedronGeometry(0.75, 1);
  [
    [-6.9, 0.24, -1.8, 1.0],
    [-7.1, 0.3, -3.4, 1.2],
    [-6.8, 0.22, -5.0, 0.95],
    [-7.0, 0.28, 3.3, 1.05],
  ].forEach(([rx, ry, rz, s]) => {
    const r = new THREE.Mesh(rockGeo, ripRapMat);
    r.position.set(rx, ry, rz);
    r.scale.set(s, s * 0.65, s * 0.9);
    r.rotation.set(0.3, s, 0.2);
    r.castShadow = true;
    r.receiveShadow = true;
    root.add(r);
  });

  // Weathered safety curb edge along quay face
  const curbGeo = new THREE.BoxGeometry(11.6, 0.08, 0.16);
  const southCurb = new THREE.Mesh(curbGeo, hazardMat);
  southCurb.position.set(0.4, quayTopY + 0.04, 3.55);
  root.add(southCurb);

  // Weathered Timber Walkway Deck leading from Pier Entrance to Loket Counter
  const walkwayGeo = new THREE.BoxGeometry(6.6, 0.06, 1.65);
  const walkway = new THREE.Mesh(walkwayGeo, walkwayMat);
  walkway.position.set(-2.6, quayTopY + 0.03, 0.65);
  walkway.receiveShadow = true;
  root.add(walkway);

  // Galvanized Steel Queue Handrail
  const postGeo = new THREE.CylinderGeometry(0.04, 0.05, 0.84, 8);
  const railGeo = new THREE.CylinderGeometry(0.03, 0.03, 3.8, 8);
  railGeo.rotateZ(Math.PI / 2);
  [-4.4, -2.5, -0.6].forEach((xPos) => {
    const post = new THREE.Mesh(postGeo, galvMat);
    post.position.set(xPos, quayTopY + 0.42, 1.52);
    post.castShadow = true;
    root.add(post);
  });
  const topRail = new THREE.Mesh(railGeo, galvMat);
  topRail.position.set(-2.5, quayTopY + 0.8, 1.52);
  topRail.castShadow = true;
  root.add(topRail);

  // Mooring lines tying shore bollards to ship berth cleats
  const lineGeo = new THREE.CylinderGeometry(0.025, 0.025, 1.7, 6);
  [
    [-3.4, 3.85, 0.48],
    [4.1, 3.85, -0.52],
  ].forEach(([mx, mz, ry]) => {
    const line = new THREE.Mesh(lineGeo, ropeMat);
    line.position.set(mx, quayTopY + 0.1, mz);
    line.rotation.set(Math.PI / 2 - 0.12, 0, ry);
    root.add(line);
  });

  reg.disposables.geometries.push(
    mainQuayGeo,
    copingGeo,
    westCopingGeo,
    jettyDeckGeo,
    beamGeo,
    pilingGeo,
    collarGeo,
    dolphinGeo,
    fenderGeo,
    bollardGeo,
    bollardCapGeo,
    rockGeo,
    curbGeo,
    walkwayGeo,
    postGeo,
    railGeo,
    lineGeo,
  );
}
