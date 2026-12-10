import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  FURNITURE_CATALOG,
  SOFA_UPHOLSTERY_SWATCHES,
  getResolvedDimensionsCm,
  getSwatchById,
  isGlassFinishId,
  type ChairBackStyle,
  type FurnitureConfig,
  type TimberProfile,
} from "@/lib/furniture/catalog";
import { buildGlassTabletopAssembly } from "@/lib/three/models/glassTabletop";
import {
  createBrassAccentMaterial,
  createMaterialFromSwatch,
  getSoftContactShadowTexture,
} from "@/lib/three/textures";
import {
  createBrassMedallion,
  createCrestMedallion,
  createWarmLedMaterial,
  getLedToneColors,
} from "@/lib/three/models/neoChineseDetails";

interface TimberMetrics {
  slabUpperH: number;
  slabLowerH: number;
  pillarSize: number;
  apronH: number;
  apronThick: number;
  chairLegThick: number;
}

const TIMBER_METRICS: Record<TimberProfile, TimberMetrics> = {
  standard: {
    slabUpperH: 0.04,
    slabLowerH: 0.02,
    pillarSize: 0.12,
    apronH: 0.095,
    apronThick: 0.052,
    chairLegThick: 0.046,
  },
  heavy: {
    slabUpperH: 0.048,
    slabLowerH: 0.026,
    pillarSize: 0.142,
    apronH: 0.112,
    apronThick: 0.06,
    chairLegThick: 0.054,
  },
  massive: {
    slabUpperH: 0.058,
    slabLowerH: 0.032,
    pillarSize: 0.166,
    apronH: 0.128,
    apronThick: 0.072,
    chairLegThick: 0.062,
  },
};

function createPerimeterInlayLoop(
  width: number,
  depth: number,
  cornerRadius: number,
  y: number,
  tubeRadius: number,
  material: THREE.Material
): THREE.Mesh {
  const hw = width * 0.5 - cornerRadius;
  const hd = depth * 0.5 - cornerRadius;
  const pts: THREE.Vector3[] = [];
  const corners = [
    { cx: hw, cz: hd, s: 0, e: Math.PI * 0.5 },
    { cx: -hw, cz: hd, s: Math.PI * 0.5, e: Math.PI },
    { cx: -hw, cz: -hd, s: Math.PI, e: Math.PI * 1.5 },
    { cx: hw, cz: -hd, s: Math.PI * 1.5, e: Math.PI * 2 },
  ];
  for (const c of corners) {
    for (let i = 0; i <= 5; i++) {
      const a = c.s + ((c.e - c.s) * i) / 5;
      pts.push(
        new THREE.Vector3(
          c.cx + Math.cos(a) * cornerRadius,
          y,
          c.cz + Math.sin(a) * cornerRadius
        )
      );
    }
  }
  const curve = new THREE.CatmullRomCurve3(pts, true);
  const geo = new THREE.TubeGeometry(curve, 96, tubeRadius, 8, true);
  geo.translate(0, -y, 0);
  geo.scale(1, 0.35, 1);
  geo.translate(0, y, 0);
  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Massive solid-timber square corner pillar leg with stepped plinth, flutes, and metal collars.
 */
function buildMassivePillarLeg(
  pillarSize: number,
  woodMat: THREE.Material,
  darkWoodMat: THREE.Material,
  metalMat: THREE.Material,
  legTopY: number,
  apronBottomY: number
): THREE.Group {
  const leg = new THREE.Group();
  const plinthH = 0.048;
  const shaftH = legTopY - plinthH;
  const shaftMidY = plinthH + shaftH * 0.5;

  const footPlinth = new THREE.Mesh(
    new RoundedBoxGeometry(pillarSize + 0.036, plinthH, pillarSize + 0.036, 4, 0.01),
    darkWoodMat
  );
  footPlinth.position.y = plinthH * 0.5;
  footPlinth.castShadow = true;
  footPlinth.receiveShadow = true;
  leg.add(footPlinth);

  const lowerCollar = new THREE.Mesh(
    new RoundedBoxGeometry(pillarSize + 0.016, 0.018, pillarSize + 0.016, 3, 0.005),
    metalMat
  );
  lowerCollar.position.y = plinthH + 0.009;
  lowerCollar.castShadow = true;
  leg.add(lowerCollar);

  const shaft = new THREE.Mesh(
    new RoundedBoxGeometry(pillarSize, shaftH, pillarSize, 4, 0.014),
    woodMat
  );
  shaft.position.y = shaftMidY;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  leg.add(shaft);

  const upperCollarY = apronBottomY - 0.012;
  const upperCollar = new THREE.Mesh(
    new RoundedBoxGeometry(pillarSize + 0.012, 0.014, pillarSize + 0.012, 3, 0.004),
    metalMat
  );
  upperCollar.position.y = upperCollarY;
  upperCollar.castShadow = true;
  leg.add(upperCollar);

  const recessBottom = plinthH + 0.045;
  const recessTop = upperCollarY - 0.035;
  const recessH = Math.max(0.24, recessTop - recessBottom);
  const recessY = (recessBottom + recessTop) * 0.5;
  const recessW = pillarSize * 0.62;
  const fluteGeo = new THREE.CylinderGeometry(0.0068, 0.0068, recessH - 0.02, 8);
  const faceAngles = [0, Math.PI / 2, Math.PI, -Math.PI / 2];

  for (const angle of faceAngles) {
    const faceGroup = new THREE.Group();
    faceGroup.rotation.y = angle;

    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(recessW, recessH, 0.008),
      darkWoodMat
    );
    panel.position.set(0, recessY, pillarSize * 0.5 - 0.001);
    faceGroup.add(panel);

    const step = recessW / 5.4;
    for (let i = -2; i <= 2; i++) {
      const flute = new THREE.Mesh(fluteGeo, woodMat);
      flute.position.set(i * step, recessY, pillarSize * 0.5 + 0.003);
      flute.castShadow = true;
      faceGroup.add(flute);
    }

    for (const by of [recessY + recessH * 0.5, recessY - recessH * 0.5]) {
      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(recessW + 0.006, 0.008, 0.01),
        metalMat
      );
      trim.position.set(0, by, pillarSize * 0.5 + 0.002);
      faceGroup.add(trim);
    }

    leg.add(faceGroup);
  }

  return leg;
}

