import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { FurnitureConfig } from "@/lib/furniture/catalog";
import {
  FURNITURE_CATALOG,
  getSwatchById,
  isGlassFinishId,
} from "@/lib/furniture/catalog";
import { buildGlassTabletopAssembly } from "@/lib/three/models/glassTabletop";
import {
  createBrassAccentMaterial,
  createMaterialFromSwatch,
  getSoftContactShadowTexture,
} from "@/lib/three/textures";
import { createTaperedLegSegment } from "@/lib/three/dispose";

/**
 * Generates a 2D rounded-rectangle perimeter loop in XZ for lofting the Swiss-chamfered tabletop.
 */
function sampleRoundedRectXZ(
  width: number,
  depth: number,
  cornerRadius: number,
  segmentsPerCorner = 8
): Array<[number, number]> {
  const r = Math.min(cornerRadius, width * 0.45, depth * 0.45);
  const hw = width * 0.5 - r;
  const hd = depth * 0.5 - r;
  const pts: Array<[number, number]> = [];

  const corners = [
    { cx: hw, cz: hd, start: 0, end: Math.PI * 0.5 },
    { cx: -hw, cz: hd, start: Math.PI * 0.5, end: Math.PI },
    { cx: -hw, cz: -hd, start: Math.PI, end: Math.PI * 1.5 },
    { cx: hw, cz: -hd, start: Math.PI * 1.5, end: Math.PI * 2 },
  ];

  for (const c of corners) {
    for (let i = 0; i <= segmentsPerCorner; i++) {
      const angle = c.start + ((c.end - c.start) * i) / segmentsPerCorner;
      pts.push([c.cx + Math.cos(angle) * r, c.cz + Math.sin(angle) * r]);
    }
  }
  return pts;
}

/**
 * Builds a precision Swiss-chamfered dining tabletop geometry with continuous lengthwise plank UVs.
 */
