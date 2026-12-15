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

function injectCoastalWeathering(mat: THREE.MeshStandardMaterial): void {
  if (mat.userData.coastalWeatheringApplied) return;
  mat.userData.coastalWeatheringApplied = true;
  mat.customProgramCacheKey = () => "fishpro-coastal-pbr-v1";
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vPbrWorldPos;",
      )
      .replace(
        "#include <project_vertex>",
        "#include <project_vertex>\nvPbrWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;",
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec3 vPbrWorldPos;
float pbrHash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float pbrNoise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(pbrHash21(i), pbrHash21(i + vec2(1.0, 0.0)), f.x),
    mix(pbrHash21(i + vec2(0.0, 1.0)), pbrHash21(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
float pbrMacro = pbrNoise2(vPbrWorldPos.xz * 0.42 + vPbrWorldPos.y * 0.35);
float pbrMicro = pbrNoise2(vPbrWorldPos.xz * 2.8 - vPbrWorldPos.y * 1.9);
float pbrPatina = 0.86 + (pbrMacro * 0.16 + pbrMicro * 0.12);
float pbrTideNoise = (pbrMacro - 0.5) * 0.22;
float pbrWet = 1.0 - smoothstep(0.05, 0.72, vPbrWorldPos.y + pbrTideNoise);
diffuseColor.rgb *= pbrPatina;
diffuseColor.rgb *= mix(1.0, 0.44, pbrWet);`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
float pbrWetRough = 1.0 - smoothstep(0.05, 0.68, vPbrWorldPos.y);
roughnessFactor *= mix(1.0, 0.36, pbrWetRough);`,
      );
  };
}

/**
 * Enhances procedural diorama geometry with physically grounded PBR materials:
 * micro-surface roughness/bump grain on painted hulls, concrete, and stainless metal,
 * tidal waterline wet darkening/sheen, HDRI sky reflections, and crisp soft shadows.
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

        const isSignage = !!mat.map && mat.map.repeat.x <= 1.05 && !mat.bumpMap;
        if (!mat.transparent && !mat.emissiveMap && mat.emissiveIntensity <= 0.05 && !isSignage) {
          injectCoastalWeathering(mat);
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
