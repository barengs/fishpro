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
  _boatBlueMat: THREE.Material,
  _whiteMat: THREE.Material,
  windowMat: THREE.Material,
): THREE.Group {
  const boat = new THREE.Group();
  boat.position.set(0.55, 0, 5.45);
  boat.rotation.y = Math.PI * 0.5;
  root.add(boat);

  const hullTealMat = new THREE.MeshStandardMaterial({ color: "#164e63", roughness: 0.78 });
  const hullRedMat = new THREE.MeshStandardMaterial({ color: "#9a3412", roughness: 0.82 });
  const deckWoodMat = new THREE.MeshStandardMaterial({ color: "#92400e", roughness: 0.88 });
  const cabinCreamMat = new THREE.MeshStandardMaterial({ color: "#e8e6df", roughness: 0.84 });
  const trimMat = new THREE.MeshStandardMaterial({ color: "#cbd5e1", roughness: 0.82 });
  const mastMat = new THREE.MeshStandardMaterial({ color: "#78350f", roughness: 0.85 });
  const flagRedMat = new THREE.MeshStandardMaterial({ color: "#dc2626", roughness: 0.7 });
  const flagWhiteMat = new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.75 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.8 });

  reg.disposables.materials.push(
    hullTealMat,
    hullRedMat,
    deckWoodMat,
    cabinCreamMat,
    trimMat,
    mastMat,
    flagRedMat,
    flagWhiteMat,
    ropeMat,
  );

  // Crisp lower hull & dark-teal upper hull
  const lowerHullGeo = new THREE.ExtrudeGeometry(createHullShape(7.6, 2.45), {
    depth: 0.42,
    bevelEnabled: false,
    curveSegments: 14,
  });
  lowerHullGeo.rotateX(-Math.PI / 2);
  const lowerHull = new THREE.Mesh(lowerHullGeo, hullRedMat);
  lowerHull.position.y = -0.22;
  lowerHull.castShadow = true;
  boat.add(lowerHull);

  const hullGeo = new THREE.ExtrudeGeometry(createHullShape(7.9, 2.65), {
    depth: 0.65,
    bevelEnabled: false,
    curveSegments: 14,
  });
  hullGeo.rotateX(-Math.PI / 2);
  const hull = new THREE.Mesh(hullGeo, hullTealMat);
  hull.position.y = 0.14;
  hull.castShadow = true;
  hull.receiveShadow = true;
  boat.add(hull);

  // Deck plank & crisp gunwale rim
  const deckGeo = new THREE.ExtrudeGeometry(createHullShape(7.35, 2.28), {
    depth: 0.08,
    bevelEnabled: false,
    curveSegments: 14,
  });
  deckGeo.rotateX(-Math.PI / 2);
  const deck = new THREE.Mesh(deckGeo, deckWoodMat);
  deck.position.y = 0.78;
  deck.receiveShadow = true;
  boat.add(deck);

  const rimGeo = new THREE.ExtrudeGeometry(createHullShape(7.95, 2.68), {
    depth: 0.14,
    bevelEnabled: false,
    curveSegments: 14,
  });
  rimGeo.rotateX(-Math.PI / 2);
  const rim = new THREE.Mesh(rimGeo, trimMat);
  rim.position.y = 0.78;
  rim.castShadow = true;
  boat.add(rim);

  // Anime Wheelhouse Cabin (crisp BoxGeometry + dark-framed windows + roof overhang)
  const cabGeo = new THREE.BoxGeometry(1.75, 1.32, 1.95);
  const cab = new THREE.Mesh(cabGeo, cabinCreamMat);
  cab.position.set(0, 1.5, 1.15);
  cab.castShadow = true;
  cab.receiveShadow = true;
  boat.add(cab);

  const cabRoofGeo = new THREE.BoxGeometry(1.98, 0.14, 2.22);
  const cabRoof = new THREE.Mesh(cabRoofGeo, ropeMat);
  cabRoof.position.set(0, 2.22, 1.15);
  cabRoof.castShadow = true;
  boat.add(cabRoof);

  const winGeo = new THREE.BoxGeometry(1.8, 0.38, 1.6);
  const win = new THREE.Mesh(winGeo, windowMat);
  win.position.set(0, 1.72, 1.05);
  boat.add(win);

  // Smokestack & Foredeck Hatch
  const stackGeo = new THREE.CylinderGeometry(0.11, 0.13, 0.55, 8);
  const stack = new THREE.Mesh(stackGeo, ropeMat);
  stack.position.set(0.35, 2.52, 1.65);
  stack.castShadow = true;
  boat.add(stack);

  const hatchGeo = new THREE.BoxGeometry(1.15, 0.28, 1.35);
  const hatch = new THREE.Mesh(hatchGeo, trimMat);
  hatch.position.set(0, 0.98, -1.25);
  hatch.castShadow = true;
  boat.add(hatch);

  // Wooden Mast, Cross Spar, Stay Wire, & Indonesian Pennant
  const mastGeo = new THREE.CylinderGeometry(0.06, 0.09, 3.2, 8);
  const mast = new THREE.Mesh(mastGeo, mastMat);
  mast.position.set(0, 2.45, -0.35);
  mast.castShadow = true;
  boat.add(mast);

  const sparGeo = new THREE.CylinderGeometry(0.035, 0.035, 1.35, 6);
  sparGeo.rotateZ(Math.PI / 2);
  const spar = new THREE.Mesh(sparGeo, mastMat);
  spar.position.set(0, 3.35, -0.35);
  boat.add(spar);

  const stayGeo = new THREE.CylinderGeometry(0.018, 0.018, 3.45, 5);
  const stay = new THREE.Mesh(stayGeo, ropeMat);
  stay.position.set(0, 2.45, -1.85);
  stay.rotation.x = 0.72;
  boat.add(stay);

  const flagTopGeo = new THREE.BoxGeometry(0.04, 0.22, 0.65);
  const flagTop = new THREE.Mesh(flagTopGeo, flagRedMat);
  flagTop.position.set(0, 3.92, -0.02);
  boat.add(flagTop);

  const flagBot = new THREE.Mesh(flagTopGeo, flagWhiteMat);
  flagBot.position.set(0, 3.7, -0.02);
  boat.add(flagBot);

  reg.disposables.geometries.push(
    lowerHullGeo,
    hullGeo,
    deckGeo,
    rimGeo,
    cabGeo,
    cabRoofGeo,
    winGeo,
    stackGeo,
    hatchGeo,
    mastGeo,
    sparGeo,
    stayGeo,
    flagTopGeo,
  );
  return boat;
}
