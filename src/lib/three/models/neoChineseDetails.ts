import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { LED_TONE_OPTIONS, type LedTone } from "@/lib/furniture/catalog";

const pillowTexCache = new Map<string, THREE.CanvasTexture>();
let silkRugTextureCache: THREE.CanvasTexture | null = null;

/**
 * Generates an embroidered Neo-Chinese medallion pillow texture:
 * - "vertical-band": Ivory linen with dark espresso vertical center ribbon, gold trim, and circular gold medallion (Variant 1)
 * - "horizontal-sash": Silky pearl-taupe jacquard with horizontal champagne-gold sash and central emblem (Variant 2)
 */
export function getNeoChinesePillowTexture(
  style: "vertical-band" | "horizontal-sash",
  fabricHex: string
): THREE.CanvasTexture {
  const key = `${style}:${fabricHex}`;
  const existing = pillowTexCache.get(key);
  if (existing) return existing;

  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  // Base silk/linen field
  ctx.fillStyle = fabricHex;
  ctx.fillRect(0, 0, size, size);

  // Fine woven textile shimmer
  ctx.fillStyle = "rgba(255,255,255,0.06)";
  for (let y = 0; y < size; y += 4) {
    ctx.fillRect(0, y, size, 1.5);
  }
  ctx.fillStyle = "rgba(40,30,22,0.035)";
  for (let x = 0; x < size; x += 4) {
    ctx.fillRect(x, 0, 1.5, size);
  }

  const cx = size / 2;
  const cy = size / 2;

  if (style === "vertical-band") {
    // Rich dark espresso central vertical ribbon
    const bandW = 108;
    ctx.fillStyle = "#482E20";
    ctx.fillRect(cx - bandW / 2, 0, bandW, size);

    // Subtle sheen gradient on ribbon
    const grad = ctx.createLinearGradient(cx - bandW / 2, 0, cx + bandW / 2, 0);
    grad.addColorStop(0, "rgba(20,10,5,0.35)");
    grad.addColorStop(0.5, "rgba(130,90,60,0.16)");
    grad.addColorStop(1, "rgba(20,10,5,0.35)");
    ctx.fillStyle = grad;
    ctx.fillRect(cx - bandW / 2, 0, bandW, size);

    // Double brushed-gold piping pinstripes flanking the espresso ribbon
    ctx.fillStyle = "#D4B374";
    ctx.fillRect(cx - bandW / 2 - 12, 0, 6, size);
    ctx.fillRect(cx + bandW / 2 + 6, 0, 6, size);
    ctx.fillStyle = "rgba(212,179,116,0.55)";
    ctx.fillRect(cx - bandW / 2 + 6, 0, 3, size);
    ctx.fillRect(cx + bandW / 2 - 9, 0, 3, size);

    // Embroidered circular gold Neo-Chinese medallion in center
    ctx.strokeStyle = "#E4C686";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, 44, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx.stroke();

    // Inner Chinese lattice motif
    ctx.strokeStyle = "#E4C686";
    ctx.lineWidth = 3;
    ctx.strokeRect(cx - 17, cy - 17, 34, 34);
    ctx.beginPath();
    ctx.moveTo(cx, cy - 33);
    ctx.lineTo(cx, cy + 33);
    ctx.moveTo(cx - 33, cy);
    ctx.lineTo(cx + 33, cy);
    ctx.stroke();

    ctx.fillStyle = "#E9CE91";
    ctx.beginPath();
    ctx.arc(cx, cy, 7, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Subtle organic ink-wash jacquard clouds on pearl fabric
    for (let i = 0; i < 14; i++) {
      const rx = ((i * 137) % 420) + 46;
      const ry = ((i * 211) % 420) + 46;
      const rad = 55 + (i % 4) * 28;
      const g = ctx.createRadialGradient(rx, ry, 4, rx, ry, rad);
      g.addColorStop(0, "rgba(155, 134, 110, 0.14)");
      g.addColorStop(1, "rgba(155, 134, 110, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(rx, ry, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    // Horizontal champagne-gold satin sash across middle
    const sashH = 42;
    const sGrad = ctx.createLinearGradient(0, cy - sashH / 2, 0, cy + sashH / 2);
    sGrad.addColorStop(0, "#B89458");
    sGrad.addColorStop(0.5, "#EAD29C");
    sGrad.addColorStop(1, "#A88348");
    ctx.fillStyle = sGrad;
    ctx.fillRect(0, cy - sashH / 2, size, sashH);

    // Subtle dark trim hairlines
    ctx.fillStyle = "#5B432C";
    ctx.fillRect(0, cy - sashH / 2 - 3, size, 3);
    ctx.fillRect(0, cy + sashH / 2, size, 3);

    // Central circular clasp emblem
    ctx.fillStyle = "#5A402A";
    ctx.beginPath();
    ctx.arc(cx, cy, 26, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#F0D8A2";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 22, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#F0D8A2";
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  pillowTexCache.set(key, tex);
  return tex;
}

/**
 * Generates an elegant ink-wash silk/marble luxury carpet texture matching the reference interiors.
 */
export function getSilkInkRugTexture(): THREE.CanvasTexture {
  if (silkRugTextureCache) return silkRugTextureCache;

  const w = 1024;
  const h = 768;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#D8D1C6";
  ctx.fillRect(0, 0, w, h);

  // Soft ink-wash mountain/cloud abstract marble veins
  for (let i = 0; i < 32; i++) {
    const x = ((i * 193) % (w - 160)) + 80;
    const y = ((i * 257) % (h - 140)) + 70;
    const rx = 90 + (i % 5) * 58;
    const ry = 45 + (i % 4) * 32;
    const grad = ctx.createRadialGradient(x, y, 6, x, y, rx);
    const warm = i % 2 === 0;
    grad.addColorStop(
      0,
      warm ? "rgba(154, 137, 118, 0.22)" : "rgba(244, 240, 232, 0.26)"
    );
    grad.addColorStop(1, "rgba(154, 137, 118, 0)");
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((i % 7) * 0.35);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Subtle Greek-key / Neo-Chinese geometric gold-taupe border frame
  ctx.strokeStyle = "rgba(118, 99, 78, 0.45)";
  ctx.lineWidth = 6;
  ctx.strokeRect(26, 26, w - 52, h - 52);
  ctx.strokeStyle = "rgba(196, 165, 110, 0.5)";
  ctx.lineWidth = 2.5;
  ctx.strokeRect(38, 38, w - 76, h - 76);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  silkRugTextureCache = tex;
  return tex;
}

/**
 * Builds an ornate 3D Neo-Chinese brushed-gold circular openwork medallion emblem.
 * Oriented facing +Z by default (rotate Y/X as needed for side/front faces).
 */
export function createBrassMedallion(
  radius: number,
  brassMat: THREE.Material,
  backingMat?: THREE.Material
): THREE.Group {
  const group = new THREE.Group();

  // Optional subtle dark recessed disc backing
  if (backingMat) {
    const back = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.96, radius * 0.96, 0.004, 28),
      backingMat
    );
    back.rotation.x = Math.PI / 2;
    back.position.z = -0.002;
    group.add(back);
  }

  // Outer raised golden ring
  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(radius, radius * 0.085, 12, 32),
    brassMat
  );
  outerRing.castShadow = true;
  group.add(outerRing);

  // Inner concentric ring
  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.62, radius * 0.055, 10, 28),
    brassMat
  );
  group.add(innerRing);

  // Cardinal & fretwork cross bars
  const barThickness = radius * 0.075;
  const barDepth = radius * 0.09;
  const vBar = new THREE.Mesh(
    new THREE.BoxGeometry(barThickness, radius * 1.9, barDepth),
    brassMat
  );
  const hBar = new THREE.Mesh(
    new THREE.BoxGeometry(radius * 1.9, barThickness, barDepth),
    brassMat
  );
  group.add(vBar, hBar);

  // Central diamond lattice frame
  const sqFrame = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.34, radius * 0.055, 8, 4),
    brassMat
  );
  group.add(sqFrame);

  // Center jewel boss
  const boss = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 0.14, 14, 10),
    brassMat
  );
  boss.scale.set(1, 1, 0.55);
  boss.position.z = radius * 0.03;
  group.add(boss);

  return group;
}

