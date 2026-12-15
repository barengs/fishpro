import * as THREE from "three";
import type { ThemeReactiveMaterials } from "./isometricHelpers";

export interface OceanShaderEffectsHandle {
  setTime: (elapsed: number) => void;
  setNightAmount: (nightAmt: number) => void;
}

export interface RealisticOceanSystemHandle {
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  tileStep: number;
  setTime: (elapsed: number) => void;
  setNightAmount: (nightAmt: number) => void;
  setLightingDirections: (sunDir: THREE.Vector3, moonDir: THREE.Vector3) => void;
  setShipState: (x: number, z: number, headingRad: number, speed: number) => void;
}

export interface WaterReflectionPatchHandle {
  mesh: THREE.Mesh;
  update: (elapsed: number, nightAmt: number) => void;
}

const OCEAN_VERTEX_SHADER = /* glsl */ `
uniform float uTime;
uniform vec2 uShipPos;
uniform vec2 uShipDir;
uniform float uShipSpeed;

varying vec3 vWorldPos;
varying vec3 vWaveNormal;
varying float vCrest;
varying float vHarborDamp;

float harborDampAt(vec2 p) {
  float dH = length(p - vec2(28.0, -52.0));
  float dR = length(p - vec2(34.0, 12.0));
  float dL = length(p - vec2(-8.0, -54.0));
  float cH = 0.20 + 0.80 * smoothstep(14.0, 30.0, dH);
  float cR = 0.22 + 0.78 * smoothstep(10.0, 22.0, dR);
  float cL = 0.28 + 0.72 * smoothstep(10.0, 22.0, dL);
  return min(cH, min(cR, cL));
}

void main() {
  vec4 worldBase = modelMatrix * vec4(position, 1.0);
  vec2 p = worldBase.xz;
  float damp = harborDampAt(p);
  float distCam = length(cameraPosition.xz - p);
  float farAtten = 1.0 - smoothstep(95.0, 230.0, distCam);
  float effDamp = damp * farAtten;

  // 4 layered directional swells synchronized with CPU sampleOceanWaveHeight
  float a1 = p.x * 0.21 + p.y * 0.12 + uTime * 1.18;
  float a2 = p.x * 0.14 - p.y * 0.26 + uTime * 0.88;
  float a3 = p.x * 0.44 + p.y * 0.34 - uTime * 1.65;
  float a4 = p.x * 0.31 - p.y * 0.49 + uTime * 1.38;

  float h1 = sin(a1) * 0.24;
  float h2 = cos(a2) * 0.16;
  float h3 = sin(a3) * 0.075;
  float h4 = cos(a4) * 0.055;

  float y = (h1 + h2 + h3 + h4) * effDamp;

  // Subtle horizontal Lagrangian chop to sharpen swells realistically
  float dxChop = (cos(a1) * -0.14 - sin(a3) * 0.045) * effDamp;
  float dzChop = (-sin(a2) * 0.11 - cos(a4) * 0.04) * effDamp;

  // Subtle bow & stern Kelvin displacement around Hero vessel
  vec2 rel = p - uShipPos;
  vec2 shipSide = vec2(-uShipDir.y, uShipDir.x);
  float along = dot(rel, uShipDir);
  float across = dot(rel, shipSide);
  float bowWave = exp(-pow((along - 3.6) * 0.45, 2.0) - pow((abs(across) - 1.3) * 0.9, 2.0));
  y += bowWave * (0.09 + 0.16 * uShipSpeed);

  // Analytical wave slope for rich curved lighting normals
  float dhdx = (
    cos(a1) * 0.21 * 0.24 -
    sin(a2) * 0.14 * 0.16 +
    cos(a3) * 0.44 * 0.075 -
    sin(a4) * 0.31 * 0.055
  ) * effDamp;
  float dhdz = (
    cos(a1) * 0.12 * 0.24 +
    sin(a2) * 0.26 * 0.16 +
    cos(a3) * 0.34 * 0.075 +
    sin(a4) * 0.49 * 0.055
  ) * effDamp;

  vec3 displaced = vec3(p.x + dxChop, worldBase.y + y, p.y + dzChop);
  vWorldPos = displaced;
  vWaveNormal = normalize(vec3(-dhdx * 1.35, 1.0, -dhdz * 1.35));
  vCrest = smoothstep(0.14, 0.42, (h1 + h2 + h3 * 0.7) * damp);
  vHarborDamp = damp;

  gl_Position = projectionMatrix * viewMatrix * vec4(displaced, 1.0);
}
`;

