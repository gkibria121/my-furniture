import * as THREE from "three";

interface DimensionsOptions {
  widthCm: number;
  depthCm: number;
  heightCm: number;
  darkMode: boolean;
}

function createDimensionBadgeSprite(
  label: string,
  darkMode: boolean
): THREE.Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 88;
  const ctx = canvas.getContext("2d")!;

  const bg = darkMode ? "rgba(24, 25, 29, 0.88)" : "rgba(255, 252, 247, 0.92)";
  const border = darkMode
    ? "rgba(255, 255, 255, 0.18)"
    : "rgba(38, 34, 30, 0.18)";
  const textCol = darkMode ? "#F3EFE8" : "#221F1C";

  // Rounded pill
  const pad = 12;
  const w = canvas.width - pad * 2;
  const h = canvas.height - pad * 2;
  const r = h * 0.5;

  ctx.beginPath();
  ctx.moveTo(pad + r, pad);
  ctx.lineTo(pad + w - r, pad);
  ctx.quadraticCurveTo(pad + w, pad, pad + w, pad + r);
  ctx.quadraticCurveTo(pad + w, pad + h, pad + w - r, pad + h);
  ctx.lineTo(pad + r, pad + h);
  ctx.quadraticCurveTo(pad, pad + h, pad, pad + r);
  ctx.quadraticCurveTo(pad, pad, pad + r, pad);
  ctx.closePath();

  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.font = "600 30px ui-sans-serif, system-ui, -apple-system, sans-serif";
  ctx.fillStyle = textCol;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, canvas.width / 2, canvas.height / 2 + 1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;

  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(0.36, 0.124, 1);
  sprite.renderOrder = 20;
  return sprite;
}

export function buildDimensionsOverlay({
  widthCm,
  depthCm,
  heightCm,
  darkMode,
}: DimensionsOptions): THREE.Group {
  const group = new THREE.Group();
  group.name = "dimensions-overlay";

  const w = widthCm / 100;
  const d = depthCm / 100;
  const h = heightCm / 100;

  const halfW = w * 0.5;
  const halfD = d * 0.5;
  const offset = 0.22;
  const tick = 0.045;
  const yFloor = 0.018;

  const lineColor = darkMode ? 0xd9cfc1 : 0x4b433b;
  const lineMat = new THREE.LineBasicMaterial({
    color: lineColor,
    transparent: true,
    opacity: 0.72,
  });

  const pts: number[] = [];
  const pushSegment = (
    x1: number,
    y1: number,
    z1: number,
    x2: number,
    y2: number,
    z2: number
  ) => {
    pts.push(x1, y1, z1, x2, y2, z2);
  };

  // Width line (front, along X)
  const zW = halfD + offset;
  pushSegment(-halfW, yFloor, zW, halfW, yFloor, zW);
  pushSegment(-halfW, yFloor, zW - tick, -halfW, yFloor, zW + tick);
  pushSegment(halfW, yFloor, zW - tick, halfW, yFloor, zW + tick);

  // Depth line (right side, along Z)
  const xD = halfW + offset;
  pushSegment(xD, yFloor, -halfD, xD, yFloor, halfD);
  pushSegment(xD - tick, yFloor, -halfD, xD + tick, yFloor, -halfD);
  pushSegment(xD - tick, yFloor, halfD, xD + tick, yFloor, halfD);

  // Height line (back-left vertical corner, along Y)
  const xH = -halfW - offset * 0.85;
  const zH = -halfD;
  pushSegment(xH, 0.005, zH, xH, h, zH);
  pushSegment(xH - tick, 0.005, zH, xH + tick, 0.005, zH);
  pushSegment(xH - tick, h, zH, xH + tick, h, zH);

  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  const lines = new THREE.LineSegments(lineGeo, lineMat);
  group.add(lines);

  // Floating measurement badges
  const wBadge = createDimensionBadgeSprite(`W ${widthCm} cm`, darkMode);
  wBadge.position.set(0, yFloor + 0.06, zW + 0.04);
  group.add(wBadge);

  const dBadge = createDimensionBadgeSprite(`D ${depthCm} cm`, darkMode);
  dBadge.position.set(xD + 0.05, yFloor + 0.06, 0);
  group.add(dBadge);

  const hBadge = createDimensionBadgeSprite(`H ${heightCm} cm`, darkMode);
  hBadge.position.set(xH - 0.04, h * 0.52, zH);
  group.add(hBadge);

  return group;
}
