import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { GlassCenterDesign } from "@/lib/furniture/catalog";
import { createTemperedGlassMaterials } from "@/lib/three/textures";
import { createBrassMedallion } from "@/lib/three/models/neoChineseDetails";

export interface GlassTabletopOptions {
  tableW: number;
  tableD: number;
  tableTopY: number;
  frameBottomY: number;
  glassKind: "clear-glass" | "smoked-glass";
  centerDesign: GlassCenterDesign;
  woodMat: THREE.Material;
  darkWoodMat: THREE.Material;
  metalMat: THREE.Material;
  ledMat?: THREE.Material;
  ledOn?: boolean;
  ledLightHex?: string;
}

/**
 * Builds a sleek 1.5 cm tinted perimeter bezel outlining the tempered glass edge thickness.
 */
function buildGlassEdgeBezel(
  w: number,
  d: number,
  glassH: number,
  centerY: number,
  edgeMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const rimThick = 0.015;
  // Front & back polished thick glass edges
  for (const zSign of [-1, 1]) {
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(w, glassH, rimThick),
      edgeMat
    );
    bar.position.set(0, centerY, zSign * (d * 0.5 - rimThick * 0.5));
    bar.renderOrder = 5;
    g.add(bar);
  }
  // Left & right polished thick glass edges
  for (const xSign of [-1, 1]) {
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(rimThick, glassH, d - rimThick * 2),
      edgeMat
    );
    bar.position.set(xSign * (w * 0.5 - rimThick * 0.5), centerY, 0);
    bar.renderOrder = 5;
    g.add(bar);
  }
  return g;
}

/**
 * Builds a flat-lying ornate carved rosette + geometric lattice panel inside the open center of the table.
 */
function buildMedallionLatticeDesign(
  spanW: number,
  spanD: number,
  baseY: number,
  woodMat: THREE.Material,
  darkWoodMat: THREE.Material,
  metalMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();

  // Outer carved solid-wood frame surrounding the center design gallery
  const railW = 0.044;
  const railH = 0.032;
  for (const zSign of [-1, 1]) {
    const rail = new THREE.Mesh(
      new RoundedBoxGeometry(spanW, railH, railW, 3, 0.006),
      woodMat
    );
    rail.position.set(0, baseY + railH * 0.5, zSign * (spanD * 0.5 - railW * 0.5));
    rail.castShadow = true;
    rail.receiveShadow = true;
    g.add(rail);
  }
  for (const xSign of [-1, 1]) {
    const rail = new THREE.Mesh(
      new RoundedBoxGeometry(railW, railH, spanD - railW * 1.6, 3, 0.006),
      woodMat
    );
    rail.position.set(xSign * (spanW * 0.5 - railW * 0.5), baseY + railH * 0.5, 0);
    rail.castShadow = true;
    rail.receiveShadow = true;
    g.add(rail);
  }

  // Thin dark recessed floor tray directly under the central artwork
  const trayFloor = new THREE.Mesh(
    new THREE.BoxGeometry(spanW - railW * 1.4, 0.012, spanD - railW * 1.4),
    darkWoodMat
  );
  trayFloor.position.set(0, baseY + 0.006, 0);
  trayFloor.receiveShadow = true;
  g.add(trayFloor);

  // Subtle brushed-metal inner bezel trim outlining the display box
  const bezelH = 0.007;
  for (const zSign of [-1, 1]) {
    const b = new THREE.Mesh(
      new THREE.BoxGeometry(spanW - railW * 1.8, bezelH, 0.009),
      metalMat
    );
    b.position.set(0, baseY + railH - 0.003, zSign * (spanD * 0.5 - railW));
    g.add(b);
  }
  for (const xSign of [-1, 1]) {
    const b = new THREE.Mesh(
      new THREE.BoxGeometry(0.009, bezelH, spanD - railW * 1.8),
      metalMat
    );
    b.position.set(xSign * (spanW * 0.5 - railW), baseY + railH - 0.003, 0);
    g.add(b);
  }

  // Central large 3D sculpted Neo-Chinese circular medallion lying face-up under glass!
  const centerR = Math.min(spanD * 0.36, 0.195);
  const rosetteBase = new THREE.Mesh(
    new THREE.CylinderGeometry(centerR + 0.022, centerR + 0.028, 0.016, 40),
    woodMat
  );
  rosetteBase.position.set(0, baseY + 0.018, 0);
  rosetteBase.castShadow = true;
  rosetteBase.receiveShadow = true;
  g.add(rosetteBase);

  const centerMed = createBrassMedallion(centerR, metalMat, darkWoodMat);
  centerMed.rotation.x = -Math.PI / 2;
  centerMed.position.set(0, baseY + 0.03, 0);
  g.add(centerMed);

  // Symmetrical Left & Right Neo-Chinese Geometric Fretwork Lattice Wings
  const wingInnerX = centerR + 0.065;
  const wingOuterX = spanW * 0.5 - railW - 0.03;
  const wingW = wingOuterX - wingInnerX;
  const wingD = spanD - railW * 2 - 0.055;

  if (wingW > 0.16) {
    const wingCenterAbsX = (wingInnerX + wingOuterX) * 0.5;
    for (const side of [-1, 1]) {
      const wx = side * wingCenterAbsX;

      // Carved outer diamond + rectangular fretwork bars
      const outerHBarGeo = new THREE.BoxGeometry(wingW, 0.018, 0.018);
      for (const zOff of [-wingD * 0.44, 0, wingD * 0.44]) {
        const bar = new THREE.Mesh(outerHBarGeo, woodMat);
        bar.position.set(wx, baseY + 0.02, zOff);
        bar.castShadow = true;
        g.add(bar);
      }

      // Vertical timber dividers inside wing
      const vBarGeo = new THREE.BoxGeometry(0.018, 0.018, wingD * 0.9);
      for (const xFrac of [-0.46, 0, 0.46]) {
        const vBar = new THREE.Mesh(vBarGeo, woodMat);
        vBar.position.set(wx + xFrac * wingW, baseY + 0.02, 0);
        vBar.castShadow = true;
        g.add(vBar);
      }

      // Brushed-gold diamond lattice & mini medallion centered inside each wing!
      const diagLen = Math.min(wingW, wingD) * 0.58;
      const diamond = new THREE.Mesh(
        new THREE.TorusGeometry(diagLen * 0.55, 0.0075, 8, 4),
        metalMat
      );
      diamond.rotation.x = Math.PI / 2;
      diamond.position.set(wx, baseY + 0.026, 0);
      g.add(diamond);

      const miniMed = createBrassMedallion(Math.min(0.052, diagLen * 0.25), metalMat);
      miniMed.rotation.x = -Math.PI / 2;
      miniMed.position.set(wx, baseY + 0.029, 0);
      g.add(miniMed);
    }
  }

  return g;
}

