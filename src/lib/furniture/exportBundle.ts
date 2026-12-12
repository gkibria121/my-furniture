import {
  FURNITURE_CATALOG,
  LED_TONE_OPTIONS,
  SOFA_UPHOLSTERY_SWATCHES,
  getMetalSwatchById,
  getResolvedDimensionsCm,
  getSwatchById,
  getVariantSpec,
  isGlassFinishId,
} from "@/lib/furniture/catalog";
import {
  buildShareUrl,
  type ShareableStudioState,
} from "@/lib/furniture/shareConfig";

export interface CapturedViewImage {
  id: string;
  filename: string;
  label: string;
  subtitle: string;
  priority: boolean;
  width: number;
  height: number;
  pngBytes: Uint8Array;
  jpegDataUrl: string;
}

export interface CaptureAllViewsOptions {
  includeCurrentView?: boolean;
  onProgress?: (completed: number, total: number, label: string) => void;
}

export interface ExportBundleProgress {
  completed: number;
  total: number;
  label: string;
}

interface RgbTuple {
  r: number;
  g: number;
  b: number;
}

function hexToRgb(hex: string): RgbTuple {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((ch) => ch + ch)
          .join("")
      : clean;
  const num = Number.parseInt(full, 16);
  if (Number.isNaN(num)) {
    return { r: 120, g: 113, b: 108 };
  }
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

/**
 * Normalizes strings to WinAnsi-safe text for jsPDF standard fonts.
 */
function toPdfText(input: string): string {
  return input
    .replaceAll("\u2014", " - ")
    .replaceAll("\u2013", "-")
    .replaceAll("\u2026", "...")
    .replaceAll("\u00D7", "x")
    .replaceAll("\u00B7", " | ")
    .replace(/[^\x20-\xFF]/g, "");
}

function slugifyPart(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function buildExportBaseName(state: ShareableStudioState): string {
  const variant = getVariantSpec(state.furnitureId, state.config.variantId);
  const parts = ["atelier-forma", slugifyPart(variant.id)];
  if (variant.supportsSofaBays) {
    parts.push(`${state.config.sofaBays}-bay`);
  }
  if (variant.supportsTableSeats) {
    parts.push(`${state.config.tableSeats}-seat`);
  }
  parts.push(slugifyPart(state.lightingPreset));
  return parts.filter(Boolean).join("-");
}

function toExactBlob(bytes: Uint8Array, mimeType: string): Blob {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy.buffer], { type: mimeType });
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 15_000);
}

