import * as THREE from "three";

export function createOceanSurfaceTexture(isDark: boolean): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = isDark ? "#081c33" : "#1b8aa3";
    ctx.fillRect(0, 0, size, size);

    // Graphic cel-shaded anime ocean ripple ribbons
    ctx.lineCap = "round";
    for (let i = 0; i < 18; i++) {
      const yBase = (i / 18) * size;
      ctx.strokeStyle = isDark
        ? i % 3 === 0
          ? "rgba(56, 189, 248, 0.14)"
          : "rgba(30, 64, 175, 0.16)"
        : i % 3 === 0
          ? "rgba(210, 251, 245, 0.36)"
          : "rgba(124, 232, 235, 0.24)";
      ctx.lineWidth = i % 3 === 0 ? 4 : 2.5;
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

export function createOceanBumpTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 28; i++) {
      const yBase = (i / 28) * size;
      ctx.strokeStyle = i % 2 === 0 ? "rgba(255,255,255,0.22)" : "rgba(0,0,0,0.20)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let x = 0; x <= size; x += 16) {
        const dy =
          Math.sin((x / size) * Math.PI * 4 + i * 1.1) * 6 +
          Math.cos((x / size) * Math.PI * 6 - i * 0.7) * 3;
        if (x === 0) ctx.moveTo(x, yBase + dy);
        else ctx.lineTo(x, yBase + dy);
      }
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  tex.needsUpdate = true;
  return tex;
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

    // Subtle weathered concrete grain & tonal variation for realistic PBR stone/wharf slabs
    for (let i = 0; i < 1400; i++) {
      const gx = ((i * 73) % 509);
      const gy = ((i * 137) % 509);
      const radius = 1 + (i % 3);
      ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.035)" : "rgba(15,23,42,0.04)";
      ctx.fillRect(gx, gy, radius, radius);
    }

    ctx.strokeStyle = minorLine;
    ctx.lineWidth = 1;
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
    ctx.lineWidth = 1.75;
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


export interface IotScreenDisplay {
  texture: THREE.CanvasTexture;
  setReading: (weightKg: number, locked: boolean) => void;
}

export function createIotScreenDisplay(): IotScreenDisplay {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  let lastLabel = "";
  let lastLocked: boolean | null = null;

  const draw = (weightKg: number, locked: boolean) => {
    const label = `${Math.max(0, weightKg).toFixed(1)}kg`;
    if (label === lastLabel && locked === lastLocked) return;
    lastLabel = label;
    lastLocked = locked;

    if (ctx) {
      ctx.fillStyle = "#061529";
      ctx.fillRect(0, 0, 512, 256);

      ctx.strokeStyle = locked ? "#38bdf8" : "#0284c7";
      ctx.lineWidth = 10;
      ctx.strokeRect(10, 10, 492, 236);

      ctx.fillStyle = locked ? "#22c55e" : weightKg > 0 ? "#facc15" : "#38bdf8";
      ctx.beginPath();
      ctx.arc(458, 46, 12, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#7dd3fc";
      ctx.font = "700 28px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText("TIMBANGAN IoT", 34, 56);

      ctx.fillStyle = weightKg > 0 ? "#f8fafc" : "#94a3b8";
      ctx.font = "800 108px ui-monospace, Menlo, Consolas, monospace";
      ctx.fillText(label, 36, 178);

      ctx.fillStyle = locked ? "#38bdf8" : "#7dd3fc";
      ctx.font = "600 24px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText(
        locked ? "OTOMATIS · TERKUNCI" : weightKg > 0 ? "MENIMBANG..." : "SIAP TIMBANG",
        34,
        222,
      );
    }

    tex.needsUpdate = true;
  };

  draw(0, false);

  return {
    texture: tex,
    setReading: draw,
  };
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

