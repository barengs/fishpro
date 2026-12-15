import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { ThemeReactiveMaterials } from "./isometricHelpers";

export type SurfaceMaterialDef = readonly [number, number, number, number?];

const TAU = Math.PI * 2;
const RUB_DARK: SurfaceMaterialDef = [0x131820, 0.54, 0.13];
const CHARCOAL: SurfaceMaterialDef = [0x15181c, 0.63, 0.07];
const TRANSOM_TRIM: SurfaceMaterialDef = [0x192c31, 0.33, 0.24];
const STAINLESS: SurfaceMaterialDef = [0x8897a2, 0.3, 0.8];
const GUNMETAL: SurfaceMaterialDef = [0x303841, 0.39, 0.69];
const WHITE_METAL: SurfaceMaterialDef = [0xc1c2c6, 0.38, 0.27];
const ORANGE_BUOY: SurfaceMaterialDef = [0xdd4e19, 0.34, 0.13];
const BRONZE: SurfaceMaterialDef = [0x8f6232, 0.34, 0.69];
const ROPE_LIGHT: SurfaceMaterialDef = [0xb3b49d, 0.89, 0.0];
const ROPE_HEAVY: SurfaceMaterialDef = [0x6a593c, 0.69, 0.02];
const WARM_GLOW: SurfaceMaterialDef = [0xffbc76, 0.23, 0.04, 14];

const HULL_WHITE: SurfaceMaterialDef = [0xe9e5e2, 0.45, 0.05];
const HULL_RED: SurfaceMaterialDef = [0xc4281a, 0.4, 0.1];
const HULL_BLUE: SurfaceMaterialDef = [0x1a2f8f, 0.38, 0.1];
const DECK_SLATE: SurfaceMaterialDef = [0x363c3e, 0.47, 0.32];
const KEEL_DARK: SurfaceMaterialDef = [0x63231c, 0.66, 0.12];

const CABIN_WHITE: SurfaceMaterialDef = [0xe9e5e2, 0.5, 0.05];
const CABIN_RED: SurfaceMaterialDef = [0xc4281a, 0.45, 0.1];
const BUOY_BLUE: SurfaceMaterialDef = [0x1a409e, 0.4, 0.1];
const BUOY_ORANGE: SurfaceMaterialDef = [0xe8611c, 0.5, 0.05];
const BEACON_RED: SurfaceMaterialDef = [0xff1405, 0.28, 0.4, 6];
const BEACON_WHITE: SurfaceMaterialDef = [0xfff4ff, 0.22, 0.13, 11];

const halfBeamAt = (z: number) =>
  2.18 - 0.123 * Math.pow(Math.max(z / 6.26, 0), 3) - 2.105 * Math.pow(Math.max(-z / 6.76, 0), 2.73);

const sheerHeightAt = (z: number) =>
  1.46 - 0.035 * z + 2.3 * Math.pow(Math.max(-z / 6.76, 0), 3);

/**
 * Accumulates rounded boxes, curved tubes, ribs, fittings, and parametric hull panels
 * into a single indexed BufferGeometry with per-vertex `albedo` and `surface` PBR attributes.
 */
export class BoatYardGeometryBuilder {
  private xyz: number[] = [];
  private normals: number[] = [];
  private color: number[] = [];
  private material: number[] = [];
  private indices: number[] = [];

  add(
    geo: THREE.BufferGeometry,
    matDef: SurfaceMaterialDef,
    pos?: [number, number, number],
    quat?: THREE.Quaternion,
    scale?: [number, number, number],
  ): void {
    if (pos) {
      geo.applyMatrix4(
        new THREE.Matrix4().compose(
          new THREE.Vector3(...pos),
          quat ?? new THREE.Quaternion(),
          new THREE.Vector3(...(scale ?? [1, 1, 1])),
        ),
      );
    }

    const posAttr = geo.getAttribute("position");
    const normAttr = geo.getAttribute("normal");
    const baseVertex = this.xyz.length / 3;
    const c = new THREE.Color(matDef[0]);

    for (let i = 0; i < posAttr.count; i++) {
      this.xyz.push(posAttr.getX(i), posAttr.getY(i), posAttr.getZ(i));
      this.normals.push(normAttr.getX(i), normAttr.getY(i), normAttr.getZ(i));
      this.color.push(c.r, c.g, c.b);
      this.material.push(matDef[1], matDef[2], matDef[3] ?? 0);
    }

    const index = geo.getIndex();
    if (index) {
      for (let i = 0; i < index.count; i++) {
        this.indices.push(baseVertex + index.getX(i));
      }
    } else {
      for (let i = 0; i < posAttr.count; i++) {
        this.indices.push(baseVertex + i);
      }
    }
    geo.dispose();
  }

  box(
    pos: [number, number, number],
    size: [number, number, number],
    matDef: SurfaceMaterialDef,
    radius = 0,
    euler: [number, number, number] = [0, 0, 0],
  ): void {
    const geo =
      radius > 0
        ? new RoundedBoxGeometry(size[0], size[1], size[2], 1, radius)
        : new THREE.BoxGeometry(size[0], size[1], size[2]);
    this.add(
      geo,
      matDef,
      pos,
      new THREE.Quaternion().setFromEuler(new THREE.Euler(euler[0], euler[1], euler[2], "YXZ")),
    );
  }