const OCEAN_FRAGMENT_SHADER = /* glsl */ `
uniform sampler2D uSkyTex;
uniform sampler2D uFoamTex;
uniform float uTime;
uniform float uNightAmt;
uniform float uTwilightAmt;
uniform vec3 uSunDir;
uniform vec3 uMoonDir;
uniform vec2 uShipPos;
uniform vec2 uShipDir;
uniform float uShipSpeed;

varying vec3 vWorldPos;
varying vec3 vWaveNormal;
varying float vCrest;
varying float vHarborDamp;

float sat(float x) {
  return clamp(x, 0.0, 1.0);
}

float fifth(float x) {
  float x2 = x * x;
  return x2 * x2 * x;
}

float glint(vec3 ray, vec3 dir, float sharpness) {
  vec3 d = ray - dir;
  return exp(-dot(d, d) * sharpness);
}

vec3 sampleSkyReflection(vec3 refl, float nightAmt, float twilightAmt) {
  vec3 r = normalize(vec3(refl.x, max(0.015, refl.y), refl.z));
  float t = max(0.0, r.y);
  float az = atan(r.x, -r.z);
  float u = fract(0.68 + (az + 0.18) * 0.15915494 + 0.11 * sin(az));
  float lift = min(0.95, 2.25 * t / (1.0 + 1.35 * t));
  vec2 uv = vec2(u * 0.92 + 0.04, 0.02 + lift * 0.95);
  vec3 clouds = texture2D(uSkyTex, uv).rgb;
  float puff = smoothstep(0.24, 0.82, clouds.g) * smoothstep(0.02, 0.28, t);

  vec3 dayZenith = vec3(0.032, 0.165, 0.420);
  vec3 dayHorizon = vec3(0.420, 0.680, 0.810);
  vec3 dayRefl = mix(dayHorizon, dayZenith, smoothstep(0.0, 0.58, t));
  vec3 dayCloud = mix(vec3(0.68, 0.80, 0.90), vec3(1.12, 1.10, 1.04), smoothstep(0.2, 0.85, clouds.r));
  dayRefl = mix(dayRefl, dayCloud, puff * 0.58);
  dayRefl += vec3(0.45, 0.42, 0.32) * glint(r, uSunDir, 18.0);

  vec3 duskRefl = mix(vec3(0.62, 0.28, 0.18), vec3(0.05, 0.06, 0.18), smoothstep(0.0, 0.45, t));

  vec3 nightZenith = vec3(0.0025, 0.007, 0.022);
  vec3 nightHorizon = vec3(0.011, 0.028, 0.068);
  vec3 nightRefl = mix(nightHorizon, nightZenith, smoothstep(0.0, 0.52, t));
  vec3 nightCloud = vec3(0.02, 0.04, 0.08) + vec3(0.08, 0.12, 0.22) * glint(r, uMoonDir, 16.0);
  nightRefl = mix(nightRefl, nightCloud, puff * 0.48);
  nightRefl += vec3(0.14, 0.24, 0.42) * glint(r, uMoonDir, 24.0);

  vec3 combined = mix(dayRefl, nightRefl, nightAmt);
  return mix(combined, duskRefl, twilightAmt * 0.58);
}

float pointLampWaterGlow(vec2 wp, vec2 lampXZ, vec3 norm, vec3 eye, float radius) {
  vec2 delta = lampXZ - wp;
  float dist2 = dot(delta, delta);
  if (dist2 > radius * radius * 9.0) return 0.0;
  float falloff = exp(-dist2 / (radius * radius));
  vec3 lightDir = normalize(vec3(delta.x, 1.9, delta.y));
  vec3 halfVec = normalize(eye + lightDir);
  float ndh = sat(dot(norm, halfVec));
  float spec = pow(ndh, 58.0) * 1.85 + pow(ndh, 14.0) * 0.24;
  return falloff * (0.12 + spec);
}

void main() {
  vec3 toEye = cameraPosition - vWorldPos;
  float dist = length(toEye);
  vec3 eye = toEye / max(0.001, dist);

  // Dual-layer animated capillary normal perturbation using lacy foam texture gradients + harmonic wavelets
  vec2 p = vWorldPos.xz;
  vec2 uvA = p * 0.115 + vec2(uTime * 0.032, -uTime * 0.021);
  vec2 uvB = p * 0.265 + vec2(-uTime * 0.024, uTime * 0.037);
  float texA = texture2D(uFoamTex, uvA).r;
  float texB = texture2D(uFoamTex, uvB).g;
  float rippleSin = sin(p.x * 1.45 + p.y * 0.85 + uTime * 1.8) * cos(p.x * 0.9 - p.y * 1.65 - uTime * 1.45);

  float detailFade = 1.0 - smoothstep(28.0, 145.0, dist);
  vec2 microSlope = vec2(
    (texA - 0.46) * 0.18 + (texB - 0.46) * 0.14 + rippleSin * 0.075,
    (texB - 0.46) * 0.18 - (texA - 0.46) * 0.12 - cos(p.x * 1.2 + p.y * 1.3 - uTime * 1.55) * 0.075
  ) * detailFade;

  vec3 normal = normalize(vWaveNormal + vec3(microSlope.x, 0.0, microSlope.y));
  float noV = sat(dot(normal, eye));
  vec3 refl = reflect(-eye, normal);

  // Physically grounded Schlick Fresnel
  float fresnel = 0.026 + 0.92 * fifth(1.0 - noV);

  // Deep water absorption + turquoise subsurface scattering inside backlit wave crests
  float top = smoothstep(-0.32, 0.36, vWorldPos.y);
  float sunBacklight = pow(sat(dot(-eye, normalize(uSunDir + vec3(0.0, -0.18, 0.0)))), 3.6);

  vec3 deepDay = vec3(0.006, 0.052, 0.095);
  vec3 midDay = vec3(0.012, 0.118, 0.175);
  vec3 sssDay = vec3(0.015, 0.305, 0.335);
  vec3 dayBody = mix(deepDay, midDay, top);
  dayBody += sssDay * (vCrest * 0.42 + top * 0.14) * (0.45 + 1.15 * sunBacklight) * (0.4 + 0.6 * vHarborDamp);

  vec3 deepNight = vec3(0.0015, 0.007, 0.019);
  vec3 midNight = vec3(0.004, 0.017, 0.038);
  vec3 nightBody = mix(deepNight, midNight, top) + vec3(0.005, 0.042, 0.068) * vCrest * 0.45;

  vec3 waterBody = mix(dayBody, nightBody, uNightAmt);
  vec3 skyRefl = sampleSkyReflection(refl, uNightAmt, uTwilightAmt);

  vec3 color = mix(waterBody, skyRefl, fresnel);

  // Solar (day) & Lunar (night) shimmering glitter path across ripples
  float sunGlintBroad = glint(refl, uSunDir, 42.0);
  float sunGlintSharp = glint(refl, uSunDir, 420.0);
  float sunSparkle = glint(refl, uSunDir, 1350.0);
  vec3 dayGlints = vec3(1.0, 0.94, 0.80) * (sunGlintBroad * 0.24 + sunGlintSharp * 0.95 + sunSparkle * 2.1);

  float moonGlintBroad = glint(refl, uMoonDir, 36.0);
  float moonGlintSharp = glint(refl, uMoonDir, 280.0);
  vec3 nightGlints = vec3(0.68, 0.84, 1.0) * (moonGlintBroad * 0.22 + moonGlintSharp * 0.88);

  color += mix(dayGlints, nightGlints, uNightAmt) * (0.14 + 0.86 * fresnel);

  // Warm incandescent night pools on water from ship cabin windows & dockside wharf lamps
  if (uNightAmt > 0.01) {
    vec2 sSide = vec2(-uShipDir.y, uShipDir.x);
    vec2 aftCenter = uShipPos - uShipDir * 2.1;
    vec2 portLamp = aftCenter + sSide * 1.75;
    vec2 stbdLamp = aftCenter - sSide * 1.75;
    float shipGlow =
      pointLampWaterGlow(p, portLamp, normal, eye, 3.2) +
      pointLampWaterGlow(p, stbdLamp, normal, eye, 3.2);

    float harborLamps =
      pointLampWaterGlow(p, vec2(26.4, -46.6), normal, eye, 3.6) +
      pointLampWaterGlow(p, vec2(32.4, -48.1), normal, eye, 3.4) +
      pointLampWaterGlow(p, vec2(34.4, 16.6), normal, eye, 3.2) +
      pointLampWaterGlow(p, vec2(-7.4, -48.8), normal, eye, 3.8);
    float iotGlow = pointLampWaterGlow(p, vec2(29.2, -47.6), normal, eye, 2.6);

    color += vec3(1.0, 0.52, 0.14) * (shipGlow * 0.44 + harborLamps * 0.28) * uNightAmt;
    color += vec3(0.22, 0.74, 0.98) * (iotGlow * 0.22) * uNightAmt;
  }

  // Lacy foam lacework (ship bow/hull wake + open-ocean whitecaps + shoreline contact foam)
  vec2 foamUv1 = p * 0.092 + vec2(uTime * 0.025, -uTime * 0.018) + microSlope * 0.45;
  vec2 foamUv2 = vec2(p.y, -p.x) * 0.165 - vec2(uTime * 0.019, uTime * 0.022);
  float lace = texture2D(uFoamTex, foamUv1).r;
  float fineFoam = texture2D(uFoamTex, foamUv2).g;
  float foamTex = sat(lace * 0.72 + fineFoam * 0.46 - 0.14);

  // Hero vessel hull waterline & stern V-wake in boat local space
  vec2 rel = p - uShipPos;
  vec2 shipSide = vec2(-uShipDir.y, uShipDir.x);
  float along = dot(rel, uShipDir);
  float across = dot(rel, shipSide);

  float hullProfile = 1.74 * (1.0 - smoothstep(1.0, 5.6, abs(along)));
  float hullEdgeDist = abs(abs(across) - hullProfile);
  float hullCollar = exp(-pow(hullEdgeDist * 2.1, 2.0)) * (1.0 - smoothstep(4.6, 5.8, abs(along)));

  // Trailing wake behind the stern (-along)
  float sternDist = max(0.0, -along - 4.6);
  float wakeWidth = 1.25 + sternDist * 0.25;
  float inWake = step(along, -4.3) * exp(-sternDist * 0.11) * exp(-pow(across / wakeWidth, 2.0));
  float vArms = step(along, -3.2) * exp(-sternDist * 0.095) * exp(-pow((abs(across) - (1.1 + sternDist * 0.29)) * 1.45, 2.0));
  float wakeMask = sat(hullCollar * 0.72 + (inWake * 0.92 + vArms * 0.65) * (0.28 + 0.72 * uShipSpeed));

  // Soft whitecaps on open sea swells
  float whitecap = smoothstep(0.56, 0.95, vCrest) * vHarborDamp * 0.48;

  // Subtle shoreline waterline foam near concrete harbor piers & lighthouse base
  float dHarborEdge = abs(length(p - vec2(28.0, -52.0)) - 13.8);
  float dLighthouseEdge = abs(length(p - vec2(-8.0, -54.0)) - 7.8);
  float shoreLine = exp(-dHarborEdge * dHarborEdge * 0.35) * 0.28 + exp(-dLighthouseEdge * dLighthouseEdge * 0.42) * 0.34;

  float totalFoam = sat(max(wakeMask * foamTex * 1.35, max(whitecap * foamTex, shoreLine * foamTex)));
  vec3 foamLitDay = vec3(0.86, 0.93, 0.96);
  vec3 foamLitNight = vec3(0.22, 0.32, 0.46);
  vec3 foamColor = mix(foamLitDay, foamLitNight, uNightAmt);
  color = mix(color, foamColor, totalFoam * 0.86);

  // Seamless atmospheric horizon mist matching SKY_FRAGMENT_SHADER horizonMist
  vec3 mistDay = vec3(0.405, 0.675, 0.805);
  vec3 mistDusk = vec3(0.56, 0.31, 0.24);
  vec3 mistNight = vec3(0.012, 0.030, 0.070);
  vec3 horizonMist = mix(mix(mistDay, mistNight, uNightAmt), mistDusk, uTwilightAmt * 0.65);

  float hazeFactor = 1.0 - exp(-max(0.0, dist - 28.0) * 0.0115);
  color = mix(color, horizonMist, sat(hazeFactor));

  gl_FragColor = vec4(color, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

function createAdaptiveOceanGeometry(isMobile: boolean): THREE.BufferGeometry {
  const segs = isMobile ? 88 : 128;
  const count = (segs + 1) * (segs + 1);
  const positions = new Float32Array(count * 3);
  const indices: number[] = [];

  // Smooth non-linear spacing: ~0.40m around origin for crisp hero/port waves, stretching out to ±280m horizon
  const mapCoord = (u: number) => Math.sign(u) * (Math.abs(u) * 26 + Math.pow(Math.abs(u), 3.2) * 254);

  let ptr = 0;
  for (let iz = 0; iz <= segs; iz++) {
    const vz = (iz / segs) * 2 - 1;
    const pz = mapCoord(vz);
    for (let ix = 0; ix <= segs; ix++) {
      const vx = (ix / segs) * 2 - 1;
      const px = mapCoord(vx);
      positions[ptr++] = px;
      positions[ptr++] = 0;
      positions[ptr++] = pz;
    }
  }

  for (let iz = 0; iz < segs; iz++) {
    for (let ix = 0; ix < segs; ix++) {
      const a = iz * (segs + 1) + ix;
      const b = a + 1;
      const c = a + (segs + 1);
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a Storm Passage-inspired photorealistic ocean surface featuring layered directional swells,
 * Fresnel sky/cloud reflections, crest subsurface scattering, solar/lunar specular glints,
 * hull wake & bow foam, and horizon aerial perspective that matches the sky dome seamlessly.
 */
export function createRealisticOceanSystem(
  reg: ThemeReactiveMaterials,
  isMobile: boolean,
  initialNightAmt: number,
): RealisticOceanSystemHandle {
  const loader = new THREE.TextureLoader();
  const skyTex = loader.load("/textures/realistic_sky.jpg");
  skyTex.colorSpace = THREE.SRGBColorSpace;
  skyTex.wrapS = THREE.RepeatWrapping;
  skyTex.wrapT = THREE.ClampToEdgeWrapping;

  const foamTex = loader.load("/textures/realistic_foam.jpg");
  foamTex.wrapS = THREE.RepeatWrapping;
  foamTex.wrapT = THREE.RepeatWrapping;
  foamTex.anisotropy = 4;

  reg.disposables.textures.push(skyTex, foamTex);

  const uniforms = {
    uSkyTex: { value: skyTex },
    uFoamTex: { value: foamTex },
    uTime: { value: 0 },
    uNightAmt: { value: initialNightAmt },
    uTwilightAmt: { value: Math.sin(initialNightAmt * Math.PI) * 0.9 },
    uSunDir: { value: new THREE.Vector3(-0.22, 0.34, -0.91).normalize() },
    uMoonDir: { value: new THREE.Vector3(-0.26, 0.31, -0.91).normalize() },
    uShipPos: { value: new THREE.Vector2(1.2, 0.8) },
    uShipDir: { value: new THREE.Vector2(1, 0) },
    uShipSpeed: { value: 0.18 },
  };

  const geo = createAdaptiveOceanGeometry(isMobile);
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: OCEAN_VERTEX_SHADER,
    fragmentShader: OCEAN_FRAGMENT_SHADER,
    toneMapped: true,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  reg.disposables.geometries.push(geo);
  reg.disposables.materials.push(mat);

  return {
    mesh,
    tileStep: isMobile ? 0.6 : 0.42,
    setTime(elapsed: number) {
      uniforms.uTime.value = elapsed;
    },
    setNightAmount(nightAmt: number) {
      uniforms.uNightAmt.value = nightAmt;
      uniforms.uTwilightAmt.value = Math.sin(nightAmt * Math.PI) * 0.9;
    },
    setLightingDirections(sunDir: THREE.Vector3, moonDir: THREE.Vector3) {
      uniforms.uSunDir.value.copy(sunDir).normalize();
      uniforms.uMoonDir.value.copy(moonDir).normalize();
    },
    setShipState(x: number, z: number, headingRad: number, speed: number) {
      uniforms.uShipPos.value.set(x, z);
      uniforms.uShipDir.value.set(Math.cos(headingRad), -Math.sin(headingRad));
      uniforms.uShipSpeed.value = THREE.MathUtils.clamp(speed, 0, 1);
    },
  };
}

/**
 * Legacy MeshStandardMaterial enhancer kept for backward compatibility.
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
      .replace("#include <common>", "#include <common>\nuniform float uWaveTime;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
vec4 opw = modelMatrix * vec4(transformed, 1.0);
transformed.y += sin(opw.x * 0.21 + uWaveTime * 1.18) * 0.14;`,
      );
  };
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
 * Generates a soft ripple-streaked light reflection texture for optional additive glow accents.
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
    const radial = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
    radial.addColorStop(0, "rgba(255, 244, 214, 0.88)");
    radial.addColorStop(0.32, "rgba(255, 224, 152, 0.42)");
    radial.addColorStop(0.68, "rgba(251, 191, 36, 0.12)");
    radial.addColorStop(1, "rgba(251, 191, 36, 0)");
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, 128, 128);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  reg.disposables.textures.push(tex);
  return tex;
}

/**
 * Creates a lightweight additive water-surface light reflection patch.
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
