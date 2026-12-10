import * as THREE from "three";
import type { ThemeReactiveMaterials } from "./isometricHelpers";

export interface OceanShaderEffectsHandle {
  setTime: (elapsed: number) => void;
  setNightAmount: (nightAmt: number) => void;
}

export interface WaterReflectionPatchHandle {
  mesh: THREE.Mesh;
  update: (elapsed: number, nightAmt: number) => void;
}

/**
 * Enhances the ocean MeshStandardMaterial with GPU-driven 3D undulating waves,
 * dynamic wave-crest normals, subtle daytime crest sheen, and elongated
 * silver-blue moonlight shimmer across the ripples at night (zero CPU vertex loop).
 */
export function applyOceanWaveAndMoonShader(
  oceanMat: THREE.MeshStandardMaterial,
  initialNightAmt: number,
): OceanShaderEffectsHandle {
  const uniforms = {
    uWaveTime: { value: 0 },
    uNightAmt: { value: initialNightAmt },
  };

  oceanMat.onBeforeCompile = (shader) => {
    shader.uniforms.uWaveTime = uniforms.uWaveTime;
    shader.uniforms.uNightAmt = uniforms.uNightAmt;

    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
uniform float uWaveTime;
varying vec3 vOceanWorldPos;`,
      )
      .replace(
        "#include <beginnormal_vertex>",
        `#include <beginnormal_vertex>
vec4 oceanNormWorld = modelMatrix * vec4(position, 1.0);
float dwx = cos(oceanNormWorld.x * 0.24 + uWaveTime * 1.15) * 0.24 * 0.14
          + cos((oceanNormWorld.x * 0.16 - oceanNormWorld.z * 0.18) + uWaveTime * 0.65) * 0.16 * 0.08;
float dwz = -sin(oceanNormWorld.z * 0.28 - uWaveTime * 0.92) * 0.28 * 0.11
          - cos((oceanNormWorld.x * 0.16 - oceanNormWorld.z * 0.18) + uWaveTime * 0.65) * 0.18 * 0.08;
objectNormal = normalize(vec3(-dwx * 1.9, 1.0, -dwz * 1.9));`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
vec4 oceanPosWorld = modelMatrix * vec4(transformed, 1.0);
float waveY = sin(oceanPosWorld.x * 0.24 + uWaveTime * 1.15) * 0.14
            + cos(oceanPosWorld.z * 0.28 - uWaveTime * 0.92) * 0.11
            + sin((oceanPosWorld.x * 0.16 - oceanPosWorld.z * 0.18) + uWaveTime * 0.65) * 0.08;
transformed.y += waveY;
oceanPosWorld.y += waveY;
vOceanWorldPos = oceanPosWorld.xyz;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
uniform float uWaveTime;
uniform float uNightAmt;
varying vec3 vOceanWorldPos;`,
      )
      .replace(
        "#include <dithering_fragment>",
        `vec3 viewDirW = normalize(cameraPosition - vOceanWorldPos);
vec3 moonDirW = normalize(vec3(-0.34, 0.34, -0.88));
vec3 halfMoon = normalize(moonDirW + viewDirW);
float rippleA = sin(vOceanWorldPos.x * 1.35 + vOceanWorldPos.z * 0.65 + uWaveTime * 1.55);
float rippleB = cos(vOceanWorldPos.x * 0.72 - vOceanWorldPos.z * 1.45 - uWaveTime * 1.2);
vec3 shimmerN = normalize(vec3(rippleA * 0.14, 1.0, rippleB * 0.16));
float moonSpec = pow(max(dot(shimmerN, halfMoon), 0.0), 36.0);
float moonSparkle = pow(max(dot(shimmerN, halfMoon), 0.0), 120.0) * (0.55 + 0.45 * rippleA);
vec3 moonReflection = vec3(0.62, 0.82, 1.0) * (moonSpec * 0.28 + moonSparkle * 0.55) * uNightAmt;
float waveCrest = smoothstep(0.14, 0.29, sin(vOceanWorldPos.x * 0.24 + uWaveTime * 1.15) * 0.14 + cos(vOceanWorldPos.z * 0.28 - uWaveTime * 0.92) * 0.11 + 0.04);
vec3 daySheen = vec3(0.48, 0.78, 0.9) * waveCrest * 0.09 * (1.0 - uNightAmt);
gl_FragColor.rgb += moonReflection + daySheen;
#include <dithering_fragment>`,
      );
  };

  oceanMat.customProgramCacheKey = () => "fishpro-ocean-gpu-waves-v1";
  oceanMat.needsUpdate = true;

  return {
    setTime(elapsed: number) {
      uniforms.uWaveTime.value = elapsed;
    },
    setNightAmount(nightAmt: number) {
      uniforms.uNightAmt.value = nightAmt;
    },
  };
}