  rod(
    a: [number, number, number],
    b: [number, number, number],
    radius: number,
    matDef: SurfaceMaterialDef,
    topRadius = radius,
    radialSegments = 8,
  ): void {
    const delta = new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
    const len = delta.length();
    if (len < 1e-5) return;
    const quat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      delta.normalize(),
    );
    const mid: [number, number, number] = [
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
    ];
    this.add(
      new THREE.CylinderGeometry(topRadius, radius, len, radialSegments),
      matDef,
      mid,
      quat,
    );
  }

  wire(
    pts: Array<[number, number, number]>,
    radius: number,
    matDef: SurfaceMaterialDef,
    tubularSegments = pts.length * 3,
    closed = false,
    radialSegments = 6,
  ): void {
    const curve = new THREE.CatmullRomCurve3(
      pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])),
      closed,
    );
    this.add(new THREE.TubeGeometry(curve, tubularSegments, radius, radialSegments, closed), matDef);
  }

  sphere(
    pos: [number, number, number],
    scale: [number, number, number],
    matDef: SurfaceMaterialDef,
  ): void {
    this.add(new THREE.SphereGeometry(1, 16, 10), matDef, pos, undefined, scale);
  }

  ring(
    pos: [number, number, number],
    radius: number,
    tubeRadius: number,
    matDef: SurfaceMaterialDef,
    euler: [number, number, number] = [0, 0, 0],
    arc = Math.PI * 2,
  ): void {
    this.add(
      new THREE.TorusGeometry(
        radius,
        tubeRadius,
        10,
        Math.max(5, Math.ceil(5.5 * arc)),
        arc,
      ),
      matDef,
      pos,
      new THREE.Quaternion().setFromEuler(new THREE.Euler(euler[0], euler[1], euler[2])),
    );
  }

  panel(
    rowA: Array<[number, number, number]>,
    rowB: Array<[number, number, number]>,
    matDef: SurfaceMaterialDef,
    flip = false,
  ): void {
    const geo = new THREE.BufferGeometry();
    const pos: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i < rowA.length; i++) {
      pos.push(...rowA[i], ...rowB[i]);
      if (i > 0) {
        const c = (i - 1) * 2;
        if (flip) idx.push(c, c + 2, c + 1, c + 1, c + 2, c + 3);
        else idx.push(c, c + 1, c + 2, c + 1, c + 3, c + 2);
      }
    }
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    this.add(geo, matDef);
  }

  finish(): THREE.BufferGeometry {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(this.xyz, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(this.normals, 3));
    geo.setAttribute("albedo", new THREE.Float32BufferAttribute(this.color, 3));
    geo.setAttribute("surface", new THREE.Float32BufferAttribute(this.material, 3));
    geo.setIndex(this.indices);
    return geo;
  }
}

