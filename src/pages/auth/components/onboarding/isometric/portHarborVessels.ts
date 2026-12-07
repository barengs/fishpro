import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  buildStylizedFish,
  createHullShape,
  type ThemeReactiveMaterials,
} from "./isometricHelpers";

export function buildMooredVessel(
  reg: ThemeReactiveMaterials,
  hullMat: THREE.Material,
  whiteMat: THREE.Material,
  windowMat: THREE.Material,
  crateMat: THREE.Material,
  length: number,
  beam: number,
): THREE.Group {
  const ship = new THREE.Group();

  const hullGeo = new THREE.ExtrudeGeometry(createHullShape(length, beam), {
    depth: 0.85,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.12,
    bevelSegments: 4,
    curveSegments: 16,
  });
  hullGeo.rotateX(-Math.PI / 2);
  const hull = new THREE.Mesh(hullGeo, hullMat);
  hull.position.y = -0.15;
  hull.castShadow = true;
  hull.receiveShadow = true;
  ship.add(hull);

  const rimGeo = new THREE.ExtrudeGeometry(createHullShape(length * 0.96, beam * 0.93), {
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
  ship.add(rim);

  const cabGeo = new RoundedBoxGeometry(beam * 0.56, 1.45, length * 0.22, 4, 0.22);
  const cab = new THREE.Mesh(cabGeo, whiteMat);
  cab.position.set(0, 1.52, length * 0.18);
  cab.castShadow = true;
  ship.add(cab);

  const winGeo = new RoundedBoxGeometry(beam * 0.58, 0.28, length * 0.23, 3, 0.14);
  const win = new THREE.Mesh(winGeo, windowMat);
  win.position.set(0, 1.78, length * 0.18);
  ship.add(win);

  const crateGeo = new RoundedBoxGeometry(0.58, 0.36, 0.44, 3, 0.07);
  const c1 = new THREE.Mesh(crateGeo, crateMat);
  c1.position.set(0.2, 1.04, -length * 0.18);
  c1.castShadow = true;
  ship.add(c1);

  reg.disposables.geometries.push(hullGeo, rimGeo, cabGeo, winGeo, crateGeo);
  return ship;
}

export function buildFishCrate(
  reg: ThemeReactiveMaterials,
  trayMat: THREE.Material,
  fishMat: THREE.Material,
  finMat: THREE.Material,
  fishScale = 1.0,
): THREE.Group {
  const group = new THREE.Group();

  // Low shallow open unloading tray so fishes inside are unmistakably visible from above
  const tubGeo = new RoundedBoxGeometry(0.68, 0.14, 0.5, 3, 0.04);
  const tub = new THREE.Mesh(tubGeo, trayMat);
  tub.position.y = 0.07;
  tub.castShadow = true;
  tub.receiveShadow = true;
  group.add(tub);

  const f1 = buildStylizedFish(reg, fishMat, finMat);
  f1.scale.setScalar(1.12 * fishScale);
  f1.position.set(0.02, 0.21, -0.09);
  f1.rotation.set(-Math.PI * 0.36, 0.14, 0.05);
  group.add(f1);

  const f2 = buildStylizedFish(reg, fishMat, finMat);
  f2.scale.setScalar(0.98 * fishScale);
  f2.position.set(-0.03, 0.22, 0.1);
  f2.rotation.set(-Math.PI * 0.36, -0.22, -0.08);
  group.add(f2);

  reg.disposables.geometries.push(tubGeo);
  return group;
}
