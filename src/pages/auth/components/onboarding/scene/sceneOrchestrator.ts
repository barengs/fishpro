import { prefersReducedMotion } from "./types";
import { createOceanScene } from "./createOceanScene";
import { createHarborAndScale } from "./harborAndScale";
import { createFishSchool } from "./fishSchool";
import { initScrollStory } from "./scrollTimeline";
import { loadRealisticAssets } from "./loadRealisticAssets";

export function mountOceanExperience(
  canvas: HTMLCanvasElement,
  onContextLost: () => void,
): () => void {
  const reduced = prefersReducedMotion();
  const controller = createOceanScene(canvas, reduced, onContextLost);
  const harbor = createHarborAndScale();
  const fishSchool = createFishSchool(controller.metrics.fishCount);

  controller.scene.add(harbor.group);
  controller.scene.add(fishSchool.group);

  const story = initScrollStory(controller, reduced);
  const assets = loadRealisticAssets(controller, harbor, fishSchool);

  const unregisterFrame = controller.registerFrameHook((elapsed) => {
    harbor.update(elapsed);
    fishSchool.update(elapsed);
  });

  const handleResize = () => {
    controller.resize(window.innerWidth, window.innerHeight);
    story.refresh();
  };

  window.addEventListener("resize", handleResize, { passive: true });

  return () => {
    window.removeEventListener("resize", handleResize);
    unregisterFrame();
    assets.dispose();
    story.dispose();
    controller.scene.remove(harbor.group);
    controller.scene.remove(fishSchool.group);
    harbor.dispose();
    fishSchool.dispose();
    controller.dispose();
  };
}
