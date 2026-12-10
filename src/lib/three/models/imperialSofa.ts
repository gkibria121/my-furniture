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
  getNeoChinesePillowTexture,
  getSilkInkRugTexture,
} from "@/lib/three/models/neoChineseDetails";

/**
 * Softly crowned seat cushion geometry with subtle seam tuck.
 */
function createTailoredSeatGeo(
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
 * Sculpted vertical channel-tufted / ribbed back cushion geometry for Dynasty Ribbed variant.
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

    const nx = x / hw; // -1..1
    const ny = y / hh; // -1..1
    const nz = z / hd; // -1..1

    // Smooth pillowed top & side edge rounding
    const edgeRoundX = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(nx), 6)), 0.35);
    const edgeRoundY = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(ny), 4.5)), 0.42);
    const profileEnvelope = edgeRoundX * edgeRoundY;

    // Subtle lumbar taper (thicker near lower-middle, gently rolled at top crest)
    const lumbar = 1 + 0.14 * Math.sin((ny - 0.15) * Math.PI * 0.5) * -1;

    // Crisp vertical channel-tufted flutes across front face
    const u = (nx + 1) * 0.5; // 0..1 across cushion width
    const channelPhase = u * channels * Math.PI;
    const ribPuff = Math.pow(Math.abs(Math.sin(channelPhase)), 0.58);
    // Fade ribs gently into outer perimeter seams
    const seamFade = Math.min(1, Math.min(u, 1 - u) * 8) * Math.max(0, 1 - Math.pow(Math.abs(ny), 5));

    if (nz > 0) {
      const puffZ = (0.018 * ribPuff - 0.008 * (1 - ribPuff)) * seamFade;
      z = z * (0.45 + 0.55 * profileEnvelope) * lumbar + puffZ * Math.pow(nz, 0.7);
    } else {
      z = z * (0.65 + 0.35 * profileEnvelope);
    }

    // Softly round corners in X/Y slightly
    const cornerTuck = 1 - 0.025 * Math.pow(nx * ny, 2);
    x *= cornerTuck;
    y *= cornerTuck;

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Adds a thin crisp tailored piping loop around the upper perimeter of a seat cushion.
 */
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
 * Builds the matching solid-walnut Neo-Chinese coffee table seen in the top reference photo.
 */
