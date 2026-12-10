import * as THREE from "three";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { applyAnimeCelStyle } from "./applyAnimeCelStyle";
import { buildHeroEnvironment } from "./buildHeroEnvironment";
import { buildHeroShipDiorama } from "./buildHeroShipDiorama";
import { buildSeaRoutePath } from "./buildSeaRoutePath";
import {
  buildLighthouseDiorama,
  LIGHTHOUSE_HUB_ORIGIN,
} from "./buildLighthouseDiorama";
import { buildPortHarborDiorama, HARBOR_HUB_ORIGIN } from "./buildPortHarborDiorama";
import {
  buildRegistrationDeskDiorama,
  REGISTER_HUB_ORIGIN,
} from "./buildRegistrationDeskDiorama";
import {
  applyDioramaTheme,
  createMaterialRegistry,
  disposeGroupResources,
} from "./isometricHelpers";
import {
  applyOceanWaveAndMoonShader,
  createWaterReflectionPatch,
  createWaterReflectionTexture,
  type WaterReflectionPatchHandle,
} from "./oceanWaterEffects";

export type AuthDioramaView = "masuk" | "daftar" | "lupa";

export interface MountDioramaOptions {
  initialDark?: boolean;
  cameraMode?: "onboarding" | "authPanel";
  initialAuthView?: AuthDioramaView;
  initialWidth?: number;
  initialHeight?: number;
}

export interface IsometricDioramaHandle {
  setThemeMode: (isDark: boolean) => void;
  setScrollStage: (
    harborWeight: number,
    lighthouseWeight: number,
    faqWeight: number,
    routeWeight?: number,
    flowProgress?: number,
  ) => void;
  setAuthView: (view: AuthDioramaView) => void;
  resize: (width: number, height: number) => void;
  dispose: () => void;
}

const DAY_FOG = new THREE.Color("#5cc4d6");
const NIGHT_FOG = new THREE.Color("#040d1d");
const DAY_SUN_COL = new THREE.Color("#fff9eb");
const NIGHT_SUN_COL = new THREE.Color("#93c5fd");
const DAY_HEMI_SKY = new THREE.Color("#e0f2fe");
const NIGHT_HEMI_SKY = new THREE.Color("#1d3b72");
const DAY_HEMI_GROUND = new THREE.Color("#0e5482");
const NIGHT_HEMI_GROUND = new THREE.Color("#040c1c");

