import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { OceanSceneController } from "./createOceanScene";
import type { HarborAndScaleHandle } from "./harborAndScale";
import type { FishSchoolHandle } from "./fishSchool";

export interface LoadedAssetsHandle {
  dispose: () => void;
}

function disposeObject3D(obj: THREE.Object3D) {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.geometry?.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        if (!m) return;
        const std = m as THREE.MeshStandardMaterial;
        std.map?.dispose();
        std.normalMap?.dispose();
        std.roughnessMap?.dispose();
        std.metalnessMap?.dispose();
        std.emissiveMap?.dispose();
        m.dispose();
      });
    }
  });
}

export function loadRealisticAssets(
  controller: OceanSceneController,
  harbor: HarborAndScaleHandle,
  fishSchool: FishSchoolHandle,
): LoadedAssetsHandle {
  let disposed = false;
  const cleanupObjects: THREE.Object3D[] = [];
  const cleanupGeos: THREE.BufferGeometry[] = [];
  const cleanupMats: THREE.Material[] = [];

  const gltfLoader = new GLTFLoader();
  const hdrLoader = new HDRLoader();
  const texLoader = new THREE.TextureLoader();

  const run = async () => {
    await MeshoptDecoder.ready;
    if (disposed) return;
    gltfLoader.setMeshoptDecoder(MeshoptDecoder);

    // 1. Clear coastal maritime HDR environment map for realistic PBR reflections
    hdrLoader
      .loadAsync("/textures/ocean_day_sky.hdr")
      .then((hdrTex) => {
        if (disposed) {
          hdrTex.dispose();
          return;
        }
        hdrTex.mapping = THREE.EquirectangularReflectionMapping;
        controller.setEnvironmentTexture(hdrTex);
        hdrTex.dispose();
      })
      .catch(() => {
        // Keep procedural PMREM fallback if HDR fails
      });

    // 2. Sandy seabed PBR maps
    Promise.all([
      texLoader.loadAsync("/textures/sand_albedo.webp"),
      texLoader.loadAsync("/textures/sand_normal.webp"),
      texLoader.loadAsync("/textures/sand_roughness.webp"),
    ])
      .then(([albedo, normal, roughness]) => {
        if (disposed) {
          albedo.dispose();
          normal.dispose();
          roughness.dispose();
          return;
        }
        controller.waterAndSeabed.setSandTextures(albedo, normal, roughness);
        controller.renderOnce();
      })
      .catch(() => {
        // Keep procedural sand maps if external textures fail
      });

    // 3. Realistic Fishing Ship (.glb)
    gltfLoader
      .loadAsync("/models/ship.glb")
      .then((gltf) => {
        if (disposed) {
          disposeObject3D(gltf.scene);
          return;
        }
        cleanupObjects.push(gltf.scene);
        harbor.setShipModel(gltf.scene);
        controller.renderOnce();
      })
      .catch(() => {
        // Keep Stage 2 placeholder if load fails
      });

    // 4. Realistic Harbor Dock & Digital IoT Scale (.glb)
    gltfLoader
      .loadAsync("/models/dock_scale.glb")
      .then((gltf) => {
        if (disposed) {
          disposeObject3D(gltf.scene);
          return;
        }
        cleanupObjects.push(gltf.scene);
        harbor.setDockModel(gltf.scene);
        controller.renderOnce();
      })
      .catch(() => {
        // Keep Stage 2 placeholder if load fails
      });

    // 5. Realistic Pelagic Fish (.glb) -> InstancedMesh
    gltfLoader
      .loadAsync("/models/fish.glb")
      .then((gltf) => {
        if (disposed) {
          disposeObject3D(gltf.scene);
          return;
        }

        const geos: THREE.BufferGeometry[] = [];
        const mats: THREE.Material[] = [];

        gltf.scene.updateMatrixWorld(true);
        gltf.scene.traverse((child) => {
          const m = child as THREE.Mesh;
          if (m.isMesh && m.geometry) {
            const g = m.geometry.clone();
            g.applyMatrix4(m.matrixWorld);
            geos.push(g);
            if (Array.isArray(m.material)) {
              mats.push(...m.material);
            } else if (m.material) {
              mats.push(m.material);
            }
          }
        });

        if (geos.length > 0 && mats.length > 0) {
          // Dequantize & normalize attributes to Float32Array so mergeGeometries succeeds cleanly
          const normalizedGeos = geos.map((g) => {
            const nonIdx = g.index ? g.toNonIndexed() : g.clone();
            if (!nonIdx.getAttribute("normal")) {
              nonIdx.computeVertexNormals();
            }

            const posAttr = nonIdx.getAttribute("position");
            const normAttr = nonIdx.getAttribute("normal");
            const uvAttr = nonIdx.getAttribute("uv");
            const count = posAttr.count;

            const posArr = new Float32Array(count * 3);
            const normArr = new Float32Array(count * 3);
            const uvArr = new Float32Array(count * 2);

            for (let i = 0; i < count; i++) {
              posArr[i * 3] = posAttr.getX(i);
              posArr[i * 3 + 1] = posAttr.getY(i);
              posArr[i * 3 + 2] = posAttr.getZ(i);

              normArr[i * 3] = normAttr.getX(i);
              normArr[i * 3 + 1] = normAttr.getY(i);
              normArr[i * 3 + 2] = normAttr.getZ(i);

              if (uvAttr) {
                uvArr[i * 2] = uvAttr.getX(i);
                uvArr[i * 2 + 1] = uvAttr.getY(i);
              }
            }

            nonIdx.dispose();
            const clean = new THREE.BufferGeometry();
            clean.setAttribute("position", new THREE.BufferAttribute(posArr, 3));
            clean.setAttribute("normal", new THREE.BufferAttribute(normArr, 3));
            clean.setAttribute("uv", new THREE.BufferAttribute(uvArr, 2));
            return clean;
          });
          geos.forEach((g) => g.dispose());

          const merged =
            normalizedGeos.length === 1
              ? normalizedGeos[0]
              : mergeGeometries(normalizedGeos, true);
          if (normalizedGeos.length > 1) {
            normalizedGeos.forEach((g) => g.dispose());
          }
          if (merged) {
            cleanupGeos.push(merged);
            cleanupMats.push(...mats);
            const fishMat = mats.length === 1 ? mats[0] : mats;
            fishSchool.setGeometryAndMaterial(merged, fishMat);
            harbor.setWeighedFishGeometry(merged, fishMat);
            controller.renderOnce();
          }
        }
      })
      .catch(() => {
        // Keep Stage 2 fish prototype if load fails
      });
  };

  void run();

  return {
    dispose() {
      disposed = true;
      cleanupObjects.forEach(disposeObject3D);
      cleanupGeos.forEach((g) => g.dispose());
      cleanupMats.forEach((m) => {
        const std = m as THREE.MeshStandardMaterial;
        std.map?.dispose();
        std.normalMap?.dispose();
        m.dispose();
      });
    },
  };
}
