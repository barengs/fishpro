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
  uniform float uUnderwaterFactor;
  varying vec3 vWorldDir;

  void main() {
    vec3 dir = normalize(vWorldDir);
    float y = dir.y;

    // Clear coastal maritime blue sky gradient (linear space, seamless with water horizon)
    vec3 zenith = vec3(0.022, 0.082, 0.25);
    vec3 midSky = vec3(0.068, 0.215, 0.52);
    vec3 horizon = vec3(0.24, 0.48, 0.78);

    vec3 col = mix(horizon, midSky, smoothstep(0.0, 0.24, max(y, 0.0)));
    col = mix(col, zenith, smoothstep(0.20, 0.78, max(y, 0.0)));

    // Crisp daylight sun glow + solar disc
    float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
    col += vec3(0.32, 0.54, 0.82) * pow(sunDot, 6.0) * 0.28;
    col += vec3(1.0, 0.94, 0.84) * pow(sunDot, 64.0) * 0.65;
    col += vec3(1.0, 0.98, 0.92) * smoothstep(0.9985, 0.9996, sunDot) * 1.8;

    // Deep underwater water-column dome when submerged
    vec3 underwaterCol = mix(vec3(0.004, 0.015, 0.042), vec3(0.018, 0.075, 0.16), smoothstep(-0.3, 0.8, y));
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

  // Sky Dome
  const skyGeo = new THREE.SphereGeometry(680, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    vertexShader: SKY_VERTEX_SHADER,
    fragmentShader: SKY_FRAGMENT_SHADER,
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uSunDir: { value: sunDirection.clone() },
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

  const updateAtmosphere = () => {
    const camY = camera.position.y;
    const underwater = THREE.MathUtils.clamp((-camY) / 1.8, 0, 1);
    const depthFactor = THREE.MathUtils.clamp((-camY) / 22, 0, 1);

    skyMat.uniforms.uUnderwaterFactor.value = underwater;

    if (underwater < 0.05) {
      fog.color.copy(fogColorAbove);
      fog.density = 0.0022;
      sunLight.intensity = 3.1;
      hemiLight.intensity = 1.15;
      underwaterLight.intensity = 0.0;
      scene.environmentIntensity = 0.95;
    } else {
      fog.color
        .copy(fogColorMidWater)
        .lerp(fogColorDeepWater, depthFactor);
      fog.density = THREE.MathUtils.lerp(0.022, 0.044, depthFactor);
      sunLight.intensity = THREE.MathUtils.lerp(1.4, 0.25, depthFactor);
      hemiLight.intensity = THREE.MathUtils.lerp(0.65, 0.38, depthFactor);
      underwaterLight.intensity = THREE.MathUtils.lerp(0.9, 1.35, depthFactor);
      scene.environmentIntensity = THREE.MathUtils.lerp(0.55, 0.28, depthFactor);
    }

    (scene.background as THREE.Color).copy(fog.color);
  };

  const renderFrame = (elapsed: number) => {
    updateAtmosphere();
    waterAndSeabed.update(elapsed, camera.position, sunDirection);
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