/**
 * Builds a sculptural 3D Carved Lotus / Floral Sunburst centerpiece lying flat beneath the glass.
 */
function buildCarvedFloralDesign(
  spanW: number,
  spanD: number,
  baseY: number,
  woodMat: THREE.Material,
  darkWoodMat: THREE.Material,
  metalMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();

  // Stepped stadium-shaped dark walnut base bed cradling the floral carving
  const bed = new THREE.Mesh(
    new RoundedBoxGeometry(spanW - 0.04, 0.018, spanD - 0.04, 4, 0.008),
    darkWoodMat
  );
  bed.position.set(0, baseY + 0.009, 0);
  bed.receiveShadow = true;
  g.add(bed);

  // Outer solid-timber carved molding border
  const rimH = 0.03;
  const rimW = 0.04;
  for (const zSign of [-1, 1]) {
    const r = new THREE.Mesh(
      new RoundedBoxGeometry(spanW, rimH, rimW, 3, 0.007),
      woodMat
    );
    r.position.set(0, baseY + rimH * 0.5, zSign * (spanD * 0.5 - rimW * 0.5));
    r.castShadow = true;
    g.add(r);
  }
  for (const xSign of [-1, 1]) {
    const r = new THREE.Mesh(
      new RoundedBoxGeometry(rimW, rimH, spanD - rimW * 1.4, 3, 0.007),
      woodMat
    );
    r.position.set(xSign * (spanW * 0.5 - rimW * 0.5), baseY + rimH * 0.5, 0);
    r.castShadow = true;
    g.add(r);
  }

  // Central 12-petal 3D sculpted timber Lotus Flower + Gold Sunburst Core
  const lotusRadius = Math.min(spanD * 0.38, 0.21);
  const outerPetalGeo = new THREE.SphereGeometry(lotusRadius * 0.52, 16, 12);
  outerPetalGeo.scale(0.36, 0.14, 1.0);

  const innerPetalGeo = new THREE.SphereGeometry(lotusRadius * 0.34, 14, 10);
  innerPetalGeo.scale(0.34, 0.15, 1.0);

  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const petal = new THREE.Mesh(outerPetalGeo, woodMat);
    petal.position.set(
      Math.sin(angle) * lotusRadius * 0.54,
      baseY + 0.024,
      Math.cos(angle) * lotusRadius * 0.54
    );
    petal.rotation.y = angle;
    petal.castShadow = true;
    petal.receiveShadow = true;
    g.add(petal);

    const innerAngle = angle + Math.PI / 12;
    const iPetal = new THREE.Mesh(innerPetalGeo, i % 2 === 0 ? metalMat : woodMat);
    iPetal.position.set(
      Math.sin(innerAngle) * lotusRadius * 0.32,
      baseY + 0.031,
      Math.cos(innerAngle) * lotusRadius * 0.32
    );
    iPetal.rotation.y = innerAngle;
    iPetal.castShadow = true;
    g.add(iPetal);
  }

  // Gleaming concentric brass flower center ring & sculpted jewel boss
  const coreRing = new THREE.Mesh(
    new THREE.TorusGeometry(lotusRadius * 0.22, 0.0085, 10, 32),
    metalMat
  );
  coreRing.rotation.x = Math.PI / 2;
  coreRing.position.set(0, baseY + 0.034, 0);
  g.add(coreRing);

  const jewel = new THREE.Mesh(
    new THREE.SphereGeometry(lotusRadius * 0.14, 18, 12),
    metalMat
  );
  jewel.scale.set(1, 0.35, 1);
  jewel.position.set(0, baseY + 0.035, 0);
  g.add(jewel);

  // Flanking symmetrical carved scroll vine ribs & elongated leaf medallions left & right
  const wingStart = lotusRadius + 0.06;
  const wingEnd = spanW * 0.5 - rimW - 0.04;
  if (wingEnd - wingStart > 0.14) {
    const midX = (wingStart + wingEnd) * 0.5;
    const wingLen = wingEnd - wingStart;
    for (const side of [-1, 1]) {
      // Sculpted central spine ribbon
      const spine = new THREE.Mesh(
        new RoundedBoxGeometry(wingLen, 0.012, 0.016, 2, 0.004),
        metalMat
      );
      spine.position.set(side * midX, baseY + 0.025, 0);
      g.add(spine);

      // Pair of carved arched wood scroll crescents hugging the spine
      for (const zSign of [-1, 1]) {
        const scrollPts = [
          new THREE.Vector3(side * wingStart, baseY + 0.024, zSign * 0.025),
          new THREE.Vector3(
            side * (wingStart + wingLen * 0.45),
            baseY + 0.026,
            zSign * (spanD * 0.28)
          ),
          new THREE.Vector3(side * wingEnd, baseY + 0.024, zSign * 0.04),
        ];
        const curve = new THREE.CatmullRomCurve3(scrollPts);
        const scroll = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 24, 0.012, 10, false),
          woodMat
        );
        scroll.castShadow = true;
        g.add(scroll);
      }

      // Sculpted accent leaf bud at outer tip
      const bud = new THREE.Mesh(innerPetalGeo, metalMat);
      bud.position.set(side * (wingEnd - 0.02), baseY + 0.028, 0);
      bud.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      g.add(bud);
    }
  }

  return g;
}

