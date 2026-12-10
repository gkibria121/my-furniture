import * as THREE from "three";
import {
  getMetalSwatchById,
  type MaterialSwatch,
  type MetalFinishId,
  type TextureKind,
} from "@/lib/furniture/catalog";

interface TextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap?: THREE.CanvasTexture;
}

const textureCache = new Map<string, TextureSet>();
let cachedShadowTexture: THREE.CanvasTexture | null = null;
let cachedRugTextures: TextureSet | null = null;
let cachedGlassSheenTexture: THREE.CanvasTexture | null = null;

function createSeededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
}

function hashString(str: string): number {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function mixRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

function clampByte(v: number): number {
  return Math.max(0, Math.min(255, Math.round(v)));
}

function configureTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColor: boolean
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

function generateFabricTextures(
  kind: "boucle" | "linen" | "velvet" | "leather",
  baseHex: string,
  accentHex: string,
  repeat: [number, number]
): TextureSet {
  const size = 512;
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext("2d")!;

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext("2d")!;

  const base = hexToRgb(baseHex);
  const accent = hexToRgb(accentHex);
  const light = mixRgb(base, [255, 252, 246], 0.22);
  const rand = createSeededRandom(hashString(`${kind}-${baseHex}-${accentHex}`));

  cCtx.fillStyle = baseHex;
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, size, size);

  if (kind === "boucle") {
    // Rich woven yarn foundation + organic looped bouclé slubs
    const step = 4;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        const warp = ((x / step) + (y / step)) % 2 === 0;
        const n = rand();
        const col = warp
          ? mixRgb(base, light, 0.15 + n * 0.35)
          : mixRgb(base, accent, 0.2 + n * 0.35);
        cCtx.fillStyle = `rgb(${col[0]},${col[1]},${col[2]})`;
        cCtx.fillRect(x, y, step, step);

        const bumpVal = clampByte(112 + (warp ? 28 : -20) + (n - 0.5) * 44);
        bCtx.fillStyle = `rgb(${bumpVal},${bumpVal},${bumpVal})`;
        bCtx.fillRect(x, y, step, step);
      }
    }

    // Knobby bouclé loops scattered organically
    for (let i = 0; i < 4200; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 1.2 + rand() * 2.4;
      const t = rand();
      const col =
        t > 0.55
          ? mixRgb(base, light, 0.45)
          : mixRgb(base, accent, 0.42);
      cCtx.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},0.65)`;
      cCtx.beginPath();
      cCtx.arc(x, y, r, 0, Math.PI * 2);
      cCtx.fill();

      const bVal = t > 0.5 ? 215 : 75;
      bCtx.fillStyle = `rgba(${bVal},${bVal},${bVal},0.55)`;
      bCtx.beginPath();
      bCtx.arc(x, y, r, 0, Math.PI * 2);
      bCtx.fill();
    }
  } else if (kind === "linen") {
    // Crisp architectural crosshatch linen weave
    const pitch = 3;
    for (let y = 0; y < size; y += pitch) {
      const rowVar = (rand() - 0.5) * 14;
      for (let x = 0; x < size; x += pitch) {
        const over = ((x / pitch + y / pitch) % 2) === 0;
        const jitter = (rand() - 0.5) * 12;
        const mix = over ? 0.15 : 0.35;
        const c = over ? mixRgb(base, light, mix) : mixRgb(base, accent, mix);
        cCtx.fillStyle = `rgb(${clampByte(c[0] + rowVar + jitter)},${clampByte(
          c[1] + rowVar + jitter
        )},${clampByte(c[2] + rowVar + jitter)})`;
        cCtx.fillRect(x, y, pitch, pitch);

        const bv = clampByte((over ? 155 : 102) + jitter * 1.4);
        bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bCtx.fillRect(x, y, pitch, pitch);
      }
    }
    // Subtle slub threads
    for (let i = 0; i < 160; i++) {
      const horizontal = rand() > 0.5;
      const pos = rand() * size;
      const start = rand() * size;
      const len = 24 + rand() * 90;
      const c = rand() > 0.5 ? light : accent;
      cCtx.strokeStyle = `rgba(${c[0]},${c[1]},${c[2]},0.28)`;
      cCtx.lineWidth = 1.2;
      cCtx.beginPath();
      if (horizontal) {
        cCtx.moveTo(start, pos);
        cCtx.lineTo(start + len, pos);
      } else {
        cCtx.moveTo(pos, start);
        cCtx.lineTo(pos, start + len);
      }
      cCtx.stroke();
    }
  } else if (kind === "velvet") {
    // Soft directional micro-pile with subtle plush mottling
    for (let i = 0; i < 650; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 18 + rand() * 52;
      const col = rand() > 0.5 ? light : accent;
      const grad = cCtx.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, `rgba(${col[0]},${col[1]},${col[2]},0.07)`);
      grad.addColorStop(1, `rgba(${col[0]},${col[1]},${col[2]},0)`);
      cCtx.fillStyle = grad;
      cCtx.fillRect(x - r, y - r, r * 2, r * 2);
    }

    const imgC = cCtx.getImageData(0, 0, size, size);
    const imgB = bCtx.getImageData(0, 0, size, size);
    for (let i = 0; i < imgC.data.length; i += 4) {
      const grain = (rand() - 0.5) * 14;
      imgC.data[i] = clampByte(imgC.data[i] + grain);
      imgC.data[i + 1] = clampByte(imgC.data[i + 1] + grain);
      imgC.data[i + 2] = clampByte(imgC.data[i + 2] + grain);

      const b = clampByte(128 + grain * 2.2);
      imgB.data[i] = b;
      imgB.data[i + 1] = b;
      imgB.data[i + 2] = b;
      imgB.data[i + 3] = 255;
    }
    cCtx.putImageData(imgC, 0, 0);
    bCtx.putImageData(imgB, 0, 0);
  } else {
    // Full-grain saddle leather: soft tonal patina + organic pebbled cells
    for (let i = 0; i < 420; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 24 + rand() * 68;
      const col = rand() > 0.5 ? light : accent;
      const grad = cCtx.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, `rgba(${col[0]},${col[1]},${col[2]},0.09)`);
      grad.addColorStop(1, `rgba(${col[0]},${col[1]},${col[2]},0)`);
      cCtx.fillStyle = grad;
      cCtx.fillRect(x - r, y - r, r * 2, r * 2);
    }

    for (let i = 0; i < 5500; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const rx = 1.6 + rand() * 2.4;
      const ry = 1.3 + rand() * 2.1;
      const angle = rand() * Math.PI;
      const col = rand() > 0.45 ? mixRgb(base, light, 0.14) : mixRgb(base, accent, 0.24);
      cCtx.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},0.32)`;
      cCtx.beginPath();
      cCtx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
      cCtx.fill();

      bCtx.fillStyle = "rgba(182,182,182,0.45)";
      bCtx.beginPath();
      bCtx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
      bCtx.fill();
      bCtx.strokeStyle = "rgba(74,74,74,0.45)";
      bCtx.lineWidth = 0.7;
      bCtx.stroke();
    }
  }

  return {
    map: configureTexture(colorCanvas, repeat[0], repeat[1], true),
    bumpMap: configureTexture(bumpCanvas, repeat[0], repeat[1], false),
  };
}

