import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  createHullShape,
  createRoundedRectShape,
  type ThemeReactiveMaterials,
} from "./isometricHelpers";

export function createBoothScreenTexture(): THREE.CanvasTexture {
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

export function createDocumentFolder(reg: ThemeReactiveMaterials): THREE.Group {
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

export interface RegistrationPierMaterials {
  concreteMat: THREE.Material;
  slateMat: THREE.Material;
  pylonMat: THREE.Material;
  carpetMat: THREE.Material;
  navyMat: THREE.Material;
}

export function buildRegistrationPier(
  reg: ThemeReactiveMaterials,
  root: THREE.Group,
  quayTopY: number,
  mats: RegistrationPierMaterials,
): void {
  const { concreteMat, slateMat, pylonMat, carpetMat, navyMat } = mats;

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
  southCurb.position.set(0.6, quayTopY + 0.04, 3.52);
  root.add(southCurb);

  const fenderGeo = new RoundedBoxGeometry(1.05, 0.34, 0.28, 2, 0.05);
  const bollardGeo = new THREE.CylinderGeometry(0.13, 0.17, 0.36, 12);
  [-2.6, 0.8, 4.2].forEach((xPos) => {
    const f = new THREE.Mesh(fenderGeo, slateMat);
    f.position.set(xPos, 0.5, 3.74);
    f.castShadow = true;
    root.add(f);
    const b = new THREE.Mesh(bollardGeo, slateMat);
    b.position.set(xPos, quayTopY + 0.18, 3.18);
    b.castShadow = true;
    root.add(b);
  });

  // Welcome Carpet & Queue Lane Leading from Pier Gate to Counter Window
  const queueMatGeo = new RoundedBoxGeometry(5.6, 0.04, 1.35, 2, 0.02);
  const queueMatMesh = new THREE.Mesh(queueMatGeo, carpetMat);
  queueMatMesh.position.set(-1.6, quayTopY + 0.02, 0.65);
  queueMatMesh.receiveShadow = true;
  root.add(queueMatMesh);

  // Queue barrier stanchions
  const postGeo = new THREE.CylinderGeometry(0.05, 0.07, 0.72, 8);
  const ropeGeo = new RoundedBoxGeometry(1.5, 0.05, 0.05, 2, 0.02);
  [-3.8, -2.3, -0.8].forEach((xPos, idx) => {
    const post = new THREE.Mesh(postGeo, navyMat);
    post.position.set(xPos, quayTopY + 0.36, 1.38);
    post.castShadow = true;
    root.add(post);
    if (idx < 2) {
      const belt = new THREE.Mesh(ropeGeo, pylonMat);
      belt.position.set(xPos + 0.75, quayTopY + 0.62, 1.38);
      root.add(belt);
    }
  });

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
  );
}

export function buildMooredRegistrationBoat(
  reg: ThemeReactiveMaterials,
  root: THREE.Group,
  boatBlueMat: THREE.Material,
  whiteMat: THREE.Material,
  windowMat: THREE.Material,
): THREE.Group {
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

  reg.disposables.geometries.push(hullGeo, rimGeo, cabGeo, winGeo);
  return boat;
}