/**
 * Builds an architectural book-matched Fluted Wood Slat & Gold Inlay centerpiece gallery under glass.
 */
function buildFlutedGalleryDesign(
  spanW: number,
  spanD: number,
  baseY: number,
  woodMat: THREE.Material,
  darkWoodMat: THREE.Material,
  metalMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();

  const bed = new THREE.Mesh(
    new RoundedBoxGeometry(spanW, 0.016, spanD, 3, 0.006),
    darkWoodMat
  );
  bed.position.set(0, baseY + 0.008, 0);
  bed.receiveShadow = true;
  g.add(bed);

  // Outer perimeter metal inlay border
  const rimH = 0.028;
  const rimW = 0.036;
  for (const zSign of [-1, 1]) {
    const r = new THREE.Mesh(
      new RoundedBoxGeometry(spanW, rimH, rimW, 3, 0.006),
      woodMat
    );
    r.position.set(0, baseY + rimH * 0.5, zSign * (spanD * 0.5 - rimW * 0.5));
    r.castShadow = true;
    g.add(r);
  }
  for (const xSign of [-1, 1]) {
    const r = new THREE.Mesh(
      new RoundedBoxGeometry(rimW, rimH, spanD - rimW * 1.4, 3, 0.006),
      woodMat
    );
    r.position.set(xSign * (spanW * 0.5 - rimW * 0.5), baseY + rimH * 0.5, 0);
    r.castShadow = true;
    g.add(r);
  }

  // Book-matched horizontal & transverse fluted solid-wood ribs spanning the inner gallery
  const innerW = spanW - rimW * 2 - 0.03;
  const innerD = spanD - rimW * 2 - 0.03;
  const ribCount = Math.max(18, Math.round(innerW * 26));
  const ribGeo = new THREE.CylinderGeometry(0.011, 0.011, innerD, 10);
  ribGeo.rotateX(Math.PI / 2);

  for (let i = 0; i < ribCount; i++) {
    const t = i / (ribCount - 1);
    const rx = -innerW * 0.48 + t * innerW * 0.96;
    const rib = new THREE.Mesh(ribGeo, woodMat);
    rib.position.set(rx, baseY + 0.021, 0);
    rib.castShadow = true;
    rib.receiveShadow = true;
    g.add(rib);
  }

  // Double longitudinal brushed-gold inlay divider rails slicing cleanly across the wood flutes
  for (const zOff of [-innerD * 0.24, innerD * 0.24]) {
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(innerW + 0.01, 0.012, 0.014),
      metalMat
    );
    rail.position.set(0, baseY + 0.03, zOff);
    g.add(rail);
  }

  // Three aligned brushed-gold circular medallions nestled along the center axis
  const medOffsets = innerW > 0.95 ? [-innerW * 0.3, 0, innerW * 0.3] : [0];
  for (const mx of medOffsets) {
    const rad = mx === 0 ? Math.min(0.11, innerD * 0.26) : Math.min(0.072, innerD * 0.18);
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(rad + 0.012, rad + 0.015, 0.014, 32),
      darkWoodMat
    );
    disc.position.set(mx, baseY + 0.027, 0);
    g.add(disc);

    const med = createBrassMedallion(rad, metalMat);
    med.rotation.x = -Math.PI / 2;
    med.position.set(mx, baseY + 0.036, 0);
    g.add(med);
  }

  return g;
}

