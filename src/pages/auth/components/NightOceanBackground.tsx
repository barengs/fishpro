import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { useTheme } from "../../../components/theme/useTheme";
import { detectWebGLSupport } from "./onboarding/scene/types";

interface NightOceanBackgroundProps {
  diving?: boolean;
}

export function NightOceanBackground({ diving = false }: NightOceanBackgroundProps) {
  const { theme } = useTheme();
  const isNight = theme === "dark";
  const containerRef = useRef<HTMLDivElement>(null);
  const divingRef = useRef(diving);
  const targetNightRef = useRef(isNight ? 1 : 0);
  const onThemeUpdateRef = useRef<(() => void) | null>(null);
  const [webglFailed] = useState(
    () => typeof window !== "undefined" && !detectWebGLSupport(),
  );

  useEffect(() => {
    divingRef.current = diving;
  }, [diving]);

  useEffect(() => {
    targetNightRef.current = isNight ? 1 : 0;
    onThemeUpdateRef.current?.();
  }, [isNight]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof window === "undefined" || webglFailed) return;

    const reducedMotionMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    let prefersReduced = reducedMotionMq.matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: "high-performance",
        alpha: false,
      });
    } catch {
      container.classList.add("fallback");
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
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const nightSkyColor = new THREE.Color("#0a1640");
    const daySkyColor = new THREE.Color("#7cb8ff");
    const nightOceanColor = new THREE.Color("#123a86");
    const dayOceanColor = new THREE.Color("#2574db");
    const underwaterColor = new THREE.Color("#02081a");
    const surfaceSkyColor = new THREE.Color();
    const currentBgColor = (targetNightRef.current ? nightSkyColor : daySkyColor).clone();

    const scene = new THREE.Scene();
    scene.background = currentBgColor;
    const fog = new THREE.FogExp2(nightSkyColor.getHex(), 0.014);
    scene.fog = fog;

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.5, 400);
    const baseCameraPos = new THREE.Vector3(0, 5.2, 22);
    camera.position.copy(baseCameraPos);
    const lookTarget = new THREE.Vector3(0, 1.0, -30);
    camera.lookAt(lookTarget);

    // Pencahayaan siang & malam
    const hemiLight = new THREE.HemisphereLight("#284c9e", "#02081a", 0.55);
    scene.add(hemiLight);

    const mainLight = new THREE.DirectionalLight("#a8cbff", 2.2);
    mainLight.position.set(18, 28, -55);
    scene.add(mainLight);

    const rimLight = new THREE.DirectionalLight("#3b82f6", 0.75);
    rimLight.position.set(-22, 10, -25);
    scene.add(rimLight);

    // Bola langit (bulan saat malam / matahari saat siang)
    const celestialGeometry = new THREE.SphereGeometry(5.5, 24, 24);
    const celestialMaterial = new THREE.MeshBasicMaterial({
      color: "#eaf2ff",
      fog: false,
    });
    const celestialMesh = new THREE.Mesh(celestialGeometry, celestialMaterial);
    celestialMesh.position.set(28, 34, -145);
    scene.add(celestialMesh);

    const nightLightColor = new THREE.Color("#a8cbff");
    const dayLightColor = new THREE.Color("#fff3d6");
    const nightHemiSky = new THREE.Color("#284c9e");
    const dayHemiSky = new THREE.Color("#9bc7ff");
    const nightCelestialColor = new THREE.Color("#eaf2ff");
    const dayCelestialColor = new THREE.Color("#fff2c2");

    // Permukaan laut: plane 300x300 dengan 90x90 segmen
    const oceanGeometry = new THREE.PlaneGeometry(300, 300, 90, 90);
    oceanGeometry.rotateX(-Math.PI / 2);

    const oceanMaterial = new THREE.MeshStandardMaterial({
      color: "#123a86",
      roughness: 0.16,
      metalness: 0.4,
    });

    const oceanMesh = new THREE.Mesh(oceanGeometry, oceanMaterial);
    oceanMesh.position.set(0, 0, -40);
    scene.add(oceanMesh);

    const posAttr = oceanGeometry.attributes.position as THREE.BufferAttribute;
    const baseX = new Float32Array(posAttr.count);
    const baseZ = new Float32Array(posAttr.count);
    for (let i = 0; i < posAttr.count; i++) {
      baseX[i] = posAttr.getX(i);
      baseZ[i] = posAttr.getZ(i);
    }

    const updateWaves = (t: number) => {
      for (let i = 0; i < posAttr.count; i++) {
        const x = baseX[i];
        const z = baseZ[i];
        const y =
          Math.sin(x * 0.08 + t * 1.1) * 0.65 +
          Math.cos(z * 0.11 + t * 0.9) * 0.55 +
          Math.sin((x + z) * 0.055 + t * 1.45) * 0.35 +
          Math.cos((x - z) * 0.14 - t * 0.8) * 0.2;
        posAttr.setY(i, y);
      }
      posAttr.needsUpdate = true;
      oceanGeometry.computeVertexNormals();
    };

    // Inisialisasi posisi ombak awal (terlihat natural bahkan saat reduced-motion)
    updateWaves(0.5);

    const pointerTarget = { x: 0, y: 0 };
    const pointerCurrent = { x: 0, y: 0 };
    const handlePointerMove = (e: PointerEvent) => {
      if (prefersReduced) return;
      pointerTarget.x = (e.clientX / window.innerWidth - 0.5) * 2;
      pointerTarget.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("pointermove", handlePointerMove, { passive: true });

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(w, h, false);
    };
    window.addEventListener("resize", handleResize);

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let diveProgress = 0;
    let nightFactor = targetNightRef.current;

    const applyEnvironment = (nf: number, easedDive: number) => {
      // nf: 1 = malam, 0 = siang
      surfaceSkyColor.copy(daySkyColor).lerp(nightSkyColor, nf);
      currentBgColor.copy(surfaceSkyColor).lerp(underwaterColor, easedDive);
      scene.background = currentBgColor;
      fog.color.copy(currentBgColor);
      fog.density = 0.011 + nf * 0.003 + easedDive * 0.032;

      oceanMaterial.color.copy(dayOceanColor).lerp(nightOceanColor, nf);
      hemiLight.color.copy(dayHemiSky).lerp(nightHemiSky, nf);
      hemiLight.intensity = 1.05 - nf * 0.5;
      mainLight.color.copy(dayLightColor).lerp(nightLightColor, nf);
      mainLight.intensity = 2.7 - nf * 0.5;
      celestialMaterial.color.copy(dayCelestialColor).lerp(nightCelestialColor, nf);
      celestialMesh.position.set(
        28 - (1 - nf) * 44,
        34 + (1 - nf) * 10,
        -145,
      );
    };

    const renderFrame = (now: number) => {
      if (document.hidden) {
        rafId = 0;
        return;
      }

      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      if (!prefersReduced) {
        elapsed += dt;
        updateWaves(elapsed);
        pointerCurrent.x += (pointerTarget.x - pointerCurrent.x) * 0.05;
        pointerCurrent.y += (pointerTarget.y - pointerCurrent.y) * 0.05;
        nightFactor += (targetNightRef.current - nightFactor) * Math.min(1, dt * 4.5);
      } else {
        pointerCurrent.x = 0;
        pointerCurrent.y = 0;
        nightFactor = targetNightRef.current;
      }

      if (divingRef.current) {
        diveProgress = Math.min(1, diveProgress + (prefersReduced ? 1 : dt * 1.4));
      } else {
        diveProgress = Math.max(0, diveProgress - (prefersReduced ? 1 : dt * 2.0));
      }

      const easedDive = diveProgress * diveProgress * (3 - 2 * diveProgress);
      applyEnvironment(nightFactor, easedDive);

      const camX = baseCameraPos.x + pointerCurrent.x * 1.8;
      const camY = baseCameraPos.y - pointerCurrent.y * 0.7 - easedDive * 8.6;
      const camZ = baseCameraPos.z - easedDive * 4.0;
      camera.position.set(camX, camY, camZ);

      lookTarget.set(
        pointerCurrent.x * 0.8,
        1.0 - easedDive * 7.2,
        -30,
      );
      camera.lookAt(lookTarget);

      renderer.render(scene, camera);

      if (!prefersReduced || divingRef.current) {
        rafId = requestAnimationFrame(renderFrame);
      } else {
        rafId = 0;
      }
    };

    const startLoop = () => {
      if (rafId || document.hidden) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(renderFrame);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else {
        if (!prefersReduced) {
          startLoop();
        } else {
          applyEnvironment(targetNightRef.current, divingRef.current ? 1 : 0);
          renderer.render(scene, camera);
        }
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    const handleReducedChange = (e: MediaQueryListEvent) => {
      prefersReduced = e.matches;
      if (prefersReduced) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        applyEnvironment(targetNightRef.current, divingRef.current ? 1 : 0);
        renderer.render(scene, camera);
      } else {
        startLoop();
      }
    };
    reducedMotionMq.addEventListener("change", handleReducedChange);

    // Render frame pertama segera
    applyEnvironment(nightFactor, 0);
    renderer.render(scene, camera);
    onThemeUpdateRef.current = () => {
      if (prefersReduced) {
        nightFactor = targetNightRef.current;
        applyEnvironment(nightFactor, divingRef.current ? 1 : 0);
        renderer.render(scene, camera);
      } else {
        startLoop();
      }
    };
    if (!prefersReduced) {
      startLoop();
    }

    return () => {
      onThemeUpdateRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("resize", handleResize);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      reducedMotionMq.removeEventListener("change", handleReducedChange);

      oceanGeometry.dispose();
      oceanMaterial.dispose();
      celestialGeometry.dispose();
      celestialMaterial.dispose();
      renderer.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, [webglFailed]);

  return (
    <div className={`night-ocean-bg ${isNight ? "" : "is-day"}`} aria-hidden="true">
      <div
        ref={containerRef}
        className={`night-ocean-canvas ${webglFailed ? "fallback" : ""} ${isNight ? "" : "is-day"}`}
      />
      <div className="night-ocean-vignette" />
    </div>
  );
}