function formatIsoDate(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function titleCaseWords(input: string): string {
  return input
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

/**
 * Generates a multi-page A4 landscape architectural specification PDF
 * showcasing priority elevations (Front, Back, Left Side, Right Side) first,
 * followed by perspective, top plan, detail views, and full finish specs.
 */
export async function buildFurniturePdfBytes(
  studioState: ShareableStudioState,
  views: CapturedViewImage[]
): Promise<Uint8Array> {
  const { jsPDF } = await import("jspdf");

  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
    compress: true,
  });

  const pageW = 297;
  const pageH = 210;
  const marginX = 14;
  const usableW = pageW - marginX * 2; // 269 mm

  const spec = FURNITURE_CATALOG[studioState.furnitureId];
  const variant = getVariantSpec(
    studioState.furnitureId,
    studioState.config.variantId
  );
  const dims = getResolvedDimensionsCm(
    studioState.furnitureId,
    studioState.config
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
  const ledTone =
    LED_TONE_OPTIONS.find((t) => t.id === studioState.config.ledTone) ??
    LED_TONE_OPTIONS[0];

  const isDiningGlass =
    studioState.furnitureId === "dining-table" &&
    isGlassFinishId(studioState.config.primaryFinishId);
  const shareUrl = buildShareUrl(studioState, { includeCamera: true });
  const exportDate = formatIsoDate(new Date());

  // Studio gallery palette
  const creamBg: [number, number, number] = [246, 242, 235];
  const softCardBg: [number, number, number] = [250, 248, 244];
  const darkInk: [number, number, number] = [28, 25, 23];
  const mutedInk: [number, number, number] = [107, 100, 92];
  const subtleInk: [number, number, number] = [140, 131, 119];
  const hairline: [number, number, number] = [224, 217, 205];
  const goldAccent: [number, number, number] = [184, 147, 86];
  const white: [number, number, number] = [255, 255, 255];

  const frontView = views.find((v) => v.id === "front") ?? views[0];
  const backView = views.find((v) => v.id === "back") ?? views[1];
  const leftView = views.find((v) => v.id === "left-side") ?? views[2];
  const rightView = views.find((v) => v.id === "right-side") ?? views[3];

  const priorityIds = new Set(
    [frontView?.id, backView?.id, leftView?.id, rightView?.id].filter(Boolean)
  );
  const secondaryViews = views.filter((v) => !priorityIds.has(v.id));

  const totalPages = 3;

  const drawSwatchDot = (x: number, y: number, hex: string, radius = 1.9) => {
    const rgb = hexToRgb(hex);
    doc.setFillColor(rgb.r, rgb.g, rgb.b);
    doc.setDrawColor(195, 188, 178);
    doc.setLineWidth(0.25);
    doc.circle(x, y, radius, "FD");
  };

  const fitSingleLine = (text: string, maxWidthMm: number): string => {
    const clean = toPdfText(text);
    if (doc.getTextWidth(clean) <= maxWidthMm) return clean;
    let end = clean.length;
    while (end > 3 && doc.getTextWidth(`${clean.slice(0, end)}...`) > maxWidthMm) {
      end -= 1;
    }
    return `${clean.slice(0, end).trimEnd()}...`;
  };

  const drawSectionEyebrow = (y: number, text: string) => {
    doc.setFillColor(...goldAccent);
    doc.rect(marginX, y - 2.6, 2.2, 3.2, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(...mutedInk);
    doc.text(toPdfText(text), marginX + 4.5, y);
  };

  const drawRunningHeader = (sectionTitle: string) => {
    doc.setFillColor(...creamBg);
    doc.rect(0, 0, pageW, 18, "F");
    doc.setDrawColor(...hairline);
    doc.setLineWidth(0.3);
    doc.line(0, 18, pageW, 18);

    // Compact AF monogram
    doc.setFillColor(...darkInk);
    doc.roundedRect(marginX, 4.5, 9, 9, 2, 2, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(...white);
    doc.text("AF", marginX + 4.5, 10.3, { align: "center" });

    doc.setFont("times", "bold");
    doc.setFontSize(12);
    doc.setTextColor(...darkInk);
    doc.text(
      toPdfText(`${variant.name}  -  ${sectionTitle}`),
      marginX + 12,
      10.6
    );

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...mutedInk);
    doc.text(
      toPdfText(
        `${dims.width} x ${dims.depth} x ${dims.height} cm  |  ${variant.collection}`
      ),
      pageW - marginX,
      10.4,
      { align: "right" }
    );
  };

  const drawFooter = (pageNum: number) => {
    const footY = pageH - 11;
    doc.setDrawColor(...hairline);
    doc.setLineWidth(0.25);
    doc.line(marginX, footY, pageW - marginX, footY);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...subtleInk);
    doc.text(
      toPdfText(`Atelier Forma 3D Studio  |  ${variant.name}  |  ${exportDate}`),
      marginX,
      footY + 5
    );

    if (shareUrl && shareUrl.startsWith("http")) {
      const linkText = "Open Live 3D Configuration";
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...goldAccent);
      const linkX = pageW / 2 - 20;
      doc.textWithLink(linkText, linkX, footY + 5, { url: shareUrl });
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(...mutedInk);
    doc.text(`Page ${pageNum} of ${totalPages}`, pageW - marginX, footY + 5, {
      align: "right",
    });
  };

  const drawViewPlate = (
    view: CapturedViewImage,
    x: number,
    y: number,
    cardW: number,
    imageH: number,
    footerH: number,
    badgeLabel: string
  ) => {
    const totalH = imageH + footerH;
    // Outer card shell
    doc.setFillColor(...white);
    doc.setDrawColor(...hairline);
    doc.setLineWidth(0.35);
    doc.roundedRect(x, y, cardW, totalH, 2.2, 2.2, "FD");

    // Image inset
    const pad = 0.6;
    doc.addImage(
      view.jpegDataUrl,
      "JPEG",
      x + pad,
      y + pad,
      cardW - pad * 2,
      imageH - pad,
      undefined,
      "FAST"
    );

    // Subtle divider between image and caption bar
    doc.setDrawColor(...hairline);
    doc.setLineWidth(0.25);
    doc.line(x, y + imageH, x + cardW, y + imageH);

    // Priority or sequence pill
    const pillY = y + imageH + (footerH - 5.2) / 2;
    const isPriority = view.priority;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.5);
    const pillText = toPdfText(badgeLabel);
    const pillW = doc.getTextWidth(pillText) + 5;

    if (isPriority) {
      doc.setFillColor(...darkInk);
      doc.roundedRect(x + 3.2, pillY, pillW, 5.2, 1.4, 1.4, "F");
      doc.setTextColor(...white);
    } else {
      doc.setFillColor(...creamBg);
      doc.setDrawColor(...hairline);
      doc.roundedRect(x + 3.2, pillY, pillW, 5.2, 1.4, 1.4, "FD");
      doc.setTextColor(...mutedInk);
    }
    doc.text(pillText, x + 3.2 + pillW / 2, pillY + 3.6, { align: "center" });

    // View Title
    const textMidY = y + imageH + footerH / 2 + 1.1;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(footerH >= 11 ? 9.5 : 8.5);
    doc.setTextColor(...darkInk);
    doc.text(toPdfText(view.label), x + 3.2 + pillW + 2.8, textMidY);

    // Subtitle right-aligned
    doc.setFont("helvetica", "normal");
    doc.setFontSize(footerH >= 11 ? 7.5 : 6.8);
    doc.setTextColor(...subtleInk);
    doc.text(toPdfText(view.subtitle), x + cardW - 3.2, textMidY, {
      align: "right",
    });
  };

  // Build concise structural feature strings
  const structureSummaryParts: string[] = [];
  if (variant.supportsSofaBays) {
    structureSummaryParts.push(`${studioState.config.sofaBays}-Bay`);
  }
  if (variant.supportsSofaBackStyle) {
    structureSummaryParts.push(
      `${titleCaseWords(studioState.config.sofaBackStyle)} Back`
    );
  }
  if (variant.supportsChaiseSide) {
    structureSummaryParts.push(
      `${titleCaseWords(studioState.config.chaiseSide)} Chaise`
    );
  }
  if (variant.supportsTableSeats) {
    structureSummaryParts.push(`${studioState.config.tableSeats}-Seat`);
  }
  if (variant.supportsTimberProfile) {
    structureSummaryParts.push(
      `${titleCaseWords(studioState.config.timberProfile)} Timber`
    );
  }
  if (isDiningGlass) {
    structureSummaryParts.push(
      `Center: ${titleCaseWords(studioState.config.glassCenterDesign)}`
    );
  }
  if (variant.supportsChairCustom && studioState.config.showExtras) {
    structureSummaryParts.push(
      `Chairs: ${titleCaseWords(studioState.config.chairBackStyle)}`
    );
  }
  if (variant.supportsLed) {
    structureSummaryParts.push(
      studioState.config.ledAccentOn ? `LED ${ledTone.label}` : "LED Off"
    );
  }

  // =========================================================================
  // PAGE 1: COVER SPECIFICATION + PRIORITY FRONT & BACK ELEVATIONS
  // =========================================================================
  doc.setFillColor(...creamBg);
  doc.rect(0, 0, pageW, 27, "F");
  doc.setDrawColor(...goldAccent);
  doc.setLineWidth(0.45);
  doc.line(0, 27, pageW, 27);

  // AF Monogram
  doc.setFillColor(...darkInk);
  doc.roundedRect(marginX, 6.5, 13, 13, 2.8, 2.8, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(...white);
  doc.text("AF", marginX + 6.5, 14.6, { align: "center" });

  // Eyebrow & Variant Name
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(...goldAccent);
  doc.text(
    "ATELIER FORMA  |  3D ARCHITECTURAL SPECIFICATION",
    marginX + 17,
    10.8
  );

  doc.setFont("times", "bold");
  doc.setFontSize(18);
  doc.setTextColor(...darkInk);
  doc.text(toPdfText(variant.name), marginX + 17, 19.6);

  // Right metadata
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...mutedInk);
  doc.text(toPdfText(variant.collection), pageW - marginX, 11.2, {
    align: "right",
  });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...subtleInk);
  doc.text(
    toPdfText(
      `Exported ${exportDate}  |  ${views.length} High-Res Studio Views`
    ),
    pageW - marginX,
    17.5,
    { align: "right" }
  );

  // Architectural Spec Summary Strip (y = 31..53)
  const specY = 31;
  const specH = 21;
  doc.setFillColor(...softCardBg);
  doc.setDrawColor(...hairline);
  doc.setLineWidth(0.35);
  doc.roundedRect(marginX, specY, usableW, specH, 2.5, 2.5, "FD");

  const col1X = marginX + 4;
  const col2X = marginX + 66;
  const col3X = marginX + 144;
  const col4X = marginX + 209;

  for (const divX of [col2X - 4, col3X - 4, col4X - 4]) {
    doc.setDrawColor(...hairline);
    doc.setLineWidth(0.25);
    doc.line(divX, specY + 3.5, divX, specY + specH - 3.5);
  }

  // Column 1: Dimensions
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.8);
  doc.setTextColor(...subtleInk);
  doc.text("DIMENSIONS (W x D x H)", col1X, specY + 5.8);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11.5);
  doc.setTextColor(...darkInk);
  doc.text(
    `${dims.width} x ${dims.depth} x ${dims.height} cm`,
    col1X,
    specY + 12.6
  );
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);
  doc.setTextColor(...mutedInk);
  doc.text(
    toPdfText(
      `${spec.shortLabel}  |  ${studioState.config.showExtras ? variant.extrasLabel : "Core Piece Only"}`
    ),
    col1X,
    specY + 17.5
  );

  // Column 2: Primary & Secondary Finishes
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.8);
  doc.setTextColor(...subtleInk);
  doc.text("SURFACE & FRAME FINISHES", col2X, specY + 5.8);
  drawSwatchDot(col2X + 2, specY + 10.6, primarySwatch.swatchHex, 1.8);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...darkInk);
  doc.text(
    toPdfText(primarySwatch.name),
    col2X + 5.6,
    specY + 11.5
  );
  drawSwatchDot(col2X + 2, specY + 16.2, secondarySwatch.swatchHex, 1.8);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.8);
  doc.setTextColor(...mutedInk);
  doc.text(
    toPdfText(secondarySwatch.name),
    col2X + 5.6,
    specY + 17.1
  );

  // Column 3: Metal & Chair/Accent
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.8);
  doc.setTextColor(...subtleInk);
  doc.text("HARDWARE & ACCENTS", col3X, specY + 5.8);
  drawSwatchDot(col3X + 2, specY + 10.6, metalSwatch.swatchHex, 1.8);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...darkInk);
  doc.text(toPdfText(metalSwatch.name), col3X + 5.6, specY + 11.5);

  if (variant.supportsChairCustom && studioState.config.showExtras) {
    drawSwatchDot(col3X + 2, specY + 16.2, chairSwatch.swatchHex, 1.8);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.6);
    doc.setTextColor(...mutedInk);
    doc.text(
      toPdfText(`Chair: ${chairSwatch.name}`),
      col3X + 5.6,
      specY + 17.1
    );
  } else if (variant.supportsLed) {
    drawSwatchDot(
      col3X + 2,
      specY + 16.2,
      studioState.config.ledAccentOn ? ledTone.swatchHex : "#9CA3AF",
      1.8
    );
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.6);
    doc.setTextColor(...mutedInk);
    doc.text(
      toPdfText(
        studioState.config.ledAccentOn
          ? `LED Cove: ${ledTone.label}`
          : "LED Cove: Off"
      ),
      col3X + 5.6,
      specY + 17.1
    );
  } else {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.6);
    doc.setTextColor(...mutedInk);
    doc.text(
      toPdfText(`Tag: ${variant.shortTag}`),
      col3X,
      specY + 17.1
    );
  }

  // Column 4: Configuration & Studio Lighting
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.8);
  doc.setTextColor(...subtleInk);
  doc.text("CONFIGURATION & SCENE", col4X, specY + 5.8);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.8);
  doc.setTextColor(...darkInk);
  const cfgLine =
    structureSummaryParts.slice(0, 2).join(" | ") || variant.shortTag;
  doc.text(toPdfText(cfgLine), col4X, specY + 11.5);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.4);
  doc.setTextColor(...mutedInk);
  doc.text(
    toPdfText(
      `${titleCaseWords(studioState.lightingPreset)} Lighting | ${Math.round(studioState.brightness * 100)}%`
    ),
    col4X,
    specY + 17.1
  );

  // Page 1 Priority Views: FRONT & BACK (side-by-side 3:2 large plates!)
  drawSectionEyebrow(59, "PRIORITY ELEVATIONS  -  FRONT & BACK VIEWS");

  const plateGap = 7;
  const plateW = (usableW - plateGap) / 2; // 131 mm
  const plateImgH = Number((plateW / 1.5).toFixed(2)); // 87.33 mm exact 3:2
  const plateFootH = 12;

  if (frontView) {
    drawViewPlate(
      frontView,
      marginX,
      62,
      plateW,
      plateImgH,
      plateFootH,
      "PRIORITY 01"
    );
  }
  if (backView) {
    drawViewPlate(
      backView,
      marginX + plateW + plateGap,
      62,
      plateW,
      plateImgH,
      plateFootH,
      "PRIORITY 02"
    );
  }

  // Description & Bundle Manifest below plates (y = 166..194)
  const descY = 166;
  doc.setFillColor(...softCardBg);
  doc.setDrawColor(...hairline);
  doc.setLineWidth(0.3);
  doc.roundedRect(marginX, descY, usableW, 27, 2.2, 2.2, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.2);
  doc.setTextColor(...goldAccent);
  doc.text("ARCHITECTURAL NOTES", marginX + 4.5, descY + 5.8);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.2);
  doc.setTextColor(...darkInk);
  const descLines = doc.splitTextToSize(
    toPdfText(variant.description),
    usableW - 9
  );
  doc.text(descLines.slice(0, 2), marginX + 4.5, descY + 11.2);

  doc.setDrawColor(...hairline);
  doc.line(marginX + 4.5, descY + 18.8, pageW - marginX - 4.5, descY + 18.8);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  doc.setTextColor(...subtleInk);
  const manifestText = views
    .map((v, idx) => `${String(idx + 1).padStart(2, "0")} ${v.label}`)
    .join("   |   ");
  doc.text(
    toPdfText(`ZIP ARCHIVE VIEWS:   ${manifestText}`),
    marginX + 4.5,
    descY + 23.6
  );

  drawFooter(1);

  // =========================================================================
  // PAGE 2: PRIORITY SIDE ELEVATIONS (LEFT & RIGHT) + FULL SPEC TABLE
  // =========================================================================
  doc.addPage("a4", "landscape");
  drawRunningHeader("Priority Side Elevations");

  drawSectionEyebrow(25.5, "PRIORITY ELEVATIONS  -  LEFT & RIGHT SIDE VIEWS");

  if (leftView) {
    drawViewPlate(
      leftView,
      marginX,
      29,
      plateW,
      plateImgH,
      plateFootH,
      "PRIORITY 03"
    );
  }
  if (rightView) {
    drawViewPlate(
      rightView,
      marginX + plateW + plateGap,
      29,
      plateW,
      plateImgH,
      plateFootH,
      "PRIORITY 04"
    );
  }

  // Detailed Specification Table below side plates (y = 134..193)
  const tableY = 135;
  const tableH = 57;
  doc.setFillColor(...softCardBg);
  doc.setDrawColor(...hairline);
  doc.setLineWidth(0.35);
  doc.roundedRect(marginX, tableY, usableW, tableH, 2.5, 2.5, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(...goldAccent);
  doc.text("COMPLETE SPECIFICATION SCHEDULE", marginX + 5, tableY + 6.5);

  doc.setDrawColor(...hairline);
  doc.line(marginX + 5, tableY + 9.2, pageW - marginX - 5, tableY + 9.2);

  const leftRows: Array<[string, string]> = [
    ["Furniture Category", spec.shortLabel],
    ["Design Variant", `${variant.name} (${variant.shortTag})`],
    ["Collection", variant.collection],
    [
      "Overall Dimensions",
      `W ${dims.width} cm  x  D ${dims.depth} cm  x  H ${dims.height} cm`,
    ],
    [
      "Structure & Options",
      structureSummaryParts.join(" | ") || "Standard Architectural Frame",
    ],
    [
      "Styling Extras",
      studioState.config.showExtras
        ? `${variant.extrasLabel} (Included)`
        : "Hidden (Core Furniture Piece Only)",
    ],
  ];

  const rightRows: Array<{ label: string; value: string; hex?: string }> = [
    {
      label: spec.primaryFinishLabel,
      value: primarySwatch.name,
      hex: primarySwatch.swatchHex,
    },
    {
      label: spec.secondaryFinishLabel,
      value: secondarySwatch.name,
      hex: secondarySwatch.swatchHex,
    },
    {
      label: "Metal Inlay & Trim",
      value: metalSwatch.name,
      hex: metalSwatch.swatchHex,
    },
    ...(variant.supportsChairCustom && studioState.config.showExtras
      ? [
          {
            label: "Chair Upholstery",
            value: `${chairSwatch.name} (${titleCaseWords(studioState.config.chairBackStyle)})`,
            hex: chairSwatch.swatchHex,
          },
        ]
      : [
          {
            label: "LED Cove Lighting",
            value: variant.supportsLed
              ? studioState.config.ledAccentOn
                ? `Enabled (${ledTone.label})`
                : "Disabled"
              : "Not Applicable",
            hex:
              variant.supportsLed && studioState.config.ledAccentOn
                ? ledTone.swatchHex
                : undefined,
          },
        ]),
    {
      label: "Studio Environment",
      value: `${titleCaseWords(studioState.lightingPreset)} Mood | Brightness ${Math.round(studioState.brightness * 100)}%`,
    },
    {
      label: "3D Dimension Overlay",
      value: studioState.showDimensions ? "Visible in Renders" : "Clean Studio Render",
    },
  ];

  const midSplitX = marginX + usableW / 2;
  doc.setDrawColor(...hairline);
  doc.line(midSplitX, tableY + 11, midSplitX, tableY + tableH - 4);

  leftRows.forEach(([label, value], idx) => {
    const rowY = tableY + 15.2 + idx * 6.9;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.6);
    doc.setTextColor(...mutedInk);
    doc.text(toPdfText(label), marginX + 5, rowY);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...darkInk);
    doc.text(
      fitSingleLine(value, midSplitX - (marginX + 43) - 3),
      marginX + 43,
      rowY
    );
  });

  rightRows.forEach((row, idx) => {
    const rowY = tableY + 15.2 + idx * 6.9;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.6);
    doc.setTextColor(...mutedInk);
    doc.text(toPdfText(row.label), midSplitX + 5, rowY);

    let valX = midSplitX + 43;
    if (row.hex) {
      drawSwatchDot(valX + 1.5, rowY - 0.9, row.hex, 1.5);
      valX += 4.6;
    }
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...darkInk);
    doc.text(
      fitSingleLine(row.value, pageW - marginX - valX - 3),
      valX,
      rowY
    );
  });

  drawFooter(2);

  // =========================================================================
  // PAGE 3: ADDITIONAL STUDIO ANGLES (3/4, TOP, DETAIL, CURRENT/FOOTPRINT)
  // =========================================================================
  doc.addPage("a4", "landscape");
  drawRunningHeader("Perspective, Top Plan & Detail Views");

  drawSectionEyebrow(24.5, "ADDITIONAL STUDIO ANGLES & MATERIAL PALETTE");

  // Left 2x2 grid with exact 3:2 image proportions (102 x 68 mm each!)
  const gridGapX = 6;
  const gridGapY = 6;
  const miniCardW = 102;
  const miniImgH = 68; // exact 3:2
  const miniFootH = 9.5;
  const miniCardH = miniImgH + miniFootH; // 77.5 mm
  const gridStartY = 28;

  const gridSlots = [
    { x: marginX, y: gridStartY },
    { x: marginX + miniCardW + gridGapX, y: gridStartY },
    { x: marginX, y: gridStartY + miniCardH + gridGapY },
    {
      x: marginX + miniCardW + gridGapX,
      y: gridStartY + miniCardH + gridGapY,
    },
  ];

  gridSlots.forEach((slot, idx) => {
    const view = secondaryViews[idx];
    if (view) {
      drawViewPlate(
        view,
        slot.x,
        slot.y,
        miniCardW,
        miniImgH,
        miniFootH,
        `VIEW 0${idx + 5}`
      );
    } else {
      // Render a crisp architectural footprint schematic in the 4th card when 7 views are exported
      doc.setFillColor(...softCardBg);
      doc.setDrawColor(...hairline);
      doc.setLineWidth(0.35);
      doc.roundedRect(slot.x, slot.y, miniCardW, miniCardH, 2.2, 2.2, "FD");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(7.2);
      doc.setTextColor(...goldAccent);
      doc.text(
        "ARCHITECTURAL FLOOR FOOTPRINT",
        slot.x + miniCardW / 2,
        slot.y + 8,
        { align: "center" }
      );

      // Scaled top-down proportion box
      const maxBoxW = 60;
      const maxBoxH = 34;
      const scale = Math.min(maxBoxW / dims.width, maxBoxH / dims.depth);
      const rectW = Math.max(18, dims.width * scale);
      const rectD = Math.max(12, dims.depth * scale);
      const rx = slot.x + (miniCardW - rectW) / 2;
      const ry = slot.y + 16 + (maxBoxH - rectD) / 2;

      doc.setFillColor(...creamBg);
      doc.setDrawColor(...darkInk);
      doc.setLineWidth(0.45);
      doc.roundedRect(rx, ry, rectW, rectD, 2, 2, "FD");

      // Center crosshair & orientation labels
      doc.setFont("helvetica", "bold");
      doc.setFontSize(6.5);
      doc.setTextColor(...mutedInk);
      doc.text("BACK", rx + rectW / 2, ry - 2.2, { align: "center" });
      doc.text("FRONT", rx + rectW / 2, ry + rectD + 4.2, { align: "center" });

      // Width dimension arrow below
      const dimLineY = ry + rectD + 8.5;
      doc.setDrawColor(...goldAccent);
      doc.setLineWidth(0.35);
      doc.line(rx, dimLineY, rx + rectW, dimLineY);
      doc.line(rx, dimLineY - 1.5, rx, dimLineY + 1.5);
      doc.line(rx + rectW, dimLineY - 1.5, rx + rectW, dimLineY + 1.5);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(...darkInk);
      doc.text(
        `W ${dims.width} cm  |  D ${dims.depth} cm  |  H ${dims.height} cm`,
        slot.x + miniCardW / 2,
        slot.y + miniCardH - 5.5,
        { align: "center" }
      );
    }
  });

  // Right Vertical Material Palette Sidebar (x = 230..283, y = 28..189)
  const sideX = marginX + miniCardW * 2 + gridGapX + 6; // 14 + 204 + 12 = 230 mm
  const sideW = pageW - marginX - sideX; // 53 mm
  const sideH = miniCardH * 2 + gridGapY; // 161 mm

  doc.setFillColor(...softCardBg);
  doc.setDrawColor(...hairline);
  doc.setLineWidth(0.35);
  doc.roundedRect(sideX, gridStartY, sideW, sideH, 2.5, 2.5, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.2);
  doc.setTextColor(...goldAccent);
  doc.text("MATERIAL SWATCHES", sideX + 4, gridStartY + 7);

  const paletteSwatches: Array<{
    role: string;
    name: string;
    hex: string;
  }> = [
    {
      role: spec.primaryFinishLabel,
      name: primarySwatch.name,
      hex: primarySwatch.swatchHex,
    },
    {
      role: spec.secondaryFinishLabel,
      name: secondarySwatch.name,
      hex: secondarySwatch.swatchHex,
    },
    {
      role: "Metal Inlay & Trim",
      name: metalSwatch.name,
      hex: metalSwatch.swatchHex,
    },
  ];

  if (variant.supportsChairCustom && studioState.config.showExtras) {
    paletteSwatches.push({
      role: "Chair Upholstery",
      name: chairSwatch.name,
      hex: chairSwatch.swatchHex,
    });
  } else if (variant.supportsLed && studioState.config.ledAccentOn) {
    paletteSwatches.push({
      role: "LED Cove Warmth",
      name: ledTone.label,
      hex: ledTone.swatchHex,
    });
  }

  let curY = gridStartY + 12;
  for (const sw of paletteSwatches) {
    const rgb = hexToRgb(sw.hex);
    doc.setFillColor(rgb.r, rgb.g, rgb.b);
    doc.setDrawColor(...hairline);
    doc.setLineWidth(0.3);
    doc.roundedRect(sideX + 4, curY, sideW - 8, 12, 1.8, 1.8, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.4);
    doc.setTextColor(...subtleInk);
    doc.text(toPdfText(sw.role.toUpperCase()), sideX + 4, curY + 15.8);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.6);
    doc.setTextColor(...darkInk);
    const wrappedName = doc.splitTextToSize(toPdfText(sw.name), sideW - 8);
    doc.text(wrappedName.slice(0, 2), sideX + 4, curY + 19.6);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.6);
    doc.setTextColor(...mutedInk);
    doc.text(sw.hex.toUpperCase(), sideX + sideW - 4, curY + 15.8, {
      align: "right",
    });

    curY += 26.5;
  }

  // Interactive 3D Link Card at bottom of sidebar
  const linkBoxY = gridStartY + sideH - 28;
  doc.setFillColor(...darkInk);
  doc.roundedRect(sideX + 4, linkBoxY, sideW - 8, 23, 2.2, 2.2, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  doc.setTextColor(...goldAccent);
  doc.text("INTERACTIVE 3D LINK", sideX + 7, linkBoxY + 6.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(232, 226, 217);
  const hintLines = doc.splitTextToSize(
    "Inspect this exact finish & angle live in 3D Studio.",
    sideW - 14
  );
  doc.text(hintLines.slice(0, 2), sideX + 7, linkBoxY + 11.8);

  if (shareUrl && shareUrl.startsWith("http")) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.4);
    doc.setTextColor(...white);
    doc.textWithLink("Launch 3D View ->", sideX + 7, linkBoxY + 19.6, {
      url: shareUrl,
    });
  }

  drawFooter(3);

  const buffer = doc.output("arraybuffer");
  return new Uint8Array(buffer);
}