function buildMatchingCoffeeTable(
  woodMat: THREE.Material,
  darkWoodMat: THREE.Material,
  brassMat: THREE.Material
): THREE.Group {
  const table = new THREE.Group();
  const w = 1.22;
  const d = 0.66;
  const h = 0.43;

  // Thick chamfered solid walnut tabletop
  const top = new THREE.Mesh(
    new RoundedBoxGeometry(w, 0.055, d, 5, 0.014),
    woodMat
  );
  top.position.set(0, h - 0.0275, 0);
  top.castShadow = true;
  top.receiveShadow = true;
  table.add(top);

  // Subtle brass inlay border under tabletop lip
  const brassBorder = new THREE.Mesh(
    new RoundedBoxGeometry(w - 0.03, 0.008, d - 0.03, 3, 0.003),
    brassMat
  );
  brassBorder.position.set(0, h - 0.058, 0);
  table.add(brassBorder);

  // Enclosed drawer chest box (right half) + open slatted lower gallery shelf (left half)
  const chestBox = new THREE.Mesh(
    new RoundedBoxGeometry(w * 0.52, 0.24, d - 0.09, 4, 0.01),
    woodMat
  );
  chestBox.position.set(w * 0.19, 0.21, 0);
  chestBox.castShadow = true;
  chestBox.receiveShadow = true;
  table.add(chestBox);

  // Drawer front faces with round brass medallion pulls on both sides
  for (const zSign of [-1, 1]) {
    const face = new THREE.Mesh(
      new RoundedBoxGeometry(w * 0.46, 0.19, 0.016, 3, 0.004),
      darkWoodMat
    );
    face.position.set(w * 0.19, 0.21, zSign * (d * 0.5 - 0.044));
    table.add(face);

    const med = createBrassMedallion(0.028, brassMat);
    med.position.set(w * 0.19, 0.21, zSign * (d * 0.5 - 0.033));
    if (zSign < 0) med.rotation.y = Math.PI;
    table.add(med);
  }

  // Open slatted lower shelf on left side
  const shelfBase = new THREE.Mesh(
    new RoundedBoxGeometry(w * 0.44, 0.024, d - 0.11, 3, 0.006),
    woodMat
  );
  shelfBase.position.set(-w * 0.24, 0.115, 0);
  shelfBase.castShadow = true;
  shelfBase.receiveShadow = true;
  table.add(shelfBase);

  for (let i = -5; i <= 5; i++) {
    const slat = new THREE.Mesh(
      new THREE.BoxGeometry(0.016, 0.012, d - 0.14),
      darkWoodMat
    );
    slat.position.set(-w * 0.24 + i * 0.038, 0.128, 0);
    table.add(slat);
  }

  // 4 solid corner legs with brushed-brass foot cuffs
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
        brassMat
      );
      cuff.position.set(sx * lx, 0.016, sz * lz);
      cuff.castShadow = true;
      table.add(cuff);
    }
  }

  // Tea tray + stoneware vase styling atop the coffee table
  const tray = new THREE.Mesh(
    new RoundedBoxGeometry(0.36, 0.018, 0.24, 3, 0.005),
    darkWoodMat
  );
  tray.position.set(0.08, h + 0.009, 0.02);
  tray.rotation.y = 0.08;
  tray.castShadow = true;
  tray.receiveShadow = true;
  table.add(tray);

  const vaseProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.042, 0),
    new THREE.Vector2(0.056, 0.05),
    new THREE.Vector2(0.048, 0.11),
    new THREE.Vector2(0.024, 0.15),
    new THREE.Vector2(0.029, 0.168),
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
  vessel.position.set(0.14, h + 0.018, -0.01);
  vessel.castShadow = true;
  table.add(vessel);

  // Two miniature ceramic teacups on the tray
  const cupGeo = new THREE.CylinderGeometry(0.024, 0.017, 0.038, 18);
  const cupMat = new THREE.MeshPhysicalMaterial({
    color: "#C49E72",
    roughness: 0.45,
    clearcoat: 0.25,
  });
  const cupPositions: Array<[number, number, number]> = [
    [0.01, h + 0.037, 0.05],
    [-0.04, h + 0.037, -0.01],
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
 * Builds both Neo-Chinese Luxury Solid-Wood L-Sectional Sofa variants:
 * - "imperial-fluted": Fluted LED backrest crest + full-length illuminated display waterfall arm + coffee table
 * - "dynasty-ribbed": Segmented LED backrest + vertical channel-tufted back cushions + stepped dual-tier waterfall arm
 */
export function buildImperialSectionalSofa(
  config: FurnitureConfig
): THREE.Group {
  const isFluted = config.variantId === "imperial-fluted";
  const spec = FURNITURE_CATALOG.sofa;
  const upholsterySwatch = getSwatchById(
    spec.primarySwatches,
    config.primaryFinishId
  );
  const woodSwatch = getSwatchById(
    spec.secondarySwatches,
    config.secondaryFinishId
  );

  // Orientation sign: chaiseSide === "left" -> mirrorX = +1 (chaise at -X)
  // chaiseSide === "right" -> mirrorX = -1 (chaise at +X)
  const mirrorX = config.chaiseSide === "left" ? 1 : -1;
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

  const brassMat = createBrassAccentMaterial();
  const ledMat = createWarmLedMaterial(config.ledAccentOn);

  // Shared Architectural Coordinates
  const zBack = -0.78;
  const zMainFront = 0.16;
  const zChaiseFront = 1.14;
  const bayWidth = 0.72; // 4 bays => 2.88m inner seating span
  const armWidth = 0.28;
  const innerHalfW = bayWidth * 2; // 1.44
  const armCenterAbsX = innerHalfW + armWidth * 0.5; // 1.58

  // ------------------------------------------------------------------
  // 1. ARCHITECTURAL SOLID-WOOD BACKREST CROWN & LED COVE
  // ------------------------------------------------------------------
  const backFrameZ = zBack + 0.065;
  const totalBackWidth = innerHalfW * 2 + 0.14;

  if (isFluted) {
    // Full-span solid walnut outer headboard casing
    const backBody = new THREE.Mesh(
      new RoundedBoxGeometry(totalBackWidth, 0.98, 0.13, 5, 0.025),
      woodMat
    );
    backBody.position.set(0, 0.49, backFrameZ);
    backBody.castShadow = true;
    backBody.receiveShadow = true;
    root.add(backBody);

    // Recessed dark backdrop behind the fluted top frieze
    const friezeWidth = totalBackWidth - 0.16;
    const recessBack = new THREE.Mesh(
      new THREE.BoxGeometry(friezeWidth, 0.175, 0.025),
      darkWoodMat
    );
    recessBack.position.set(0, 0.875, zBack + 0.118);
    root.add(recessBack);

    // 76 vertical fluted wooden slats across the entire backrest crest
    const slatCount = 76;
    const slatGeo = new THREE.CylinderGeometry(0.0085, 0.0085, 0.165, 8);
    for (let i = 0; i < slatCount; i++) {
      const t = i / (slatCount - 1);
      const xPos = -friezeWidth * 0.485 + t * friezeWidth * 0.97;
      // Leave crisp pocket in center for the ornate gold crest medallion
      if (Math.abs(xPos) < 0.125) continue;
      const slat = new THREE.Mesh(slatGeo, woodMat);
      slat.position.set(xPos, 0.875, zBack + 0.132);
      slat.castShadow = true;
      slat.receiveShadow = true;
      root.add(slat);
    }

    // Overhanging top canopy cornice lip
    const topCornice = new THREE.Mesh(
      new RoundedBoxGeometry(totalBackWidth + 0.02, 0.048, 0.155, 4, 0.015),
      woodMat
    );
    topCornice.position.set(0, 0.978, zBack + 0.075);
    topCornice.castShadow = true;
    root.add(topCornice);

    // Continuous warm glowing LED strip tucked directly under cornice illuminating the flutes!
    const backLed = new THREE.Mesh(
      new THREE.BoxGeometry(friezeWidth, 0.014, 0.016),
      ledMat
    );
    backLed.position.set(0, 0.952, zBack + 0.136);
    root.add(backLed);

    // Ornate golden Neo-Chinese crest medallion dead-center on the fluted frieze
    const crest = createCrestMedallion(0.24, 0.115, brassMat);
    crest.position.set(0, 0.88, zBack + 0.14);
    root.add(crest);
  } else {
    // Variant 2 (Dynasty Ribbed): 4 distinct modular rounded backrest panels with continuous recessed LED groove
    const lowerBack = new THREE.Mesh(
      new RoundedBoxGeometry(totalBackWidth, 0.74, 0.125, 4, 0.02),
      woodMat
    );
    lowerBack.position.set(0, 0.37, backFrameZ);
    lowerBack.castShadow = true;
    lowerBack.receiveShadow = true;
    root.add(lowerBack);

    const modCenters = [-1.08, -0.36, 0.36, 1.08];
    for (const cx of modCenters) {
      const cap = new THREE.Mesh(
        new RoundedBoxGeometry(bayWidth - 0.014, 0.22, 0.135, 5, 0.032),
        woodMat
      );
      cap.position.set(sx(cx), 0.85, backFrameZ + 0.005);
      cap.castShadow = true;
      cap.receiveShadow = true;
      root.add(cap);

      // Horizontal recessed warm LED light strip across each module
      const ledBar = new THREE.Mesh(
        new THREE.BoxGeometry(bayWidth - 0.04, 0.015, 0.014),
        ledMat
      );
      ledBar.position.set(sx(cx), 0.895, zBack + 0.134);
      root.add(ledBar);

      // Hairline brass accent line beneath the LED groove
      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(bayWidth - 0.036, 0.006, 0.008),
        brassMat
      );
      trim.position.set(sx(cx), 0.882, zBack + 0.136);
      root.add(trim);
    }
  }

  // Real warm amber local point lights along the backrest when LEDs are switched ON
  if (config.ledAccentOn) {
    for (const lx of [-0.95, 0.0, 0.95]) {
      const glow = new THREE.PointLight("#FFAA4A", 0.55, 1.45, 2);
      glow.position.set(sx(lx), 0.9, zBack + 0.2);
      root.add(glow);
    }
  }

  // ------------------------------------------------------------------
  // 2. SOLID-WOOD CABINET BASE & UNDER-SEAT STORAGE DRAWERS
  // ------------------------------------------------------------------
  const baseH = 0.295;

  // Main 3-bay sofa cabinet carcass (bays 1, 2, 3 => x in [-0.72, +1.44])
  const mainCabinetW = bayWidth * 3;
  const mainCabinetDepth = zMainFront - zBack - 0.06;
  const mainCarcass = new THREE.Mesh(
    new RoundedBoxGeometry(mainCabinetW, baseH, mainCabinetDepth, 3, 0.01),
    woodMat
  );
  mainCarcass.position.set(
    sx(0.36),
    baseH * 0.5 + 0.004,
    (zBack + 0.06 + zMainFront) * 0.5
  );
  mainCarcass.castShadow = true;
  mainCarcass.receiveShadow = true;
  root.add(mainCarcass);

  // Chaise full-length cabinet carcass (bay 0 => x in [-1.44, -0.72])
  const chaiseDepth = zChaiseFront - zBack - 0.06;
  const chaiseCarcass = new THREE.Mesh(
    new RoundedBoxGeometry(bayWidth, baseH, chaiseDepth, 3, 0.01),
    woodMat
  );
  chaiseCarcass.position.set(
    sx(-1.08),
    baseH * 0.5 + 0.004,
    (zBack + 0.06 + zChaiseFront) * 0.5
  );
  chaiseCarcass.castShadow = true;
  chaiseCarcass.receiveShadow = true;
  root.add(chaiseCarcass);

  // Front drawers on the 3 main sofa bays
  const mainBayCenters = [-0.36, 0.36, 1.08];
  for (const bx of mainBayCenters) {
    const drawerFront = new THREE.Mesh(
      new RoundedBoxGeometry(bayWidth - 0.036, 0.22, 0.022, 3, 0.006),
      woodMat
    );
    drawerFront.position.set(sx(bx), 0.155, zMainFront - 0.005);
    drawerFront.castShadow = true;
    drawerFront.receiveShadow = true;
    root.add(drawerFront);

    if (isFluted) {
      // Mitered inset picture-frame trim + brushed-brass drawer handle pull
      const insetPanel = new THREE.Mesh(
        new THREE.BoxGeometry(bayWidth - 0.11, 0.15, 0.008),
        darkWoodMat
      );
      insetPanel.position.set(sx(bx), 0.155, zMainFront + 0.004);
      root.add(insetPanel);

      const pull = createBrassDrawerPull(brassMat);
      pull.position.set(sx(bx), 0.155, zMainFront + 0.008);
      root.add(pull);
    } else {
      // Dynasty Ribbed: double crisp horizontal brushed-brass inlay strips across drawers!
      for (const gy of [0.245, 0.068]) {
        const strip = new THREE.Mesh(
          new THREE.BoxGeometry(bayWidth - 0.04, 0.011, 0.012),
          brassMat
        );
        strip.position.set(sx(bx), gy, zMainFront + 0.006);
        root.add(strip);
      }
    }
  }

  // Chaise front face cabinet panel at z = zChaiseFront
  const chaiseFrontPanel = new THREE.Mesh(
    new RoundedBoxGeometry(bayWidth - 0.035, 0.24, 0.022, 3, 0.006),
    woodMat
  );
  chaiseFrontPanel.position.set(sx(-1.08), 0.16, zChaiseFront - 0.005);
  chaiseFrontPanel.castShadow = true;
  chaiseFrontPanel.receiveShadow = true;
  root.add(chaiseFrontPanel);

  if (isFluted) {
    // Framed recess + ornate round brass medallion on chaise foot front!
    const chaiseInset = new THREE.Mesh(
      new THREE.BoxGeometry(bayWidth - 0.12, 0.165, 0.008),
      darkWoodMat
    );
    chaiseInset.position.set(sx(-1.08), 0.16, zChaiseFront + 0.004);
    root.add(chaiseInset);

    const footMedallion = createBrassMedallion(0.048, brassMat);
    footMedallion.position.set(sx(-1.08), 0.16, zChaiseFront + 0.011);
    root.add(footMedallion);
  } else {
    // Dynasty Ribbed: double horizontal gold inlay stripes across chaise front
    for (const gy of [0.255, 0.068]) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(bayWidth - 0.04, 0.012, 0.012),
        brassMat
      );
      strip.position.set(sx(-1.08), gy, zChaiseFront + 0.006);
      root.add(strip);
    }
  }

  // ------------------------------------------------------------------
  // 3. CHAISE-SIDE WATERFALL ARMREST CABINETRY (SIGNATURE FEATURE!)
  // ------------------------------------------------------------------
  const chaiseArmX = sx(-armCenterAbsX);
  const outerFaceSign = -mirrorX; // Points outward from the chaise armrest!

  if (isFluted) {
    // VARIANT 1: Full-length solid-wood waterfall sideboard spanning entire chaise flank
    const arch = createWaterfallArch({
      widthX: armWidth,
      zBack,
      zFront: zChaiseFront,
      yBottom: 0.0,
      yTop: 0.6,
      slabThickness: 0.068,
      outerCornerRadius: 0.14,
      woodMat,
      brassMat,
      brassStripeOffsetX: -outerFaceSign * 0.035,
      brassStripeWidth: 0.024,
      addBrassStripe: true,
    });
    arch.position.x = chaiseArmX;
    root.add(arch);

    // Inner backing wall of the chaise armrest (separating shelves from chaise cushion)
    const innerBackWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 0.53, zChaiseFront - zBack - 0.08),
      darkWoodMat
    );
    innerBackWall.position.set(
      chaiseArmX - outerFaceSign * (armWidth * 0.5 - 0.02),
      0.265,
      (zBack + zChaiseFront - 0.06) * 0.5
    );
    root.add(innerBackWall);

    // Horizontal middle shelf divider splitting upper illuminated cubbies & lower drawer bank
    const midShelf = new THREE.Mesh(
      new RoundedBoxGeometry(armWidth - 0.02, 0.028, zChaiseFront - zBack - 0.09, 2, 0.005),
      woodMat
    );
    midShelf.position.set(
      chaiseArmX,
      0.31,
      (zBack + zChaiseFront - 0.07) * 0.5
    );
    midShelf.castShadow = true;
    midShelf.receiveShadow = true;
    root.add(midShelf);

    // Floor plinth inside armrest cabinet
    const armPlinth = new THREE.Mesh(
      new THREE.BoxGeometry(armWidth - 0.025, 0.045, zChaiseFront - zBack - 0.09),
      darkWoodMat
    );
    armPlinth.position.set(
      chaiseArmX,
      0.0225,
      (zBack + zChaiseFront - 0.07) * 0.5
    );
    root.add(armPlinth);

    // Vertical cubby dividers creating 3 illuminated display shelves along the outer side
    const dividerZs = [-0.3, 0.25, 0.72];
    for (const dz of dividerZs) {
      const div = new THREE.Mesh(
        new THREE.BoxGeometry(armWidth - 0.024, 0.23, 0.024),
        woodMat
      );
      div.position.set(chaiseArmX, 0.425, dz);
      div.castShadow = true;
      div.receiveShadow = true;
      root.add(div);
    }

    // Glowing warm LED strip running inside the upper shelf ceiling along the whole chaise arm!
    const armLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.016, 0.012, zChaiseFront - zBack - 0.26),
      ledMat
    );
    armLed.position.set(
      chaiseArmX + outerFaceSign * (armWidth * 0.5 - 0.045),
      0.525,
      (zBack + zChaiseFront - 0.14) * 0.5
    );
    root.add(armLed);

    if (config.ledAccentOn) {
      for (const lz of [-0.45, 0.0, 0.52, 0.9]) {
        const shelfLight = new THREE.PointLight("#FFAE4E", 0.48, 0.95, 2);
        shelfLight.position.set(
          chaiseArmX + outerFaceSign * 0.06,
          0.46,
          lz
        );
        root.add(shelfLight);
      }
    }

    // Decor book stack & bud vases inside illuminated open display shelves
    const decor1 = createShelfDecorCluster(brassMat);
    decor1.position.set(chaiseArmX + outerFaceSign * 0.02, 0.324, 0.48);
    decor1.rotation.y = outerFaceSign > 0 ? Math.PI / 2 : -Math.PI / 2;
    root.add(decor1);

    const decor2 = createShelfDecorCluster(brassMat);
    decor2.position.set(chaiseArmX + outerFaceSign * 0.02, 0.324, -0.52);
    decor2.rotation.y = outerFaceSign > 0 ? Math.PI / 2 + 0.3 : -Math.PI / 2 - 0.3;
    decor2.scale.setScalar(0.88);
    root.add(decor2);

    // Lower outer cabinetry: 2 central medallion drawers flanked by fluted vertical slat grilles!
    const lowerDrawersZ = [-0.14, 0.36];
    for (const dz of lowerDrawersZ) {
      const sideDrawer = new THREE.Mesh(
        new RoundedBoxGeometry(0.024, 0.24, 0.47, 3, 0.005),
        woodMat
      );
      sideDrawer.position.set(
        chaiseArmX + outerFaceSign * (armWidth * 0.5 - 0.014),
        0.17,
        dz
      );
      sideDrawer.castShadow = true;
      sideDrawer.receiveShadow = true;
      root.add(sideDrawer);

      const med = createBrassMedallion(0.036, brassMat, darkWoodMat);
      med.position.set(
        chaiseArmX + outerFaceSign * (armWidth * 0.5 + 0.004),
        0.17,
        dz
      );
      med.rotation.y = outerFaceSign > 0 ? Math.PI / 2 : -Math.PI / 2;
      root.add(med);
    }

    // Fluted vertical slat panels at rear and front ends of the lower sideboard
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
        chaiseArmX + outerFaceSign * (armWidth * 0.5 - 0.026),
        0.17,
        (z0 + z1) * 0.5
      );
      root.add(backing);

      const count = 9;
      for (let i = 0; i < count; i++) {
        const zS = z0 + 0.02 + ((z1 - z0 - 0.04) * i) / (count - 1);
        const bar = new THREE.Mesh(
          new THREE.BoxGeometry(0.018, 0.235, 0.014),
          woodMat
        );
        bar.position.set(
          chaiseArmX + outerFaceSign * (armWidth * 0.5 - 0.012),
          0.17,
          zS
        );
        root.add(bar);
      }
    }
  } else {
    // VARIANT 2 (Dynasty Ribbed): Stepped Dual-Tier Illuminated Waterfall Armrest!
    // Tier A (Rear upper arch along sofa bay, y = 0..0.63, z = -0.78..+0.18)
    const upperArch = createWaterfallArch({
      widthX: armWidth + 0.04,
      zBack,
      zFront: zMainFront + 0.02,
      yBottom: 0.0,
      yTop: 0.63,
      slabThickness: 0.072,
      outerCornerRadius: 0.12,
      woodMat,
      brassMat,
      brassStripeOffsetX: outerFaceSign * (armWidth * 0.5 - 0.005),
      brassStripeWidth: 0.018,
      addBrassStripe: true,
    });
    upperArch.position.x = chaiseArmX;
    root.add(upperArch);

    // Glowing LED recessed shelf niche inside upper rear tier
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

    // Horizontally louvered slatted drawer front + large ornate brass medallion!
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

    // Horizontal gold accent line above louvered drawer
    const louverGoldLine = new THREE.Mesh(
      new THREE.BoxGeometry(0.012, 0.01, louverLen),
      brassMat
    );
    louverGoldLine.position.set(
      chaiseArmX + outerFaceSign * (armWidth * 0.5 + 0.018),
      0.326,
      louverZCenter
    );
    root.add(louverGoldLine);

    const tierAMedallion = createBrassMedallion(0.062, brassMat, darkWoodMat);
    tierAMedallion.position.set(
      chaiseArmX + outerFaceSign * (armWidth * 0.5 + 0.026),
      0.19,
      louverZCenter
    );
    tierAMedallion.rotation.y = outerFaceSign > 0 ? Math.PI / 2 : -Math.PI / 2;
    root.add(tierAMedallion);

    // Tier B (Stepped lower forward chaise console, y = 0..0.50, z = +0.16..+1.14)
    const lowerArch = createWaterfallArch({
      widthX: armWidth,
      zBack: zMainFront - 0.02,
      zFront: zChaiseFront,
      yBottom: 0.0,
      yTop: 0.5,
      slabThickness: 0.064,
      outerCornerRadius: 0.11,
      woodMat,
      brassMat,
      brassStripeOffsetX: outerFaceSign * (armWidth * 0.5 - 0.018),
      brassStripeWidth: 0.015,
      addBrassStripe: true,
    });
    lowerArch.position.x = chaiseArmX;
    root.add(lowerArch);

    // Lower stepped console recessed backlit shelf + dark walnut lower skirt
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
      brassMat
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
      const l1 = new THREE.PointLight("#FFAA4A", 0.52, 1.1, 2);
      l1.position.set(chaiseArmX + outerFaceSign * 0.06, 0.48, -0.32);
      const l2 = new THREE.PointLight("#FFAA4A", 0.55, 1.15, 2);
      l2.position.set(chaiseArmX + outerFaceSign * 0.06, 0.36, 0.62);
      root.add(l1, l2);
    }
  }

  // ------------------------------------------------------------------
  // 4. OPPOSITE STANDARD SIDE WATERFALL ARMREST
  // ------------------------------------------------------------------
  const stdArmX = sx(armCenterAbsX);
  const stdOuterSign = mirrorX;
  const stdArch = createWaterfallArch({
    widthX: armWidth,
    zBack,
    zFront: zMainFront,
    yBottom: 0.0,
    yTop: isFluted ? 0.6 : 0.62,
    slabThickness: 0.068,
    outerCornerRadius: 0.12,
    woodMat,
    brassMat,
    brassStripeOffsetX: -stdOuterSign * 0.03,
    brassStripeWidth: 0.02,
    addBrassStripe: true,
  });
  stdArch.position.x = stdArmX;
  root.add(stdArch);

  // Inner open glowing storage cubby inside the opposite armrest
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
    (isFluted ? 0.6 : 0.62) - 0.075,
    (zBack + zMainFront - 0.08) * 0.5
  );
  root.add(stdLed);

  // ------------------------------------------------------------------
  // 5. FOUR TAILORED SEAT CUSHIONS (1 CHAISE + 3 MAIN BAYS)
  // ------------------------------------------------------------------
  const seatH = 0.16;
  const seatY = baseH + seatH * 0.5 - 0.004;

  // Chaise long cushion
  const chaiseCushionDepth = zChaiseFront - (zBack + 0.15);
  const chaiseSeatGeo = createTailoredSeatGeo(
    bayWidth - 0.014,
    seatH,
    chaiseCushionDepth,
    0.028,
    0.014
  );
  const chaiseSeat = new THREE.Mesh(chaiseSeatGeo, fabricMat);
  chaiseSeat.position.set(
    sx(-1.08),
    seatY,
    (zBack + 0.15 + zChaiseFront) * 0.5
  );
  chaiseSeat.castShadow = true;
  chaiseSeat.receiveShadow = true;
  root.add(chaiseSeat);

  if (!isFluted) {
    const cPipe = createSeatPipingLoop(
      bayWidth - 0.02,
      chaiseCushionDepth - 0.01,
      seatY + seatH * 0.5 - 0.006,
      pipingMat
    );
    cPipe.position.set(sx(-1.08), 0, (zBack + 0.15 + zChaiseFront) * 0.5);
    root.add(cPipe);
  }

  // 3 Main sofa square seat cushions
  const mainSeatDepth = zMainFront - (zBack + 0.15);
  const mainSeatGeo = createTailoredSeatGeo(
    bayWidth - 0.014,
    seatH,
    mainSeatDepth,
    0.028,
    0.015
  );
  for (const bx of mainBayCenters) {
    const seat = new THREE.Mesh(mainSeatGeo, fabricMat);
    seat.position.set(sx(bx), seatY, (zBack + 0.15 + zMainFront) * 0.5);
    seat.castShadow = true;
    seat.receiveShadow = true;
    root.add(seat);

    if (!isFluted) {
      const pipe = createSeatPipingLoop(
        bayWidth - 0.02,
        mainSeatDepth - 0.01,
        seatY + seatH * 0.5 - 0.006,
        pipingMat
      );
      pipe.position.set(sx(bx), 0, (zBack + 0.15 + zMainFront) * 0.5);
      root.add(pipe);
    }
  }

  // ------------------------------------------------------------------
  // 6. FOUR BACK CUSHIONS (SMOOTH vs VERTICAL CHANNEL-TUFTED RIBBED)
  // ------------------------------------------------------------------
  const allBayCenters = [-1.08, -0.36, 0.36, 1.08];
  const backCushionW = bayWidth - 0.018;
  const backCushionH = isFluted ? 0.39 : 0.42;
  const backCushionD = 0.19;

  const backGeo = isFluted
    ? createTailoredSeatGeo(backCushionW, backCushionH, backCushionD, 0.052, 0.018)
    : createChannelRibbedBackGeo(backCushionW, backCushionH, backCushionD, 5);

  for (const bx of allBayCenters) {
    const backCushion = new THREE.Mesh(backGeo, fabricMat);
    backCushion.position.set(sx(bx), baseH + seatH + 0.175, zBack + 0.245);
    backCushion.rotation.x = -0.17;
    backCushion.castShadow = true;
    backCushion.receiveShadow = true;
    root.add(backCushion);
  }

  // ------------------------------------------------------------------
  // 7. EXTRAS: EMBROIDERED MEDALLION PILLOWS, COFFEE TABLE & SILK RUG
  // ------------------------------------------------------------------
  if (config.showExtras) {
    // 4 Bespoke Embroidered Neo-Chinese Medallion Throw Pillows (1 per bay!)
    const pillowTex = getNeoChinesePillowTexture(
      isFluted ? "vertical-band" : "horizontal-sash",
      isFluted ? "#E8E1D5" : "#D6CCC0"
    );
    const pillowMat = new THREE.MeshPhysicalMaterial({
      map: pillowTex,
      roughness: 0.72,
      metalness: 0.04,
      sheen: 0.55,
      sheenColor: new THREE.Color("#F6EFE2"),
    });
    const pillowGeo = createEmbroideredPillowGeometry(0.36, 0.35, 0.125);

    allBayCenters.forEach((bx, idx) => {
      const p = new THREE.Mesh(pillowGeo, pillowMat);
      p.position.set(
        sx(bx + (idx === 0 ? 0.04 : 0)),
        baseH + seatH + 0.165,
        zBack + 0.425 + (idx === 0 ? 0.05 : 0)
      );
      p.rotation.set(-0.22, (idx % 2 === 0 ? 0.08 : -0.07) * mirrorX, (idx === 0 ? 0.05 : -0.02) * mirrorX);
      p.castShadow = true;
      p.receiveShadow = true;
      root.add(p);
    });

    // Matching solid-walnut coffee table in the L-pocket for Variant 1 (top photo!)
    if (isFluted) {
      const coffeeTable = buildMatchingCoffeeTable(woodMat, darkWoodMat, brassMat);
      coffeeTable.position.set(sx(0.42), 0, 0.78);
      root.add(coffeeTable);
    }

    // Luxury marble-veined silk ink-wash rug grounding the entire suite
    const rugMat = new THREE.MeshStandardMaterial({
      map: getSilkInkRugTexture(),
      roughness: 0.9,
      metalness: 0.02,
    });
    const rug = new THREE.Mesh(
      new RoundedBoxGeometry(4.25, 0.01, 2.75, 2, 0.004),
      rugMat
    );
    rug.position.set(0, 0.005, 0.25);
    rug.receiveShadow = true;
    root.add(rug);
  }

  // Soft studio contact shadow underneath the L-sectional footprint
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(4.1, 2.5),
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
