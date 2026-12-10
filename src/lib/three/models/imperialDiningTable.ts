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
import { createTaperedLegSegment } from "@/lib/three/dispose";
import {
  createBrassMedallion,
  createWarmLedMaterial,
} from "@/lib/three/models/neoChineseDetails";

/**
 * Builds a rounded-rectangle perimeter brass inlay strip along XZ at a given Y.
 */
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
    for (let i = 0; i <= 6; i++) {
      const a = c.s + ((c.e - c.s) * i) / 6;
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
  // Flatten into crisp inlaid ribbon strip
  geo.translate(0, -y, 0);
  geo.scale(1, 0.35, 1);
  geo.translate(0, y, 0);
  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Builds a single fluted curved-drum Neo-Chinese solid-wood table pedestal.
 */
function buildFlutedPedestal(
  woodMat: THREE.Material,
  darkWoodMat: THREE.Material,
  brassMat: THREE.Material,
  ledMat: THREE.Material,
  ledOn: boolean,
  topY: number
): THREE.Group {
  const ped = new THREE.Group();
  const radiusX = 0.16;
  const radiusZ = 0.28;
  const columnBottom = 0.045;
  const columnTop = topY - 0.068;
  const columnH = columnTop - columnBottom;
  const columnMidY = (columnBottom + columnTop) * 0.5;

  // Grounded oval architectural floor plinth + brass trim collar
  const plinthGeo = new THREE.CylinderGeometry(1, 1.05, 0.045, 40);
  plinthGeo.scale(radiusX + 0.045, 1, radiusZ + 0.045);
  const plinth = new THREE.Mesh(plinthGeo, darkWoodMat);
  plinth.position.y = 0.0225;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  ped.add(plinth);

  const lowerBrassGeo = new THREE.CylinderGeometry(1, 1, 0.018, 40);
  lowerBrassGeo.scale(radiusX + 0.024, 1, radiusZ + 0.024);
  const lowerBrass = new THREE.Mesh(lowerBrassGeo, brassMat);
  lowerBrass.position.y = columnBottom + 0.009;
  lowerBrass.castShadow = true;
  ped.add(lowerBrass);

  // Inner dark-walnut elliptical drum core
  const coreGeo = new THREE.CylinderGeometry(1, 1, columnH, 36);
  coreGeo.scale(radiusX, 1, radiusZ);
  const core = new THREE.Mesh(coreGeo, darkWoodMat);
  core.position.y = columnMidY;
  core.castShadow = true;
  core.receiveShadow = true;
  ped.add(core);

  // 34 vertical fluted half-round solid-wood ribs wrapping around the oval column
  const slatCount = 34;
  const slatGeo = new THREE.CylinderGeometry(0.0115, 0.0115, columnH - 0.032, 8);
  for (let i = 0; i < slatCount; i++) {
    const angle = (i / slatCount) * Math.PI * 2;
    const sx = Math.cos(angle) * (radiusX + 0.005);
    const sz = Math.sin(angle) * (radiusZ + 0.005);
    const slat = new THREE.Mesh(slatGeo, woodMat);
    slat.position.set(sx, columnMidY, sz);
    slat.castShadow = true;
    slat.receiveShadow = true;
    ped.add(slat);
  }

  // Upper brushed-brass capital ring + subtle recessed warm LED glow ring
  const upperBrassGeo = new THREE.CylinderGeometry(1, 1, 0.02, 40);
  upperBrassGeo.scale(radiusX + 0.026, 1, radiusZ + 0.026);
  const upperBrass = new THREE.Mesh(upperBrassGeo, brassMat);
  upperBrass.position.y = columnTop - 0.01;
  upperBrass.castShadow = true;
  ped.add(upperBrass);

  const ledRingGeo = new THREE.CylinderGeometry(1, 1, 0.01, 40);
  ledRingGeo.scale(radiusX + 0.018, 1, radiusZ + 0.018);
  const ledRing = new THREE.Mesh(ledRingGeo, ledMat);
  ledRing.position.y = columnTop - 0.024;
  ped.add(ledRing);

  if (ledOn) {
    const wash = new THREE.PointLight("#FFAE4C", 0.45, 1.05, 2);
    wash.position.set(0, columnTop - 0.04, 0);
    ped.add(wash);
  }

  return ped;
}

/**
 * Builds a matching Neo-Chinese solid-walnut curved-back medallion dining chair.
 * Local space: faces -Z (backrest at +Z).
 */
function buildImperialDiningChair(
  woodMat: THREE.Material,
  darkWoodMat: THREE.Material,
  seatMat: THREE.Material,
  brassMat: THREE.Material
): THREE.Group {
  const chair = new THREE.Group();
  const seatY = 0.455;

  // 4 tapered solid-walnut legs with brushed-brass foot ferrules
  const legs = [
    { top: [-0.2, seatY - 0.015, -0.18], foot: [-0.225, 0.003, -0.21] },
    { top: [0.2, seatY - 0.015, -0.18], foot: [0.225, 0.003, -0.21] },
    { top: [-0.19, seatY - 0.015, 0.175], foot: [-0.215, 0.003, 0.23] },
    { top: [0.19, seatY - 0.015, 0.175], foot: [0.215, 0.003, 0.23] },
  ] as const;

  for (const leg of legs) {
    const start = new THREE.Vector3(...leg.top);
    const end = new THREE.Vector3(...leg.foot);
    const split = new THREE.Vector3().lerpVectors(start, end, 0.9);
    chair.add(createTaperedLegSegment(start, split, 0.018, 0.013, woodMat, 14));
    chair.add(createTaperedLegSegment(split, end, 0.0132, 0.012, brassMat, 14));
  }

  // Under-seat hardwood perimeter apron frame
  const apron = new THREE.Mesh(
    new RoundedBoxGeometry(0.42, 0.036, 0.39, 3, 0.008),
    darkWoodMat
  );
  apron.position.set(0, seatY - 0.025, 0);
  apron.castShadow = true;
  chair.add(apron);

  // Upholstered champagne-linen/leather seat cushion
  const seatPad = new THREE.Mesh(
    new RoundedBoxGeometry(0.46, 0.052, 0.43, 5, 0.02),
    seatMat
  );
  seatPad.position.set(0, seatY + 0.008, -0.005);
  seatPad.castShadow = true;
  seatPad.receiveShadow = true;
  chair.add(seatPad);

  // Swept Neo-Chinese horseshoe wrap-around wood backrest
  const arcPts = [
    new THREE.Vector3(-0.245, 0.65, -0.01),
    new THREE.Vector3(-0.235, 0.75, 0.125),
    new THREE.Vector3(-0.15, 0.805, 0.22),
    new THREE.Vector3(0, 0.82, 0.245),
    new THREE.Vector3(0.15, 0.805, 0.22),
    new THREE.Vector3(0.235, 0.75, 0.125),
    new THREE.Vector3(0.245, 0.65, -0.01),
  ];
  const curve = new THREE.CatmullRomCurve3(arcPts);
  const railGeo = new THREE.TubeGeometry(curve, 44, 0.021, 14, false);
  railGeo.translate(0, -0.78, 0);
  railGeo.scale(1, 1.3, 0.92);
  railGeo.translate(0, 0.78, 0);
  const rail = new THREE.Mesh(railGeo, woodMat);
  rail.castShadow = true;
  rail.receiveShadow = true;
  chair.add(rail);

  const sampleArc = (t: number) => {
    const p = curve.getPoint(t);
    return new THREE.Vector3(p.x, 0.78 + (p.y - 0.78) * 1.3, p.z * 0.92);
  };

  // End caps on curved armrests
  const capGeo = new THREE.SphereGeometry(0.021, 12, 10);
  capGeo.scale(1, 1.3, 0.92);
  for (const t of [0, 1]) {
    const cap = new THREE.Mesh(capGeo, brassMat);
    cap.position.copy(sampleArc(t));
    chair.add(cap);
  }

  // Rear stiles joining seat frame to curved rail
  const lPost = createTaperedLegSegment(
    new THREE.Vector3(-0.19, seatY, 0.175),
    sampleArc(0.25),
    0.016,
    0.014,
    woodMat,
    12
  );
  const rPost = createTaperedLegSegment(
    new THREE.Vector3(0.19, seatY, 0.175),
    sampleArc(0.75),
    0.016,
    0.014,
    woodMat,
    12
  );
  chair.add(lPost, rPost);

  // Central carved back splat adorned with a circular brushed-brass medallion!
  const splatTop = sampleArc(0.5);
  const splatBottom = new THREE.Vector3(0, seatY, 0.178);
  const splatDir = new THREE.Vector3().subVectors(splatTop, splatBottom);
  const splatMesh = new THREE.Mesh(
    new RoundedBoxGeometry(0.11, splatDir.length(), 0.016, 3, 0.006),
    woodMat
  );
  splatMesh.position.copy(splatBottom).add(splatTop).multiplyScalar(0.5);
  splatMesh.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    splatDir.clone().normalize()
  );
  splatMesh.castShadow = true;
  chair.add(splatMesh);

  const chairMedallion = createBrassMedallion(0.036, brassMat);
  chairMedallion.position
    .copy(splatBottom)
    .lerp(splatTop, 0.56)
    .add(new THREE.Vector3(0, 0, 0.011));
  chairMedallion.rotation.x = -0.15;
  chair.add(chairMedallion);

  return chair;
}

