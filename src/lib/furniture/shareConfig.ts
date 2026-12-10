import {
  FURNITURE_CATALOG,
  LED_TONE_OPTIONS,
  METAL_HARDWARE_SWATCHES,
  SOFA_UPHOLSTERY_SWATCHES,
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
  type LedTone,
  type LightingPresetId,
  type MetalFinishId,
  type SofaBackStyle,
  type SofaBayCount,
  type TimberProfile,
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

const VALID_FURNITURE_IDS: FurnitureId[] = ["sofa", "dining-table"];
const VALID_LIGHTING: LightingPresetId[] = ["daylight", "golden", "evening"];
const VALID_CAMERA_PRESETS: CameraPresetId[] = [
  "hero",
  "front",
  "side",
  "top",
  "detail",
];
const VALID_SOFA_BACKS: SofaBackStyle[] = ["smooth", "ribbed", "tufted"];
const VALID_CHAIR_BACKS: ChairBackStyle[] = [
  "medallion-slat",
  "fluted-solid",
  "upholstered-pad",
];
const VALID_TIMBER_PROFILES: TimberProfile[] = ["standard", "heavy", "massive"];
const VALID_SOFA_BAYS: SofaBayCount[] = [3, 4, 5];
const VALID_TABLE_SEATS: DiningSeatCount[] = [4, 6, 8];
const VALID_GLASS_DESIGNS: GlassCenterDesign[] = [
  "medallion-lattice",
  "carved-floral",
  "fluted-gallery",
];

export function clampBrightness(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_BRIGHTNESS;
  return (
    Math.round(
      Math.max(MIN_BRIGHTNESS, Math.min(MAX_BRIGHTNESS, value)) * 100
    ) / 100
  );
}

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
  return [...pose.position.map(round2), ...pose.target.map(round2)].join(",");
}

