"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Camera,
  Check,
  ChevronDown,
  FlipHorizontal2,
  Lightbulb,
  Link2,
  Moon,
  PanelRightClose,
  PanelRightOpen,
  RotateCcw,
  RotateCw,
  Ruler,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Sun,
  SunDim,
  Sunset,
} from "lucide-react";
import {
  FURNITURE_CATALOG,
  FURNITURE_LIST,
  LED_TONE_OPTIONS,
  METAL_HARDWARE_SWATCHES,
  SOFA_UPHOLSTERY_SWATCHES,
  getMetalSwatchById,
  getResolvedDimensionsCm,
  getSwatchById,
  getVariantSpec,
  isGlassFinishId,
  type CameraPresetId,
  type ChairBackStyle,
  type ChaiseSide,
  type DiningSeatCount,
  type FurnitureConfig,
  type FurnitureId,
  type FurnitureVariantId,
  type GlassCenterDesign,
  type LightingPresetId,
  type SofaBackStyle,
  type SofaBayCount,
  type TimberProfile,
} from "@/lib/furniture/catalog";
import {
  buildShareSearchParams,
  buildShareUrl,
  DEFAULT_BRIGHTNESS,
  getDefaultStudioState,
  MAX_BRIGHTNESS,
  MIN_BRIGHTNESS,
  parseShareSearchParams,
  type CameraPose,
  type ShareableStudioState,
} from "@/lib/furniture/shareConfig";
import {
  FurnitureViewport,
  type FurnitureViewportHandle,
} from "@/components/FurnitureViewport";
import { ShareConfigModal } from "@/components/ShareConfigModal";

function SofaSilhouetteIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M5 9V5.5C5 4.4 5.9 3.5 7 3.5H21C22.1 3.5 23 4.4 23 5.5V9" />
      <path d="M3.5 9.5C3.5 8.7 4.2 8 5 8H6.5C7.3 8 8 8.7 8 9.5V12H20V9.5C20 8.7 20.7 8 21.5 8H23C23.8 8 24.5 8.7 24.5 9.5V14.5C24.5 15.1 24 15.5 23.5 15.5H4.5C4 15.5 3.5 15.1 3.5 14.5V9.5Z" />
      <path d="M6.5 15.5L5.8 18" />
      <path d="M21.5 15.5L22.2 18" />
    </svg>
  );
}

function DiningTableSilhouetteIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="2.5" y="5" width="23" height="3" rx="1.2" />
      <path d="M7.5 8L5.5 17.5" />
      <path d="M20.5 8L22.5 17.5" />
      <path d="M6.6 13.5H21.4" />
    </svg>
  );
}

const LIGHTING_OPTIONS: Array<{
  id: LightingPresetId;
  label: string;
  icon: typeof Sun;
}> = [
  { id: "daylight", label: "Daylight", icon: Sun },
  { id: "golden", label: "Golden", icon: Sunset },
  { id: "evening", label: "Evening", icon: Moon },
];

const SOFA_BACK_LABELS: Array<{ id: SofaBackStyle; label: string }> = [
  { id: "smooth", label: "Smooth" },
  { id: "ribbed", label: "Ribbed" },
  { id: "tufted", label: "Tufted" },
];

const TIMBER_BULK_LABELS: Array<{ id: TimberProfile; label: string }> = [
  { id: "standard", label: "Standard" },
  { id: "heavy", label: "Heavy" },
  { id: "massive", label: "Massive" },
];

const CHAIR_BACK_LABELS: Array<{ id: ChairBackStyle; label: string }> = [
  { id: "medallion-slat", label: "Medallion" },
  { id: "fluted-solid", label: "Fluted" },
  { id: "upholstered-pad", label: "Padded" },
];

const GLASS_DESIGN_LABELS: Array<{ id: GlassCenterDesign; label: string }> = [
  { id: "medallion-lattice", label: "Medallion" },
  { id: "carved-floral", label: "Lotus" },
  { id: "fluted-gallery", label: "Fluted" },
];

