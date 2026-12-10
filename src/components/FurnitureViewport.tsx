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
import { getVariantSpec } from "@/lib/furniture/catalog";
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
    background: "#F3EFE8",
    floor: "#EEE9E0",
    ring: "#B9AEA0",
    ringOpacity: 0.38,
    shadowOpacity: 0.24,
    exposure: 1.06,
    envIntensity: 0.68,
    hemiSky: "#FFFDF8",
    hemiGround: "#D6CBB9",
    hemiIntensity: 0.86,
    keyColor: "#FFF6E8",
    keyIntensity: 2.1,
    keyPosition: [4.4, 6.2, 4.2],
    rimColor: "#E4EEFF",
    rimIntensity: 0.9,
    rimPosition: [-4.2, 3.2, -3.8],
    fillColor: "#F6EFE6",
    fillIntensity: 0.58,
  },
  golden: {
    background: "#EDE2D3",
    floor: "#E6D8C5",
    ring: "#B39B7E",
    ringOpacity: 0.42,
    shadowOpacity: 0.3,
    exposure: 1.03,
    envIntensity: 0.56,
    hemiSky: "#FFE8C8",
    hemiGround: "#B39272",
    hemiIntensity: 0.72,
    keyColor: "#FFCC8C",
    keyIntensity: 2.55,
    keyPosition: [5.6, 3.8, 3.2],
    rimColor: "#C8D5F0",
    rimIntensity: 0.78,
    rimPosition: [-4.4, 2.8, -3.6],
    fillColor: "#F7D9B4",
    fillIntensity: 0.44,
  },
  evening: {
    background: "#16181D",
    floor: "#1B1E24",
    ring: "#636873",
    ringOpacity: 0.32,
    shadowOpacity: 0.48,
    exposure: 1.06,
    envIntensity: 0.36,
    hemiSky: "#8DA4C7",
    hemiGround: "#211E1A",
    hemiIntensity: 0.5,
    keyColor: "#FFECDA",
    keyIntensity: 2.25,
    keyPosition: [3.8, 5.8, 3.8],
    rimColor: "#D9B382",
    rimIntensity: 1.45,
    rimPosition: [-3.8, 3.0, -4.0],
    fillColor: "#7890B5",
    fillIntensity: 0.45,
  },
};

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
  autoRotate: boolean;
  showDimensions: boolean;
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
  autoRotate,
  showDimensions,
  onCameraPoseChange,
}: FurnitureViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const handlesRef = useRef<SceneHandles | null>(null);
  const lastModelKeyRef = useRef<string | null>(null);
  const didMountPresetRef = useRef(false);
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

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 55);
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
    controls.maxDistance = 9.8;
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
    keyLight.shadow.camera.far = 18;
    keyLight.shadow.camera.left = -3.8;
    keyLight.shadow.camera.right = 3.8;
    keyLight.shadow.camera.top = 3.8;
    keyLight.shadow.camera.bottom = -3.8;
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
    };
    handlesRef.current = handles;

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
        camera.aspect = w / h;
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
      const dims = variantSpec.dimensionsCm;
      const overlay = buildDimensionsOverlay({
        widthCm: dims.width,
        depthCm: dims.depth,
        heightCm: dims.height,
        darkMode: lightingPreset === "evening",
      });
      handles.dimsSlot.add(overlay);
    }
  }, [variantSpec, showDimensions, lightingPreset]);

  // 4. Apply Studio Lighting Environment Mood
  useEffect(() => {
    const handles = handlesRef.current;
    if (!handles) return;

    const palette = LIGHTING_PALETTES[lightingPreset];
    handles.scene.background = new THREE.Color(palette.background);
    if (handles.scene.fog instanceof THREE.Fog) {
      handles.scene.fog.color.set(palette.background);
    }
    handles.scene.environmentIntensity = palette.envIntensity;
    handles.renderer.toneMappingExposure = palette.exposure;

    const floorMat = handles.floorMesh.material as THREE.MeshStandardMaterial;
    floorMat.color.set(palette.floor);

    const shadowMat = handles.shadowFloor.material as THREE.ShadowMaterial;
    shadowMat.opacity = palette.shadowOpacity;

    const ringMat = handles.ringMesh.material as THREE.MeshBasicMaterial;
    ringMat.color.set(palette.ring);
    ringMat.opacity = palette.ringOpacity;

    handles.hemiLight.color.set(palette.hemiSky);
    handles.hemiLight.groundColor.set(palette.hemiGround);
    handles.hemiLight.intensity = palette.hemiIntensity;

    handles.keyLight.color.set(palette.keyColor);
    handles.keyLight.intensity = palette.keyIntensity;
    handles.keyLight.position.set(...palette.keyPosition);

    handles.rimLight.color.set(palette.rimColor);
    handles.rimLight.intensity = palette.rimIntensity;
    handles.rimLight.position.set(...palette.rimPosition);

    handles.fillLight.color.set(palette.fillColor);
    handles.fillLight.intensity = palette.fillIntensity;
  }, [lightingPreset]);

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
      className="h-full w-full cursor-grab active:cursor-grabbing select-none"
      aria-label={`Interactive 3D view of ${variantSpec.name}`}
    />
  );
}
