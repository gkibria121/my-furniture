import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { FurnitureConfig } from "@/lib/furniture/catalog";
import {
  FURNITURE_CATALOG,
  getSwatchById,
} from "@/lib/furniture/catalog";
import {
  createBrassAccentMaterial,
  createMaterialFromSwatch,
  getSoftContactShadowTexture,
} from "@/lib/three/textures";
import {
  createBrassDrawerPull,
  createBrassMedallion,
  createCrestMedallion,
  createEmbroideredPillowGeometry,
  createShelfDecorCluster,
  createWarmLedMaterial,
  createWaterfallArch,
  getLedToneColors,
  getNeoChinesePillowTexture,
  getSilkInkRugTexture,
} from "@/lib/three/models/neoChineseDetails";

/**
 * Softly crowned seat/back cushion geometry.
 */
function createTailoredCushionGeo(
  width: number,
  height: number,
  depth: number,
  radius = 0.032,
  crownY = 0.015
): THREE.BufferGeometry {
  const geo = new RoundedBoxGeometry(width, height, depth, 6, radius);
  const pos = geo.attributes.position;
  const hw = width * 0.5;
  const hh = height * 0.5;
  const hd = depth * 0.5;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    let y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = Math.max(-1, Math.min(1, x / hw));
    const ny = Math.max(-1, Math.min(1, y / hh));
    const nz = Math.max(-1, Math.min(1, z / hd));

    if (ny > 0) {
      const dome = Math.cos(nx * Math.PI * 0.5) * Math.cos(nz * Math.PI * 0.5);
      y += dome * crownY * Math.pow(ny, 0.75);
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpted vertical channel-tufted / ribbed back cushion geometry.
 */
function createChannelRibbedBackGeo(
  width: number,
  height: number,
  depth: number,
  channels = 5
): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(width, height, depth, 44, 24, 10);
  const pos = geo.attributes.position;
  const hw = width * 0.5;
  const hh = height * 0.5;
  const hd = depth * 0.5;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const nx = x / hw;
    const ny = y / hh;
    const nz = z / hd;

    const edgeRoundX = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(nx), 6)), 0.35);
    const edgeRoundY = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(ny), 4.5)), 0.42);
    const profileEnvelope = edgeRoundX * edgeRoundY;
    const lumbar = 1 + 0.14 * Math.sin((ny - 0.15) * Math.PI * 0.5) * -1;

    const u = (nx + 1) * 0.5;
    const channelPhase = u * channels * Math.PI;
    const ribPuff = Math.pow(Math.abs(Math.sin(channelPhase)), 0.58);
    const seamFade =
      Math.min(1, Math.min(u, 1 - u) * 8) *
      Math.max(0, 1 - Math.pow(Math.abs(ny), 5));

    if (nz > 0) {
      const puffZ = (0.018 * ribPuff - 0.008 * (1 - ribPuff)) * seamFade;
      z =
        z * (0.45 + 0.55 * profileEnvelope) * lumbar +
        puffZ * Math.pow(nz, 0.7);
    } else {
      z = z * (0.65 + 0.35 * profileEnvelope);
    }

    const cornerTuck = 1 - 0.025 * Math.pow(nx * ny, 2);
    x *= cornerTuck;
    y *= cornerTuck;

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Deeply tufted sculptural back cushion geometry with twin recessed tuft dimples.
 */
function createTuftedBackGeo(
  width: number,
  height: number,
  depth: number
): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(width, height, depth, 36, 26, 10);
  const pos = geo.attributes.position;
  const hw = width * 0.5;
  const hh = height * 0.5;
  const hd = depth * 0.5;

  const tuftCenters: Array<[number, number]> = [
    [-0.42, 0.18],
    [0.42, 0.18],
    [-0.42, -0.22],
    [0.42, -0.22],
  ];

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const nx = x / hw;
    const ny = y / hh;
    const nz = z / hd;

    const edgeX = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(nx), 5)), 0.38);
    const edgeY = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(ny), 4.5)), 0.4);
    const env = edgeX * edgeY;

    if (nz > 0) {
      let dimple = 0;
      for (const [tx, ty] of tuftCenters) {
        const dx = nx - tx;
        const dy = ny - ty;
        const dist2 = dx * dx + dy * dy;
        dimple += Math.exp(-dist2 * 18) * 0.026;
      }
      const loft = Math.cos(nx * Math.PI * 0.5) * Math.cos(ny * Math.PI * 0.5) * 0.02;
      z = z * (0.48 + 0.52 * env) + (loft - dimple) * Math.pow(nz, 0.75);
    } else {
      z = z * (0.65 + 0.35 * env);
    }

    const tuck = 1 - 0.02 * Math.pow(nx * ny, 2);
    x *= tuck;
    y *= tuck;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function createSeatPipingLoop(
  w: number,
  d: number,
  y: number,
  mat: THREE.Material
): THREE.Mesh {
  const hw = w * 0.5 - 0.012;
  const hd = d * 0.5 - 0.012;
  const r = 0.022;
  const pts: THREE.Vector3[] = [];
  const corners = [
    { cx: hw - r, cz: hd - r, s: 0, e: Math.PI * 0.5 },
    { cx: -(hw - r), cz: hd - r, s: Math.PI * 0.5, e: Math.PI },
    { cx: -(hw - r), cz: -(hd - r), s: Math.PI, e: Math.PI * 1.5 },
    { cx: hw - r, cz: -(hd - r), s: Math.PI * 1.5, e: Math.PI * 2 },
  ];
  for (const c of corners) {
    for (let i = 0; i <= 3; i++) {
      const a = c.s + ((c.e - c.s) * i) / 3;
      pts.push(new THREE.Vector3(c.cx + Math.cos(a) * r, y, c.cz + Math.sin(a) * r));
    }
  }
  const curve = new THREE.CatmullRomCurve3(pts, true);
  return new THREE.Mesh(new THREE.TubeGeometry(curve, 52, 0.0042, 8, true), mat);
}