function generateWoodTextures(
  kind: "wood-oak" | "wood-walnut" | "wood-ash" | "wood-rosewood",
  baseHex: string,
  accentHex: string,
  withPlanks: boolean,
  repeat: [number, number]
): TextureSet {
  const width = 1024;
  const height = 512;
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = width;
  colorCanvas.height = height;
  const cCtx = colorCanvas.getContext("2d")!;

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bCtx = bumpCanvas.getContext("2d")!;

  const base = hexToRgb(baseHex);
  const dark = hexToRgb(accentHex);
  const warm = mixRgb(base, [245, 224, 192], kind === "wood-ash" ? 0.08 : 0.2);
  const rand = createSeededRandom(
    hashString(`${kind}-${baseHex}-${accentHex}-${withPlanks}`)
  );

  const plankCount = withPlanks ? 5 : 1;
  const plankHeight = height / plankCount;

  const imgC = cCtx.createImageData(width, height);
  const imgB = bCtx.createImageData(width, height);

  const plankSeeds = Array.from({ length: plankCount }, () => ({
    phaseX: rand() * 20,
    phaseY: rand() * 20,
    freq: 0.055 + rand() * 0.032,
    toneShift: (rand() - 0.5) * 16,
    warpAmp: 6 + rand() * 10,
    knotX: 0.15 + rand() * 0.7,
    knotY: 0.25 + rand() * 0.5,
  }));

  for (let y = 0; y < height; y++) {
    const pIdx = Math.min(plankCount - 1, Math.floor(y / plankHeight));
    const localY = (y - pIdx * plankHeight) / plankHeight;
    const ps = plankSeeds[pIdx];
    const isSeam =
      withPlanks &&
      pIdx > 0 &&
      Math.abs(y - pIdx * plankHeight) < 1.5;

    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const u = x / width;

      // Flowing longitudinal cathedral wood grain
      const dxKnot = (u - ps.knotX) * 2.8;
      const dyKnot = (localY - ps.knotY) * 1.4;
      const distKnot = Math.sqrt(dxKnot * dxKnot + dyKnot * dyKnot);
      const knotSwirl = Math.exp(-distKnot * 4.5) * 18;

      const wave =
        Math.sin(u * Math.PI * 2 + ps.phaseX) * ps.warpAmp +
        Math.sin(u * Math.PI * 4 + ps.phaseY) * (ps.warpAmp * 0.35) +
        knotSwirl;

      const ringCoord = (y * ps.freq + wave * 0.24) + Math.sin(u * 12 + ps.phaseX) * 0.45;
      const ringWave = Math.sin(ringCoord * 2.8);
      const sharpRing = Math.pow((ringWave + 1) * 0.5, 1.65);

      // Fine wood fibers along X
      const fiber =
        Math.sin(y * 1.85 + Math.sin(u * 22 + ps.phaseY) * 1.4) * 0.5 + 0.5;
      const microNoise = (Math.sin(x * 0.13 + y * 4.7) * 0.5 + 0.5) * 0.14;

      let col = mixRgb(dark, base, 0.32 + sharpRing * 0.68);
      col = mixRgb(col, warm, fiber * 0.18);

      let r = col[0] + ps.toneShift - microNoise * 16;
      let g = col[1] + ps.toneShift * 0.85 - microNoise * 14;
      let b = col[2] + ps.toneShift * 0.7 - microNoise * 12;

      let bump = 128 + (sharpRing - 0.5) * 44 + (fiber - 0.5) * 26;

      if (isSeam) {
        r *= 0.68;
        g *= 0.68;
        b *= 0.68;
        bump = 42;
      }

      imgC.data[idx] = clampByte(r);
      imgC.data[idx + 1] = clampByte(g);
      imgC.data[idx + 2] = clampByte(b);
      imgC.data[idx + 3] = 255;

      const bVal = clampByte(bump);
      imgB.data[idx] = bVal;
      imgB.data[idx + 1] = bVal;
      imgB.data[idx + 2] = bVal;
      imgB.data[idx + 3] = 255;
    }
  }

  cCtx.putImageData(imgC, 0, 0);
  bCtx.putImageData(imgB, 0, 0);

  return {
    map: configureTexture(colorCanvas, repeat[0], repeat[1], true),
    bumpMap: configureTexture(bumpCanvas, repeat[0], repeat[1], false),
  };
}