export function buildStormHullAndRigging(yard: BoatYardGeometryBuilder): void {
  const pt = (
    side: number,
    z: number,
    beamFrac: number,
    heightFrac: number,
  ): [number, number, number] => {
    const d = Math.max(0, 1 - heightFrac);
    const zBowCurve = Math.pow(Math.max(-z / 6.76, 0), 5) * d * 1.04;
    const zSternTrim = Math.pow(Math.max(z / 6.26, 0), 3) * Math.max(0, 0.31 - heightFrac) * 0.37;
    return [side * halfBeamAt(z) * beamFrac, sheerHeightAt(z) * heightFrac, z + zBowCurve - zSternTrim];
  };

  const stations = Array.from({ length: 41 }, (_, idx) => -6.76 + idx * 0.3255);
  const strakes: Array<[number, number, SurfaceMaterialDef]> = [
    [1, 1, HULL_RED],
    [1, 0.86, HULL_WHITE],
    [0.977, 0.716, HULL_WHITE],
    [0.969, 0.622, HULL_RED],
    [0.935, 0.4, HULL_BLUE],
    [0.91, 0.24, HULL_RED],
    [0.86, -0.11, HULL_RED],
    [0.65, -0.42, KEEL_DARK],
    [0.11, -0.82, KEEL_DARK],
    [0, -0.846, GUNMETAL],
  ];

  for (const s of [-1, 1]) {
    let prev = stations.map((z) => pt(s, z, 1, 1));
    for (let i = 1; i < strakes.length; i++) {
      const [bf, hf, mat] = strakes[i];
      const next = stations.map((z) => pt(s, z, bf, hf));
      yard.panel(prev, next, mat, s === 1);
      prev = next;
    }

    for (const [hf, rad] of [
      [0.91, 0.095],
      [0.8, 0.03],
      [0.218, 0.037],
      [0.998, 0.035],
    ] as Array<[number, number]>) {
      const railPts = stations.map((z) => pt(s, z, 0.94 + 0.06 * hf, hf));
      yard.wire(railPts, rad, hf === 0.998 ? STAINLESS : CHARCOAL, 54, false, 8);
    }

    for (let z = -6.25; z < 6.15; z += 0.58) {
      const rivetPos = pt(s, z, 0.985, 0.754);
      yard.sphere(rivetPos, [0.018, 0.019, 0.019], STAINLESS);
    }

    for (let idx = 0; idx < 7; idx++) {
      const z = 5.42 - idx * 1.6;
      const x = s * halfBeamAt(z);
      const y = sheerHeightAt(z);
      yard.rod([x * 0.966, y * 0.56, z], [x, y * 0.88, z], 0.008, GUNMETAL);
      yard.box([x * 0.988, y * 0.85, z + 0.12], [0.039, 0.065, 0.203], RUB_DARK);
    }
  }

  // Main Deck Slab
  const stbdEdge = stations.map((z) => pt(1, z, 1, 1));
  const portEdge = stations.map((z) => pt(-1, z, 1, 1));
  yard.panel(portEdge, stbdEdge, DECK_SLATE, true);

  // Transom & Bow Stem Panels
  for (const zEnd of [-6.76, 6.26]) {
    const a = strakes.map(([bf, hf]) => pt(-1, zEnd, bf, hf));
    const b = strakes.map(([bf, hf]) => pt(1, zEnd, bf, hf));
    yard.panel(a, b, TRANSOM_TRIM, zEnd === 6.26);
  }

  // External Keel & Curved Bow Stempost
  yard.rod([0, -1.2, 5.57], [0, -1.75, -4.84], 0.16, KEEL_DARK, 0.095);
  yard.wire(
    [
      [0, 2.56, -6.775],
      [0, 0.9, -6.12],
      [0, -0.1, -5.61],
      [0, -1.62, -4.84],
    ],
    0.073,
    CHARCOAL,
  );

  // Deck Scupper Cross-Ribs
  for (const z of [2.23, 3.16, 4.09, 5.02, 5.95]) {
    yard.rod([-halfBeamAt(z), sheerHeightAt(z) + 0.004, z], [halfBeamAt(z), sheerHeightAt(z) + 0.004, z], 0.009, GUNMETAL);
  }

  // Aft Fish Hold Hatches
  for (const s of [-1, 1]) {
    yard.box([s * 0.88, 1.355, 4.15], [1.55, 0.047, 1.28], GUNMETAL, 0.021, [0.035, 0, 0]);
    yard.box([s * 0.88, 1.381, 4.15], [1.49, 0.025, 1.218], DECK_SLATE, 0.01, [0.035, 0, 0]);
    yard.box([s * 0.88, 1.402, 4.59], [0.28, 0.02, 0.082], RUB_DARK);
    yard.rod([s * 0.88 - 0.1, 1.427, 4.59], [s * 0.88 + 0.1, 1.427, 4.59], 0.018, WHITE_METAL);
  }

  // Perimeter Pipe Railings, Stanchions, Mooring Cleats, Hull Fenders, Coiled Ropes & Aft Lights
  for (const s of [-1, 1]) {
    const railPts: Array<[number, number, number]> = [];
    for (const z of [-6.46, -5.42, -4.26, -3.05, -1.65, -0.32, 1.02, 2.31, 3.58, 4.9, 6.05]) {
      const x = s * (halfBeamAt(z) - 0.103);
      const y = sheerHeightAt(z);
      yard.rod([x, y, z], [x, y + 0.96, z], 0.027, STAINLESS);
      yard.rod([x, y - 0.02, z], [x, y + 0.095, z], 0.055, GUNMETAL);
      yard.rod([x, y + 0.08, z], [x, y + 0.1, z], 0.059, WHITE_METAL);
      railPts.push([x, y + 0.957, z]);
    }
    yard.wire(railPts, 0.032, WHITE_METAL, 54);
    yard.wire(
      railPts.map((p) => [p[0], p[1] - 0.487, p[2]]),
      0.021,
      STAINLESS,
      48,
    );

    const sternCorner = railPts[railPts.length - 1];
    const endX = s === 1 ? 0.89 : 0.16;
    yard.wire(
      [
        sternCorner,
        [s * 1.819, 2.207, 6.155],
        [s * endX, 2.207, 6.155],
        [s * (endX - 0.07), 2.14, 6.155],
        [s * (endX - 0.07), 1.24, 6.155],
      ],
      0.031,
      STAINLESS,
      24,
    );
    yard.rod([s * 1.951, 1.737, 6.155], [s * (endX - 0.07), 1.737, 6.155], 0.021, STAINLESS);

    // Stern Dual Mooring Bitt Bollards
    yard.box([s * 1.39, 1.35, 5.84], [0.48, 0.12, 0.24], GUNMETAL, 0.037);
    for (const dz of [-0.124, 0.124]) {
      const bx = s * 1.39 + dz;
      yard.rod([bx, 1.37, 5.84], [bx, 1.6, 5.84], 0.065, GUNMETAL, 0.062, 12);
      yard.rod([bx, 1.586, 5.84], [bx, 1.622, 5.84], 0.092, STAINLESS, 0.09, 12);
    }

    // Hanging Spherical Marine Fenders along Midships Hull
    for (const z of [1.54, 2.72]) {
      const x = s * (halfBeamAt(z) + 0.18);
      const y = sheerHeightAt(z);
      const fy = y - (z < 2 ? 0.159 : 0.293) + s * 0.034;
      yard.wire(
        [
          [x - s * 0.28, y + 0.95, z - 0.24],
          [x - s * 0.21, y + 0.89, z - 0.156],
          [x, fy + 0.481, z],
          [x, fy + 0.266, z],
        ],
        0.019,
        RUB_DARK,
      );
      yard.rod([x, fy, z], [x, fy + 0.474, z], 0.057, CHARCOAL);
      yard.sphere([x, fy, z], [0.263, 0.433, 0.265], CHARCOAL);
      yard.rod([x, fy + 0.331, z], [x, fy + 0.402, z], 0.073, GUNMETAL);
    }

    // Coiled Manila & Heavy Mooring Cables on Aft Rails
    for (const z of [2.16, 3.63]) {
      const x = s * (halfBeamAt(z) - 0.1);
      const y = sheerHeightAt(z) + 0.957;
      const v = z > 3 ? 0.117 : -0.019;
      for (let m = 0; m < (z > 3 ? 7 : 5); m++) {
        const coilPts: Array<[number, number, number]> = [];
        for (let k = 0; k < 20; k++) {
          const theta = (TAU * k) / 20;
          const phase = theta * 2 + m * 0.82 + z * s;
          const b = (1 - Math.cos(theta)) * 0.5;
          coilPts.push([
            x + s * (0.084 + 0.024 * m + 0.046 * Math.cos(phase)),
            y + 0.045 - (0.782 + 0.027 * m + v) * b + 0.031 * Math.sin(phase),
            z + (0.143 + 0.015 * m + 0.127 * b) * Math.sin(theta) + 0.053 * Math.cos(phase) + b * v,
          ]);
        }
        yard.wire(coilPts, 0.028, m % 3 === 0 ? ROPE_HEAVY : ROPE_LIGHT, 28, true, 6);
      }

      for (const m of [-1, 1]) {
        const pz = z + m * 0.105;
        yard.wire(
          [
            [x + s * 0.212, y - 0.13, pz],
            [x + s * 0.217, y + 0.094, pz],
            [x, y + 0.087, pz],
            [x - s * 0.064, y, pz],
            [x + s * 0.012, y - 0.114, pz],
            [x + s * 0.104, y - 0.149, pz],
          ],
          0.022,
          ROPE_HEAVY,
          19,
          true,
        );
      }
      yard.wire(
        [
          [x, y - 0.19, z + 0.34],
          [x, y + 0.065, z + 0.32],
          [x + s * 0.098, y + 0.064, z + 0.22],
          [x + s * 0.174, y - 0.352, z + 0.223],
          [x + s * 0.203, y - 0.754 - v, z + 0.192],
          [x + s * 0.216, y - 0.941 - v, z - 0.035],
          [x + s * 0.16, y - 0.816 - v, z - 0.246],
        ],
        0.022,
        ROPE_LIGHT,
      );
    }

    // Stern Rub Pillars, Exhaust Pipes, Aft Work Floods & Quarter Flood Stanchions
    yard.box([s * 1.9, 0.711, 6.285], [0.259, 1.35, 0.245], CHARCOAL, 0.102, [0, 0, -s * 0.095]);
    yard.rod([s * 0.86, 0.046, 6.141], [s * 0.86, 0.046, 6.38], 0.162, STAINLESS, 0.168, 14);
    yard.rod([s * 0.86, 0.046, 6.382], [s * 0.86, 0.046, 6.399], 0.116, RUB_DARK, 0.116, 14);
    yard.box([s * 1.02, 0.53, 6.268], [0.343, 0.127, 0.088], GUNMETAL, 0.026);
    yard.box([s * 1.02, 0.53, 6.319], [0.24, 0.071, 0.027], WARM_GLOW, 0.012);
    yard.rod([s * 1.36, 1.3, 4.54], [s * 1.36, 2.56, 4.54], 0.032, STAINLESS);
    yard.rod([s * 1.36, 2.34, 4.54], [s * 2.029, 2.26, 4.54], 0.023, STAINLESS);
    yard.rod([s * 1.36, 1.343, 4.54], [s * 1.36, 1.438, 4.54], 0.078, GUNMETAL);
    yard.box([s * 1.36, 2.601, 4.494], [0.292, 0.183, 0.169], GUNMETAL, 0.032, [0.52, 0, 0]);
    yard.box([s * 1.36, 2.559, 4.585], [0.238, 0.122, 0.035], WARM_GLOW, 0.012, [0.52, 0, 0]);
  }

  // Bow Prow Handle & Transom Boarding Ladder
  yard.wire(
    [
      [-0.26, 3.48, -6.46],
      [-0.131, 3.56, -6.667],
      [0.131, 3.56, -6.667],
      [0.26, 3.48, -6.46],
    ],
    0.033,
    WHITE_METAL,
  );
  for (const x of [0.78, 1.31]) {
    yard.wire(
      [
        [x, 1.22, 5.975],
        [x, 1.47, 6.12],
        [x, 1.475, 6.394],
        [x, 1.354, 6.485],
        [x, 0.013, 6.383],
      ],
      0.028,
      STAINLESS,
    );
    yard.rod([x, 0.42, 6.21], [x, 0.42, 6.43], 0.028, STAINLESS);
  }
  for (let step = 0; step < 5; step++) {
    yard.rod(
      [0.77, 1.19 - 0.257 * step, 6.482 - 0.019 * step],
      [1.32, 1.19 - 0.257 * step, 6.482 - 0.019 * step],
      0.033,
      STAINLESS,
    );
  }

  // Striped Marine Lifebuoy Ring on Transom
  const lifebuoyPos: [number, number, number] = [-1.172, 1.965, 6.232];
  yard.ring(lifebuoyPos, 0.31, 0.089, ORANGE_BUOY);
  const grabRope: Array<[number, number, number]> = [];
  for (let i = 0; i < 4; i++) {
    const a = (i * TAU) / 4 + 0.52;
    yard.ring(lifebuoyPos, 0.31, 0.091, WHITE_METAL, [0, 0, a], 0.264);
    for (const band of [a, a + 0.261]) {
      grabRope.push([
        lifebuoyPos[0] + 0.31 * Math.cos(band),
        lifebuoyPos[1] + 0.31 * Math.sin(band),
        lifebuoyPos[2],
      ]);
      // grab line collars
      yard.ring(
        [lifebuoyPos[0] + 0.31 * Math.cos(band), lifebuoyPos[1] + 0.31 * Math.sin(band), lifebuoyPos[2]],
        0.092,
        0.005,
        BRONZE,
        [Math.PI / 2, band, 0],
      );
    }
  }
  const ropeLoop: Array<[number, number, number]> = [];
  for (let i = 0; i < 32; i++) {
    const a = (i * TAU) / 32;
    const rad = 0.404 + 0.024 * Math.cos(4 * a);
    ropeLoop.push([lifebuoyPos[0] + rad * Math.cos(a), lifebuoyPos[1] + rad * Math.sin(a), lifebuoyPos[2]]);
  }
  yard.wire(ropeLoop, 0.012, ROPE_LIGHT, 40, true);
}

