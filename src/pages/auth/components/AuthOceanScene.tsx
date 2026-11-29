import { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { useTheme } from "../../../components/theme/useTheme";
import { detectWebGLSupport } from "./onboarding/scene/types";
import { createWaterAndSeabed } from "./onboarding/scene/waterAndSeabed";
import { createAuthRegisterPeopleScene } from "./authHarborRegisterScene";
import { createAuthLighthouseResetScene } from "./authLighthouseResetScene";

interface AuthOceanSceneProps {
  currentView: "masuk" | "daftar" | "lupa";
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

    vec3 zenith = mix(vec3(0.022, 0.082, 0.25), vec3(0.002, 0.006, 0.022), uNightFactor);
    vec3 midSky = mix(vec3(0.068, 0.215, 0.52), vec3(0.006, 0.018, 0.055), uNightFactor);
    midSky += vec3(0.08, 0.025, 0.06) * twilight;

    vec3 horizon = mix(vec3(0.24, 0.48, 0.78), vec3(0.014, 0.042, 0.115), uNightFactor);
    horizon += vec3(0.42, 0.17, 0.06) * twilight;

    vec3 col = mix(horizon, midSky, smoothstep(0.0, 0.24, max(y, 0.0)));
    col = mix(col, zenith, smoothstep(0.20, 0.78, max(y, 0.0)));

    // Sun glow & solar disc
    vec3 sunN = normalize(uSunDir);
    float sunVis = smoothstep(-0.08, 0.08, sunN.y);
    float sunDot = max(dot(dir, sunN), 0.0);
    vec3 sunGlowCol = mix(vec3(0.32, 0.54, 0.82), vec3(0.95, 0.36, 0.12), twilight);
    vec3 sunDiscCol = mix(vec3(1.0, 0.98, 0.92), vec3(1.0, 0.62, 0.25), twilight);
    col += sunGlowCol * pow(sunDot, 6.0) * 0.28 * sunVis;
    col += mix(vec3(1.0, 0.94, 0.84), vec3(1.0, 0.55, 0.20), twilight) * pow(sunDot, 64.0) * 0.65 * sunVis;
    col += sunDiscCol * smoothstep(0.9985, 0.9996, sunDot) * 1.8 * sunVis * smoothstep(-0.02, 0.06, y);

    // Moon glow & crisp silver lunar disc
    vec3 moonN = normalize(uMoonDir);
    float moonVis = smoothstep(-0.06, 0.10, moonN.y) * smoothstep(0.25, 0.85, uNightFactor);
    float moonDot = max(dot(dir, moonN), 0.0);
    col += vec3(0.18, 0.30, 0.55) * pow(moonDot, 10.0) * 0.34 * moonVis;
    col += vec3(0.75, 0.86, 1.0) * pow(moonDot, 120.0) * 0.55 * moonVis;
    col += vec3(0.95, 0.98, 1.0) * smoothstep(0.9990, 0.9996, moonDot) * 1.45 * moonVis * smoothstep(-0.01, 0.05, y);

    // Twinkling starfield at night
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

    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function disposeObject3D(obj: THREE.Object3D) {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.geometry?.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        if (!m) return;
        const std = m as THREE.MeshStandardMaterial;
        std.map?.dispose();
        std.normalMap?.dispose();
        std.roughnessMap?.dispose();
        std.metalnessMap?.dispose();
        std.emissiveMap?.dispose();
        m.dispose();
      });
    }
  });
}