/**
 * Generates a single shared soft ripple-streaked light reflection texture
 * used to project warm cabin/dock lamp glows onto the water surface at night.
 */
export function createWaterReflectionTexture(
  reg: ThemeReactiveMaterials,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.clearRect(0, 0, 128, 128);
    // Soft radial core that fades smoothly to 0 at edges (no harsh circle/box edge)
    const radial = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
    radial.addColorStop(0, "rgba(255, 244, 214, 0.88)");
    radial.addColorStop(0.32, "rgba(255, 224, 152, 0.42)");
    radial.addColorStop(0.68, "rgba(251, 191, 36, 0.12)");
    radial.addColorStop(1, "rgba(251, 191, 36, 0)");
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, 128, 128);

    // Subtle horizontal water-ripple streaks across the glow
    ctx.globalCompositeOperation = "destination-in";
    const maskGrad = ctx.createLinearGradient(0, 0, 0, 128);
    maskGrad.addColorStop(0, "rgba(255,255,255,0.0)");
    maskGrad.addColorStop(0.2, "rgba(255,255,255,0.85)");
    maskGrad.addColorStop(0.5, "rgba(255,255,255,1.0)");
    maskGrad.addColorStop(0.8, "rgba(255,255,255,0.75)");
    maskGrad.addColorStop(1, "rgba(255,255,255,0.0)");
    ctx.fillStyle = maskGrad;
    ctx.fillRect(0, 0, 128, 128);

    ctx.globalCompositeOperation = "source-over";
    ctx.strokeStyle = "rgba(255, 252, 235, 0.35)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const y = 32 + i * 12;
      const halfSpan = 34 - Math.abs(i - 2.5) * 7;
      ctx.beginPath();
      ctx.moveTo(64 - halfSpan, y);
      ctx.quadraticCurveTo(64, y + (i % 2 === 0 ? 2.5 : -2.5), 64 + halfSpan, y);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  reg.disposables.textures.push(tex);
  return tex;
}

/**
 * Creates a lightweight additive water-surface light reflection patch
 * (2 triangles, zero PointLight overhead) that shimmers gently at night.
 */
export function createWaterReflectionPatch(
  reg: ThemeReactiveMaterials,
  texture: THREE.CanvasTexture,
  options: {
    color: string;
    width: number;
    depth: number;
    maxOpacity: number;
    phase?: number;
  },
): WaterReflectionPatchHandle {
  const geo = new THREE.PlaneGeometry(options.width, options.depth);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: texture,
    color: options.color,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 2;
  reg.disposables.geometries.push(geo);
  reg.disposables.materials.push(mat);

  const phase = options.phase ?? 0;

  return {
    mesh,
    update(elapsed: number, nightAmt: number) {
      const visible = nightAmt > 0.02;
      mesh.visible = visible;
      if (!visible) return;
      const shimmer = 0.84 + Math.sin(elapsed * 2.1 + phase) * 0.16;
      mat.opacity = nightAmt * options.maxOpacity * shimmer;
      mesh.scale.set(
        1 + Math.sin(elapsed * 1.4 + phase) * 0.05,
        1,
        1 + Math.cos(elapsed * 1.8 + phase) * 0.07,
      );
    },
  };
}
