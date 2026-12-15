import * as THREE from "three";
import type { ThemeReactiveMaterials } from "./isometricHelpers";

export interface SeaRoutePathHandle {
  group: THREE.Group;
  waypointPositions: THREE.Vector3[];
  waypointTs: number[];
  samplePoint: (t: number, target: THREE.Vector3) => THREE.Vector3;
  sampleTangent: (t: number, target: THREE.Vector3) => THREE.Vector3;
  update: (sailT: number, elapsed: number, visibility: number) => void;
}

const DOT_COUNT = 44;
const INSTANCE_DOT_COUNT = DOT_COUNT - 1;
const WAYPOINT_TS = [0.28, 0.56, 0.84];

export function buildSeaRoutePath(
  reg: ThemeReactiveMaterials,
  harborOrigin: THREE.Vector3,
  lighthouseOrigin: THREE.Vector3,
): SeaRoutePathHandle {
  const group = new THREE.Group();
  group.name = "SeaRouteMapPath";

  const berthPos = new THREE.Vector3(harborOrigin.x - 12.7, 0, harborOrigin.z - 1.6);
  const lighthouseApproachPos = new THREE.Vector3(
    lighthouseOrigin.x + 9.8,
    0,
    lighthouseOrigin.z + 2.0,
  );

  // Smooth forward departure from berth (-Z) curving gently left out to sea toward Lighthouse (#peran)
  const curve = new THREE.CatmullRomCurve3(
    [
      berthPos,
      new THREE.Vector3(berthPos.x - 3.2, 0, berthPos.z - 8.5),
      new THREE.Vector3(16.0, 0, -42.0),
      new THREE.Vector3(-2.0, 0, -37.0),
      new THREE.Vector3(-15.5, 0, -40.5),
      new THREE.Vector3(lighthouseOrigin.x + 3.8, 0, lighthouseOrigin.z + 10.6),
      lighthouseApproachPos,
    ],
    false,
    "catmullrom",
    0.5,
  );

  // Crisp anime cel-shaded dot + dark ink border ring
  const dotGeo = new THREE.CircleGeometry(0.3, 16);
  dotGeo.rotateX(-Math.PI / 2);

  const dotBorderGeo = new THREE.CircleGeometry(0.41, 16);
  dotBorderGeo.rotateX(-Math.PI / 2);

  const wpInnerGeo = new THREE.CircleGeometry(0.55, 24);
  wpInnerGeo.rotateX(-Math.PI / 2);

  const wpRingGeo = new THREE.RingGeometry(0.82, 1.15, 28);
  wpRingGeo.rotateX(-Math.PI / 2);

  const wpPulseGeo = new THREE.RingGeometry(1.25, 1.5, 28);
  wpPulseGeo.rotateX(-Math.PI / 2);

  reg.disposables.geometries.push(dotGeo, dotBorderGeo, wpInnerGeo, wpRingGeo, wpPulseGeo);

  const borderMat = new THREE.MeshBasicMaterial({
    color: "#112233",
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    toneMapped: false,
  });
  // White base material so InstancedMesh.setColorAt tints cleanly to upcoming/passed colors
  const instancedFillMat = new THREE.MeshBasicMaterial({
    color: "#ffffff",
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    toneMapped: false,
  });
  const upcomingDotMat = new THREE.MeshBasicMaterial({
    color: "#e0f2fe",
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    toneMapped: false,
  });
  const passedDotMat = new THREE.MeshBasicMaterial({
    color: "#fde047",
    transparent: true,
    opacity: 0.98,
    depthWrite: false,
    toneMapped: false,
  });
  const upcomingWpMat = new THREE.MeshBasicMaterial({
    color: "#7dd3fc",
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    toneMapped: false,
  });
  const passedWpMat = new THREE.MeshBasicMaterial({
    color: "#fbbf24",
    transparent: true,
    opacity: 1,
    depthWrite: false,
    toneMapped: false,
  });
  const pulseMat = new THREE.MeshBasicMaterial({
    color: "#fde047",
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
    toneMapped: false,
  });

  reg.disposables.materials.push(
    borderMat,
    instancedFillMat,
    upcomingDotMat,
    passedDotMat,
    upcomingWpMat,
    passedWpMat,
    pulseMat,
  );

  // Batch all 43 route dots + borders into 2 InstancedMesh draw calls instead of 86 separate meshes
  const dotBordersInstanced = new THREE.InstancedMesh(dotBorderGeo, borderMat, INSTANCE_DOT_COUNT);
  const dotFillsInstanced = new THREE.InstancedMesh(dotGeo, instancedFillMat, INSTANCE_DOT_COUNT);
  dotBordersInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  dotFillsInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(dotBordersInstanced, dotFillsInstanced);

  const dotMeta: Array<{ t: number; x: number; z: number }> = [];
  const scratchMat4 = new THREE.Matrix4();
  const scratchPos = new THREE.Vector3();
  const scratchQuat = new THREE.Quaternion();
  const scratchScale = new THREE.Vector3(1, 1, 1);
  const upcomingCol = new THREE.Color("#e0f2fe");
  const passedCol = new THREE.Color("#fde047");

  for (let i = 1; i < DOT_COUNT; i++) {
    const idx = i - 1;
    const t = i / DOT_COUNT;
    const p = curve.getPointAt(t, scratchPos);
    dotMeta.push({ t, x: p.x, z: p.z });

    scratchMat4.compose(
      scratchPos.set(p.x, 0.22, p.z),
      scratchQuat,
      scratchScale.set(1, 1, 1),
    );
    dotBordersInstanced.setMatrixAt(idx, scratchMat4);

    scratchPos.set(p.x, 0.24, p.z);
    scratchMat4.compose(scratchPos, scratchQuat, scratchScale);
    dotFillsInstanced.setMatrixAt(idx, scratchMat4);
    dotFillsInstanced.setColorAt(idx, upcomingCol);
  }
  dotBordersInstanced.instanceMatrix.needsUpdate = true;
  dotFillsInstanced.instanceMatrix.needsUpdate = true;
  if (dotFillsInstanced.instanceColor) dotFillsInstanced.instanceColor.needsUpdate = true;

  interface WaypointNode {
    t: number;
    inner: THREE.Mesh;
    ring: THREE.Mesh;
    pulse: THREE.Mesh;
  }
  const waypoints: WaypointNode[] = [];
  const waypointPositions: THREE.Vector3[] = [];

  for (const wt of WAYPOINT_TS) {
    const p = curve.getPointAt(wt);
    waypointPositions.push(new THREE.Vector3(p.x, 0.3, p.z));

    const border = new THREE.Mesh(wpRingGeo, borderMat);
    border.position.set(p.x, 0.23, p.z);
    border.scale.setScalar(1.12);
    group.add(border);

    const ring = new THREE.Mesh(wpRingGeo, upcomingWpMat);
    ring.position.set(p.x, 0.25, p.z);
    group.add(ring);

    const inner = new THREE.Mesh(wpInnerGeo, upcomingDotMat);
    inner.position.set(p.x, 0.26, p.z);
    group.add(inner);

    const pulse = new THREE.Mesh(wpPulseGeo, pulseMat);
    pulse.position.set(p.x, 0.25, p.z);
    group.add(pulse);

    waypoints.push({ t: wt, inner, ring, pulse });
  }

  group.visible = false;

  return {
    group,
    waypointPositions,
    waypointTs: WAYPOINT_TS,
    samplePoint(t: number, target: THREE.Vector3) {
      return curve.getPointAt(THREE.MathUtils.clamp(t, 0, 1), target);
    },
    sampleTangent(t: number, target: THREE.Vector3) {
      return curve.getTangentAt(THREE.MathUtils.clamp(t, 0, 1), target);
    },
    update(sailT: number, elapsed: number, visibility: number) {
      const alpha = THREE.MathUtils.clamp(visibility, 0, 1);
      group.visible = alpha > 0.015;
      if (!group.visible) return;

      borderMat.opacity = 0.82 * alpha;
      instancedFillMat.opacity = 0.95 * alpha;
      upcomingDotMat.opacity = 0.88 * alpha;
      passedDotMat.opacity = 0.98 * alpha;
      upcomingWpMat.opacity = 0.92 * alpha;
      passedWpMat.opacity = alpha;

      for (let i = 0; i < dotMeta.length; i++) {
        const dot = dotMeta[i];
        const passed = sailT >= dot.t - 0.01;
        const s = passed ? 1.1 : 0.92 + 0.08 * Math.sin(elapsed * 2.6 - dot.t * 14);
        scratchScale.set(s, s, s);

        scratchMat4.compose(scratchPos.set(dot.x, 0.22, dot.z), scratchQuat, scratchScale);
        dotBordersInstanced.setMatrixAt(i, scratchMat4);

        scratchMat4.compose(scratchPos.set(dot.x, 0.24, dot.z), scratchQuat, scratchScale);
        dotFillsInstanced.setMatrixAt(i, scratchMat4);
        dotFillsInstanced.setColorAt(i, passed ? passedCol : upcomingCol);
      }
      dotBordersInstanced.instanceMatrix.needsUpdate = true;
      dotFillsInstanced.instanceMatrix.needsUpdate = true;
      if (dotFillsInstanced.instanceColor) dotFillsInstanced.instanceColor.needsUpdate = true;

      for (let i = 0; i < waypoints.length; i++) {
        const wp = waypoints[i];
        const passed = sailT >= wp.t - 0.04;
        wp.ring.material = passed ? passedWpMat : upcomingWpMat;
        wp.inner.material = passed ? passedDotMat : upcomingDotMat;

        const wave = (elapsed * 0.9 + i * 0.33) % 1;
        wp.pulse.visible = passed;
        if (passed) {
          wp.pulse.scale.setScalar(1 + wave * 0.55);
          pulseMat.opacity = (1 - wave) * 0.55 * alpha;
        }
      }
    },
  };
}