/**
 * Builds one monumental Twin-Column Sculpted Architectural Pier for the Sovereign Arch-Leg Dining Table.
 */
function buildSovereignTwinPier(
  metrics: TimberMetrics,
  tableDepth: number,
  legTopY: number,
  woodMat: THREE.Material,
  darkWoodMat: THREE.Material,
  metalMat: THREE.Material
): THREE.Group {
  const pier = new THREE.Group();
  const pierZSpan = tableDepth * 0.68;
  const colThickX = metrics.pillarSize * 1.1;
  const colThickZ = metrics.pillarSize * 0.95;
  const plinthH = 0.056;

  // Heavy grounded stepped base plinth spanning the pier footprint
  const basePlinth = new THREE.Mesh(
    new RoundedBoxGeometry(colThickX + 0.075, plinthH, pierZSpan + 0.08, 4, 0.014),
    darkWoodMat
  );
  basePlinth.position.y = plinthH * 0.5;
  basePlinth.castShadow = true;
  basePlinth.receiveShadow = true;
  pier.add(basePlinth);

  const baseMetalTrim = new THREE.Mesh(
    new RoundedBoxGeometry(colThickX + 0.045, 0.016, pierZSpan + 0.05, 3, 0.006),
    metalMat
  );
  baseMetalTrim.position.y = plinthH + 0.008;
  pier.add(baseMetalTrim);

  // Upper heavy capital beam under tabletop
  const capH = 0.068;
  const capBeam = new THREE.Mesh(
    new RoundedBoxGeometry(colThickX + 0.06, capH, pierZSpan + 0.04, 4, 0.012),
    woodMat
  );
  capBeam.position.y = legTopY - capH * 0.5;
  capBeam.castShadow = true;
  capBeam.receiveShadow = true;
  pier.add(capBeam);

  // Twin massive vertical columns at front and back of the pier
  const colH = legTopY - plinthH - capH + 0.01;
  const colMidY = plinthH + colH * 0.5;
  const colOffsetZ = pierZSpan * 0.5 - colThickZ * 0.5;

  for (const zSign of [-1, 1]) {
    const col = new THREE.Mesh(
      new RoundedBoxGeometry(colThickX, colH, colThickZ, 4, 0.016),
      woodMat
    );
    col.position.set(0, colMidY, zSign * colOffsetZ);
    col.castShadow = true;
    col.receiveShadow = true;
    pier.add(col);

    // Continuous vertical metallic inlay stripe down the front/back outer edge of each column
    const vStripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.022, colH - 0.03, 0.012),
      metalMat
    );
    vStripe.position.set(0, colMidY, zSign * (colOffsetZ + colThickZ * 0.5 + 0.001));
    pier.add(vStripe);
  }

  // Central recessed fluted wood gallery slab uniting the twin columns
  const webSpanZ = Math.max(0.18, pierZSpan - colThickZ * 2 + 0.02);
  const webCore = new THREE.Mesh(
    new RoundedBoxGeometry(colThickX * 0.52, colH - 0.04, webSpanZ, 3, 0.008),
    darkWoodMat
  );
  webCore.position.set(0, colMidY, 0);
  webCore.castShadow = true;
  webCore.receiveShadow = true;
  pier.add(webCore);

  // Vertical wooden flutes & brass medallion on both +X and -X faces of the central web
  const fluteCount = 9;
  const fluteGeo = new THREE.CylinderGeometry(0.008, 0.008, colH - 0.08, 8);
  for (const xSign of [-1, 1]) {
    for (let i = 0; i < fluteCount; i++) {
      const t = i / (fluteCount - 1);
      const fz = -webSpanZ * 0.42 + t * webSpanZ * 0.84;
      const fl = new THREE.Mesh(fluteGeo, woodMat);
      fl.position.set(xSign * (colThickX * 0.26 + 0.003), colMidY, fz);
      fl.castShadow = true;
      pier.add(fl);
    }

    const med = createBrassMedallion(0.06, metalMat, darkWoodMat);
    med.position.set(xSign * (colThickX * 0.26 + 0.012), colMidY, 0);
    med.rotation.y = xSign > 0 ? Math.PI / 2 : -Math.PI / 2;
    pier.add(med);
  }

  return pier;
}

/**
 * Arched solid-timber crown top rail for heavy dining chairs.
 */
