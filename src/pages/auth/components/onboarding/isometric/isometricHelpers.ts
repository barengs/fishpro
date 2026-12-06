import * as THREE from "three";

export interface ThemeReactiveMaterials {
  concreteMats: THREE.MeshStandardMaterial[];
  whiteWallMats: THREE.MeshStandardMaterial[];
  windowMats: THREE.MeshStandardMaterial[];
  roadMats: THREE.MeshStandardMaterial[];
  pylonMats: THREE.MeshStandardMaterial[];
  lampBulbMats: THREE.MeshStandardMaterial[];
  headlightMats: THREE.MeshStandardMaterial[];
  skylightMats: THREE.MeshStandardMaterial[];
  oceanMat: THREE.MeshStandardMaterial;
  oceanGridDayTex: THREE.CanvasTexture;
  oceanGridNightTex: THREE.CanvasTexture;
  concreteDayTex: THREE.CanvasTexture;
  concreteNightTex: THREE.CanvasTexture;
  labelPlanes: Array<{
    mesh: THREE.Mesh;
    dayTex: THREE.CanvasTexture;
    nightTex: THREE.CanvasTexture;
  }>;
  disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
    textures: THREE.Texture[];
  };
}

export function sampleOceanWaveHeight(wx: number, wz: number, elapsed: number): number {
  const swell1 = Math.sin(wx * 0.36 + wz * 0.22 + elapsed * 1.15) * 0.26;
  const swell2 = Math.cos(wx * 0.24 - wz * 0.38 + elapsed * 0.9) * 0.18;
  const ripple = Math.sin((wx - wz) * 0.62 - elapsed * 1.6) * 0.07;
  return swell1 + swell2 + ripple;
}

export function createOceanSurfaceTexture(isDark: boolean): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = isDark ? "#061936" : "#0d79bd";
    ctx.fillRect(0, 0, size, size);

    // Soft organic ocean caustic / ripple highlights (zero square tiles)
    ctx.lineCap = "round";
    for (let i = 0; i < 18; i++) {
      const yBase = (i / 18) * size;
      ctx.strokeStyle = isDark
        ? i % 3 === 0
          ? "rgba(56, 189, 248, 0.10)"
          : "rgba(30, 64, 175, 0.12)"
        : i % 3 === 0
          ? "rgba(224, 242, 254, 0.20)"
          : "rgba(125, 211, 252, 0.14)";
      ctx.lineWidth = i % 3 === 0 ? 3.5 : 2;
      ctx.beginPath();
      for (let x = 0; x <= size; x += 32) {
        const dy =
          Math.sin((x / size) * Math.PI * 2 + i * 0.9) * 10 +
          Math.cos((x / size) * Math.PI * 4 - i * 0.6) * 5;
        if (x === 0) ctx.moveTo(x, yBase + dy);
        else ctx.lineTo(x, yBase + dy);
      }
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createMaterialRegistry(): ThemeReactiveMaterials {
  const oceanGridDayTex = createOceanSurfaceTexture(false);
  oceanGridDayTex.repeat.set(16, 16);
  const oceanGridNightTex = createOceanSurfaceTexture(true);
  oceanGridNightTex.repeat.set(16, 16);

  const concreteDayTex = createGridTexture("#edf2f7", "rgba(148, 163, 184, 0.34)", "rgba(203, 213, 225, 0.18)");
  concreteDayTex.repeat.set(14, 14);
  const concreteNightTex = createGridTexture("#1d2b44", "rgba(71, 85, 105, 0.42)", "rgba(51, 65, 85, 0.22)");
  concreteNightTex.repeat.set(14, 14);

  const oceanMat = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    map: oceanGridDayTex,
    roughness: 0.28,
    metalness: 0.12,
  });

  return {
    concreteMats: [],
    whiteWallMats: [],
    windowMats: [],
    roadMats: [],
    pylonMats: [],
    lampBulbMats: [],
    headlightMats: [],
    skylightMats: [],
    oceanMat,
    oceanGridDayTex,
    oceanGridNightTex,
    concreteDayTex,
    concreteNightTex,
    labelPlanes: [],
    disposables: {
      geometries: [],
      materials: [oceanMat],
      textures: [oceanGridDayTex, oceanGridNightTex, concreteDayTex, concreteNightTex],
    },
  };
}