/**
 * Builds a full-length illuminated display sideboard waterfall armrest along a chaise flank.
 */
function buildFullWaterfallSideboard(options: {
  armCenterX: number;
  outerFaceSign: number;
  armWidth: number;
  zBack: number;
  zChaiseFront: number;
  woodMat: THREE.Material;
  darkWoodMat: THREE.Material;
  metalMat: THREE.Material;
  ledMat: THREE.Material;
  ledOn: boolean;
  ledLightHex: string;
}): THREE.Group {
  const {
    armCenterX,
    outerFaceSign,
    armWidth,
    zBack,
    zChaiseFront,
    woodMat,
    darkWoodMat,
    metalMat,
    ledMat,
    ledOn,
    ledLightHex,
  } = options;

  const group = new THREE.Group();

  const arch = createWaterfallArch({
    widthX: armWidth,
    zBack,
    zFront: zChaiseFront,
    yBottom: 0.0,
    yTop: 0.6,
    slabThickness: 0.068,
    outerCornerRadius: 0.14,
    woodMat,
    brassMat: metalMat,
    brassStripeOffsetX: -outerFaceSign * 0.035,
    brassStripeWidth: 0.024,
    addBrassStripe: true,
  });
  arch.position.x = armCenterX;
  group.add(arch);

  const innerBackWall = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, 0.53, zChaiseFront - zBack - 0.08),
    darkWoodMat
  );
  innerBackWall.position.set(
    armCenterX - outerFaceSign * (armWidth * 0.5 - 0.02),
    0.265,
    (zBack + zChaiseFront - 0.06) * 0.5
  );
  group.add(innerBackWall);

  const midShelf = new THREE.Mesh(
    new RoundedBoxGeometry(armWidth - 0.02, 0.028, zChaiseFront - zBack - 0.09, 2, 0.005),
    woodMat
  );
  midShelf.position.set(armCenterX, 0.31, (zBack + zChaiseFront - 0.07) * 0.5);
  midShelf.castShadow = true;
  midShelf.receiveShadow = true;
  group.add(midShelf);

  const armPlinth = new THREE.Mesh(
    new THREE.BoxGeometry(armWidth - 0.025, 0.045, zChaiseFront - zBack - 0.09),
    darkWoodMat
  );
  armPlinth.position.set(armCenterX, 0.0225, (zBack + zChaiseFront - 0.07) * 0.5);
  group.add(armPlinth);

  for (const dz of [-0.3, 0.25, 0.72]) {
    const div = new THREE.Mesh(
      new THREE.BoxGeometry(armWidth - 0.024, 0.23, 0.024),
      woodMat
    );
    div.position.set(armCenterX, 0.425, dz);
    div.castShadow = true;
    div.receiveShadow = true;
    group.add(div);
  }

  const armLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.016, 0.012, zChaiseFront - zBack - 0.26),
    ledMat
  );
  armLed.position.set(
    armCenterX + outerFaceSign * (armWidth * 0.5 - 0.045),
    0.525,
    (zBack + zChaiseFront - 0.14) * 0.5
  );
  group.add(armLed);

  if (ledOn) {
    for (const lz of [-0.4, 0.18, 0.78]) {
      const shelfLight = new THREE.PointLight(ledLightHex, 0.44, 0.95, 2);
      shelfLight.position.set(armCenterX + outerFaceSign * 0.06, 0.46, lz);
      group.add(shelfLight);
    }
  }

  const decor1 = createShelfDecorCluster(metalMat);
  decor1.position.set(armCenterX + outerFaceSign * 0.02, 0.324, 0.48);
  decor1.rotation.y = outerFaceSign > 0 ? Math.PI / 2 : -Math.PI / 2;
  group.add(decor1);

  const decor2 = createShelfDecorCluster(metalMat);
  decor2.position.set(armCenterX + outerFaceSign * 0.02, 0.324, -0.52);
  decor2.rotation.y = outerFaceSign > 0 ? Math.PI / 2 + 0.3 : -Math.PI / 2 - 0.3;
  decor2.scale.setScalar(0.88);
  group.add(decor2);

  for (const dz of [-0.14, 0.36]) {
    const sideDrawer = new THREE.Mesh(
      new RoundedBoxGeometry(0.024, 0.24, 0.47, 3, 0.005),
      woodMat
    );
    sideDrawer.position.set(
      armCenterX + outerFaceSign * (armWidth * 0.5 - 0.014),
      0.17,
      dz
    );
    sideDrawer.castShadow = true;
    sideDrawer.receiveShadow = true;
    group.add(sideDrawer);

    const med = createBrassMedallion(0.036, metalMat, darkWoodMat);
    med.position.set(
      armCenterX + outerFaceSign * (armWidth * 0.5 + 0.004),
      0.17,
      dz
    );
    med.rotation.y = outerFaceSign > 0 ? Math.PI / 2 : -Math.PI / 2;
    group.add(med);
  }

  const grilleRanges: Array<[number, number]> = [
    [-0.72, -0.4],
    [0.62, 0.98],
  ];
  for (const [z0, z1] of grilleRanges) {
    const backing = new THREE.Mesh(
      new THREE.BoxGeometry(0.02, 0.24, z1 - z0),
      darkWoodMat
    );
    backing.position.set(
      armCenterX + outerFaceSign * (armWidth * 0.5 - 0.026),
      0.17,
      (z0 + z1) * 0.5
    );
    group.add(backing);

    const count = 9;
    for (let i = 0; i < count; i++) {
      const zS = z0 + 0.02 + ((z1 - z0 - 0.04) * i) / (count - 1);
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.018, 0.235, 0.014),
        woodMat
      );
      bar.position.set(
        armCenterX + outerFaceSign * (armWidth * 0.5 - 0.012),
        0.17,
        zS
      );
      group.add(bar);
    }
  }

  return group;
}

