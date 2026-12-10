"use client";

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type {
  CameraPresetId,
  FurnitureConfig,
  FurnitureId,
  LightingPresetId,
} from "@/lib/furniture/catalog";
import {
  getResolvedDimensionsCm,
  getVariantSpec,
} from "@/lib/furniture/catalog";
import type { CameraPose } from "@/lib/furniture/shareConfig";
import { buildFurnitureModel } from "@/lib/three/models";
import { buildDimensionsOverlay } from "@/lib/three/dimensions";
import { disposeObject3D } from "@/lib/three/dispose";

interface LightingPalette {
  background: string;
  floor: string;
  ring: string;
  ringOpacity: number;
  shadowOpacity: number;
  exposure: number;
  envIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  keyColor: string;
  keyIntensity: number;
  keyPosition: [number, number, number];
  rimColor: string;
  rimIntensity: number;
  rimPosition: [number, number, number];
  fillColor: string;
  fillIntensity: number;
}

const LIGHTING_PALETTES: Record<LightingPresetId, LightingPalette> = {
  daylight: {
    background: "#D8D2C8",
    floor: "#CFC8BC",
    ring: "#9E9384",
    ringOpacity: 0.4,
    shadowOpacity: 0.34,
    exposure: 0.94,
    envIntensity: 0.44,
    hemiSky: "#F5F1E8",
    hemiGround: "#A99B88",
    hemiIntensity: 0.48,
    keyColor: "#FFF2DF",
    keyIntensity: 1.42,
    keyPosition: [4.4, 6.2, 4.2],
    rimColor: "#D6E2F5",
    rimIntensity: 0.52,
    rimPosition: [-4.2, 3.2, -3.8],
    fillColor: "#ECE3D6",
    fillIntensity: 0.3,
  },
  golden: {
    background: "#CFC1AE",
    floor: "#C4B49F",
    ring: "#998268",
    ringOpacity: 0.44,
    shadowOpacity: 0.38,
    exposure: 0.92,
    envIntensity: 0.4,
    hemiSky: "#F8DEC0",
    hemiGround: "#8E7258",
    hemiIntensity: 0.44,
    keyColor: "#FFC57E",
    keyIntensity: 1.75,
    keyPosition: [5.6, 3.8, 3.2],
    rimColor: "#B7C6E3",
    rimIntensity: 0.5,
    rimPosition: [-4.4, 2.8, -3.6],
    fillColor: "#EBCAA2",
    fillIntensity: 0.26,
  },
  evening: {
    background: "#14161B",
    floor: "#191C22",
    ring: "#5A606B",
    ringOpacity: 0.34,
    shadowOpacity: 0.5,
    exposure: 0.96,
    envIntensity: 0.3,
    hemiSky: "#7D93B5",
    hemiGround: "#1C1915",
    hemiIntensity: 0.42,
    keyColor: "#FFE6C9",
    keyIntensity: 1.8,
    keyPosition: [3.8, 5.8, 3.8],
    rimColor: "#D9B382",
    rimIntensity: 1.25,
    rimPosition: [-3.8, 3.0, -4.0],
    fillColor: "#6B82A6",
    fillIntensity: 0.34,
  },
};

function scaleColorLuminance(hex: string, factor: number): THREE.Color {
  const col = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  col.getHSL(hsl);
  const nextL = Math.max(0.05, Math.min(0.92, hsl.l * factor));
  col.setHSL(hsl.h, hsl.s, nextL);
  return col;
}

export interface FurnitureViewportHandle {
  getCameraPose: () => CameraPose | null;
  captureSnapshotDataUrl: () => string | null;
}

export interface FurnitureViewportProps {
  viewportRef?: Ref<FurnitureViewportHandle>;
  furnitureId: FurnitureId;
  config: FurnitureConfig;
  cameraPreset: CameraPresetId;
  cameraResetNonce: number;
  initialCameraPose?: CameraPose | null;
  customCameraPose?: CameraPose | null;
  customCameraNonce?: number;
  lightingPreset: LightingPresetId;
  brightness: number;
  autoRotate: boolean;
  showDimensions: boolean;
  desktopSidebarOpen?: boolean;
  mobileSheetOpen?: boolean;
  onCameraPoseChange?: (pose: CameraPose) => void;
}