export function applyDioramaTheme(reg: ThemeReactiveMaterials, isDark: boolean) {
  reg.oceanMat.map = isDark ? reg.oceanGridNightTex : reg.oceanGridDayTex;
  reg.oceanMat.needsUpdate = true;

  for (const m of reg.concreteMats) {
    m.map = isDark ? reg.concreteNightTex : reg.concreteDayTex;
    m.color.set(isDark ? "#cfd8e3" : "#ffffff");
    m.needsUpdate = true;
  }
  for (const m of reg.whiteWallMats) {
    m.color.set(isDark ? "#cbd5e1" : "#f8fafc");
  }
  for (const m of reg.windowMats) {
    m.color.set(isDark ? "#1e293b" : "#0f1e36");
    m.emissive.set(isDark ? "#fde68a" : "#000000");
    m.emissiveIntensity = isDark ? 0.65 : 0;
  }
  for (const m of reg.skylightMats) {
    m.color.set(isDark ? "#0f294a" : "#1e3a5f");
    m.emissive.set(isDark ? "#38bdf8" : "#0284c7");
    m.emissiveIntensity = isDark ? 0.45 : 0.12;
  }
  for (const m of reg.roadMats) {
    m.color.set(isDark ? "#0f172a" : "#222c3c");
  }
  for (const m of reg.pylonMats) {
    m.color.set(isDark ? "#ea580c" : "#f97316");
    m.emissive.set(isDark ? "#c2410c" : "#000000");
    m.emissiveIntensity = isDark ? 0.22 : 0;
  }
  for (const m of reg.lampBulbMats) {
    m.color.set(isDark ? "#fef08a" : "#fffbeb");
    m.emissive.set("#fde047");
    m.emissiveIntensity = isDark ? 1.8 : 0.35;
  }
  for (const m of reg.headlightMats) {
    m.color.set("#ffffff");
    m.emissive.set("#fef08a");
    m.emissiveIntensity = isDark ? 1.8 : 0.2;
  }
  for (const entry of reg.labelPlanes) {
    const mat = entry.mesh.material as THREE.MeshBasicMaterial;
    mat.map = isDark ? entry.nightTex : entry.dayTex;
    mat.needsUpdate = true;
  }
}

