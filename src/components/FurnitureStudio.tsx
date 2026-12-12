"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Camera,
  Check,
  ChevronDown,
  FileArchive,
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
  X,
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
import {
  buildFurniturePdfBlob,
  buildFurniturePdfBytes,
  buildFurnitureZipBlob,
  triggerBlobDownload,
  type ExportBundleProgress,
} from "@/lib/furniture/exportBundle";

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

  // Desktop floating glass sidebar starts OPEN (with smooth optical camera shift left);
  // Mobile floating glass sheet starts COLLAPSED so phone users get pure unobstructed 3D immediately!
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [exportingKind, setExportingKind] = useState<"zip" | "pdf" | null>(
    null
  );
  const [exportProgress, setExportProgress] =
    useState<ExportBundleProgress | null>(null);
  const exportLockRef = useRef(false);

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
  const isDiningGlass =
    selectedId === "dining-table" &&
    isGlassFinishId(activeConfig.primaryFinishId);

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

  const runMultiViewExport = useCallback(
    async (kind: "zip" | "pdf") => {
      if (exportLockRef.current) return;
      const viewport = viewportRef.current;
      if (!viewport) {
        showToast("3D studio is still loading");
        return;
      }

      exportLockRef.current = true;
      setExportingKind(kind);
      const extraSteps = kind === "zip" ? 2 : 1;
      setExportProgress({
        completed: 0,
        total: 7 + extraSteps,
        label: "Preparing priority views…",
      });

      try {
        const exactPose = viewport.getCameraPose() ?? liveCameraPose;
        const exportState: ShareableStudioState = {
          ...currentShareState,
          cameraPose: exactPose,
        };

        const views = await viewport.captureAllViewImages({
          includeCurrentView: true,
          onProgress: (done, totalViews, viewLabel) => {
            setExportProgress({
              completed: done,
              total: totalViews + extraSteps,
              label: `Rendered ${viewLabel}`,
            });
          },
        });

        const totalSteps = views.length + extraSteps;
        setExportProgress({
          completed: views.length,
          total: totalSteps,
          label: "Generating specification PDF…",
        });
        const pdfBytes = await buildFurniturePdfBytes(exportState, views);

        if (kind === "zip") {
          setExportProgress({
            completed: views.length + 1,
            total: totalSteps,
            label: "Packaging ZIP archive…",
          });
          const { blob, filename } = await buildFurnitureZipBlob(
            exportState,
            views,
            pdfBytes
          );
          setExportProgress({
            completed: totalSteps,
            total: totalSteps,
            label: "Download ready",
          });
          triggerBlobDownload(blob, filename);
          showToast(`Exported ZIP (${views.length} views + PDF)`);
        } else {
          const { blob, filename } = buildFurniturePdfBlob(
            exportState,
            pdfBytes
          );
          setExportProgress({
            completed: totalSteps,
            total: totalSteps,
            label: "Download ready",
          });
          triggerBlobDownload(blob, filename);
          showToast(`Exported PDF sheet (${views.length} views)`);
        }
      } catch (err) {
        console.error("Failed to export multi-view bundle:", err);
        showToast("Export failed — please try again");
      } finally {
        exportLockRef.current = false;
        setExportingKind(null);
        setExportProgress(null);
      }
    },
    [currentShareState, liveCameraPose, showToast]
  );

  const handleExportZip = useCallback(async () => {
    await runMultiViewExport("zip");
  }, [runMultiViewExport]);

  const handleExportPdf = useCallback(async () => {
    await runMultiViewExport("pdf");
  }, [runMultiViewExport]);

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

  // Modern translucent frosted-glass surfaces (VisionOS / Milan gallery style!)
  const floatingPillClass = isDark
    ? "bg-[#13151B]/58 border-white/14 ring-1 ring-white/[0.04] text-stone-100 shadow-[0_14px_40px_rgba(0,0,0,0.48)] backdrop-blur-2xl"
    : "bg-[#FAF8F4]/58 border-white/60 ring-1 ring-stone-900/[0.06] text-stone-900 shadow-[0_14px_38px_rgba(28,22,15,0.1)] backdrop-blur-2xl";

  const floatingPanelClass = isDark
    ? "bg-[#12141A]/62 border-white/15 ring-1 ring-white/[0.05] text-stone-100 shadow-[0_24px_70px_rgba(0,0,0,0.58)] backdrop-blur-2xl"
    : "bg-[#FAF8F4]/60 border-white/65 ring-1 ring-stone-900/[0.07] text-stone-900 shadow-[0_24px_65px_rgba(24,19,13,0.14)] backdrop-blur-2xl";

  const subtleTextClass = isDark ? "text-stone-400" : "text-stone-600";
  const dividerClass = isDark ? "border-white/10" : "border-stone-900/10";
  const pillActiveClass = isDark
    ? "bg-stone-100 text-stone-950 shadow-sm"
    : "bg-stone-900 text-[#FAF8F4] shadow-sm";
  const pillIdleClass = isDark
    ? "text-stone-300 hover:bg-white/10 hover:text-white"
    : "text-stone-700 hover:bg-stone-900/8 hover:text-stone-950";
  const segBgClass = isDark
    ? "border-white/10 bg-white/[0.05]"
    : "border-stone-900/10 bg-white/40";
  const ringOffsetClass = isDark
    ? "ring-2 ring-stone-100 ring-offset-2 ring-offset-[#12141A]"
    : "ring-2 ring-stone-900 ring-offset-2 ring-offset-[#FAF8F4]";

  const solidTableSwatches = activeSpec.primarySwatches.filter(
    (sw) => !isGlassFinishId(sw.id)
  );

  // Shared Configurator Body rendered inside BOTH desktop floating sidebar & mobile floating glass sheet
  const renderConfiguratorBody = () => (
    <div className="glass-scroll flex-1 overflow-y-auto px-4 py-4 sm:px-5">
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
                className={`flex cursor-pointer items-center justify-between gap-2 rounded-2xl border px-3 py-2 text-left transition-all ${
                  isActive
                    ? isDark
                      ? "border-amber-300/60 bg-amber-300/15 text-stone-50"
                      : "border-stone-900 bg-stone-900 text-[#FAF8F4] shadow-sm"
                    : isDark
                      ? "border-white/10 bg-white/[0.04] text-stone-200 hover:bg-white/[0.09]"
                      : "border-stone-900/10 bg-white/45 text-stone-800 hover:bg-white/75"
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
                  className={`shrink-0 rounded-lg px-2 py-0.5 text-[10px] font-semibold ${
                    isActive
                      ? isDark
                        ? "bg-amber-300/20 text-amber-200"
                        : "bg-white/18 text-white"
                      : isDark
                        ? "bg-white/10 text-stone-300"
                        : "bg-stone-900/8 text-stone-700"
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
          className={`mt-3 grid grid-cols-3 gap-2 rounded-2xl border p-2 text-center ${segBgClass}`}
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

      {/* 3. Structural Size & Carpentry Controls */}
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
              <span className="text-[11px] font-semibold">Backrest Cushions</span>
              <div
                className={`mt-1.5 grid grid-cols-3 gap-1 rounded-xl border p-1 ${segBgClass}`}
              >
                {SOFA_BACK_LABELS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateActiveConfig({ sofaBackStyle: opt.id })}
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
                Chaise Side
              </span>
              <div className={`inline-flex gap-1 rounded-xl border p-0.5 ${segBgClass}`}>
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
              <span className="text-[11px] font-semibold">Dining Capacity</span>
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
                    onClick={() => updateActiveConfig({ timberProfile: opt.id })}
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
                    onClick={() => updateActiveConfig({ chairBackStyle: opt.id })}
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

      {/* 4. Materials, Tempered Glass Top + Under-Glass Design, Wood & Metal Trim */}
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

          {/* Dedicated Crystal-Clear Tabletop Type Switcher for Dining Tables */}
          {selectedId === "dining-table" && (
            <div
              className={`mt-2 grid grid-cols-3 gap-1 rounded-xl border p-1 ${segBgClass}`}
            >
              <button
                type="button"
                onClick={() => {
                  if (isDiningGlass) {
                    updateActiveConfig({
                      primaryFinishId: activeVariant.defaultPrimaryFinishId,
                    });
                  }
                }}
                className={`cursor-pointer rounded-lg py-1.5 text-[11px] font-semibold transition-all ${
                  !isDiningGlass ? pillActiveClass : pillIdleClass
                }`}
              >
                Wood / Stone
              </button>
              <button
                type="button"
                onClick={() =>
                  updateActiveConfig({ primaryFinishId: "clear-glass" })
                }
                className={`cursor-pointer rounded-lg py-1.5 text-[11px] font-semibold transition-all ${
                  activeConfig.primaryFinishId === "clear-glass"
                    ? pillActiveClass
                    : pillIdleClass
                }`}
              >
                Clear Glass
              </button>
              <button
                type="button"
                onClick={() =>
                  updateActiveConfig({ primaryFinishId: "smoked-glass" })
                }
                className={`cursor-pointer rounded-lg py-1.5 text-[11px] font-semibold transition-all ${
                  activeConfig.primaryFinishId === "smoked-glass"
                    ? pillActiveClass
                    : pillIdleClass
                }`}
              >
                Smoked Glass
              </button>
            </div>
          )}

          {/* Solid Material Swatches (shown for Sofa or when Dining Table is Wood/Stone) */}
          {(!isDiningGlass || selectedId !== "dining-table") && (
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              {(selectedId === "dining-table"
                ? solidTableSwatches
                : activeSpec.primarySwatches
              ).map((swatch) => {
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
                      selected ? ringOffsetClass : "ring-1 ring-black/15"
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
          )}

          {/* Under-Glass Centerpiece Design Picker (visible whenever Clear or Smoked Glass is selected!) */}
          {isDiningGlass && (
            <div className={`mt-2.5 rounded-2xl border p-2.5 ${segBgClass}`}>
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

        {/* Wood / Base Swatches */}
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
                    selected ? ringOffsetClass : "ring-1 ring-black/15"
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

        {/* Chair Cushion Swatches (Match Sofa) */}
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
                      selected ? ringOffsetClass : "ring-1 ring-black/15"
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

        {/* Metal Hardware Finish */}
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
                    selected ? ringOffsetClass : "ring-1 ring-black/15"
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
          <div className={`rounded-2xl border p-2.5 ${segBgClass}`}>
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
                    activeConfig.ledAccentOn ? "text-amber-500" : subtleTextClass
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
                  LED Warmth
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
          className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border p-2.5 text-left transition-all ${segBgClass}`}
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

        <div className="mt-3 grid grid-cols-3 gap-1.5 xl:hidden">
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
  );

  return (
    <main className="relative h-dvh w-screen overflow-hidden">
      {/* ================================================================
          1. FULL-BLEED EDGE-TO-EDGE 3D STUDIO VIEWPORT
             (Uses smooth camera.setViewOffset so floating glass panels NEVER overlap the 3D model!)
         ================================================================ */}
      <div className="absolute inset-0">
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
          desktopSidebarOpen={desktopSidebarOpen}
          mobileSheetOpen={mobileSheetOpen}
          onCameraPoseChange={setLiveCameraPose}
        />
      </div>

      {/* Floating Export Progress Pill (non-modal determinate indicator) */}
      {exportingKind !== null && exportProgress && !shareModalOpen && (
        <div className="pointer-events-none fixed top-16 left-1/2 z-50 -translate-x-1/2 lg:top-20">
          <div
            className={`flex min-w-[230px] flex-col gap-1.5 rounded-2xl border px-4 py-2.5 text-xs font-semibold ${floatingPillClass}`}
          >
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 truncate">
                <progress
                  aria-label="Exporting furniture views"
                  className="export-progress-spinner shrink-0"
                />
                <span className="truncate">{exportProgress.label}</span>
              </span>
              <span className="shrink-0 text-[11px] opacity-75 tabular-nums">
                {exportProgress.completed}/{exportProgress.total}
              </span>
            </div>
            <progress
              value={exportProgress.completed}
              max={exportProgress.total}
              aria-label="Multi-view export progress"
              className="export-progress-bar w-full"
            />
          </div>
        </div>
      )}

      {/* Subtle Floating Toast Feedback */}
      {toastMessage && exportingKind === null && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed top-16 left-1/2 z-50 -translate-x-1/2 lg:top-20"
        >
          <div
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold whitespace-nowrap ${floatingPillClass}`}
          >
            <Check className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      {/* ================================================================
          2. MODERN TRANSLUCENT FLOATING TOP NAVIGATION BAR
         ================================================================ */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-2 p-3 sm:p-4 lg:p-5">
        {/* Left: Floating Brand + Furniture Switcher Pill */}
        <div className="pointer-events-auto flex items-center gap-2 sm:gap-3">
          <div
            className={`hidden items-center gap-2.5 rounded-2xl border px-3.5 py-2 transition-colors duration-300 md:flex ${floatingPillClass}`}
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
            aria-label="Select furniture category"
            className={`inline-flex items-center gap-1 rounded-2xl border p-1 transition-colors duration-300 ${floatingPillClass}`}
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
                  className={`flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-left transition-all duration-200 sm:gap-2 sm:px-3.5 ${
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
                      {item.id === "sofa" ? "Sofa" : "Dining"}
                      <span className="hidden sm:inline">
                        {item.id === "dining-table" ? " Table" : ""}
                      </span>
                    </span>
                    <span
                      className={`mt-0.5 hidden text-[10px] lg:block ${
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

        {/* Right: Floating Brightness, Studio Mood, Utilities, Share & Sidebar Toggle */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
          {/* Desktop Floating Brightness Slider */}
          <div
            className={`hidden items-center gap-2 rounded-2xl border px-3 py-2 transition-colors duration-300 lg:inline-flex ${floatingPillClass}`}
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

          {/* Desktop Studio Lighting Switcher */}
          <div
            role="group"
            aria-label="Studio lighting environment"
            className={`hidden items-center gap-1 rounded-2xl border p-1 transition-colors duration-300 xl:inline-flex ${floatingPillClass}`}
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

          {/* Floating Utility & Share Pill */}
          <div
            className={`inline-flex items-center gap-0.5 rounded-2xl border p-1 transition-colors duration-300 sm:gap-1 ${floatingPillClass}`}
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
              className={`hidden cursor-pointer items-center rounded-xl p-1.5 transition-all sm:flex ${pillIdleClass}`}
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={handleQuickCopyLink}
              title="Quick copy shareable link"
              className={`hidden cursor-pointer items-center rounded-xl p-1.5 transition-all md:flex ${pillIdleClass}`}
            >
              <Link2 className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                void handleExportZip();
              }}
              aria-disabled={exportingKind !== null}
              aria-busy={exportingKind === "zip"}
              aria-label={
                exportingKind === "zip"
                  ? "Exporting ZIP with all view images and PDF"
                  : "Export ZIP with all view images and PDF"
              }
              title="Export ZIP with Front, Back, Sides, all views & PDF spec sheet"
              className={`flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-all ${
                exportingKind === "zip" ? pillActiveClass : pillIdleClass
              } ${exportingKind !== null ? "opacity-80" : ""}`}
            >
              {exportingKind === "zip" ? (
                <progress
                  aria-label="Exporting ZIP archive"
                  className="export-progress-spinner shrink-0"
                />
              ) : (
                <FileArchive className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">
                {exportingKind === "zip" ? "Exporting…" : "Export ZIP"}
              </span>
            </button>

            <button
              type="button"
              onClick={handleOpenShareModal}
              title="Share link, JSON config, or 3D snapshot"
              className={`flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-all ${pillActiveClass}`}
            >
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Share</span>
            </button>

            {/* Desktop Hide / Show Floating Sidebar Button */}
            <button
              type="button"
              onClick={() => setDesktopSidebarOpen((v) => !v)}
              aria-expanded={desktopSidebarOpen}
              title={
                desktopSidebarOpen
                  ? "Hide floating customizer"
                  : "Show floating customizer"
              }
              className={`hidden cursor-pointer items-center gap-1.5 rounded-xl px-2 py-1.5 text-xs font-medium transition-all lg:inline-flex ${
                desktopSidebarOpen ? pillIdleClass : pillActiveClass
              }`}
            >
              {desktopSidebarOpen ? (
                <PanelRightClose className="h-4 w-4" />
              ) : (
                <>
                  <PanelRightOpen className="h-4 w-4" />
                  <span>Customize</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* ================================================================
          3. DESKTOP MODERN TRANSLUCENT FLOATING RIGHT SIDEBAR (lg+)
         ================================================================ */}
      <aside
        aria-label="Furniture variant and finish customizer"
        aria-hidden={!desktopSidebarOpen}
        className={`fixed top-20 right-5 bottom-5 z-20 hidden w-[336px] flex-col overflow-hidden rounded-[28px] border transition-all duration-300 ease-out lg:flex xl:w-[350px] ${floatingPanelClass} ${
          desktopSidebarOpen
            ? "pointer-events-auto translate-x-0 opacity-100"
            : "pointer-events-none translate-x-[calc(100%+2rem)] opacity-0"
        }`}
      >
        {/* Sleek Floating Panel Header with Hide Button */}
        <div
          className={`flex shrink-0 items-center justify-between gap-2 border-b px-5 py-3.5 ${dividerClass}`}
        >
          <div className="min-w-0">
            <p
              className={`text-[10px] font-semibold tracking-[0.2em] uppercase ${subtleTextClass}`}
            >
              {activeVariant.collection}
            </p>
            <h2 className="truncate font-serif text-xl font-semibold tracking-tight">
              {activeVariant.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setDesktopSidebarOpen(false)}
            aria-label="Hide customizer sidebar"
            title="Hide panel for full-screen 3D"
            className={`flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-all ${segBgClass} ${pillIdleClass}`}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {renderConfiguratorBody()}
      </aside>

      {/* ================================================================
          4. MOBILE MODERN TRANSLUCENT FLOATING BOTTOM SHEET (< lg)
         ================================================================ */}
      <aside
        aria-label="Mobile furniture customizer"
        aria-hidden={!mobileSheetOpen}
        className={`fixed inset-x-3 bottom-3 z-30 flex h-[46dvh] max-h-[430px] flex-col overflow-hidden rounded-[28px] border transition-all duration-300 ease-out lg:hidden ${floatingPanelClass} ${
          mobileSheetOpen
            ? "pointer-events-auto translate-y-0 opacity-100"
            : "pointer-events-none translate-y-[calc(100%+2rem)] opacity-0"
        }`}
      >
        {/* Modern Sheet Drag Handle + Header */}
        <div
          className={`flex shrink-0 flex-col border-b px-4 pt-2 pb-2.5 ${dividerClass}`}
        >
          <div className="mx-auto mb-1.5 h-1 w-10 rounded-full bg-current/20" />
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="truncate font-serif text-lg font-semibold tracking-tight">
                {activeVariant.name}
              </h2>
              <p className={`truncate text-[10px] ${subtleTextClass}`}>
                {primarySwatch.name} · {resolvedDims.width} × {resolvedDims.depth} cm
              </p>
            </div>
            <button
              type="button"
              onClick={() => setMobileSheetOpen(false)}
              aria-label="Hide customizer sheet"
              className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-semibold transition-all ${segBgClass} ${pillIdleClass}`}
            >
              <span>Hide</span>
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {renderConfiguratorBody()}
      </aside>

      {/* ================================================================
          5. FLOATING CAMERA PRESET DOCK + MOBILE "CUSTOMIZE" PILL
         ================================================================ */}
      <footer
        className={`pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center gap-2 p-3 transition-all duration-300 sm:p-4 lg:p-5 ${
          desktopSidebarOpen ? "lg:pr-[370px] xl:pr-[386px]" : ""
        } ${mobileSheetOpen ? "opacity-0 pointer-events-none lg:opacity-100" : "opacity-100"}`}
      >
        <div className="pointer-events-auto flex max-w-full items-center gap-2">
          {/* Camera Angle Pills */}
          <div
            role="group"
            aria-label="Camera angle presets"
            className={`no-scrollbar flex max-w-[calc(100vw-8.5rem)] items-center gap-1 overflow-x-auto rounded-2xl border p-1 transition-colors duration-300 lg:max-w-none ${floatingPillClass}`}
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
                  className={`shrink-0 cursor-pointer rounded-xl px-2.5 py-1.5 text-[11px] font-medium transition-all sm:px-3 sm:text-xs ${
                    active ? pillActiveClass : pillIdleClass
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {/* Mobile Floating "Customize" Pill Button (cleanly opens translucent sheet!) */}
          <button
            type="button"
            onClick={() => setMobileSheetOpen(true)}
            className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-2xl border px-3.5 py-2 text-xs font-semibold transition-all lg:hidden ${pillActiveClass} border-transparent shadow-lg`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Customize</span>
          </button>
        </div>

        <p
          className={`hidden text-[11px] font-medium tracking-wide lg:block ${
            isDark ? "text-stone-400/80" : "text-stone-700/80"
          }`}
        >
          Drag to orbit · Scroll to zoom · Right-drag to pan · URL auto-updates for sharing
        </p>
      </footer>

      {/* Share & Load Configuration Modal */}
      <ShareConfigModal
        open={shareModalOpen}
        isDark={isDark}
        studioState={currentShareState}
        onClose={() => setShareModalOpen(false)}
        onImportState={handleImportState}
        onCaptureSnapshot={handleCaptureSnapshot}
        onExportZip={handleExportZip}
        onExportPdf={handleExportPdf}
        exportingKind={exportingKind}
        exportProgress={exportProgress}
      />
    </main>
  );
}