/**
 * Creates an elongated Neo-Chinese horizontal fretwork crest medallion (as seen centered on top backrest rail).
 */
export function createCrestMedallion(
  width: number,
  height: number,
  brassMat: THREE.Material
): THREE.Group {
  const group = new THREE.Group();
  const centerR = height * 0.44;
  group.add(createBrassMedallion(centerR, brassMat));

  // Flanking symmetrical cloud-scroll wing brackets
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(
      new THREE.TorusGeometry(height * 0.28, height * 0.055, 8, 16, Math.PI),
      brassMat
    );
    wing.rotation.z = side === 1 ? -Math.PI / 2 : Math.PI / 2;
    wing.position.x = side * (centerR + height * 0.2);
    group.add(wing);

    const tipBar = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.24, height * 0.09, height * 0.09),
      brassMat
    );
    tipBar.position.x = side * (centerR + width * 0.18);
    group.add(tipBar);
  }
  return group;
}

/**
 * Creates a sleek brushed-brass horizontal drawer handle pull.
 */
export function createBrassDrawerPull(brassMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const bar = new THREE.Mesh(
    new RoundedBoxGeometry(0.11, 0.012, 0.014, 3, 0.004),
    brassMat
  );
  bar.position.z = 0.014;
  bar.castShadow = true;
  g.add(bar);

  for (const sx of [-0.042, 0.042]) {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.005, 0.005, 0.016, 10),
      brassMat
    );
    post.rotation.x = Math.PI / 2;
    post.position.set(sx, 0, 0.007);
    g.add(post);
  }
  return g;
}

