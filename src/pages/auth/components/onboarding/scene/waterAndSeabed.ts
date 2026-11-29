import * as THREE from "three";

export interface WaterAndSeabedHandle {
  waterMesh: THREE.Mesh;
  seabedMesh: THREE.Mesh;
  particles: THREE.Points;
  update: (
    elapsed: number,
    cameraPos: THREE.Vector3,
    sunDirection: THREE.Vector3,
    nightFactor?: number,
    moonDirection?: THREE.Vector3,
  ) => void;
  setSandTextures: (
    albedo: THREE.Texture,
    normal: THREE.Texture,
    roughness: THREE.Texture,
  ) => void;
  dispose: () => void;
}

function createProceduralSandMaps(): {
  albedo: THREE.DataTexture;
  normal: THREE.DataTexture;
  roughness: THREE.DataTexture;
} {
  const size = 256;
  const albedoData = new Uint8Array(size * size * 4);
  const normalData = new Uint8Array(size * size * 4);
  const roughData = new Uint8Array(size * size * 4);
  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * Math.PI * 2;
      const v = (y / size) * Math.PI * 2;
      const ripple =
        Math.sin(u * 4 + Math.sin(v * 2) * 0.6) * 0.5 +
        Math.sin(u * 9 - v * 3) * 0.2;
      const grain =
        Math.sin(x * 12.9898 + y * 78.233) * 43758.5453 -
        Math.floor(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453);
      const h = ripple * 0.65 + (grain - 0.5) * 0.35;
      heights[y * size + x] = h;

      const idx = (y * size + x) * 4;
      const tone = Math.max(0, Math.min(255, Math.round(132 + h * 26)));
      albedoData[idx] = Math.round(tone * 0.86);
      albedoData[idx + 1] = Math.round(tone * 0.82);
      albedoData[idx + 2] = Math.round(tone * 0.68);
      albedoData[idx + 3] = 255;

      const rVal = Math.max(165, Math.min(248, Math.round(218 - h * 24)));
      roughData[idx] = rVal;
      roughData[idx + 1] = rVal;
      roughData[idx + 2] = rVal;
      roughData[idx + 3] = 255;
    }
  }

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const ym = (y - 1 + size) % size;
      const yp = (y + 1) % size;
      const dx = (heights[y * size + xp] - heights[y * size + xm]) * 2.1;
      const dy = (heights[yp * size + x] - heights[ym * size + x]) * 2.1;
      const invLen = 1 / Math.hypot(dx, dy, 1);
      const idx = (y * size + x) * 4;
      normalData[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      normalData[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      normalData[idx + 2] = Math.round((invLen * 0.5 + 0.5) * 255);
      normalData[idx + 3] = 255;
    }
  }

  const configure = (tex: THREE.DataTexture, isColor: boolean) => {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(16, 16);
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  return {
    albedo: configure(new THREE.DataTexture(albedoData, size, size), true),
    normal: configure(new THREE.DataTexture(normalData, size, size), false),
    roughness: configure(new THREE.DataTexture(roughData, size, size), false),
  };
}

function createSoftParticleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "rgba(210, 234, 255, 0.85)");
    grad.addColorStop(0.45, "rgba(130, 185, 240, 0.3)");
    grad.addColorStop(1, "rgba(5, 13, 28, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

const WATER_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vWaveHeight;

  float gerstner(vec2 pos, vec2 dir, float steepness, float wavelength, float speed, inout vec3 tangent, inout vec3 binormal) {
    float k = 6.2831853 / wavelength;
    float c = sqrt(9.8 / k) * speed;
    vec2 d = normalize(dir);
    float f = k * (dot(d, pos) - c * uTime);
    float a = steepness / k;
    tangent += vec3(-d.x * d.x * (steepness * sin(f)), d.x * (steepness * cos(f)), -d.x * d.y * (steepness * sin(f)));
    binormal += vec3(-d.x * d.y * (steepness * sin(f)), d.y * (steepness * cos(f)), -d.y * d.y * (steepness * sin(f)));
    return a * sin(f);
  }

  void main() {
    vec3 worldBase = (modelMatrix * vec4(position, 1.0)).xyz;
    vec3 tangent = vec3(1.0, 0.0, 0.0);
    vec3 binormal = vec3(0.0, 0.0, 1.0);
    float h = 0.0;
    h += gerstner(worldBase.xz, vec2(0.86, 0.51), 0.14, 18.0, 0.72, tangent, binormal);
    h += gerstner(worldBase.xz, vec2(-0.42, 0.91), 0.11, 11.5, 0.85, tangent, binormal);
    h += gerstner(worldBase.xz, vec2(0.25, -0.96), 0.08, 6.8, 0.95, tangent, binormal);
    h += gerstner(worldBase.xz, vec2(-0.92, -0.38), 0.06, 3.9, 1.05, tangent, binormal);

    vec3 displaced = position;
    displaced.y += h;
    vec4 wp = modelMatrix * vec4(displaced, 1.0);
    vWorldPos = wp.xyz;
    vWaveHeight = h;
    vNormal = normalize(cross(binormal, tangent));
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const WATER_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec3 uSunDir;
  uniform vec3 uMoonDir;
  uniform vec3 uCameraPos;
  uniform float uUnderwaterFactor;
  uniform float uNightFactor;
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vWaveHeight;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    // Micro-ripples for realistic close-up specular shimmer
    vec2 uv1 = vWorldPos.xz * 0.42 + vec2(uTime * 0.18, -uTime * 0.12);
    vec2 uv2 = vWorldPos.xz * 1.15 + vec2(-uTime * 0.24, uTime * 0.19);
    float n1 = noise(uv1);
    float n2 = noise(uv2);
    vec3 ripple = vec3((n1 - 0.5) * 0.22 + (n2 - 0.5) * 0.14, 0.0, (n2 - 0.5) * 0.22 - (n1 - 0.5) * 0.14);

    vec3 N = normalize(vNormal + ripple);
    if (!gl_FrontFacing) N = -N;

    vec3 V = normalize(uCameraPos - vWorldPos);
    vec3 L = normalize(uSunDir);
    vec3 H = normalize(L + V);
    vec3 ML = normalize(uMoonDir);
    vec3 MH = normalize(ML + V);

    float ndotv = clamp(dot(N, V), 0.001, 1.0);
    float fresnel = pow(1.0 - ndotv, 4.2);

    float twilight = sin(clamp(uNightFactor, 0.0, 1.0) * 3.14159265);

    // Day -> Sunset Twilight -> Deep Night water & matching horizon colors
    vec3 deepDay = vec3(0.008, 0.036, 0.095);
    vec3 deepNight = vec3(0.002, 0.010, 0.028);
    vec3 deepSea = mix(deepDay, deepNight, uNightFactor);

    vec3 shallowDay = vec3(0.022, 0.115, 0.210);
    vec3 shallowNight = vec3(0.006, 0.028, 0.072);
    vec3 shallowTeal = mix(shallowDay, shallowNight, uNightFactor);

    vec3 horizonDay = vec3(0.24, 0.48, 0.78);
    vec3 horizonNight = vec3(0.014, 0.042, 0.115);
    vec3 horizonSky = mix(horizonDay, horizonNight, uNightFactor);
    horizonSky += vec3(0.42, 0.17, 0.06) * twilight;

    vec3 midReflect = mix(vec3(0.055, 0.19, 0.46), vec3(0.006, 0.018, 0.055), uNightFactor);
    vec3 skyReflect = mix(midReflect, horizonSky, pow(max(dot(reflect(-V, N), L), 0.0), 3.0));

    float crestFactor = smoothstep(-0.2, 0.45, vWaveHeight);
    vec3 waterBody = mix(deepSea, shallowTeal, crestFactor * 0.55);

    // Sun glints (day -> warm amber sunset -> fade out below horizon)
    float sunAbove = smoothstep(-0.08, 0.14, L.y);
    float specSharp = pow(max(dot(N, H), 0.0), 220.0);
    float specBroad = pow(max(dot(N, H), 0.0), 28.0);
    vec3 sunTint = mix(vec3(1.0, 0.94, 0.84), vec3(1.0, 0.56, 0.24), twilight);
    vec3 sunGlint = sunTint * (specSharp * 2.4 + specBroad * 0.22) * sunAbove * (1.0 - uNightFactor * 0.55);

    // Moon glints (cool silver-blue reflection rising with moon)
    float moonAbove = smoothstep(-0.06, 0.16, ML.y);
    float moonSpecSharp = pow(max(dot(N, MH), 0.0), 180.0);
    float moonSpecBroad = pow(max(dot(N, MH), 0.0), 24.0);
    vec3 moonGlint = vec3(0.68, 0.82, 1.0) * (moonSpecSharp * 1.45 + moonSpecBroad * 0.16) * moonAbove * uNightFactor;

    vec3 surfaceColor = mix(waterBody, skyReflect, clamp(fresnel * 0.84 + 0.10, 0.0, 0.92)) + sunGlint + moonGlint;

    // Underwater view looking up (Snell's window + deep blue attenuation)
    vec3 underColor = mix(vec3(0.006, 0.024, 0.058), vec3(0.045, 0.16, 0.28) * mix(1.0, 0.35, uNightFactor), pow(ndotv, 1.6)) + (sunGlint + moonGlint) * 0.3;
    vec3 finalCol = mix(surfaceColor, underColor, gl_FrontFacing ? uUnderwaterFactor * 0.35 : 0.92);

    // Seamless atmospheric horizon blend matching SKY_FRAGMENT_SHADER horizonSky
    float dist = length(uCameraPos - vWorldPos);
    float aboveFog = smoothstep(55.0, 440.0, dist);
    float underFog = 1.0 - exp(-pow(dist * 0.028, 2.0));
    float fogFactor = mix(aboveFog, clamp(underFog, 0.0, 1.0), uUnderwaterFactor);
    vec3 fogColor = mix(horizonSky, vec3(0.004, 0.015, 0.042), uUnderwaterFactor);
    finalCol = mix(finalCol, fogColor, clamp(fogFactor, 0.0, 1.0));

    float alpha = gl_FrontFacing ? mix(0.97, 0.78, uUnderwaterFactor) : 0.82;
    gl_FragColor = vec4(finalCol, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createWaterAndSeabed(
  waterSegments: number,
  seabedSegments: number,
): WaterAndSeabedHandle {
  // 1. Ocean Surface with non-linear vertex density (fine waves near dock/ship, extending +-580m to horizon)
  const waterGeo = new THREE.PlaneGeometry(2, 2, waterSegments, waterSegments);
  waterGeo.rotateX(-Math.PI / 2);
  const wPosAttr = waterGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < wPosAttr.count; i++) {
    const ux = wPosAttr.getX(i);
    const uz = wPosAttr.getZ(i);
    const wx = Math.sign(ux) * (Math.abs(ux) * 65 + Math.pow(Math.abs(ux), 3) * 515);
    const wz = Math.sign(uz) * (Math.abs(uz) * 65 + Math.pow(Math.abs(uz), 3) * 515) - 60;
    wPosAttr.setX(i, wx);
    wPosAttr.setZ(i, wz);
  }
  waterGeo.computeBoundingBox();
  waterGeo.computeBoundingSphere();

  const waterMat = new THREE.ShaderMaterial({
    vertexShader: WATER_VERTEX_SHADER,
    fragmentShader: WATER_FRAGMENT_SHADER,
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: true,
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(-0.35, 0.14, -0.92).normalize() },
      uMoonDir: { value: new THREE.Vector3(0.28, 0.42, -0.86).normalize() },
      uCameraPos: { value: new THREE.Vector3() },
      uUnderwaterFactor: { value: 0 },
      uNightFactor: { value: 0 },
    },
  });

  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.y = 0;

  // 2. Sandy Seabed (no rocks or coral — pure sandy undulations)
  const seabedGeo = new THREE.PlaneGeometry(240, 240, seabedSegments, seabedSegments);
  seabedGeo.rotateX(-Math.PI / 2);

  const posAttr = seabedGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const dune =
      Math.sin(x * 0.09 + z * 0.04) * 0.85 +
      Math.cos(z * 0.13 - x * 0.05) * 0.48 +
      Math.sin(x * 0.35 + z * 0.28) * 0.14;
    posAttr.setY(i, dune);
  }
  seabedGeo.computeVertexNormals();

  const sandMaps = createProceduralSandMaps();
  const seabedMat = new THREE.MeshStandardMaterial({
    map: sandMaps.albedo,
    normalMap: sandMaps.normal,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughnessMap: sandMaps.roughness,
    roughness: 0.92,
    metalness: 0.02,
    color: new THREE.Color("#93a199"),
  });

  const seabedMesh = new THREE.Mesh(seabedGeo, seabedMat);
  seabedMesh.position.set(0, -24, -18);
  seabedMesh.receiveShadow = true;

  // 3. Underwater marine snow / depth particles
  const particleCount = seabedSegments > 80 ? 340 : 140;
  const pPositions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    pPositions[i * 3] = (Math.random() - 0.5) * 62;
    pPositions[i * 3 + 1] = -1.5 - Math.random() * 21.5;
    pPositions[i * 3 + 2] = -2 - Math.random() * 48;
  }
  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute("position", new THREE.BufferAttribute(pPositions, 3));
  const particleTex = createSoftParticleTexture();
  const particleMat = new THREE.PointsMaterial({
    size: 0.22,
    map: particleTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    color: new THREE.Color("#7ec4ff"),
  });
  const particles = new THREE.Points(particleGeo, particleMat);

  let activeSandMaps: THREE.Texture[] = [
    sandMaps.albedo,
    sandMaps.normal,
    sandMaps.roughness,
  ];

  return {
    waterMesh,
    seabedMesh,
    particles,
    update(elapsed, cameraPos, sunDirection, nightFactor = 0, moonDirection) {
      waterMat.uniforms.uTime.value = elapsed;
      waterMat.uniforms.uCameraPos.value.copy(cameraPos);
      waterMat.uniforms.uSunDir.value.copy(sunDirection);
      waterMat.uniforms.uNightFactor.value = nightFactor;
      if (moonDirection) {
        waterMat.uniforms.uMoonDir.value.copy(moonDirection);
      }
      const under = THREE.MathUtils.clamp((-cameraPos.y) / 1.8, 0, 1);
      waterMat.uniforms.uUnderwaterFactor.value = under;
      particleMat.opacity = under * 0.42;
      particles.position.y = Math.sin(elapsed * 0.28) * 0.25;
    },
    setSandTextures(albedo, normal, roughness) {
      activeSandMaps.forEach((t) => t.dispose());
      [albedo, normal, roughness].forEach((t) => {
        t.wrapS = THREE.RepeatWrapping;
        t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(16, 16);
      });
      albedo.colorSpace = THREE.SRGBColorSpace;
      seabedMat.map = albedo;
      seabedMat.normalMap = normal;
      seabedMat.roughnessMap = roughness;
      seabedMat.needsUpdate = true;
      activeSandMaps = [albedo, normal, roughness];
    },
    dispose() {
      waterGeo.dispose();
      waterMat.dispose();
      seabedGeo.dispose();
      seabedMat.dispose();
      activeSandMaps.forEach((t) => t.dispose());
      particleGeo.dispose();
      particleMat.dispose();
      particleTex.dispose();
    },
  };
}
