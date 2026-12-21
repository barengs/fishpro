import * as THREE from "three";
import { type ThemeReactiveMaterials } from "./isometricHelpers";
import { buildPortHarborStructures, HARBOR_HUB_ORIGIN } from "./portHarborStructures";
import {
  animatePortHarborDiorama,
  buildPortHarborCranesAndCrew,
} from "./portHarborCranesAndCrew";

export interface PortHarborDioramaHandle {
  group: THREE.Group;
  setNightAmount: (nightAmt: number) => void;
  setLightingDirections: (sunDir: THREE.Vector3, moonDir: THREE.Vector3) => void;
  update: (elapsed: number, flowStage?: number) => void;
}

export { HARBOR_HUB_ORIGIN };

export function buildPortHarborDiorama(reg: ThemeReactiveMaterials): PortHarborDioramaHandle {
  const root = new THREE.Group();
  root.position.copy(HARBOR_HUB_ORIGIN);

  const structures = buildPortHarborStructures(reg, root);
  const crew = buildPortHarborCranesAndCrew(reg, root, structures.materials);

  return {
    group: root,
    setNightAmount(nightAmt: number) {
      structures.vessel2.setNightAmount(nightAmt);
    },
    setLightingDirections(sunDir: THREE.Vector3, moonDir: THREE.Vector3) {
      structures.vessel2.setLightingDirections(sunDir, moonDir);
    },
    update(elapsed: number, flowStage?: number) {
      animatePortHarborDiorama(elapsed, structures, crew, flowStage);
    },
  };
}