/**
 * Builds a thick curved solid-wood waterfall arch shell (top deck wrapping smoothly
 * over a rounded front bullnose down into a vertical front leg slab), PLUS a continuous
 * inlaid brushed-brass stripe hugging the outer curve.
 *
 * Local coordinates:
 * - Z spans from zBack (rear) to zFront (front outer face)
 * - Y spans from yBottom (floor) to yTop (top outer face)
 * - X spans widthW centered at x = 0
 */
export function createWaterfallArch(options: {
  widthX: number;
  zBack: number;
  zFront: number;
  yBottom: number;
  yTop: number;
  slabThickness: number;
  outerCornerRadius: number;
  woodMat: THREE.Material;
  brassMat: THREE.Material;
  brassStripeOffsetX?: number;
  brassStripeWidth?: number;
  addBrassStripe?: boolean;
}): THREE.Group {
  const {
    widthX,
    zBack,
    zFront,
    yBottom,
    yTop,
    slabThickness,
    outerCornerRadius,
    woodMat,
    brassMat,
    brassStripeOffsetX = 0,
    brassStripeWidth = 0.022,
    addBrassStripe = true,
  } = options;

  const group = new THREE.Group();
  const rOut = Math.min(outerCornerRadius, (yTop - yBottom) * 0.45, (zFront - zBack) * 0.4);
  const rIn = Math.max(0.02, rOut - slabThickness);

  // Build 2D profile in (u = Z, v = Y), extruded along X
  const shape = new THREE.Shape();
  shape.moveTo(zBack, yTop);
  shape.lineTo(zFront - rOut, yTop);
  shape.absarc(zFront - rOut, yTop - rOut, rOut, Math.PI / 2, 0, true);
  shape.lineTo(zFront, yBottom);
  shape.lineTo(zFront - slabThickness, yBottom);
  shape.lineTo(zFront - slabThickness, yTop - slabThickness - rIn);
  shape.absarc(
    zFront - slabThickness - rIn,
    yTop - slabThickness - rIn,
    rIn,
    0,
    Math.PI / 2,
    false
  );
  shape.lineTo(zBack, yTop - slabThickness);
  shape.closePath();

  const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
    depth: widthX,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 4,
    curveSegments: 20,
  });

  // ExtrudeGeometry builds in XY plane and extrudes along +Z.
  // Rotate so shape X -> world Z, shape Y -> world Y, extrude depth -> world X centered at 0!
  // Wait: Rotating by -PI/2 around Y maps:
  //   local (x, y, z) -> world (-z, y, x)  [Wait: +X -> +Z, +Z -> -X!]
  // Let's verify: R_y(-PI/2): x' = -z, y' = y, z' = x.
  // If we translate z by -widthX/2 BEFORE rotating, z in [-w/2, +w/2] -> x' in [-w/2, +w/2],
  // and shape x (which is Z) -> z' = shape.x! EXACTLY what we want!
  extrudeGeo.translate(0, 0, -widthX * 0.5);
  extrudeGeo.rotateY(-Math.PI / 2);

  // Recompute planar wood grain UVs along length (Z) and height/width
  const pos = extrudeGeo.attributes.position;
  const uv = extrudeGeo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);
    uv.setXY(i, (pz - zBack) * 0.65, (px + py) * 0.85);
  }
  uv.needsUpdate = true;
  extrudeGeo.computeVertexNormals();

  const archMesh = new THREE.Mesh(extrudeGeo, woodMat);
  archMesh.castShadow = true;
  archMesh.receiveShadow = true;
  group.add(archMesh);

  // Continuous brushed-gold brass inlay ribbon wrapping smoothly over the curved nose!
  if (addBrassStripe) {
    const inset = 0.002;
    const stripeShape = new THREE.Shape();
    const rOuterS = rOut + 0.0095;
    const rInnerS = rOut - 0.004;
    stripeShape.moveTo(zBack + 0.015, yTop + 0.0095);
    stripeShape.lineTo(zFront - rOut, yTop + 0.0095);
    stripeShape.absarc(zFront - rOut, yTop - rOut, rOuterS, Math.PI / 2, 0, true);
    stripeShape.lineTo(zFront + 0.0095, yBottom + 0.01);
    stripeShape.lineTo(zFront - inset, yBottom + 0.01);
    stripeShape.lineTo(zFront - inset, yTop - rOut);
    stripeShape.absarc(zFront - rOut, yTop - rOut, rInnerS, 0, Math.PI / 2, false);
    stripeShape.lineTo(zBack + 0.015, yTop - inset);
    stripeShape.closePath();

    const stripeGeo = new THREE.ExtrudeGeometry(stripeShape, {
      depth: brassStripeWidth,
      bevelEnabled: false,
      curveSegments: 22,
    });
    stripeGeo.translate(0, 0, -brassStripeWidth * 0.5);
    stripeGeo.rotateY(-Math.PI / 2);
    stripeGeo.translate(brassStripeOffsetX, 0, 0);
    stripeGeo.computeVertexNormals();

    const stripeMesh = new THREE.Mesh(stripeGeo, brassMat);
    stripeMesh.castShadow = false;
    stripeMesh.receiveShadow = true;
    group.add(stripeMesh);
  }

  return group;
}

