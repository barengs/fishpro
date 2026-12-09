import * as THREE from "three";
import type { ThemeReactiveMaterials } from "./isometricHelpers";

function createToonGradientMap(): THREE.DataTexture {
  // 4-band crisp anime cel-shading ramp
  const bands = new Uint8Array([
    105, 105, 105, 255,
    170, 170, 170, 255,
    225, 225, 225, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(bands, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Converts a diorama hierarchy into an anime/manga cel-shaded style with
 * quantized toon lighting bands and crisp dark-ink architectural edge outlines.
 */
export function applyAnimeCelStyle(
  roots: THREE.Object3D[],
  reg: ThemeReactiveMaterials,
): void {
  const gradientMap = createToonGradientMap();
  reg.disposables.textures.push(gradientMap);

  const inkMat = new THREE.LineBasicMaterial({
    color: 0x182229,
    transparent: true,
    opacity: 0.82,
  });
  reg.disposables.materials.push(inkMat);

  const skipMaterials = new Set<THREE.Material>([
    reg.oceanMat,
    ...reg.windowMats,
    ...reg.lampBulbMats,
    ...reg.skylightMats,
    ...reg.headlightMats,
    ...reg.labelPlanes.map((l) => l.mesh.material as THREE.Material),
  ]);

  const materialMap = new Map<THREE.Material, THREE.MeshToonMaterial>();

  const toToon = (mat: THREE.Material): THREE.Material => {
    if (skipMaterials.has(mat)) return mat;
    if (!(mat instanceof THREE.MeshStandardMaterial)) return mat;
    if (mat.transparent || mat.emissiveIntensity > 0.25) return mat;

    const existing = materialMap.get(mat);
    if (existing) return existing;

    const toon = new THREE.MeshToonMaterial({
      color: mat.color.clone(),
      map: mat.map,
      gradientMap,
      side: mat.side,
    });
    materialMap.set(mat, toon);
    reg.disposables.materials.push(toon);

    // Keep theme-reactive arrays pointing to the new toon material
    const swapInArray = (arr: THREE.MeshStandardMaterial[]) => {
      const idx = arr.indexOf(mat);
      if (idx !== -1) {
        arr[idx] = toon as unknown as THREE.MeshStandardMaterial;
      }
    };
    swapInArray(reg.concreteMats);
    swapInArray(reg.whiteWallMats);
    swapInArray(reg.roadMats);
    swapInArray(reg.pylonMats);

    return toon;
  };

  for (const root of roots) {
    const meshes: THREE.Mesh[] = [];
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        meshes.push(obj as THREE.Mesh);
      }
    });

    for (const mesh of meshes) {
      // 1. Convert solid PBR materials to cel-shaded toon materials
      if (Array.isArray(mesh.material)) {
        mesh.material = mesh.material.map(toToon);
      } else if (mesh.material) {
        mesh.material = toToon(mesh.material);
      }

      // 2. Add crisp dark-ink border outlines on structural/architectural edges
      const matList = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const isTransparentOrDecal = matList.some(
        (m) => m instanceof THREE.MeshBasicMaterial || (m && m.transparent),
      );
      if (isTransparentOrDecal || !mesh.geometry) continue;

      // Skip tiny spheres/eyes/ropes that clutter with edge lines
      if (mesh.geometry instanceof THREE.SphereGeometry) continue;
      if (
        mesh.geometry instanceof THREE.CylinderGeometry &&
        mesh.scale.x < 0.03
      ) {
        continue;
      }

      const edgesGeo = new THREE.EdgesGeometry(mesh.geometry, 18);
      if (edgesGeo.attributes.position && edgesGeo.attributes.position.count > 0) {
        reg.disposables.geometries.push(edgesGeo);
        const lines = new THREE.LineSegments(edgesGeo, inkMat);
        lines.raycast = () => {};
        mesh.add(lines);
      } else {
        edgesGeo.dispose();
      }
    }
  }
}
