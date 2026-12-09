import * as THREE from "three";
import type { ThemeReactiveMaterials } from "./isometricHelpers";

export interface HeroEnvironmentHandle {
  group: THREE.Group;
  update: (elapsed: number, nightAmt: number, heroVisibility: number) => void;
}

function createSkyBackdropTexture(mode: "day" | "twilight" | "night"): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    if (mode === "night") {
      const grad = ctx.createLinearGradient(0, 0, 0, 512);
      grad.addColorStop(0, "#091124");
      grad.addColorStop(0.28, "#13264d");
      grad.addColorStop(0.48, "#1d3b75");
      grad.addColorStop(0.56, "#0f172a");
      grad.addColorStop(1, "#091124");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1024, 512);
    } else if (mode === "twilight") {
      const grad = ctx.createLinearGradient(0, 0, 0, 512);
      grad.addColorStop(0, "#3b2d7a");
      grad.addColorStop(0.26, "#7e3b8f");
      grad.addColorStop(0.42, "#f07b5f");
      grad.addColorStop(0.52, "#fed7aa");
      grad.addColorStop(1, "#1e1b4b");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1024, 512);
    } else {
      // Crisp 2-tone flat cel-shaded anime sky adapted to FishPro's ocean cyan-blue palette
      ctx.fillStyle = "#5cc4d6";
      ctx.fillRect(0, 0, 1024, 260);
      ctx.fillStyle = "#1b8aa3";
      ctx.fillRect(0, 260, 1024, 252);

      // Hard-edged diagonal organic anime cloud streaks (no blur, matching reference silhouette)
      ctx.fillStyle = "#9ae6f0";
      const drawOrganicStreak = (ox: number, oy: number, scale: number) => {
        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(scale, scale);
        ctx.rotate(-0.42);
        ctx.beginPath();
        ctx.moveTo(-110, 8);
        ctx.lineTo(-75, -10);
        ctx.lineTo(-42, -4);
        ctx.lineTo(-10, -22);
        ctx.lineTo(35, -14);
        ctx.lineTo(70, -24);
        ctx.lineTo(118, -6);
        ctx.lineTo(95, 12);
        ctx.lineTo(52, 8);
        ctx.lineTo(22, 22);
        ctx.lineTo(-18, 12);
        ctx.lineTo(-58, 20);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      };

      const streaks: Array<[number, number, number]> = [
        [120, 120, 1.15],
        [310, 165, 0.95],
        [490, 105, 1.25],
        [670, 175, 1.05],
        [860, 130, 1.2],
        [220, 210, 0.72],
        [590, 218, 0.8],
        [940, 205, 0.75],
      ];
      streaks.forEach(([x, y, s]) => drawOrganicStreak(x, y, s));

      // Scattered small hard-edged cel cloud flecks
      ctx.fillStyle = "#b8f0f7";
      const flecks: Array<[number, number, number, number]> = [
        [185, 85, 22, 8],
        [410, 145, 18, 7],
        [755, 92, 24, 9],
        [635, 132, 16, 6],
        [910, 170, 20, 7],
      ];
      flecks.forEach(([fx, fy, fw, fh]) => {
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(-0.42);
        ctx.fillRect(-fw / 2, -fh / 2, fw, fh);
        ctx.restore();
      });
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRadialGlowTexture(innerHex: string, midHex: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 6, 128, 128, 128);
    grad.addColorStop(0, innerHex);
    grad.addColorStop(0.35, midHex);
    grad.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMoonSurfaceTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#f1f5f9";
    ctx.fillRect(0, 0, 256, 256);
    const craters: Array<[number, number, number, string]> = [
      [84, 92, 26, "rgba(148, 163, 184, 0.28)"],
      [158, 76, 18, "rgba(148, 163, 184, 0.22)"],
      [135, 154, 32, "rgba(148, 163, 184, 0.26)"],
      [68, 170, 14, "rgba(148, 163, 184, 0.2)"],
      [190, 138, 20, "rgba(148, 163, 184, 0.24)"],
    ];
    craters.forEach(([x, y, r, col]) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds the atmospheric sky backdrop with smooth Day -> Twilight -> Night transitions,
 * animated Sun & Moon arcs, and twinkling night stars.
 */
export function buildHeroEnvironment(reg: ThemeReactiveMaterials): HeroEnvironmentHandle {
  const root = new THREE.Group();

  // 1. Multi-layer Sky Dome (Day + Twilight + Night crossfade smoothly)
  const skyDayTex = createSkyBackdropTexture("day");
  const skyTwilightTex = createSkyBackdropTexture("twilight");
  const skyNightTex = createSkyBackdropTexture("night");

  const skyGeo = new THREE.SphereGeometry(95, 32, 20);
  const skyDayMat = new THREE.MeshBasicMaterial({
    map: skyDayTex,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const skyDayDome = new THREE.Mesh(skyGeo, skyDayMat);
  root.add(skyDayDome);

  const skyTwilightMat = new THREE.MeshBasicMaterial({
    map: skyTwilightTex,
    side: THREE.BackSide,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: false,
  });
  const skyTwilightDome = new THREE.Mesh(skyGeo, skyTwilightMat);
  skyTwilightDome.scale.setScalar(0.99);
  root.add(skyTwilightDome);

  const skyNightMat = new THREE.MeshBasicMaterial({
    map: skyNightTex,
    side: THREE.BackSide,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: false,
  });
  const skyNightDome = new THREE.Mesh(skyGeo, skyNightMat);
  skyNightDome.scale.setScalar(0.98);
  root.add(skyNightDome);

  // 2. Crisp Cel-Shaded Anime Sun + Stepped Ring Halos
  const sunGroup = new THREE.Group();
  root.add(sunGroup);

  const sunGeo = new THREE.SphereGeometry(1.55, 24, 18);
  const sunMat = new THREE.MeshBasicMaterial({
    color: "#fef08a",
    transparent: true,
    opacity: 1,
    toneMapped: false,
    fog: false,
  });
  const sunMesh = new THREE.Mesh(sunGeo, sunMat);
  sunGroup.add(sunMesh);

  const sunGlowTex = createRadialGlowTexture("rgba(254, 249, 195, 0.72)", "rgba(253, 224, 71, 0.24)");
  const sunGlowMat = new THREE.SpriteMaterial({
    map: sunGlowTex,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    fog: false,
  });
  const sunHalo = new THREE.Sprite(sunGlowMat);
  sunHalo.scale.set(9.5, 9.5, 1);
  sunGroup.add(sunHalo);

  // Crisp anime outer ring around sun
  const sunRingGeo = new THREE.RingGeometry(1.88, 2.02, 32);
  const sunRingMat = new THREE.MeshBasicMaterial({
    color: "#fef9c3",
    transparent: true,
    opacity: 0.48,
    side: THREE.DoubleSide,
    toneMapped: false,
    fog: false,
  });
  const sunRing = new THREE.Mesh(sunRingGeo, sunRingMat);
  sunGroup.add(sunRing);

  // 3. Animated Moon + Cool Moonlight Halo
  const moonGroup = new THREE.Group();
  root.add(moonGroup);

  const moonTex = createMoonSurfaceTexture();
  const moonGeo = new THREE.SphereGeometry(1.45, 24, 18);
  const moonMat = new THREE.MeshBasicMaterial({
    map: moonTex,
    color: "#f8fafc",
    transparent: true,
    opacity: 0,
    toneMapped: false,
    fog: false,
  });
  const moonMesh = new THREE.Mesh(moonGeo, moonMat);
  moonGroup.add(moonMesh);

  const moonGlowTex = createRadialGlowTexture("rgba(224, 242, 254, 0.85)", "rgba(147, 197, 253, 0.35)");
  const moonGlowMat = new THREE.SpriteMaterial({
    map: moonGlowTex,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    fog: false,
  });
  const moonHalo = new THREE.Sprite(moonGlowMat);
  moonHalo.scale.set(9.2, 9.2, 1);
  moonGroup.add(moonHalo);

  // 4. Twinkling Night Stars
  const starCount = 130;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const angle = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7;
    const radius = 44 + Math.random() * 8;
    starPositions[i * 3] = Math.cos(angle) * radius;
    starPositions[i * 3 + 1] = 4.5 + Math.random() * 20;
    starPositions[i * 3 + 2] = -14 + Math.sin(angle) * radius;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
  const starMat = new THREE.PointsMaterial({
    color: "#e0f2fe",
    size: 0.34,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: false,
  });
  const stars = new THREE.Points(starGeo, starMat);
  root.add(stars);

  // 5. Hard-Edged Graphic Cel-Shaded Anime Clouds (no blurry sprites)
  const cloudShape = new THREE.Shape();
  cloudShape.moveTo(-2.6, 0);
  cloudShape.lineTo(-2.1, 0.85);
  cloudShape.lineTo(-1.1, 0.72);
  cloudShape.lineTo(-0.35, 1.35);
  cloudShape.lineTo(0.85, 1.12);
  cloudShape.lineTo(1.55, 0.65);
  cloudShape.lineTo(2.45, 0.78);
  cloudShape.lineTo(2.8, 0);
  cloudShape.closePath();

  const cloudGeo = new THREE.ShapeGeometry(cloudShape);
  const cloudMat = new THREE.MeshBasicMaterial({
    color: "#d8f6fa",
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
    fog: false,
  });
  const cloudsGroup = new THREE.Group();
  root.add(cloudsGroup);

  const cloudClusters: Array<{
    baseX: number;
    y: number;
    z: number;
    speed: number;
    scale: number;
  }> = [
    { baseX: -14, y: 11.8, z: -36, speed: 0.16, scale: 1.05 },
    { baseX: 11, y: 13.0, z: -37, speed: 0.12, scale: 1.25 },
    { baseX: 24, y: 10.2, z: -35, speed: 0.19, scale: 0.92 },
  ];

  const cloudNodes = cloudClusters.map((cluster) => {
    const mesh = new THREE.Mesh(cloudGeo, cloudMat);
    mesh.position.set(cluster.baseX, cluster.y, cluster.z);
    mesh.scale.setScalar(cluster.scale);
    cloudsGroup.add(mesh);
    return { group: mesh, ...cluster };
  });

  // 6. Crisp Anime Seagulls (white wings with dark ink silhouette contrast)
  const birdsGroup = new THREE.Group();
  root.add(birdsGroup);

  const birdMat = new THREE.MeshBasicMaterial({
    color: "#182229",
    side: THREE.DoubleSide,
    toneMapped: false,
    fog: false,
  });
  const wingGeo = new THREE.PlaneGeometry(0.44, 0.14);
  wingGeo.translate(0.22, 0, 0);

  const birdConfigs: Array<{
    cx: number;
    cy: number;
    cz: number;
    rx: number;
    rz: number;
    speed: number;
    phase: number;
    flapSpeed: number;
    scale: number;
  }> = [
    { cx: 1.5, cy: 9.2, cz: -18, rx: 6.5, rz: 3.0, speed: 0.28, phase: 0.0, flapSpeed: 6.5, scale: 1.0 },
    { cx: 2.6, cy: 9.8, cz: -20, rx: 7.2, rz: 3.4, speed: 0.25, phase: 0.9, flapSpeed: 7.1, scale: 0.85 },
    { cx: -2.5, cy: 10.4, cz: -22, rx: 8.0, rz: 3.5, speed: 0.22, phase: 2.1, flapSpeed: 6.0, scale: 0.92 },
    { cx: 4.5, cy: 8.6, cz: -19, rx: 6.0, rz: 2.8, speed: 0.3, phase: 3.4, flapSpeed: 7.4, scale: 0.78 },
    { cx: -0.5, cy: 11.0, cz: -25, rx: 8.5, rz: 4.0, speed: 0.2, phase: 4.6, flapSpeed: 5.8, scale: 0.82 },
  ];

  const birds = birdConfigs.map((cfg) => {
    const bird = new THREE.Group();
    bird.scale.setScalar(cfg.scale);

    const leftWingPivot = new THREE.Group();
    const leftWing = new THREE.Mesh(wingGeo, birdMat);
    leftWing.rotation.x = Math.PI / 2;
    leftWing.rotation.z = -0.18;
    leftWingPivot.add(leftWing);
    leftWingPivot.scale.x = -1;
    bird.add(leftWingPivot);

    const rightWingPivot = new THREE.Group();
    const rightWing = new THREE.Mesh(wingGeo, birdMat);
    rightWing.rotation.x = Math.PI / 2;
    rightWing.rotation.z = -0.18;
    rightWingPivot.add(rightWing);
    bird.add(rightWingPivot);

    birdsGroup.add(bird);
    return { bird, leftWingPivot, rightWingPivot, ...cfg };
  });

  reg.disposables.geometries.push(skyGeo, sunGeo, sunRingGeo, moonGeo, starGeo, cloudGeo, wingGeo);
  reg.disposables.materials.push(
    skyDayMat,
    skyTwilightMat,
    skyNightMat,
    sunMat,
    sunGlowMat,
    sunRingMat,
    moonMat,
    moonGlowMat,
    starMat,
    cloudMat,
    birdMat,
  );
  reg.disposables.textures.push(
    skyDayTex,
    skyTwilightTex,
    skyNightTex,
    sunGlowTex,
    moonGlowTex,
    moonTex,
  );

  return {
    group: root,
    update(elapsed: number, nightAmt: number, heroVisibility: number) {
      root.visible = heroVisibility > 0.02;
      if (!root.visible) return;

      // Smooth Day -> Twilight -> Night crossfade
      const twilightWeight = Math.sin(nightAmt * Math.PI) * 0.88;
      skyTwilightMat.opacity = twilightWeight;
      skyNightMat.opacity = THREE.MathUtils.smoothstep(nightAmt, 0.25, 0.92);

      // Sun arc: positioned in clear upper-center sky (outside left dark vignette)
      const sunProgress = THREE.MathUtils.clamp(1 - nightAmt * 1.15, 0, 1);
      const sunAngle = THREE.MathUtils.lerp(-0.18, 0.72, sunProgress);
      sunGroup.position.set(
        2.5 - Math.cos(sunAngle) * 4.5 + Math.sin(elapsed * 0.22) * 0.35,
        -2.5 + Math.sin(sunAngle) * 22.0 + Math.cos(elapsed * 0.3) * 0.25,
        -39,
      );
      const sunColor = new THREE.Color("#fde047").lerp(
        new THREE.Color("#fb923c"),
        THREE.MathUtils.clamp(nightAmt * 1.6, 0, 1),
      );
      sunMat.color.copy(sunColor);
      sunMat.opacity = sunProgress * heroVisibility;
      sunRingMat.opacity = 0.46 * sunProgress * heroVisibility;
      sunGlowMat.opacity = (0.68 + Math.sin(elapsed * 1.6) * 0.08) * sunProgress * heroVisibility;
      const haloPulse = 9.4 + Math.sin(elapsed * 1.6) * 0.6;
      sunHalo.scale.set(haloPulse, haloPulse, 1);
      sunGroup.visible = sunProgress > 0.01;

      // Moon arc: rises smoothly from horizon in clear upper-center sky
      const moonProgress = THREE.MathUtils.smoothstep(nightAmt, 0.18, 1.0);
      const moonAngle = THREE.MathUtils.lerp(-0.15, 0.68, moonProgress);
      moonGroup.position.set(
        3.2 - Math.cos(moonAngle) * 4.0 + Math.sin(elapsed * 0.18) * 0.3,
        -2.5 + Math.sin(moonAngle) * 21.5 + Math.cos(elapsed * 0.25) * 0.2,
        -39,
      );
      moonMat.opacity = moonProgress * heroVisibility;
      moonGlowMat.opacity = (0.65 + Math.sin(elapsed * 1.2) * 0.08) * moonProgress * heroVisibility;
      moonMesh.rotation.y = elapsed * 0.04;
      moonGroup.visible = moonProgress > 0.01;

      // Twinkling stars at night
      starMat.opacity =
        THREE.MathUtils.smoothstep(nightAmt, 0.42, 0.95) *
        (0.72 + Math.sin(elapsed * 1.8) * 0.14) *
        heroVisibility;

      // Soft drifting anime clouds (mint-white day -> warm peach twilight -> deep slate night)
      const cloudColor = new THREE.Color("#ecfdf5")
        .lerp(new THREE.Color("#fed7aa"), twilightWeight * 0.75)
        .lerp(new THREE.Color("#334155"), THREE.MathUtils.smoothstep(nightAmt, 0.35, 0.95) * 0.85);
      cloudMat.color.copy(cloudColor);
      cloudMat.opacity = THREE.MathUtils.lerp(0.9, 0.42, nightAmt) * heroVisibility;

      cloudNodes.forEach((c) => {
        const span = 56;
        const shifted = ((c.baseX + elapsed * c.speed + span / 2) % span) - span / 2;
        c.group.position.x = shifted;
      });

      // Flying anime seagulls gliding & flapping during day/twilight
      const birdVisibility = THREE.MathUtils.clamp(1 - nightAmt * 1.3, 0, 1) * heroVisibility;
      birdsGroup.visible = birdVisibility > 0.04;
      if (birdsGroup.visible) {
        birdMat.color
          .set("#182229")
          .lerp(new THREE.Color("#475569"), twilightWeight * 0.4);
        birds.forEach((b) => {
          const theta = elapsed * b.speed + b.phase;
          const x = b.cx + Math.cos(theta) * b.rx;
          const z = b.cz + Math.sin(theta) * b.rz;
          const y = b.cy + Math.sin(theta * 2) * 0.45;
          b.bird.position.set(x, y, z);
          b.bird.rotation.y = -theta;
          const flap = Math.sin(elapsed * b.flapSpeed + b.phase) * 0.52;
          b.leftWingPivot.rotation.z = flap;
          b.rightWingPivot.rotation.z = flap;
        });
      }
    },
  };
}