/**
 * Builds the complete Tempered Glass Tabletop + Open Solid-Wood Support Rim +
 * Sculpted Under-Glass Centerpiece Design Gallery + Brushed-Metal Standoffs.
 */
export function buildGlassTabletopAssembly(
  options: GlassTabletopOptions
): THREE.Group {
  const {
    tableW,
    tableD,
    tableTopY,
    frameBottomY,
    glassKind,
    centerDesign,
    woodMat,
    darkWoodMat,
    metalMat,
    ledMat,
    ledOn = false,
    ledLightHex = "#FFAA4A",
  } = options;

  const group = new THREE.Group();
  const glassH = 0.015;
  const standoffH = 0.007;
  const glassUndersideY = tableTopY - glassH;
  const frameTopY = glassUndersideY - standoffH;
  const frameH = Math.max(0.034, frameTopY - frameBottomY);
  const frameMidY = frameBottomY + frameH * 0.5;

  // ------------------------------------------------------------------
  // 1. Open Solid-Timber Perimeter Glass-Support Rim Frame
  // ------------------------------------------------------------------
  const borderWidth = Math.min(0.135, tableD * 0.125);
  const outerW = tableW - 0.04;
  const outerD = tableD - 0.04;

  // Front & back solid perimeter timber frame rails
  for (const zSign of [-1, 1]) {
    const rail = new THREE.Mesh(
      new RoundedBoxGeometry(outerW, frameH, borderWidth, 4, 0.01),
      woodMat
    );
    rail.position.set(0, frameMidY, zSign * (outerD * 0.5 - borderWidth * 0.5));
    rail.castShadow = true;
    rail.receiveShadow = true;
    group.add(rail);
  }

  // Left & right solid perimeter timber frame rails
  const sideRailLen = outerD - borderWidth * 2 + 0.01;
  for (const xSign of [-1, 1]) {
    const rail = new THREE.Mesh(
      new RoundedBoxGeometry(borderWidth, frameH, sideRailLen, 4, 0.01),
      woodMat
    );
    rail.position.set(xSign * (outerW * 0.5 - borderWidth * 0.5), frameMidY, 0);
    rail.castShadow = true;
    rail.receiveShadow = true;
    group.add(rail);
  }

  // Subtle brushed-metal glass standoff discs supporting the floating tempered glass sheet
  const puckGeo = new THREE.CylinderGeometry(0.022, 0.024, standoffH, 20);
  const puckXs = [-outerW * 0.42, 0, outerW * 0.42];
  const puckZs = [-outerD * 0.5 + borderWidth * 0.5, outerD * 0.5 - borderWidth * 0.5];
  for (const px of puckXs) {
    for (const pz of puckZs) {
      const puck = new THREE.Mesh(puckGeo, metalMat);
      puck.position.set(px, frameTopY + standoffH * 0.5, pz);
      group.add(puck);
    }
  }

  // ------------------------------------------------------------------
  // 2. Sculpted 3D Under-Glass Centerpiece Design Gallery
  // ------------------------------------------------------------------
  const openW = outerW - borderWidth * 2;
  const openD = outerD - borderWidth * 2;
  const galleryW = openW * 0.82;
  const galleryD = openD * 0.76;
  const galleryBaseY = frameBottomY + 0.002;

  // Structural tie bars suspending the central design showcase solidly to the outer timber rim
  for (const tx of [-galleryW * 0.34, galleryW * 0.34]) {
    const tie = new THREE.Mesh(
      new RoundedBoxGeometry(0.042, 0.024, openD + 0.02, 2, 0.005),
      darkWoodMat
    );
    tie.position.set(tx, galleryBaseY + 0.006, 0);
    tie.castShadow = true;
    group.add(tie);
  }
  const longTie = new THREE.Mesh(
    new RoundedBoxGeometry(openW + 0.02, 0.024, 0.044, 2, 0.005),
    darkWoodMat
  );
  longTie.position.set(0, galleryBaseY + 0.006, 0);
  longTie.castShadow = true;
  group.add(longTie);

  // Build selected sculpted 3D centerpiece design directly under the glass!
  const designGroup =
    centerDesign === "carved-floral"
      ? buildCarvedFloralDesign(
          galleryW,
          galleryD,
          galleryBaseY,
          woodMat,
          darkWoodMat,
          metalMat
        )
      : centerDesign === "fluted-gallery"
        ? buildFlutedGalleryDesign(
            galleryW,
            galleryD,
            galleryBaseY,
            woodMat,
            darkWoodMat,
            metalMat
          )
        : buildMedallionLatticeDesign(
            galleryW,
            galleryD,
            galleryBaseY,
            woodMat,
            darkWoodMat,
            metalMat
          );
  group.add(designGroup);

  // Optional warm LED gallery rim tucked around the inner timber frame illuminating the centerpiece!
  if (ledMat) {
    for (const zSign of [-1, 1]) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(openW - 0.03, 0.008, 0.008),
        ledMat
      );
      strip.position.set(0, frameTopY - 0.01, zSign * (openD * 0.5 - 0.004));
      group.add(strip);
    }
    if (ledOn) {
      const galleryLight = new THREE.PointLight(ledLightHex, 0.55, 1.45, 2);
      galleryLight.position.set(0, frameTopY + 0.01, 0);
      group.add(galleryLight);
    }
  }

  // ------------------------------------------------------------------
  // 3. Thick Beveled Tempered Glass Slab (1.6 cm thick, glossy studio reflection + polished edge)
  // ------------------------------------------------------------------
  const { paneMat, edgeMat, sheenMat } = createTemperedGlassMaterials(glassKind);
  const glassCenterY = tableTopY - glassH * 0.5;

  const glassPane = new THREE.Mesh(
    new RoundedBoxGeometry(tableW - 0.004, glassH, tableD - 0.004, 4, 0.005),
    paneMat
  );
  glassPane.position.set(0, glassCenterY, 0);
  glassPane.castShadow = false; // Let studio light pour onto the carved centerpiece below!
  glassPane.receiveShadow = true;
  glassPane.renderOrder = 4;
  group.add(glassPane);

  // Diagonal studio softbox sheen + bevel-cut reflection line on top surface of glass
  const sheenPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(tableW - 0.02, tableD - 0.02),
    sheenMat
  );
  sheenPlane.rotation.x = -Math.PI / 2;
  sheenPlane.position.set(0, tableTopY + 0.0008, 0);
  sheenPlane.renderOrder = 6;
  group.add(sheenPlane);

  // Gleaming thick emerald-aqua / bronze polished glass perimeter edges
  group.add(buildGlassEdgeBezel(tableW, tableD, glassH, glassCenterY, edgeMat));

  return group;
}