function buildChairArchedCrown(
  width: number,
  thickness: number,
  woodMat: THREE.Material,
  darkWoodMat: THREE.Material,
  metalMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const hw = width * 0.5;
  const baseH = 0.095;
  const archRise = 0.042;

  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(hw, baseH);
  shape.quadraticCurveTo(0, baseH + archRise * 2, -hw, baseH);
  shape.closePath();

  const crownGeo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.007,
    bevelSize: 0.006,
    bevelSegments: 3,
    curveSegments: 22,
  });
  crownGeo.translate(0, 0, -thickness * 0.5);

  const pos = crownGeo.attributes.position;
  const uv = crownGeo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) + hw) * 1.6, pos.getY(i) * 2.2);
  }
  uv.needsUpdate = true;
  crownGeo.computeVertexNormals();

  const crownMesh = new THREE.Mesh(crownGeo, woodMat);
  crownMesh.castShadow = true;
  crownMesh.receiveShadow = true;
  g.add(crownMesh);

  const bandW = width - 0.055;
  const bandH = 0.05;
  const bandY = 0.048;
  for (const zSign of [-1, 1]) {
    const recess = new THREE.Mesh(
      new THREE.BoxGeometry(bandW, bandH, 0.008),
      darkWoodMat
    );
    recess.position.set(0, bandY, zSign * (thickness * 0.5 + 0.004));
    g.add(recess);

    const fluteGeo = new THREE.CylinderGeometry(0.0055, 0.0055, bandH - 0.008, 8);
    for (let i = -6; i <= 6; i++) {
      const fl = new THREE.Mesh(fluteGeo, woodMat);
      fl.position.set(i * 0.025, bandY, zSign * (thickness * 0.5 + 0.007));
      g.add(fl);
    }

    const goldStrip = new THREE.Mesh(
      new THREE.BoxGeometry(bandW + 0.01, 0.008, 0.009),
      metalMat
    );
    goldStrip.position.set(0, 0.016, zSign * (thickness * 0.5 + 0.006));
    g.add(goldStrip);
  }

  return g;
}

/**
 * Heavy solid-timber high-back dining chair with 3 selectable backrest styles
 * ("medallion-slat" | "fluted-solid" | "upholstered-pad") and dynamic timber thickness.
 */