function generateTravertineTextures(
  baseHex: string,
  accentHex: string,
  repeat: [number, number]
): TextureSet {
  const width = 1024;
  const height = 512;
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = width;
  colorCanvas.height = height;
  const cCtx = colorCanvas.getContext("2d")!;

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bCtx = bumpCanvas.getContext("2d")!;

  const base = hexToRgb(baseHex);
  const vein = hexToRgb(accentHex);
  const cream = mixRgb(base, [252, 248, 240], 0.45);
  const rand = createSeededRandom(hashString(`travertine-${baseHex}`));

  const imgC = cCtx.createImageData(width, height);
  const imgB = bCtx.createImageData(width, height);

  for (let y = 0; y < height; y++) {
    const v = y / height;
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const idx = (y * width + x) * 4;

      const drift =
        Math.sin(u * Math.PI * 2 + 0.8) * 0.035 +
        Math.sin(u * Math.PI * 6 + v * 9) * 0.012;
      const band =
        Math.sin((v + drift) * 44) * 0.5 +
        Math.sin((v + drift * 1.4) * 19 + 1.3) * 0.35 +
        Math.sin((v - drift) * 82) * 0.15;

      const t = Math.max(0, Math.min(1, (band + 1) * 0.5));
      const c = t > 0.55 ? mixRgb(base, cream, (t - 0.55) * 1.4) : mixRgb(vein, base, t * 1.7);

      imgC.data[idx] = c[0];
      imgC.data[idx + 1] = c[1];
      imgC.data[idx + 2] = c[2];
      imgC.data[idx + 3] = 255;

      const b = clampByte(132 + band * 18);
      imgB.data[idx] = b;
      imgB.data[idx + 1] = b;
      imgB.data[idx + 2] = b;
      imgB.data[idx + 3] = 255;
    }
  }

  cCtx.putImageData(imgC, 0, 0);
  bCtx.putImageData(imgB, 0, 0);

  // Subtle natural travertine mineral pits
  for (let i = 0; i < 650; i++) {
    const x = rand() * width;
    const y = rand() * height;
    const rx = 2 + rand() * 14;
    const ry = 0.8 + rand() * 2.2;
    cCtx.fillStyle = `rgba(${vein[0]},${vein[1]},${vein[2]},0.22)`;
    cCtx.beginPath();
    cCtx.ellipse(x, y, rx, ry, (rand() - 0.5) * 0.1, 0, Math.PI * 2);
    cCtx.fill();

    bCtx.fillStyle = "rgba(65,65,65,0.45)";
    bCtx.beginPath();
    bCtx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    bCtx.fill();
  }

  return {
    map: configureTexture(colorCanvas, repeat[0], repeat[1], true),
    bumpMap: configureTexture(bumpCanvas, repeat[0], repeat[1], false),
  };
}

