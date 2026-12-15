import * as THREE from "three";
import type { ThemeReactiveMaterials } from "./isometricHelpers";

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D | null] {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return [canvas, canvas.getContext("2d")];
}

function registerCanvasTex(
  reg: ThemeReactiveMaterials,
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  reg.disposables.textures.push(tex);
  return tex;
}

function seededNoise(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export interface PbrTexturePair {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

/**
 * Weathered reinforced harbor concrete (expansion joints, aggregate, tidal salt stain).
 */
export function createCoastalConcreteMaps(
  reg: ThemeReactiveMaterials,
  repeatX = 3,
  repeatY = 3,
): PbrTexturePair {
  const size = 512;
  const [cCol, ctxCol] = makeCanvas(size, size);
  const [cBump, ctxBump] = makeCanvas(size, size);
  const rand = seededNoise(104729);

  if (ctxCol && ctxBump) {
    ctxCol.fillStyle = "#8a9196";
    ctxCol.fillRect(0, 0, size, size);
    ctxBump.fillStyle = "#848484";
    ctxBump.fillRect(0, 0, size, size);

    // Multi-scale aggregate and damp weathering patches
    for (let i = 0; i < 420; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 6 + rand() * 34;
      const shade = rand() > 0.5 ? 115 + Math.floor(rand() * 25) : 148 + Math.floor(rand() * 24);
      ctxCol.fillStyle = `rgba(${shade}, ${shade + 2}, ${shade + 4}, ${0.06 + rand() * 0.08})`;
      ctxCol.beginPath();
      ctxCol.arc(x, y, r, 0, Math.PI * 2);
      ctxCol.fill();
    }

    for (let i = 0; i < 5500; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const sz = 1 + rand() * 2.2;
      const v = 90 + Math.floor(rand() * 110);
      ctxCol.fillStyle = `rgba(${v}, ${v + 1}, ${v + 3}, 0.22)`;
      ctxCol.fillRect(x, y, sz, sz);

      const bv = 70 + Math.floor(rand() * 120);
      ctxBump.fillStyle = `rgba(${bv}, ${bv}, ${bv}, 0.35)`;
      ctxBump.fillRect(x, y, sz, sz);
    }

    // Cast concrete slab expansion joints
    const step = 128;
    ctxCol.strokeStyle = "rgba(44, 51, 58, 0.42)";
    ctxCol.lineWidth = 3;
    ctxBump.strokeStyle = "#323232";
    ctxBump.lineWidth = 4;
    for (let p = 0; p < size; p += step) {
      ctxCol.beginPath();
      ctxCol.moveTo(p, 0);
      ctxCol.lineTo(p, size);
      ctxCol.moveTo(0, p);
      ctxCol.lineTo(size, p);
      ctxCol.stroke();

      ctxBump.beginPath();
      ctxBump.moveTo(p, 0);
      ctxBump.lineTo(p, size);
      ctxBump.moveTo(0, p);
      ctxBump.lineTo(size, p);
      ctxBump.stroke();
    }
  }

  return {
    map: registerCanvasTex(reg, cCol, true, repeatX, repeatY),
    bumpMap: registerCanvasTex(reg, cBump, false, repeatX, repeatY),
  };
}

/**
 * Coarse weathered harbor asphalt / tarmac deck with subtle grit and traffic patina.
 */
export function createPortTarmacMaps(
  reg: ThemeReactiveMaterials,
  repeatX = 4,
  repeatY = 3,
): PbrTexturePair {
  const size = 512;
  const [cCol, ctxCol] = makeCanvas(size, size);
  const [cBump, ctxBump] = makeCanvas(size, size);
  const rand = seededNoise(88177);

  if (ctxCol && ctxBump) {
    ctxCol.fillStyle = "#363c44";
    ctxCol.fillRect(0, 0, size, size);
    ctxBump.fillStyle = "#7a7a7a";
    ctxBump.fillRect(0, 0, size, size);

    for (let i = 0; i < 240; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 10 + rand() * 38;
      const dark = rand() > 0.45 ? 42 : 68;
      ctxCol.fillStyle = `rgba(${dark}, ${dark + 4}, ${dark + 9}, ${0.08 + rand() * 0.1})`;
      ctxCol.beginPath();
      ctxCol.arc(x, y, r, 0, Math.PI * 2);
      ctxCol.fill();
    }

    for (let i = 0; i < 8000; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const sz = 1 + rand() * 2;
      const g = 38 + Math.floor(rand() * 88);
      ctxCol.fillStyle = `rgba(${g}, ${g + 2}, ${g + 5}, 0.28)`;
      ctxCol.fillRect(x, y, sz, sz);

      const bv = 55 + Math.floor(rand() * 145);
      ctxBump.fillStyle = `rgba(${bv}, ${bv}, ${bv}, 0.42)`;
      ctxBump.fillRect(x, y, sz, sz);
    }
  }

  return {
    map: registerCanvasTex(reg, cCol, true, repeatX, repeatY),
    bumpMap: registerCanvasTex(reg, cBump, false, repeatX, repeatY),
  };
}

/**
 * Industrial corrugated steel sheets for TPI warehouse cladding, roofing, & shipping containers.
 */
export function createCorrugatedCladdingMaps(
  reg: ThemeReactiveMaterials,
  baseHex: string,
  ribCount = 24,
  repeatX = 2,
  repeatY = 1,
): PbrTexturePair {
  const size = 512;
  const [cCol, ctxCol] = makeCanvas(size, size);
  const [cBump, ctxBump] = makeCanvas(size, size);
  const rand = seededNoise(33921);

  if (ctxCol && ctxBump) {
    ctxCol.fillStyle = baseHex;
    ctxCol.fillRect(0, 0, size, size);
    ctxBump.fillStyle = "#808080";
    ctxBump.fillRect(0, 0, size, size);

    const step = size / ribCount;
    for (let i = 0; i < ribCount; i++) {
      const x = i * step;
      const gradCol = ctxCol.createLinearGradient(x, 0, x + step, 0);
      gradCol.addColorStop(0.0, "rgba(15, 23, 42, 0.22)");
      gradCol.addColorStop(0.35, "rgba(255, 255, 255, 0.10)");
      gradCol.addColorStop(0.65, "rgba(255, 255, 255, 0.04)");
      gradCol.addColorStop(1.0, "rgba(15, 23, 42, 0.22)");
      ctxCol.fillStyle = gradCol;
      ctxCol.fillRect(x, 0, step, size);

      const gradB = ctxBump.createLinearGradient(x, 0, x + step, 0);
      gradB.addColorStop(0.0, "#383838");
      gradB.addColorStop(0.45, "#dcdcdc");
      gradB.addColorStop(0.55, "#dcdcdc");
      gradB.addColorStop(1.0, "#383838");
      ctxBump.fillStyle = gradB;
      ctxBump.fillRect(x, 0, step, size);
    }

    // Subtle salt-air oxidation & horizontal sheet overlap seams
    for (let y = 128; y < size; y += 128) {
      ctxCol.fillStyle = "rgba(15, 23, 42, 0.18)";
      ctxCol.fillRect(0, y, size, 3);
      ctxBump.fillStyle = "#2b2b2b";
      ctxBump.fillRect(0, y, size, 3);
    }
    for (let i = 0; i < 40; i++) {
      const rx = rand() * size;
      const ry = rand() * size;
      ctxCol.fillStyle = `rgba(120, 62, 34, ${0.04 + rand() * 0.07})`;
      ctxCol.fillRect(rx, ry, 6 + rand() * 24, 18 + rand() * 60);
    }
  }

  return {
    map: registerCanvasTex(reg, cCol, true, repeatX, repeatY),
    bumpMap: registerCanvasTex(reg, cBump, false, repeatX, repeatY),
  };
}

/**
 * Weathered marine timber planks with wood grain & deck gaps.
 */
export function createTimberPlankMaps(
  reg: ThemeReactiveMaterials,
  repeatX = 2,
  repeatY = 2,
): PbrTexturePair {
  const size = 512;
  const [cCol, ctxCol] = makeCanvas(size, size);
  const [cBump, ctxBump] = makeCanvas(size, size);
  const rand = seededNoise(51293);

  if (ctxCol && ctxBump) {
    const planks = 8;
    const ph = size / planks;
    for (let p = 0; p < planks; p++) {
      const y = p * ph;
      const baseR = 88 + Math.floor(rand() * 22);
      const baseG = 66 + Math.floor(rand() * 16);
      const baseB = 46 + Math.floor(rand() * 14);
      ctxCol.fillStyle = `rgb(${baseR}, ${baseG}, ${baseB})`;
      ctxCol.fillRect(0, y, size, ph);

      ctxBump.fillStyle = `rgb(${120 + Math.floor(rand() * 24)}, ${120 + Math.floor(rand() * 24)}, ${120 + Math.floor(rand() * 24)})`;
      ctxBump.fillRect(0, y, size, ph);

      // Grain streaks
      for (let g = 0; g < 18; g++) {
        const gy = y + 4 + rand() * (ph - 8);
        ctxCol.strokeStyle = rand() > 0.5 ? "rgba(42, 28, 16, 0.24)" : "rgba(154, 126, 94, 0.14)";
        ctxCol.lineWidth = 1 + rand() * 1.6;
        ctxCol.beginPath();
        ctxCol.moveTo(0, gy);
        ctxCol.lineTo(size, gy + (rand() - 0.5) * 3);
        ctxCol.stroke();

        ctxBump.strokeStyle = "rgba(85, 85, 85, 0.35)";
        ctxBump.beginPath();
        ctxBump.moveTo(0, gy);
        ctxBump.lineTo(size, gy);
        ctxBump.stroke();
      }

      // Seam gap between timber planks
      ctxCol.fillStyle = "rgba(20, 14, 8, 0.68)";
      ctxCol.fillRect(0, y + ph - 3, size, 3);
      ctxBump.fillStyle = "#181818";
      ctxBump.fillRect(0, y + ph - 4, size, 4);
    }
  }

  return {
    map: registerCanvasTex(reg, cCol, true, repeatX, repeatY),
    bumpMap: registerCanvasTex(reg, cBump, false, repeatX, repeatY),
  };
}

/**
 * Dark craggy coastal basalt rock with salt/mineral crust & deep fracture bump map.
 */
export function createBasaltRockMaps(
  reg: ThemeReactiveMaterials,
  repeatX = 2,
  repeatY = 2,
): PbrTexturePair {
  const size = 512;
  const [cCol, ctxCol] = makeCanvas(size, size);
  const [cBump, ctxBump] = makeCanvas(size, size);
  const rand = seededNoise(99103);

  if (ctxCol && ctxBump) {
    ctxCol.fillStyle = "#3b424b";
    ctxCol.fillRect(0, 0, size, size);
    ctxBump.fillStyle = "#808080";
    ctxBump.fillRect(0, 0, size, size);

    for (let i = 0; i < 360; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const rx = 8 + rand() * 34;
      const ry = 6 + rand() * 24;
      const l = 42 + Math.floor(rand() * 52);
      ctxCol.fillStyle = `rgba(${l}, ${l + 4}, ${l + 8}, 0.34)`;
      ctxCol.beginPath();
      ctxCol.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
      ctxCol.fill();

      const b = 45 + Math.floor(rand() * 155);
      ctxBump.fillStyle = `rgba(${b}, ${b}, ${b}, 0.42)`;
      ctxBump.beginPath();
      ctxBump.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
      ctxBump.fill();
    }

    // Craggy rock fissures
    ctxCol.strokeStyle = "rgba(18, 22, 26, 0.52)";
    ctxBump.strokeStyle = "#1a1a1a";
    for (let f = 0; f < 36; f++) {
      let x = rand() * size;
      let y = rand() * size;
      ctxCol.lineWidth = 1.5 + rand() * 2.5;
      ctxBump.lineWidth = 2 + rand() * 3;
      ctxCol.beginPath();
      ctxBump.beginPath();
      ctxCol.moveTo(x, y);
      ctxBump.moveTo(x, y);
      for (let s = 0; s < 5; s++) {
        x += (rand() - 0.5) * 70;
        y += (rand() - 0.5) * 60;
        ctxCol.lineTo(x, y);
        ctxBump.lineTo(x, y);
      }
      ctxCol.stroke();
      ctxBump.stroke();
    }
  }

  return {
    map: registerCanvasTex(reg, cCol, true, repeatX, repeatY),
    bumpMap: registerCanvasTex(reg, cBump, false, repeatX, repeatY),
  };
}

/**
 * Weathered whitewashed coastal lighthouse masonry with mortar joints & vertical rain streaks.
 */
export function createLighthouseMasonryMaps(
  reg: ThemeReactiveMaterials,
  tintHex = "#dcd8ce",
  repeatX = 4,
  repeatY = 4,
): PbrTexturePair {
  const size = 512;
  const [cCol, ctxCol] = makeCanvas(size, size);
  const [cBump, ctxBump] = makeCanvas(size, size);
  const rand = seededNoise(77319);

  if (ctxCol && ctxBump) {
    ctxCol.fillStyle = tintHex;
    ctxCol.fillRect(0, 0, size, size);
    ctxBump.fillStyle = "#b0b0b0";
    ctxBump.fillRect(0, 0, size, size);

    const rows = 12;
    const cols = 6;
    const rh = size / rows;
    const cw = size / cols;

    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      const offset = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const x = c * cw + offset;
        const delta = Math.floor((rand() - 0.5) * 18);
        ctxCol.fillStyle = delta > 0 ? `rgba(255,255,255,${delta * 0.008})` : `rgba(40,44,48,${-delta * 0.01})`;
        ctxCol.fillRect(x + 2, y + 2, cw - 4, rh - 4);

        const bv = 155 + Math.floor((rand() - 0.5) * 50);
        ctxBump.fillStyle = `rgb(${bv},${bv},${bv})`;
        ctxBump.fillRect(x + 2, y + 2, cw - 4, rh - 4);
      }
      ctxCol.fillStyle = "rgba(65, 68, 72, 0.25)";
      ctxCol.fillRect(0, y, size, 2);
      ctxBump.fillStyle = "#3a3a3a";
      ctxBump.fillRect(0, y, size, 3);
    }

    // Subtle rain & salt streaking
    for (let i = 0; i < 65; i++) {
      const x = rand() * size;
      const y = rand() * size;
      ctxCol.fillStyle = `rgba(60, 64, 68, ${0.04 + rand() * 0.07})`;
      ctxCol.fillRect(x, y, 2 + rand() * 6, 25 + rand() * 90);
    }
  }

  return {
    map: registerCanvasTex(reg, cCol, true, repeatX, repeatY),
    bumpMap: registerCanvasTex(reg, cBump, false, repeatX, repeatY),
  };
}

/**
 * Industrial weathered port fascia signboard texture (dark steel backing, clean typography).
 */
export function createPortSignTexture(
  reg: ThemeReactiveMaterials,
  title: string,
  subtitle: string,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 160);
  if (ctx) {
    ctx.fillStyle = "#182433";
    ctx.fillRect(0, 0, 512, 160);

    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 496, 144);

    ctx.fillStyle = "#d97706";
    ctx.fillRect(24, 28, 10, 104);

    ctx.fillStyle = "#f1f5f9";
    ctx.font = "800 54px 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(title, 50, 28);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 24px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText(subtitle, 50, 96);
  }
  return registerCanvasTex(reg, canvas, true, 1, 1);
}