function buildHeavySolidDiningChair(options: {
  legThick: number;
  backStyle: ChairBackStyle;
  woodMat: THREE.Material;
  darkWoodMat: THREE.Material;
  seatMat: THREE.Material;
  pipingMat: THREE.Material;
  metalMat: THREE.Material;
}): THREE.Group {
  const {
    legThick,
    backStyle,
    woodMat,
    darkWoodMat,
    seatMat,
    pipingMat,
    metalMat,
  } = options;

  const chair = new THREE.Group();
  const halfX = 0.228;
  const frontZ = -0.22;
  const rearZ = 0.215;
  const seatDeckY = 0.425;

  // Front & rear lower square legs with brushed-metal cuffs
  for (const sx of [-1, 1]) {
    const fLeg = new THREE.Mesh(
      new RoundedBoxGeometry(legThick, seatDeckY - 0.026, legThick, 3, 0.008),
      woodMat
    );
    fLeg.position.set(sx * halfX, (seatDeckY - 0.026) * 0.5 + 0.026, frontZ);
    fLeg.castShadow = true;
    fLeg.receiveShadow = true;
    chair.add(fLeg);

    const fCuff = new THREE.Mesh(
      new RoundedBoxGeometry(legThick + 0.004, 0.03, legThick + 0.004, 3, 0.008),
      metalMat
    );
    fCuff.position.set(sx * halfX, 0.015, frontZ);
    fCuff.castShadow = true;
    chair.add(fCuff);

    const rLegLower = new THREE.Mesh(
      new RoundedBoxGeometry(legThick, seatDeckY - 0.026, legThick, 3, 0.008),
      woodMat
    );
    rLegLower.position.set(sx * halfX, (seatDeckY - 0.026) * 0.5 + 0.026, rearZ);
    rLegLower.castShadow = true;
    rLegLower.receiveShadow = true;
    chair.add(rLegLower);

    const rCuff = new THREE.Mesh(
      new RoundedBoxGeometry(legThick + 0.004, 0.03, legThick + 0.004, 3, 0.008),
      metalMat
    );
    rCuff.position.set(sx * halfX, 0.015, rearZ);
    rCuff.castShadow = true;
    chair.add(rCuff);
  }

  // Heavy box seat apron & lower H-stretchers
  const apronH = 0.072;
  const apronY = seatDeckY - apronH * 0.5 - 0.01;
  for (const az of [frontZ, rearZ]) {
    const rail = new THREE.Mesh(
      new RoundedBoxGeometry(halfX * 2 - legThick + 0.01, apronH, 0.036, 3, 0.006),
      woodMat
    );
    rail.position.set(0, apronY, az);
    rail.castShadow = true;
    rail.receiveShadow = true;
    chair.add(rail);
  }
  for (const sx of [-1, 1]) {
    const sRail = new THREE.Mesh(
      new RoundedBoxGeometry(0.036, apronH, rearZ - frontZ - legThick + 0.01, 3, 0.006),
      woodMat
    );
    sRail.position.set(sx * halfX, apronY, (frontZ + rearZ) * 0.5);
    sRail.castShadow = true;
    sRail.receiveShadow = true;
    chair.add(sRail);

    const sideStr = new THREE.Mesh(
      new RoundedBoxGeometry(0.034, 0.038, rearZ - frontZ - 0.02, 2, 0.006),
      darkWoodMat
    );
    sideStr.position.set(sx * halfX, 0.145, (frontZ + rearZ) * 0.5);
    sideStr.castShadow = true;
    chair.add(sideStr);
  }

  const apronGold = new THREE.Mesh(
    new THREE.BoxGeometry(halfX * 2 - legThick - 0.01, 0.008, 0.008),
    metalMat
  );
  apronGold.position.set(0, apronY, frontZ - 0.018);
  chair.add(apronGold);

  const crossStr = new THREE.Mesh(
    new RoundedBoxGeometry(halfX * 2 - 0.02, 0.036, 0.034, 2, 0.006),
    darkWoodMat
  );
  crossStr.position.set(0, 0.145, 0.02);
  crossStr.castShadow = true;
  chair.add(crossStr);

  // Thick solid-wood seat slab + plush upholstered sofa-matched cushion
  const seatSlab = new THREE.Mesh(
    new RoundedBoxGeometry(0.51, 0.04, 0.49, 4, 0.01),
    woodMat
  );
  seatSlab.position.set(0, seatDeckY, -0.004);
  seatSlab.castShadow = true;
  seatSlab.receiveShadow = true;
  chair.add(seatSlab);

  const cushion = new THREE.Mesh(
    new RoundedBoxGeometry(0.455, 0.056, 0.425, 6, 0.022),
    seatMat
  );
  cushion.position.set(0, seatDeckY + 0.044, -0.015);
  cushion.castShadow = true;
  cushion.receiveShadow = true;
  chair.add(cushion);

  const pipeLoop = createPerimeterInlayLoop(
    0.435,
    0.405,
    0.03,
    seatDeckY + 0.068,
    0.004,
    pipingMat
  );
  pipeLoop.position.z = -0.015;
  chair.add(pipeLoop);

  // Tall Heavy Solid-Timber Backrest (y = seatDeckY .. +0.61m)
  const backGroup = new THREE.Group();
  backGroup.position.set(0, seatDeckY, rearZ);
  backGroup.rotation.x = 0.085;

  const stileH = 0.61;
  for (const sx of [-1, 1]) {
    const stile = new THREE.Mesh(
      new RoundedBoxGeometry(legThick + 0.002, stileH, legThick, 4, 0.009),
      woodMat
    );
    stile.position.set(sx * halfX, stileH * 0.5, 0);
    stile.castShadow = true;
    stile.receiveShadow = true;
    backGroup.add(stile);

    const capTrim = new THREE.Mesh(
      new RoundedBoxGeometry(legThick - 0.008, 0.008, legThick - 0.008, 2, 0.002),
      metalMat
    );
    capTrim.position.set(sx * halfX, stileH + 0.002, 0);
    backGroup.add(capTrim);
  }

  const innerSpan = halfX * 2 - legThick;
  const lowerBackRail = new THREE.Mesh(
    new RoundedBoxGeometry(innerSpan + 0.015, 0.052, 0.04, 3, 0.007),
    woodMat
  );
  lowerBackRail.position.set(0, 0.095, 0);
  lowerBackRail.castShadow = true;
  lowerBackRail.receiveShadow = true;
  backGroup.add(lowerBackRail);

  const crown = buildChairArchedCrown(
    innerSpan + 0.016,
    Math.max(0.042, legThick * 0.8),
    woodMat,
    darkWoodMat,
    metalMat
  );
  crown.position.set(0, 0.468, 0);
  backGroup.add(crown);

  const centerPanelH = 0.35;
  const centerPanelY = 0.295;

  if (backStyle === "medallion-slat") {
    const centerPanel = new THREE.Mesh(
      new RoundedBoxGeometry(0.148, centerPanelH, 0.032, 3, 0.007),
      woodMat
    );
    centerPanel.position.set(0, centerPanelY, 0);
    centerPanel.castShadow = true;
    centerPanel.receiveShadow = true;
    backGroup.add(centerPanel);

    for (const zSign of [-1, 1]) {
      const inset = new THREE.Mesh(
        new THREE.BoxGeometry(0.106, centerPanelH - 0.05, 0.008),
        darkWoodMat
      );
      inset.position.set(0, centerPanelY, zSign * 0.015);
      backGroup.add(inset);

      const med = createBrassMedallion(0.042, metalMat);
      med.position.set(0, centerPanelY, zSign * 0.022);
      if (zSign < 0) med.rotation.y = Math.PI;
      backGroup.add(med);
    }

    for (const side of [-1, 1]) {
      for (const offset of [0.112, 0.162]) {
        const slat = new THREE.Mesh(
          new RoundedBoxGeometry(0.028, centerPanelH + 0.01, 0.026, 3, 0.006),
          woodMat
        );
        slat.position.set(side * offset, centerPanelY, 0);
        slat.castShadow = true;
        slat.receiveShadow = true;
        backGroup.add(slat);
      }
    }
  } else if (backStyle === "fluted-solid") {
    // Full solid recessed vertical fluted wood panel across the backrest!
    const coreSlab = new THREE.Mesh(
      new RoundedBoxGeometry(innerSpan + 0.006, centerPanelH, 0.026, 3, 0.005),
      darkWoodMat
    );
    coreSlab.position.set(0, centerPanelY, 0);
    coreSlab.castShadow = true;
    coreSlab.receiveShadow = true;
    backGroup.add(coreSlab);

    const fluteCount = 13;
    const fluteGeo = new THREE.CylinderGeometry(0.0085, 0.0085, centerPanelH - 0.018, 8);
    for (const zSign of [-1, 1]) {
      for (let i = 0; i < fluteCount; i++) {
        const t = i / (fluteCount - 1);
        const fx = -(innerSpan * 0.44) + t * (innerSpan * 0.88);
        const fl = new THREE.Mesh(fluteGeo, woodMat);
        fl.position.set(fx, centerPanelY, zSign * 0.014);
        fl.castShadow = true;
        backGroup.add(fl);
      }
      // Sleek horizontal metal divider accent across the flutes
      const midBar = new THREE.Mesh(
        new THREE.BoxGeometry(innerSpan - 0.01, 0.01, 0.012),
        metalMat
      );
      midBar.position.set(0, centerPanelY, zSign * 0.019);
      backGroup.add(midBar);
    }
  } else {
    // "upholstered-pad": Thick timber frame enclosing a plush vertical-ribbed upholstered backrest pad!
    const backBoard = new THREE.Mesh(
      new RoundedBoxGeometry(innerSpan + 0.008, centerPanelH, 0.026, 3, 0.006),
      woodMat
    );
    backBoard.position.set(0, centerPanelY, 0.006);
    backBoard.castShadow = true;
    backBoard.receiveShadow = true;
    backGroup.add(backBoard);

    // Rear brushed-metal medallion accent visible from behind the chair!
    const rearMed = createBrassMedallion(0.044, metalMat, darkWoodMat);
    rearMed.position.set(0, centerPanelY, 0.022);
    backGroup.add(rearMed);

    // Front plush vertical-ribbed upholstered cushion pad matching seat & sofa!
    const padW = innerSpan - 0.024;
    const ribCount = 4;
    const ribW = padW / ribCount;
    for (let i = 0; i < ribCount; i++) {
      const rx = -padW * 0.5 + (i + 0.5) * ribW;
      const ribPad = new THREE.Mesh(
        new RoundedBoxGeometry(ribW - 0.004, centerPanelH - 0.018, 0.046, 5, 0.016),
        seatMat
      );
      ribPad.position.set(rx, centerPanelY, -0.018);
      ribPad.castShadow = true;
      ribPad.receiveShadow = true;
      backGroup.add(ribPad);
    }
  }

  chair.add(backGroup);
  return chair;
}

