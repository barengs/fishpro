import * as THREE from "three";
import { animateDockWorkers, buildDockCratesAndWorkers } from "./harborDockCrew";
import { buildHarborPierAndScale } from "./harborPierBuilder";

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
  tempGeos.push(dockGeo);
  tempMats.push(dockMat);

  const { scaleScreenMesh, screenGeo, screenMat, screenTex } = buildHarborPierAndScale(
    dockAnchor,
    tempGeos,
    tempMats,
  );
  const crew = buildDockCratesAndWorkers(dockAnchor, tempGeos, tempMats);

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

      animateDockWorkers(elapsed, crew);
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
      crew.fishMeshes.forEach(({ mesh, fallbackTail }) => {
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