/**
 * Builds an Oriental tea & stoneware ceramic centerpiece resting cleanly on the tabletop.
 */
function buildOrientalTeaCenterpiece(tableTopY: number, darkWoodMat: THREE.Material, brassMat: THREE.Material): THREE.Group {
  const group = new THREE.Group();

  // Elongated dark-walnut Zen tea tray with brushed-brass handles
  const tray = new THREE.Mesh(
    new RoundedBoxGeometry(0.62, 0.02, 0.28, 3, 0.006),
    darkWoodMat
  );
  tray.position.set(0, tableTopY + 0.01, 0);
  tray.castShadow = true;
  tray.receiveShadow = true;
  group.add(tray);

  for (const sx of [-0.285, 0.285]) {
    const handle = new THREE.Mesh(
      new RoundedBoxGeometry(0.014, 0.014, 0.12, 2, 0.004),
      brassMat
    );
    handle.position.set(sx, tableTopY + 0.025, 0);
    group.add(handle);
  }

  // Glazed dark-bronze ceramic teapot
  const potMat = new THREE.MeshPhysicalMaterial({
    color: "#3A312B",
    roughness: 0.35,
    metalness: 0.12,
    clearcoat: 0.45,
  });
  const potBody = new THREE.Mesh(new THREE.SphereGeometry(0.064, 24, 18), potMat);
  potBody.scale.set(1, 0.78, 1);
  potBody.position.set(-0.12, tableTopY + 0.068, 0.01);
  potBody.castShadow = true;
  group.add(potBody);

  const potLidKnob = new THREE.Mesh(
    new THREE.SphereGeometry(0.012, 12, 10),
    brassMat
  );
  potLidKnob.position.set(-0.12, tableTopY + 0.125, 0.01);
  group.add(potLidKnob);

  // Brass arching teapot handle
  const handleArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.068, 0.0045, 8, 24, Math.PI),
    brassMat
  );
  handleArc.position.set(-0.12, tableTopY + 0.095, 0.01);
  group.add(handleArc);

  // 4 cream celadon teacups arranged thoughtfully on the tray
  const cupMat = new THREE.MeshPhysicalMaterial({
    color: "#E4DCCE",
    roughness: 0.32,
    clearcoat: 0.5,
  });
  const cupGeo = new THREE.CylinderGeometry(0.026, 0.018, 0.036, 20);
  const cupCoords: Array<[number, number]> = [
    [0.02, -0.055],
    [0.085, -0.04],
    [0.035, 0.05],
    [0.105, 0.042],
  ];
  for (const [cx, cz] of cupCoords) {
    const cup = new THREE.Mesh(cupGeo, cupMat);
    cup.position.set(cx, tableTopY + 0.038, cz);
    cup.castShadow = true;
    group.add(cup);
  }

  // Tall sculptural porcelain vase with minimalist brass collar & arching branch
  const vaseProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.046, 0),
    new THREE.Vector2(0.062, 0.075),
    new THREE.Vector2(0.056, 0.155),
    new THREE.Vector2(0.028, 0.225),
    new THREE.Vector2(0.034, 0.255),
  ];
  const vase = new THREE.Mesh(
    new THREE.LatheGeometry(vaseProfile, 30),
    new THREE.MeshPhysicalMaterial({
      color: "#E7DFD2",
      roughness: 0.42,
      clearcoat: 0.35,
    })
  );
  vase.position.set(0.21, tableTopY + 0.02, -0.015);
  vase.castShadow = true;
  group.add(vase);

  const vaseCollar = new THREE.Mesh(
    new THREE.TorusGeometry(0.032, 0.004, 10, 24),
    brassMat
  );
  vaseCollar.rotation.x = Math.PI / 2;
  vaseCollar.position.set(0.21, tableTopY + 0.273, -0.015);
  group.add(vaseCollar);

  // Graceful sculptural Zen branch
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.21, tableTopY + 0.2, -0.015),
    new THREE.Vector3(0.24, tableTopY + 0.33, 0.01),
    new THREE.Vector3(0.32, tableTopY + 0.43, 0.03),
    new THREE.Vector3(0.41, tableTopY + 0.47, 0.01),
  ]);
  const stem = new THREE.Mesh(
    new THREE.TubeGeometry(stemCurve, 22, 0.0032, 8, false),
    new THREE.MeshStandardMaterial({ color: "#4D3B2F", roughness: 0.85 })
  );
  stem.castShadow = true;
  group.add(stem);

  return group;
}