function generateMetalTextures(
  kind: "matte-metal" | "brushed-brass",
  baseHex: string,
  accentHex: string
): TextureSet {
  const size = 256;
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext("2d")!;

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext("2d")!;

  const base = hexToRgb(baseHex);
  const accent = hexToRgb(accentHex);
  const light = mixRgb(base, [255, 248, 226], 0.25);
  const rand = createSeededRandom(hashString(`${kind}-${baseHex}`));

  cCtx.fillStyle = baseHex;
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, size, size);

  if (kind === "brushed-brass") {
    for (let y = 0; y < size; y++) {
      const t = rand();
      const col = t > 0.5 ? mixRgb(base, light, (t - 0.5) * 0.5) : mixRgb(base, accent, (0.5 - t) * 0.5);
      cCtx.fillStyle = `rgb(${col[0]},${col[1]},${col[2]})`;
      cCtx.fillRect(0, y, size, 1);

      const bv = clampByte(112 + t * 32);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(0, y, size, 1);
    }
  } else {
    const imgC = cCtx.getImageData(0, 0, size, size);
    const imgB = bCtx.getImageData(0, 0, size, size);
    for (let i = 0; i < imgC.data.length; i += 4) {
      const n = (rand() - 0.5) * 9;
      imgC.data[i] = clampByte(imgC.data[i] + n);
      imgC.data[i + 1] = clampByte(imgC.data[i + 1] + n);
      imgC.data[i + 2] = clampByte(imgC.data[i + 2] + n);
      const b = clampByte(128 + n * 2.5);
      imgB.data[i] = b;
      imgB.data[i + 1] = b;
      imgB.data[i + 2] = b;
      imgB.data[i + 3] = 255;
    }
    cCtx.putImageData(imgC, 0, 0);
    bCtx.putImageData(imgB, 0, 0);
  }

  return {
    map: configureTexture(colorCanvas, 2, 2, true),
    bumpMap: configureTexture(bumpCanvas, 2, 2, false),
  };
}