function createSwissChamferTabletopGeometry(
  width: number,
  depth: number,
  cornerRadius: number,
  topY: number
): THREE.BufferGeometry {
  // Profile rings from top surface -> crisp upper edge -> elegant inward underside bevel
  const rings = [
    { y: topY, inset: 0.005 },
    { y: topY - 0.004, inset: 0.0 },
    { y: topY - 0.017, inset: 0.0 },
    { y: topY - 0.044, inset: 0.052 },
  ];

  const ringPoints = rings.map((ring) =>
    sampleRoundedRectXZ(
      width - ring.inset * 2,
      depth - ring.inset * 2,
      Math.max(0.02, cornerRadius - ring.inset * 0.65),
      8
    )
  );

  const ringCount = rings.length;
  const vertsPerRing = ringPoints[0].length;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const toU = (x: number) => (x + width * 0.5) / width;
  const toV = (z: number) => (z + depth * 0.5) / depth;

  // 1. Top cap (center fan)
  const topCenterIdx = 0;
  positions.push(0, topY, 0);
  uvs.push(0.5, 0.5);

  const topRingStart = 1;
  for (let i = 0; i < vertsPerRing; i++) {
    const [x, z] = ringPoints[0][i];
    positions.push(x, topY, z);
    uvs.push(toU(x), toV(z));
  }
  for (let i = 0; i < vertsPerRing; i++) {
    const next = (i + 1) % vertsPerRing;
    // CCW when viewed from +Y
    indices.push(topCenterIdx, topRingStart + next, topRingStart + i);
  }

  // 2. Side & Swiss-chamfer bands (duplicated vertices per band for crisp shading breaks)
  for (let r = 0; r < ringCount - 1; r++) {
    const bandStart = positions.length / 3;
    const upper = ringPoints[r];
    const lower = ringPoints[r + 1];
    const yUp = rings[r].y;
    const yLo = rings[r + 1].y;

    for (let i = 0; i < vertsPerRing; i++) {
      const [ux, uz] = upper[i];
      const [lx, lz] = lower[i];
      positions.push(ux, yUp, uz);
      uvs.push(toU(ux), toV(uz));
      positions.push(lx, yLo, lz);
      uvs.push(toU(lx), toV(lz));
    }

    for (let i = 0; i < vertsPerRing; i++) {
      const next = (i + 1) % vertsPerRing;
      const u0 = bandStart + i * 2;
      const l0 = bandStart + i * 2 + 1;
      const u1 = bandStart + next * 2;
      const l1 = bandStart + next * 2 + 1;
      indices.push(u0, u1, l0);
      indices.push(u1, l1, l0);
    }
  }

  // 3. Bottom cap (center fan facing -Y)
  const botCenterIdx = positions.length / 3;
  const botY = rings[ringCount - 1].y;
  positions.push(0, botY, 0);
  uvs.push(0.5, 0.5);

  const botRingStart = positions.length / 3;
  const botRing = ringPoints[ringCount - 1];
  for (let i = 0; i < vertsPerRing; i++) {
    const [x, z] = botRing[i];
    positions.push(x, botY, z);
    uvs.push(toU(x), toV(z));
  }
  for (let i = 0; i < vertsPerRing; i++) {
    const next = (i + 1) % vertsPerRing;
    // Winding facing -Y
    indices.push(botCenterIdx, botRingStart + i, botRingStart + next);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a solid rounded-rectangular angled timber beam between two 3D points.
 */
function createOrientedBeam(
  start: THREE.Vector3,
  end: THREE.Vector3,
  widthX: number,
  depthZ: number,
  material: THREE.Material
): THREE.Mesh {
  const dir = new THREE.Vector3().subVectors(end, start);
  const length = dir.length();
  const geo = new RoundedBoxGeometry(
    widthX,
    length,
    depthZ,
    4,
    Math.min(widthX, depthZ) * 0.24
  );
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.copy(start).add(end).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    dir.clone().normalize()
  );
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Builds a single Scandinavian curved-back dining chair facing +Z or -Z.
 */
function buildDiningChair(
  frameMat: THREE.Material,
  seatMat: THREE.Material,
  brassMat: THREE.Material
): THREE.Group {
  const chair = new THREE.Group();

  // Chair local space: faces -Z (so front of seat is at -Z, backrest at +Z)
  const seatY = 0.445;

  // 4 tapered splayed solid-wood legs
  const legs = [
    { top: [-0.19, seatY - 0.015, -0.17], foot: [-0.225, 0.003, -0.215] },
    { top: [0.19, seatY - 0.015, -0.17], foot: [0.225, 0.003, -0.215] },
    { top: [-0.18, seatY - 0.015, 0.165], foot: [-0.215, 0.003, 0.235] },
    { top: [0.18, seatY - 0.015, 0.165], foot: [0.215, 0.003, 0.235] },
  ] as const;

  for (const leg of legs) {
    const start = new THREE.Vector3(...leg.top);
    const end = new THREE.Vector3(...leg.foot);
    chair.add(createTaperedLegSegment(start, end, 0.016, 0.0115, frameMat, 14));

    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0115, 0.011, 0.005, 12),
      brassMat
    );
    cap.position.set(end.x, 0.0025, end.z);
    chair.add(cap);
  }

  // Under-seat cross rails
  const sideRailGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.34, 12);
  for (const sx of [-0.18, 0.18]) {
    const rail = new THREE.Mesh(sideRailGeo, frameMat);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(sx, seatY - 0.032, 0);
    rail.castShadow = true;
    chair.add(rail);
  }
  const frontRail = new THREE.Mesh(
    new THREE.CylinderGeometry(0.011, 0.011, 0.36, 12),
    frameMat
  );
  frontRail.rotation.z = Math.PI / 2;
  frontRail.position.set(0, seatY - 0.032, -0.165);
  chair.add(frontRail);

  // Upholstered soft-edged linen seat pad
  const seatPad = new THREE.Mesh(
    new RoundedBoxGeometry(0.45, 0.046, 0.42, 5, 0.018),
    seatMat
  );
  seatPad.position.set(0, seatY, -0.005);
  seatPad.castShadow = true;
  seatPad.receiveShadow = true;
  chair.add(seatPad);

  // Steam-bent curved ergonomic wrap-around backrest arc
  const backArcPts = [
    new THREE.Vector3(-0.245, 0.675, 0.015),
    new THREE.Vector3(-0.225, 0.73, 0.135),
    new THREE.Vector3(-0.14, 0.758, 0.225),
    new THREE.Vector3(0, 0.768, 0.25),
    new THREE.Vector3(0.14, 0.758, 0.225),
    new THREE.Vector3(0.225, 0.73, 0.135),
    new THREE.Vector3(0.245, 0.675, 0.015),
  ];
  const backCurve = new THREE.CatmullRomCurve3(backArcPts);
  const backTubeGeo = new THREE.TubeGeometry(backCurve, 44, 0.019, 14, false);
  // Slightly elongate cross-section vertically around the rail's average height
  backTubeGeo.translate(0, -0.74, 0);
  backTubeGeo.scale(1, 1.24, 0.96);
  backTubeGeo.translate(0, 0.74, 0);
  const backRail = new THREE.Mesh(backTubeGeo, frameMat);
  backRail.castShadow = true;
  backRail.receiveShadow = true;
  chair.add(backRail);

  const sampleRailPoint = (t: number) => {
    const p = backCurve.getPoint(t);
    return new THREE.Vector3(p.x, 0.74 + (p.y - 0.74) * 1.24, p.z * 0.96);
  };

  // Rear vertical back posts terminating directly into the backrest arc
  const leftJoinPt = sampleRailPoint(0.26);
  const rightJoinPt = sampleRailPoint(0.74);
  const leftPost = createTaperedLegSegment(
    new THREE.Vector3(-0.182, seatY - 0.01, 0.165),
    leftJoinPt,
    0.0155,
    0.013,
    frameMat,
    14
  );
  const rightPost = createTaperedLegSegment(
    new THREE.Vector3(0.182, seatY - 0.01, 0.165),
    rightJoinPt,
    0.0155,
    0.013,
    frameMat,
    14
  );
  chair.add(leftPost, rightPost);

  // Central sculpted vertical back splat joining seat rear to backrest apex
  const centerJoinPt = sampleRailPoint(0.5);
  const splatStart = new THREE.Vector3(0, seatY - 0.008, 0.168);
  const splat = createOrientedBeam(splatStart, centerJoinPt, 0.056, 0.016, frameMat);
  chair.add(splat);

  // Rounded end-caps aligned with the curved armrest tips
  const capGeo = new THREE.SphereGeometry(0.019, 12, 10);
  capGeo.scale(1, 1.24, 0.96);
  for (const t of [0, 1]) {
    const cap = new THREE.Mesh(capGeo, frameMat);
    cap.position.copy(sampleRailPoint(t));
    cap.castShadow = true;
    chair.add(cap);
  }

  return chair;
}

