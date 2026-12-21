import * as THREE from "three";
import type { ThemeReactiveMaterials } from "./isometricHelpers";

export interface HeroEnvironmentHandle {
  group: THREE.Group;
  sunDirection: THREE.Vector3;
  moonDirection: THREE.Vector3;
  update: (elapsed: number, nightAmt: number, heroVisibility: number) => void;
}

const SKY_VERTEX_SHADER = /* glsl */ `
varying vec3 vWorldDir;

void main() {
  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vWorldDir = normalize(position);
  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`;

const SKY_FRAGMENT_SHADER = /* glsl */ `
uniform sampler2D uSkyTex;
uniform float uTime;
uniform float uNightAmt;
uniform float uTwilightAmt;
uniform float uHeroVis;
uniform vec3 uSunDir;
uniform vec3 uMoonDir;

varying vec3 vWorldDir;

float sat(float x) {
  return clamp(x, 0.0, 1.0);
}

float hash21(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float fbmCloud(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * noise2(p);
    p = rot * p * 2.04 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v / 0.9375;
}

float glint(vec3 ray, vec3 dir, float sharpness) {
  vec3 d = ray - dir;
  return exp(-dot(d, d) * sharpness);
}

void main() {
  vec3 d = normalize(vWorldDir);
  float h = max(0.0, d.y);
  float az = atan(d.x, -d.z);

  // Seamless panoramic texture + perspective-projected sculptural FBM cumulus banks
  float u = fract(0.68 + (az + 0.18) * 0.15915494 + 0.11 * sin(az) + 0.03 * sin(2.0 * az));
  float lift = min(0.95, 2.25 * h / (1.0 + 1.35 * h));
  vec2 cloudUv = vec2(u * 0.92 + 0.04, 0.02 + lift * 0.95);
  cloudUv += vec2(uTime * 0.0055, sin(uTime * 0.04 + az * 2.0) * 0.003);

  vec3 cloudSampleA = texture2D(uSkyTex, cloudUv).rgb;
  if (u > 0.92) {
    vec3 seamSample = texture2D(uSkyTex, cloudUv - vec2(0.92, 0.0)).rgb;
    cloudSampleA = mix(cloudSampleA, seamSample, smoothstep(0.92, 1.0, u));
  }

  // Domain-warped sunlit coastal cumulus banks stretched smoothly in perspective toward horizon
  vec2 rawPlane = d.xz / (h + 0.16);
  vec2 planeUv = rawPlane * vec2(0.32, 0.44) + vec2(uTime * 0.009, -uTime * 0.004);
  vec2 warp = vec2(fbmCloud(planeUv * 0.65), fbmCloud(planeUv * 0.65 + vec2(5.2, 1.3)));
  float fbmMain = fbmCloud(planeUv + (warp - 0.5) * 0.45);
  float fbmLit = fbmCloud(planeUv + (warp - 0.5) * 0.45 + uSunDir.xz * 0.12);
  float texHighlight = smoothstep(0.15, 0.65, cloudSampleA.g);
  float cloudDensity = fbmMain * 0.84 + texHighlight * 0.16;
  float cloudPuff = smoothstep(0.47, 0.66, cloudDensity) * smoothstep(0.014, 0.11, h);
  float cloudShade = sat(0.42 + 4.0 * (fbmMain - fbmLit));

  // Linear-space atmospheric sky gradients:
  // 1) Rich clear tropical azure day sky (cobalt zenith -> vivid azure -> crisp coastal blue horizon)
  vec3 dayZenith = vec3(0.008, 0.068, 0.360);
  vec3 dayMid = vec3(0.024, 0.148, 0.510);
  vec3 dayHorizon = vec3(0.155, 0.385, 0.710);
  vec3 daySky = mix(dayHorizon, mix(dayMid, dayZenith, smoothstep(0.10, 0.56, h)), smoothstep(0.0, 0.22, h));

  // Sculptural bright sunlit cumulus clouds (soft blue-grey undersides + crisp white crowns)
  float sunForward = sat(dot(d, uSunDir));
  vec3 dayCloudColor = mix(vec3(0.40, 0.55, 0.76), vec3(1.10, 1.08, 1.04), cloudShade);
  dayCloudColor += vec3(0.12, 0.10, 0.06) * pow(sunForward, 6.0);
  daySky = mix(daySky, dayCloudColor, cloudPuff * 0.90);

  // Crisp subtle solar corona only (never blows out into a huge misty circle)
  float sunCorona = glint(d, uSunDir, 520.0);
  daySky += vec3(0.65, 0.58, 0.42) * sunCorona;

  // 2) Warm golden twilight transition
  vec3 duskZenith = vec3(0.045, 0.055, 0.175);
  vec3 duskHorizon = vec3(0.68, 0.30, 0.18);
  vec3 duskSky = mix(duskHorizon, duskZenith, smoothstep(0.0, 0.45, h));
  vec3 duskCloudColor = mix(vec3(0.24, 0.18, 0.28), vec3(0.92, 0.50, 0.30), smoothstep(0.2, 0.8, cloudSampleA.r));
  duskSky = mix(duskSky, duskCloudColor, cloudPuff * 0.62);

  // 3) Serene starlit & moonlit maritime night
  vec3 nightZenith = vec3(0.0025, 0.007, 0.022);
  vec3 nightHorizon = vec3(0.011, 0.028, 0.068);
  vec3 nightSky = mix(nightHorizon, nightZenith, smoothstep(0.0, 0.52, h));

  float moonForward = sat(dot(d, uMoonDir));
  float moonScatter = glint(d, uMoonDir, 22.0);
  vec3 nightCloudColor = vec3(0.018, 0.036, 0.075) + vec3(0.09, 0.14, 0.24) * pow(moonForward, 5.0);
  nightSky = mix(nightSky, nightCloudColor, cloudPuff * 0.52);
  nightSky += vec3(0.14, 0.24, 0.42) * moonScatter;

  // Blend Day -> Twilight -> Calm Night
  vec3 sky = mix(daySky, nightSky, uNightAmt);
  sky = mix(sky, duskSky, uTwilightAmt * 0.72);

  // Tight crisp horizon edge (keeps deep azure sky rich above dark cobalt ocean)
  vec3 mistDay = vec3(0.210, 0.460, 0.760);
  vec3 mistDusk = vec3(0.62, 0.34, 0.25);
  vec3 mistNight = vec3(0.012, 0.030, 0.070);
  vec3 horizonMist = mix(mix(mistDay, mistNight, uNightAmt), mistDusk, uTwilightAmt * 0.65);

  float horizonBand = 1.0 - smoothstep(-0.008, 0.032, d.y);
  sky = mix(sky, horizonMist, horizonBand * 0.62);

  if (d.y < -0.015) {
    sky = horizonMist;
  }

  gl_FragColor = vec4(sky, uHeroVis);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

function createRadialGlowTexture(innerHex: string, midHex: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 4, 128, 128, 128);
    grad.addColorStop(0, innerHex);
    grad.addColorStop(0.32, midHex);
    grad.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMoonSurfaceTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#f1f5f9";
    ctx.fillRect(0, 0, 256, 256);
    const craters: Array<[number, number, number, string]> = [
      [84, 92, 26, "rgba(148, 163, 184, 0.30)"],
      [158, 76, 18, "rgba(148, 163, 184, 0.24)"],
      [135, 154, 32, "rgba(148, 163, 184, 0.28)"],
      [68, 170, 14, "rgba(148, 163, 184, 0.22)"],
      [190, 138, 20, "rgba(148, 163, 184, 0.25)"],
    ];
    craters.forEach(([x, y, r, col]) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds the photorealistic atmospheric sky dome (daylight cumulus + maritime horizon haze
 * transitioning to a calm moonlit night sky), plus sun/moon discs, stars, and soaring gulls.
 */
export function buildHeroEnvironment(reg: ThemeReactiveMaterials): HeroEnvironmentHandle {
  const root = new THREE.Group();

  // 1. Photographic atmospheric sky dome driven by Storm Passage-style panoramic cloud shader
  const skyTex = new THREE.TextureLoader().load("/textures/realistic_sky.jpg");
  skyTex.colorSpace = THREE.SRGBColorSpace;
  skyTex.wrapS = THREE.RepeatWrapping;
  skyTex.wrapT = THREE.ClampToEdgeWrapping;
  reg.disposables.textures.push(skyTex);

  const skyUniforms = {
    uSkyTex: { value: skyTex },
    uTime: { value: 0 },
    uNightAmt: { value: 0 },
    uTwilightAmt: { value: 0 },
    uHeroVis: { value: 1 },
    uSunDir: { value: new THREE.Vector3(-0.22, 0.34, -0.91).normalize() },
    uMoonDir: { value: new THREE.Vector3(-0.26, 0.31, -0.91).normalize() },
  };

  const skyGeo = new THREE.SphereGeometry(240, 40, 24);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    vertexShader: SKY_VERTEX_SHADER,
    fragmentShader: SKY_FRAGMENT_SHADER,
    side: THREE.BackSide,
    depthWrite: false,
    transparent: true,
    toneMapped: true,
    fog: false,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.renderOrder = -10;
  root.add(skyDome);

  // 2. Realistic Solar Disc + Atmospheric Corona (no cel cartoon ring)
  const sunGroup = new THREE.Group();
  root.add(sunGroup);

  const sunGeo = new THREE.SphereGeometry(1.15, 24, 18);
  const sunMat = new THREE.MeshBasicMaterial({
    color: "#fffbeb",
    transparent: true,
    opacity: 0.96,
    toneMapped: false,
    fog: false,
  });
  const sunMesh = new THREE.Mesh(sunGeo, sunMat);
  sunGroup.add(sunMesh);

  const sunGlowTex = createRadialGlowTexture("rgba(255, 251, 235, 0.78)", "rgba(253, 224, 71, 0.16)");
  const sunGlowMat = new THREE.SpriteMaterial({
    map: sunGlowTex,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    fog: false,
  });
  const sunHalo = new THREE.Sprite(sunGlowMat);
  sunHalo.scale.set(7.8, 7.8, 1);
  sunGroup.add(sunHalo);

  // 3. Textured Moon + Atmospheric Silver Halo
  const moonGroup = new THREE.Group();
  root.add(moonGroup);

  const moonTex = createMoonSurfaceTexture();
  const moonGeo = new THREE.SphereGeometry(1.75, 24, 18);
  const moonMat = new THREE.MeshBasicMaterial({
    map: moonTex,
    color: "#f8fafc",
    transparent: true,
    opacity: 0,
    toneMapped: false,
    fog: false,
  });
  const moonMesh = new THREE.Mesh(moonGeo, moonMat);
  moonGroup.add(moonMesh);

  const moonGlowTex = createRadialGlowTexture("rgba(224, 242, 254, 0.86)", "rgba(147, 197, 253, 0.30)");
  const moonGlowMat = new THREE.SpriteMaterial({
    map: moonGlowTex,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    fog: false,
  });
  const moonHalo = new THREE.Sprite(moonGlowMat);
  moonHalo.scale.set(12.5, 12.5, 1);
  moonGroup.add(moonHalo);

  // 4. Crisp Twinkling Night Stars
  const starCount = 190;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const angle = -Math.PI * 0.92 + Math.random() * Math.PI * 0.84;
    const radius = 110 + Math.random() * 20;
    starPositions[i * 3] = Math.cos(angle) * radius;
    starPositions[i * 3 + 1] = 14 + Math.random() * 52;
    starPositions[i * 3 + 2] = -25 + Math.sin(angle) * radius;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
  const starMat = new THREE.PointsMaterial({
    color: "#e2f1ff",
    size: 0.52,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: false,
  });
  const stars = new THREE.Points(starGeo, starMat);
  root.add(stars);

  // 5. Realistic Sunlit Seabirds (natural off-white & grey plumage, soft PBR shading)
  const birdsGroup = new THREE.Group();
  root.add(birdsGroup);

  const birdWingMat = new THREE.MeshStandardMaterial({
    color: "#f1f5f9",
    roughness: 0.72,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const birdBodyMat = new THREE.MeshStandardMaterial({
    color: "#cbd5e1",
    roughness: 0.75,
    metalness: 0.02,
  });
  const wingGeo = new THREE.PlaneGeometry(0.46, 0.13);
  wingGeo.translate(0.23, 0, 0);
  const bodyGeo = new THREE.CapsuleGeometry(0.04, 0.24, 4, 8);
  bodyGeo.rotateX(Math.PI / 2);

  const birdConfigs: Array<{
    cx: number;
    cy: number;
    cz: number;
    rx: number;
    rz: number;
    speed: number;
    phase: number;
    flapSpeed: number;
    scale: number;
  }> = [
    { cx: 1.5, cy: 9.2, cz: -18, rx: 6.5, rz: 3.0, speed: 0.28, phase: 0.0, flapSpeed: 6.5, scale: 0.92 },
    { cx: 2.6, cy: 9.8, cz: -20, rx: 7.2, rz: 3.4, speed: 0.25, phase: 0.9, flapSpeed: 7.1, scale: 0.8 },
    { cx: -2.5, cy: 10.4, cz: -22, rx: 8.0, rz: 3.5, speed: 0.22, phase: 2.1, flapSpeed: 6.0, scale: 0.88 },
    { cx: 4.5, cy: 8.6, cz: -19, rx: 6.0, rz: 2.8, speed: 0.3, phase: 3.4, flapSpeed: 7.4, scale: 0.75 },
    { cx: -0.5, cy: 11.0, cz: -25, rx: 8.5, rz: 4.0, speed: 0.2, phase: 4.6, flapSpeed: 5.8, scale: 0.82 },
  ];

  const birds = birdConfigs.map((cfg) => {
    const bird = new THREE.Group();
    bird.scale.setScalar(cfg.scale);

    const body = new THREE.Mesh(bodyGeo, birdBodyMat);
    bird.add(body);

    const leftWingPivot = new THREE.Group();
    const leftWing = new THREE.Mesh(wingGeo, birdWingMat);
    leftWing.rotation.x = Math.PI / 2;
    leftWing.rotation.z = -0.16;
    leftWingPivot.add(leftWing);
    leftWingPivot.scale.x = -1;
    bird.add(leftWingPivot);

    const rightWingPivot = new THREE.Group();
    const rightWing = new THREE.Mesh(wingGeo, birdWingMat);
    rightWing.rotation.x = Math.PI / 2;
    rightWing.rotation.z = -0.16;
    rightWingPivot.add(rightWing);
    bird.add(rightWingPivot);

    birdsGroup.add(bird);
    return { bird, leftWingPivot, rightWingPivot, ...cfg };
  });

  reg.disposables.geometries.push(skyGeo, sunGeo, moonGeo, starGeo, wingGeo, bodyGeo);
  reg.disposables.materials.push(
    skyMat,
    sunMat,
    sunGlowMat,
    moonMat,
    moonGlowMat,
    starMat,
    birdWingMat,
    birdBodyMat,
  );
  reg.disposables.textures.push(sunGlowTex, moonGlowTex, moonTex);

  const tmpSunDir = new THREE.Vector3();
  const tmpMoonDir = new THREE.Vector3();

  return {
    group: root,
    sunDirection: skyUniforms.uSunDir.value,
    moonDirection: skyUniforms.uMoonDir.value,
    update(elapsed: number, nightAmt: number, heroVisibility: number) {
      root.visible = heroVisibility > 0.015;
      if (!root.visible) return;

      const twilightWeight = Math.sin(nightAmt * Math.PI) * 0.9;
      skyUniforms.uTime.value = elapsed;
      skyUniforms.uNightAmt.value = nightAmt;
      skyUniforms.uTwilightAmt.value = twilightWeight;
      skyUniforms.uHeroVis.value = THREE.MathUtils.clamp(heroVisibility, 0, 1);

      // Sun arc in open sky (upper right-of-center)
      const sunProgress = THREE.MathUtils.clamp(1 - nightAmt * 1.15, 0, 1);
      const sunAngle = THREE.MathUtils.lerp(-0.14, 0.62, sunProgress);
      sunGroup.position.set(
        4.0 - Math.cos(sunAngle) * 5.0 + Math.sin(elapsed * 0.14) * 0.25,
        -3.5 + Math.sin(sunAngle) * 44.0,
        -118,
      );
      tmpSunDir.copy(sunGroup.position).normalize();
      skyUniforms.uSunDir.value.copy(tmpSunDir);

      sunMat.color
        .set("#fffbeb")
        .lerp(new THREE.Color("#fb923c"), THREE.MathUtils.clamp(nightAmt * 1.5, 0, 1));
      sunMat.opacity = sunProgress * heroVisibility * 0.92;
      sunGlowMat.opacity = (0.44 + Math.sin(elapsed * 1.3) * 0.04) * sunProgress * heroVisibility;
      const haloPulse = 7.6 + Math.sin(elapsed * 1.3) * 0.4;
      sunHalo.scale.set(haloPulse, haloPulse, 1);
      sunGroup.visible = sunProgress > 0.01;

      // Moon arc rising gently at night
      const moonProgress = THREE.MathUtils.smoothstep(nightAmt, 0.2, 1.0);
      const moonAngle = THREE.MathUtils.lerp(-0.12, 0.56, moonProgress);
      moonGroup.position.set(
        6.5 - Math.cos(moonAngle) * 5.2 + Math.sin(elapsed * 0.12) * 0.25,
        -3.5 + Math.sin(moonAngle) * 42.0,
        -115,
      );
      tmpMoonDir.copy(moonGroup.position).normalize();
      skyUniforms.uMoonDir.value.copy(tmpMoonDir);

      moonMat.opacity = moonProgress * heroVisibility;
      moonGlowMat.opacity = (0.64 + Math.sin(elapsed * 1.1) * 0.07) * moonProgress * heroVisibility;
      moonMesh.rotation.y = elapsed * 0.03;
      moonGroup.visible = moonProgress > 0.01;

      // Twinkling stars at night
      starMat.opacity =
        THREE.MathUtils.smoothstep(nightAmt, 0.42, 0.95) *
        (0.75 + Math.sin(elapsed * 1.6) * 0.14) *
        heroVisibility;

      // Flying realistic seabirds during daylight/dusk
      const birdVisibility = THREE.MathUtils.clamp(1 - nightAmt * 1.25, 0, 1) * heroVisibility;
      birdsGroup.visible = birdVisibility > 0.04;
      if (birdsGroup.visible) {
        birdWingMat.color
          .set("#f1f5f9")
          .lerp(new THREE.Color("#fed7aa"), twilightWeight * 0.45);
        birds.forEach((b) => {
          const theta = elapsed * b.speed + b.phase;
          const x = b.cx + Math.cos(theta) * b.rx;
          const z = b.cz + Math.sin(theta) * b.rz;
          const y = b.cy + Math.sin(theta * 2) * 0.45;
          b.bird.position.set(x, y, z);
          b.bird.rotation.y = -theta;
          const flap = Math.sin(elapsed * b.flapSpeed + b.phase) * 0.48;
          b.leftWingPivot.rotation.z = flap;
          b.rightWingPivot.rotation.z = flap;
        });
      }
    },
  };
}