/**
 * Builds the matching solid-walnut Neo-Chinese coffee table (adaptable width for L or U courtyard).
 */
function buildMatchingCoffeeTable(
  width: number,
  woodMat: THREE.Material,
  darkWoodMat: THREE.Material,
  metalMat: THREE.Material
): THREE.Group {
  const table = new THREE.Group();
  const w = width;
  const d = 0.64;
  const h = 0.43;

  const top = new THREE.Mesh(
    new RoundedBoxGeometry(w, 0.055, d, 5, 0.014),
    woodMat
  );
  top.position.set(0, h - 0.0275, 0);
  top.castShadow = true;
  top.receiveShadow = true;
  table.add(top);

  const metalBorder = new THREE.Mesh(
    new RoundedBoxGeometry(w - 0.03, 0.008, d - 0.03, 3, 0.003),
    metalMat
  );
  metalBorder.position.set(0, h - 0.058, 0);
  table.add(metalBorder);

  const chestBox = new THREE.Mesh(
    new RoundedBoxGeometry(w * 0.52, 0.24, d - 0.09, 4, 0.01),
    woodMat
  );
  chestBox.position.set(w * 0.19, 0.21, 0);
  chestBox.castShadow = true;
  chestBox.receiveShadow = true;
  table.add(chestBox);

  for (const zSign of [-1, 1]) {
    const face = new THREE.Mesh(
      new RoundedBoxGeometry(w * 0.46, 0.19, 0.016, 3, 0.004),
      darkWoodMat
    );
    face.position.set(w * 0.19, 0.21, zSign * (d * 0.5 - 0.044));
    table.add(face);

    const med = createBrassMedallion(0.028, metalMat);
    med.position.set(w * 0.19, 0.21, zSign * (d * 0.5 - 0.033));
    if (zSign < 0) med.rotation.y = Math.PI;
    table.add(med);
  }

  const shelfBase = new THREE.Mesh(
    new RoundedBoxGeometry(w * 0.44, 0.024, d - 0.11, 3, 0.006),
    woodMat
  );
  shelfBase.position.set(-w * 0.24, 0.115, 0);
  shelfBase.castShadow = true;
  shelfBase.receiveShadow = true;
  table.add(shelfBase);

  const slatHalfCount = Math.max(3, Math.floor((w * 0.42) / 0.075));
  for (let i = -slatHalfCount; i <= slatHalfCount; i++) {
    const slat = new THREE.Mesh(
      new THREE.BoxGeometry(0.016, 0.012, d - 0.14),
      darkWoodMat
    );
    slat.position.set(-w * 0.24 + i * 0.036, 0.128, 0);
    table.add(slat);
  }

  const lx = w * 0.5 - 0.065;
  const lz = d * 0.5 - 0.065;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(
        new RoundedBoxGeometry(0.062, h - 0.07, 0.062, 4, 0.016),
        woodMat
      );
      leg.position.set(sx * lx, (h - 0.07) * 0.5 + 0.025, sz * lz);
      leg.castShadow = true;
      leg.receiveShadow = true;
      table.add(leg);

      const cuff = new THREE.Mesh(
        new RoundedBoxGeometry(0.066, 0.032, 0.066, 4, 0.016),
        metalMat
      );
      cuff.position.set(sx * lx, 0.016, sz * lz);
      cuff.castShadow = true;
      table.add(cuff);
    }
  }

  const tray = new THREE.Mesh(
    new RoundedBoxGeometry(Math.min(0.36, w * 0.45), 0.018, 0.24, 3, 0.005),
    darkWoodMat
  );
  tray.position.set(0.06, h + 0.009, 0.02);
  tray.rotation.y = 0.08;
  tray.castShadow = true;
  tray.receiveShadow = true;
  table.add(tray);

  const vaseProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.04, 0),
    new THREE.Vector2(0.054, 0.05),
    new THREE.Vector2(0.046, 0.11),
    new THREE.Vector2(0.023, 0.15),
    new THREE.Vector2(0.028, 0.168),
  ];
  const vessel = new THREE.Mesh(
    new THREE.LatheGeometry(vaseProfile, 26),
    new THREE.MeshPhysicalMaterial({
      color: "#E4DCD0",
      roughness: 0.35,
      metalness: 0.1,
      clearcoat: 0.4,
    })
  );
  vessel.position.set(0.12, h + 0.018, -0.01);
  vessel.castShadow = true;
  table.add(vessel);

  const cupGeo = new THREE.CylinderGeometry(0.024, 0.017, 0.038, 18);
  const cupMat = new THREE.MeshPhysicalMaterial({
    color: "#C49E72",
    roughness: 0.45,
    clearcoat: 0.25,
  });
  const cupPositions: Array<[number, number, number]> = [
    [0.0, h + 0.037, 0.05],
    [-0.045, h + 0.037, -0.01],
  ];
  for (const [cx, cy, cz] of cupPositions) {
    const cup = new THREE.Mesh(cupGeo, cupMat);
    cup.position.set(cx, cy, cz);
    cup.castShadow = true;
    table.add(cup);
  }

  return table;
}