export function decodeCameraPose(raw: string | null): CameraPose | null {
  if (!raw) return null;
  const parts = raw.split(",").map((s) => Number(s.trim()));
  if (parts.length !== 6 || parts.some((n) => !Number.isFinite(n))) {
    return null;
  }
  const clampCoord = (v: number, min: number, max: number) =>
    Math.max(min, Math.min(max, v));
  return {
    position: [
      clampCoord(parts[0], -16, 16),
      clampCoord(parts[1], 0.15, 16),
      clampCoord(parts[2], -16, 16),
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

function normalizeRawConfig(raw: {
  item?: string | null;
  v?: string | null;
  p?: string | null;
  s?: string | null;
  m?: string | null;
  extras?: string | boolean | null;
  led?: string | boolean | null;
  ledt?: string | null;
  chaise?: string | null;
  bays?: string | number | null;
  back?: string | null;
  seats?: string | number | null;
  bulk?: string | null;
  cb?: string | null;
  cc?: string | null;
  gd?: string | null;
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

  const metalFinishId: MetalFinishId =
    raw.m && METAL_HARDWARE_SWATCHES.some((m) => m.id === raw.m)
      ? (raw.m as MetalFinishId)
      : variantSpec.defaultMetalFinishId;

  const showExtras =
    typeof raw.extras === "boolean"
      ? raw.extras
      : parseBoolParam(raw.extras ?? null, variantSpec.defaultShowExtras);

  const ledAccentOn =
    typeof raw.led === "boolean"
      ? raw.led
      : parseBoolParam(raw.led ?? null, true);

  const ledTone: LedTone =
    raw.ledt && LED_TONE_OPTIONS.some((t) => t.id === raw.ledt)
      ? (raw.ledt as LedTone)
      : "warm-gold";

  const chaiseSide: ChaiseSide = raw.chaise === "right" ? "right" : "left";

  const parsedBays = Number(raw.bays);
  const sofaBays: SofaBayCount = VALID_SOFA_BAYS.includes(
    parsedBays as SofaBayCount
  )
    ? (parsedBays as SofaBayCount)
    : variantSpec.defaultSofaBays;

  const sofaBackStyle: SofaBackStyle =
    raw.back && VALID_SOFA_BACKS.includes(raw.back as SofaBackStyle)
      ? (raw.back as SofaBackStyle)
      : variantSpec.defaultSofaBackStyle;

  const parsedSeats = Number(raw.seats);
  const tableSeats: DiningSeatCount = VALID_TABLE_SEATS.includes(
    parsedSeats as DiningSeatCount
  )
    ? (parsedSeats as DiningSeatCount)
    : variantSpec.defaultTableSeats;

  const timberProfile: TimberProfile =
    raw.bulk && VALID_TIMBER_PROFILES.includes(raw.bulk as TimberProfile)
      ? (raw.bulk as TimberProfile)
      : variantSpec.defaultTimberProfile;

  const chairBackStyle: ChairBackStyle =
    raw.cb && VALID_CHAIR_BACKS.includes(raw.cb as ChairBackStyle)
      ? (raw.cb as ChairBackStyle)
      : variantSpec.defaultChairBackStyle;

  const chairCushionId =
    raw.cc && SOFA_UPHOLSTERY_SWATCHES.some((sw) => sw.id === raw.cc)
      ? raw.cc
      : variantSpec.defaultChairCushionId;

  const glassCenterDesign: GlassCenterDesign =
    raw.gd && VALID_GLASS_DESIGNS.includes(raw.gd as GlassCenterDesign)
      ? (raw.gd as GlassCenterDesign)
      : variantSpec.defaultGlassCenterDesign;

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
      metalFinishId,
      showExtras,
      ledAccentOn,
      ledTone,
      chaiseSide,
      sofaBays,
      sofaBackStyle,
      tableSeats,
      timberProfile,
      chairBackStyle,
      chairCushionId,
      glassCenterDesign,
    },
    lightingPreset,
    brightness,
    autoRotate,
    showDimensions,
    cameraPreset,
    cameraPose,
  };
}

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
  if (state.config.metalFinishId !== variant.defaultMetalFinishId) {
    params.set("m", state.config.metalFinishId);
  }
  params.set("extras", state.config.showExtras ? "1" : "0");

  if (variant.supportsLed) {
    params.set("led", state.config.ledAccentOn ? "1" : "0");
    if (state.config.ledTone !== "warm-gold") {
      params.set("ledt", state.config.ledTone);
    }
  }
  if (variant.supportsChaiseSide) {
    params.set("chaise", state.config.chaiseSide);
  }
  if (variant.supportsSofaBays) {
    params.set("bays", String(state.config.sofaBays));
  }
  if (variant.supportsSofaBackStyle) {
    params.set("back", state.config.sofaBackStyle);
  }
  if (variant.supportsTableSeats) {
    params.set("seats", String(state.config.tableSeats));
  }
  if (variant.supportsTimberProfile) {
    params.set("bulk", state.config.timberProfile);
  }
  if (variant.supportsChairCustom) {
    params.set("cb", state.config.chairBackStyle);
    params.set("cc", state.config.chairCushionId);
  }
  if (
    state.furnitureId === "dining-table" &&
    isGlassFinishId(state.config.primaryFinishId)
  ) {
    params.set("gd", state.config.glassCenterDesign);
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

export function parseShareSearchParams(
  params: URLSearchParams | { get: (name: string) => string | null }
): ShareableStudioState {
  return normalizeRawConfig({
    item: params.get("item"),
    v: params.get("v"),
    p: params.get("p"),
    s: params.get("s"),
    m: params.get("m"),
    extras: params.get("extras"),
    led: params.get("led"),
    ledt: params.get("ledt"),
    chaise: params.get("chaise"),
    bays: params.get("bays"),
    back: params.get("back"),
    seats: params.get("seats"),
    bulk: params.get("bulk"),
    cb: params.get("cb"),
    cc: params.get("cc"),
    gd: params.get("gd"),
    light: params.get("light"),
    b: params.get("b"),
    specs: params.get("specs"),
    spin: params.get("spin"),
    view: params.get("view"),
    cam: params.get("cam"),
  });
}

export function serializeShareConfigJson(
  state: ShareableStudioState,
  includeCamera = true
): string {
  const variant = getVariantSpec(state.furnitureId, state.config.variantId);
  const payload: Record<string, unknown> = {
    schema: "atelier-forma-v2",
    item: state.furnitureId,
    variant: state.config.variantId,
    primaryFinish: state.config.primaryFinishId,
    secondaryFinish: state.config.secondaryFinishId,
    metalFinish: state.config.metalFinishId,
    showExtras: state.config.showExtras,
    ...(variant.supportsLed
      ? { ledAccentOn: state.config.ledAccentOn, ledTone: state.config.ledTone }
      : {}),
    ...(variant.supportsChaiseSide ? { chaiseSide: state.config.chaiseSide } : {}),
    ...(variant.supportsSofaBays ? { sofaBays: state.config.sofaBays } : {}),
    ...(variant.supportsSofaBackStyle
      ? { sofaBackStyle: state.config.sofaBackStyle }
      : {}),
    ...(variant.supportsTableSeats ? { tableSeats: state.config.tableSeats } : {}),
    ...(variant.supportsTimberProfile
      ? { timberProfile: state.config.timberProfile }
      : {}),
    ...(variant.supportsChairCustom
      ? {
          chairBackStyle: state.config.chairBackStyle,
          chairCushion: state.config.chairCushionId,
        }
      : {}),
    ...(state.furnitureId === "dining-table" &&
    isGlassFinishId(state.config.primaryFinishId)
      ? { glassCenterDesign: state.config.glassCenterDesign }
      : {}),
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

export function parseSharedInput(
  input: string
): { ok: true; state: ShareableStudioState } | { ok: false; error: string } {
  const trimmed = input.trim();
  if (!trimmed) {
    return { ok: false, error: "Paste a shareable link or JSON config first." };
  }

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
        m:
          typeof parsed.metalFinish === "string"
            ? parsed.metalFinish
            : typeof parsed.m === "string"
              ? parsed.m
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
        ledt:
          typeof parsed.ledTone === "string"
            ? parsed.ledTone
            : typeof parsed.ledt === "string"
              ? parsed.ledt
              : null,
        chaise:
          typeof parsed.chaiseSide === "string"
            ? parsed.chaiseSide
            : typeof parsed.chaise === "string"
              ? parsed.chaise
              : null,
        bays:
          typeof parsed.sofaBays === "number" || typeof parsed.sofaBays === "string"
            ? parsed.sofaBays
            : typeof parsed.bays === "number" || typeof parsed.bays === "string"
              ? parsed.bays
              : null,
        back:
          typeof parsed.sofaBackStyle === "string"
            ? parsed.sofaBackStyle
            : typeof parsed.back === "string"
              ? parsed.back
              : null,
        seats:
          typeof parsed.tableSeats === "number" || typeof parsed.tableSeats === "string"
            ? parsed.tableSeats
            : typeof parsed.seats === "number" || typeof parsed.seats === "string"
              ? parsed.seats
              : null,
        bulk:
          typeof parsed.timberProfile === "string"
            ? parsed.timberProfile
            : typeof parsed.bulk === "string"
              ? parsed.bulk
              : null,
        cb:
          typeof parsed.chairBackStyle === "string"
            ? parsed.chairBackStyle
            : typeof parsed.cb === "string"
              ? parsed.cb
              : null,
        cc:
          typeof parsed.chairCushion === "string"
            ? parsed.chairCushion
            : typeof parsed.cc === "string"
              ? parsed.cc
              : null,
        gd:
          typeof parsed.glassCenterDesign === "string"
            ? parsed.glassCenterDesign
            : typeof parsed.gd === "string"
              ? parsed.gd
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
      return {
        ok: false,
        error: "Could not parse JSON. Check syntax and try again.",
      };
    }
  }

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