export function getTexturesForSwatch(
  swatch: MaterialSwatch,
  options?: { withPlanks?: boolean; repeat?: [number, number] }
): TextureSet {
  const withPlanks = options?.withPlanks ?? false;
  const repeat = options?.repeat ?? getDefaultRepeat(swatch.textureKind);
  const key = `${swatch.id}:${withPlanks}:${repeat[0]}x${repeat[1]}`;

  const existing = textureCache.get(key);
  if (existing) return existing;

  let created: TextureSet;
  switch (swatch.textureKind) {
    case "boucle":
    case "linen":
    case "velvet":
    case "leather":
      created = generateFabricTextures(
        swatch.textureKind,
        swatch.baseHex,
        swatch.accentHex,
        repeat
      );
      break;
    case "wood-oak":
    case "wood-walnut":
    case "wood-ash":
    case "wood-rosewood":
      created = generateWoodTextures(
        swatch.textureKind,
        swatch.baseHex,
        swatch.accentHex,
        withPlanks,
        repeat
      );
      break;
    case "travertine":
      created = generateTravertineTextures(
        swatch.baseHex,
        swatch.accentHex,
        repeat
      );
      break;
    case "matte-metal":
    case "brushed-brass":
    case "glass-clear":
    case "glass-smoked":
      created = generateMetalTextures(
        swatch.textureKind === "brushed-brass" ? "brushed-brass" : "matte-metal",
        swatch.baseHex,
        swatch.accentHex
      );
      break;
  }

  textureCache.set(key, created);
  return created;
}

function getDefaultRepeat(kind: TextureKind): [number, number] {
  switch (kind) {
    case "boucle":
      return [3.2, 3.2];
    case "linen":
      return [3.5, 3.5];
    case "velvet":
      return [2.2, 2.2];
    case "leather":
      return [2.6, 2.6];
    case "wood-oak":
    case "wood-walnut":
    case "wood-ash":
    case "wood-rosewood":
      return [1, 1];
    case "travertine":
      return [1, 1];
    case "matte-metal":
    case "brushed-brass":
    case "glass-clear":
    case "glass-smoked":
      return [2, 2];
  }
}

export function createMaterialFromSwatch(
  swatch: MaterialSwatch,
  options?: { withPlanks?: boolean; repeat?: [number, number]; bumpScale?: number }
): THREE.MeshPhysicalMaterial {
  const textures = getTexturesForSwatch(swatch, options);
  const bumpScale =
    options?.bumpScale ??
    (swatch.textureKind === "boucle"
      ? 0.012
      : swatch.textureKind === "linen"
        ? 0.007
        : swatch.textureKind === "leather"
          ? 0.005
          : swatch.textureKind === "velvet"
            ? 0.0035
            : swatch.textureKind === "travertine"
              ? 0.004
              : swatch.textureKind.startsWith("wood")
                ? 0.003
                : 0.002);

  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#ffffff"),
    map: textures.map,
    bumpMap: textures.bumpMap,
    bumpScale,
    roughness: swatch.roughness,
    metalness: swatch.metalness,
    sheen: swatch.sheen ?? 0,
    sheenRoughness: swatch.textureKind === "velvet" ? 0.42 : 0.72,
    sheenColor: swatch.sheenHex ? new THREE.Color(swatch.sheenHex) : new THREE.Color("#ffffff"),
    clearcoat: swatch.clearcoat ?? 0,
    clearcoatRoughness: 0.35,
  });
}

export function getGlassSheenTexture(): THREE.CanvasTexture {
  if (cachedGlassSheenTexture) return cachedGlassSheenTexture;
  const w = 512;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  ctx.clearRect(0, 0, w, h);

  // Crisp, narrow diagonal glass reflection glints (fully transparent everywhere else so glass never looks foggy!)
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0.0, "rgba(255,255,255,0.0)");
  grad.addColorStop(0.22, "rgba(255,255,255,0.0)");
  grad.addColorStop(0.26, "rgba(255,255,255,0.22)");
  grad.addColorStop(0.3, "rgba(255,255,255,0.0)");
  grad.addColorStop(0.66, "rgba(255,255,255,0.0)");
  grad.addColorStop(0.69, "rgba(255,255,255,0.14)");
  grad.addColorStop(0.72, "rgba(255,255,255,0.0)");
  grad.addColorStop(1.0, "rgba(255,255,255,0.0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Thin crisp polished bevel-cut perimeter glint line
  ctx.strokeStyle = "rgba(255,255,255,0.45)";
  ctx.lineWidth = 2.5;
  ctx.strokeRect(12, 9, w - 24, h - 18);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  cachedGlassSheenTexture = tex;
  return tex;
}