function buildOrientalTeaCenterpiece(
  tableTopY: number,
  darkWoodMat: THREE.Material,
  metalMat: THREE.Material
): THREE.Group {
  const group = new THREE.Group();

  const tray = new THREE.Mesh(
    new RoundedBoxGeometry(0.64, 0.022, 0.3, 3, 0.006),
    darkWoodMat
  );
  tray.position.set(0, tableTopY + 0.011, 0);
  tray.castShadow = true;
  tray.receiveShadow = true;
  group.add(tray);

  for (const sx of [-0.295, 0.295]) {
    const handle = new THREE.Mesh(
      new RoundedBoxGeometry(0.016, 0.016, 0.13, 2, 0.004),
      metalMat
    );
    handle.position.set(sx, tableTopY + 0.027, 0);
    group.add(handle);
  }

  const potMat = new THREE.MeshPhysicalMaterial({
    color: "#3A312B",
    roughness: 0.35,
    metalness: 0.12,
    clearcoat: 0.45,
  });
  const potBody = new THREE.Mesh(new THREE.SphereGeometry(0.066, 24, 18), potMat);
  potBody.scale.set(1, 0.78, 1);
  potBody.position.set(-0.13, tableTopY + 0.07, 0.01);
  potBody.castShadow = true;
  group.add(potBody);

  const potKnob = new THREE.Mesh(
    new THREE.SphereGeometry(0.012, 12, 10),
    metalMat
  );
  potKnob.position.set(-0.13, tableTopY + 0.128, 0.01);
  group.add(potKnob);

  const handleArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.07, 0.0045, 8, 24, Math.PI),
    metalMat
  );
  handleArc.position.set(-0.13, tableTopY + 0.098, 0.01);
  group.add(handleArc);

  const cupMat = new THREE.MeshPhysicalMaterial({
    color: "#E4DCCE",
    roughness: 0.32,
    clearcoat: 0.5,
  });
  const cupGeo = new THREE.CylinderGeometry(0.026, 0.018, 0.036, 20);
  const cupCoords: Array<[number, number]> = [
    [0.015, -0.055],
    [0.085, -0.04],
    [0.03, 0.05],
    [0.1, 0.042],
  ];
  for (const [cx, cz] of cupCoords) {
    const cup = new THREE.Mesh(cupGeo, cupMat);
    cup.position.set(cx, tableTopY + 0.04, cz);
    cup.castShadow = true;
    group.add(cup);
  }

  const vaseProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.048, 0),
    new THREE.Vector2(0.064, 0.075),
    new THREE.Vector2(0.058, 0.155),
    new THREE.Vector2(0.029, 0.225),
    new THREE.Vector2(0.035, 0.258),
  ];
  const vase = new THREE.Mesh(
    new THREE.LatheGeometry(vaseProfile, 30),
    new THREE.MeshPhysicalMaterial({
      color: "#E7DFD2",
      roughness: 0.42,
      clearcoat: 0.35,
    })
  );
  vase.position.set(0.22, tableTopY + 0.022, -0.015);
  vase.castShadow = true;
  group.add(vase);

  const vaseCollar = new THREE.Mesh(
    new THREE.TorusGeometry(0.033, 0.0042, 10, 24),
    metalMat
  );
  vaseCollar.rotation.x = Math.PI / 2;
  vaseCollar.position.set(0.22, tableTopY + 0.278, -0.015);
  group.add(vaseCollar);

  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.22, tableTopY + 0.2, -0.015),
    new THREE.Vector3(0.25, tableTopY + 0.33, 0.01),
    new THREE.Vector3(0.33, tableTopY + 0.43, 0.03),
    new THREE.Vector3(0.42, tableTopY + 0.47, 0.01),
  ]);
  const stem = new THREE.Mesh(
    new THREE.TubeGeometry(stemCurve, 22, 0.0034, 8, false),
    new THREE.MeshStandardMaterial({ color: "#4D3B2F", roughness: 0.85 })
  );
  stem.castShadow = true;
  group.add(stem);

  return group;
}

