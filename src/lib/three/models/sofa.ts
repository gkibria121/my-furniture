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
  getStudioRugTextures,
} from "@/lib/three/textures";
import { createTaperedLegSegment } from "@/lib/three/dispose";

/**
 * Deforms a RoundedBoxGeometry into a plump, softly crowned upholstery cushion.
 */
function createCrownedCushionGeometry(
  width: number,
  height: number,
  depth: number,
  radius: number,
  crownY = 0.018,
  crownZ = 0.012
): THREE.BufferGeometry {
  const geo = new RoundedBoxGeometry(width, height, depth, 7, radius);
  const pos = geo.attributes.position;
  const halfW = width * 0.5;
  const halfH = height * 0.5;
  const halfD = depth * 0.5;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const nx = Math.max(-1, Math.min(1, x / halfW));
    const ny = Math.max(-1, Math.min(1, y / halfH));
    const nz = Math.max(-1, Math.min(1, z / halfD));

    // Smooth pillow crown along top/bottom faces
    const dome = Math.cos(nx * Math.PI * 0.5) * Math.cos(nz * Math.PI * 0.5);
    if (ny > 0) {
      y += dome * crownY * Math.pow(ny, 0.7);
    } else {
      y += dome * (crownY * 0.25) * ny;
    }

    // Subtle front plumpness along +Z
    const frontDome = Math.cos(nx * Math.PI * 0.5) * Math.cos(ny * Math.PI * 0.5);
    if (nz > 0) {
      z += frontDome * crownZ * Math.pow(nz, 0.8);
    }

    // Gentle mid-waist outward puff so sides feel filled rather than slab-flat
    const sideBelly = (1 - ny * ny) * Math.cos(nz * Math.PI * 0.5) * 0.005;
    x += Math.sign(x) * sideBelly * Math.abs(nx);

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a plump throw pillow with naturally pinched corners and soft center loft.
 */
function createThrowPillowGeometry(
  width: number,
  height: number,
  thickness: number
): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(width, height, thickness, 26, 26, 10);
  const pos = geo.attributes.position;
  const halfW = width * 0.5;
  const halfH = height * 0.5;
  const halfT = thickness * 0.5;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const u = x / halfW; // -1..1
    const v = y / halfH; // -1..1
    const w = z / halfT; // -1..1

    const edgePinch = Math.max(0, 1 - u * u) * Math.max(0, 1 - v * v);
    const loft = Math.pow(edgePinch, 0.55);

    // Compress Z near seam perimeter to create realistic pinched pillow seam
    z = w * halfT * (0.14 + 0.96 * loft);

    // Slightly flare corners outward & pinch waist inward for organic silhouette
    const cornerFlare = 1 + 0.06 * (u * u * v * v) - 0.035 * (1 - u * u) * (1 - v * v);
    x *= cornerFlare;
    y *= cornerFlare;

    // Gentle fabric gravity crease near lower half
    const fold = Math.sin(u * Math.PI * 2.2) * 0.004 * (1 - Math.abs(v));
    z += fold;

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a continuous rounded-rectangle welt/piping trim tube along an XY or XZ loop.
 */
function createPipingLoop(
  points: THREE.Vector3[],
  tubeRadius: number,
  material: THREE.Material
): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(points, true, "catmullrom", 0.2);
  const geo = new THREE.TubeGeometry(curve, 56, tubeRadius, 8, true);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  return mesh;
}

function createRoundedRectLoopXZ(
  w: number,
  d: number,
  r: number,
  y: number
): THREE.Vector3[] {
  const hw = w * 0.5 - r;
  const hd = d * 0.5 - r;
  const pts: THREE.Vector3[] = [];
  const corners = [
    { cx: hw, cz: hd, start: 0, end: Math.PI * 0.5 },
    { cx: -hw, cz: hd, start: Math.PI * 0.5, end: Math.PI },
    { cx: -hw, cz: -hd, start: Math.PI, end: Math.PI * 1.5 },
    { cx: hw, cz: -hd, start: Math.PI * 1.5, end: Math.PI * 2 },
  ];
  for (const c of corners) {
    for (let i = 0; i <= 4; i++) {
      const a = c.start + ((c.end - c.start) * i) / 4;
      pts.push(new THREE.Vector3(c.cx + Math.cos(a) * r, y, c.cz + Math.sin(a) * r));
    }
  }
  return pts;
}