interface SceneHandles {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  stageGroup: THREE.Group;
  modelSlot: THREE.Group;
  dimsSlot: THREE.Group;
  floorMesh: THREE.Mesh;
  shadowFloor: THREE.Mesh;
  ringMesh: THREE.Mesh;
  hemiLight: THREE.HemisphereLight;
  keyLight: THREE.DirectionalLight;
  rimLight: THREE.DirectionalLight;
  fillLight: THREE.DirectionalLight;
  camAnim: {
    active: boolean;
    progress: number;
    duration: number;
    fromPos: THREE.Vector3;
    toPos: THREE.Vector3;
    fromTarget: THREE.Vector3;
    toTarget: THREE.Vector3;
  };
  revealAnim: {
    active: boolean;
    progress: number;
    duration: number;
  };
  viewportSize: { w: number; h: number };
  viewOffset: { curX: number; curY: number; targetX: number; targetY: number };
}

function computeResponsiveFov(width: number, height: number): number {
  const aspect = width / Math.max(1, height);
  if (aspect < 1.15) {
    const scale = Math.max(0.64, aspect / 1.15);
    return Math.min(56, 36 / scale);
  }
  return 36;
}

function readCameraPose(handles: SceneHandles): CameraPose {
  const r2 = (n: number) => Math.round(n * 100) / 100;
  return {
    position: [
      r2(handles.camera.position.x),
      r2(handles.camera.position.y),
      r2(handles.camera.position.z),
    ],
    target: [
      r2(handles.controls.target.x),
      r2(handles.controls.target.y),
      r2(handles.controls.target.z),
    ],
  };
}

