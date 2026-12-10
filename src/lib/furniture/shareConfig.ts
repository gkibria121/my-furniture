import {
  FURNITURE_CATALOG,
  getVariantSpec,
  type CameraPresetId,
  type ChaiseSide,
  type FurnitureConfig,
  type FurnitureId,
  type FurnitureVariantId,
  type LightingPresetId,
} from "@/lib/furniture/catalog";

export interface CameraPose {
  position: [number, number, number];
  target: [number, number, number];
}

export interface ShareableStudioState {
  furnitureId: FurnitureId;
  config: FurnitureConfig;
  lightingPreset: LightingPresetId;
  brightness: number;
  autoRotate: boolean;
  showDimensions: boolean;
  cameraPreset: CameraPresetId;
  cameraPose: CameraPose | null;
}

export const DEFAULT_BRIGHTNESS = 0.8;
export const MIN_BRIGHTNESS = 0.35;
export const MAX_BRIGHTNESS = 1.4;

export function clampBrightness(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_BRIGHTNESS;
  return Math.round(Math.max(MIN_BRIGHTNESS, Math.min(MAX_BRIGHTNESS, value)) * 100) / 100;
}

const VALID_FURNITURE_IDS: FurnitureId[] = ["sofa", "dining-table"];
const VALID_LIGHTING: LightingPresetId[] = ["daylight", "golden", "evening"];
const VALID_CAMERA_PRESETS: CameraPresetId[] = [
  "hero",
  "front",
  "side",
  "top",
  "detail",
];

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function isFiniteNumber(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

function parseBoolParam(value: string | null, fallback: boolean): boolean {
  if (value === null) return fallback;
  const lower = value.trim().toLowerCase();
  if (lower === "1" || lower === "true" || lower === "yes") return true;
  if (lower === "0" || lower === "false" || lower === "no") return false;
  return fallback;
}

export function encodeCameraPose(pose: CameraPose): string {
  const nums = [
    ...pose.position.map(round2),
    ...pose.target.map(round2),
  ];
  return nums.join(",");
}

export function decodeCameraPose(raw: string | null): CameraPose | null {
  if (!raw) return null;
  const parts = raw.split(",").map((s) => Number(s.trim()));
  if (parts.length !== 6 || parts.some((n) => !Number.isFinite(n))) {
    return null;
  }
  // Guard against extreme / broken camera coordinates
  const clampCoord = (v: number, min: number, max: number) =>
    Math.max(min, Math.min(max, v));
  return {
    position: [
      clampCoord(parts[0], -15, 15),
      clampCoord(parts[1], 0.15, 15),
      clampCoord(parts[2], -15, 15),
    ],
    target: [
      clampCoord(parts[3], -6, 6),
      clampCoord(parts[4], -1, 5),
      clampCoord(parts[5], -6, 6),
    ],
  };
}

export function getDefaultStudioState(): ShareableStudioState {
  return {
    furnitureId: "sofa",
    config: { ...FURNITURE_CATALOG.sofa.defaultConfig },
    lightingPreset: "daylight",
    brightness: DEFAULT_BRIGHTNESS,
    autoRotate: false,
    showDimensions: false,
    cameraPreset: "hero",
    cameraPose: null,
  };
}

/**
 * Validates and normalizes an untrusted partial object into a safe ShareableStudioState.
 */
function normalizeRawConfig(raw: {
  item?: string | null;
  v?: string | null;
  p?: string | null;
  s?: string | null;
  extras?: string | boolean | null;
  led?: string | boolean | null;
  chaise?: string | null;
  light?: string | null;
  b?: string | number | null;
  specs?: string | boolean | null;
  spin?: string | boolean | null;
  view?: string | null;
  cam?: string | CameraPose | null;
}): ShareableStudioState {
  const furnitureId: FurnitureId =
    raw.item && VALID_FURNITURE_IDS.includes(raw.item as FurnitureId)
      ? (raw.item as FurnitureId)
      : "sofa";

  const spec = FURNITURE_CATALOG[furnitureId];
  const matchedVariant = spec.variants.find((v) => v.id === raw.v);
  const variantSpec = matchedVariant ?? spec.variants[0];
  const variantId: FurnitureVariantId = variantSpec.id;

  const primaryFinishId =
    raw.p && spec.primarySwatches.some((sw) => sw.id === raw.p)
      ? raw.p
      : variantSpec.defaultPrimaryFinishId;

  const secondaryFinishId =
    raw.s && spec.secondarySwatches.some((sw) => sw.id === raw.s)
      ? raw.s
      : variantSpec.defaultSecondaryFinishId;

  const showExtras =
    typeof raw.extras === "boolean"
      ? raw.extras
      : parseBoolParam(raw.extras ?? null, variantSpec.defaultShowExtras);

  const ledAccentOn =
    typeof raw.led === "boolean"
      ? raw.led
      : parseBoolParam(raw.led ?? null, true);

  const chaiseSide: ChaiseSide =
    raw.chaise === "right" ? "right" : "left";

  const lightingPreset: LightingPresetId =
    raw.light && VALID_LIGHTING.includes(raw.light as LightingPresetId)
      ? (raw.light as LightingPresetId)
      : "daylight";

  const brightness =
    typeof raw.b === "number"
      ? clampBrightness(raw.b)
      : typeof raw.b === "string" && raw.b.trim() !== ""
        ? clampBrightness(Number(raw.b))
        : DEFAULT_BRIGHTNESS;

  const showDimensions =
    typeof raw.specs === "boolean"
      ? raw.specs
      : parseBoolParam(raw.specs ?? null, false);

  const autoRotate =
    typeof raw.spin === "boolean"
      ? raw.spin
      : parseBoolParam(raw.spin ?? null, false);

  const cameraPreset: CameraPresetId =
    raw.view && VALID_CAMERA_PRESETS.includes(raw.view as CameraPresetId)
      ? (raw.view as CameraPresetId)
      : "hero";

  let cameraPose: CameraPose | null = null;
  if (typeof raw.cam === "string") {
    cameraPose = decodeCameraPose(raw.cam);
  } else if (
    raw.cam &&
    typeof raw.cam === "object" &&
    Array.isArray(raw.cam.position) &&
    Array.isArray(raw.cam.target) &&
    raw.cam.position.length === 3 &&
    raw.cam.target.length === 3 &&
    raw.cam.position.every(isFiniteNumber) &&
    raw.cam.target.every(isFiniteNumber)
  ) {
    cameraPose = decodeCameraPose(
      [...raw.cam.position, ...raw.cam.target].join(",")
    );
  }

  return {
    furnitureId,
    config: {
      variantId,
      primaryFinishId,
      secondaryFinishId,
      showExtras,
      ledAccentOn,
      chaiseSide,
    },
    lightingPreset,
    brightness,
    autoRotate,
    showDimensions,
    cameraPreset,
    cameraPose,
  };
}

/**
 * Serializes the active furniture & studio view state into clean, compact query params.
 */
export function buildShareSearchParams(
  state: ShareableStudioState,
  options?: { includeCamera?: boolean }
): URLSearchParams {
  const includeCamera = options?.includeCamera ?? true;
  const variant = getVariantSpec(state.furnitureId, state.config.variantId);
  const params = new URLSearchParams();

  params.set("item", state.furnitureId);
  params.set("v", state.config.variantId);
  params.set("p", state.config.primaryFinishId);
  params.set("s", state.config.secondaryFinishId);
  params.set("extras", state.config.showExtras ? "1" : "0");

  if (variant.supportsLed) {
    params.set("led", state.config.ledAccentOn ? "1" : "0");
  }
  if (variant.supportsChaiseSide) {
    params.set("chaise", state.config.chaiseSide);
  }

  if (state.lightingPreset !== "daylight") {
    params.set("light", state.lightingPreset);
  }
  if (Math.abs(state.brightness - DEFAULT_BRIGHTNESS) > 0.005) {
    params.set("b", String(round2(state.brightness)));
  }
  if (state.showDimensions) {
    params.set("specs", "1");
  }
  if (state.autoRotate) {
    params.set("spin", "1");
  }

  if (includeCamera && state.cameraPose) {
    params.set("cam", encodeCameraPose(state.cameraPose));
  } else if (state.cameraPreset !== "hero") {
    params.set("view", state.cameraPreset);
  }

  return params;
}

/**
 * Builds a complete shareable URL string using the current browser origin & path.
 */
export function buildShareUrl(
  state: ShareableStudioState,
  options?: { includeCamera?: boolean; origin?: string; pathname?: string }
): string {
  const params = buildShareSearchParams(state, {
    includeCamera: options?.includeCamera ?? true,
  });
  const origin =
    options?.origin ??
    (typeof window !== "undefined" ? window.location.origin : "");
  const pathname =
    options?.pathname ??
    (typeof window !== "undefined" ? window.location.pathname : "/");
  const query = params.toString();
  return query ? `${origin}${pathname}?${query}` : `${origin}${pathname}`;
}

/**
 * Parses URLSearchParams into a validated ShareableStudioState.
 */
export function parseShareSearchParams(
  params: URLSearchParams | { get: (name: string) => string | null }
): ShareableStudioState {
  return normalizeRawConfig({
    item: params.get("item"),
    v: params.get("v"),
    p: params.get("p"),
    s: params.get("s"),
    extras: params.get("extras"),
    led: params.get("led"),
    chaise: params.get("chaise"),
    light: params.get("light"),
    b: params.get("b"),
    specs: params.get("specs"),
    spin: params.get("spin"),
    view: params.get("view"),
    cam: params.get("cam"),
  });
}

/**
 * Serializes the studio configuration as human-readable JSON for sharing or quoting.
 */
export function serializeShareConfigJson(
  state: ShareableStudioState,
  includeCamera = true
): string {
  const variant = getVariantSpec(state.furnitureId, state.config.variantId);
  const payload: Record<string, unknown> = {
    schema: "atelier-forma-v1",
    item: state.furnitureId,
    variant: state.config.variantId,
    primaryFinish: state.config.primaryFinishId,
    secondaryFinish: state.config.secondaryFinishId,
    showExtras: state.config.showExtras,
    ...(variant.supportsLed ? { ledAccentOn: state.config.ledAccentOn } : {}),
    ...(variant.supportsChaiseSide ? { chaiseSide: state.config.chaiseSide } : {}),
    lighting: state.lightingPreset,
    brightness: round2(state.brightness),
    showDimensions: state.showDimensions,
    autoRotate: state.autoRotate,
    cameraPreset: state.cameraPreset,
    ...(includeCamera && state.cameraPose
      ? {
          cameraPose: {
            position: state.cameraPose.position.map(round2),
            target: state.cameraPose.target.map(round2),
          },
        }
      : {}),
  };
  return JSON.stringify(payload, null, 2);
}

/**
 * Accepts a full share URL, a query string (?item=...), or a JSON config string
 * and returns a validated ShareableStudioState or a user-friendly error.
 */
export function parseSharedInput(
  input: string
): { ok: true; state: ShareableStudioState } | { ok: false; error: string } {
  const trimmed = input.trim();
  if (!trimmed) {
    return { ok: false, error: "Paste a shareable link or JSON config first." };
  }

  // 1. Try JSON format
  if (trimmed.startsWith("{")) {
    try {
      const parsed = JSON.parse(trimmed) as Record<string, unknown>;
      if (!parsed || typeof parsed !== "object") {
        return { ok: false, error: "Invalid JSON configuration object." };
      }
      const itemVal =
        typeof parsed.item === "string"
          ? parsed.item
          : typeof parsed.furnitureId === "string"
            ? parsed.furnitureId
            : null;
      if (!itemVal || !VALID_FURNITURE_IDS.includes(itemVal as FurnitureId)) {
        return {
          ok: false,
          error: 'Config JSON must specify "item": "sofa" or "dining-table".',
        };
      }
      const state = normalizeRawConfig({
        item: itemVal,
        v:
          typeof parsed.variant === "string"
            ? parsed.variant
            : typeof parsed.v === "string"
              ? parsed.v
              : null,
        p:
          typeof parsed.primaryFinish === "string"
            ? parsed.primaryFinish
            : typeof parsed.p === "string"
              ? parsed.p
              : null,
        s:
          typeof parsed.secondaryFinish === "string"
            ? parsed.secondaryFinish
            : typeof parsed.s === "string"
              ? parsed.s
              : null,
        extras:
          typeof parsed.showExtras === "boolean"
            ? parsed.showExtras
            : typeof parsed.extras === "boolean"
              ? parsed.extras
              : null,
        led:
          typeof parsed.ledAccentOn === "boolean"
            ? parsed.ledAccentOn
            : typeof parsed.led === "boolean"
              ? parsed.led
              : null,
        chaise:
          typeof parsed.chaiseSide === "string"
            ? parsed.chaiseSide
            : typeof parsed.chaise === "string"
              ? parsed.chaise
              : null,
        light:
          typeof parsed.lighting === "string"
            ? parsed.lighting
            : typeof parsed.light === "string"
              ? parsed.light
              : null,
        b:
          typeof parsed.brightness === "number"
            ? parsed.brightness
            : typeof parsed.b === "number" || typeof parsed.b === "string"
              ? parsed.b
              : null,
        specs:
          typeof parsed.showDimensions === "boolean"
            ? parsed.showDimensions
            : typeof parsed.specs === "boolean"
              ? parsed.specs
              : null,
        spin:
          typeof parsed.autoRotate === "boolean"
            ? parsed.autoRotate
            : typeof parsed.spin === "boolean"
              ? parsed.spin
              : null,
        view:
          typeof parsed.cameraPreset === "string"
            ? parsed.cameraPreset
            : typeof parsed.view === "string"
              ? parsed.view
              : null,
        cam: (parsed.cameraPose ?? parsed.cam ?? null) as CameraPose | string | null,
      });
      return { ok: true, state };
    } catch {
      return { ok: false, error: "Could not parse JSON. Check syntax and try again." };
    }
  }

  // 2. Try URL or raw query string (?item=... or item=...)
  let queryStr = trimmed;
  try {
    if (trimmed.includes("://")) {
      const url = new URL(trimmed);
      queryStr = url.search;
    } else if (trimmed.includes("?")) {
      queryStr = trimmed.slice(trimmed.indexOf("?"));
    }
  } catch {
    return { ok: false, error: "Invalid URL format." };
  }

  const params = new URLSearchParams(queryStr);
  const item = params.get("item");
  const variant = params.get("v");
  if (!item && !variant) {
    return {
      ok: false,
      error: "No furniture config parameters found in that link.",
    };
  }

  return { ok: true, state: parseShareSearchParams(params) };
}