/**
 * Bundles all captured high-resolution view PNGs (priority views 01-04 first)
 * together with the architectural specification PDF into a single ZIP archive.
 */
export async function buildFurnitureZipBlob(
  studioState: ShareableStudioState,
  views: CapturedViewImage[],
  pdfBytes: Uint8Array
): Promise<{ blob: Blob; filename: string; pdfFilename: string }> {
  const { zip } = await import("fflate");
  const baseName = buildExportBaseName(studioState);
  const pdfFilename = `${baseName}-spec-sheet.pdf`;
  const zipFilename = `${baseName}-views-and-pdf.zip`;

  // PNGs and compressed PDF streams are already compressed; STORE (level 0)
  // makes packaging instantaneous and avoids wasted CPU cycles.
  const entries: Record<string, [Uint8Array, { level: 0 }]> = {};
  for (const view of views) {
    entries[view.filename] = [view.pngBytes, { level: 0 }];
  }
  entries[pdfFilename] = [pdfBytes, { level: 0 }];

  const zippedBytes = await new Promise<Uint8Array>((resolve, reject) => {
    zip(entries, { level: 0 }, (err, data) => {
      if (err) {
        reject(new Error("Failed to assemble ZIP archive", { cause: err }));
        return;
      }
      resolve(data);
    });
  });

  return {
    blob: toExactBlob(zippedBytes, "application/zip"),
    filename: zipFilename,
    pdfFilename,
  };
}

/**
 * Creates a downloadable Blob for the standalone specification PDF.
 */
export function buildFurniturePdfBlob(
  studioState: ShareableStudioState,
  pdfBytes: Uint8Array
): { blob: Blob; filename: string } {
  const baseName = buildExportBaseName(studioState);
  return {
    blob: toExactBlob(pdfBytes, "application/pdf"),
    filename: `${baseName}-spec-sheet.pdf`,
  };
}
