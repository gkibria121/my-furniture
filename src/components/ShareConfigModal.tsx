"use client";

import { useEffect, useState } from "react";
import {
  Camera,
  Check,
  Code2,
  Copy,
  Download,
  FileArchive,
  FileText,
  Import,
  Link2,
  Share2,
  X,
} from "lucide-react";
import {
  FURNITURE_CATALOG,
  SOFA_UPHOLSTERY_SWATCHES,
  getMetalSwatchById,
  getSwatchById,
  getVariantSpec,
  isGlassFinishId,
} from "@/lib/furniture/catalog";
import {
  buildShareUrl,
  parseSharedInput,
  serializeShareConfigJson,
  type ShareableStudioState,
} from "@/lib/furniture/shareConfig";
import type { ExportBundleProgress } from "@/lib/furniture/exportBundle";

export interface ShareConfigModalProps {
  open: boolean;
  isDark: boolean;
  studioState: ShareableStudioState;
  onClose: () => void;
  onImportState: (state: ShareableStudioState) => void;
  onCaptureSnapshot: () => string | null;
  onExportZip: () => Promise<void>;
  onExportPdf: () => Promise<void>;
  exportingKind: "zip" | "pdf" | null;
  exportProgress: ExportBundleProgress | null;
}

async function copyTextSafe(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  try {
    const el = document.createElement("textarea");
    el.value = text;
    el.setAttribute("readonly", "");
    el.style.position = "fixed";
    el.style.opacity = "0";
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

export function ShareConfigModal({
  open,
  isDark,
  studioState,
  onClose,
  onImportState,
  onCaptureSnapshot,
  onExportZip,
  onExportPdf,
  exportingKind,
  exportProgress,
}: ShareConfigModalProps) {
  const [activeTab, setActiveTab] = useState<"share" | "import">("share");
  const [includeCamera, setIncludeCamera] = useState(true);
  const [copiedKind, setCopiedKind] = useState<"link" | "json" | null>(null);
  const [importText, setImportText] = useState("");
  const [importError, setImportError] = useState<string | null>(null);
  const [snapshotStatus, setSnapshotStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const spec = FURNITURE_CATALOG[studioState.furnitureId];
  const variant = getVariantSpec(
    studioState.furnitureId,
    studioState.config.variantId
  );
  const primarySwatch = getSwatchById(
    spec.primarySwatches,
    studioState.config.primaryFinishId
  );
  const secondarySwatch = getSwatchById(
    spec.secondarySwatches,
    studioState.config.secondaryFinishId
  );
  const metalSwatch = getMetalSwatchById(studioState.config.metalFinishId);
  const chairSwatch = getSwatchById(
    SOFA_UPHOLSTERY_SWATCHES,
    studioState.config.chairCushionId
  );

  const shareUrl = buildShareUrl(studioState, { includeCamera });
  const configJson = serializeShareConfigJson(studioState, includeCamera);

  const handleCopyLink = async () => {
    const ok = await copyTextSafe(shareUrl);
    if (ok) {
      setCopiedKind("link");
      window.setTimeout(() => setCopiedKind(null), 2200);
    }
  };

  const handleCopyJson = async () => {
    const ok = await copyTextSafe(configJson);
    if (ok) {
      setCopiedKind("json");
      window.setTimeout(() => setCopiedKind(null), 2200);
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator === "undefined" || !("share" in navigator)) return;
    try {
      await navigator.share({
        title: `${variant.name} — Atelier Forma 3D`,
        text: `Explore my ${variant.name} configuration (${primarySwatch.name} / ${secondarySwatch.name}) in 3D:`,
        url: shareUrl,
      });
    } catch {
      // User dismissed share sheet
    }
  };

  const handleDownloadSnapshot = () => {
    const dataUrl = onCaptureSnapshot();
    if (!dataUrl) {
      setSnapshotStatus("Could not capture 3D canvas.");
      return;
    }
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = `atelier-forma-${variant.id}-${studioState.lightingPreset}.png`;
    link.click();
    setSnapshotStatus("Saved 3D snapshot PNG!");
    window.setTimeout(() => setSnapshotStatus(null), 2200);
  };

  const handleApplyImport = () => {
    const result = parseSharedInput(importText);
    if (!result.ok) {
      setImportError(result.error);
      return;
    }
    setImportError(null);
    setImportText("");
    onImportState(result.state);
    onClose();
  };

  const canNativeShare =
    typeof navigator !== "undefined" && typeof navigator.share === "function";

  const cardClass = isDark
    ? "bg-[#191B21]/95 border-white/14 text-stone-100 shadow-[0_24px_80px_rgba(0,0,0,0.65)]"
    : "bg-[#FAF8F4]/95 border-stone-900/12 text-stone-900 shadow-[0_24px_70px_rgba(25,20,14,0.22)]";
  const subtleClass = isDark ? "text-stone-400" : "text-stone-500";
  const boxClass = isDark
    ? "border-white/10 bg-black/30 text-stone-200"
    : "border-stone-900/10 bg-white/80 text-stone-800";
  const primaryBtnClass = isDark
    ? "bg-stone-100 text-stone-950 hover:bg-white"
    : "bg-stone-900 text-[#FAF8F4] hover:bg-stone-800";
  const secondaryBtnClass = isDark
    ? "border-white/12 bg-white/[0.04] text-stone-200 hover:bg-white/[0.09]"
    : "border-stone-900/12 bg-stone-900/[0.03] text-stone-800 hover:bg-stone-900/[0.07]";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-lg rounded-3xl border p-6 backdrop-blur-2xl transition-colors ${cardClass}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <p
              className={`text-[10px] font-semibold tracking-[0.2em] uppercase ${subtleClass}`}
            >
              Shareable 3D Configuration
            </p>
            <h2
              id="share-modal-title"
              className="mt-1 font-serif text-2xl font-semibold tracking-tight"
            >
              Share What You See
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className={`cursor-pointer rounded-xl p-2 transition-colors ${
              isDark ? "hover:bg-white/10" : "hover:bg-stone-900/8"
            }`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div
          className={`mt-4 grid grid-cols-2 gap-1.5 rounded-2xl border p-1 ${
            isDark
              ? "border-white/10 bg-white/[0.03]"
              : "border-stone-900/10 bg-stone-900/[0.03]"
          }`}
        >
          <button
            type="button"
            onClick={() => setActiveTab("share")}
            className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl py-2 text-xs font-semibold transition-all ${
              activeTab === "share" ? primaryBtnClass : subtleClass
            }`}
          >
            <Link2 className="h-3.5 w-3.5" />
            Share Link & Export
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("import");
              setImportError(null);
            }}
            className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl py-2 text-xs font-semibold transition-all ${
              activeTab === "import" ? primaryBtnClass : subtleClass
            }`}
          >
            <Import className="h-3.5 w-3.5" />
            Load Shared Config
          </button>
        </div>

        {activeTab === "share" ? (
          <div className="mt-5 space-y-4">
            {/* Active Configuration Summary Pills */}
            <div className="flex flex-wrap gap-1.5">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${boxClass}`}
              >
                {variant.name}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${boxClass}`}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full ring-1 ring-black/20"
                  style={{ backgroundColor: primarySwatch.swatchHex }}
                />
                {primarySwatch.name}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${boxClass}`}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full ring-1 ring-black/20"
                  style={{ backgroundColor: secondarySwatch.swatchHex }}
                />
                {secondarySwatch.name}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${boxClass}`}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full ring-1 ring-black/20"
                  style={{ backgroundColor: metalSwatch.swatchHex }}
                />
                {metalSwatch.name}
              </span>
              {variant.supportsSofaBays && (
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-medium capitalize ${boxClass}`}
                >
                  {studioState.config.sofaBays}-Bay · {studioState.config.sofaBackStyle} Back
                </span>
              )}
              {variant.supportsChaiseSide && (
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-medium capitalize ${boxClass}`}
                >
                  {studioState.config.chaiseSide} Chaise
                </span>
              )}
              {variant.supportsTableSeats && (
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-medium capitalize ${boxClass}`}
                >
                  {studioState.config.tableSeats}-Seat · {studioState.config.timberProfile} Timber
                </span>
              )}
              {variant.supportsChairCustom && studioState.config.showExtras && (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${boxClass}`}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full ring-1 ring-black/20"
                    style={{ backgroundColor: chairSwatch.swatchHex }}
                  />
                  {studioState.config.chairBackStyle.replace("-", " ")}
                </span>
              )}
              {studioState.furnitureId === "dining-table" &&
                isGlassFinishId(studioState.config.primaryFinishId) && (
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-medium capitalize ${boxClass}`}
                  >
                    Center: {studioState.config.glassCenterDesign.replace("-", " ")}
                  </span>
                )}
              {variant.supportsLed && (
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-medium ${boxClass}`}
                >
                  LED {studioState.config.ledAccentOn ? "On" : "Off"}
                </span>
              )}
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-medium capitalize ${boxClass}`}
              >
                {studioState.lightingPreset} · {Math.round(studioState.brightness * 100)}%
              </span>
            </div>

            {/* Include Exact 3D Camera Angle Switch */}
            <button
              type="button"
              role="switch"
              aria-checked={includeCamera}
              onClick={() => setIncludeCamera((v) => !v)}
              className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition-all ${secondaryBtnClass}`}
            >
              <div className="flex items-center gap-2.5">
                <Camera className="h-4 w-4 shrink-0 opacity-80" />
                <div>
                  <span className="block text-xs font-semibold">
                    Include exact 3D camera angle & zoom
                  </span>
                  <span className={`block text-[11px] ${subtleClass}`}>
                    Recipients open the exact orbit view you are looking at
                  </span>
                </div>
              </div>
              <span
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                  includeCamera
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
                    includeCamera
                      ? isDark
                        ? "translate-x-4.5 bg-stone-950"
                        : "translate-x-4.5 bg-white"
                      : "translate-x-1 bg-white"
                  }`}
                />
              </span>
            </button>

            {/* Shareable URL Field + Copy Button */}
            <div>
              <label
                htmlFor="share-url-output"
                className={`block text-[11px] font-semibold tracking-wider uppercase ${subtleClass}`}
              >
                Shareable URL (auto-synced with your changes)
              </label>
              <div className="mt-1.5 flex gap-2">
                <input
                  id="share-url-output"
                  type="text"
                  readOnly
                  value={shareUrl}
                  onFocus={(e) => e.currentTarget.select()}
                  className={`w-full rounded-xl border px-3 py-2.5 font-mono text-[11px] outline-none ${boxClass}`}
                />
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold transition-all ${primaryBtnClass}`}
                >
                  {copiedKind === "link" ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy Link
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Multi-View Architectural Export Pack (ZIP + PDF) */}
            <div className={`rounded-2xl border p-3.5 ${boxClass}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold">
                    All-View Architectural Pack
                  </p>
                  <p className={`mt-0.5 text-[11px] ${subtleClass}`}>
                    Priority Front, Back, Left &amp; Right sides + 3/4, Top, Detail PNGs &amp; PDF spec sheet
                  </p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  aria-disabled={exportingKind !== null}
                  aria-busy={exportingKind === "zip"}
                  onClick={() => {
                    if (exportingKind !== null) return;
                    void onExportZip();
                  }}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${primaryBtnClass} ${
                    exportingKind !== null ? "opacity-75" : ""
                  }`}
                >
                  {exportingKind === "zip" ? (
                    <progress
                      aria-label="Exporting ZIP archive"
                      className="export-progress-spinner shrink-0"
                    />
                  ) : (
                    <FileArchive className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {exportingKind === "zip"
                      ? "Exporting ZIP…"
                      : "Export ZIP (Views + PDF)"}
                  </span>
                </button>

                <button
                  type="button"
                  aria-disabled={exportingKind !== null}
                  aria-busy={exportingKind === "pdf"}
                  onClick={() => {
                    if (exportingKind !== null) return;
                    void onExportPdf();
                  }}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-all ${secondaryBtnClass} ${
                    exportingKind !== null ? "opacity-75" : ""
                  }`}
                >
                  {exportingKind === "pdf" ? (
                    <progress
                      aria-label="Generating PDF specification"
                      className="export-progress-spinner shrink-0"
                    />
                  ) : (
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {exportingKind === "pdf" ? "Building PDF…" : "Save PDF Only"}
                  </span>
                </button>
              </div>

              {exportingKind !== null && exportProgress && (
                <div className="mt-2.5 space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className={subtleClass}>{exportProgress.label}</span>
                    <span className="font-medium tabular-nums">
                      {exportProgress.completed}/{exportProgress.total}
                    </span>
                  </div>
                  <progress
                    value={exportProgress.completed}
                    max={exportProgress.total}
                    aria-label="Export pack progress"
                    className="export-progress-bar w-full"
                  />
                </div>
              )}
            </div>

            {/* Extra Export Actions: JSON Config, 3D PNG Snapshot, Native Share */}
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <button
                type="button"
                onClick={handleCopyJson}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-all ${secondaryBtnClass}`}
              >
                {copiedKind === "json" ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                    JSON Copied
                  </>
                ) : (
                  <>
                    <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Copy JSON Config
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDownloadSnapshot}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-all ${secondaryBtnClass}`}
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Save 3D PNG
              </button>

              {canNativeShare && (
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-all ${secondaryBtnClass}`}
                >
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Share…
                </button>
              )}
            </div>

            {snapshotStatus && (
              <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                {snapshotStatus}
              </p>
            )}
          </div>
        ) : (
          <div className="mt-5 space-y-3.5">
            <div>
              <label
                htmlFor="import-config-input"
                className={`block text-[11px] font-semibold tracking-wider uppercase ${subtleClass}`}
              >
                Paste a Shareable Link or JSON Config
              </label>
              <textarea
                id="import-config-input"
                rows={5}
                value={importText}
                onChange={(e) => {
                  setImportText(e.target.value);
                  if (importError) setImportError(null);
                }}
                placeholder='Paste a URL like https://.../?item=sofa&v=dynasty-ribbed&light=evening or a JSON config snippet...'
                className={`mt-1.5 w-full resize-none rounded-2xl border p-3 font-mono text-xs outline-none focus:ring-2 focus:ring-stone-400/50 ${boxClass}`}
              />
              {importError && (
                <p className="mt-1.5 text-xs font-medium text-rose-500">
                  {importError}
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className={`cursor-pointer rounded-xl border px-4 py-2 text-xs font-medium transition-all ${secondaryBtnClass}`}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApplyImport}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-all ${primaryBtnClass}`}
              >
                <Import className="h-3.5 w-3.5" />
                Load 3D Configuration
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
