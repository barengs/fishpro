import * as THREE from "three";
import {
  sampleOceanWaveHeight,
  type ThemeReactiveMaterials,
} from "./isometricHelpers";

export interface HeroShipDioramaHandle {
  group: THREE.Group;
  update: (elapsed: number) => void;
}

/**
 * Builds the detailed FISHPRO traditional Indonesian fishing boat ported from
 * `sample/Model 3D kapal nelayan D609.html`, integrated with FishPro's ocean & theme registry.
 */
export function buildHeroShipDiorama(reg: ThemeReactiveMaterials): HeroShipDioramaHandle {
  const root = new THREE.Group();
  root.position.set(1.2, 0, 0.8);

  const boat = new THREE.Group();
  // Raise boat so its waterline (~y = -0.72 in local space) rides cleanly on y = 0 ocean waves
  boat.position.y = 0.72;
  boat.rotation.y = 0.08;
  root.add(boat);

  /* ---------- Hull Parametric Surface ---------- */
  const L = 10;
  const PI = Math.PI;
  const V3 = THREE.Vector3;
  const T = (t: number) => 1.25 * Math.pow(t, 5) + 0.18 * (1 - t) * (1 - t);
  const K = (t: number) =>
    t < 0.5
      ? -(0.8 + 0.8 * Math.sin((t / 0.5) * (PI / 2)))
      : -(0.1 + 1.5 * Math.pow(Math.cos(((t - 0.5) / 0.5) * (PI / 2)), 0.7));
  const B = (t: number) =>
    1.5 *
    (t < 0.45
      ? 0.55 + 0.45 * Math.sin((t / 0.45) * (PI / 2))
      : Math.pow(Math.cos(((t - 0.45) / 0.55) * (PI / 2)), 0.9));
  const PR = (v: number) => Math.pow(Math.sin((v * PI) / 2), 0.55);
  const P = (t: number, v: number, s: number) => {
    const k = K(t);
    const y = k + v * (T(t) - k);
    return new V3((t - 0.5) * L + 0.6 * Math.pow(t, 8) * v, y, s * B(t) * PR(v));
  };
  const deckY = (t: number) => P(t, 0.72, 0).y;

  const makeMat = (color: number, roughness = 0.8, metalness = 0) => {
    const mat = new THREE.MeshStandardMaterial({ color, roughness, metalness });
    reg.disposables.materials.push(mat);
    return mat;
  };

  const mTeal = makeMat(0x2f4f52, 0.65);
  const mRed = makeMat(0x9a4a2c, 0.8);
  const mIn = makeMat(0x3b3328, 0.9);
  mIn.side = THREE.BackSide;
  const mDeck = makeMat(0x6e5439, 0.9);
  mDeck.side = THREE.DoubleSide;
  const mWood = makeMat(0xb99a6a, 0.7);
  const mCream = makeMat(0xd9c9a0, 0.8);
  const mLight = makeMat(0xefe6cf, 0.7);
  const mGlass = makeMat(0x1c2b33, 0.18, 0.32);
  reg.windowMats.push(mGlass);
  const mRoof = makeMat(0x33474a, 0.7);
  const mDark = makeMat(0x2b2b2b, 0.7);
  const mRust = makeMat(0x8c4a2b, 0.8);
  const mMast = makeMat(0x7a5a40, 0.8);
  const mRig = makeMat(0x3b2f27, 0.9);
  const mMetal = makeMat(0x9aa0a0, 0.5, 0.4);
  const mRope = makeMat(0x4a3f33, 0.95);

  const surf = (
    fn: (u: number, v: number) => THREE.Vector3,
    nu: number,
    nv: number,
    flip: boolean,
    mat: THREE.Material,
    back?: THREE.Material,
  ) => {
    const pos: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i <= nu; i++) {
      for (let j = 0; j <= nv; j++) {
        const p = fn(i / nu, j / nv);
        pos.push(p.x, p.y, p.z);
      }
    }
    for (let i = 0; i < nu; i++) {
      for (let j = 0; j < nv; j++) {
        const a = i * (nv + 1) + j;
        const b = a + nv + 1;
        if (flip) idx.push(a, a + 1, b, a + 1, b + 1, b);
        else idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    reg.disposables.geometries.push(g);
    boat.add(new THREE.Mesh(g, mat));
    if (back) boat.add(new THREE.Mesh(g, back));
  };

  // Hull sides + inner lining
  [1, -1].forEach((s) => {
    surf((u, v) => P(u, 0.4 * v, s), 48, 6, s < 0, mRed, mIn);
    surf((u, v) => P(u, 0.4 + 0.6 * v, s), 48, 10, s < 0, mTeal, mIn);
  });
  // Closed stern transom
  surf((u, v) => P(0, 0.4 * v, -1 + 2 * u), 8, 6, false, mRed);
  surf((u, v) => P(0, 0.4 + 0.6 * v, -1 + 2 * u), 8, 10, false, mTeal);
  // Solid full-hull wooden deck
  surf((u, v) => P(u, 0.72, -1 + 2 * v), 48, 6, true, mDeck);

  /* ---------- Geometry Helpers ---------- */
  const UY = new V3(0, 1, 0);
  const cylG = new THREE.CylinderGeometry(1, 1, 1, 6);
  reg.disposables.geometries.push(cylG);

  const toVec = (a: THREE.Vector3 | [number, number, number]) =>
    a instanceof THREE.Vector3 ? a.clone() : new V3(a[0], a[1], a[2]);

  const rod = (
    aIn: THREE.Vector3 | [number, number, number],
    bIn: THREE.Vector3 | [number, number, number],
    r: number,
    mat: THREE.Material,
    par?: THREE.Object3D,
  ) => {
    const a = toVec(aIn);
    const b = toVec(bIn);
    const d = b.clone().sub(a);
    const len = d.length();
    const m = new THREE.Mesh(cylG, mat);
    m.position.copy(a).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(UY, d.normalize());
    m.scale.set(r, len, r);
    (par || boat).add(m);
    return m;
  };

  const box = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    par?: THREE.Object3D,
  ) => {
    const geo = new THREE.BoxGeometry(w, h, d);
    reg.disposables.geometries.push(geo);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    (par || boat).add(m);
    return m;
  };

  const tube = (pts: THREE.Vector3[], r: number, mat: THREE.Material, seg = 80) => {
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, 6, false);
    reg.disposables.geometries.push(geo);
    const m = new THREE.Mesh(geo, mat);
    boat.add(m);
    return m;
  };

  const edge = (v: number, s: number, o = 0) => {
    const a: THREE.Vector3[] = [];
    for (let i = 0; i <= 40; i++) {
      const p = P(i / 40, v, s);
      p.z += s * o;
      a.push(p);
    }
    return a;
  };

  const stick = (o: THREE.Object3D, t: number, v: number, s: number, off: number) => {
    const e = 0.005;
    const p = P(t, v, s);
    const a = P(t + e, v, s).sub(P(t - e, v, s));
    const b = P(t, v + e, s).sub(P(t, v - e, s));
    const n = new V3().crossVectors(a, b).normalize();
    if (n.z * s < 0) n.negate();
    o.position.copy(p).addScaledVector(n, off);
    o.quaternion.setFromUnitVectors(new V3(0, 0, 1), n);
    boat.add(o);
  };

  /* ---------- Gunwales, Rubbing Strake, Stempost ---------- */
  [1, -1].forEach((s) => {
    tube(edge(1, s), 0.06, mWood);
    tube(edge(0.62, s, 0.01), 0.045, mWood);
  });
  tube([P(0, 1, -1), P(0, 1, 0), P(0, 1, 1)], 0.06, mWood, 8);

  const stem: THREE.Vector3[] = [];
  for (let i = 0; i <= 12; i++) stem.push(P(1, 0.35 + (0.65 * i) / 12, 0));
  tube(stem, 0.07, mWood, 24);
  const sp = P(1, 1, 0);
  box(0.18, 0.2, 0.14, sp.x + 0.03, sp.y + 0.06, 0, mWood);
  rod([sp.x - 0.1, sp.y - 0.1, 0.1], [sp.x + 1.1, sp.y + 0.1, 0.35], 0.012, mRig);

  /* ---------- Wooden Wheelhouse / Cabin ---------- */
  const cab = new THREE.Group();
  cab.position.set(-0.1, 0, 0);
  boat.add(cab);

  box(3.5, 1.6, 2.0, 0, 0.35, 0, mCream, cab);
  box(3.8, 0.12, 2.2, 0, 1.21, 0, mRoof, cab);
  [1, -1].forEach((s) => {
    [-1.3, -0.65, 0, 0.65, 1.3].forEach((x) => {
      box(0.5, 0.5, 0.06, x, 0.65, s * 1.01, mLight, cab);
      box(0.38, 0.38, 0.08, x, 0.65, s * 1.015, mGlass, cab);
    });
    box(0.5, 0.8, 0.06, -0.65, 0, s * 1.01, mDeck, cab);
  });
  [-0.45, 0.45].forEach((z) => {
    box(0.06, 0.5, 0.5, 1.76, 0.65, z, mLight, cab);
    box(0.08, 0.38, 0.38, 1.765, 0.65, z, mGlass, cab);
  });
  box(0.06, 1.1, 0.6, -1.76, 0.1, 0, mDeck, cab);

  const chGeo = new THREE.CylinderGeometry(0.16, 0.17, 0.55, 14);
  reg.disposables.geometries.push(chGeo);
  const ch = new THREE.Mesh(chGeo, mDark);
  ch.position.set(-0.85, 1.55, 0);
  cab.add(ch);

  const chrGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.07, 14);
  reg.disposables.geometries.push(chrGeo);
  const chr = new THREE.Mesh(chrGeo, mRust);
  chr.position.set(-0.85, 1.85, 0);
  cab.add(chr);

  rod([0.2, 1.27, 0], [0.2, 2.1, 0], 0.04, mMetal, cab);
  box(0.7, 0.05, 0.05, 0.2, 1.95, 0, mMetal, cab);
  box(0.2, 0.15, 0.15, 0.2, 2.2, 0, mRust, cab);
  box(0.14, 0.12, 0.12, 0.55, 1.95, 0, mRust, cab);

  const antennaPairs: Array<[[number, number, number], [number, number, number]]> = [
    [[0.15, 1.27, 0.3], [0.2, 4.2, 0.3]],
    [[-1.4, 1.27, 0.5], [-1.45, 3.7, 0.5]],
    [[-0.2, 1.27, -0.5], [-0.95, 3.4, -0.5]],
    [[0.6, 1.27, -0.4], [0.9, 2.9, -0.4]],
    [[0.45, 1.27, 0], [0.55, 4.0, 0]],
  ];
  antennaPairs.forEach((a) => rod(a[0], a[1], 0.014, mRig, cab));

  /* ---------- Aft Roof Ladder ---------- */
  {
    const lo = new V3(-2.5, deckY(0.25), 0.45);
    const hi = new V3(-1.95, 1.2, 0.45);
    rod(lo, hi, 0.025, mMetal);
    rod(lo.clone().setZ(0.85), hi.clone().setZ(0.85), 0.025, mMetal);
    for (let i = 1; i < 7; i++) {
      const f = i / 7;
      const a = lo.clone().lerp(hi, f);
      rod(a, a.clone().setZ(0.85), 0.018, mMetal);
    }
  }

  /* ---------- Tall Mast & Indonesian Flag (Merah-Putih) ---------- */
  const mastGeo = new THREE.CylinderGeometry(0.05, 0.1, 7.0, 10);
  reg.disposables.geometries.push(mastGeo);
  const mastG = new THREE.Mesh(mastGeo, mMast);
  mastG.position.set(-2.8, 3.05, 0);
  boat.add(mastG);

  const colGeo = new THREE.CylinderGeometry(0.16, 0.18, 0.25, 12);
  reg.disposables.geometries.push(colGeo);
  const col = new THREE.Mesh(colGeo, mWood);
  col.position.set(-2.8, deckY(0.22) + 0.05, 0);
  boat.add(col);

  const flagG = new THREE.PlaneGeometry(1.2, 0.6, 12, 2);
  flagG.translate(-0.6, 0, 0);
  const fp = flagG.attributes.position as THREE.BufferAttribute;
  const fb: Array<[number, number]> = [];
  for (let i = 0; i < fp.count; i++) {
    const u = -fp.getX(i) / 1.2;
    fp.setY(i, fp.getY(i) * (1 - 0.55 * u));
    fb.push([fp.getX(i), u]);
  }
  const flagTex = (() => {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const x = c.getContext("2d");
    if (x) {
      x.fillStyle = "#e0101e";
      x.fillRect(0, 0, 64, 32);
      x.fillStyle = "#ffffff";
      x.fillRect(0, 32, 64, 32);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  })();
  const flagMat = new THREE.MeshStandardMaterial({
    map: flagTex,
    roughness: 0.8,
    side: THREE.DoubleSide,
    emissive: new THREE.Color(0x444444),
    emissiveMap: flagTex,
  });
  reg.disposables.geometries.push(flagG);
  reg.disposables.materials.push(flagMat);
  reg.disposables.textures.push(flagTex);

  const flag = new THREE.Mesh(flagG, flagMat);
  flag.position.set(-2.8, 6.2, 0);
  boat.add(flag);

  /* ---------- Rigging Stays ---------- */
  const Mh = new V3(-2.8, 6.5, 0);
  [1, -1].forEach((s) => {
    rod(Mh, P(0.03, 1, s), 0.014, mRig);
    rod(new V3(-2.8, 5.9, 0), P(0.2, 1, s), 0.014, mRig);
    rod(new V3(-2.8, 5.6, 0), P(0.27, 1, s), 0.014, mRig);
    rod(Mh, new V3(-2.0, 1.27, s * 1.0), 0.014, mRig);
  });
  rod(Mh, P(1, 1, 0), 0.014, mRig);

  /* ---------- Deck Gear ---------- */
  box(0.9, 0.4, 0.75, -3.4, deckY(0.16) + 0.2, 0.2, makeMat(0xb0432f, 0.8));
  {
    const sphGeo = new THREE.SphereGeometry(0.26, 16, 12);
    reg.disposables.geometries.push(sphGeo);
    const sph = new THREE.Mesh(sphGeo, makeMat(0xa8a69a, 0.9));
    sph.position.set(-3.95, deckY(0.105) + 0.28, 0.45);
    boat.add(sph);
  }
  {
    const blGeo = new THREE.CylinderGeometry(0.07, 0.09, 0.6, 10);
    reg.disposables.geometries.push(blGeo);
    const bl = new THREE.Mesh(blGeo, mWood);
    bl.position.set(-4.5, deckY(0.05) + 0.3, 0);
    boat.add(bl);
  }

  /* ---------- Hanging Side Fenders ---------- */
  const mFend = makeMat(0xc27846, 0.9);
  const fG = new THREE.CylinderGeometry(0.1, 0.1, 0.42, 10);
  reg.disposables.geometries.push(fG);
  [0.06, 0.135, 0.31, 0.48].forEach((t) =>
    [1, -1].forEach((s) => {
      const p = P(t, 0.5, s);
      p.z += s * 0.12;
      const f = new THREE.Mesh(fG, mFend);
      f.position.copy(p);
      boat.add(f);
      const g = P(t, 1, s);
      g.z += s * 0.04;
      rod(g, p.clone().add(new V3(0, 0.21, 0)), 0.012, mRope);
    }),
  );

  /* ---------- Portholes & Hull Brand FISHPRO ---------- */
  const hullNumTex = (() => {
    const c = document.createElement("canvas");
    c.width = 360;
    c.height = 100;
    const x = c.getContext("2d");
    if (x) {
      x.font = '800 62px "Plus Jakarta Sans", "Trebuchet MS", Arial, sans-serif';
      x.fillStyle = "#efe6cf";
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.fillText("FISHPRO", 180, 52);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  })();
  const brassMat = makeMat(0x8a6d3b, 0.5, 0.5);
  const torusG = new THREE.TorusGeometry(0.1, 0.025, 8, 20);
  const circleG = new THREE.CircleGeometry(0.1, 20);
  const numPlaneG = new THREE.PlaneGeometry(1.55, 0.44);
  const numMat = new THREE.MeshBasicMaterial({
    map: hullNumTex,
    transparent: true,
    depthWrite: false,
  });
  reg.disposables.geometries.push(torusG, circleG, numPlaneG);
  reg.disposables.materials.push(numMat);
  reg.disposables.textures.push(hullNumTex);

  [1, -1].forEach((s) => {
    [0.2, 0.29, 0.41].forEach((t) => {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(torusG, brassMat));
      g.add(new THREE.Mesh(circleG, mGlass));
      stick(g, t, 0.78, s, 0.012);
    });
    const n = new THREE.Mesh(numPlaneG, numMat);
    stick(n, 0.77, 0.8, s, 0.015);
  });

  /* ---------- 3 Stylized Crew Figures ---------- */
  const person = (
    x: number,
    y: number,
    z: number,
    ry: number,
    shirt: number,
    o: { sit?: boolean; hat?: boolean; raise?: boolean },
  ) => {
    const g = new THREE.Group();
    const sk = makeMat(0xc08a62, 0.8);
    const pant = makeMat(0x2a3340, 0.9);
    const sh = makeMat(shirt, 0.9);
    const cyl = (a: number, b: number, h: number) => {
      const geo = new THREE.CylinderGeometry(a, b, h, 10);
      reg.disposables.geometries.push(geo);
      return geo;
    };
    const add = (
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      px: number,
      py: number,
      pz: number,
      rx = 0,
      rz = 0,
    ) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(px, py, pz);
      m.rotation.x = rx;
      m.rotation.z = rz;
      g.add(m);
      return m;
    };

    let hy: number;
    if (o.sit) {
      [-0.1, 0.1].forEach((dz) => {
        add(cyl(0.075, 0.07, 0.5), pant, 0.25, 0.08, dz, 0, PI / 2);
        add(cyl(0.065, 0.055, 0.5), pant, 0.5, -0.17, dz);
      });
      add(cyl(0.2, 0.18, 0.55), sh, 0, 0.4, 0);
      hy = 0.88;
      [-0.26, 0.26].forEach((dz) => add(cyl(0.05, 0.045, 0.45), sh, 0.1, 0.38, dz, 0, 0.6));
    } else {
      [-0.1, 0.1].forEach((dz) => add(cyl(0.08, 0.07, 0.8), pant, 0, 0.4, dz));
      add(cyl(0.2, 0.17, 0.6), sh, 0, 1.1, 0);
      hy = 1.55;
      add(cyl(0.05, 0.045, 0.55), sh, 0, 1.08, -0.26, 0, 0.15);
      if (o.raise) add(cyl(0.05, 0.045, 0.55), sh, 0.256, 1.45, 0.26, 0, -1.2);
      else add(cyl(0.05, 0.045, 0.55), sh, 0, 1.08, 0.26, 0, 0.15);
    }
    const headGeo = new THREE.SphereGeometry(0.13, 14, 12);
    reg.disposables.geometries.push(headGeo);
    add(headGeo, sk, 0, hy, 0);

    if (o.hat) {
      const hatGeo = new THREE.ConeGeometry(0.3, 0.17, 16);
      reg.disposables.geometries.push(hatGeo);
      add(hatGeo, makeMat(0xd8c27a, 0.9), 0, hy + 0.14, 0);
    } else {
      add(cyl(0.14, 0.14, 0.06), makeMat(0x1f3a5a, 0.9), 0, hy + 0.1, 0);
    }

    g.position.set(x, y, z);
    g.rotation.y = ry;
    g.scale.setScalar(0.95);
    boat.add(g);
  };

  person(-3.9, deckY(0.105), -0.5, -0.6, 0xb5532f, {});
  person(-3.4, deckY(0.16) + 0.4, 0.2, -1.2, 0x3f6f8a, { sit: true });
  person(2.9, deckY(0.79), 0.15, 0.15, 0xd9d4c4, { hat: true, raise: true });

  boat.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
  });

  return {
    group: root,
    update(elapsed: number) {
      boat.position.y = 0.72 + sampleOceanWaveHeight(1.2, 0.8, elapsed) * 0.65;
      boat.rotation.z = Math.sin(elapsed * 0.9) * 0.022;
      boat.rotation.x = Math.sin(elapsed * 0.7) * 0.014;

      // Flutter Indonesian flag vertices smoothly in the breeze
      for (let i = 0; i < fp.count; i++) {
        fp.setZ(i, Math.sin(fb[i][1] * 7 - elapsed * 6) * 0.1 * fb[i][1]);
      }
      fp.needsUpdate = true;
    },
  };
}