export function buildSofaModel(config: FurnitureConfig): THREE.Group {
  const spec = FURNITURE_CATALOG.sofa;
  const upholsterySwatch = getSwatchById(
    spec.primarySwatches,
    config.primaryFinishId
  );
  const legSwatch = getSwatchById(
    spec.secondarySwatches,
    config.secondaryFinishId
  );

  const root = new THREE.Group();
  root.name = "oslo-sofa";

  // Materials
  const fabricMat = createMaterialFromSwatch(upholsterySwatch, {
    repeat: [2.8, 2.8],
  });
  const pipingMat = createMaterialFromSwatch(upholsterySwatch, {
    repeat: [1.5, 1.5],
    bumpScale: 0.004,
  });
  pipingMat.color.multiplyScalar(0.92);

  const legMat = createMaterialFromSwatch(legSwatch, {
    repeat: [1.2, 1.2],
  });
  const brassMat = createBrassAccentMaterial(config.metalFinishId);
  const darkFeltMat = new THREE.MeshStandardMaterial({
    color: "#1b1a18",
    roughness: 0.95,
    metalness: 0.0,
  });

  // ------------------------------------------------------------
  // 1. Splayed Solid Timber / Steel Legs + Brass Ferrules
  // ------------------------------------------------------------
  const legTopY = 0.168;
  const ferruleSplitY = 0.036;
  const legDefs = [
    { top: [-0.95, legTopY, 0.34], foot: [-1.03, 0.004, 0.405] },
    { top: [0.95, legTopY, 0.34], foot: [1.03, 0.004, 0.405] },
    { top: [-0.95, legTopY, -0.34], foot: [-1.03, 0.004, -0.405] },
    { top: [0.95, legTopY, -0.34], foot: [1.03, 0.004, -0.405] },
  ] as const;

  for (const def of legDefs) {
    const start = new THREE.Vector3(...def.top);
    const end = new THREE.Vector3(...def.foot);
    const tSplit = (legTopY - ferruleSplitY) / (legTopY - 0.004);
    const splitPt = new THREE.Vector3().lerpVectors(start, end, tSplit);

    // Upper tapered leg
    const upperLeg = createTaperedLegSegment(start, splitPt, 0.026, 0.0175, legMat);
    root.add(upperLeg);

    // Lower brushed-brass ferrule cuff
    const ferrule = createTaperedLegSegment(splitPt, end, 0.0178, 0.0155, brassMat);
    root.add(ferrule);

    // Floor felt glide pad resting cleanly at y = 0
    const glide = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, 0.004, 16),
      darkFeltMat
    );
    glide.position.set(end.x, 0.002, end.z);
    root.add(glide);
  }

  // Subtle recessed center support leg for structural realism
  const centerLeg = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.014, 0.164, 14),
    darkFeltMat
  );
  centerLeg.position.set(0, 0.082, -0.02);
  centerLeg.castShadow = true;
  root.add(centerLeg);

  // ------------------------------------------------------------
  // 2. Exposed Architectural Timber Plinth Rail
  // ------------------------------------------------------------
  const plinth = new THREE.Mesh(
    new RoundedBoxGeometry(2.14, 0.048, 0.85, 4, 0.012),
    legMat
  );
  plinth.position.set(0, 0.186, -0.01);
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  root.add(plinth);

  // ------------------------------------------------------------
  // 3. Upholstered Base Deck
  // ------------------------------------------------------------
  const deck = new THREE.Mesh(
    new RoundedBoxGeometry(2.2, 0.112, 0.9, 6, 0.028),
    fabricMat
  );
  deck.position.set(0, 0.258, 0.0);
  deck.castShadow = true;
  deck.receiveShadow = true;
  root.add(deck);

  // ------------------------------------------------------------
  // 4. Sculpted Backrest Shell (gently raked backward)
  // ------------------------------------------------------------
  const backShell = new THREE.Mesh(
    new RoundedBoxGeometry(2.18, 0.54, 0.155, 7, 0.048),
    fabricMat
  );
  backShell.position.set(0, 0.495, -0.365);
  backShell.rotation.x = -0.075;
  backShell.castShadow = true;
  backShell.receiveShadow = true;
  root.add(backShell);

  // ------------------------------------------------------------
  // 5. Pair of Sculpted Armrests with Tailored Front Piping
  // ------------------------------------------------------------
  const armPositions = [-1.025, 1.025];
  for (const ax of armPositions) {
    const sign = Math.sign(ax);
    const armGroup = new THREE.Group();
    armGroup.position.set(ax, 0.432, -0.005);
    // Subtle outward architectural splay at top
    armGroup.rotation.z = -sign * 0.035;

    const arm = new THREE.Mesh(
      new RoundedBoxGeometry(0.185, 0.415, 0.9, 7, 0.056),
      fabricMat
    );
    arm.castShadow = true;
    arm.receiveShadow = true;
    armGroup.add(arm);

    // Tailored welt seam hugging the front contour of the armrest in local coordinates
    const armPipingPts: THREE.Vector3[] = [];
    const pw = 0.066;
    const ph = 0.176;
    const pr = 0.034;
    const pz = 0.434;
    const cornersXY = [
      { cx: pw - pr, cy: ph - pr, s: 0, e: Math.PI * 0.5 },
      { cx: -(pw - pr), cy: ph - pr, s: Math.PI * 0.5, e: Math.PI },
      { cx: -(pw - pr), cy: -(ph - pr), s: Math.PI, e: Math.PI * 1.5 },
      { cx: pw - pr, cy: -(ph - pr), s: Math.PI * 1.5, e: Math.PI * 2 },
    ];
    for (const c of cornersXY) {
      for (let i = 0; i <= 4; i++) {
        const a = c.s + ((c.e - c.s) * i) / 4;
        armPipingPts.push(
          new THREE.Vector3(c.cx + Math.cos(a) * pr, c.cy + Math.sin(a) * pr, pz)
        );
      }
    }
    armGroup.add(createPipingLoop(armPipingPts, 0.0042, pipingMat));

    root.add(armGroup);
  }

  // ------------------------------------------------------------
  // 6. Three Plump Crowned Seat Cushions + Welt Piping
  // ------------------------------------------------------------
  const seatWidth = 0.614;
  const seatHeight = 0.162;
  const seatDepth = 0.77;
  const seatXs = [-0.62, 0, 0.62];

  const seatGeo = createCrownedCushionGeometry(
    seatWidth,
    seatHeight,
    seatDepth,
    0.044,
    0.022,
    0.014
  );

  for (const sx of seatXs) {
    const cushionGroup = new THREE.Group();
    cushionGroup.position.set(sx, 0.388, 0.072);

    const cushionMesh = new THREE.Mesh(seatGeo, fabricMat);
    cushionMesh.castShadow = true;
    cushionMesh.receiveShadow = true;
    cushionGroup.add(cushionMesh);

    // Top perimeter welt cord
    const topLoop = createRoundedRectLoopXZ(
      seatWidth - 0.032,
      seatDepth - 0.026,
      0.036,
      seatHeight * 0.5 - 0.012
    );
    cushionGroup.add(createPipingLoop(topLoop, 0.0042, pipingMat));

    root.add(cushionGroup);
  }

  // ------------------------------------------------------------
  // 7. Three Ergonomic Angled Back Cushions with Minimalist Tufting
  // ------------------------------------------------------------
  const backWidth = 0.604;
  const backHeight = 0.41;
  const backDepth = 0.175;
  const backGeo = createCrownedCushionGeometry(
    backWidth,
    backHeight,
    backDepth,
    0.052,
    0.014,
    0.022
  );

  const backOffsets = [
    { x: -0.616, rotY: 0.025, rotX: -0.22 },
    { x: 0, rotY: -0.008, rotX: -0.21 },
    { x: 0.616, rotY: -0.028, rotX: -0.225 },
  ];

  const tuftButtonGeo = new THREE.SphereGeometry(0.011, 14, 10);
  tuftButtonGeo.scale(1, 1, 0.45);

  for (const bo of backOffsets) {
    const bGroup = new THREE.Group();
    bGroup.position.set(bo.x, 0.625, -0.212);
    bGroup.rotation.set(bo.rotX, bo.rotY, 0);

    const backMesh = new THREE.Mesh(backGeo, fabricMat);
    backMesh.castShadow = true;
    backMesh.receiveShadow = true;
    bGroup.add(backMesh);

    // Subtle twin tailored button accents for refined tactile depth
    for (const bx of [-0.145, 0.145]) {
      const btn = new THREE.Mesh(tuftButtonGeo, pipingMat);
      btn.position.set(bx, -0.02, backDepth * 0.5 + 0.013);
      btn.castShadow = true;
      bGroup.add(btn);
    }

    root.add(bGroup);
  }

  // ------------------------------------------------------------
  // 8. Optional Styling Accents: 2 Sculpted Throw Pillows + Studio Rug
  // ------------------------------------------------------------
  if (config.showExtras) {
    const [pColorA, pColorB] = upholsterySwatch.pillowColors ?? [
      "#B87454",
      "#6B7465",
    ];

    const pillowMatA = createMaterialFromSwatch(
      {
        id: `pillow-a-${upholsterySwatch.id}`,
        name: "Accent Pillow A",
        swatchHex: pColorA,
        baseHex: pColorA,
        accentHex: pColorA,
        roughness: 0.88,
        metalness: 0,
        sheen: 0.45,
        sheenHex: "#FFFFFF",
        textureKind: "linen",
      },
      { repeat: [2.2, 2.2], bumpScale: 0.006 }
    );

    const pillowMatB = createMaterialFromSwatch(
      {
        id: `pillow-b-${upholsterySwatch.id}`,
        name: "Accent Pillow B",
        swatchHex: pColorB,
        baseHex: pColorB,
        accentHex: pColorB,
        roughness: 0.9,
        metalness: 0,
        sheen: 0.5,
        sheenHex: "#F5F1EA",
        textureKind: "boucle",
      },
      { repeat: [2.4, 2.4], bumpScale: 0.009 }
    );

    const pillowGeoLarge = createThrowPillowGeometry(0.41, 0.41, 0.145);
    const pillowGeoSmall = createThrowPillowGeometry(0.37, 0.37, 0.135);

    const leftPillow = new THREE.Mesh(pillowGeoLarge, pillowMatA);
    leftPillow.position.set(-0.69, 0.66, -0.02);
    leftPillow.rotation.set(-0.24, 0.5, 0.14);
    leftPillow.castShadow = true;
    leftPillow.receiveShadow = true;
    root.add(leftPillow);

    const rightPillow = new THREE.Mesh(pillowGeoSmall, pillowMatB);
    rightPillow.position.set(0.7, 0.645, 0.02);
    rightPillow.rotation.set(-0.26, -0.46, -0.12);
    rightPillow.castShadow = true;
    rightPillow.receiveShadow = true;
    root.add(rightPillow);

    // Subtle low-pile woven wool studio rug grounding the sofa
    const rugTex = getStudioRugTextures();
    const rugMat = new THREE.MeshStandardMaterial({
      map: rugTex.map,
      bumpMap: rugTex.bumpMap,
      bumpScale: 0.008,
      roughness: 0.95,
      metalness: 0.0,
    });
    const rug = new THREE.Mesh(
      new RoundedBoxGeometry(2.86, 0.012, 1.82, 3, 0.005),
      rugMat
    );
    rug.position.set(0, 0.006, 0.16);
    rug.receiveShadow = true;
    root.add(rug);
  }

  // Soft baked-style radial contact shadow under the sofa base
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.72, 1.48),
    new THREE.MeshBasicMaterial({
      map: getSoftContactShadowTexture(),
      transparent: true,
      opacity: config.showExtras ? 0.55 : 0.72,
      depthWrite: false,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.set(0, config.showExtras ? 0.013 : 0.002, 0.0);
  root.add(shadowPlane);

  return root;
}