export function AuthOceanScene({ currentView }: AuthOceanSceneProps) {
  const { theme } = useTheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const targetCameraPosRef = useRef(new THREE.Vector3(-1.8, 3.8, 14.5));
  const targetLookPosRef = useRef(new THREE.Vector3(0.4, 2.0, -11.5));
  const targetNightRef = useRef(theme === "dark" ? 1 : 0);
  const onThemeChangeRef = useRef<(() => void) | null>(null);
  const onViewChangeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    targetNightRef.current = theme === "dark" ? 1 : 0;
    onThemeChangeRef.current?.();
  }, [theme]);

  useEffect(() => {
    if (currentView === "daftar") {
      // Kamera berpindah mendekat ke dermaga & orang-orang yang sedang mendaftar
      targetCameraPosRef.current.set(-7.8, 3.3, -1.2);
      targetLookPosRef.current.set(-11.4, 2.2, -9.6);
    } else if (currentView === "lupa") {
      // Kamera berpindah menuju mercusuar dengan sorot cahaya berputar (Lupa Sandi)
      targetCameraPosRef.current.set(-14.2, 4.4, -3.2);
      targetLookPosRef.current.set(-18.5, 4.2, -14.0);
    } else {
      targetCameraPosRef.current.set(-1.8, 3.8, 14.5);
      targetLookPosRef.current.set(0.4, 2.0, -11.5);
    }
    onViewChangeRef.current?.();
  }, [currentView]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof window === "undefined") return;

    // On mobile (<= 900px) or software-only WebGL, keep lightweight coastal gradient
    const desktopMq = window.matchMedia("(min-width: 901px)");
    if (!desktopMq.matches || !detectWebGLSupport()) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: "high-performance",
        alpha: false,
        failIfMajorPerformanceCaveat: true,
      });
    } catch {
      return;
    }

    const canvas = renderer.domElement;
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    container.appendChild(canvas);

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    const fogColorDay = new THREE.Color("#73a8dd");
    const fogColorTwilight = new THREE.Color("#b36854");
    const fogColorNight = new THREE.Color("#091833");
    const fogColorCurrent = new THREE.Color("#73a8dd");
    const fog = new THREE.FogExp2(fogColorDay.getHex(), 0.0024);
    scene.fog = fog;
    scene.background = new THREE.Color("#0e1f4d");

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.2, 900);
    camera.position.copy(targetCameraPosRef.current);
    const lookTarget = targetLookPosRef.current.clone();
    camera.lookAt(lookTarget);

    const sunDirection = new THREE.Vector3(-0.32, 0.46, -0.83).normalize();
    const moonDirection = new THREE.Vector3(0.30, -0.38, -0.86).normalize();
    let nightFactor = targetNightRef.current;

    const skyGeo = new THREE.SphereGeometry(680, 24, 16);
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
      },
    });
    const skyMesh = new THREE.Mesh(skyGeo, skyMat);
    scene.add(skyMesh);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    pmremGenerator.compileEquirectangularShader();
    const envScene = new THREE.Scene();
    const envSky = new THREE.Mesh(skyGeo, skyMat);
    envScene.add(envSky);
    let currentEnvRT: THREE.WebGLRenderTarget | null = pmremGenerator.fromScene(envScene, 0.04);
    scene.environment = currentEnvRT.texture;
    scene.environmentIntensity = 0.72;

    const hemiLight = new THREE.HemisphereLight("#b8dcff", "#092140", 1.1);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight("#fff6e8", 3.1);
    sunLight.position.copy(sunDirection).multiplyScalar(42);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 90;
    sunLight.shadow.camera.left = -18;
    sunLight.shadow.camera.right = 18;
    sunLight.shadow.camera.top = 18;
    sunLight.shadow.camera.bottom = -18;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    const waterAndSeabed = createWaterAndSeabed(48, 24);
    scene.add(waterAndSeabed.waterMesh);
    scene.add(waterAndSeabed.seabedMesh);

    const shipAnchor = new THREE.Group();
    shipAnchor.position.set(0.6, 0.0, -11.5);
    shipAnchor.rotation.y = -0.52;
    scene.add(shipAnchor);

    // Dermaga pendaftaran & orang-orang yang sedang mendaftar (tujuan kamera saat Register)
    const registerPeopleScene = createAuthRegisterPeopleScene();
    scene.add(registerPeopleScene.group);

    // Mercusuar dengan sorot cahaya berputar (tujuan kamera saat Lupa Sandi)
    const lighthouseResetScene = createAuthLighthouseResetScene();
    scene.add(lighthouseResetScene.group);

    let disposed = false;
    let shipModel: THREE.Object3D | null = null;

    const gltfLoader = new GLTFLoader();
    const hdrLoader = new HDRLoader();

    const loadAssets = async () => {
      await MeshoptDecoder.ready;
      if (disposed) return;
      gltfLoader.setMeshoptDecoder(MeshoptDecoder);

      hdrLoader
        .loadAsync("/textures/ocean_day_sky.hdr")
        .then((hdrTex) => {
          if (disposed) {
            hdrTex.dispose();
            return;
          }
          hdrTex.mapping = THREE.EquirectangularReflectionMapping;
          const nextRT = pmremGenerator.fromEquirectangular(hdrTex);
          scene.environment = nextRT.texture;
          currentEnvRT?.dispose();
          currentEnvRT = nextRT;
          hdrTex.dispose();
          renderer.render(scene, camera);
        })
        .catch(() => {});

      gltfLoader
        .loadAsync("/models/ship.glb")
        .then((gltf) => {
          if (disposed) {
            disposeObject3D(gltf.scene);
            return;
          }
          gltf.scene.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
              child.castShadow = true;
              child.receiveShadow = true;
            }
          });
          shipModel = gltf.scene;
          shipAnchor.add(gltf.scene);
          renderer.render(scene, camera);
        })
        .catch(() => {});
    };
    void loadAssets();

    const handleResize = () => {
      if (!container || disposed) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      renderer.render(scene, camera);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    const clock = new THREE.Clock();
    let rafId = 0;
    let prevElapsed = 0;

    const hemiDaySky = new THREE.Color("#b8dcff");
    const hemiNightSky = new THREE.Color("#294a7d");
    const hemiDayGround = new THREE.Color("#092140");
    const hemiNightGround = new THREE.Color("#040b1a");
    const sunDayCol = new THREE.Color("#fff6e8");
    const sunTwilightCol = new THREE.Color("#ff9a52");
    const moonCol = new THREE.Color("#9cc4ff");

    const updateAtmosphere = (elapsed: number) => {
      const dt = Math.min(0.05, Math.max(0, elapsed - prevElapsed));
      prevElapsed = elapsed;

      const targetNight = targetNightRef.current;
      if (Math.abs(targetNight - nightFactor) > 0.0005) {
        const alpha = reducedMotion ? 1 : 1 - Math.exp(-dt * 1.55);
        nightFactor = THREE.MathUtils.lerp(nightFactor, targetNight, alpha);
      } else {
        nightFactor = targetNight;
      }

      const twilight = Math.sin(nightFactor * Math.PI);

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

      fogColorCurrent.copy(fogColorDay).lerp(fogColorNight, nightFactor);
      if (twilight > 0.01) {
        fogColorCurrent.lerp(fogColorTwilight, twilight * 0.55);
      }
      fog.color.copy(fogColorCurrent);
      fog.density = THREE.MathUtils.lerp(0.0024, 0.0027, nightFactor);
      (scene.background as THREE.Color).copy(fogColorCurrent);

      if (nightFactor < 0.65) {
        sunLight.position.copy(sunDirection).multiplyScalar(42);
        sunLight.color.copy(sunDayCol).lerp(sunTwilightCol, twilight);
      } else {
        sunLight.position.copy(moonDirection).multiplyScalar(42);
        sunLight.color.copy(sunTwilightCol).lerp(moonCol, THREE.MathUtils.clamp((nightFactor - 0.65) / 0.35, 0, 1));
      }

      const sunInt = THREE.MathUtils.lerp(3.1, 1.05, nightFactor) - twilight * 0.85;
      sunLight.intensity = Math.max(0.75, sunInt);
      hemiLight.color.copy(hemiDaySky).lerp(hemiNightSky, nightFactor);
      hemiLight.groundColor.copy(hemiDayGround).lerp(hemiNightGround, nightFactor);
      hemiLight.intensity = THREE.MathUtils.lerp(1.1, 0.6, nightFactor);
      scene.environmentIntensity = THREE.MathUtils.lerp(0.72, 0.34, nightFactor);
      renderer.toneMappingExposure = THREE.MathUtils.lerp(1.15, 0.95, nightFactor);
    };

    const renderStatic = () => {
      updateAtmosphere(0.8);
      camera.position.copy(targetCameraPosRef.current);
      lookTarget.copy(targetLookPosRef.current);
      camera.lookAt(lookTarget);
      registerPeopleScene.update(0.8, nightFactor);
      lighthouseResetScene.update(0.8, nightFactor);
      waterAndSeabed.update(0.8, camera.position, sunDirection, nightFactor, moonDirection);
      renderer.render(scene, camera);
    };

    onThemeChangeRef.current = () => {
      if (reducedMotion && !disposed) {
        nightFactor = targetNightRef.current;
        renderStatic();
      }
    };

    onViewChangeRef.current = () => {
      if (reducedMotion && !disposed) {
        renderStatic();
      }
    };

    const animate = () => {
      if (disposed) return;
      const elapsed = clock.getElapsedTime();

      updateAtmosphere(elapsed);
      waterAndSeabed.update(elapsed, camera.position, sunDirection, nightFactor, moonDirection);
      registerPeopleScene.update(elapsed, nightFactor);
      lighthouseResetScene.update(elapsed, nightFactor);

      shipAnchor.position.y = Math.sin(elapsed * 1.05) * 0.14;
      shipAnchor.rotation.z = Math.sin(elapsed * 0.85 + 0.6) * 0.025;
      shipAnchor.rotation.x = Math.cos(elapsed * 0.7) * 0.014;

      // Transisi movement kamera halus menuju kapal (Masuk) atau orang mendaftar (Daftar)
      camera.position.lerp(targetCameraPosRef.current, 0.055);
      lookTarget.lerp(targetLookPosRef.current, 0.055);
      camera.lookAt(lookTarget);

      renderer.render(scene, camera);
      if (!reducedMotion) {
        rafId = requestAnimationFrame(animate);
      }
    };

    if (reducedMotion) {
      renderStatic();
    } else {
      rafId = requestAnimationFrame(animate);
    }

    return () => {
      disposed = true;
      onThemeChangeRef.current = null;
      onViewChangeRef.current = null;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      if (shipModel) {
        shipAnchor.remove(shipModel);
        disposeObject3D(shipModel);
      }
      scene.remove(registerPeopleScene.group);
      registerPeopleScene.dispose();
      scene.remove(lighthouseResetScene.group);
      lighthouseResetScene.dispose();
      waterAndSeabed.dispose();
      skyGeo.dispose();
      skyMat.dispose();
      currentEnvRT?.dispose();
      pmremGenerator.dispose();
      renderer.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="auth-ocean-backdrop"
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 1,
        pointerEvents: "none",
        background:
          "linear-gradient(180deg, #091a3e 0%, #173a7a 46%, #1f4f94 64%, #0b2452 100%)",
      }}
    >
      <div
        ref={containerRef}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
        }}
      />
      {/* Readability scrim so white quote & button maintain WCAG AA contrast over bright sky */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(180deg, rgba(5, 13, 28, 0.72) 0%, rgba(5, 13, 28, 0.36) 44%, rgba(5, 13, 28, 0.06) 72%, transparent 100%)",
        }}
      />
    </div>
  );
}