export function buildStormCabinAndForedeck(yard: BoatYardGeometryBuilder): void {
  // Two-tier Superstructure with Rounded Eaves
  yard.box([0, 2.3, 3.2], [3.5, 1.7, 5.2], CABIN_WHITE, 0.06);
  yard.box([0, 3.25, 3.2], [3.7, 0.18, 5.5], CABIN_RED, 0.05);
  yard.box([0, 3.78, 3.1], [3.2, 0.95, 4.6], CABIN_WHITE, 0.05);
  yard.box([0, 4.3, 3.1], [3.5, 0.14, 4.9], CABIN_RED, 0.05);
  yard.box([0, 2.75, 0.6], [1.5, 0.5, 0.05], CABIN_RED);

  // Side Cabin Windows & Upper Canopy Vertical Supports
  for (const s of [-1, 1]) {
    for (const z of [1.4, 2.3, 3.2, 4.1, 5]) {
      yard.box([s * 1.62, 3.8, z], [0.04, 0.5, 0.55], WARM_GLOW);
      yard.box([s * 1.77, 2.35, z], [0.04, 0.55, 0.6], WARM_GLOW);
    }
    for (const z of [1, 5.2]) {
      yard.rod([s * 1.7, 4.35, z], [s * 1.7, 5.6, z], 0.03, GUNMETAL);
    }
  }
  // Forward Wheelhouse Panoramic Bridge Windows
  for (const x of [-1, 0, 1]) {
    yard.box([x, 3.8, 0.79], [0.6, 0.5, 0.04], WARM_GLOW);
  }

  // Rooftop Squid-Luring Lamp Canopy Rack & 9 Hanging Bulbs
  for (const z of [1, 2.05, 3.1, 4.15, 5.2]) {
    yard.rod([-1.7, 5.6, z], [1.7, 5.6, z], 0.025, GUNMETAL);
  }
  for (const x of [-1.7, -0.85, 0, 0.85, 1.7]) {
    yard.rod([x, 5.6, 1], [x, 5.6, 5.2], 0.025, GUNMETAL);
  }
  for (const x of [-1.2, 0, 1.2]) {
    for (const z of [2.05, 3.1, 4.15]) {
      yard.box([x, 5.48, z], [0.18, 0.12, 0.18], WARM_GLOW);
    }
  }

  // Forward Crimson Derrick Mast + Yardarm + Bow Stay
  yard.rod([0, 1.4, -3.9], [0, 5.3, -4.4], 0.11, CABIN_RED);
  yard.box([0, 4.5, -4.3], [2.2, 0.07, 0.09], CABIN_WHITE);
  yard.rod([0, 5.3, -4.4], [0, 6.6, -4.5], 0.025, RUB_DARK);
  yard.rod([0, 5.2, -4.4], [0, 2.6, -6.6], 0.012, STAINLESS);

  // 16 Foredeck Colorful Fishing Buoys & Fish Kegs
  for (let idx = 0; idx < 16; idx++) {
    const a = idx * 2.4;
    yard.sphere(
      [Math.sin(a) * 1.0, 1.75 + (idx % 3) * 0.12, -3 + (idx % 8) * 0.55],
      [0.32, 0.28, 0.32],
      idx % 2 ? BUOY_BLUE : BUOY_ORANGE,
    );
  }
}