export function createTemperedGlassMaterials(
  kind: "clear-glass" | "smoked-glass"
): {
  paneMat: THREE.MeshPhysicalMaterial;
  edgeMat: THREE.MeshPhysicalMaterial;
  sheenMat: THREE.MeshBasicMaterial;
} {
  const sheenTex = getGlassSheenTexture();

  if (kind === "clear-glass") {
    // Crystal-clear transparent tempered glass (no milky haze) with crisp specular reflections
    const paneMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#EBF8F5"),
      roughness: 0.02,
      metalness: 0.04,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      reflectivity: 1.0,
      ior: 1.52,
      envMapIntensity: 2.8,
    });
    const edgeMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#529B8E"),
      roughness: 0.05,
      metalness: 0.1,
      transparent: true,
      opacity: 0.78,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 2.4,
    });
    const sheenMat = new THREE.MeshBasicMaterial({
      map: sheenTex,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    return { paneMat, edgeMat, sheenMat };
  }

  // Rich dark smoked charcoal-bronze tempered glass
  const paneMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#1A1410"),
    roughness: 0.07,
    metalness: 0.1,
    transparent: true,
    opacity: 0.64,
    depthWrite: false,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    reflectivity: 1.0,
    ior: 1.52,
    envMapIntensity: 2.1,
  });
  const edgeMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#120D0A"),
    roughness: 0.08,
    metalness: 0.14,
    transparent: true,
    opacity: 0.94,
    clearcoat: 1.0,
    envMapIntensity: 2.0,
  });
  const sheenMat = new THREE.MeshBasicMaterial({
    map: sheenTex,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  return { paneMat, edgeMat, sheenMat };
}

export function createBrassAccentMaterial(
  metalId: MetalFinishId = "champagne-gold"
): THREE.MeshStandardMaterial {
  const swatch = getMetalSwatchById(metalId);
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(swatch.swatchHex),
    roughness: swatch.roughness,
    metalness: swatch.metalness,
  });
}

export function getSoftContactShadowTexture(): THREE.CanvasTexture {
  if (cachedShadowTexture) return cachedShadowTexture;
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.5
  );
  grad.addColorStop(0, "rgba(25, 22, 18, 0.36)");
  grad.addColorStop(0.55, "rgba(25, 22, 18, 0.14)");
  grad.addColorStop(1, "rgba(25, 22, 18, 0.0)");

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  cachedShadowTexture = tex;
  return tex;
}

export function getStudioRugTextures(): TextureSet {
  if (cachedRugTextures) return cachedRugTextures;
  const size = 512;
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext("2d")!;

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext("2d")!;

  const rand = createSeededRandom(982341);
  cCtx.fillStyle = "#DCD5C9";
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, size, size);

  // Subtle flat-weave ribbed wool rug stripes
  for (let y = 0; y < size; y += 3) {
    const shade = (rand() - 0.5) * 14;
    for (let x = 0; x < size; x += 6) {
      const alt = ((x / 6 + y / 3) % 2) === 0 ? 7 : -7;
      const r = clampByte(218 + shade + alt);
      const g = clampByte(211 + shade + alt);
      const b = clampByte(200 + shade + alt);
      cCtx.fillStyle = `rgb(${r},${g},${b})`;
      cCtx.fillRect(x, y, 6, 3);

      const bv = clampByte(128 + alt * 4 + shade);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x, y, 6, 3);
    }
  }

  // Subtle woven geometric border lines near edges
  cCtx.strokeStyle = "rgba(130, 120, 108, 0.35)";
  cCtx.lineWidth = 4;
  cCtx.strokeRect(24, 24, size - 48, size - 48);

  cachedRugTextures = {
    map: configureTexture(colorCanvas, 1, 1, true),
    bumpMap: configureTexture(bumpCanvas, 1, 1, false),
  };
  return cachedRugTextures;
}
