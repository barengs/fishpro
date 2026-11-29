import { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { createWaterAndSeabed } from "./onboarding/scene/waterAndSeabed";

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
  varying vec3 vWorldDir;

  void main() {
    vec3 dir = normalize(vWorldDir);
    float y = dir.y;

    vec3 zenith = vec3(0.022, 0.082, 0.25);
    vec3 midSky = vec3(0.068, 0.215, 0.52);
    vec3 horizon = vec3(0.24, 0.48, 0.78);

    vec3 col = mix(horizon, midSky, smoothstep(0.0, 0.24, max(y, 0.0)));
    col = mix(col, zenith, smoothstep(0.20, 0.78, max(y, 0.0)));

    float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
    col += vec3(0.32, 0.54, 0.82) * pow(sunDot, 6.0) * 0.28;
    col += vec3(1.0, 0.94, 0.84) * pow(sunDot, 64.0) * 0.65;
    col += vec3(1.0, 0.98, 0.92) * smoothstep(0.9985, 0.9996, sunDot) * 1.8;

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
  const containerRef = useRef<HTMLDivElement>(null);
  const targetLookXRef = useRef(0.3);

  useEffect(() => {
    if (currentView === "masuk") targetLookXRef.current = 0.35;
    else if (currentView === "daftar") targetLookXRef.current = -0.35;
    else targetLookXRef.current = 0.0;
  }, [currentView]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof window === "undefined") return;

    // On mobile (<= 900px), the panel is only a quick sliding curtain without copy; skip WebGL for instant transition
    const desktopMq = window.matchMedia("(min-width: 901px)");
    if (!desktopMq.matches) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: "high-performance",
        alpha: false,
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
    scene.fog = new THREE.FogExp2("#73a8dd", 0.0024);
    scene.background = new THREE.Color("#0e1f4d");

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.2, 900);
    camera.position.set(-1.8, 3.8, 14.5);
    const lookTarget = new THREE.Vector3(targetLookXRef.current, 2.2, -12.0);
    camera.lookAt(lookTarget);

    const sunDirection = new THREE.Vector3(-0.32, 0.46, -0.83).normalize();

    const skyGeo = new THREE.SphereGeometry(680, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
      vertexShader: SKY_VERTEX_SHADER,
      fragmentShader: SKY_FRAGMENT_SHADER,
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uSunDir: { value: sunDirection.clone() },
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

    const animate = () => {
      if (disposed) return;
      const elapsed = clock.getElapsedTime();

      waterAndSeabed.update(elapsed, camera.position, sunDirection);

      shipAnchor.position.y = Math.sin(elapsed * 1.05) * 0.14;
      shipAnchor.rotation.z = Math.sin(elapsed * 0.85 + 0.6) * 0.025;
      shipAnchor.rotation.x = Math.cos(elapsed * 0.7) * 0.014;

      lookTarget.x += (targetLookXRef.current - lookTarget.x) * 0.05;
      camera.lookAt(lookTarget);

      renderer.render(scene, camera);
      if (!reducedMotion) {
        rafId = requestAnimationFrame(animate);
      }
    };

    if (reducedMotion) {
      waterAndSeabed.update(0.8, camera.position, sunDirection);
      renderer.render(scene, camera);
    } else {
      rafId = requestAnimationFrame(animate);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      if (shipModel) {
        shipAnchor.remove(shipModel);
        disposeObject3D(shipModel);
      }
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