export function buildStormRadarTruss(yard: BoatYardGeometryBuilder): void {
  yard.box([0, 4.163, 1.054], [0.674, 0.235, 0.75], GUNMETAL, 0.04);
  yard.rod([0, 4.22, 1.054], [0, 7.26, 1.054], 0.092, GUNMETAL, 0.056);

  for (const s of [-1, 1]) {
    yard.rod([0.285 * s, 4.34, 1.054 + 0.214], [0.121 * s, 6.961, 1.054], 0.045, GUNMETAL, 0.023);
    yard.rod([0.282 * s, 4.34, 1.054 - 0.22], [0.126 * s, 6.914, 1.054], 0.035, STAINLESS, 0.021);
    yard.rod([s * 1.347, 4.34, 1.751], [s * 0.18, 6.817, 1.054], 0.012, STAINLESS);
    yard.rod([s * 1.515, 4.34, 4.448], [s * 0.414, 6.893, 1.054], 0.012, GUNMETAL);
    // Forward stays anchored cleanly to the upper bridge visor corners & foredeck gunwale rails
    yard.rod([s * 0.426, 6.841, 1.054], [s * 1.48, 4.35, 0.85], 0.009, RUB_DARK);
    yard.rod([s * 0.22, 6.841, 1.054], [0, 5.25, -4.4], 0.01, RUB_DARK);
    yard.wire(
      [
        [s * 1.48, 4.35, 0.85],
        [s * 1.02, 5.45, 0.92],
        [s * 0.18, 6.85, 1.054],
      ],
      0.01,
      RUB_DARK,
    );
    for (let k = 0; k < 7; k++) {
      const y = 4.328 + k * 0.337;
      yard.rod([s * (0.283 - k * 0.02), y, 1.054 + 0.16], [s * (0.283 - k * 0.02), y, 1.054 - 0.15], 0.014, STAINLESS);
    }
  }

  for (const [y, width] of [
    [4.602, 0.42],
    [5.552, 0.739],
    [6.11, 0.78],
    [6.893, 1.236],
  ] as Array<[number, number]>) {
    yard.box([0, y, 1.054], [width, 0.056, 0.414], GUNMETAL, 0.018);
  }

  // Forward Mast Spotlight & Satcom/Navigation Domes
  yard.rod([0, 5.821, 0.92], [0, 5.821, 0.71], 0.151, STAINLESS, 0.129, 16);
  yard.rod([0, 5.821, 0.703], [0, 5.821, 0.688], 0.107, BEACON_WHITE, 0.107, 16);
  yard.rod([0.32, 6.92, 1.054], [0.32, 7.144, 1.054], 0.161, WHITE_METAL, 0.128, 16);
  yard.sphere([0.32, 7.155, 1.054], [0.146, 0.077, 0.15], WHITE_METAL);
  yard.rod([-0.423, 6.911, 1.054], [-0.423, 7.13, 1.054], 0.09, RUB_DARK);
  yard.rod([-0.423, 7.014, 1.054], [-0.423, 7.14, 1.054], 0.092, BEACON_RED, 0.081);
  yard.sphere([-0.423, 7.149, 1.054], [0.081, 0.044, 0.081], BEACON_RED);
  yard.rod([0, 7.268, 1.054], [0, 7.855, 1.054], 0.041, RUB_DARK, 0.031);
  yard.rod([0, 7.81, 1.054], [0, 7.939, 1.054], 0.038, BEACON_WHITE);

  // Twin Whip VHF Antennas & Bridge Visor Searchlight mounted squarely on the upper bridge roof visor
  for (const ax of [-1.28, 1.28]) {
    const topY = ax > 0 ? 6.85 : 6.45;
    yard.rod([ax, 4.33, 0.92], [ax, 4.56, 0.92], 0.075, STAINLESS);
    yard.rod([ax, 4.55, 0.92], [ax, 4.96, 0.92], 0.034, RUB_DARK, 0.022);
    yard.rod([ax, 4.96, 0.92], [ax, topY, 1.12], 0.014, WHITE_METAL, 0.009);
    yard.rod([ax, 4.62, 0.92], [ax, 4.69, 0.92], 0.045, ORANGE_BUOY);
  }
  yard.rod([0, 4.33, 0.86], [0, 4.64, 0.86], 0.082, GUNMETAL);
  yard.box([0, 4.66, 0.85], [0.46, 0.21, 0.21], STAINLESS, 0.028, [-0.22, 0, 0]);
  yard.box([0, 4.635, 0.74], [0.38, 0.14, 0.032], WARM_GLOW, 0.012, [-0.22, 0, 0]);
}