export function buildImperialDiningTable(config: FurnitureConfig): THREE.Group {
  const spec = FURNITURE_CATALOG["dining-table"];
  const topSwatch = getSwatchById(spec.primarySwatches, config.primaryFinishId);
  const baseSwatch = getSwatchById(
    spec.secondarySwatches,
    config.secondaryFinishId
  );

  const root = new THREE.Group();
  root.name = "imperial-walnut-dining-table";

  const tableW = 2.4;
  const tableD = 1.08;
  const tableTopY = 0.76;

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

  const brassMat = createBrassAccentMaterial();
  const ledMat = createWarmLedMaterial(config.ledAccentOn);

  // ------------------------------------------------------------------
  // 1. Thick Solid-Walnut Rounded Slab Tabletop + Brushed-Brass Perimeter Inlays
  // ------------------------------------------------------------------
  const topSlab = new THREE.Mesh(
    new RoundedBoxGeometry(tableW, 0.056, tableD, 6, 0.022),
    topMat
  );
  topSlab.position.set(0, tableTopY - 0.028, 0);
  topSlab.castShadow = true;
  topSlab.receiveShadow = true;
  root.add(topSlab);

  // Signature recessed brushed-gold inlay border on the tabletop surface!
  const surfaceGoldInlay = createPerimeterInlayLoop(
    tableW - 0.22,
    tableD - 0.22,
    0.055,
    tableTopY + 0.001,
    0.0075,
    brassMat
  );
  root.add(surfaceGoldInlay);

  // Recessed under-table apron + continuous gold accent collar
  const apron = new THREE.Mesh(
    new RoundedBoxGeometry(tableW - 0.16, 0.042, tableD - 0.18, 4, 0.012),
    darkBaseMat
  );
  apron.position.set(0, tableTopY - 0.072, 0);
  apron.castShadow = true;
  apron.receiveShadow = true;
  root.add(apron);

  const apronGoldTrim = createPerimeterInlayLoop(
    tableW - 0.155,
    tableD - 0.175,
    0.04,
    tableTopY - 0.074,
    0.006,
    brassMat
  );
  root.add(apronGoldTrim);

  // ------------------------------------------------------------------
  // 2. Dual Fluted Curved-Drum Pedestals + Low Architectural Bridge Stretcher
  // ------------------------------------------------------------------
  for (const px of [-0.66, 0.66]) {
    const ped = buildFlutedPedestal(
      baseMat,
      darkBaseMat,
      brassMat,
      ledMat,
      config.ledAccentOn,
      tableTopY
    );
    ped.position.x = px;
    root.add(ped);
  }

  // Low solid-wood + brass architectural bridge stretcher uniting both pedestals
  const bridge = new THREE.Mesh(
    new RoundedBoxGeometry(1.18, 0.052, 0.14, 4, 0.014),
    darkBaseMat
  );
  bridge.position.set(0, 0.095, 0);
  bridge.castShadow = true;
  bridge.receiveShadow = true;
  root.add(bridge);

  const bridgeGoldBar = new THREE.Mesh(
    new THREE.BoxGeometry(1.06, 0.012, 0.146),
    brassMat
  );
  bridgeGoldBar.position.set(0, 0.095, 0);
  root.add(bridgeGoldBar);

  // ------------------------------------------------------------------
  // 3. Optional Extras: 6 Matching Medallion Dining Chairs + Zen Tea Centerpiece
  // ------------------------------------------------------------------
  if (config.showExtras) {
    const chairSeatMat = createMaterialFromSwatch(
      {
        id: "imperial-chair-seat-champagne",
        name: "Champagne Leather",
        swatchHex: "#D8CEC0",
        baseHex: "#D7CDC0",
        accentHex: "#B9AEA0",
        roughness: 0.44,
        metalness: 0.02,
        clearcoat: 0.2,
        textureKind: "leather",
      },
      { repeat: [2.2, 2.2] }
    );

    const chairPlacements = [
      { x: -0.74, z: 0.67, rotY: 0.04 },
      { x: 0.0, z: 0.66, rotY: -0.02 },
      { x: 0.74, z: 0.68, rotY: -0.05 },
      { x: -0.74, z: -0.68, rotY: Math.PI - 0.04 },
      { x: 0.0, z: -0.66, rotY: Math.PI + 0.02 },
      { x: 0.74, z: -0.67, rotY: Math.PI + 0.05 },
    ];

    for (const cp of chairPlacements) {
      const chair = buildImperialDiningChair(
        baseMat,
        darkBaseMat,
        chairSeatMat,
        brassMat
      );
      chair.position.set(cp.x, 0, cp.z);
      chair.rotation.y = cp.rotY;
      root.add(chair);
    }

    root.add(buildOrientalTeaCenterpiece(tableTopY, darkBaseMat, brassMat));
  }

  // Soft studio contact shadow underneath dining table footprint
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(config.showExtras ? 3.05 : 2.65, config.showExtras ? 2.3 : 1.4),
    new THREE.MeshBasicMaterial({
      map: getSoftContactShadowTexture(),
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.set(0, 0.002, 0);
  root.add(contactShadow);

  return root;
}