/**
 * Builds an understated ceramic bowl & organic stoneware vase centerpiece on the tabletop.
 */
function buildTableCenterpiece(tableTopY: number): THREE.Group {
  const group = new THREE.Group();

  const ceramicWarmMat = new THREE.MeshPhysicalMaterial({
    color: "#E8E0D4",
    roughness: 0.72,
    metalness: 0.0,
    clearcoat: 0.12,
    clearcoatRoughness: 0.55,
  });

  const ceramicClayMat = new THREE.MeshPhysicalMaterial({
    color: "#C49E82",
    roughness: 0.78,
    metalness: 0.0,
  });

  const stemMat = new THREE.MeshStandardMaterial({
    color: "#57493C",
    roughness: 0.85,
  });

  const leafMat = new THREE.MeshStandardMaterial({
    color: "#6C7D65",
    roughness: 0.76,
    side: THREE.DoubleSide,
  });

  // 1. Footed Sculptural Ceramic Bowl
  const bowlProfile = [
    new THREE.Vector2(0.0, 0.001),
    new THREE.Vector2(0.062, 0.001),
    new THREE.Vector2(0.068, 0.022),
    new THREE.Vector2(0.118, 0.048),
    new THREE.Vector2(0.142, 0.088),
    new THREE.Vector2(0.132, 0.092),
    new THREE.Vector2(0.106, 0.052),
    new THREE.Vector2(0.056, 0.028),
    new THREE.Vector2(0.0, 0.024),
  ];
  const bowlGeo = new THREE.LatheGeometry(bowlProfile, 40);
  const bowl = new THREE.Mesh(bowlGeo, ceramicWarmMat);
  bowl.position.set(-0.15, tableTopY, 0.03);
  bowl.castShadow = true;
  bowl.receiveShadow = true;
  group.add(bowl);

  // 2. Tall Sculptural Stoneware Vase
  const vaseProfile = [
    new THREE.Vector2(0.0, 0.001),
    new THREE.Vector2(0.048, 0.001),
    new THREE.Vector2(0.064, 0.055),
    new THREE.Vector2(0.06, 0.125),
    new THREE.Vector2(0.034, 0.195),
    new THREE.Vector2(0.039, 0.235),
    new THREE.Vector2(0.033, 0.236),
    new THREE.Vector2(0.028, 0.195),
    new THREE.Vector2(0.048, 0.12),
  ];
  const vaseGeo = new THREE.LatheGeometry(vaseProfile, 36);
  const vase = new THREE.Mesh(vaseGeo, ceramicClayMat);
  vase.position.set(0.17, tableTopY, -0.05);
  vase.castShadow = true;
  vase.receiveShadow = true;
  group.add(vase);

  // 3. Minimalist sculptural olive branches rising from the vase
  const branchSpecs = [
    [
      new THREE.Vector3(0.17, tableTopY + 0.18, -0.05),
      new THREE.Vector3(0.19, tableTopY + 0.3, -0.03),
      new THREE.Vector3(0.27, tableTopY + 0.4, 0.02),
      new THREE.Vector3(0.35, tableTopY + 0.45, 0.05),
    ],
    [
      new THREE.Vector3(0.165, tableTopY + 0.18, -0.05),
      new THREE.Vector3(0.13, tableTopY + 0.29, -0.07),
      new THREE.Vector3(0.06, tableTopY + 0.37, -0.1),
      new THREE.Vector3(0.01, tableTopY + 0.4, -0.12),
    ],
  ];

  const leafGeo = new THREE.SphereGeometry(0.018, 10, 8);
  leafGeo.scale(0.55, 1.55, 0.14);

  for (const pts of branchSpecs) {
    const curve = new THREE.CatmullRomCurve3(pts);
    const stem = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 24, 0.0028, 8, false),
      stemMat
    );
    stem.castShadow = true;
    group.add(stem);

    for (let t = 0.42; t <= 0.96; t += 0.13) {
      const p = curve.getPoint(t);
      const tangent = curve.getTangent(t);
      for (const side of [-1, 1]) {
        const leaf = new THREE.Mesh(leafGeo, leafMat);
        leaf.position
          .copy(p)
          .add(new THREE.Vector3(side * 0.016, 0.006, side * 0.012));
        leaf.rotation.set(
          0.4 * side,
          Math.atan2(tangent.x, tangent.z) + side * 0.6,
          side * 0.55
        );
        leaf.castShadow = true;
        group.add(leaf);
      }
    }
  }

  return group;
}