export function buildRotatingRadarGeo(): THREE.BufferGeometry {
  const yard = new BoatYardGeometryBuilder();
  yard.rod([0, 0, 0], [0, 0.226, 0], 0.102, WHITE_METAL, 0.081);
  yard.box([0, 0.248, 0], [1.646, 0.114, 0.193], WHITE_METAL, 0.042);
  yard.box([0, 0.198, 0], [1.609, 0.043, 0.18], STAINLESS, 0.017);
  return yard.finish();
}

const BOAT_FINISH_VERTEX = /* glsl */ `
uniform mat3 toHull;
uniform vec3 uHull;

attribute vec3 albedo;
attribute vec3 surface;

varying vec3 vTint;
varying vec3 vFinish;
varying vec3 vNormal;
varying vec3 vWorld;
varying vec3 vLocal;
varying vec3 vAxis;

void main() {
  vTint = albedo;
  vFinish = surface;
  vNormal = normalize(mat3(modelMatrix) * normal);
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  vLocal = toHull * (vWorld - uHull);
  vAxis = toHull * vNormal;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const BOAT_FINISH_FRAGMENT = /* glsl */ `
uniform sampler2D uSteel;
uniform float uNightAmt;
uniform float uTwilightAmt;
uniform vec3 uSunDir;
uniform vec3 uMoonDir;

varying vec3 vTint;
varying vec3 vFinish;
varying vec3 vNormal;
varying vec3 vWorld;
varying vec3 vLocal;
varying vec3 vAxis;

float sat(float x) {
  return clamp(x, 0.0, 1.0);
}

float sq(float x) {
  return x * x;
}

float fifth(float x) {
  float x2 = x * x;
  return x2 * x2 * x;
}

vec3 coat(vec3 n, vec3 v, vec3 l, vec3 base, vec3 f0, float rough) {
  vec3 h = normalize(l + v);
  float nl = sat(dot(n, l));
  float nv = max(0.02, dot(v, n));
  float nh = sat(dot(n, h));
  float a2 = sq(rough * rough);
  float denom = sq((nh * a2 - nh) * nh + 1.0);
  float D = a2 / (3.14159 * denom + 0.000002);
  float gv = nl * sqrt(nv * nv * (1.0 - a2) + a2);
  float gl = nv * sqrt(nl * nl * (1.0 - a2) + a2);
  vec3 F = mix(f0, vec3(1.0), fifth(1.0 - sat(dot(h, l))));
  vec3 spec = F * (0.5 * D) / (gv + gl + 0.0001);
  return (base * 0.72 + spec / (1.0 + spec * 0.42)) * nl;
}

