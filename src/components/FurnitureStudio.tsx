"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Camera,
  Check,
  FlipHorizontal2,
  Lightbulb,
  Moon,
  PanelRightClose,
  PanelRightOpen,
  RotateCcw,
  RotateCw,
  Ruler,
  Sparkles,
  Sun,
  Sunset,
} from "lucide-react";
import {
  FURNITURE_CATALOG,
  FURNITURE_LIST,
  getSwatchById,
  getVariantSpec,
  type CameraPresetId,
  type ChaiseSide,
  type FurnitureConfig,
  type FurnitureId,
  type FurnitureVariantId,
  type LightingPresetId,
} from "@/lib/furniture/catalog";
import { FurnitureViewport } from "@/components/FurnitureViewport";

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

export function FurnitureStudio() {
  const [selectedId, setSelectedId] = useState<FurnitureId>("sofa");
  const [configs, setConfigs] = useState<Record<FurnitureId, FurnitureConfig>>({
    sofa: { ...FURNITURE_CATALOG.sofa.defaultConfig },
    "dining-table": { ...FURNITURE_CATALOG["dining-table"].defaultConfig },
  });
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>("hero");
  const [cameraResetNonce, setCameraResetNonce] = useState(0);
  const [lightingPreset, setLightingPreset] =
    useState<LightingPresetId>("daylight");
  const [autoRotate, setAutoRotate] = useState(false);
  const [showDimensions, setShowDimensions] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(true);

  const activeSpec = FURNITURE_CATALOG[selectedId];
  const activeConfig = configs[selectedId];
  const activeVariant = getVariantSpec(selectedId, activeConfig.variantId);
  const primarySwatch = getSwatchById(
    activeSpec.primarySwatches,
    activeConfig.primaryFinishId
  );
  const secondarySwatch = getSwatchById(
    activeSpec.secondarySwatches,
    activeConfig.secondaryFinishId
  );

  const isDark = lightingPreset === "evening";

  const handleSelectFurniture = useCallback((id: FurnitureId) => {
    setSelectedId(id);
    setCameraPreset("hero");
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
          showExtras: nextVariant.defaultShowExtras,
        },
      }));
      setCameraPreset("hero");
      setCameraResetNonce((n) => n + 1);
    },
    [selectedId]
  );

  const handleSelectCameraPreset = useCallback((preset: CameraPresetId) => {
    setCameraPreset(preset);
    setCameraResetNonce((n) => n + 1);
  }, []);

  const handleResetView = useCallback(() => {
    setCameraPreset("hero");
    setCameraResetNonce((n) => n + 1);
  }, []);

  const updateActiveConfig = useCallback(
    (patch: Partial<FurnitureConfig>) => {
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

  // Keyboard shortcuts for fast studio navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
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
  }, [handleSelectFurniture, handleResetView]);

  const surfaceClass = isDark
    ? "bg-[#1A1C22]/82 border-white/12 text-stone-100 shadow-[0_12px_40px_rgba(0,0,0,0.48)]"
    : "bg-[#FAF8F4]/84 border-stone-900/10 text-stone-900 shadow-[0_12px_36px_rgba(32,26,18,0.08)]";

  const subtleTextClass = isDark ? "text-stone-400" : "text-stone-500";
  const dividerClass = isDark ? "border-white/10" : "border-stone-900/8";
  const pillActiveClass = isDark
    ? "bg-stone-100 text-stone-950 shadow-sm"
    : "bg-stone-900 text-[#FAF8F4] shadow-sm";
  const pillIdleClass = isDark
    ? "text-stone-300 hover:bg-white/8 hover:text-white"
    : "text-stone-600 hover:bg-stone-900/6 hover:text-stone-950";

  return (
    <main className="relative h-dvh w-screen overflow-hidden">
      {/* Full-Bleed Interactive 3D Three.js Stage */}
      <div className="absolute inset-0">
        <FurnitureViewport
          furnitureId={selectedId}
          config={activeConfig}
          cameraPreset={cameraPreset}
          cameraResetNonce={cameraResetNonce}
          lightingPreset={lightingPreset}
          autoRotate={autoRotate}
          showDimensions={showDimensions}
        />
      </div>

      {/* Top Navigation Overlay */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-wrap items-start justify-between gap-3 p-4 sm:p-6">
        {/* Left: Editorial Brand + Primary Piece Selector */}
        <div className="pointer-events-auto flex flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-3.5">
          <div
            className={`flex items-center gap-3 rounded-2xl border px-4 py-2.5 backdrop-blur-xl transition-colors duration-300 ${surfaceClass}`}
          >
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-xl text-xs font-semibold tracking-wider ${
                isDark
                  ? "bg-stone-100 text-stone-950"
                  : "bg-stone-900 text-[#FAF8F4]"
              }`}
            >
              AF
            </div>
            <div className="leading-tight">
              <h1 className="font-serif text-lg font-semibold tracking-wide">
                Atelier Forma
              </h1>
              <p
                className={`text-[10px] font-medium tracking-[0.18em] uppercase ${subtleTextClass}`}
              >
                3D Furniture Studio
              </p>
            </div>
          </div>

          {/* Primary Furniture Selector (Sofa / Dining Table) */}
          <nav
            aria-label="Select furniture category"
            className={`inline-flex items-center gap-1.5 rounded-2xl border p-1.5 backdrop-blur-xl transition-colors duration-300 ${surfaceClass}`}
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
                  className={`group flex cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-2 text-left text-sm font-medium transition-all duration-200 ${
                    isSelected ? pillActiveClass : pillIdleClass
                  }`}
                >
                  {item.id === "sofa" ? (
                    <SofaSilhouetteIcon className="h-5 w-6 shrink-0" />
                  ) : (
                    <DiningTableSilhouetteIcon className="h-5 w-6 shrink-0" />
                  )}
                  <span className="leading-none">
                    <span className="block text-[13px] font-semibold">
                      {item.shortLabel}
                    </span>
                    <span
                      className={`mt-0.5 hidden text-[10px] sm:block ${
                        isSelected
                          ? isDark
                            ? "text-stone-600"
                            : "text-stone-300"
                          : subtleTextClass
                      }`}
                    >
                      {currentItemVariant.shortTag} · {item.variants.length} styles
                    </span>
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right: Lighting Environment & Quick Studio Controls */}
        <div className="pointer-events-auto flex items-center gap-2">
          <div
            role="group"
            aria-label="Studio lighting environment"
            className={`hidden items-center gap-1 rounded-2xl border p-1.5 backdrop-blur-xl transition-colors duration-300 md:inline-flex ${surfaceClass}`}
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
                  title={`${opt.label} studio lighting`}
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
            className={`inline-flex items-center gap-1 rounded-2xl border p-1.5 backdrop-blur-xl transition-colors duration-300 ${surfaceClass}`}
          >
            <button
              type="button"
              onClick={() => setAutoRotate((v) => !v)}
              aria-pressed={autoRotate}
              title={autoRotate ? "Pause turntable rotation" : "Auto-rotate 3D model"}
              className={`flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-all ${
                autoRotate ? pillActiveClass : pillIdleClass
              }`}
            >
              <RotateCw
                className={`h-3.5 w-3.5 ${autoRotate ? "animate-spin" : ""}`}
                style={autoRotate ? { animationDuration: "5s" } : undefined}
              />
              <span className="hidden lg:inline">Spin</span>
            </button>

            <button
              type="button"
              onClick={() => setShowDimensions((v) => !v)}
              aria-pressed={showDimensions}
              title="Toggle 3D architectural dimensions (D)"
              className={`flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-all ${
                showDimensions ? pillActiveClass : pillIdleClass
              }`}
            >
              <Ruler className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">Specs</span>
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
              onClick={() => setInspectorOpen((v) => !v)}
              aria-expanded={inspectorOpen}
              title={inspectorOpen ? "Hide customizer panel" : "Show customizer panel"}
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

      {/* Right Floating Variant & Finish Configurator Panel */}
      {inspectorOpen && (
        <aside
          aria-label="Furniture variant and finish customizer"
          className={`pointer-events-auto fixed right-4 bottom-20 z-20 max-h-[calc(100dvh-10.5rem)] w-[calc(100vw-2rem)] max-w-[348px] overflow-y-auto rounded-3xl border p-5 backdrop-blur-xl transition-colors duration-300 sm:top-24 sm:right-6 sm:bottom-auto sm:w-[336px] ${surfaceClass}`}
        >
          {/* Style Variant Switcher */}
          <div>
            <span className="text-[10px] font-semibold tracking-[0.2em] uppercase opacity-70">
              Design Variants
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

          {/* Active Variant Description & Architectural Dimensions */}
          <div className={`mt-4 border-t pt-4 ${dividerClass}`}>
            <h2 className="font-serif text-xl font-semibold tracking-tight">
              {activeVariant.name}
            </h2>
            <p className={`mt-1 text-xs leading-relaxed ${subtleTextClass}`}>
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
                  {activeVariant.dimensionsCm.width} cm
                </p>
              </div>
              <div className={`border-x ${dividerClass}`}>
                <p className={`text-[10px] uppercase tracking-wider ${subtleTextClass}`}>
                  Depth
                </p>
                <p className="mt-0.5 text-xs font-semibold tabular-nums">
                  {activeVariant.dimensionsCm.depth} cm
                </p>
              </div>
              <div>
                <p className={`text-[10px] uppercase tracking-wider ${subtleTextClass}`}>
                  Height
                </p>
                <p className="mt-0.5 text-xs font-semibold tabular-nums">
                  {activeVariant.dimensionsCm.height} cm
                </p>
              </div>
            </div>
          </div>

          {/* Primary Finish Swatches */}
          <div className={`mt-4 border-t pt-4 ${dividerClass}`}>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[11px] font-semibold tracking-wider uppercase">
                {activeSpec.primaryFinishLabel}
              </span>
              <span className={`truncate text-xs font-medium ${subtleTextClass}`}>
                {primarySwatch.name}
              </span>
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              {activeSpec.primarySwatches.map((swatch) => {
                const selected = swatch.id === activeConfig.primaryFinishId;
                const lightSwatch =
                  swatch.id === "oatmeal-boucle" ||
                  swatch.id === "champagne-linen" ||
                  swatch.id === "warm-travertine";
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
                    className={`relative flex h-8 w-8 cursor-pointer items-center justify-center rounded-full transition-transform duration-150 hover:scale-105 ${
                      selected
                        ? isDark
                          ? "ring-2 ring-stone-100 ring-offset-2 ring-offset-[#1A1C22]"
                          : "ring-2 ring-stone-900 ring-offset-2 ring-offset-[#FAF8F4]"
                        : "ring-1 ring-black/15"
                    }`}
                    style={{ backgroundColor: swatch.swatchHex }}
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
          </div>

          {/* Secondary Wood / Frame Swatches */}
          <div className={`mt-4 border-t pt-4 ${dividerClass}`}>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[11px] font-semibold tracking-wider uppercase">
                {activeSpec.secondaryFinishLabel}
              </span>
              <span className={`truncate text-xs font-medium ${subtleTextClass}`}>
                {secondarySwatch.name}
              </span>
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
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
                          ? "ring-2 ring-stone-100 ring-offset-2 ring-offset-[#1A1C22]"
                          : "ring-2 ring-stone-900 ring-offset-2 ring-offset-[#FAF8F4]"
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

          {/* Interactive Variant Options: Chaise Orientation, LED Cove Glow, Styling Extras */}
          <div className={`mt-4 space-y-2 border-t pt-4 ${dividerClass}`}>
            {activeVariant.supportsChaiseSide && (
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-current/10 px-3 py-2">
                <span className="flex items-center gap-2 text-xs font-semibold">
                  <FlipHorizontal2 className="h-3.5 w-3.5 opacity-75" />
                  Chaise Side
                </span>
                <div className="inline-flex rounded-xl bg-black/8 p-0.5 dark:bg-white/10">
                  {(["left", "right"] as ChaiseSide[]).map((side) => {
                    const active = activeConfig.chaiseSide === side;
                    return (
                      <button
                        key={side}
                        type="button"
                        onClick={() => updateActiveConfig({ chaiseSide: side })}
                        className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-semibold capitalize transition-all ${
                          active ? pillActiveClass : pillIdleClass
                        }`}
                      >
                        {side}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {activeVariant.supportsLed && (
              <button
                type="button"
                role="switch"
                aria-checked={activeConfig.ledAccentOn}
                onClick={() =>
                  updateActiveConfig({ ledAccentOn: !activeConfig.ledAccentOn })
                }
                className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border p-2.5 text-left transition-all ${
                  isDark
                    ? "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]"
                    : "border-stone-900/10 bg-stone-900/[0.02] hover:bg-stone-900/[0.05]"
                }`}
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
                      Warm LED Cove Lighting
                    </span>
                    <span className={`block text-[11px] ${subtleTextClass}`}>
                      Backrest & display shelf glow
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

          {/* Mobile Lighting Switcher */}
          <div className={`mt-4 border-t pt-4 md:hidden ${dividerClass}`}>
            <span className="text-[11px] font-semibold tracking-wider uppercase">
              Studio Lighting
            </span>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {LIGHTING_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = lightingPreset === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setLightingPreset(opt.id)}
                    className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-medium transition-all ${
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
        </aside>
      )}

      {/* Bottom-Center Camera Angle Presets & Orbit Hint */}
      <footer className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center gap-2 p-4 sm:p-6">
        <div
          role="group"
          aria-label="Camera angle presets"
          className={`pointer-events-auto inline-flex items-center gap-1 rounded-2xl border p-1.5 backdrop-blur-xl transition-colors duration-300 ${surfaceClass}`}
        >
          <span
            className={`hidden items-center gap-1.5 pl-2.5 pr-1.5 text-[11px] font-medium sm:inline-flex ${subtleTextClass}`}
          >
            <Camera className="h-3.5 w-3.5" />
            <span>View</span>
          </span>
          {activeVariant.cameraPresets.map((preset) => {
            const active = cameraPreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectCameraPreset(preset.id)}
                aria-pressed={active}
                className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-medium transition-all ${
                  active ? pillActiveClass : pillIdleClass
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <p
          className={`hidden text-[11px] font-medium tracking-wide sm:block ${
            isDark ? "text-stone-400/80" : "text-stone-600/80"
          }`}
        >
          Drag to orbit · Scroll to zoom · Right-drag to pan · Keys 1 / 2 to switch piece
        </p>
      </footer>
    </main>
  );
}
