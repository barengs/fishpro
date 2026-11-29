import * as THREE from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { OceanSceneController } from "./createOceanScene";

gsap.registerPlugin(ScrollTrigger);

export interface ScrollStoryHandle {
  refresh: () => void;
  dispose: () => void;
}

export function initScrollStory(
  controller: OceanSceneController,
  reducedMotion: boolean,
): ScrollStoryHandle {
  const { camera } = controller;

  const isNarrow = () => window.innerWidth < 768;

  // Continuous 1-scene spline from dusk surface -> dock scale -> underwater dive -> sandy seabed
  const buildCurves = () => {
    const narrow = isNarrow();
    const posPoints = [
      // 1. Hero: sunset ocean, left clear for text, ship & dock on right
      new THREE.Vector3(narrow ? -2.8 : -5.6, narrow ? 5.0 : 4.6, narrow ? 24.5 : 21.5),
      // 2. Tiga tahap: gliding closer to dock & digital scale ("38,2 kg")
      new THREE.Vector3(narrow ? 5.4 : 4.8, 2.55, narrow ? 1.8 : 0.4),
      // 2b. Transition dip toward water surface right beside dock
      new THREE.Vector3(narrow ? 3.2 : 2.6, 0.75, -5.2),
      // 3. Peran pengguna: diving beneath surface into darker blue water & fog
      new THREE.Vector3(narrow ? 1.0 : 0.4, -10.8, -14.5),
      // 4. FAQ: sandy seabed with fish school
      new THREE.Vector3(narrow ? 0.5 : -0.6, -20.0, -23.0),
    ];

    const lookPoints = [
      new THREE.Vector3(narrow ? 3.8 : 5.2, 1.5, -10.0),
      new THREE.Vector3(9.4, 1.72, -5.2),
      new THREE.Vector3(6.0, -2.5, -13.0),
      new THREE.Vector3(1.6, -11.8, -26.0),
      new THREE.Vector3(1.8, -21.2, -33.5),
    ];

    return {
      posCurve: new THREE.CatmullRomCurve3(posPoints, false, "catmullrom", 0.45),
      lookCurve: new THREE.CatmullRomCurve3(lookPoints, false, "catmullrom", 0.45),
    };
  };

  let curves = buildCurves();
  const targetPos = new THREE.Vector3();
  const targetLook = new THREE.Vector3();
  const currentLook = new THREE.Vector3();
  const scrollState = { progress: 0 };

  const applyCameraAt = (t: number, immediate: boolean) => {
    const clamped = THREE.MathUtils.clamp(t, 0, 1);
    curves.posCurve.getPointAt(clamped, targetPos);
    curves.lookCurve.getPointAt(clamped, targetLook);

    if (immediate) {
      camera.position.copy(targetPos);
      currentLook.copy(targetLook);
      camera.lookAt(currentLook);
    } else {
      camera.position.lerp(targetPos, 0.14);
      currentLook.lerp(targetLook, 0.14);
      camera.lookAt(currentLook);
    }
    controller.setScrollProgress(clamped);
  };

  // Place camera immediately at initial hero point
  applyCameraAt(0, true);

  if (reducedMotion) {
    return {
      refresh() {
        curves = buildCurves();
        applyCameraAt(0, true);
      },
      dispose() {},
    };
  }

  // Smooth GSAP ScrollTrigger bound to the entire onboarding <main>
  const mainEl = document.querySelector(".onboarding-page main");
  const scrollTrigger = ScrollTrigger.create({
    trigger: mainEl || document.body,
    start: "top top",
    end: "bottom bottom",
    scrub: 0.75,
    onUpdate: (self) => {
      scrollState.progress = self.progress;
    },
  });

  // Parallax text blocks at distinct speeds
  const parallaxTriggers: ScrollTrigger[] = [];
  const parallaxNodes = Array.from(
    document.querySelectorAll<HTMLElement>("[data-parallax]"),
  );

  parallaxNodes.forEach((node) => {
    const speed = Number.parseFloat(node.dataset.parallaxSpeed || "0.15");
    const shift = Math.round(speed * 130);
    const tween = gsap.fromTo(
      node,
      { "--parallax-y": `${shift * 0.45}px` } as gsap.TweenVars,
      {
        "--parallax-y": `${-shift}px`,
        ease: "none",
        scrollTrigger: {
          trigger: node,
          start: "top bottom",
          end: "bottom top",
          scrub: true,
        },
      } as gsap.TweenVars,
    );
    if (tween.scrollTrigger) {
      parallaxTriggers.push(tween.scrollTrigger);
    }
  });

  const unregisterHook = controller.registerFrameHook(() => {
    applyCameraAt(scrollState.progress, false);
  });

  const handleResize = () => {
    curves = buildCurves();
    ScrollTrigger.refresh();
  };
  window.addEventListener("resize", handleResize, { passive: true });

  return {
    refresh() {
      curves = buildCurves();
      ScrollTrigger.refresh();
    },
    dispose() {
      window.removeEventListener("resize", handleResize);
      unregisterHook();
      scrollTrigger.kill();
      parallaxTriggers.forEach((st) => st.kill());
    },
  };
}