float glint(vec3 ray, vec3 source, float width) {
  vec3 d = ray - source;
  return exp(-dot(d, d) * width);
}

void main() {
  vec3 axis = abs(normalize(vAxis));
  vec2 uv = axis.x > axis.z ? vLocal.zy : vLocal.xy;
  if (axis.y > 0.67) uv = vLocal.xz;

  // Storm Passage-derived marine patina, drips, paint chips, micro-rust & waterline wetness
  float patina = texture2D(uSteel, uv * 0.355).r;
  float bead = texture2D(uSteel, uv * 1.33).r;
  float weathering = sat((0.69 - patina) * 5.2 + (0.64 - bead) * 1.4);
  float drips = texture2D(uSteel, uv * vec2(0.68, 0.272)).r;
  float run = smoothstep(0.51, 0.74, drips);
  float streak = texture2D(uSteel, uv * vec2(1.131, 0.124)).r;
  float chips = smoothstep(0.69, 0.745, patina - 0.35 * (drips - 0.65));
  float rust = (1.0 - smoothstep(0.57, 0.625, streak)) * (1.0 - axis.y);
  float paint = (1.0 - smoothstep(0.34, 0.64, vFinish.y)) * (1.0 - axis.y);
  float plate = step(0.86, axis.y) * smoothstep(0.94, 1.21, vLocal.y) * (1.0 - smoothstep(1.62, 2.3, vLocal.y));
  float pool = texture2D(uSteel, uv * vec2(0.113, 0.14) + 0.273).r;
  float pooled = smoothstep(0.614, 0.673, pool * 0.46 + patina * 0.54 + 0.31 * (bead - 0.64)) * plate;

  float rough = clamp(vFinish.x * 0.78 + weathering * 0.18 + (bead - 0.62) * 0.38, 0.145, 0.91);
  rough = mix(rough, 0.19, pooled);
  float metal = vFinish.y;
  float lit = vFinish.z;

  vec3 n = normalize(vNormal);
  vec3 view = normalize(cameraPosition - vWorld);

  // Subtle surface micro-bump gradient derived directly from marine texture
  vec3 dx = dFdx(vWorld);
  vec3 dy = dFdy(vWorld);
  vec3 r1 = cross(dy, n);
  vec3 r2 = cross(n, dx);
  float det = dot(dx, r1);
  float relief = 0.032 * patina + 0.012 * bead + plate * (0.12 * drips + 0.15 * pool);
  vec3 perturb = (dFdx(relief) * r1 + dFdy(relief) * r2) / max(0.000001, abs(det));
  n = normalize(n - sign(det) * clamp(perturb, vec3(-0.18), vec3(0.18)));

  float edge = fifth(1.0 - sat(dot(n, view)));

  // True marine weathered albedo with salt patina & waterline sheen
  vec3 base = vTint * (0.48 + patina * 0.95) * (0.76 + 0.25 * run) * (1.0 - weathering * 0.62);
  base += vec3(0.08, 0.045, 0.02) * smoothstep(0.58, 1.0, weathering) * (0.38 + 0.45 * metal);
  base *= 1.0 - 0.48 * pooled;
  base = mix(base, vec3(0.245, 0.237, 0.183) * (0.54 + patina), 0.52 * paint * chips);
  base = mix(base, vec3(0.14, 0.045, 0.015), paint * rust * 0.58);
  base += vec3(0.09, 0.13, 0.16) * smoothstep(0.66, 0.71, drips) * paint;

  vec3 f0 = mix(vec3(0.045), base * 0.78, metal) + 0.052 * pooled;
  vec3 diff = base * (1.0 - metal * 0.76);

  vec3 reflectRay = reflect(-view, n);

  // Day & Night IBL sky environment bounce
  vec3 dayEnv = vec3(0.12, 0.24, 0.36) + smoothstep(-0.22, 0.6, reflectRay.y) * vec3(0.26, 0.42, 0.56);
  dayEnv += glint(reflectRay, uSunDir, 12.0) * vec3(0.85, 0.82, 0.72);
  vec3 nightEnv = vec3(0.014, 0.026, 0.048) + smoothstep(-0.22, 0.55, reflectRay.y) * vec3(0.11, 0.16, 0.22);
  nightEnv += glint(reflectRay, uMoonDir, 10.0) * vec3(0.42, 0.54, 0.72);
  vec3 env = mix(dayEnv, nightEnv, uNightAmt);

  // Contact Ambient Occlusion beneath cabin eaves, overhanging roofs & deck junctions
  float ambient = 0.25 + 0.75 * sat(n.y * 0.52 + 0.52);
  ambient *= mix(0.32, 1.0, smoothstep(-0.46, 0.98, vLocal.y));
  vec3 wall = abs(vLocal - vec3(0.0, 2.5, 3.15)) - vec3(1.52, 1.02, 2.52);
  float foot = length(max(wall.xz, vec2(0.0)));
  float ao = 1.0 - 0.58 * exp(-foot * 4.8 - 3.6 * abs(vLocal.y - 1.52));
  ao *= 1.0 - 0.64 * exp(-foot * 8.2 - 8.5 * abs(vLocal.y - 3.78));

  // Direct sunlight (Day -> Warm Dusk -> Calm Cool Moonlight at Night)
  vec3 dayLightDir = normalize(vec3(-0.55, 0.68, 0.48));
  vec3 activeLightDir = normalize(mix(dayLightDir, uMoonDir, uNightAmt));
  vec3 lightCol = mix(vec3(1.38, 1.32, 1.18), vec3(0.55, 0.70, 0.98), uNightAmt);
  lightCol = mix(lightCol, vec3(1.45, 0.92, 0.58), uTwilightAmt * 0.55);

  vec3 ambSkyCol = mix(vec3(0.52, 0.66, 0.82), vec3(0.18, 0.27, 0.42), uNightAmt);
  vec3 color = diff * ambSkyCol * ambient;
  color += env * mix(f0, vec3(0.92), edge) * (1.0 - rough * 0.42) * mix(0.85, 0.58, uNightAmt);
  color += lightCol * coat(n, view, activeLightDir, diff, f0, max(rough, 0.28));

  // Warm incandescent spill from cabin windows & squid lamps onto deck, barrels & hull at night
  if (uNightAmt > 0.01) {
    vec3 canopySrc = vec3(0.0, 5.45, 3.1);
    vec3 foreSrc = vec3(0.0, 3.3, -0.35);
    vec3 aftSrc = vec3(0.0, 2.8, 5.2);
    vec3 warmLamp = vec3(1.0, 0.48, 0.14);

    vec3 dCanopy = canopySrc - vLocal;
    vec3 dFore = foreSrc - vLocal;
    vec3 dAft = aftSrc - vLocal;
    float wCanopy = exp(-0.18 * dot(dCanopy, dCanopy));
    float wFore = exp(-0.14 * dot(dFore, dFore));
    float wAft = exp(-0.22 * dot(dAft, dAft));

    color += warmLamp * (wCanopy * 0.72 + wFore * 0.65 + wAft * 0.78) * (0.45 * diff + 0.05 * edge) * uNightAmt;
  }

  color *= ao;

  // Waterline wave wash sheen
  float wash = exp(-sq((vLocal.y - 0.18) * 1.45));
  color += env * (0.02 + 0.05 * weathering) * wash;

  // Lit Windows & Navigation/Squid Bulbs (lit > 0.5):
  // - Day: realistic dark reflective maritime glass with soft bevel glare
  // - Night: warm glowing incandescent amber cabin windows & bright lamp bulbs
  if (lit > 0.5) {
    float glassRipple = texture2D(uSteel, uv * 0.82).r;
    float interiorGrad = 0.78 + 0.35 * sin(uv.y * 5.0 + 0.6) * (0.65 + 0.35 * glassRipple);
    vec3 dayGlass = vec3(0.035, 0.085, 0.13) + env * (0.48 + 0.45 * edge);
    vec3 nightGlow = vTint * (lit * 0.15) * interiorGrad + vec3(0.22, 0.08, 0.01);
    float dayBulbIdle = smoothstep(8.0, 12.0, lit) * 0.12;
    color = mix(dayGlass + vTint * dayBulbIdle, nightGlow, smoothstep(0.08, 0.75, uNightAmt));
  }

  // Soft distance atmospheric blend
  float dist = length(cameraPosition - vWorld);
  vec3 mistDay = vec3(0.405, 0.675, 0.805);
  vec3 mistNight = vec3(0.012, 0.030, 0.070);
  vec3 fogCol = mix(mistDay, mistNight, uNightAmt);
  float fogAmt = 1.0 - exp(-max(0.0, dist - 22.0) * 0.0045);
  color = mix(color, fogCol, sat(fogAmt));

  gl_FragColor = vec4(color, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export function createBoatFinishMaterial(
  reg: ThemeReactiveMaterials,
  initialNightAmt: number,
): {
  material: THREE.ShaderMaterial;
  toHull: THREE.Matrix3;
  uHull: THREE.Vector3;
  setNightAmount: (nightAmt: number) => void;
  setLightDirs: (sunDir: THREE.Vector3, moonDir: THREE.Vector3) => void;
} {
  const steelTex = new THREE.TextureLoader().load("/textures/realistic_metal.jpg");
  steelTex.wrapS = THREE.RepeatWrapping;
  steelTex.wrapT = THREE.RepeatWrapping;
  steelTex.anisotropy = 4;
  reg.disposables.textures.push(steelTex);

  const toHull = new THREE.Matrix3();
  const uHull = new THREE.Vector3();

  const uniforms = {
    uSteel: { value: steelTex },
    toHull: { value: toHull },
    uHull: { value: uHull },
    uNightAmt: { value: initialNightAmt },
    uTwilightAmt: { value: Math.sin(initialNightAmt * Math.PI) * 0.9 },
    uSunDir: { value: new THREE.Vector3(-0.22, 0.34, -0.91).normalize() },
    uMoonDir: { value: new THREE.Vector3(-0.26, 0.31, -0.91).normalize() },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: BOAT_FINISH_VERTEX,
    fragmentShader: BOAT_FINISH_FRAGMENT,
    side: THREE.DoubleSide,
    toneMapped: true,
  });
  reg.disposables.materials.push(material);

  return {
    material,
    toHull,
    uHull,
    setNightAmount(nightAmt: number) {
      uniforms.uNightAmt.value = nightAmt;
      uniforms.uTwilightAmt.value = Math.sin(nightAmt * Math.PI) * 0.9;
    },
    setLightDirs(sunDir: THREE.Vector3, moonDir: THREE.Vector3) {
      uniforms.uSunDir.value.copy(sunDir).normalize();
      uniforms.uMoonDir.value.copy(moonDir).normalize();
    },
  };
}