export function getLedToneColors(tone: LedTone = "warm-gold"): {
  emissiveHex: string;
  lightHex: string;
} {
  const found =
    LED_TONE_OPTIONS.find((t) => t.id === tone) ?? LED_TONE_OPTIONS[0];
  return { emissiveHex: found.emissiveHex, lightHex: found.lightHex };
}

/**
 * Creates a recessed LED strip light bar with selectable color warmth.
 */
export function createWarmLedMaterial(
  enabled: boolean,
  tone: LedTone = "warm-gold"
): THREE.MeshStandardMaterial {
  if (enabled) {
    const { emissiveHex } = getLedToneColors(tone);
    return new THREE.MeshStandardMaterial({
      color: "#FFF6E3",
      emissive: new THREE.Color(emissiveHex),
      emissiveIntensity: 3.1,
      roughness: 0.2,
      metalness: 0.0,
    });
  }
  return new THREE.MeshStandardMaterial({
    color: "#7C6D58",
    emissive: new THREE.Color("#000000"),
    emissiveIntensity: 0,
    roughness: 0.45,
    metalness: 0.25,
  });
}

/**
 * Small tasteful art books + ceramic vessel accents for illuminated armrest display niches.
 */
export function createShelfDecorCluster(brassMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();

  // Stack of 2 hardcover design books
  const book1 = new THREE.Mesh(
    new RoundedBoxGeometry(0.11, 0.022, 0.14, 2, 0.003),
    new THREE.MeshStandardMaterial({ color: "#E7DFD1", roughness: 0.8 })
  );
  book1.position.set(0, 0.011, 0);
  book1.rotation.y = 0.08;
  book1.castShadow = true;

  const book2 = new THREE.Mesh(
    new RoundedBoxGeometry(0.095, 0.018, 0.125, 2, 0.003),
    new THREE.MeshStandardMaterial({ color: "#3A3531", roughness: 0.72 })
  );
  book2.position.set(0.004, 0.031, -0.005);
  book2.rotation.y = -0.06;
  book2.castShadow = true;

  // Miniature brass-rimmed bud vase atop books
  const vaseProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.02, 0),
    new THREE.Vector2(0.026, 0.03),
    new THREE.Vector2(0.015, 0.065),
    new THREE.Vector2(0.018, 0.082),
    new THREE.Vector2(0.012, 0.082),
  ];
  const vase = new THREE.Mesh(
    new THREE.LatheGeometry(vaseProfile, 20),
    new THREE.MeshPhysicalMaterial({
      color: "#D9CFC0",
      roughness: 0.55,
      clearcoat: 0.2,
    })
  );
  vase.position.set(-0.005, 0.04, 0.01);
  vase.castShadow = true;

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.016, 0.0025, 8, 18),
    brassMat
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.set(-0.005, 0.121, 0.01);

  g.add(book1, book2, vase, rim);
  return g;
}

/**
 * Creates a plump pinched-corner throw pillow geometry with clean front/back planar UVs
 * so embroidered medallion motifs map dead-center without distortion.
 */
export function createEmbroideredPillowGeometry(
  width: number,
  height: number,
  thickness: number
): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(width, height, thickness, 26, 26, 10);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const halfW = width * 0.5;
  const halfH = height * 0.5;
  const halfT = thickness * 0.5;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const u = x / halfW;
    const v = y / halfH;
    const w = z / halfT;

    const edgePinch = Math.max(0, 1 - u * u) * Math.max(0, 1 - v * v);
    const loft = Math.pow(edgePinch, 0.55);

    z = w * halfT * (0.14 + 0.96 * loft);
    const cornerFlare =
      1 + 0.055 * (u * u * v * v) - 0.03 * (1 - u * u) * (1 - v * v);
    x *= cornerFlare;
    y *= cornerFlare;

    pos.setXYZ(i, x, y, z);
    uv.setXY(i, (u + 1) * 0.5, (v + 1) * 0.5);
  }

  geo.computeVertexNormals();
  return geo;
}