export function FurnitureStudio() {
  const searchParams = useSearchParams();
  const viewportRef = useRef<FurnitureViewportHandle | null>(null);

  const [initialState] = useState<ShareableStudioState>(() => {
    const hasParams =
      searchParams.has("item") ||
      searchParams.has("v") ||
      searchParams.has("p") ||
      searchParams.has("light") ||
      searchParams.has("b") ||
      searchParams.has("cam");
    return hasParams
      ? parseShareSearchParams(searchParams)
      : getDefaultStudioState();
  });

  const [selectedId, setSelectedId] = useState<FurnitureId>(
    initialState.furnitureId
  );
  const [configs, setConfigs] = useState<Record<FurnitureId, FurnitureConfig>>(
    () => ({
      sofa:
        initialState.furnitureId === "sofa"
          ? { ...initialState.config }
          : { ...FURNITURE_CATALOG.sofa.defaultConfig },
      "dining-table":
        initialState.furnitureId === "dining-table"
          ? { ...initialState.config }
          : { ...FURNITURE_CATALOG["dining-table"].defaultConfig },
    })
  );
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>(
    initialState.cameraPreset
  );
  const [cameraResetNonce, setCameraResetNonce] = useState(0);
  const [liveCameraPose, setLiveCameraPose] = useState<CameraPose | null>(
    initialState.cameraPose
  );
  const [customCameraPose, setCustomCameraPose] = useState<CameraPose | null>(
    null
  );
  const [customCameraNonce, setCustomCameraNonce] = useState(0);
  const [lightingPreset, setLightingPreset] = useState<LightingPresetId>(
    initialState.lightingPreset
  );
  const [brightness, setBrightness] = useState<number>(initialState.brightness);
  const [autoRotate, setAutoRotate] = useState(initialState.autoRotate);
  const [showDimensions, setShowDimensions] = useState(
    initialState.showDimensions
  );
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const activeSpec = FURNITURE_CATALOG[selectedId];
  const activeConfig = configs[selectedId];
  const activeVariant = getVariantSpec(selectedId, activeConfig.variantId);
  const resolvedDims = getResolvedDimensionsCm(selectedId, activeConfig);

  const primarySwatch = getSwatchById(
    activeSpec.primarySwatches,
    activeConfig.primaryFinishId
  );
  const secondarySwatch = getSwatchById(
    activeSpec.secondarySwatches,
    activeConfig.secondaryFinishId
  );
  const metalSwatch = getMetalSwatchById(activeConfig.metalFinishId);
  const chairSwatch = getSwatchById(
    SOFA_UPHOLSTERY_SWATCHES,
    activeConfig.chairCushionId
  );

  const isDark = lightingPreset === "evening" || brightness <= 0.52;

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2600);
  }, []);

  const currentShareState: ShareableStudioState = useMemo(
    () => ({
      furnitureId: selectedId,
      config: activeConfig,
      lightingPreset,
      brightness,
      autoRotate,
      showDimensions,
      cameraPreset,
      cameraPose: liveCameraPose,
    }),
    [
      selectedId,
      activeConfig,
      lightingPreset,
      brightness,
      autoRotate,
      showDimensions,
      cameraPreset,
      liveCameraPose,
    ]
  );

  // Continuously keep browser URL in sync with everything the user sees & changes
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = buildShareSearchParams(currentShareState, {
      includeCamera: Boolean(currentShareState.cameraPose),
    });
    const nextSearch = params.toString();
    const nextUrl = nextSearch
      ? `${window.location.pathname}?${nextSearch}`
      : window.location.pathname;
    if (window.location.pathname + window.location.search !== nextUrl) {
      window.history.replaceState(null, "", nextUrl);
    }
  }, [currentShareState]);

  const handleSelectFurniture = useCallback((id: FurnitureId) => {
    setSelectedId(id);
    setCameraPreset("hero");
    setLiveCameraPose(null);
    setCameraResetNonce((n) => n + 1);
  }, []);

  const handleSelectVariant = useCallback(
    (variantId: FurnitureVariantId) => {
      const nextVariant = getVariantSpec(selectedId, variantId);
      setConfigs((prev) => ({
        ...prev,
        [selectedId]: {
          ...prev[selectedId],
          variantId,
          primaryFinishId: nextVariant.defaultPrimaryFinishId,
          secondaryFinishId: nextVariant.defaultSecondaryFinishId,
          metalFinishId: nextVariant.defaultMetalFinishId,
          showExtras: nextVariant.defaultShowExtras,
          sofaBays: nextVariant.defaultSofaBays,
          sofaBackStyle: nextVariant.defaultSofaBackStyle,
          tableSeats: nextVariant.defaultTableSeats,
          timberProfile: nextVariant.defaultTimberProfile,
          chairBackStyle: nextVariant.defaultChairBackStyle,
          chairCushionId: nextVariant.defaultChairCushionId,
          glassCenterDesign: nextVariant.defaultGlassCenterDesign,
        },
      }));
      setCameraPreset("hero");
      setLiveCameraPose(null);
      setCameraResetNonce((n) => n + 1);
    },
    [selectedId]
  );

  const handleSelectCameraPreset = useCallback((preset: CameraPresetId) => {
    setCameraPreset(preset);
    setLiveCameraPose(null);
    setCameraResetNonce((n) => n + 1);
  }, []);

  const handleResetView = useCallback(() => {
    setCameraPreset("hero");
    setLiveCameraPose(null);
    setCameraResetNonce((n) => n + 1);
  }, []);

  const updateActiveConfig = useCallback(
    (patch: Partial<FurnitureConfig>) => {
      if (patch.chaiseSide) {
        setLiveCameraPose(null);
      }
      setConfigs((prev) => ({
        ...prev,
        [selectedId]: {
          ...prev[selectedId],
          ...patch,
        },
      }));
    },
    [selectedId]
  );

  const handleOpenShareModal = useCallback(() => {
    const exactPose = viewportRef.current?.getCameraPose();
    if (exactPose) {
      setLiveCameraPose(exactPose);
    }
    setShareModalOpen(true);
  }, []);

  const handleQuickCopyLink = useCallback(async () => {
    const exactPose = viewportRef.current?.getCameraPose() ?? liveCameraPose;
    const stateToCopy: ShareableStudioState = {
      ...currentShareState,
      cameraPose: exactPose,
    };
    const url = buildShareUrl(stateToCopy, { includeCamera: true });
    try {
      await navigator.clipboard.writeText(url);
      showToast("Shareable 3D link copied to clipboard");
    } catch {
      handleOpenShareModal();
    }
  }, [currentShareState, liveCameraPose, showToast, handleOpenShareModal]);

  const handleImportState = useCallback(
    (imported: ShareableStudioState) => {
      setSelectedId(imported.furnitureId);
      setConfigs((prev) => ({
        ...prev,
        [imported.furnitureId]: { ...imported.config },
      }));
      setLightingPreset(imported.lightingPreset);
      setBrightness(imported.brightness);
      setAutoRotate(imported.autoRotate);
      setShowDimensions(imported.showDimensions);
      setCameraPreset(imported.cameraPreset);

      if (imported.cameraPose) {
        setLiveCameraPose(imported.cameraPose);
        setCustomCameraPose(imported.cameraPose);
        setCustomCameraNonce((n) => n + 1);
      } else {
        setLiveCameraPose(null);
        setCameraResetNonce((n) => n + 1);
      }
      showToast("Loaded shared 3D configuration");
    },
    [showToast]
  );

  const handleCaptureSnapshot = useCallback(() => {
    return viewportRef.current?.captureSnapshotDataUrl() ?? null;
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        shareModalOpen ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === "1") handleSelectFurniture("sofa");
      else if (e.key === "2") handleSelectFurniture("dining-table");
      else if (e.key.toLowerCase() === "r") handleResetView();
      else if (e.key.toLowerCase() === "d") setShowDimensions((v) => !v);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [shareModalOpen, handleSelectFurniture, handleResetView]);

  const glassClass = isDark
    ? "bg-[#1A1C22]/84 border-white/12 text-stone-100 shadow-[0_10px_32px_rgba(0,0,0,0.45)]"
    : "bg-[#FAF8F4]/88 border-stone-900/10 text-stone-900 shadow-[0_10px_28px_rgba(32,26,18,0.08)]";

  const dockedPanelClass = isDark
    ? "bg-[#17191F] border-white/10 text-stone-100"
    : "bg-[#F8F5F0] border-stone-900/10 text-stone-900";

  const subtleTextClass = isDark ? "text-stone-400" : "text-stone-500";
  const dividerClass = isDark ? "border-white/10" : "border-stone-900/8";
  const pillActiveClass = isDark
    ? "bg-stone-100 text-stone-950 shadow-sm"
    : "bg-stone-900 text-[#FAF8F4] shadow-sm";
  const pillIdleClass = isDark
    ? "text-stone-300 hover:bg-white/8 hover:text-white"
    : "text-stone-600 hover:bg-stone-900/6 hover:text-stone-950";
  const segBgClass = isDark
    ? "border-white/10 bg-white/[0.04]"
    : "border-stone-900/10 bg-stone-900/[0.04]";

  return (
    <main className="flex h-dvh w-screen flex-col overflow-hidden lg:flex-row">
      {/* ================================================================
          1. MOBILE / TABLET DEDICATED TOP BAR (docked ABOVE 3D canvas)
         ================================================================ */}
      <header
        className={`flex shrink-0 items-center justify-between gap-2 border-b px-3 py-2 transition-colors duration-300 lg:hidden ${dockedPanelClass}`}
      >
        <div className="flex min-w-0 items-center gap-2">
          <div
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[11px] font-semibold tracking-wider ${
              isDark
                ? "bg-stone-100 text-stone-950"
                : "bg-stone-900 text-[#FAF8F4]"
            }`}
          >
            AF
          </div>

          <nav
            aria-label="Select furniture category"
            className={`inline-flex items-center gap-1 rounded-xl border p-0.5 ${segBgClass}`}
          >
            {FURNITURE_LIST.map((item) => {
              const isSelected = item.id === selectedId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectFurniture(item.id)}
                  aria-pressed={isSelected}
                  className={`flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all ${
                    isSelected ? pillActiveClass : pillIdleClass
                  }`}
                >
                  {item.id === "sofa" ? (
                    <SofaSilhouetteIcon className="h-4 w-5 shrink-0" />
                  ) : (
                    <DiningTableSilhouetteIcon className="h-4 w-5 shrink-0" />
                  )}
                  <span>{item.id === "sofa" ? "Sofa" : "Dining"}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={handleOpenShareModal}
            aria-label="Share configuration"
            className={`flex cursor-pointer items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-all ${segBgClass} ${pillIdleClass}`}
          >
            <Share2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Share</span>
          </button>

          <button
            type="button"
            onClick={() => setInspectorOpen((v) => !v)}
            aria-expanded={inspectorOpen}
            className={`flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-all ${
              inspectorOpen ? pillActiveClass : `${segBgClass} border`
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>{inspectorOpen ? "Full 3D" : "Customize"}</span>
          </button>
        </div>
      </header>

      {/* ================================================================
          2. DEDICATED NON-OVERLAPPING 3D VIEWPORT STAGE
         ================================================================ */}
      <section
        aria-label="Interactive 3D Furniture Stage"
        className="relative min-h-0 min-w-0 flex-1 overflow-hidden"
      >
        <FurnitureViewport
          viewportRef={viewportRef}
          furnitureId={selectedId}
          config={activeConfig}
          cameraPreset={cameraPreset}
          cameraResetNonce={cameraResetNonce}
          initialCameraPose={initialState.cameraPose}
          customCameraPose={customCameraPose}
          customCameraNonce={customCameraNonce}
          lightingPreset={lightingPreset}
          brightness={brightness}
          autoRotate={autoRotate}
          showDimensions={showDimensions}
          onCameraPoseChange={setLiveCameraPose}
        />

        {/* Subtle Floating Toast Feedback */}
        {toastMessage && (
          <div className="pointer-events-none absolute top-3 left-1/2 z-40 -translate-x-1/2 lg:top-20">
            <div
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap backdrop-blur-xl ${glassClass}`}
            >
              <Check className="h-3.5 w-3.5 text-emerald-500" />
              <span>{toastMessage}</span>
            </div>
          </div>
        )}

        {/* Desktop Floating Top Controls (strictly inside 3D stage, NEVER overlaps sidebar!) */}
        <header className="pointer-events-none absolute inset-x-0 top-0 z-20 hidden items-start justify-between gap-3 p-4 lg:flex xl:p-5">
          {/* Left: Editorial Brand + Sofa / Dining Switcher */}
          <div className="pointer-events-auto flex items-center gap-2.5">
            <div
              className={`flex items-center gap-2.5 rounded-2xl border px-3.5 py-2 backdrop-blur-xl transition-colors duration-300 ${glassClass}`}
            >
              <div
                className={`flex h-7 w-7 items-center justify-center rounded-xl text-[11px] font-semibold tracking-wider ${
                  isDark
                    ? "bg-stone-100 text-stone-950"
                    : "bg-stone-900 text-[#FAF8F4]"
                }`}
              >
                AF
              </div>
              <div className="leading-tight">
                <h1 className="font-serif text-base font-semibold tracking-wide">
                  Atelier Forma
                </h1>
                <p
                  className={`text-[9px] font-medium tracking-[0.18em] uppercase ${subtleTextClass}`}
                >
                  3D Studio
                </p>
              </div>
            </div>

            <nav
              aria-label="Select furniture category desktop"
              className={`inline-flex items-center gap-1 rounded-2xl border p-1 backdrop-blur-xl transition-colors duration-300 ${glassClass}`}
            >
              {FURNITURE_LIST.map((item) => {
                const isSelected = item.id === selectedId;
                const currentItemVariant = getVariantSpec(
                  item.id,
                  configs[item.id].variantId
                );
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectFurniture(item.id)}
                    aria-pressed={isSelected}
                    className={`flex cursor-pointer items-center gap-2 rounded-xl px-3 py-1.5 text-left transition-all duration-200 ${
                      isSelected ? pillActiveClass : pillIdleClass
                    }`}
                  >
                    {item.id === "sofa" ? (
                      <SofaSilhouetteIcon className="h-4 w-5 shrink-0" />
                    ) : (
                      <DiningTableSilhouetteIcon className="h-4 w-5 shrink-0" />
                    )}
                    <span className="leading-none">
                      <span className="block text-xs font-semibold">
                        {item.shortLabel}
                      </span>
                      <span
                        className={`mt-0.5 hidden text-[10px] xl:block ${
                          isSelected
                            ? isDark
                              ? "text-stone-600"
                              : "text-stone-300"
                            : subtleTextClass
                        }`}
                      >
                        {currentItemVariant.shortTag} · {item.variants.length}
                      </span>
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Right: Brightness, Lighting, Utilities & Share */}
          <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-2">
            <div
              className={`hidden items-center gap-2 rounded-2xl border px-3 py-2 backdrop-blur-xl transition-colors duration-300 xl:inline-flex ${glassClass}`}
              title="Adjust studio lighting & backdrop brightness"
            >
              <button
                type="button"
                onClick={() => setBrightness(DEFAULT_BRIGHTNESS)}
                title={`Reset brightness to ${Math.round(DEFAULT_BRIGHTNESS * 100)}%`}
                className={`cursor-pointer transition-opacity hover:opacity-100 ${subtleTextClass}`}
              >
                <SunDim className="h-4 w-4" />
              </button>
              <input
                type="range"
                aria-label="Studio brightness"
                min={MIN_BRIGHTNESS}
                max={MAX_BRIGHTNESS}
                step={0.02}
                value={brightness}
                onChange={(e) => setBrightness(Number(e.target.value))}
                className="h-1.5 w-18 cursor-pointer appearance-none rounded-full bg-current/20 accent-amber-600 dark:accent-amber-400"
              />
              <span className="w-8 text-right text-[11px] font-semibold tabular-nums">
                {Math.round(brightness * 100)}%
              </span>
            </div>

            <div
              role="group"
              aria-label="Studio lighting environment"
              className={`hidden items-center gap-1 rounded-2xl border p-1 backdrop-blur-xl transition-colors duration-300 2xl:inline-flex ${glassClass}`}
            >
              {LIGHTING_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = lightingPreset === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setLightingPreset(opt.id)}
                    aria-pressed={active}
                    className={`flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-all ${
                      active ? pillActiveClass : pillIdleClass
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>

            <div
              className={`inline-flex items-center gap-1 rounded-2xl border p-1 backdrop-blur-xl transition-colors duration-300 ${glassClass}`}
            >
              <button
                type="button"
                onClick={() => setAutoRotate((v) => !v)}
                aria-pressed={autoRotate}
                title={autoRotate ? "Pause rotation" : "Auto-rotate 3D model"}
                className={`flex cursor-pointer items-center rounded-xl p-1.5 transition-all ${
                  autoRotate ? pillActiveClass : pillIdleClass
                }`}
              >
                <RotateCw
                  className={`h-3.5 w-3.5 ${autoRotate ? "animate-spin" : ""}`}
                  style={autoRotate ? { animationDuration: "5s" } : undefined}
                />
              </button>

              <button
                type="button"
                onClick={() => setShowDimensions((v) => !v)}
                aria-pressed={showDimensions}
                title="Toggle 3D dimensions (D)"
                className={`flex cursor-pointer items-center rounded-xl p-1.5 transition-all ${
                  showDimensions ? pillActiveClass : pillIdleClass
                }`}
              >
                <Ruler className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={handleResetView}
                title="Reset camera view (R)"
                className={`flex cursor-pointer items-center rounded-xl p-1.5 transition-all ${pillIdleClass}`}
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={handleQuickCopyLink}
                title="Quick copy shareable link"
                className={`flex cursor-pointer items-center rounded-xl p-1.5 transition-all ${pillIdleClass}`}
              >
                <Link2 className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={handleOpenShareModal}
                title="Share link, JSON config, or 3D snapshot"
                className={`flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-all ${pillActiveClass}`}
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>Share</span>
              </button>

              <button
                type="button"
                onClick={() => setInspectorOpen((v) => !v)}
                aria-expanded={inspectorOpen}
                title={inspectorOpen ? "Collapse sidebar" : "Open customizer sidebar"}
                className={`flex cursor-pointer items-center rounded-xl p-1.5 transition-all ${pillIdleClass}`}
              >
                {inspectorOpen ? (
                  <PanelRightClose className="h-4 w-4" />
                ) : (
                  <PanelRightOpen className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Mobile Compact Stage Micro-Controls (top-right corner of 3D stage only) */}
        <div
          className={`pointer-events-auto absolute top-2.5 right-2.5 z-20 inline-flex items-center gap-0.5 rounded-xl border p-1 backdrop-blur-xl lg:hidden ${glassClass}`}
        >
          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            aria-pressed={autoRotate}
            aria-label="Toggle turntable rotation"
            className={`flex cursor-pointer items-center rounded-lg p-1.5 transition-all ${
              autoRotate ? pillActiveClass : pillIdleClass
            }`}
          >
            <RotateCw
              className={`h-3.5 w-3.5 ${autoRotate ? "animate-spin" : ""}`}
              style={autoRotate ? { animationDuration: "5s" } : undefined}
            />
          </button>
          <button
            type="button"
            onClick={() => setShowDimensions((v) => !v)}
            aria-pressed={showDimensions}
            aria-label="Toggle 3D dimensions"
            className={`flex cursor-pointer items-center rounded-lg p-1.5 transition-all ${
              showDimensions ? pillActiveClass : pillIdleClass
            }`}
          >
            <Ruler className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleResetView}
            aria-label="Reset camera view"
            className={`flex cursor-pointer items-center rounded-lg p-1.5 transition-all ${pillIdleClass}`}
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Bottom-Center Camera Angle Presets inside the 3D Stage */}
        <div className="pointer-events-none absolute inset-x-0 bottom-2.5 z-20 flex flex-col items-center gap-1.5 px-2.5 lg:bottom-4 lg:px-4">
          <div
            role="group"
            aria-label="Camera angle presets"
            className={`no-scrollbar pointer-events-auto flex max-w-full items-center gap-1 overflow-x-auto rounded-2xl border p-1 backdrop-blur-xl transition-colors duration-300 ${glassClass}`}
          >
            <span
              className={`hidden items-center gap-1.5 pl-2 pr-1 text-[11px] font-medium sm:inline-flex ${subtleTextClass}`}
            >
              <Camera className="h-3.5 w-3.5" />
              <span>View</span>
            </span>
            {activeVariant.cameraPresets.map((preset) => {
              const active = cameraPreset === preset.id && !liveCameraPose;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectCameraPreset(preset.id)}
                  aria-pressed={active}
                  className={`shrink-0 cursor-pointer rounded-xl px-2.5 py-1 text-[11px] font-medium transition-all sm:px-3 sm:py-1.5 sm:text-xs ${
                    active ? pillActiveClass : pillIdleClass
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <p
            className={`hidden text-[11px] font-medium tracking-wide lg:block ${
              isDark ? "text-stone-400/80" : "text-stone-600/80"
            }`}
          >
            Drag to orbit · Scroll to zoom · Right-drag to pan · URL auto-updates for sharing
          </p>
        </div>
      </section>

      {/* ================================================================
          3. DOCKED NON-OVERLAPPING CONFIGURATOR PANEL
             - Mobile (< lg): Cleanly docked BELOW the 3D stage (ZERO overlap!)
             - Desktop (lg+): Cleanly docked BESIDE the 3D stage (ZERO overlap!)
         ================================================================ */}
      {inspectorOpen ? (
        <aside
          aria-label="Furniture variant and finish customizer"
          className={`flex h-[44dvh] min-h-[240px] shrink-0 flex-col border-t transition-colors duration-300 lg:h-full lg:w-[356px] lg:border-t-0 lg:border-l xl:w-[376px] ${dockedPanelClass}`}
        >
          {/* Sticky Configurator Header */}
          <div
            className={`flex shrink-0 items-center justify-between gap-2 border-b px-4 py-2.5 lg:px-5 lg:py-3.5 ${dividerClass}`}
          >
            <div className="min-w-0">
              <p
                className={`text-[10px] font-semibold tracking-[0.18em] uppercase ${subtleTextClass}`}
              >
                {activeVariant.collection}
              </p>
              <h2 className="truncate font-serif text-lg font-semibold tracking-tight lg:text-xl">
                {activeVariant.name}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setInspectorOpen(false)}
              aria-label="Collapse configurator panel"
              className={`flex shrink-0 cursor-pointer items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-semibold transition-all lg:hidden ${segBgClass} ${pillIdleClass}`}
            >
              <span>Hide</span>
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Scrollable Configurator Controls Body */}
          <div className="flex-1 overflow-y-auto px-4 py-4 lg:px-5 lg:py-4">
            {/* 1. Design Variant Selector */}
            <div>
              <span className="text-[10px] font-semibold tracking-[0.2em] uppercase opacity-70">
                Design Variants ({activeSpec.variants.length})
              </span>
              <div className="mt-2 grid grid-cols-1 gap-1.5">
                {activeSpec.variants.map((variant) => {
                  const isActive = variant.id === activeConfig.variantId;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => handleSelectVariant(variant.id)}
                      aria-pressed={isActive}
                      className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-all ${
                        isActive
                          ? isDark
                            ? "border-amber-300/60 bg-amber-300/12 text-stone-50"
                            : "border-stone-900 bg-stone-900 text-[#FAF8F4]"
                          : isDark
                            ? "border-white/10 bg-white/[0.03] text-stone-300 hover:bg-white/[0.07]"
                            : "border-stone-900/10 bg-stone-900/[0.02] text-stone-700 hover:bg-stone-900/[0.05]"
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="block truncate text-xs font-semibold">
                          {variant.name}
                        </span>
                        <span
                          className={`block text-[10px] ${
                            isActive
                              ? isDark
                                ? "text-amber-200/80"
                                : "text-stone-300"
                              : subtleTextClass
                          }`}
                        >
                          {variant.collection}
                        </span>
                      </div>
                      <span
                        className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                          isActive
                            ? isDark
                              ? "bg-amber-300/20 text-amber-200"
                              : "bg-white/18 text-white"
                            : isDark
                              ? "bg-white/8 text-stone-300"
                              : "bg-stone-900/8 text-stone-600"
                        }`}
                      >
                        {variant.shortTag}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Live Dimensions & Description */}
            <div className={`mt-4 border-t pt-3.5 ${dividerClass}`}>
              <p className={`text-xs leading-relaxed ${subtleTextClass}`}>
                {activeVariant.description}
              </p>
              <div
                className={`mt-3 grid grid-cols-3 gap-2 rounded-2xl border p-2 text-center ${
                  isDark
                    ? "border-white/8 bg-white/[0.03]"
                    : "border-stone-900/8 bg-stone-900/[0.025]"
                }`}
              >
                <div>
                  <p className={`text-[10px] uppercase tracking-wider ${subtleTextClass}`}>
                    Width
                  </p>
                  <p className="mt-0.5 text-xs font-semibold tabular-nums">
                    {resolvedDims.width} cm
                  </p>
                </div>
                <div className={`border-x ${dividerClass}`}>
                  <p className={`text-[10px] uppercase tracking-wider ${subtleTextClass}`}>
                    Depth
                  </p>
                  <p className="mt-0.5 text-xs font-semibold tabular-nums">
                    {resolvedDims.depth} cm
                  </p>
                </div>
                <div>
                  <p className={`text-[10px] uppercase tracking-wider ${subtleTextClass}`}>
                    Height
                  </p>
                  <p className="mt-0.5 text-xs font-semibold tabular-nums">
                    {resolvedDims.height} cm
                  </p>
                </div>
              </div>
            </div>

            {/* 3. Structural Size & Architecture Controls */}
            {(activeVariant.supportsSofaBays ||
              activeVariant.supportsSofaBackStyle ||
              activeVariant.supportsChaiseSide ||
              activeVariant.supportsTableSeats ||
              activeVariant.supportsTimberProfile ||
              activeVariant.supportsChairCustom) && (
              <div className={`mt-4 space-y-3 border-t pt-4 ${dividerClass}`}>
                <span className="block text-[10px] font-semibold tracking-[0.2em] uppercase opacity-70">
                  Size & Carpentry Structure
                </span>

                {activeVariant.supportsSofaBays && (
                  <div>
                    <span className="text-[11px] font-semibold">Seating Size</span>
                    <div
                      className={`mt-1.5 grid grid-cols-3 gap-1 rounded-xl border p-1 ${segBgClass}`}
                    >
                      {([3, 4, 5] as SofaBayCount[]).map((bays) => (
                        <button
                          key={bays}
                          type="button"
                          onClick={() => updateActiveConfig({ sofaBays: bays })}
                          className={`cursor-pointer rounded-lg py-1.5 text-xs font-semibold transition-all ${
                            activeConfig.sofaBays === bays
                              ? pillActiveClass
                              : pillIdleClass
                          }`}
                        >
                          {bays}-Bay
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {activeVariant.supportsSofaBackStyle && (
                  <div>
                    <span className="text-[11px] font-semibold">
                      Backrest Cushions
                    </span>
                    <div
                      className={`mt-1.5 grid grid-cols-3 gap-1 rounded-xl border p-1 ${segBgClass}`}
                    >
                      {SOFA_BACK_LABELS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            updateActiveConfig({ sofaBackStyle: opt.id })
                          }
                          className={`cursor-pointer rounded-lg py-1.5 text-xs font-semibold transition-all ${
                            activeConfig.sofaBackStyle === opt.id
                              ? pillActiveClass
                              : pillIdleClass
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {activeVariant.supportsChaiseSide && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-[11px] font-semibold">
                      <FlipHorizontal2 className="h-3.5 w-3.5 opacity-75" />
                      Chaise Orientation
                    </span>
                    <div
                      className={`inline-flex gap-1 rounded-xl border p-0.5 ${segBgClass}`}
                    >
                      {(["left", "right"] as ChaiseSide[]).map((side) => (
                        <button
                          key={side}
                          type="button"
                          onClick={() => updateActiveConfig({ chaiseSide: side })}
                          className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-semibold capitalize transition-all ${
                            activeConfig.chaiseSide === side
                              ? pillActiveClass
                              : pillIdleClass
                          }`}
                        >
                          {side}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {activeVariant.supportsTableSeats && (
                  <div>
                    <span className="text-[11px] font-semibold">
                      Dining Capacity
                    </span>
                    <div
                      className={`mt-1.5 grid grid-cols-3 gap-1 rounded-xl border p-1 ${segBgClass}`}
                    >
                      {([4, 6, 8] as DiningSeatCount[]).map((seats) => (
                        <button
                          key={seats}
                          type="button"
                          onClick={() => updateActiveConfig({ tableSeats: seats })}
                          className={`cursor-pointer rounded-lg py-1.5 text-xs font-semibold transition-all ${
                            activeConfig.tableSeats === seats
                              ? pillActiveClass
                              : pillIdleClass
                          }`}
                        >
                          {seats}-Seat
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {activeVariant.supportsTimberProfile && (
                  <div>
                    <span className="text-[11px] font-semibold">
                      Solid Timber Thickness
                    </span>
                    <div
                      className={`mt-1.5 grid grid-cols-3 gap-1 rounded-xl border p-1 ${segBgClass}`}
                    >
                      {TIMBER_BULK_LABELS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            updateActiveConfig({ timberProfile: opt.id })
                          }
                          className={`cursor-pointer rounded-lg py-1.5 text-xs font-semibold transition-all ${
                            activeConfig.timberProfile === opt.id
                              ? pillActiveClass
                              : pillIdleClass
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {activeVariant.supportsChairCustom && activeConfig.showExtras && (
                  <div>
                    <span className="text-[11px] font-semibold">
                      Chair Backrest Design
                    </span>
                    <div
                      className={`mt-1.5 grid grid-cols-3 gap-1 rounded-xl border p-1 ${segBgClass}`}
                    >
                      {CHAIR_BACK_LABELS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            updateActiveConfig({ chairBackStyle: opt.id })
                          }
                          className={`cursor-pointer rounded-lg py-1.5 text-xs font-semibold transition-all ${
                            activeConfig.chairBackStyle === opt.id
                              ? pillActiveClass
                              : pillIdleClass
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 4. Materials, Glass Top + Under-Glass Design, Wood & Metal Hardware Finishes */}
            <div className={`mt-4 space-y-4 border-t pt-4 ${dividerClass}`}>
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[11px] font-semibold tracking-wider uppercase">
                    {activeSpec.primaryFinishLabel}
                  </span>
                  <span className={`truncate text-xs font-medium ${subtleTextClass}`}>
                    {primarySwatch.name}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {activeSpec.primarySwatches.map((swatch) => {
                    const selected = swatch.id === activeConfig.primaryFinishId;
                    const lightSwatch =
                      swatch.id === "oatmeal-boucle" ||
                      swatch.id === "champagne-linen" ||
                      swatch.id === "warm-travertine" ||
                      swatch.id === "clear-glass";
                    const isGlassSwatch = isGlassFinishId(swatch.id);
                    return (
                      <button
                        key={swatch.id}
                        type="button"
                        onClick={() =>
                          updateActiveConfig({ primaryFinishId: swatch.id })
                        }
                        title={swatch.name}
                        aria-label={`${activeSpec.primaryFinishLabel}: ${swatch.name}`}
                        aria-pressed={selected}
                        className={`relative flex h-8 w-8 cursor-pointer items-center justify-center overflow-hidden rounded-full transition-transform duration-150 hover:scale-105 ${
                          selected
                            ? isDark
                              ? "ring-2 ring-stone-100 ring-offset-2 ring-offset-[#17191F]"
                              : "ring-2 ring-stone-900 ring-offset-2 ring-offset-[#F8F5F0]"
                            : "ring-1 ring-black/15"
                        }`}
                        style={{
                          background: isGlassSwatch
                            ? `linear-gradient(135deg, rgba(255,255,255,0.78) 0%, ${swatch.swatchHex} 45%, ${swatch.accentHex} 100%)`
                            : swatch.swatchHex,
                        }}
                      >
                        {selected && (
                          <Check
                            className={`h-3.5 w-3.5 ${
                              lightSwatch ? "text-stone-900" : "text-white"
                            }`}
                            strokeWidth={2.5}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Under-Glass Centerpiece Design Picker (shown whenever Glass Top is active!) */}
                {selectedId === "dining-table" &&
                  isGlassFinishId(activeConfig.primaryFinishId) && (
                    <div
                      className={`mt-3 rounded-2xl border p-2.5 ${segBgClass}`}
                    >
                      <span className="block text-[10px] font-semibold tracking-wider uppercase opacity-80">
                        Under-Glass Center Design
                      </span>
                      <div className="mt-1.5 grid grid-cols-3 gap-1">
                        {GLASS_DESIGN_LABELS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              updateActiveConfig({ glassCenterDesign: opt.id })
                            }
                            className={`cursor-pointer rounded-lg py-1.5 text-[11px] font-semibold transition-all ${
                              activeConfig.glassCenterDesign === opt.id
                                ? pillActiveClass
                                : pillIdleClass
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
              </div>

              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[11px] font-semibold tracking-wider uppercase">
                    {activeSpec.secondaryFinishLabel}
                  </span>
                  <span className={`truncate text-xs font-medium ${subtleTextClass}`}>
                    {secondarySwatch.name}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {activeSpec.secondarySwatches.map((swatch) => {
                    const selected = swatch.id === activeConfig.secondaryFinishId;
                    return (
                      <button
                        key={swatch.id}
                        type="button"
                        onClick={() =>
                          updateActiveConfig({ secondaryFinishId: swatch.id })
                        }
                        title={swatch.name}
                        aria-label={`${activeSpec.secondaryFinishLabel}: ${swatch.name}`}
                        aria-pressed={selected}
                        className={`relative flex h-8 w-8 cursor-pointer items-center justify-center rounded-full transition-transform duration-150 hover:scale-105 ${
                          selected
                            ? isDark
                              ? "ring-2 ring-stone-100 ring-offset-2 ring-offset-[#17191F]"
                              : "ring-2 ring-stone-900 ring-offset-2 ring-offset-[#F8F5F0]"
                            : "ring-1 ring-black/15"
                        }`}
                        style={{ backgroundColor: swatch.swatchHex }}
                      >
                        {selected && (
                          <Check
                            className="h-3.5 w-3.5 text-white drop-shadow"
                            strokeWidth={2.5}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {activeVariant.supportsChairCustom && activeConfig.showExtras && (
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[11px] font-semibold tracking-wider uppercase">
                      Chair Upholstery
                    </span>
                    <span className={`truncate text-xs font-medium ${subtleTextClass}`}>
                      {chairSwatch.name}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {SOFA_UPHOLSTERY_SWATCHES.map((swatch) => {
                      const selected = swatch.id === activeConfig.chairCushionId;
                      const lightSwatch =
                        swatch.id === "oatmeal-boucle" ||
                        swatch.id === "champagne-linen";
                      return (
                        <button
                          key={swatch.id}
                          type="button"
                          onClick={() =>
                            updateActiveConfig({ chairCushionId: swatch.id })
                          }
                          title={`Chair cushion: ${swatch.name}`}
                          aria-pressed={selected}
                          className={`relative flex h-7 w-7 cursor-pointer items-center justify-center rounded-full transition-transform duration-150 hover:scale-105 ${
                            selected
                              ? isDark
                                ? "ring-2 ring-stone-100 ring-offset-2 ring-offset-[#17191F]"
                                : "ring-2 ring-stone-900 ring-offset-2 ring-offset-[#F8F5F0]"
                              : "ring-1 ring-black/15"
                          }`}
                          style={{ backgroundColor: swatch.swatchHex }}
                        >
                          {selected && (
                            <Check
                              className={`h-3 w-3 ${
                                lightSwatch ? "text-stone-900" : "text-white"
                              }`}
                              strokeWidth={2.5}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[11px] font-semibold tracking-wider uppercase">
                    Metal Inlay & Trim
                  </span>
                  <span className={`truncate text-xs font-medium ${subtleTextClass}`}>
                    {metalSwatch.name}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {METAL_HARDWARE_SWATCHES.map((swatch) => {
                    const selected = swatch.id === activeConfig.metalFinishId;
                    return (
                      <button
                        key={swatch.id}
                        type="button"
                        onClick={() =>
                          updateActiveConfig({ metalFinishId: swatch.id })
                        }
                        title={swatch.name}
                        aria-label={`Metal finish: ${swatch.name}`}
                        aria-pressed={selected}
                        className={`relative flex h-7 w-7 cursor-pointer items-center justify-center rounded-full transition-transform duration-150 hover:scale-105 ${
                          selected
                            ? isDark
                              ? "ring-2 ring-stone-100 ring-offset-2 ring-offset-[#17191F]"
                              : "ring-2 ring-stone-900 ring-offset-2 ring-offset-[#F8F5F0]"
                            : "ring-1 ring-black/15"
                        }`}
                        style={{ backgroundColor: swatch.swatchHex }}
                      >
                        {selected && (
                          <Check
                            className={`h-3 w-3 ${
                              swatch.id === "brushed-silver"
                                ? "text-stone-900"
                                : "text-white"
                            }`}
                            strokeWidth={2.5}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 5. LED Accent & Styling Toggles */}
            <div className={`mt-4 space-y-2 border-t pt-4 ${dividerClass}`}>
              {activeVariant.supportsLed && (
                <div
                  className={`rounded-2xl border p-2.5 ${
                    isDark
                      ? "border-white/10 bg-white/[0.03]"
                      : "border-stone-900/10 bg-stone-900/[0.02]"
                  }`}
                >
                  <button
                    type="button"
                    role="switch"
                    aria-checked={activeConfig.ledAccentOn}
                    onClick={() =>
                      updateActiveConfig({ ledAccentOn: !activeConfig.ledAccentOn })
                    }
                    className="flex w-full cursor-pointer items-center justify-between gap-3 text-left"
                  >
                    <div className="flex items-center gap-2.5">
                      <Lightbulb
                        className={`h-4 w-4 shrink-0 ${
                          activeConfig.ledAccentOn
                            ? "text-amber-500"
                            : subtleTextClass
                        }`}
                      />
                      <div>
                        <span className="block text-xs font-semibold">
                          LED Cove Lighting
                        </span>
                        <span className={`block text-[11px] ${subtleTextClass}`}>
                          Backrest, shelves & under-glass glow
                        </span>
                      </div>
                    </div>
                    <span
                      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                        activeConfig.ledAccentOn
                          ? "bg-amber-500"
                          : isDark
                            ? "bg-white/15"
                            : "bg-stone-300"
                      }`}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                          activeConfig.ledAccentOn ? "translate-x-4.5" : "translate-x-1"
                        }`}
                      />
                    </span>
                  </button>

                  {activeConfig.ledAccentOn && (
                    <div className="mt-2.5 flex items-center justify-between border-t border-current/8 pt-2">
                      <span className={`text-[10px] font-medium ${subtleTextClass}`}>
                        LED Color Warmth
                      </span>
                      <div className="flex items-center gap-1.5">
                        {LED_TONE_OPTIONS.map((tone) => {
                          const active = activeConfig.ledTone === tone.id;
                          return (
                            <button
                              key={tone.id}
                              type="button"
                              onClick={() => updateActiveConfig({ ledTone: tone.id })}
                              title={tone.label}
                              className={`flex cursor-pointer items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-semibold transition-all ${
                                active ? pillActiveClass : pillIdleClass
                              }`}
                            >
                              <span
                                className="h-2.5 w-2.5 rounded-full ring-1 ring-black/20"
                                style={{ backgroundColor: tone.swatchHex }}
                              />
                              {tone.label.split(" ")[1] ?? tone.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                role="switch"
                aria-checked={activeConfig.showExtras}
                onClick={() =>
                  updateActiveConfig({ showExtras: !activeConfig.showExtras })
                }
                className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border p-2.5 text-left transition-all ${
                  isDark
                    ? "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]"
                    : "border-stone-900/10 bg-stone-900/[0.02] hover:bg-stone-900/[0.05]"
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <Sparkles
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      activeConfig.showExtras
                        ? isDark
                          ? "text-amber-300"
                          : "text-amber-700"
                        : subtleTextClass
                    }`}
                  />
                  <div>
                    <span className="block text-xs font-semibold">
                      {activeVariant.extrasLabel}
                    </span>
                    <span className={`block text-[11px] ${subtleTextClass}`}>
                      {activeVariant.extrasDescription}
                    </span>
                  </div>
                </div>
                <span
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                    activeConfig.showExtras
                      ? isDark
                        ? "bg-stone-100"
                        : "bg-stone-900"
                      : isDark
                        ? "bg-white/15"
                        : "bg-stone-300"
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full transition-transform ${
                      activeConfig.showExtras
                        ? isDark
                          ? "translate-x-4.5 bg-stone-950"
                          : "translate-x-4.5 bg-white"
                        : "translate-x-1 bg-white"
                    }`}
                  />
                </span>
              </button>
            </div>

            {/* 6. Studio Brightness & Lighting Controls */}
            <div className={`mt-4 border-t pt-4 ${dividerClass}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider uppercase">
                  <SunDim className="h-3.5 w-3.5 opacity-80" />
                  Brightness
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold tabular-nums">
                    {Math.round(brightness * 100)}%
                  </span>
                  {Math.abs(brightness - DEFAULT_BRIGHTNESS) > 0.01 && (
                    <button
                      type="button"
                      onClick={() => setBrightness(DEFAULT_BRIGHTNESS)}
                      className={`cursor-pointer text-[10px] font-medium underline underline-offset-2 ${subtleTextClass}`}
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>
              <div className="mt-2 flex items-center gap-2.5">
                <SunDim className={`h-3.5 w-3.5 shrink-0 ${subtleTextClass}`} />
                <input
                  type="range"
                  aria-label="Scene brightness slider"
                  min={MIN_BRIGHTNESS}
                  max={MAX_BRIGHTNESS}
                  step={0.02}
                  value={brightness}
                  onChange={(e) => setBrightness(Number(e.target.value))}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-current/20 accent-amber-600 dark:accent-amber-400"
                />
                <Sun className={`h-3.5 w-3.5 shrink-0 ${subtleTextClass}`} />
              </div>

              <div className="mt-3 grid grid-cols-3 gap-1.5 2xl:hidden">
                {LIGHTING_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = lightingPreset === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setLightingPreset(opt.id)}
                      className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2 py-1.5 text-xs font-medium transition-all ${
                        active ? pillActiveClass : pillIdleClass
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </aside>
      ) : (
        /* Compact Mobile Bottom Summary Bar when Configurator is collapsed (Full-Screen 3D Mode!) */
        <div
          className={`flex shrink-0 items-center justify-between gap-3 border-t px-4 py-2.5 transition-colors duration-300 lg:hidden ${dockedPanelClass}`}
        >
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold">{activeVariant.name}</p>
            <p className={`truncate text-[11px] ${subtleTextClass}`}>
              {primarySwatch.name} · {resolvedDims.width} × {resolvedDims.depth} cm
            </p>
          </div>
          <button
            type="button"
            onClick={() => setInspectorOpen(true)}
            className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${pillActiveClass}`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Customize</span>
          </button>
        </div>
      )}

      {/* Share & Load Configuration Modal */}
      <ShareConfigModal
        open={shareModalOpen}
        isDark={isDark}
        studioState={currentShareState}
        onClose={() => setShareModalOpen(false)}
        onImportState={handleImportState}
        onCaptureSnapshot={handleCaptureSnapshot}
      />
    </main>
  );
}