export function FurnitureViewport({
  viewportRef,
  furnitureId,
  config,
  cameraPreset,
  cameraResetNonce,
  initialCameraPose = null,
  customCameraPose = null,
  customCameraNonce = 0,
  lightingPreset,
  brightness,
  autoRotate,
  showDimensions,
  desktopSidebarOpen = true,
  mobileSheetOpen = false,
  onCameraPoseChange,
}: FurnitureViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const handlesRef = useRef<SceneHandles | null>(null);
  const lastModelKeyRef = useRef<string | null>(null);
  const didMountPresetRef = useRef(false);
  const panelStateRef = useRef({ desktopSidebarOpen, mobileSheetOpen });
  const onCameraPoseChangeRef = useRef(onCameraPoseChange);
  const initialStartupRef = useRef({
    furnitureId,
    variantId: config.variantId,
    chaiseSide: config.chaiseSide,
    cameraPreset,
    initialCameraPose,
  });
  const [webglError, setWebglError] = useState<string | null>(null);

  const variantSpec = getVariantSpec(furnitureId, config.variantId);

  useEffect(() => {
    onCameraPoseChangeRef.current = onCameraPoseChange;
  }, [onCameraPoseChange]);

  // Expose imperative helpers so Share modal can grab exact live camera pose & PNG snapshot
  useImperativeHandle(
    viewportRef,
    () => ({
      getCameraPose: () => {
        const h = handlesRef.current;
        return h ? readCameraPose(h) : null;
      },
      captureSnapshotDataUrl: () => {
        const h = handlesRef.current;
        if (!h) return null;
        h.renderer.render(h.scene, h.camera);
        try {
          return h.renderer.domElement.toDataURL("image/png");
        } catch {
          return null;
        }
      },
    }),
    []
  );

  // 1. Initialize Three.js Scene, Renderer, Lights, Studio Stage, and Animation Loop
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: "high-performance",
        alpha: false,
      });
    } catch {
      queueMicrotask(() => {
        setWebglError("WebGL could not be initialized in this browser.");
      });
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.outline = "none";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const initialPalette = LIGHTING_PALETTES.daylight;
    scene.background = new THREE.Color(initialPalette.background);
    scene.fog = new THREE.Fog(initialPalette.background, 12, 26);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = initialPalette.envIntensity;

    // Resolve initial camera position directly from shared URL pose or initial preset
    const startup = initialStartupRef.current;
    const startVariant = getVariantSpec(startup.furnitureId, startup.variantId);
    const startPreset =
      startVariant.cameraPresets.find((p) => p.id === startup.cameraPreset) ??
      startVariant.cameraPresets[0];
    const startFlipX =
      startVariant.supportsChaiseSide && startup.chaiseSide === "right" ? -1 : 1;

    const camera = new THREE.PerspectiveCamera(
      computeResponsiveFov(width, height),
      width / height,
      0.1,
      55
    );
    const controls = new OrbitControls(camera, renderer.domElement);

    if (startup.initialCameraPose) {
      camera.position.set(...startup.initialCameraPose.position);
      controls.target.set(...startup.initialCameraPose.target);
    } else {
      camera.position.set(
        startPreset.position[0] * startFlipX,
        startPreset.position[1],
        startPreset.position[2]
      );
      controls.target.set(
        startPreset.target[0] * startFlipX,
        startPreset.target[1],
        startPreset.target[2]
      );
    }

    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.rotateSpeed = 0.72;
    controls.zoomSpeed = 0.85;
    controls.panSpeed = 0.65;
    controls.minDistance = 1.25;
    controls.maxDistance = 11.5;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.minPolarAngle = 0.12;
    controls.autoRotate = false;
    controls.autoRotateSpeed = 0.8;
    controls.update();

    const hemiLight = new THREE.HemisphereLight(
      initialPalette.hemiSky,
      initialPalette.hemiGround,
      initialPalette.hemiIntensity
    );
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(
      initialPalette.keyColor,
      initialPalette.keyIntensity
    );
    keyLight.position.set(...initialPalette.keyPosition);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 1.0;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.camera.left = -4.5;
    keyLight.shadow.camera.right = 4.5;
    keyLight.shadow.camera.top = 4.5;
    keyLight.shadow.camera.bottom = -4.5;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.022;
    keyLight.shadow.radius = 3.0;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(
      initialPalette.rimColor,
      initialPalette.rimIntensity
    );
    rimLight.position.set(...initialPalette.rimPosition);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(
      initialPalette.fillColor,
      initialPalette.fillIntensity
    );
    fillLight.position.set(-3.6, 2.5, 4.0);
    scene.add(fillLight);

    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    const floorMesh = new THREE.Mesh(
      new THREE.CircleGeometry(22, 72),
      new THREE.MeshStandardMaterial({
        color: initialPalette.floor,
        roughness: 0.94,
        metalness: 0.0,
      })
    );
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -0.002;
    stageGroup.add(floorMesh);

    const shadowFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 18),
      new THREE.ShadowMaterial({
        opacity: initialPalette.shadowOpacity,
        color: new THREE.Color("#14110D"),
      })
    );
    shadowFloor.rotation.x = -Math.PI / 2;
    shadowFloor.position.y = 0.0;
    shadowFloor.receiveShadow = true;
    stageGroup.add(shadowFloor);

    const ringMesh = new THREE.Mesh(
      new THREE.RingGeometry(2.54, 2.558, 108),
      new THREE.MeshBasicMaterial({
        color: initialPalette.ring,
        transparent: true,
        opacity: initialPalette.ringOpacity,
        side: THREE.DoubleSide,
      })
    );
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.001;
    stageGroup.add(ringMesh);

    const modelSlot = new THREE.Group();
    scene.add(modelSlot);

    const dimsSlot = new THREE.Group();
    scene.add(dimsSlot);

    const handles: SceneHandles = {
      renderer,
      scene,
      camera,
      controls,
      stageGroup,
      modelSlot,
      dimsSlot,
      floorMesh,
      shadowFloor,
      ringMesh,
      hemiLight,
      keyLight,
      rimLight,
      fillLight,
      camAnim: {
        active: false,
        progress: 1,
        duration: 0.68,
        fromPos: new THREE.Vector3(),
        toPos: new THREE.Vector3(),
        fromTarget: new THREE.Vector3(),
        toTarget: new THREE.Vector3(),
      },
      revealAnim: {
        active: false,
        progress: 1,
        duration: 0.36,
      },
      viewportSize: { w: width, h: height },
      viewOffset: {
        curX: panelStateRef.current.desktopSidebarOpen && width >= 1024 ? 174 : 0,
        curY:
          panelStateRef.current.mobileSheetOpen && width < 1024
            ? Math.round(height * 0.21)
            : 0,
        targetX:
          panelStateRef.current.desktopSidebarOpen && width >= 1024 ? 174 : 0,
        targetY:
          panelStateRef.current.mobileSheetOpen && width < 1024
            ? Math.round(height * 0.21)
            : 0,
      },
    };
    handlesRef.current = handles;

    if (handles.viewOffset.curX !== 0 || handles.viewOffset.curY !== 0) {
      camera.setViewOffset(
        width,
        height,
        handles.viewOffset.curX,
        handles.viewOffset.curY,
        width,
        height
      );
    }

    const onControlStart = () => {
      handles.camAnim.active = false;
    };
    const onControlEnd = () => {
      if (!handles.camAnim.active) {
        onCameraPoseChangeRef.current?.(readCameraPose(handles));
      }
    };
    controls.addEventListener("start", onControlStart);
    controls.addEventListener("end", onControlEnd);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(1, Math.floor(entry.contentRect.width));
        const h = Math.max(1, Math.floor(entry.contentRect.height));
        handles.viewportSize.w = w;
        handles.viewportSize.h = h;
        handles.viewOffset.targetX =
          panelStateRef.current.desktopSidebarOpen && w >= 1024 ? 174 : 0;
        handles.viewOffset.targetY =
          panelStateRef.current.mobileSheetOpen && w < 1024
            ? Math.round(h * 0.21)
            : 0;
        camera.fov = computeResponsiveFov(w, h);
        camera.aspect = w / h;
        if (
          Math.abs(handles.viewOffset.curX) > 0.5 ||
          Math.abs(handles.viewOffset.curY) > 0.5
        ) {
          camera.setViewOffset(
            w,
            h,
            handles.viewOffset.curX,
            handles.viewOffset.curY,
            w,
            h
          );
        } else {
          camera.clearViewOffset();
        }
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      }
    });
    resizeObserver.observe(container);

    let rafId = 0;
    let prevTime = performance.now();

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;

      if (handles.camAnim.active) {
        handles.camAnim.progress = Math.min(
          1,
          handles.camAnim.progress + dt / handles.camAnim.duration
        );
        const t = 1 - Math.pow(1 - handles.camAnim.progress, 3);
        camera.position.lerpVectors(
          handles.camAnim.fromPos,
          handles.camAnim.toPos,
          t
        );
        controls.target.lerpVectors(
          handles.camAnim.fromTarget,
          handles.camAnim.toTarget,
          t
        );
        if (handles.camAnim.progress >= 1) {
          handles.camAnim.active = false;
        }
      }

      if (handles.revealAnim.active) {
        handles.revealAnim.progress = Math.min(
          1,
          handles.revealAnim.progress + dt / handles.revealAnim.duration
        );
        const t = 1 - Math.pow(1 - handles.revealAnim.progress, 3);
        const scale = 0.968 + 0.032 * t;
        modelSlot.scale.setScalar(scale);
        modelSlot.position.y = (1 - t) * -0.024;
        if (handles.revealAnim.progress >= 1) {
          modelSlot.scale.setScalar(1);
          modelSlot.position.y = 0;
          handles.revealAnim.active = false;
        }
      }

      // Smoothly glide camera optical center away from open floating glass sidebar/drawer
      const vo = handles.viewOffset;
      if (
        Math.abs(vo.curX - vo.targetX) > 0.25 ||
        Math.abs(vo.curY - vo.targetY) > 0.25
      ) {
        const alpha = 1 - Math.exp(-dt * 9.5);
        vo.curX += (vo.targetX - vo.curX) * alpha;
        vo.curY += (vo.targetY - vo.curY) * alpha;
        const { w, h } = handles.viewportSize;
        if (Math.abs(vo.curX) < 0.35 && Math.abs(vo.curY) < 0.35) {
          vo.curX = 0;
          vo.curY = 0;
          camera.clearViewOffset();
        } else {
          camera.setViewOffset(w, h, vo.curX, vo.curY, w, h);
        }
      }

      controls.update();
      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.removeEventListener("start", onControlStart);
      controls.removeEventListener("end", onControlEnd);
      controls.dispose();
      disposeObject3D(modelSlot);
      disposeObject3D(dimsSlot);
      disposeObject3D(stageGroup);
      envRT.dispose();
      pmremGenerator.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      handlesRef.current = null;
    };
  }, []);

  // 2. Rebuild active 3D furniture model whenever furniture/variant/config changes
  useEffect(() => {
    const handles = handlesRef.current;
    if (!handles) return;

    while (handles.modelSlot.children.length > 0) {
      const child = handles.modelSlot.children[0];
      handles.modelSlot.remove(child);
      disposeObject3D(child);
    }

    const model = buildFurnitureModel(furnitureId, config);
    handles.modelSlot.add(model);

    const modelKey = `${furnitureId}:${config.variantId}`;
    if (lastModelKeyRef.current !== null && lastModelKeyRef.current !== modelKey) {
      handles.revealAnim.active = true;
      handles.revealAnim.progress = 0;
    }
    lastModelKeyRef.current = modelKey;
  }, [furnitureId, config]);

  // 3. Update 3D architectural dimension guides
  useEffect(() => {
    const handles = handlesRef.current;
    if (!handles) return;

    while (handles.dimsSlot.children.length > 0) {
      const child = handles.dimsSlot.children[0];
      handles.dimsSlot.remove(child);
      disposeObject3D(child);
    }

    if (showDimensions) {
      const dims = getResolvedDimensionsCm(furnitureId, config);
      const overlay = buildDimensionsOverlay({
        widthCm: dims.width,
        depthCm: dims.depth,
        heightCm: dims.height,
        darkMode: lightingPreset === "evening" || brightness <= 0.52,
      });
      handles.dimsSlot.add(overlay);
    }
  }, [furnitureId, config, showDimensions, lightingPreset, brightness]);

  // 4. Apply Studio Lighting Environment Mood + Real-Time Brightness Controller
  useEffect(() => {
    const handles = handlesRef.current;
    if (!handles) return;

    const palette = LIGHTING_PALETTES[lightingPreset];
    // Scale scene backdrop, lights, environment, and exposure smoothly together
    // so lowering brightness genuinely calms bright studio walls & highlights
    const bgScale =
      lightingPreset === "evening"
        ? 0.75 + brightness * 0.3
        : 0.42 + brightness * 0.65;
    const bgColor = scaleColorLuminance(palette.background, bgScale);
    const floorColor = scaleColorLuminance(palette.floor, bgScale);

    handles.scene.background = bgColor;
    if (handles.scene.fog instanceof THREE.Fog) {
      handles.scene.fog.color.copy(bgColor);
    }

    const lightScale = 0.25 + brightness * 0.85;
    handles.scene.environmentIntensity = palette.envIntensity * lightScale;
    handles.renderer.toneMappingExposure =
      palette.exposure * (0.45 + brightness * 0.65);

    const floorMat = handles.floorMesh.material as THREE.MeshStandardMaterial;
    floorMat.color.copy(floorColor);

    const shadowMat = handles.shadowFloor.material as THREE.ShadowMaterial;
    shadowMat.opacity = palette.shadowOpacity;

    const ringMat = handles.ringMesh.material as THREE.MeshBasicMaterial;
    ringMat.color.set(palette.ring);
    ringMat.opacity = palette.ringOpacity;

    handles.hemiLight.color.set(palette.hemiSky);
    handles.hemiLight.groundColor.set(palette.hemiGround);
    handles.hemiLight.intensity = palette.hemiIntensity * lightScale;

    handles.keyLight.color.set(palette.keyColor);
    handles.keyLight.intensity = palette.keyIntensity * lightScale;
    handles.keyLight.position.set(...palette.keyPosition);

    handles.rimLight.color.set(palette.rimColor);
    handles.rimLight.intensity = palette.rimIntensity * lightScale;
    handles.rimLight.position.set(...palette.rimPosition);

    handles.fillLight.color.set(palette.fillColor);
    handles.fillLight.intensity = palette.fillIntensity * lightScale;
  }, [lightingPreset, brightness]);

  // 5. Smoothly animate camera on preset / variant / reset changes (skipping initial shared-link mount)
  useEffect(() => {
    if (!didMountPresetRef.current) {
      didMountPresetRef.current = true;
      return;
    }
    const handles = handlesRef.current;
    if (!handles) return;

    const preset =
      variantSpec.cameraPresets.find((p) => p.id === cameraPreset) ??
      variantSpec.cameraPresets[0];

    const flipCamX =
      variantSpec.supportsChaiseSide && config.chaiseSide === "right" ? -1 : 1;

    handles.camAnim.fromPos.copy(handles.camera.position);
    handles.camAnim.toPos.set(
      preset.position[0] * flipCamX,
      preset.position[1],
      preset.position[2]
    );
    handles.camAnim.fromTarget.copy(handles.controls.target);
    handles.camAnim.toTarget.set(
      preset.target[0] * flipCamX,
      preset.target[1],
      preset.target[2]
    );
    handles.camAnim.progress = 0;
    handles.camAnim.active = true;
  }, [
    furnitureId,
    variantSpec,
    cameraPreset,
    cameraResetNonce,
    config.chaiseSide,
  ]);

  // 6. Smoothly animate camera to an imported custom shared camera pose
  useEffect(() => {
    if (!customCameraNonce || !customCameraPose) return;
    const handles = handlesRef.current;
    if (!handles) return;

    handles.camAnim.fromPos.copy(handles.camera.position);
    handles.camAnim.toPos.set(...customCameraPose.position);
    handles.camAnim.fromTarget.copy(handles.controls.target);
    handles.camAnim.toTarget.set(...customCameraPose.target);
    handles.camAnim.progress = 0;
    handles.camAnim.active = true;
  }, [customCameraPose, customCameraNonce]);

  // 7. Toggle Auto-Rotate smoothly
  useEffect(() => {
    const handles = handlesRef.current;
    if (!handles) return;
    handles.controls.autoRotate = autoRotate;
  }, [autoRotate]);

  // 8. Smoothly update optical framing offset whenever floating sidebar/drawer toggles
  useEffect(() => {
    panelStateRef.current = { desktopSidebarOpen, mobileSheetOpen };
    const handles = handlesRef.current;
    if (!handles) return;
    const { w, h } = handles.viewportSize;
    handles.viewOffset.targetX = desktopSidebarOpen && w >= 1024 ? 174 : 0;
    handles.viewOffset.targetY =
      mobileSheetOpen && w < 1024 ? Math.round(h * 0.21) : 0;
  }, [desktopSidebarOpen, mobileSheetOpen]);

  if (webglError) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#F3EFE8] p-6 text-center text-stone-700">
        <div className="max-w-md rounded-2xl border border-stone-300 bg-white/80 p-6 shadow-sm">
          <p className="font-medium text-stone-900">3D Viewport Unavailable</p>
          <p className="mt-2 text-sm text-stone-600">{webglError}</p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="h-full w-full cursor-grab touch-none active:cursor-grabbing select-none"
      aria-label={`Interactive 3D view of ${variantSpec.name}`}
    />
  );
}
