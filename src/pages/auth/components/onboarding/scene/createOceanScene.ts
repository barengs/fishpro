import * as THREE from "three";
import { getSceneMetrics, type SceneMetrics } from "./types";
import { createWaterAndSeabed, type WaterAndSeabedHandle } from "./waterAndSeabed";

export interface OceanSceneController {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  metrics: SceneMetrics;
  sunDirection: THREE.Vector3;
  waterAndSeabed: WaterAndSeabedHandle;
  setScrollProgress: (progress: number) => void;
  setThemeMode: (isDark: boolean) => void;
  setEnvironmentTexture: (envMap: THREE.Texture) => void;
  renderOnce: () => void;
  registerFrameHook: (fn: (elapsed: number, cameraPos: THREE.Vector3) => void) => () => void;
  resize: (width: number, height: number) => void;
  dispose: () => void;
}

const SKY_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uSunDir;
  uniform vec3 uMoonDir;
  uniform float uTime;
  uniform float uNightFactor;
  uniform float uUnderwaterFactor;
  varying vec3 vWorldDir;

  float starHash(vec3 p) {
    p = fract(p * vec3(443.897, 441.423, 437.195));
    p += dot(p, p.yzx + 19.19);
    return fract((p.x + p.y) * p.z);
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float y = dir.y;
    float twilight = sin(clamp(uNightFactor, 0.0, 1.0) * 3.14159265);

    // Day -> Sunset Twilight -> Deep Starry Night sky gradient
    vec3 zenithDay = vec3(0.022, 0.082, 0.25);
    vec3 zenithNight = vec3(0.002, 0.006, 0.022);
    vec3 zenith = mix(zenithDay, zenithNight, uNightFactor);

    vec3 midDay = vec3(0.068, 0.215, 0.52);
    vec3 midNight = vec3(0.006, 0.018, 0.055);
    vec3 midSky = mix(midDay, midNight, uNightFactor);
    midSky += vec3(0.08, 0.025, 0.06) * twilight;

    vec3 horizonDay = vec3(0.24, 0.48, 0.78);
    vec3 horizonNight = vec3(0.014, 0.042, 0.115);
    vec3 horizon = mix(horizonDay, horizonNight, uNightFactor);
    horizon += vec3(0.42, 0.17, 0.06) * twilight;

    vec3 col = mix(horizon, midSky, smoothstep(0.0, 0.24, max(y, 0.0)));
    col = mix(col, zenith, smoothstep(0.20, 0.78, max(y, 0.0)));

    // Sun glow & solar disc (sets smoothly below horizon during night transition)
    vec3 sunN = normalize(uSunDir);
    float sunVis = smoothstep(-0.08, 0.08, sunN.y);
    float sunDot = max(dot(dir, sunN), 0.0);
    vec3 sunGlowCol = mix(vec3(0.32, 0.54, 0.82), vec3(0.95, 0.36, 0.12), twilight);
    vec3 sunDiscCol = mix(vec3(1.0, 0.98, 0.92), vec3(1.0, 0.62, 0.25), twilight);
    col += sunGlowCol * pow(sunDot, 6.0) * 0.28 * sunVis;
    col += mix(vec3(1.0, 0.94, 0.84), vec3(1.0, 0.55, 0.20), twilight) * pow(sunDot, 64.0) * 0.65 * sunVis;
    col += sunDiscCol * smoothstep(0.9985, 0.9996, sunDot) * 1.8 * sunVis * smoothstep(-0.02, 0.06, y);

    // Moon glow & crisp silver lunar disc (rises smoothly during night transition)
    vec3 moonN = normalize(uMoonDir);
    float moonVis = smoothstep(-0.06, 0.10, moonN.y) * smoothstep(0.25, 0.85, uNightFactor);
    float moonDot = max(dot(dir, moonN), 0.0);
    col += vec3(0.18, 0.30, 0.55) * pow(moonDot, 10.0) * 0.34 * moonVis;
    col += vec3(0.75, 0.86, 1.0) * pow(moonDot, 120.0) * 0.55 * moonVis;
    col += vec3(0.95, 0.98, 1.0) * smoothstep(0.9990, 0.9996, moonDot) * 1.45 * moonVis * smoothstep(-0.01, 0.05, y);

    // Subtle twinkling starfield above horizon at night
    float starMask = smoothstep(0.45, 0.95, uNightFactor) * smoothstep(0.02, 0.24, y);
    if (starMask > 0.001) {
      vec3 cell = floor(dir * 210.0);
      float h = starHash(cell);
      if (h > 0.991) {
        vec3 cellCenter = normalize(cell + 0.5);
        float d = length(dir - cellCenter) * 210.0;
        float twinkle = 0.65 + 0.35 * sin(uTime * (1.8 + fract(h * 97.0) * 2.5) + h * 62.0);
        float star = smoothstep(0.45, 0.05, d) * twinkle * starMask;
        col += vec3(0.78, 0.88, 1.0) * star * 0.9;
      }
    }

    // Deep underwater water-column dome when submerged
    vec3 underwaterCol = mix(vec3(0.004, 0.015, 0.042), vec3(0.018, 0.075, 0.16) * mix(1.0, 0.45, uNightFactor), smoothstep(-0.3, 0.8, y));
    col = mix(col, underwaterCol, uUnderwaterFactor);

    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createOceanScene(
  canvas: HTMLCanvasElement,
  reducedMotion: boolean,
  onContextLost?: () => void,
): OceanSceneController {
  const metrics = getSceneMetrics();

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
    alpha: false,
  });
  renderer.setPixelRatio(metrics.pixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const fogColorDay = new THREE.Color("#73a8dd");
  const fogColorTwilight = new THREE.Color("#b36854");
  const fogColorNight = new THREE.Color("#091833");
  const fogColorAbove = new THREE.Color("#73a8dd");
  const fogColorMidWater = new THREE.Color("#071f3b");
  const fogColorDeepWater = new THREE.Color("#030a18");
  const fog = new THREE.FogExp2(fogColorAbove.getHex(), 0.0022);
  scene.fog = fog;
  scene.background = new THREE.Color("#143c73");

  const isNarrow = window.innerWidth < 768;
  const camera = new THREE.PerspectiveCamera(
    isNarrow ? 56 : 46,
    window.innerWidth / Math.max(1, window.innerHeight),
    0.2,
    900,
  );
  // Default Stage 1 Hero framing: ocean daylight, ship at distance, dock on right, left clear for text
  camera.position.set(isNarrow ? -3.2 : -5.5, 4.8, 22.0);
  camera.lookAt(isNarrow ? 3.5 : 5.5, 1.4, -8.0);

  const sunDirection = new THREE.Vector3(-0.32, 0.46, -0.83).normalize();
  const moonDirection = new THREE.Vector3(0.30, -0.38, -0.86).normalize();

  const initialDark =
    typeof document !== "undefined" &&
    (document.documentElement.classList.contains("dark") ||
      document.documentElement.dataset.theme === "dark");
  let nightFactor = initialDark ? 1 : 0;
  let targetNightFactor = nightFactor;

  // Sky Dome
  const skyGeo = new THREE.SphereGeometry(680, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    vertexShader: SKY_VERTEX_SHADER,
    fragmentShader: SKY_FRAGMENT_SHADER,
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uSunDir: { value: sunDirection.clone() },
      uMoonDir: { value: moonDirection.clone() },
      uTime: { value: 0 },
      uNightFactor: { value: nightFactor },
      uUnderwaterFactor: { value: 0 },
    },
  });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyMesh);

  // Generate an initial PMREM environment from the procedural sunset sky so PBR metals reflect realistically
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  pmremGenerator.compileEquirectangularShader();
  const envScene = new THREE.Scene();
  const envSky = new THREE.Mesh(skyGeo, skyMat);
  envScene.add(envSky);
  let activeEnvRT: THREE.WebGLRenderTarget | null = pmremGenerator.fromScene(envScene, 0.04);
  scene.environment = activeEnvRT.texture;
  scene.environmentIntensity = 0.85;

  // Lighting: Bright Coastal Key Sun + Sky Hemisphere + Underwater Light
  const hemiLight = new THREE.HemisphereLight("#b8dcff", "#153663", 1.15);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight("#fff6ea", 3.1);
  sunLight.position.copy(sunDirection).multiplyScalar(60);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(
    metrics.quality === "mobile" ? 1024 : 2048,
    metrics.quality === "mobile" ? 1024 : 2048,
  );
  sunLight.shadow.camera.near = 5;
  sunLight.shadow.camera.far = 140;
  sunLight.shadow.camera.left = -35;
  sunLight.shadow.camera.right = 35;
  sunLight.shadow.camera.top = 35;
  sunLight.shadow.camera.bottom = -35;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  const underwaterLight = new THREE.DirectionalLight("#4da3ff", 0.0);
  underwaterLight.position.set(4, 18, 6);
  scene.add(underwaterLight);

  // Water surface + Sandy seabed
  const waterAndSeabed = createWaterAndSeabed(
    metrics.waterSegments,
    metrics.seabedSegments,
  );
  scene.add(waterAndSeabed.waterMesh);
  scene.add(waterAndSeabed.seabedMesh);
  scene.add(waterAndSeabed.particles);

  let scrollProgress = 0;
  const frameHooks = new Set<(elapsed: number, cameraPos: THREE.Vector3) => void>();

  const handleContextLost = (e: Event) => {
    e.preventDefault();
    onContextLost?.();
  };
  canvas.addEventListener("webglcontextlost", handleContextLost);

  const clock = new THREE.Clock();
  let rafId = 0;
  let disposed = false;
  let prevElapsed = 0;

  const hemiDaySky = new THREE.Color("#b8dcff");
  const hemiNightSky = new THREE.Color("#294a7d");
  const hemiDayGround = new THREE.Color("#153663");
  const hemiNightGround = new THREE.Color("#040b1a");
  const sunDayCol = new THREE.Color("#fff6ea");
  const sunTwilightCol = new THREE.Color("#ff9a52");
  const moonCol = new THREE.Color("#9cc4ff");

  const updateAtmosphere = (elapsed: number) => {
    const dt = Math.min(0.05, Math.max(0, elapsed - prevElapsed));
    prevElapsed = elapsed;

    if (Math.abs(targetNightFactor - nightFactor) > 0.0005) {
      const alpha = reducedMotion ? 1 : 1 - Math.exp(-dt * 1.55);
      nightFactor = THREE.MathUtils.lerp(nightFactor, targetNightFactor, alpha);
    } else {
      nightFactor = targetNightFactor;
    }

    const twilight = Math.sin(nightFactor * Math.PI);

    // Arc sun down & moon up smoothly across the sky
    sunDirection
      .set(
        THREE.MathUtils.lerp(-0.32, -0.44, nightFactor),
        THREE.MathUtils.lerp(0.46, -0.38, nightFactor),
        -0.83,
      )
      .normalize();

    moonDirection
      .set(
        THREE.MathUtils.lerp(0.36, 0.24, nightFactor),
        THREE.MathUtils.lerp(-0.38, 0.42, nightFactor),
        -0.86,
      )
      .normalize();

    skyMat.uniforms.uSunDir.value.copy(sunDirection);
    skyMat.uniforms.uMoonDir.value.copy(moonDirection);
    skyMat.uniforms.uTime.value = elapsed;
    skyMat.uniforms.uNightFactor.value = nightFactor;

    fogColorAbove.copy(fogColorDay).lerp(fogColorNight, nightFactor);
    if (twilight > 0.01) {
      fogColorAbove.lerp(fogColorTwilight, twilight * 0.55);
    }

    const camY = camera.position.y;
    const underwater = THREE.MathUtils.clamp((-camY) / 1.8, 0, 1);
    const depthFactor = THREE.MathUtils.clamp((-camY) / 22, 0, 1);

    skyMat.uniforms.uUnderwaterFactor.value = underwater;

    // Key light transitions smoothly from daytime sun to cool moonlight
    if (nightFactor < 0.65) {
      sunLight.position.copy(sunDirection).multiplyScalar(60);
      sunLight.color.copy(sunDayCol).lerp(sunTwilightCol, twilight);
    } else {
      sunLight.position.copy(moonDirection).multiplyScalar(60);
      sunLight.color.copy(sunTwilightCol).lerp(moonCol, THREE.MathUtils.clamp((nightFactor - 0.65) / 0.35, 0, 1));
    }

    hemiLight.color.copy(hemiDaySky).lerp(hemiNightSky, nightFactor);
    hemiLight.groundColor.copy(hemiDayGround).lerp(hemiNightGround, nightFactor);
    renderer.toneMappingExposure = THREE.MathUtils.lerp(1.18, 0.96, nightFactor);

    const aboveSunIntensity = THREE.MathUtils.lerp(3.1, 1.05, nightFactor) - twilight * 0.85;
    const aboveHemiIntensity = THREE.MathUtils.lerp(1.15, 0.62, nightFactor);
    const aboveEnvIntensity = THREE.MathUtils.lerp(0.95, 0.36, nightFactor);

    if (underwater < 0.05) {
      fog.color.copy(fogColorAbove);
      fog.density = THREE.MathUtils.lerp(0.0022, 0.0026, nightFactor);
      sunLight.intensity = Math.max(0.75, aboveSunIntensity);
      hemiLight.intensity = aboveHemiIntensity;
      underwaterLight.intensity = 0.0;
      scene.environmentIntensity = aboveEnvIntensity;
    } else {
      fog.color
        .copy(fogColorMidWater)
        .lerp(fogColorDeepWater, Math.max(depthFactor, nightFactor * 0.45));
      fog.density = THREE.MathUtils.lerp(0.022, 0.044, depthFactor);
      sunLight.intensity = THREE.MathUtils.lerp(1.4 * (1 - nightFactor * 0.55), 0.2, depthFactor);
      hemiLight.intensity = THREE.MathUtils.lerp(0.65, 0.32, depthFactor);
      underwaterLight.intensity = THREE.MathUtils.lerp(0.9, 1.35, depthFactor);
      scene.environmentIntensity = THREE.MathUtils.lerp(0.55, 0.24, depthFactor);
    }

    (scene.background as THREE.Color).copy(fog.color);
  };

  const renderFrame = (elapsed: number) => {
    updateAtmosphere(elapsed);
    waterAndSeabed.update(elapsed, camera.position, sunDirection, nightFactor, moonDirection);
    frameHooks.forEach((fn) => fn(elapsed, camera.position));
    skyMesh.position.copy(camera.position);
    renderer.render(scene, camera);
  };

  if (reducedMotion) {
    renderFrame(0.5);
  } else {
    const tick = () => {
      if (disposed) return;
      const elapsed = clock.getElapsedTime();
      renderFrame(elapsed);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
  }

  return {
    scene,
    camera,
    renderer,
    metrics,
    sunDirection,
    waterAndSeabed,
    setScrollProgress(progress: number) {
      scrollProgress = THREE.MathUtils.clamp(progress, 0, 1);
      if (reducedMotion) {
        renderFrame(0.5 + scrollProgress * 0.01);
      }
    },
    setThemeMode(isDark: boolean) {
      targetNightFactor = isDark ? 1 : 0;
      if (reducedMotion) {
        nightFactor = targetNightFactor;
        renderFrame(0.5);
      }
    },
    setEnvironmentTexture(envMap: THREE.Texture) {
      const nextRT = pmremGenerator.fromEquirectangular(envMap);
      activeEnvRT?.dispose();
      activeEnvRT = nextRT;
      scene.environment = nextRT.texture;
      if (reducedMotion) renderFrame(0.5);
    },
    renderOnce() {
      if (!disposed && reducedMotion) {
        renderFrame(0.5);
      }
    },
    registerFrameHook(fn) {
      frameHooks.add(fn);
      return () => {
        frameHooks.delete(fn);
      };
    },
    resize(width: number, height: number) {
      if (disposed || width <= 0 || height <= 0) return;
      const narrow = width < 768;
      camera.fov = narrow ? 56 : 46;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, narrow ? 1.5 : 2));
      renderer.setSize(width, height, false);
      if (reducedMotion) renderFrame(0.5);
    },
    dispose() {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      frameHooks.clear();
      waterAndSeabed.dispose();
      skyGeo.dispose();
      skyMat.dispose();
      activeEnvRT?.dispose();
      pmremGenerator.dispose();
      renderer.dispose();
    },
  };
}
