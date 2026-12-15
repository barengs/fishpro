import * as THREE from "three";
import type { ThemeReactiveMaterials } from "./isometricHelpers";

const cachedGrainTex = new WeakMap<ThemeReactiveMaterials, THREE.Texture>();

function getSurfaceGrainTexture(reg: ThemeReactiveMaterials): THREE.Texture {
  const existing = cachedGrainTex.get(reg);
  if (existing) return existing;

  const tex = new THREE.TextureLoader().load("/textures/realistic_metal.jpg");
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = 4;
  reg.disposables.textures.push(tex);
  cachedGrainTex.set(reg, tex);
  return tex;
}

/**
 * Enhances procedural diorama geometry with physically grounded PBR materials:
 * micro-surface roughness/bump grain on painted hulls, concrete, and stainless metal,
 * crisp sky/HDRI environment reflections, and true soft shadows without cartoon edges.
 */
export function applyRealisticPbrStyle(
  roots: THREE.Object3D[],
  reg: ThemeReactiveMaterials,
): void {
  const grainTex = getSurfaceGrainTexture(reg);
  const skipMaterials = new Set<THREE.Material>([
    reg.oceanMat,
    ...reg.windowMats,
    ...reg.lampBulbMats,
    ...reg.skylightMats,
    ...reg.headlightMats,
    ...reg.labelPlanes.map((l) => l.mesh.material as THREE.Material),
  ]);

  const enhancedMats = new Set<THREE.Material>();

  for (const root of roots) {
    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;

      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        if (!mat || enhancedMats.has(mat) || skipMaterials.has(mat)) continue;
        if (!(mat instanceof THREE.MeshStandardMaterial)) continue;

        enhancedMats.add(mat);

        // Preserve existing maps (concrete grid, text plaques, hull numbers, flag)
        if (!mat.map && !mat.bumpMap && !mat.transparent) {
          mat.bumpMap = grainTex;
          mat.bumpScale = mat.metalness > 0.25 ? 0.012 : 0.018;
        }

        if (mat.metalness > 0.3) {
          mat.roughness = Math.min(mat.roughness, 0.36);
          mat.envMapIntensity = 1.35;
        } else if (mat.roughness < 0.72) {
          // Painted hull / marine enamel finish catches crisp HDR sky sheen
          mat.envMapIntensity = 1.05;
        } else {
          mat.envMapIntensity = 0.82;
        }
        mat.needsUpdate = true;
      }

      if (!mesh.material || Array.isArray(mesh.material)) return;
      const mat = mesh.material as THREE.Material;
      if (!mat.transparent && !(mat instanceof THREE.MeshBasicMaterial)) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
  }
}