/**
 * Builds all 3 Neo-Chinese Luxury Solid-Wood Sectional Sofa variants:
 * - "imperial-fluted": L-sectional with fluted LED backrest crest & full-length display sideboard
 * - "dynasty-ribbed": L-sectional with segmented LED rail & stepped dual-tier waterfall arm
 * - "emperor-u-shape": Symmetrical Grand U-Shape sectional with dual illuminated chaise wings
 * Supports 3/4/5 bays, smooth/ribbed/tufted back cushions, custom metal trim, LED tone, and L/R chaise.
 */
export function buildImperialSectionalSofa(
  config: FurnitureConfig
): THREE.Group {
  const isDynasty = config.variantId === "dynasty-ribbed";
  const isUShape = config.variantId === "emperor-u-shape";
  const isFlutedCrown = !isDynasty;

  const spec = FURNITURE_CATALOG.sofa;
  const upholsterySwatch = getSwatchById(
    spec.primarySwatches,
    config.primaryFinishId
  );
  const woodSwatch = getSwatchById(
    spec.secondarySwatches,
    config.secondaryFinishId
  );

  // For L-sectionals, mirrorX = +1 puts chaise on left (-X); mirrorX = -1 puts chaise on right (+X)
  const mirrorX = isUShape ? 1 : config.chaiseSide === "left" ? 1 : -1;
  const sx = (x: number) => x * mirrorX;

  const root = new THREE.Group();
  root.name = `neo-chinese-sofa-${config.variantId}`;

  // Shared PBR Materials
  const fabricMat = createMaterialFromSwatch(upholsterySwatch, {
    repeat: [2.6, 2.6],
  });
  const pipingMat = createMaterialFromSwatch(upholsterySwatch, {
    repeat: [1.5, 1.5],
    bumpScale: 0.003,
  });
  pipingMat.color.multiplyScalar(0.84);

  const woodMat = createMaterialFromSwatch(woodSwatch, {
    withPlanks: false,
    repeat: [1.4, 1.4],
  });
  const darkWoodMat = createMaterialFromSwatch(woodSwatch, {
    withPlanks: false,
    repeat: [1.2, 1.2],
  });
  darkWoodMat.color.multiplyScalar(0.72);

  const metalMat = createBrassAccentMaterial(config.metalFinishId);
  const ledMat = createWarmLedMaterial(config.ledAccentOn, config.ledTone);
  const { lightHex: ledLightHex } = getLedToneColors(config.ledTone);

  // Dynamic Bay Geometry
  const bayCount = config.sofaBays; // 3, 4, or 5
  const bayWidth = 0.72;
  const armWidth = 0.28;
  const innerSpan = bayCount * bayWidth;
  const innerHalfW = innerSpan * 0.5;
  const armCenterAbsX = innerHalfW + armWidth * 0.5;

  const zBack = -0.78;
  const zMainFront = 0.16;
  const zChaiseFront = 1.14;

  // Bay local centers sorted left (-X) to right (+X)
  const bayCenters = Array.from(
    { length: bayCount },
    (_, i) => -innerHalfW + (i + 0.5) * bayWidth
  );
  const isChaiseBay = (idx: number) =>
    isUShape ? idx === 0 || idx === bayCount - 1 : idx === 0;

  // ------------------------------------------------------------------
  // 1. ARCHITECTURAL SOLID-WOOD BACKREST CROWN & LED COVE
  // ------------------------------------------------------------------
  const backFrameZ = zBack + 0.065;
  const totalBackWidth = innerSpan + 0.14;

  if (isFlutedCrown) {
    const backBody = new THREE.Mesh(
      new RoundedBoxGeometry(totalBackWidth, 0.98, 0.13, 5, 0.025),
      woodMat
    );
    backBody.position.set(0, 0.49, backFrameZ);
    backBody.castShadow = true;
    backBody.receiveShadow = true;
    root.add(backBody);

    const friezeWidth = totalBackWidth - 0.16;
    const recessBack = new THREE.Mesh(
      new THREE.BoxGeometry(friezeWidth, 0.175, 0.025),
      darkWoodMat
    );
    recessBack.position.set(0, 0.875, zBack + 0.118);
    root.add(recessBack);

    const slatCount = Math.round(friezeWidth * 26);
    const slatGeo = new THREE.CylinderGeometry(0.0085, 0.0085, 0.165, 8);
    for (let i = 0; i < slatCount; i++) {
      const t = i / (slatCount - 1);
      const xPos = -friezeWidth * 0.485 + t * friezeWidth * 0.97;
      if (Math.abs(xPos) < 0.125) continue;
      const slat = new THREE.Mesh(slatGeo, woodMat);
      slat.position.set(xPos, 0.875, zBack + 0.132);
      slat.castShadow = true;
      slat.receiveShadow = true;
      root.add(slat);
    }

    const topCornice = new THREE.Mesh(
      new RoundedBoxGeometry(totalBackWidth + 0.02, 0.048, 0.155, 4, 0.015),
      woodMat
    );
    topCornice.position.set(0, 0.978, zBack + 0.075);
    topCornice.castShadow = true;
    root.add(topCornice);

    const backLed = new THREE.Mesh(
      new THREE.BoxGeometry(friezeWidth, 0.014, 0.016),
      ledMat
    );
    backLed.position.set(0, 0.952, zBack + 0.136);
    root.add(backLed);

    const crest = createCrestMedallion(0.24, 0.115, metalMat);
    crest.position.set(0, 0.88, zBack + 0.14);
    root.add(crest);
  } else {
    // Segmented N-module LED backrest rail for Dynasty Ribbed
    const lowerBack = new THREE.Mesh(
      new RoundedBoxGeometry(totalBackWidth, 0.74, 0.125, 4, 0.02),
      woodMat
    );
    lowerBack.position.set(0, 0.37, backFrameZ);
    lowerBack.castShadow = true;
    lowerBack.receiveShadow = true;
    root.add(lowerBack);

    for (const cx of bayCenters) {
      const cap = new THREE.Mesh(
        new RoundedBoxGeometry(bayWidth - 0.014, 0.22, 0.135, 5, 0.032),
        woodMat
      );
      cap.position.set(sx(cx), 0.85, backFrameZ + 0.005);
      cap.castShadow = true;
      cap.receiveShadow = true;
      root.add(cap);

      const ledBar = new THREE.Mesh(
        new THREE.BoxGeometry(bayWidth - 0.04, 0.015, 0.014),
        ledMat
      );
      ledBar.position.set(sx(cx), 0.895, zBack + 0.134);
      root.add(ledBar);

      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(bayWidth - 0.036, 0.006, 0.008),
        metalMat
      );
      trim.position.set(sx(cx), 0.882, zBack + 0.136);
      root.add(trim);
    }
  }

  if (config.ledAccentOn) {
    const lightXs = [-innerHalfW * 0.65, 0, innerHalfW * 0.65];
    for (const lx of lightXs) {
      const glow = new THREE.PointLight(ledLightHex, 0.52, 1.45, 2);
      glow.position.set(sx(lx), 0.9, zBack + 0.2);
      root.add(glow);
    }
  }

  // ------------------------------------------------------------------
  // 2. SOLID-WOOD CABINET BASES, DRAWERS & SEAT CUSHIONS PER BAY
  // ------------------------------------------------------------------
  const baseH = 0.295;
  const seatH = 0.16;
  const seatY = baseH + seatH * 0.5 - 0.004;
  const chaiseDepth = zChaiseFront - zBack - 0.06;
  const mainDepth = zMainFront - zBack - 0.06;
  const chaiseCushionDepth = zChaiseFront - (zBack + 0.15);
  const mainCushionDepth = zMainFront - (zBack + 0.15);

  const chaiseSeatGeo = createTailoredCushionGeo(
    bayWidth - 0.014,
    seatH,
    chaiseCushionDepth,
    0.028,
    0.014
  );
  const mainSeatGeo = createTailoredCushionGeo(
    bayWidth - 0.014,
    seatH,
    mainCushionDepth,
    0.028,
    0.015
  );

  bayCenters.forEach((bx, idx) => {
    const chaise = isChaiseBay(idx);
    const frontZ = chaise ? zChaiseFront : zMainFront;
    const depth = chaise ? chaiseDepth : mainDepth;

    // Cabinet carcass under bay
    const carcass = new THREE.Mesh(
      new RoundedBoxGeometry(bayWidth, baseH, depth, 3, 0.008),
      woodMat
    );
    carcass.position.set(
      sx(bx),
      baseH * 0.5 + 0.004,
      (zBack + 0.06 + frontZ) * 0.5
    );
    carcass.castShadow = true;
    carcass.receiveShadow = true;
    root.add(carcass);

    // Front drawer / chaise foot panel
    const frontPanel = new THREE.Mesh(
      new RoundedBoxGeometry(bayWidth - 0.036, chaise ? 0.24 : 0.22, 0.022, 3, 0.006),
      woodMat
    );
    frontPanel.position.set(sx(bx), chaise ? 0.16 : 0.155, frontZ - 0.005);
    frontPanel.castShadow = true;
    frontPanel.receiveShadow = true;
    root.add(frontPanel);

    if (isFlutedCrown) {
      const inset = new THREE.Mesh(
        new THREE.BoxGeometry(bayWidth - 0.115, chaise ? 0.165 : 0.15, 0.008),
        darkWoodMat
      );
      inset.position.set(sx(bx), chaise ? 0.16 : 0.155, frontZ + 0.004);
      root.add(inset);

      if (chaise) {
        const med = createBrassMedallion(0.048, metalMat);
        med.position.set(sx(bx), 0.16, frontZ + 0.011);
        root.add(med);
      } else {
        const pull = createBrassDrawerPull(metalMat);
        pull.position.set(sx(bx), 0.155, frontZ + 0.008);
        root.add(pull);
      }
    } else {
      for (const gy of chaise ? [0.255, 0.068] : [0.245, 0.068]) {
        const strip = new THREE.Mesh(
          new THREE.BoxGeometry(bayWidth - 0.04, 0.011, 0.012),
          metalMat
        );
        strip.position.set(sx(bx), gy, frontZ + 0.006);
        root.add(strip);
      }
    }

    // Tailored seat cushion for bay
    const seat = new THREE.Mesh(chaise ? chaiseSeatGeo : mainSeatGeo, fabricMat);
    seat.position.set(
      sx(bx),
      seatY,
      (zBack + 0.15 + frontZ) * 0.5
    );
    seat.castShadow = true;
    seat.receiveShadow = true;
    root.add(seat);

    if (isDynasty || config.sofaBackStyle === "ribbed") {
      const pipe = createSeatPipingLoop(
        bayWidth - 0.02,
        (chaise ? chaiseCushionDepth : mainCushionDepth) - 0.01,
        seatY + seatH * 0.5 - 0.006,
        pipingMat
      );
      pipe.position.set(sx(bx), 0, (zBack + 0.15 + frontZ) * 0.5);
      root.add(pipe);
    }
  });

  // ------------------------------------------------------------------
  // 3. WATERFALL ARMRESTS (SINGLE L-CHAISE, STEPPED DYNASTY, OR DUAL U-SHAPE!)
  // ------------------------------------------------------------------
  if (isUShape) {
    // Symmetrical dual full-length illuminated display sideboards on BOTH left and right wings!
    root.add(
      buildFullWaterfallSideboard({
        armCenterX: -armCenterAbsX,
        outerFaceSign: -1,
        armWidth,
        zBack,
        zChaiseFront,
        woodMat,
        darkWoodMat,
        metalMat,
        ledMat,
        ledOn: config.ledAccentOn,
        ledLightHex,
      })
    );
    root.add(
      buildFullWaterfallSideboard({
        armCenterX: armCenterAbsX,
        outerFaceSign: 1,
        armWidth,
        zBack,
        zChaiseFront,
        woodMat,
        darkWoodMat,
        metalMat,
        ledMat,
        ledOn: config.ledAccentOn,
        ledLightHex,
      })
    );
  } else {
    const chaiseArmX = sx(-armCenterAbsX);
    const outerFaceSign = -mirrorX;

    if (!isDynasty) {
      root.add(
        buildFullWaterfallSideboard({
          armCenterX: chaiseArmX,
          outerFaceSign,
          armWidth,
          zBack,
          zChaiseFront,
          woodMat,
          darkWoodMat,
          metalMat,
          ledMat,
          ledOn: config.ledAccentOn,
          ledLightHex,
        })
      );
    } else {
      // Stepped dual-tier Dynasty waterfall armrest
      const upperArch = createWaterfallArch({
        widthX: armWidth + 0.04,
        zBack,
        zFront: zMainFront + 0.02,
        yBottom: 0.0,
        yTop: 0.63,
        slabThickness: 0.072,
        outerCornerRadius: 0.12,
        woodMat,
        brassMat: metalMat,
        brassStripeOffsetX: outerFaceSign * (armWidth * 0.5 - 0.005),
        brassStripeWidth: 0.018,
        addBrassStripe: true,
      });
      upperArch.position.x = chaiseArmX;
      root.add(upperArch);

      const upperShelfFloor = new THREE.Mesh(
        new RoundedBoxGeometry(armWidth + 0.01, 0.026, zMainFront - zBack - 0.08, 2, 0.005),
        woodMat
      );
      upperShelfFloor.position.set(chaiseArmX, 0.34, (zBack + zMainFront - 0.05) * 0.5);
      root.add(upperShelfFloor);

      const upperBackPanel = new THREE.Mesh(
        new THREE.BoxGeometry(0.025, 0.54, zMainFront - zBack - 0.08),
        darkWoodMat
      );
      upperBackPanel.position.set(
        chaiseArmX - outerFaceSign * (armWidth * 0.5 - 0.01),
        0.27,
        (zBack + zMainFront - 0.05) * 0.5
      );
      root.add(upperBackPanel);

      const upperLed = new THREE.Mesh(
        new THREE.BoxGeometry(0.015, 0.012, zMainFront - zBack - 0.22),
        ledMat
      );
      upperLed.position.set(
        chaiseArmX + outerFaceSign * (armWidth * 0.5 - 0.02),
        0.55,
        (zBack + zMainFront - 0.08) * 0.5
      );
      root.add(upperLed);

      const louverZCenter = (zBack + zMainFront - 0.05) * 0.5;
      const louverLen = zMainFront - zBack - 0.14;
      const louverBack = new THREE.Mesh(
        new THREE.BoxGeometry(0.024, 0.26, louverLen),
        darkWoodMat
      );
      louverBack.position.set(
        chaiseArmX + outerFaceSign * (armWidth * 0.5 + 0.002),
        0.19,
        louverZCenter
      );
      root.add(louverBack);

      for (let i = 0; i < 10; i++) {
        const ly = 0.085 + i * 0.023;
        const slat = new THREE.Mesh(
          new THREE.BoxGeometry(0.014, 0.012, louverLen - 0.04),
          woodMat
        );
        slat.position.set(
          chaiseArmX + outerFaceSign * (armWidth * 0.5 + 0.015),
          ly,
          louverZCenter
        );
        root.add(slat);
      }

      const louverGoldLine = new THREE.Mesh(
        new THREE.BoxGeometry(0.012, 0.01, louverLen),
        metalMat
      );
      louverGoldLine.position.set(
        chaiseArmX + outerFaceSign * (armWidth * 0.5 + 0.018),
        0.326,
        louverZCenter
      );
      root.add(louverGoldLine);

      const tierAMedallion = createBrassMedallion(0.062, metalMat, darkWoodMat);
      tierAMedallion.position.set(
        chaiseArmX + outerFaceSign * (armWidth * 0.5 + 0.026),
        0.19,
        louverZCenter
      );
      tierAMedallion.rotation.y = outerFaceSign > 0 ? Math.PI / 2 : -Math.PI / 2;
      root.add(tierAMedallion);

      const lowerArch = createWaterfallArch({
        widthX: armWidth,
        zBack: zMainFront - 0.02,
        zFront: zChaiseFront,
        yBottom: 0.0,
        yTop: 0.5,
        slabThickness: 0.064,
        outerCornerRadius: 0.11,
        woodMat,
        brassMat: metalMat,
        brassStripeOffsetX: outerFaceSign * (armWidth * 0.5 - 0.018),
        brassStripeWidth: 0.015,
        addBrassStripe: true,
      });
      lowerArch.position.x = chaiseArmX;
      root.add(lowerArch);

      const lowerShelf = new THREE.Mesh(
        new THREE.BoxGeometry(armWidth - 0.02, 0.024, zChaiseFront - zMainFront - 0.08),
        woodMat
      );
      lowerShelf.position.set(
        chaiseArmX,
        0.245,
        (zMainFront + zChaiseFront - 0.06) * 0.5
      );
      root.add(lowerShelf);

      const lowerSkirt = new THREE.Mesh(
        new RoundedBoxGeometry(armWidth - 0.02, 0.2, zChaiseFront - zMainFront - 0.09, 3, 0.008),
        darkWoodMat
      );
      lowerSkirt.position.set(
        chaiseArmX,
        0.13,
        (zMainFront + zChaiseFront - 0.06) * 0.5
      );
      lowerSkirt.castShadow = true;
      root.add(lowerSkirt);

      const lowerGoldBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.012, 0.01, zChaiseFront - zMainFront - 0.12),
        metalMat
      );
      lowerGoldBar.position.set(
        chaiseArmX + outerFaceSign * (armWidth * 0.5 - 0.008),
        0.23,
        (zMainFront + zChaiseFront - 0.06) * 0.5
      );
      root.add(lowerGoldBar);

      const lowerLed = new THREE.Mesh(
        new THREE.BoxGeometry(0.015, 0.012, zChaiseFront - zMainFront - 0.2),
        ledMat
      );
      lowerLed.position.set(
        chaiseArmX + outerFaceSign * (armWidth * 0.5 - 0.03),
        0.428,
        (zMainFront + zChaiseFront - 0.08) * 0.5
      );
      root.add(lowerLed);

      if (config.ledAccentOn) {
        const l1 = new THREE.PointLight(ledLightHex, 0.5, 1.1, 2);
        l1.position.set(chaiseArmX + outerFaceSign * 0.06, 0.48, -0.32);
        const l2 = new THREE.PointLight(ledLightHex, 0.52, 1.15, 2);
        l2.position.set(chaiseArmX + outerFaceSign * 0.06, 0.36, 0.62);
        root.add(l1, l2);
      }
    }

    // Opposite standard side waterfall armrest for L-sectionals
    const stdArmX = sx(armCenterAbsX);
    const stdOuterSign = mirrorX;
    const stdArch = createWaterfallArch({
      widthX: armWidth,
      zBack,
      zFront: zMainFront,
      yBottom: 0.0,
      yTop: isDynasty ? 0.62 : 0.6,
      slabThickness: 0.068,
      outerCornerRadius: 0.12,
      woodMat,
      brassMat: metalMat,
      brassStripeOffsetX: -stdOuterSign * 0.03,
      brassStripeWidth: 0.02,
      addBrassStripe: true,
    });
    stdArch.position.x = stdArmX;
    root.add(stdArch);

    const stdShelf = new THREE.Mesh(
      new THREE.BoxGeometry(armWidth - 0.03, 0.026, zMainFront - zBack - 0.1),
      woodMat
    );
    stdShelf.position.set(stdArmX, 0.28, (zBack + zMainFront - 0.06) * 0.5);
    root.add(stdShelf);

    const stdOuterPanel = new THREE.Mesh(
      new RoundedBoxGeometry(0.028, 0.52, zMainFront - zBack - 0.09, 3, 0.008),
      darkWoodMat
    );
    stdOuterPanel.position.set(
      stdArmX + stdOuterSign * (armWidth * 0.5 - 0.016),
      0.26,
      (zBack + zMainFront - 0.06) * 0.5
    );
    root.add(stdOuterPanel);

    const stdLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.014, 0.012, zMainFront - zBack - 0.22),
      ledMat
    );
    stdLed.position.set(
      stdArmX - stdOuterSign * (armWidth * 0.5 - 0.045),
      (isDynasty ? 0.62 : 0.6) - 0.075,
      (zBack + zMainFront - 0.08) * 0.5
    );
    root.add(stdLed);
  }

  // ------------------------------------------------------------------
  // 4. INTERCHANGEABLE BACK CUSHIONS (SMOOTH | RIBBED | TUFTED)
  // ------------------------------------------------------------------
  const backCushionW = bayWidth - 0.018;
  const backCushionH = config.sofaBackStyle === "smooth" ? 0.39 : 0.42;
  const backCushionD = 0.19;

  const backGeo =
    config.sofaBackStyle === "ribbed"
      ? createChannelRibbedBackGeo(backCushionW, backCushionH, backCushionD, 5)
      : config.sofaBackStyle === "tufted"
        ? createTuftedBackGeo(backCushionW, backCushionH, backCushionD)
        : createTailoredCushionGeo(backCushionW, backCushionH, backCushionD, 0.052, 0.018);

  const tuftButtonGeo = new THREE.SphereGeometry(0.011, 14, 10);
  tuftButtonGeo.scale(1, 1, 0.45);

  for (const bx of bayCenters) {
    const bGroup = new THREE.Group();
    bGroup.position.set(sx(bx), baseH + seatH + 0.175, zBack + 0.245);
    bGroup.rotation.x = -0.17;

    const backCushion = new THREE.Mesh(backGeo, fabricMat);
    backCushion.castShadow = true;
    backCushion.receiveShadow = true;
    bGroup.add(backCushion);

    if (config.sofaBackStyle === "tufted") {
      const btnCoords: Array<[number, number]> = [
        [-0.145, 0.036],
        [0.145, 0.036],
        [-0.145, -0.044],
        [0.145, -0.044],
      ];
      for (const [ux, uy] of btnCoords) {
        const btn = new THREE.Mesh(tuftButtonGeo, metalMat);
        btn.position.set(ux, uy, backCushionD * 0.5 - 0.01);
        bGroup.add(btn);
      }
    }

    root.add(bGroup);
  }

  // ------------------------------------------------------------------
  // 5. EXTRAS: EMBROIDERED PILLOWS, COURTYARD COFFEE TABLE & SILK RUG
  // ------------------------------------------------------------------
  if (config.showExtras) {
    const pillowTex = getNeoChinesePillowTexture(
      isDynasty ? "horizontal-sash" : "vertical-band",
      isDynasty ? "#D6CCC0" : "#E8E1D5"
    );
    const pillowMat = new THREE.MeshPhysicalMaterial({
      map: pillowTex,
      roughness: 0.72,
      metalness: 0.04,
      sheen: 0.55,
      sheenColor: new THREE.Color("#F6EFE2"),
    });
    const pillowGeo = createEmbroideredPillowGeometry(0.36, 0.35, 0.125);

    bayCenters.forEach((bx, idx) => {
      const p = new THREE.Mesh(pillowGeo, pillowMat);
      p.position.set(
        sx(bx + (idx === 0 ? 0.03 : idx === bayCount - 1 && isUShape ? -0.03 : 0)),
        baseH + seatH + 0.165,
        zBack + 0.425 + (isChaiseBay(idx) ? 0.04 : 0)
      );
      p.rotation.set(
        -0.22,
        (idx % 2 === 0 ? 0.08 : -0.07) * mirrorX,
        (idx === 0 ? 0.04 : -0.02) * mirrorX
      );
      p.castShadow = true;
      p.receiveShadow = true;
      root.add(p);
    });

    // Matching solid-walnut coffee table for Imperial Fluted & Emperor U-Shape
    if (isFlutedCrown) {
      if (isUShape) {
        const innerCourtyardW = Math.max(0.55, (bayCount - 2) * bayWidth - 0.42);
        const tableW = Math.min(1.36, innerCourtyardW);
        const coffeeTable = buildMatchingCoffeeTable(
          tableW,
          woodMat,
          darkWoodMat,
          metalMat
        );
        coffeeTable.position.set(0, 0, 0.76);
        root.add(coffeeTable);
      } else {
        const pocketSpan = (bayCount - 1) * bayWidth;
        const tableW = Math.min(1.26, Math.max(0.84, pocketSpan - 0.65));
        const coffeeTable = buildMatchingCoffeeTable(
          tableW,
          woodMat,
          darkWoodMat,
          metalMat
        );
        const pocketCenterX = -innerHalfW + bayWidth + pocketSpan * 0.5;
        coffeeTable.position.set(sx(pocketCenterX), 0, 0.78);
        root.add(coffeeTable);
      }
    }

    const rugWidth = innerSpan + 1.35;
    const rugMat = new THREE.MeshStandardMaterial({
      map: getSilkInkRugTexture(),
      roughness: 0.9,
      metalness: 0.02,
    });
    const rug = new THREE.Mesh(
      new RoundedBoxGeometry(rugWidth, 0.01, 2.75, 2, 0.004),
      rugMat
    );
    rug.position.set(0, 0.005, 0.25);
    rug.receiveShadow = true;
    root.add(rug);
  }

  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(innerSpan + 1.2, 2.5),
    new THREE.MeshBasicMaterial({
      map: getSoftContactShadowTexture(),
      transparent: true,
      opacity: config.showExtras ? 0.42 : 0.62,
      depthWrite: false,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.set(0, config.showExtras ? 0.011 : 0.002, 0.12);
  root.add(contactShadow);

  return root;
}