export function createGridTexture(
  bg: string,
  majorLine: string,
  minorLine: string,
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = minorLine;
    ctx.lineWidth = 1.5;
    const minorStep = size / 4;
    for (let i = 1; i < 4; i++) {
      const p = i * minorStep;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
      ctx.stroke();
    }

    ctx.strokeStyle = majorLine;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(0, 0, size, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

export function createRoundedRectShape(width: number, depth: number, radius: number): THREE.Shape {
  const shape = new THREE.Shape();
  const x = -width / 2;
  const y = -depth / 2;
  const r = Math.min(radius, width / 2, depth / 2);

  shape.moveTo(x + r, y);
  shape.lineTo(x + width - r, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + r);
  shape.lineTo(x + width, y + depth - r);
  shape.quadraticCurveTo(x + width, y + depth, x + width - r, y + depth);
  shape.lineTo(x + r, y + depth);
  shape.quadraticCurveTo(x, y + depth, x, y + depth - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

export function createHullShape(length: number, beam: number): THREE.Shape {
  const shape = new THREE.Shape();
  const hl = length / 2;
  const hb = beam / 2;

  // Pointed smooth bow at +Y in 2D shape space (rotated later to +X or -Z)
  shape.moveTo(-hb * 0.72, -hl);
  shape.quadraticCurveTo(-hb * 0.92, -hl, -hb * 0.96, -hl * 0.76);
  shape.lineTo(-hb, hl * 0.18);
  shape.quadraticCurveTo(-hb * 0.96, hl * 0.68, 0, hl);
  shape.quadraticCurveTo(hb * 0.96, hl * 0.68, hb, hl * 0.18);
  shape.lineTo(hb * 0.96, -hl * 0.76);
  shape.quadraticCurveTo(hb * 0.92, -hl, hb * 0.72, -hl);
  shape.closePath();
  return shape;
}

export function createRoofRingTexture(
  badgeChar: string,
  ringColor: string,
  subRingColor: string,
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.clearRect(0, 0, size, size);

    ctx.strokeStyle = subRingColor;
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, 102, 0, Math.PI * 2);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, 72, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = ringColor;
    ctx.font = "800 68px 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(badgeChar, size / 2, size / 2 + 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createBrandPlaqueTexture(
  title: string,
  dotColor = "#f97316",
  textColor = "#0f172a",
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.clearRect(0, 0, 512, 160);
    ctx.fillStyle = textColor;
    ctx.font = "800 84px 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(title, 246, 84);

    const w = ctx.measureText(title).width;
    ctx.fillStyle = dotColor;
    ctx.beginPath();
    ctx.arc(246 + w / 2 + 16, 102, 10, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createVerticalPylonTexture(lines: string[]): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#f97316";
    ctx.fillRect(0, 0, 256, 512);

    // Subtle crisp architectural ribbing matching the reference slab
    ctx.fillStyle = "rgba(154, 52, 18, 0.14)";
    for (let x = 14; x < 256; x += 18) {
      ctx.fillRect(x, 0, 3, 512);
    }

    ctx.fillStyle = "rgba(255, 255, 255, 0.94)";
    ctx.font = "600 32px 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    lines.forEach((line, idx) => {
      ctx.fillText(line, 30, 38 + idx * 42);
    });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createIotScreenTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#061529";
    ctx.fillRect(0, 0, 512, 256);

    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 492, 236);

    ctx.fillStyle = "#22c55e";
    ctx.beginPath();
    ctx.arc(458, 46, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#7dd3fc";
    ctx.font = "700 28px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText("TIMBANGAN IoT", 34, 56);

    ctx.fillStyle = "#f8fafc";
    ctx.font = "800 108px ui-monospace, Menlo, Consolas, monospace";
    ctx.fillText("38.2kg", 36, 178);

    ctx.fillStyle = "#38bdf8";
    ctx.font = "600 24px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText("OTOMATIS · TERKUNCI", 34, 222);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createGroundLabelTexture(
  line1: string,
  line2: string,
  color: string,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 680;
  canvas.height = 192;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.clearRect(0, 0, 680, 192);
    ctx.fillStyle = color;
    ctx.font = "700 48px 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(line1, 16, 22);
    ctx.fillText(line2, 16, 86);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export type CrewPose = "idle" | "carry" | "inspect";

export function buildStylizedFish(
  reg: ThemeReactiveMaterials,
  bodyMat: THREE.Material,
  finMat: THREE.Material,
): THREE.Group {
  const fish = new THREE.Group();

  // True 3D sculpted fish profile (+X head, -X forked V-tail, +Y dorsal fin)
  const profile = new THREE.Shape();
  profile.moveTo(0.24, 0.0);
  profile.quadraticCurveTo(0.19, 0.11, 0.04, 0.115);
  // Swept dorsal fin
  profile.lineTo(-0.01, 0.2);
  profile.lineTo(-0.09, 0.1);
  // Taper to tail peduncle + crisp forked V-tail
  profile.quadraticCurveTo(-0.17, 0.055, -0.22, 0.032);
  profile.lineTo(-0.34, 0.13);
  profile.lineTo(-0.27, 0.0);
  profile.lineTo(-0.34, -0.13);
  profile.lineTo(-0.22, -0.032);
  // Curved fish belly
  profile.quadraticCurveTo(-0.05, -0.115, 0.14, -0.085);
  profile.quadraticCurveTo(0.21, -0.055, 0.24, 0.0);

  const bodyGeo = new THREE.ExtrudeGeometry(profile, {
    depth: 0.05,
    bevelEnabled: true,
    bevelThickness: 0.028,
    bevelSize: 0.022,
    bevelSegments: 3,
    curveSegments: 16,
  });
  bodyGeo.translate(0, 0, -0.025);
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  bodyMesh.castShadow = true;
  fish.add(bodyMesh);

  // Subtle dorsal crest & tail fin highlight for high contrast from above
  const finGeo = new THREE.ConeGeometry(0.055, 0.14, 4);
  finGeo.rotateZ(0.45);
  const dorsal = new THREE.Mesh(finGeo, finMat);
  dorsal.position.set(-0.03, 0.14, 0);
  fish.add(dorsal);

  // Distinct dark eyes on both flanks
  const eyeGeo = new THREE.SphereGeometry(0.02, 8, 6);
  const eyeMat = new THREE.MeshStandardMaterial({ color: "#0f172a", roughness: 0.3 });
  [-0.048, 0.048].forEach((zSide) => {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(0.155, 0.035, zSide);
    fish.add(eye);
  });

  reg.disposables.geometries.push(bodyGeo, finGeo, eyeGeo);
  reg.disposables.materials.push(eyeMat);
  return fish;
}

export function buildCrewFigure(
  reg: ThemeReactiveMaterials,
  torsoColor: string,
  hatColor: string,
  pantsColor = "#1e293b",
  pose: CrewPose = "idle",
): THREE.Group {
  const person = new THREE.Group();

  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.86 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: "#0f172a", roughness: 0.8 });
  const torsoMat = new THREE.MeshStandardMaterial({ color: torsoColor, roughness: 0.82 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.84 });
  const skinMat = new THREE.MeshStandardMaterial({ color: "#f5d0a9", roughness: 0.78 });
  const hairMat = new THREE.MeshStandardMaterial({ color: "#292524", roughness: 0.88 });
  const hatMat = new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.72 });

  // 1. Two articulated legs + forward shoes
  const legGeo = new THREE.CylinderGeometry(0.055, 0.045, 0.34, 10);
  const shoeGeo = new THREE.BoxGeometry(0.095, 0.065, 0.16);

  const createLeg = (xPos: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(xPos, 0.38, 0);

    const leg = new THREE.Mesh(legGeo, pantsMat);
    leg.position.y = -0.17;
    leg.castShadow = true;
    pivot.add(leg);

    const shoe = new THREE.Mesh(shoeGeo, shoeMat);
    shoe.position.set(0, -0.345, 0.025);
    shoe.castShadow = true;
    pivot.add(shoe);

    return pivot;
  };

  const leftLeg = createLeg(-0.072);
  const rightLeg = createLeg(0.072);
  person.add(leftLeg, rightLeg);

  // 2. Pelvis + Broad Human Shoulders Torso + Collar + Neck
  const beltGeo = new THREE.BoxGeometry(0.25, 0.06, 0.16);
  const belt = new THREE.Mesh(beltGeo, shoeMat);
  belt.position.y = 0.4;
  person.add(belt);

  const torsoGeo = new THREE.BoxGeometry(0.28, 0.32, 0.165);
  const torso = new THREE.Mesh(torsoGeo, torsoMat);
  torso.position.y = 0.58;
  torso.castShadow = true;
  person.add(torso);

  const collarGeo = new THREE.BoxGeometry(0.14, 0.06, 0.172);
  const collar = new THREE.Mesh(collarGeo, shirtMat);
  collar.position.set(0, 0.72, 0.005);
  person.add(collar);

  const neckGeo = new THREE.CylinderGeometry(0.048, 0.056, 0.08, 10);
  const neck = new THREE.Mesh(neckGeo, skinMat);
  neck.position.y = 0.77;
  person.add(neck);

  // 3. Two Distinct Arms + Hands with Pose Support
  const armGeo = new THREE.CylinderGeometry(0.042, 0.036, 0.27, 8);
  const handGeo = new THREE.SphereGeometry(0.042, 8, 8);

  const createArm = (xPos: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(xPos, 0.71, 0);

    const arm = new THREE.Mesh(armGeo, torsoMat);
    arm.position.y = -0.135;
    arm.castShadow = true;
    pivot.add(arm);

    const hand = new THREE.Mesh(handGeo, skinMat);
    hand.position.y = -0.285;
    pivot.add(hand);

    return pivot;
  };

  const leftArm = createArm(-0.185);
  const rightArm = createArm(0.185);

  if (pose === "carry") {
    leftArm.rotation.set(-Math.PI * 0.36, 0, -0.08);
    rightArm.rotation.set(-Math.PI * 0.36, 0, 0.08);
  } else if (pose === "inspect") {
    leftArm.rotation.set(-0.1, 0, 0.12);
    rightArm.rotation.set(-Math.PI * 0.32, 0, -0.12);
    // Tablet / clipboard held in officer hand
    const tabGeo = new THREE.BoxGeometry(0.14, 0.02, 0.19);
    const tabScreenGeo = new THREE.BoxGeometry(0.11, 0.024, 0.14);
    const tabMat = new THREE.MeshStandardMaterial({
      color: "#38bdf8",
      emissive: "#38bdf8",
      emissiveIntensity: 0.45,
    });
    const tab = new THREE.Mesh(tabGeo, shoeMat);
    tab.position.set(0, -0.29, 0.08);
    const tabScreen = new THREE.Mesh(tabScreenGeo, tabMat);
    tabScreen.position.set(0, -0.285, 0.08);
    rightArm.add(tab, tabScreen);
    reg.disposables.geometries.push(tabGeo, tabScreenGeo);
    reg.disposables.materials.push(tabMat);
  } else {
    leftArm.rotation.set(0.06, 0, 0.14);
    rightArm.rotation.set(-0.06, 0, -0.14);
  }
  person.add(leftArm, rightArm);

  // 4. Head + Hair + Cap with Distinct Front Visor Peak
  const headGeo = new THREE.SphereGeometry(0.115, 14, 12);
  const head = new THREE.Mesh(headGeo, skinMat);
  head.position.y = 0.89;
  head.castShadow = true;
  person.add(head);

  const hairGeo = new THREE.SphereGeometry(0.118, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.52);
  const hair = new THREE.Mesh(hairGeo, hairMat);
  hair.position.set(0, 0.9, -0.025);
  hair.rotation.x = -0.35;
  person.add(hair);

  const capDomeGeo = new THREE.CylinderGeometry(0.112, 0.126, 0.075, 14);
  const capDome = new THREE.Mesh(capDomeGeo, hatMat);
  capDome.position.y = 0.975;
  capDome.castShadow = true;
  person.add(capDome);

  const visorGeo = new THREE.BoxGeometry(0.16, 0.024, 0.11);
  const visor = new THREE.Mesh(visorGeo, hatMat);
  visor.position.set(0, 0.945, 0.115);
  visor.castShadow = true;
  person.add(visor);

  person.userData.leftLeg = leftLeg;
  person.userData.rightLeg = rightLeg;

  reg.disposables.geometries.push(
    legGeo,
    shoeGeo,
    beltGeo,
    torsoGeo,
    collarGeo,
    neckGeo,
    armGeo,
    handGeo,
    headGeo,
    hairGeo,
    capDomeGeo,
    visorGeo,
  );
  reg.disposables.materials.push(
    pantsMat,
    shoeMat,
    torsoMat,
    shirtMat,
    skinMat,
    hairMat,
    hatMat,
  );
  return person;
}

export function animateCrewStride(person: THREE.Group, swingAngle: number) {
  const leftLeg = person.userData.leftLeg as THREE.Group | undefined;
  const rightLeg = person.userData.rightLeg as THREE.Group | undefined;
  if (leftLeg) leftLeg.rotation.x = swingAngle;
  if (rightLeg) rightLeg.rotation.x = -swingAngle;
}

export function hasWebGLContext(): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return false;
  }
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

export function disposeGroupResources(reg: ThemeReactiveMaterials) {
  reg.disposables.geometries.forEach((g) => g.dispose());
  reg.disposables.materials.forEach((m) => m.dispose());
  reg.disposables.textures.forEach((t) => t.dispose());
}