/**
 * Builds both heavy Neo-Chinese Solid-Timber Dining Table variants:
 * - "imperial-walnut-table": 4 massive corner fluted pillars + deep gold-inlaid apron beams
 * - "sovereign-arch-table": Dual colossal twin-column fluted slab piers + central bridge stretcher
 * Supports 4/6/8 seats, standard/heavy/massive timber bulk, 3 chair back styles,
 * sofa-matched chair upholstery, custom metal hardware, and LED tone.
 */
export function buildImperialDiningTable(config: FurnitureConfig): THREE.Group {
  const isTwinPier = config.variantId === "sovereign-arch-table";
  const spec = FURNITURE_CATALOG["dining-table"];
  const topSwatch = getSwatchById(spec.primarySwatches, config.primaryFinishId);
  const baseSwatch = getSwatchById(
    spec.secondarySwatches,
    config.secondaryFinishId
  );
  const chairSwatch = getSwatchById(
    SOFA_UPHOLSTERY_SWATCHES,
    config.chairCushionId
  );

  const metrics = TIMBER_METRICS[config.timberProfile];
  const dimsCm = getResolvedDimensionsCm("dining-table", config);
  const tableW = dimsCm.width / 100;
  const tableD = dimsCm.depth / 100;
  const tableTopY = dimsCm.height / 100;

  const root = new THREE.Group();
  root.name = `neo-chinese-dining-${config.variantId}`;

  const topMat = createMaterialFromSwatch(topSwatch, {
    withPlanks: topSwatch.textureKind.startsWith("wood"),
    repeat: [1, 1],
  });
  const baseMat = createMaterialFromSwatch(baseSwatch, {
    withPlanks: false,
    repeat: [1.3, 1.3],
  });
  const darkBaseMat = createMaterialFromSwatch(baseSwatch, {
    withPlanks: false,
    repeat: [1.2, 1.2],
  });
  darkBaseMat.color.multiplyScalar(0.72);

  const metalMat = createBrassAccentMaterial(config.metalFinishId);
  const ledMat = createWarmLedMaterial(config.ledAccentOn, config.ledTone);
  const { lightHex: ledLightHex } = getLedToneColors(config.ledTone);
  const isGlassTop = isGlassFinishId(config.primaryFinishId);

  const legTopY = tableTopY - metrics.slabUpperH - metrics.slabLowerH + 0.004;
  const apronY = legTopY - metrics.apronH * 0.5;
  const apronBottomY = legTopY - metrics.apronH;

  // ------------------------------------------------------------------
  // 1. Tabletop: Either Tempered Glass + Sculpted Under-Glass Center Design
  //    OR Thick Double-Stepped Solid-Timber / Stone Slab Top
  // ------------------------------------------------------------------
  if (isGlassTop) {
    const glassAssembly = buildGlassTabletopAssembly({
      tableW,
      tableD,
      tableTopY,
      frameBottomY: legTopY,
      glassKind:
        config.primaryFinishId === "smoked-glass"
          ? "smoked-glass"
          : "clear-glass",
      centerDesign: config.glassCenterDesign,
      woodMat: baseMat,
      darkWoodMat: darkBaseMat,
      metalMat,
      ledMat,
      ledOn: config.ledAccentOn,
      ledLightHex,
    });
    root.add(glassAssembly);
  } else {
    const upperSlab = new THREE.Mesh(
      new RoundedBoxGeometry(tableW, metrics.slabUpperH, tableD, 5, 0.015),
      topMat
    );
    upperSlab.position.set(0, tableTopY - metrics.slabUpperH * 0.5, 0);
    upperSlab.castShadow = true;
    upperSlab.receiveShadow = true;
    root.add(upperSlab);

    const lowerMoldingSlab = new THREE.Mesh(
      new RoundedBoxGeometry(
        tableW - 0.044,
        metrics.slabLowerH,
        tableD - 0.044,
        4,
        0.008
      ),
      darkBaseMat
    );
    lowerMoldingSlab.position.set(
      0,
      tableTopY - metrics.slabUpperH - metrics.slabLowerH * 0.5 + 0.002,
      0
    );
    lowerMoldingSlab.castShadow = true;
    lowerMoldingSlab.receiveShadow = true;
    root.add(lowerMoldingSlab);

    const surfaceGoldInlay = createPerimeterInlayLoop(
      tableW - 0.22,
      tableD - 0.22,
      0.045,
      tableTopY + 0.001,
      0.008,
      metalMat
    );
    root.add(surfaceGoldInlay);

    const edgeGoldBead = createPerimeterInlayLoop(
      tableW - 0.032,
      tableD - 0.032,
      0.028,
      tableTopY - metrics.slabUpperH,
      0.0055,
      metalMat
    );
    root.add(edgeGoldBead);
  }

  // ------------------------------------------------------------------
  // 2. ARCHITECTURAL UNDERSTRUCTURE (4 CORNER PILLARS vs SOVEREIGN TWIN PIERS)
  // ------------------------------------------------------------------
  if (!isTwinPier) {
    // Variant 1: 4 Massive Fluted Square Corner Pillar Legs + Deep Mortised Apron Beams
    const legInset = metrics.pillarSize * 0.5 + 0.055;
    const legX = tableW * 0.5 - legInset;
    const legZ = tableD * 0.5 - legInset;

    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const pillar = buildMassivePillarLeg(
          metrics.pillarSize,
          baseMat,
          darkBaseMat,
          metalMat,
          legTopY,
          apronBottomY
        );
        pillar.position.set(sx * legX, 0, sz * legZ);
        root.add(pillar);
      }
    }

    const longApronLen = legX * 2 - metrics.pillarSize * 0.85;
    const shortApronLen = legZ * 2 - metrics.pillarSize * 0.85;

    for (const zSign of [-1, 1]) {
      const beam = new THREE.Mesh(
        new RoundedBoxGeometry(longApronLen, metrics.apronH, metrics.apronThick, 3, 0.008),
        baseMat
      );
      beam.position.set(0, apronY, zSign * legZ);
      beam.castShadow = true;
      beam.receiveShadow = true;
      root.add(beam);

      for (const dy of [metrics.apronH * 0.32, -metrics.apronH * 0.32]) {
        const strip = new THREE.Mesh(
          new THREE.BoxGeometry(longApronLen - 0.06, 0.01, 0.008),
          metalMat
        );
        strip.position.set(
          0,
          apronY + dy,
          zSign * (legZ + metrics.apronThick * 0.5 + 0.002)
        );
        root.add(strip);
      }

      const plaque = new THREE.Mesh(
        new RoundedBoxGeometry(0.28, metrics.apronH * 0.52, 0.012, 2, 0.004),
        darkBaseMat
      );
      plaque.position.set(
        0,
        apronY,
        zSign * (legZ + metrics.apronThick * 0.5 + 0.002)
      );
      root.add(plaque);

      const crest = createCrestMedallion(0.22, 0.064, metalMat);
      crest.position.set(
        0,
        apronY,
        zSign * (legZ + metrics.apronThick * 0.5 + 0.01)
      );
      if (zSign < 0) crest.rotation.y = Math.PI;
      root.add(crest);
    }

    for (const xSign of [-1, 1]) {
      const endBeam = new THREE.Mesh(
        new RoundedBoxGeometry(metrics.apronThick, metrics.apronH, shortApronLen, 3, 0.008),
        baseMat
      );
      endBeam.position.set(xSign * legX, apronY, 0);
      endBeam.castShadow = true;
      endBeam.receiveShadow = true;
      root.add(endBeam);

      for (const dy of [metrics.apronH * 0.32, -metrics.apronH * 0.32]) {
        const strip = new THREE.Mesh(
          new THREE.BoxGeometry(0.008, 0.01, shortApronLen - 0.06),
          metalMat
        );
        strip.position.set(
          xSign * (legX + metrics.apronThick * 0.5 + 0.002),
          apronY + dy,
          0
        );
        root.add(strip);
      }

      const endMed = createBrassMedallion(0.032, metalMat, darkBaseMat);
      endMed.position.set(
        xSign * (legX + metrics.apronThick * 0.5 + 0.007),
        apronY,
        0
      );
      endMed.rotation.y = xSign > 0 ? Math.PI / 2 : -Math.PI / 2;
      root.add(endMed);
    }

    // Internal solid-wood cross-bearers & corner diagonal gussets
    const bearerCount = config.tableSeats === 8 ? 4 : 3;
    for (let i = 0; i < bearerCount; i++) {
      const t = (i + 1) / (bearerCount + 1);
      const bx = -legX + t * legX * 2;
      const crossBearer = new THREE.Mesh(
        new RoundedBoxGeometry(0.056, metrics.apronH * 0.65, shortApronLen + 0.02, 2, 0.006),
        darkBaseMat
      );
      crossBearer.position.set(bx, apronY + 0.014, 0);
      crossBearer.castShadow = true;
      root.add(crossBearer);
    }

    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const gusset = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, metrics.apronH * 0.68, 0.048),
          darkBaseMat
        );
        gusset.position.set(sx * (legX - 0.12), apronY + 0.012, sz * (legZ - 0.12));
        gusset.rotation.y = sx * sz > 0 ? Math.PI / 4 : -Math.PI / 4;
        root.add(gusset);
      }
    }

    const ledLoop = createPerimeterInlayLoop(
      longApronLen + 0.02,
      shortApronLen + 0.02,
      0.025,
      apronBottomY - 0.002,
      0.007,
      ledMat
    );
    root.add(ledLoop);
  } else {
    // Variant 2: Sovereign Twin-Pier Banquet Table
    const pierX = tableW * 0.295;
    for (const side of [-1, 1]) {
      const pier = buildSovereignTwinPier(
        metrics,
        tableD,
        legTopY,
        baseMat,
        darkBaseMat,
        metalMat
      );
      pier.position.x = side * pierX;
      root.add(pier);
    }

    // Heavy lower solid-timber architectural bridge beam uniting both piers
    const bridgeSpan = pierX * 2 - metrics.pillarSize * 0.8;
    const bridgeH = metrics.apronH * 0.72;
    const bridge = new THREE.Mesh(
      new RoundedBoxGeometry(bridgeSpan, bridgeH, 0.16, 4, 0.014),
      baseMat
    );
    bridge.position.set(0, 0.125, 0);
    bridge.castShadow = true;
    bridge.receiveShadow = true;
    root.add(bridge);

    for (const zSign of [-1, 1]) {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(bridgeSpan - 0.06, 0.014, 0.008),
        metalMat
      );
      bar.position.set(0, 0.125, zSign * 0.082);
      root.add(bar);

      const bMed = createCrestMedallion(0.22, 0.066, metalMat);
      bMed.position.set(0, 0.125, zSign * 0.088);
      if (zSign < 0) bMed.rotation.y = Math.PI;
      root.add(bMed);
    }

    // Recessed structural sub-apron under solid top (omitted when glass so center stays open!)
    if (!isGlassTop) {
      const subApron = new THREE.Mesh(
        new RoundedBoxGeometry(tableW - 0.34, metrics.apronH * 0.62, tableD - 0.34, 4, 0.01),
        darkBaseMat
      );
      subApron.position.set(0, legTopY - metrics.apronH * 0.31, 0);
      subApron.castShadow = true;
      root.add(subApron);
    }

    const ledLoop = createPerimeterInlayLoop(
      tableW - 0.32,
      tableD - 0.32,
      0.035,
      legTopY - metrics.apronH * 0.62 - 0.003,
      0.0075,
      ledMat
    );
    root.add(ledLoop);
  }

  if (config.ledAccentOn) {
    for (const lx of [-tableW * 0.27, tableW * 0.27]) {
      const underGlow = new THREE.PointLight(ledLightHex, 0.45, 1.35, 2);
      underGlow.position.set(lx, apronBottomY - 0.04, 0);
      root.add(underGlow);
    }
  }

  // ------------------------------------------------------------------
  // 3. Optional Extras: 4, 6, or 8 Heavy Sofa-Matched Chairs + Tea Set
  // ------------------------------------------------------------------
  if (config.showExtras) {
    const chairSeatMat = createMaterialFromSwatch(chairSwatch, {
      repeat: [2.4, 2.4],
    });
    const chairPipingMat = createMaterialFromSwatch(chairSwatch, {
      repeat: [1.5, 1.5],
      bumpScale: 0.003,
    });
    chairPipingMat.color.multiplyScalar(0.84);

    const sideZ = tableD * 0.5 + 0.165;
    const headX = tableW * 0.5 + 0.195;

    const chairPlacements: Array<{ x: number; z: number; rotY: number }> = [];
    if (config.tableSeats === 4) {
      chairPlacements.push(
        { x: -0.39, z: sideZ, rotY: 0.04 },
        { x: 0.39, z: sideZ, rotY: -0.04 },
        { x: -0.39, z: -sideZ, rotY: Math.PI - 0.04 },
        { x: 0.39, z: -sideZ, rotY: Math.PI + 0.04 }
      );
    } else if (config.tableSeats === 6) {
      chairPlacements.push(
        { x: -0.44, z: sideZ, rotY: 0.04 },
        { x: 0.44, z: sideZ - 0.01, rotY: -0.05 },
        { x: -0.44, z: -sideZ + 0.01, rotY: Math.PI - 0.04 },
        { x: 0.44, z: -sideZ, rotY: Math.PI + 0.05 },
        { x: -headX, z: 0, rotY: -Math.PI / 2 + 0.03 },
        { x: headX, z: 0, rotY: Math.PI / 2 - 0.03 }
      );
    } else {
      // 8-seat Grand Banquet: 3 along each long side + 2 head chairs
      chairPlacements.push(
        { x: -0.74, z: sideZ, rotY: 0.04 },
        { x: 0.0, z: sideZ - 0.01, rotY: -0.02 },
        { x: 0.74, z: sideZ, rotY: -0.04 },
        { x: -0.74, z: -sideZ, rotY: Math.PI - 0.04 },
        { x: 0.0, z: -sideZ + 0.01, rotY: Math.PI + 0.02 },
        { x: 0.74, z: -sideZ, rotY: Math.PI + 0.04 },
        { x: -headX, z: 0, rotY: -Math.PI / 2 + 0.03 },
        { x: headX, z: 0, rotY: Math.PI / 2 - 0.03 }
      );
    }

    for (const cp of chairPlacements) {
      const chair = buildHeavySolidDiningChair({
        legThick: metrics.chairLegThick,
        backStyle: config.chairBackStyle,
        woodMat: baseMat,
        darkWoodMat: darkBaseMat,
        seatMat: chairSeatMat,
        pipingMat: chairPipingMat,
        metalMat,
      });
      chair.position.set(cp.x, 0, cp.z);
      chair.rotation.y = cp.rotY;
      root.add(chair);
    }

    const teaSet = buildOrientalTeaCenterpiece(tableTopY, darkBaseMat, metalMat);
    if (isGlassTop) {
      // Shift tea tray slightly toward one end so the under-glass carved center medallion stays unobstructed!
      teaSet.position.set(tableW * 0.26, 0, 0);
      teaSet.scale.setScalar(0.86);
    }
    root.add(teaSet);
  }

  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(
      config.showExtras ? tableW + 1.25 : tableW + 0.35,
      config.showExtras ? tableD + 1.35 : tableD + 0.38
    ),
    new THREE.MeshBasicMaterial({
      map: getSoftContactShadowTexture(),
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.set(0, 0.002, 0);
  root.add(contactShadow);

  return root;
}