export function buildDiningTableModel(config: FurnitureConfig): THREE.Group {
  const spec = FURNITURE_CATALOG["dining-table"];
  const topSwatch = getSwatchById(spec.primarySwatches, config.primaryFinishId);
  const baseSwatch = getSwatchById(
    spec.secondarySwatches,
    config.secondaryFinishId
  );

  const root = new THREE.Group();
  root.name = "aarhus-dining-table";

  const tableWidth = 2.1;
  const tableDepth = 1.0;
  const tableTopY = 0.75;

  // Materials
  const topMat = createMaterialFromSwatch(topSwatch, {
    withPlanks: topSwatch.textureKind.startsWith("wood"),
    repeat: [1, 1],
  });
  const baseMat = createMaterialFromSwatch(baseSwatch, {
    withPlanks: false,
    repeat: [1.4, 1.4],
  });
  const brassMat = createBrassAccentMaterial(config.metalFinishId);
  const isGlassTop = isGlassFinishId(config.primaryFinishId);

  // ------------------------------------------------------------
  // 1. Tabletop: Tempered Glass + Center Design OR Swiss-Chamfered Solid Top
  // ------------------------------------------------------------
  if (isGlassTop) {
    const darkBaseMat = createMaterialFromSwatch(baseSwatch, {
      withPlanks: false,
      repeat: [1.2, 1.2],
    });
    darkBaseMat.color.multiplyScalar(0.75);
    root.add(
      buildGlassTabletopAssembly({
        tableW: tableWidth,
        tableD: tableDepth,
        tableTopY,
        frameBottomY: tableTopY - 0.06,
        glassKind:
          config.primaryFinishId === "smoked-glass"
            ? "smoked-glass"
            : "clear-glass",
        centerDesign: config.glassCenterDesign,
        woodMat: baseMat,
        darkWoodMat: darkBaseMat,
        metalMat: brassMat,
      })
    );
  } else {
    const tabletopGeo = createSwissChamferTabletopGeometry(
      tableWidth,
      tableDepth,
      0.095,
      tableTopY
    );
    const tabletop = new THREE.Mesh(tabletopGeo, topMat);
    tabletop.castShadow = true;
    tabletop.receiveShadow = true;
    root.add(tabletop);
  }

  // ------------------------------------------------------------
  // 2. Recessed Under-Table Joinery Apron Frame
  // ------------------------------------------------------------
  const apronY = tableTopY - 0.062;
  for (const az of [-0.26, 0.26]) {
    const longRail = new THREE.Mesh(
      new RoundedBoxGeometry(1.36, 0.036, 0.042, 3, 0.008),
      baseMat
    );
    longRail.position.set(0, apronY, az);
    longRail.castShadow = true;
    longRail.receiveShadow = true;
    root.add(longRail);
  }

  // ------------------------------------------------------------
  // 3. Sculptural Splayed A-Frame Trestle Legs (Left & Right)
  // ------------------------------------------------------------
  const trestleSides = [-1, 1];
  const legTopY = tableTopY - 0.042;
  const stretcherY = 0.22;

  for (const side of trestleSides) {
    const topX = side * 0.62;
    const footX = side * 0.77;

    // Upper cross-head beam under tabletop
    const upperCross = new THREE.Mesh(
      new RoundedBoxGeometry(0.068, 0.048, 0.64, 4, 0.012),
      baseMat
    );
    upperCross.position.set(topX, legTopY - 0.022, 0);
    upperCross.castShadow = true;
    upperCross.receiveShadow = true;
    root.add(upperCross);

    // Front & rear splayed solid-timber / steel legs
    for (const zSign of [-1, 1]) {
      const start = new THREE.Vector3(topX, legTopY - 0.02, zSign * 0.26);
      const end = new THREE.Vector3(footX, 0.012, zSign * 0.395);

      const leg = createOrientedBeam(start, end, 0.062, 0.056, baseMat);
      root.add(leg);

      // Brushed brass leveling foot flush with floor y = 0
      const footBrass = new THREE.Mesh(
        new THREE.CylinderGeometry(0.021, 0.019, 0.016, 18),
        brassMat
      );
      footBrass.position.set(end.x, 0.008, end.z);
      footBrass.castShadow = true;
      root.add(footBrass);
    }

    // Horizontal lower trestle crossbar tying front & rear legs at y = stretcherY
    const tStretch = (legTopY - 0.02 - stretcherY) / (legTopY - 0.02 - 0.012);
    const crossX = THREE.MathUtils.lerp(topX, footX, tStretch);
    const crossHalfZ = THREE.MathUtils.lerp(0.26, 0.395, tStretch);

    const lowerCross = new THREE.Mesh(
      new RoundedBoxGeometry(0.048, 0.044, crossHalfZ * 2 + 0.02, 4, 0.01),
      baseMat
    );
    lowerCross.position.set(crossX, stretcherY, 0);
    lowerCross.castShadow = true;
    lowerCross.receiveShadow = true;
    root.add(lowerCross);

    // Brass mortise accent collar where stretcher locks into trestle
    const collar = new THREE.Mesh(
      new RoundedBoxGeometry(0.022, 0.052, 0.066, 3, 0.006),
      brassMat
    );
    collar.position.set(crossX - side * 0.032, stretcherY, 0);
    collar.castShadow = true;
    root.add(collar);
  }

  // Central longitudinal mortised stretcher beam
  const tStretch = (legTopY - 0.02 - stretcherY) / (legTopY - 0.02 - 0.012);
  const stretcherHalfSpan = THREE.MathUtils.lerp(0.62, 0.77, tStretch);
  const mainStretcher = new THREE.Mesh(
    new RoundedBoxGeometry(stretcherHalfSpan * 2 + 0.05, 0.044, 0.056, 4, 0.01),
    baseMat
  );
  mainStretcher.position.set(0, stretcherY, 0);
  mainStretcher.castShadow = true;
  mainStretcher.receiveShadow = true;
  root.add(mainStretcher);

  // ------------------------------------------------------------
  // 4. Optional Extras: 4 Sculpted Dining Chairs + Ceramic Centerpiece
  // ------------------------------------------------------------
  if (config.showExtras) {
    const chairSeatMat = createMaterialFromSwatch(
      {
        id: "dining-chair-seat-linen",
        name: "Natural Linen",
        swatchHex: "#E0D9CD",
        baseHex: "#DFD8CC",
        accentHex: "#C7BEB0",
        roughness: 0.9,
        metalness: 0,
        sheen: 0.35,
        sheenHex: "#F8F4ED",
        textureKind: "linen",
      },
      { repeat: [2.4, 2.4] }
    );

    const chairPlacements = [
      { x: -0.44, z: 0.62, rotY: 0.05 },
      { x: 0.44, z: 0.6, rotY: -0.04 },
      { x: -0.44, z: -0.61, rotY: Math.PI - 0.04 },
      { x: 0.44, z: -0.62, rotY: Math.PI + 0.06 },
    ];

    for (const cp of chairPlacements) {
      const chair = buildDiningChair(baseMat, chairSeatMat, brassMat);
      chair.position.set(cp.x, 0, cp.z);
      chair.rotation.y = cp.rotY;
      root.add(chair);
    }

    const centerpiece = buildTableCenterpiece(tableTopY);
    if (isGlassTop) {
      centerpiece.position.set(0.55, 0, 0);
    }
    root.add(centerpiece);
  }

  // Soft studio contact shadow beneath the dining table footprint
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(config.showExtras ? 2.65 : 2.35, config.showExtras ? 2.15 : 1.35),
    new THREE.MeshBasicMaterial({
      map: getSoftContactShadowTexture(),
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.set(0, 0.002, 0);
  root.add(shadowPlane);

  return root;
}