export function mountIsometricDiorama(
  canvas: HTMLCanvasElement,
  onContextLost: () => void,
  initialDarkOrOptions: boolean | MountDioramaOptions = false,
): IsometricDioramaHandle {
  const opts: MountDioramaOptions =
    typeof initialDarkOrOptions === "boolean"
      ? { initialDark: initialDarkOrOptions }
      : initialDarkOrOptions;
  const initialDark = opts.initialDark ?? false;
  const cameraMode = opts.cameraMode ?? "onboarding";
  const initialAuthView = opts.initialAuthView ?? "masuk";

  const initW = Math.max(1, opts.initialWidth || window.innerWidth);
  const initH = Math.max(1, opts.initialHeight || window.innerHeight);
  const isMobile = typeof window !== "undefined" && window.innerWidth <= 920;
  const reducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !isMobile,
    powerPreference: "high-performance",
    alpha: false,
  });
  const gl = renderer.getContext();
  const debugExt = gl.getExtension("WEBGL_debug_renderer_info");
  const gpuRenderer = debugExt
    ? String(gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL) || "")
    : String(gl.getParameter(gl.RENDERER) || "");
  const isSoftwareWebGL = /swiftshader|llvmpipe|software/i.test(gpuRenderer);

  renderer.setPixelRatio(
    isSoftwareWebGL ? 1 : Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2),
  );
  renderer.setSize(initW, initH, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping =
    cameraMode === "onboarding" ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = cameraMode === "onboarding" ? 1.0 : 1.06;
  renderer.shadowMap.enabled = !isSoftwareWebGL;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const handleContextLost = (ev: Event) => {
    ev.preventDefault();
    onContextLost();
  };
  canvas.addEventListener("webglcontextlost", handleContextLost);

  const scene = new THREE.Scene();
  const fog = new THREE.FogExp2(initialDark ? NIGHT_FOG.getHex() : DAY_FOG.getHex(), 0.011);
  scene.fog = fog;
  scene.background = fog.color.clone();

  // Load maritime HDRI only for PBR authPanel mode (onboarding uses MeshToonMaterial which ignores IBL)
  const pmremGenerator =
    cameraMode === "authPanel" && !isSoftwareWebGL ? new THREE.PMREMGenerator(renderer) : null;
  if (pmremGenerator) pmremGenerator.compileEquirectangularShader();
  let envRT: THREE.WebGLRenderTarget | null = null;
  const hdrTimer = pmremGenerator
    ? window.setTimeout(() => {
        if (disposed) return;
        new HDRLoader()
          .loadAsync("/textures/ocean_day_sky.hdr")
          .then((hdrTex) => {
            if (disposed) {
              hdrTex.dispose();
              return;
            }
            hdrTex.mapping = THREE.EquirectangularReflectionMapping;
            envRT = pmremGenerator.fromEquirectangular(hdrTex);
            scene.environment = envRT.texture;
            hdrTex.dispose();
          })
          .catch(() => {
            // Fallback gracefully to directional/hemisphere lighting
          });
      }, 600)
    : 0;

  const initAspect = initW / initH;
  const resolveOnboardingFov = (aspect: number, harborW: number) => {
    const narrowFactor = THREE.MathUtils.clamp((1.05 - aspect) / 0.6, 0, 1);
    const heroFov = THREE.MathUtils.lerp(35, 55, narrowFactor);
    const isoFov = THREE.MathUtils.lerp(26, 40, narrowFactor);
    return THREE.MathUtils.lerp(heroFov, isoFov, harborW);
  };
  const resolveFov = (aspect: number) => {
    if (cameraMode !== "authPanel") {
      return resolveOnboardingFov(aspect, currentHarborWeight);
    }
    const baseHalfTan = Math.tan(THREE.MathUtils.degToRad(14));
    const adjustedHalfTan = baseHalfTan / Math.max(0.68, Math.min(1, aspect * 0.96));
    return THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(Math.atan(adjustedHalfTan) * 2), 28, 39);
  };

  let targetRouteWeight = 0;
  let targetHarborWeight = 0;
  let targetFlowProgress = 0;
  let targetRegisterWeight =
    cameraMode === "authPanel" && initialAuthView === "daftar" ? 1 : 0;
  let targetLighthouseWeight =
    cameraMode === "authPanel" && initialAuthView === "lupa" ? 1 : 0;
  let targetFaqWeight = 0;
  let currentRouteWeight = targetRouteWeight;
  let currentHarborWeight = targetHarborWeight;
  let currentFlowProgress = targetFlowProgress;
  let currentRegisterWeight = targetRegisterWeight;
  let currentLighthouseWeight = targetLighthouseWeight;
  let currentFaqWeight = 0;

  const camera = new THREE.PerspectiveCamera(resolveFov(initAspect), initAspect, 0.5, 180);

  // Materials + Undulating 3D Ocean Surface Mesh
  const reg = createMaterialRegistry(initialDark);

  const oceanSize = 180;
  const oceanSegs = isMobile ? 28 : 44;
  const oceanTileStep = oceanSize / oceanSegs;
  const oceanGeo = new THREE.PlaneGeometry(oceanSize, oceanSize, oceanSegs, oceanSegs);
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanMesh = new THREE.Mesh(oceanGeo, reg.oceanMat);
  oceanMesh.receiveShadow = true;
  scene.add(oceanMesh);
  reg.disposables.geometries.push(oceanGeo);

  const oceanFx = applyOceanWaveAndMoonShader(reg.oceanMat, initialDark ? 1 : 0);

  // Soft night-time water reflections beneath harbor, registration pier, and lighthouse lamps
  // (lightweight additive ripple planes with zero extra PointLights)
  const dockReflectionTex = createWaterReflectionTexture(reg);
  const dockReflections: WaterReflectionPatchHandle[] = [];
  const addDockReflection = (
    origin: THREE.Vector3,
    dx: number,
    dz: number,
    color: string,
    width: number,
    depth: number,
    maxOpacity: number,
    phase: number,
  ) => {
    const patch = createWaterReflectionPatch(reg, dockReflectionTex, {
      color,
      width,
      depth,
      maxOpacity,
      phase,
    });
    patch.mesh.position.set(origin.x + dx, 0.08, origin.z + dz);
    scene.add(patch.mesh);
    dockReflections.push(patch);
  };

  // Harbor quay lamp & IoT scale pier water reflections
  addDockReflection(HARBOR_HUB_ORIGIN, -1.6, 5.4, "#fbbf24", 4.6, 3.2, 0.28, 0.4);
  addDockReflection(HARBOR_HUB_ORIGIN, 4.4, 3.9, "#fbbf24", 4.4, 3.0, 0.26, 1.5);
  addDockReflection(HARBOR_HUB_ORIGIN, 1.2, 4.4, "#38bdf8", 3.6, 2.6, 0.2, 2.3);
  // Registration pier & lighthouse quay water reflections
  addDockReflection(REGISTER_HUB_ORIGIN, 0.4, 4.6, "#fbbf24", 4.4, 3.0, 0.26, 0.9);
  addDockReflection(LIGHTHOUSE_HUB_ORIGIN, 0.6, 5.2, "#fde68a", 5.4, 3.8, 0.3, 1.9);

  // Lights aligned with reference diorama diagonal shadow angle (upper-left -> lower-right)
  const hemiLight = new THREE.HemisphereLight(DAY_HEMI_SKY, DAY_HEMI_GROUND, 1.2);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(DAY_SUN_COL, 2.3);
  sunLight.castShadow = !isSoftwareWebGL;
  const shadowSize = isMobile ? 512 : 1024;
  sunLight.shadow.mapSize.set(shadowSize, shadowSize);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 70;
  sunLight.shadow.camera.left = -20;
  sunLight.shadow.camera.right = 20;
  sunLight.shadow.camera.top = 20;
  sunLight.shadow.camera.bottom = -20;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.03;
  scene.add(sunLight);
  scene.add(sunLight.target);

  const fillLight = new THREE.DirectionalLight("#bae6fd", 0.38);
  fillLight.position.set(16, 12, 18);
  scene.add(fillLight);

  // Lazy-built scene hubs to keep each startup frame under 50ms (low TBT)
  let heroEnvironment: ReturnType<typeof buildHeroEnvironment> | null = null;
  let seaRoutePath: ReturnType<typeof buildSeaRoutePath> | null = null;
  let heroShip: ReturnType<typeof buildHeroShipDiorama> | null = null;
  let registrationDesk: ReturnType<typeof buildRegistrationDeskDiorama> | null = null;
  let portHarbor: ReturnType<typeof buildPortHarborDiorama> | null = null;
  let lighthouse: ReturnType<typeof buildLighthouseDiorama> | null = null;

  const ensureSeaRoutePath = () => {
    if (seaRoutePath || cameraMode !== "onboarding") return seaRoutePath;
    seaRoutePath = buildSeaRoutePath(reg, HARBOR_HUB_ORIGIN, LIGHTHOUSE_HUB_ORIGIN);
    scene.add(seaRoutePath.group);
    return seaRoutePath;
  };

  const ensurePortHarbor = () => {
    if (portHarbor || cameraMode === "authPanel") return portHarbor;
    portHarbor = buildPortHarborDiorama(reg);
    scene.add(portHarbor.group);
    applyAnimeCelStyle([portHarbor.group], reg);
    applyDioramaTheme(reg, currentNight >= 0.5);
    return portHarbor;
  };

  const ensureLighthouse = () => {
    if (lighthouse) return lighthouse;
    lighthouse = buildLighthouseDiorama(reg);
    lighthouse.group.visible = cameraMode === "authPanel" && initialAuthView === "lupa";
    scene.add(lighthouse.group);
    applyAnimeCelStyle([lighthouse.group], reg);
    applyDioramaTheme(reg, currentNight >= 0.5);
    lighthouse.setNightAmount(currentNight);
    return lighthouse;
  };

  let targetNight = initialDark ? 1 : 0;
  let currentNight = targetNight;
  let lastAppliedDark = initialDark;
  applyDioramaTheme(reg, initialDark);

  const currentPos = new THREE.Vector3();
  const currentLook = new THREE.Vector3();
  const desiredPos = new THREE.Vector3();
  const desiredLook = new THREE.Vector3();

  const shipPosVec = new THREE.Vector3(1.2, 0, 0.8);
  const shipTanVec = new THREE.Vector3(1, 0, 0);
  const projVec = new THREE.Vector3();
  let lastRouteVisibility = 0;

  // Pre-allocated scratch vectors & colors to avoid per-frame GC allocations
  const scratchAuthMasukPos = new THREE.Vector3(-14.5, 22.8, 20.8);
  const scratchAuthMasukLook = new THREE.Vector3(0.4, 0.4, -2.1);
  const scratchAuthDaftarPos = new THREE.Vector3(
    REGISTER_HUB_ORIGIN.x - 16.5,
    26.2,
    REGISTER_HUB_ORIGIN.z + 22.8,
  );
  const scratchAuthDaftarLook = new THREE.Vector3(
    REGISTER_HUB_ORIGIN.x - 0.5,
    0.9,
    REGISTER_HUB_ORIGIN.z - 2.0,
  );
  const scratchAuthLupaPos = new THREE.Vector3(
    LIGHTHOUSE_HUB_ORIGIN.x - 14.5,
    23.5,
    LIGHTHOUSE_HUB_ORIGIN.z + 20.5,
  );
  const scratchAuthLupaLook = new THREE.Vector3(
    LIGHTHOUSE_HUB_ORIGIN.x + 0.4,
    1.2,
    LIGHTHOUSE_HUB_ORIGIN.z - 2.2,
  );

  const scratchHeroPos = new THREE.Vector3();
  const scratchHeroLook = new THREE.Vector3();
  const scratchHarborOverviewPos = new THREE.Vector3();
  const scratchHarborOverviewLook = new THREE.Vector3();
  const scratchStage1Pos = new THREE.Vector3();
  const scratchStage1Look = new THREE.Vector3();
  const scratchStage2Pos = new THREE.Vector3();
  const scratchStage2Look = new THREE.Vector3();
  const scratchStage3Pos = new THREE.Vector3();
  const scratchStage3Look = new THREE.Vector3();
  const scratchHarborPos = new THREE.Vector3();
  const scratchHarborLook = new THREE.Vector3();
  const scratchRolesOverviewPos = new THREE.Vector3();
  const scratchRolesOverviewLook = new THREE.Vector3();
  const scratchLighthouseArrivePos = new THREE.Vector3();
  const scratchLighthouseArriveLook = new THREE.Vector3();
  const scratchLighthousePos = new THREE.Vector3();
  const scratchLighthouseLook = new THREE.Vector3();
  const scratchFaqPos = new THREE.Vector3();
  const scratchFaqLook = new THREE.Vector3();

  const twilightFogCol = new THREE.Color("#9d5c63");
  const twilightSunCol = new THREE.Color("#fb923c");
  const scratchSkyCol = new THREE.Color();

  const computeCameraTargets = (
    routeW: number,
    harborW: number,
    registerW: number,
    lighthouseW: number,
    faqW: number,
  ) => {
    if (cameraMode === "authPanel") {
      // Clean direct blend among Masuk (Ship), Daftar (Loket Pendaftaran), and Lupa (Mercusuar)
      const masukW = Math.max(0, 1 - registerW - lighthouseW);
      desiredPos
        .set(0, 0, 0)
        .addScaledVector(scratchAuthMasukPos, masukW)
        .addScaledVector(scratchAuthDaftarPos, registerW)
        .addScaledVector(scratchAuthLupaPos, lighthouseW);
      desiredLook
        .set(0, 0, 0)
        .addScaledVector(scratchAuthMasukLook, masukW)
        .addScaledVector(scratchAuthDaftarLook, registerW)
        .addScaledVector(scratchAuthLupaLook, lighthouseW);
      return;
    }

    const mobile = window.innerWidth <= 920 || camera.aspect < 0.95;

    // 1. Hero ship low water-level view
    if (mobile) {
      scratchHeroPos.set(1.2, 3.6, 26.8);
      scratchHeroLook.set(1.2, 5.2, 0.8);
    } else {
      scratchHeroPos.set(-4.8, 4.1, 17.6);
      scratchHeroLook.set(-2.6, 3.9, -2.5);
    }

    // 2. Section 2 Harbor quay & T-pier fishing port — camera moves directly to each stage's activity on scroll
    if (mobile) {
      scratchHarborOverviewPos.set(HARBOR_HUB_ORIGIN.x - 26.5, 44.0, HARBOR_HUB_ORIGIN.z + 39.0);
      scratchHarborOverviewLook.set(HARBOR_HUB_ORIGIN.x + 1.5, 1.2, HARBOR_HUB_ORIGIN.z + 0.5);
      scratchStage1Pos.set(HARBOR_HUB_ORIGIN.x - 17.5, 22.0, HARBOR_HUB_ORIGIN.z + 19.5);
      scratchStage1Look.set(HARBOR_HUB_ORIGIN.x - 5.8, 1.4, HARBOR_HUB_ORIGIN.z - 0.5);
      scratchStage2Pos.set(HARBOR_HUB_ORIGIN.x - 12.5, 20.5, HARBOR_HUB_ORIGIN.z + 18.0);
      scratchStage2Look.set(HARBOR_HUB_ORIGIN.x - 2.2, 1.5, HARBOR_HUB_ORIGIN.z - 0.7);
      scratchStage3Pos.set(HARBOR_HUB_ORIGIN.x - 14.8, 23.5, HARBOR_HUB_ORIGIN.z + 21.5);
      scratchStage3Look.set(HARBOR_HUB_ORIGIN.x - 1.2, 1.6, HARBOR_HUB_ORIGIN.z - 1.0);
    } else {
      scratchHarborOverviewPos.set(HARBOR_HUB_ORIGIN.x - 24.0, 33.0, HARBOR_HUB_ORIGIN.z + 32.0);
      scratchHarborOverviewLook.set(HARBOR_HUB_ORIGIN.x - 1.5, 0.6, HARBOR_HUB_ORIGIN.z + 0.8);
      scratchStage1Pos.set(HARBOR_HUB_ORIGIN.x - 15.5, 15.5, HARBOR_HUB_ORIGIN.z + 14.5);
      scratchStage1Look.set(HARBOR_HUB_ORIGIN.x - 6.0, 1.3, HARBOR_HUB_ORIGIN.z - 0.6);
      scratchStage2Pos.set(HARBOR_HUB_ORIGIN.x - 11.2, 14.8, HARBOR_HUB_ORIGIN.z + 13.8);
      scratchStage2Look.set(HARBOR_HUB_ORIGIN.x - 2.5, 1.4, HARBOR_HUB_ORIGIN.z - 0.7);
      scratchStage3Pos.set(HARBOR_HUB_ORIGIN.x - 13.5, 17.2, HARBOR_HUB_ORIGIN.z + 16.8);
      scratchStage3Look.set(HARBOR_HUB_ORIGIN.x - 1.6, 1.6, HARBOR_HUB_ORIGIN.z - 1.0);
    }

    const tStage1 = THREE.MathUtils.smoothstep(currentFlowProgress, 0.0, 0.16);
    const tStage2 = THREE.MathUtils.smoothstep(currentFlowProgress, 0.28, 0.52);
    const tStage3 = THREE.MathUtils.smoothstep(currentFlowProgress, 0.64, 0.88);

    scratchHarborPos
      .copy(scratchHarborOverviewPos)
      .lerp(scratchStage1Pos, tStage1)
      .lerp(scratchStage2Pos, tStage2)
      .lerp(scratchStage3Pos, tStage3);
    scratchHarborLook
      .copy(scratchHarborOverviewLook)
      .lerp(scratchStage1Look, tStage1)
      .lerp(scratchStage2Look, tStage2)
      .lerp(scratchStage3Look, tStage3);

    // 3. Section 3 Roles (#peran): overhead top-down dotted sea map following ship from harbor toward lighthouse
    if (mobile) {
      scratchRolesOverviewPos.set(shipPosVec.x - 0.5, 68.0, shipPosVec.z + 7.5);
      scratchRolesOverviewLook.set(shipPosVec.x, 0.2, shipPosVec.z - 0.6);
      scratchLighthouseArrivePos.set(LIGHTHOUSE_HUB_ORIGIN.x - 16.5, 28.0, LIGHTHOUSE_HUB_ORIGIN.z + 25.0);
      scratchLighthouseArriveLook.set(LIGHTHOUSE_HUB_ORIGIN.x - 0.5, 1.4, LIGHTHOUSE_HUB_ORIGIN.z + 1.4);
      scratchFaqPos.set(LIGHTHOUSE_HUB_ORIGIN.x - 14.0, 29.5, LIGHTHOUSE_HUB_ORIGIN.z + 25.5);
      scratchFaqLook.set(LIGHTHOUSE_HUB_ORIGIN.x, 1.0, LIGHTHOUSE_HUB_ORIGIN.z - 0.8);
    } else {
      scratchRolesOverviewPos.set(shipPosVec.x - 1.2, 56.0, shipPosVec.z + 6.2);
      scratchRolesOverviewLook.set(shipPosVec.x - 0.8, 0.2, shipPosVec.z - 0.8);
      scratchLighthouseArrivePos.set(LIGHTHOUSE_HUB_ORIGIN.x - 14.5, 22.0, LIGHTHOUSE_HUB_ORIGIN.z + 19.8);
      scratchLighthouseArriveLook.set(LIGHTHOUSE_HUB_ORIGIN.x - 4.2, 1.2, LIGHTHOUSE_HUB_ORIGIN.z + 1.8);
      scratchFaqPos.set(LIGHTHOUSE_HUB_ORIGIN.x - 10.2, 23.8, LIGHTHOUSE_HUB_ORIGIN.z + 21.6);
      scratchFaqLook.set(LIGHTHOUSE_HUB_ORIGIN.x + 2.4, 1.1, LIGHTHOUSE_HUB_ORIGIN.z + 0.3);
    }

    const settleLighthouse = THREE.MathUtils.smoothstep(routeW, 0.82, 1.0);
    scratchLighthousePos.copy(scratchRolesOverviewPos).lerp(scratchLighthouseArrivePos, settleLighthouse);
    scratchLighthouseLook.copy(scratchRolesOverviewLook).lerp(scratchLighthouseArriveLook, settleLighthouse);

    desiredPos
      .copy(scratchHeroPos)
      .lerp(scratchHarborPos, harborW)
      .lerp(scratchLighthousePos, lighthouseW)
      .lerp(scratchFaqPos, faqW);
    desiredLook
      .copy(scratchHeroLook)
      .lerp(scratchHarborLook, harborW)
      .lerp(scratchLighthouseLook, lighthouseW)
      .lerp(scratchFaqLook, faqW);
  };

  const syncLightsAndTheme = (nightAmt: number) => {
    const isDarkNow = nightAmt >= 0.5;
    if (isDarkNow !== lastAppliedDark) {
      lastAppliedDark = isDarkNow;
      applyDioramaTheme(reg, isDarkNow);
    }

    const twilightAmt = Math.sin(nightAmt * Math.PI);
    scratchSkyCol
      .copy(DAY_FOG)
      .lerp(NIGHT_FOG, nightAmt)
      .lerp(twilightFogCol, twilightAmt * 0.35);
    fog.color.copy(scratchSkyCol);
    fog.density =
      cameraMode === "onboarding"
        ? THREE.MathUtils.lerp(
            THREE.MathUtils.lerp(0.0038, 0.011, currentHarborWeight),
            0.0024,
            currentLighthouseWeight * (1 - currentFaqWeight),
          )
        : 0.011;
    (scene.background as THREE.Color).copy(scratchSkyCol);

    scene.environmentIntensity = THREE.MathUtils.lerp(0.92, 0.28, nightAmt);

    sunLight.color
      .copy(DAY_SUN_COL)
      .lerp(NIGHT_SUN_COL, nightAmt)
      .lerp(twilightSunCol, twilightAmt * 0.55);
    sunLight.intensity = THREE.MathUtils.lerp(2.3, 1.15, nightAmt);

    hemiLight.color.copy(DAY_HEMI_SKY).lerp(NIGHT_HEMI_SKY, nightAmt);
    hemiLight.groundColor.copy(DAY_HEMI_GROUND).lerp(NIGHT_HEMI_GROUND, nightAmt);
    hemiLight.intensity = THREE.MathUtils.lerp(1.22, 0.7, nightAmt);

    fillLight.intensity = THREE.MathUtils.lerp(0.38, 0.22, nightAmt);

    oceanFx.setNightAmount(nightAmt);
    heroShip?.setNightAmount(nightAmt);
    lighthouse?.setNightAmount(nightAmt);

    // Subtle twilight toning for Sections 3 & 4 without hiding the lighthouse
    const depthDim = 1 - currentLighthouseWeight * 0.14;
    sunLight.intensity *= depthDim;
    hemiLight.intensity *= depthDim;
  };

  computeCameraTargets(
    currentRouteWeight,
    currentHarborWeight,
    currentRegisterWeight,
    currentLighthouseWeight,
    currentFaqWeight,
  );
  currentPos.copy(desiredPos);
  currentLook.copy(desiredLook);
  camera.position.copy(currentPos);
  camera.lookAt(currentLook);
  syncLightsAndTheme(currentNight);

  const snapLightAndOcean = (elapsed: number) => {
    sunLight.target.position.copy(currentLook);
    sunLight.target.updateMatrixWorld();
    sunLight.position.set(currentLook.x - 19, 23, currentLook.z - 5);

    oceanMesh.position.set(
      Math.round(currentLook.x / oceanTileStep) * oceanTileStep,
      0,
      Math.round(currentLook.z / oceanTileStep) * oceanTileStep,
    );

    // GPU vertex waves + moonlight shimmer + soft dock water reflections (zero CPU vertex loops)
    oceanFx.setTime(elapsed);
    for (const patch of dockReflections) {
      patch.update(elapsed, currentNight);
    }

    if (reg.oceanMat.map) {
      reg.oceanMat.map.offset.set(elapsed * 0.008, elapsed * 0.005);
    }
    if (reg.oceanMat.bumpMap) {
      reg.oceanMat.bumpMap.offset.set(-elapsed * 0.014, elapsed * 0.01);
    }
  };
  snapLightAndOcean(0);

  let rafId = 0;
  let disposed = false;
  const startTime = performance.now();

  const renderFrame = (now: number) => {
    if (disposed) return;
    const elapsed = reducedMotion ? 0 : (now - startTime) * 0.001;

    currentRouteWeight = THREE.MathUtils.lerp(currentRouteWeight, targetRouteWeight, 0.065);
    currentHarborWeight = THREE.MathUtils.lerp(currentHarborWeight, targetHarborWeight, 0.055);
    currentFlowProgress = THREE.MathUtils.lerp(currentFlowProgress, targetFlowProgress, 0.085);
    currentRegisterWeight = THREE.MathUtils.lerp(
      currentRegisterWeight,
      targetRegisterWeight,
      0.09,
    );
    currentLighthouseWeight = THREE.MathUtils.lerp(
      currentLighthouseWeight,
      targetLighthouseWeight,
      0.09,
    );
    currentFaqWeight = THREE.MathUtils.lerp(currentFaqWeight, targetFaqWeight, 0.09);
    currentNight = THREE.MathUtils.lerp(currentNight, targetNight, 0.045);

    // Phase A (Hero -> #alur): Sail directly from open sea into harbor outer-pier berth
    // Phase B (#peran): Sail from harbor berth along the 3D dotted sea map across the 3 role waypoints
    if (cameraMode === "onboarding" && heroShip) {
      if (currentLighthouseWeight > 0.02 || targetLighthouseWeight > 0.02 || currentRouteWeight > 0.005) {
        ensureSeaRoutePath();
      }
      if (currentRouteWeight <= 0.005 || !seaRoutePath) {
        const sailT = THREE.MathUtils.smoothstep(currentHarborWeight, 0.02, 0.96);
        const invT = 1 - sailT;
        const shipX =
          invT * invT * 1.2 +
          2 * invT * sailT * 22.0 +
          sailT * sailT * (HARBOR_HUB_ORIGIN.x - 12.7);
        const shipZ =
          invT * invT * 0.8 +
          2 * invT * sailT * -24.0 +
          sailT * sailT * (HARBOR_HUB_ORIGIN.z - 1.6);
        shipPosVec.set(shipX, 0, shipZ);
        heroShip.group.position.set(shipX, 0, shipZ);
        heroShip.group.rotation.y = THREE.MathUtils.lerp(0, Math.PI * 0.5 - 0.08, sailT);
        heroShip.group.scale.setScalar(THREE.MathUtils.lerp(1.0, 0.86, sailT));
      } else {
        const roleT = THREE.MathUtils.clamp(currentRouteWeight, 0, 1);
        seaRoutePath.samplePoint(roleT, shipPosVec);
        seaRoutePath.sampleTangent(roleT, shipTanVec);
        heroShip.group.position.set(shipPosVec.x, 0, shipPosVec.z);
        const tangentYaw = Math.atan2(-shipTanVec.z, shipTanVec.x);
        const currentYaw = heroShip.group.rotation.y;
        const deltaYaw =
          ((((tangentYaw - currentYaw + Math.PI) % (Math.PI * 2)) + Math.PI * 2) %
            (Math.PI * 2)) -
          Math.PI;
        heroShip.group.rotation.y = currentYaw + deltaYaw * 0.14;
        heroShip.group.scale.setScalar(0.86);
      }

      if (seaRoutePath) {
        lastRouteVisibility =
          THREE.MathUtils.smoothstep(currentLighthouseWeight, 0.08, 0.3) *
          (1 - THREE.MathUtils.smoothstep(currentFaqWeight, 0.25, 0.75));
        seaRoutePath.update(currentRouteWeight, elapsed, lastRouteVisibility);
      }
    }

    computeCameraTargets(
      currentRouteWeight,
      currentHarborWeight,
      currentRegisterWeight,
      currentLighthouseWeight,
      currentFaqWeight,
    );
    currentPos.lerp(desiredPos, 0.07);
    currentLook.lerp(desiredLook, 0.07);
    camera.position.copy(currentPos);
    camera.lookAt(currentLook);
    camera.updateMatrixWorld();

    if (cameraMode === "onboarding" && seaRoutePath && lastRouteVisibility > 0.01) {
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      const points = seaRoutePath.waypointPositions.map((wp) => {
        projVec.copy(wp).project(camera);
        return {
          x: (projVec.x * 0.5 + 0.5) * w,
          y: (-projVec.y * 0.5 + 0.5) * h,
          visible: projVec.z >= -1 && projVec.z <= 1,
        };
      });
      window.dispatchEvent(
        new CustomEvent("fishpro:role-waypoints", {
          detail: {
            points,
            visibility: lastRouteVisibility,
          },
        }),
      );
    }

    if (cameraMode === "onboarding") {
      const targetFov = resolveOnboardingFov(camera.aspect, currentHarborWeight);
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = targetFov;
        camera.updateProjectionMatrix();
      }
    }

    snapLightAndOcean(elapsed);
    syncLightsAndTheme(currentNight);

    if (!reducedMotion) {
      heroEnvironment?.update(
        elapsed,
        currentNight,
        Math.max(0, 1 - currentHarborWeight * 1.4),
      );
      heroShip?.update(elapsed);
      registrationDesk?.update(elapsed);
    }

    const isMobileNow = window.innerWidth <= 920 || camera.aspect < 0.95;
    const needHarbor =
      cameraMode === "authPanel"
        ? false
        : isMobileNow
          ? currentHarborWeight > 0.04 || targetHarborWeight > 0.01
          : currentHarborWeight > 0.01 || targetHarborWeight > 0.01;
    if (needHarbor) ensurePortHarbor();
    if (portHarbor) {
      const showHarbor =
        cameraMode === "authPanel"
          ? false
          : isMobileNow
            ? currentHarborWeight > 0.04
            : true;
      portHarbor.group.visible = showHarbor;
      if (showHarbor && !reducedMotion) {
        portHarbor.update(
          elapsed,
          cameraMode === "onboarding" ? currentFlowProgress : undefined,
        );
      }
    }

    const showLighthouse =
      cameraMode === "authPanel"
        ? currentLighthouseWeight > 0.02 || targetLighthouseWeight > 0.02
        : (currentLighthouseWeight > 0.06 && currentRouteWeight > 0.72) ||
          currentFaqWeight > 0.06 ||
          targetFaqWeight > 0.06;
    if (showLighthouse) ensureLighthouse();
    if (lighthouse) {
      lighthouse.group.visible = showLighthouse;
      if (showLighthouse && !reducedMotion) {
        lighthouse.update(elapsed);
      }
    }

    renderer.render(scene, camera);
    if (!document.hidden) {
      rafId = window.requestAnimationFrame(renderFrame);
    } else {
      rafId = 0;
    }
  };

  let bootRafId = 0;
  let bootComplete = false;

  const onVisibilityChange = () => {
    if (disposed) return;
    if (document.hidden) {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    } else if (bootComplete && !rafId) {
      rafId = window.requestAnimationFrame(renderFrame);
    }
  };
  document.addEventListener("visibilitychange", onVisibilityChange);

  // Yield across rAF micro-stages so scene construction never creates a >50ms long task
  bootRafId = window.requestAnimationFrame(() => {
    if (disposed) return;
    if (cameraMode === "onboarding") {
      heroEnvironment = buildHeroEnvironment(reg);
      scene.add(heroEnvironment.group);
    } else {
      registrationDesk = buildRegistrationDeskDiorama(reg);
      scene.add(registrationDesk.group);
      applyAnimeCelStyle([registrationDesk.group], reg);
      if (initialAuthView === "lupa") ensureLighthouse();
    }

    bootRafId = window.requestAnimationFrame(() => {
      if (disposed) return;
      heroShip = buildHeroShipDiorama(reg);
      heroShip.setNightAmount(currentNight);
      scene.add(heroShip.group);
      applyAnimeCelStyle([heroShip.group], reg);
      applyDioramaTheme(reg, currentNight >= 0.5);

      bootRafId = window.requestAnimationFrame(() => {
        if (disposed) return;
        bootComplete = true;
        if (!document.hidden) {
          rafId = window.requestAnimationFrame(renderFrame);
        }
      });
    });
  });

  return {
    setThemeMode(isDark: boolean) {
      targetNight = isDark ? 1 : 0;
    },
    setScrollStage(
      harborWeight: number,
      lighthouseWeight: number,
      faqWeight: number,
      routeWeight = 0,
      flowProgress = 0,
    ) {
      targetRouteWeight = THREE.MathUtils.clamp(routeWeight, 0, 1);
      targetHarborWeight = THREE.MathUtils.clamp(harborWeight, 0, 1);
      targetFlowProgress = THREE.MathUtils.clamp(flowProgress, 0, 1);
      targetLighthouseWeight = THREE.MathUtils.clamp(lighthouseWeight, 0, 1);
      targetFaqWeight = THREE.MathUtils.clamp(faqWeight, 0, 1);
    },
    setAuthView(view: AuthDioramaView) {
      targetHarborWeight = 0;
      targetRegisterWeight = view === "daftar" ? 1 : 0;
      targetLighthouseWeight = view === "lupa" ? 1 : 0;
      targetFaqWeight = 0;
    },
    resize(width: number, height: number) {
      if (disposed || width <= 0 || height <= 0) return;
      const mobile = window.innerWidth <= 920;
      const aspect = width / height;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
      renderer.setSize(width, height, false);
      camera.fov = resolveFov(aspect);
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
    },
    dispose() {
      disposed = true;
      if (hdrTimer) window.clearTimeout(hdrTimer);
      if (bootRafId) window.cancelAnimationFrame(bootRafId);
      if (rafId) window.cancelAnimationFrame(rafId);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      envRT?.dispose();
      pmremGenerator?.dispose();
      disposeGroupResources(reg);
      renderer.dispose();
    },
  };
}

if (import.meta.hot) {
  import.meta.hot.accept((newMod) => {
    if (newMod?.mountIsometricDiorama) {
      window.dispatchEvent(
        new CustomEvent("fishpro:diorama-hmr", {
          detail: newMod.mountIsometricDiorama,
        }),
      );
    }
  });
}
