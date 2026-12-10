export type FurnitureId = "sofa" | "dining-table";

export type FurnitureVariantId =
  | "imperial-fluted"
  | "dynasty-ribbed"
  | "emperor-u-shape"
  | "oslo-nordic"
  | "imperial-walnut-table"
  | "sovereign-arch-table"
  | "aarhus-trestle-table";

export type CameraPresetId = "hero" | "front" | "side" | "top" | "detail";

export type LightingPresetId = "daylight" | "golden" | "evening";

export type ChaiseSide = "left" | "right";

export type MetalFinishId =
  | "champagne-gold"
  | "antique-bronze"
  | "matte-black"
  | "brushed-silver";

export type SofaBackStyle = "smooth" | "ribbed" | "tufted";

export type ChairBackStyle = "medallion-slat" | "fluted-solid" | "upholstered-pad";

export type TimberProfile = "standard" | "heavy" | "massive";

export type GlassCenterDesign =
  | "medallion-lattice"
  | "carved-floral"
  | "fluted-gallery";

export type LedTone = "warm-gold" | "soft-ivory" | "amber";

export type SofaBayCount = 3 | 4 | 5;

export type DiningSeatCount = 4 | 6 | 8;

export type TextureKind =
  | "boucle"
  | "linen"
  | "velvet"
  | "leather"
  | "wood-oak"
  | "wood-walnut"
  | "wood-ash"
  | "wood-rosewood"
  | "travertine"
  | "glass-clear"
  | "glass-smoked"
  | "matte-metal"
  | "brushed-brass";

export interface MaterialSwatch {
  id: string;
  name: string;
  swatchHex: string;
  baseHex: string;
  accentHex: string;
  roughness: number;
  metalness: number;
  sheen?: number;
  sheenHex?: string;
  clearcoat?: number;
  textureKind: TextureKind;
  pillowColors?: [string, string];
}

export interface MetalSwatch {
  id: MetalFinishId;
  name: string;
  swatchHex: string;
  roughness: number;
  metalness: number;
}

export interface CameraPreset {
  id: CameraPresetId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

export interface FurnitureConfig {
  variantId: FurnitureVariantId;
  primaryFinishId: string;
  secondaryFinishId: string;
  metalFinishId: MetalFinishId;
  showExtras: boolean;
  ledAccentOn: boolean;
  ledTone: LedTone;
  chaiseSide: ChaiseSide;
  // Sofa structural configs
  sofaBays: SofaBayCount;
  sofaBackStyle: SofaBackStyle;
  // Dining structural configs
  tableSeats: DiningSeatCount;
  timberProfile: TimberProfile;
  chairBackStyle: ChairBackStyle;
  chairCushionId: string;
  glassCenterDesign: GlassCenterDesign;
}

export interface FurnitureVariantSpec {
  id: FurnitureVariantId;
  name: string;
  shortTag: string;
  collection: string;
  description: string;
  dimensionsCm: {
    width: number;
    depth: number;
    height: number;
  };
  extrasLabel: string;
  extrasDescription: string;
  supportsLed: boolean;
  supportsChaiseSide: boolean;
  supportsSofaBays: boolean;
  supportsSofaBackStyle: boolean;
  supportsTableSeats: boolean;
  supportsTimberProfile: boolean;
  supportsChairCustom: boolean;
  defaultPrimaryFinishId: string;
  defaultSecondaryFinishId: string;
  defaultMetalFinishId: MetalFinishId;
  defaultShowExtras: boolean;
  defaultSofaBays: SofaBayCount;
  defaultSofaBackStyle: SofaBackStyle;
  defaultTableSeats: DiningSeatCount;
  defaultTimberProfile: TimberProfile;
  defaultChairBackStyle: ChairBackStyle;
  defaultChairCushionId: string;
  defaultGlassCenterDesign: GlassCenterDesign;
  cameraPresets: CameraPreset[];
}

export interface FurnitureSpec {
  id: FurnitureId;
  shortLabel: string;
  variants: FurnitureVariantSpec[];
  primaryFinishLabel: string;
  primarySwatches: MaterialSwatch[];
  secondaryFinishLabel: string;
  secondarySwatches: MaterialSwatch[];
  defaultConfig: FurnitureConfig;
}

export const METAL_HARDWARE_SWATCHES: MetalSwatch[] = [
  {
    id: "champagne-gold",
    name: "Champagne Gold",
    swatchHex: "#C9A96A",
    roughness: 0.28,
    metalness: 0.88,
  },
  {
    id: "antique-bronze",
    name: "Antique Bronze",
    swatchHex: "#8C6846",
    roughness: 0.36,
    metalness: 0.82,
  },
  {
    id: "matte-black",
    name: "Obsidian Black",
    swatchHex: "#24262A",
    roughness: 0.44,
    metalness: 0.78,
  },
  {
    id: "brushed-silver",
    name: "Brushed Silver",
    swatchHex: "#C7CCD4",
    roughness: 0.26,
    metalness: 0.9,
  },
];

export const LED_TONE_OPTIONS: Array<{
  id: LedTone;
  label: string;
  swatchHex: string;
  emissiveHex: string;
  lightHex: string;
}> = [
  {
    id: "warm-gold",
    label: "Warm Gold",
    swatchHex: "#FFB85C",
    emissiveHex: "#FFB24C",
    lightHex: "#FFAA4A",
  },
  {
    id: "soft-ivory",
    label: "Soft Ivory",
    swatchHex: "#FFF1D6",
    emissiveHex: "#FFE6BE",
    lightHex: "#FFE3B8",
  },
  {
    id: "amber",
    label: "Deep Amber",
    swatchHex: "#F08A38",
    emissiveHex: "#F07F2B",
    lightHex: "#EB7B28",
  },
];

export const SOFA_UPHOLSTERY_SWATCHES: MaterialSwatch[] = [
  {
    id: "champagne-linen",
    name: "Champagne Ivory Linen",
    swatchHex: "#DDD3C4",
    baseHex: "#DCD2C3",
    accentHex: "#C2B6A4",
    roughness: 0.84,
    metalness: 0.0,
    sheen: 0.45,
    sheenHex: "#F8F3EA",
    textureKind: "linen",
    pillowColors: ["#533728", "#C8A667"],
  },
  {
    id: "warm-taupe-leather",
    name: "Warm Taupe Nappa Leather",
    swatchHex: "#BFAEA0",
    baseHex: "#BDAEA0",
    accentHex: "#9C8D7F",
    roughness: 0.4,
    metalness: 0.03,
    clearcoat: 0.24,
    textureKind: "leather",
    pillowColors: ["#D7CBB9", "#C9A86A"],
  },
  {
    id: "oatmeal-boucle",
    name: "Oatmeal Bouclé",
    swatchHex: "#E3DDD2",
    baseHex: "#E2DCD1",
    accentHex: "#CEC5B7",
    roughness: 0.92,
    metalness: 0.0,
    sheen: 0.48,
    sheenHex: "#F7F3EC",
    textureKind: "boucle",
    pillowColors: ["#B87454", "#6B7465"],
  },
  {
    id: "jade-velvet",
    name: "Imperial Jade Velvet",
    swatchHex: "#5D736B",
    baseHex: "#5B7169",
    accentHex: "#445750",
    roughness: 0.7,
    metalness: 0.02,
    sheen: 0.85,
    sheenHex: "#95ADA3",
    textureKind: "velvet",
    pillowColors: ["#E2D7C4", "#C8A667"],
  },
  {
    id: "cognac-leather",
    name: "Cognac Saddle Leather",
    swatchHex: "#9A5B36",
    baseHex: "#975834",
    accentHex: "#7A4223",
    roughness: 0.42,
    metalness: 0.04,
    clearcoat: 0.24,
    textureKind: "leather",
    pillowColors: ["#E4DDD2", "#47433E"],
  },
  {
    id: "midnight-velvet",
    name: "Midnight Slate Velvet",
    swatchHex: "#344254",
    baseHex: "#324052",
    accentHex: "#243040",
    roughness: 0.72,
    metalness: 0.02,
    sheen: 0.82,
    sheenHex: "#667A94",
    textureKind: "velvet",
    pillowColors: ["#D4B591", "#CFC9BF"],
  },
];

export const SOFA_WOOD_SWATCHES: MaterialSwatch[] = [
  {
    id: "imperial-walnut",
    name: "Imperial Dark Walnut",
    swatchHex: "#5C3C29",
    baseHex: "#5E3D2A",
    accentHex: "#3A2316",
    roughness: 0.36,
    metalness: 0.02,
    clearcoat: 0.26,
    textureKind: "wood-walnut",
  },
  {
    id: "royal-rosewood",
    name: "Royal Mahogany Rosewood",
    swatchHex: "#663125",
    baseHex: "#693226",
    accentHex: "#3F1B14",
    roughness: 0.34,
    metalness: 0.02,
    clearcoat: 0.3,
    textureKind: "wood-rosewood",
  },
  {
    id: "natural-oak",
    name: "Natural White Oak",
    swatchHex: "#C9A679",
    baseHex: "#C7A478",
    accentHex: "#A48056",
    roughness: 0.52,
    metalness: 0.0,
    clearcoat: 0.1,
    textureKind: "wood-oak",
  },
  {
    id: "ebony-ash",
    name: "Ebonized Smoked Ash",
    swatchHex: "#2B2826",
    baseHex: "#2B2826",
    accentHex: "#181615",
    roughness: 0.42,
    metalness: 0.04,
    clearcoat: 0.18,
    textureKind: "wood-ash",
  },
];

export const TABLE_TOP_SWATCHES: MaterialSwatch[] = [
  {
    id: "imperial-walnut",
    name: "Imperial Dark Walnut",
    swatchHex: "#5C3C29",
    baseHex: "#5E3D2A",
    accentHex: "#3A2316",
    roughness: 0.34,
    metalness: 0.02,
    clearcoat: 0.32,
    textureKind: "wood-walnut",
  },
  {
    id: "royal-rosewood",
    name: "Royal Rosewood",
    swatchHex: "#663125",
    baseHex: "#693226",
    accentHex: "#3F1B14",
    roughness: 0.32,
    metalness: 0.02,
    clearcoat: 0.34,
    textureKind: "wood-rosewood",
  },
  {
    id: "white-oak",
    name: "Natural White Oak",
    swatchHex: "#C9A576",
    baseHex: "#C9A576",
    accentHex: "#A57F52",
    roughness: 0.5,
    metalness: 0.0,
    clearcoat: 0.1,
    textureKind: "wood-oak",
  },
  {
    id: "ebonized-ash",
    name: "Ebonized Smoked Ash",
    swatchHex: "#2E2C2A",
    baseHex: "#2E2C2A",
    accentHex: "#1C1B1A",
    roughness: 0.46,
    metalness: 0.03,
    clearcoat: 0.16,
    textureKind: "wood-ash",
  },
  {
    id: "warm-travertine",
    name: "Honed Travertine",
    swatchHex: "#DDD2C0",
    baseHex: "#DDD2C0",
    accentHex: "#BDB09A",
    roughness: 0.58,
    metalness: 0.0,
    clearcoat: 0.08,
    textureKind: "travertine",
  },
  {
    id: "clear-glass",
    name: "Clear Tempered Glass",
    swatchHex: "#CFE4E0",
    baseHex: "#EAF6F4",
    accentHex: "#86B5AC",
    roughness: 0.05,
    metalness: 0.0,
    clearcoat: 1.0,
    textureKind: "glass-clear",
  },
  {
    id: "smoked-glass",
    name: "Smoked Bronze Glass",
    swatchHex: "#625244",
    baseHex: "#5A4738",
    accentHex: "#3C2E24",
    roughness: 0.07,
    metalness: 0.02,
    clearcoat: 1.0,
    textureKind: "glass-smoked",
  },
];

export const TABLE_BASE_SWATCHES: MaterialSwatch[] = [
  {
    id: "match-walnut",
    name: "Solid Dark Walnut",
    swatchHex: "#5C3C29",
    baseHex: "#5C3C29",
    accentHex: "#392215",
    roughness: 0.38,
    metalness: 0.02,
    clearcoat: 0.24,
    textureKind: "wood-walnut",
  },
  {
    id: "match-rosewood",
    name: "Solid Rosewood",
    swatchHex: "#663125",
    baseHex: "#663125",
    accentHex: "#3D1A13",
    roughness: 0.36,
    metalness: 0.02,
    clearcoat: 0.26,
    textureKind: "wood-rosewood",
  },
  {
    id: "match-oak",
    name: "Solid White Oak",
    swatchHex: "#C9A576",
    baseHex: "#C5A071",
    accentHex: "#A17C50",
    roughness: 0.54,
    metalness: 0.0,
    textureKind: "wood-oak",
  },
  {
    id: "ebony-ash",
    name: "Ebonized Smoked Ash",
    swatchHex: "#2B2826",
    baseHex: "#2B2826",
    accentHex: "#181615",
    roughness: 0.42,
    metalness: 0.04,
    clearcoat: 0.18,
    textureKind: "wood-ash",
  },
  {
    id: "blackened-steel",
    name: "Blackened Steel",
    swatchHex: "#252629",
    baseHex: "#252629",
    accentHex: "#141517",
    roughness: 0.38,
    metalness: 0.84,
    textureKind: "matte-metal",
  },
];

export const FURNITURE_CATALOG: Record<FurnitureId, FurnitureSpec> = {
  sofa: {
    id: "sofa",
    shortLabel: "Sofa",
    primaryFinishLabel: "Cushion Upholstery",
    primarySwatches: SOFA_UPHOLSTERY_SWATCHES,
    secondaryFinishLabel: "Solid Wood Frame",
    secondarySwatches: SOFA_WOOD_SWATCHES,
    defaultConfig: {
      variantId: "imperial-fluted",
      primaryFinishId: "champagne-linen",
      secondaryFinishId: "imperial-walnut",
      metalFinishId: "champagne-gold",
      showExtras: true,
      ledAccentOn: true,
      ledTone: "warm-gold",
      chaiseSide: "left",
      sofaBays: 4,
      sofaBackStyle: "smooth",
      tableSeats: 6,
      timberProfile: "heavy",
      chairBackStyle: "medallion-slat",
      chairCushionId: "champagne-linen",
      glassCenterDesign: "medallion-lattice",
    },
    variants: [
      {
        id: "imperial-fluted",
        name: "Imperial Fluted L-Sectional",
        shortTag: "Fluted LED",
        collection: "Neo-Oriental Heritage · 01",
        description:
          "Configurable 3-to-5 bay solid walnut L-sectional with an LED-lit fluted crest rail, gold fretwork emblem, full-length illuminated display waterfall armrest, and under-seat storage drawers.",
        dimensionsCm: {
          width: 348,
          depth: 196,
          height: 98,
        },
        extrasLabel: "Coffee Table & Decor",
        extrasDescription: "Matching walnut table, medallion pillows & rug",
        supportsLed: true,
        supportsChaiseSide: true,
        supportsSofaBays: true,
        supportsSofaBackStyle: true,
        supportsTableSeats: false,
        supportsTimberProfile: false,
        supportsChairCustom: false,
        defaultPrimaryFinishId: "champagne-linen",
        defaultSecondaryFinishId: "imperial-walnut",
        defaultMetalFinishId: "champagne-gold",
        defaultShowExtras: true,
        defaultSofaBays: 4,
        defaultSofaBackStyle: "smooth",
        defaultTableSeats: 6,
        defaultTimberProfile: "heavy",
        defaultChairBackStyle: "medallion-slat",
        defaultChairCushionId: "champagne-linen",
        defaultGlassCenterDesign: "medallion-lattice",
        cameraPresets: [
          { id: "hero", label: "3/4 View", position: [-3.25, 2.2, 3.75], target: [0.05, 0.45, 0.25] },
          { id: "front", label: "Front", position: [0, 1.38, 4.75], target: [0, 0.48, 0.15] },
          { id: "side", label: "Chaise Side", position: [-4.25, 1.25, 0.55], target: [-0.85, 0.42, 0.35] },
          { id: "top", label: "Top", position: [0, 5.2, 0.85], target: [0, 0.3, 0.2] },
          { id: "detail", label: "Arm & Shelves", position: [-2.45, 1.12, 2.25], target: [-1.25, 0.45, 0.72] },
        ],
      },
      {
        id: "dynasty-ribbed",
        name: "Dynasty Ribbed L-Sectional",
        shortTag: "Ribbed Stepped",
        collection: "Neo-Oriental Heritage · 02",
        description:
          "Channel-tufted leather back cushions paired with a modular LED-glow crest rail, stepped dual-tier waterfall armrests with louvered brass-medallion drawer, and double metallic base inlays.",
        dimensionsCm: {
          width: 346,
          depth: 192,
          height: 96,
        },
        extrasLabel: "Sash Pillows & Rug",
        extrasDescription: "Gold-sash jacquard pillows & marble-veined rug",
        supportsLed: true,
        supportsChaiseSide: true,
        supportsSofaBays: true,
        supportsSofaBackStyle: true,
        supportsTableSeats: false,
        supportsTimberProfile: false,
        supportsChairCustom: false,
        defaultPrimaryFinishId: "warm-taupe-leather",
        defaultSecondaryFinishId: "imperial-walnut",
        defaultMetalFinishId: "champagne-gold",
        defaultShowExtras: true,
        defaultSofaBays: 4,
        defaultSofaBackStyle: "ribbed",
        defaultTableSeats: 6,
        defaultTimberProfile: "heavy",
        defaultChairBackStyle: "medallion-slat",
        defaultChairCushionId: "warm-taupe-leather",
        defaultGlassCenterDesign: "medallion-lattice",
        cameraPresets: [
          { id: "hero", label: "3/4 View", position: [-3.25, 2.1, 3.65], target: [0.02, 0.44, 0.22] },
          { id: "front", label: "Front", position: [0, 1.35, 4.65], target: [0, 0.46, 0.15] },
          { id: "side", label: "Stepped Arm", position: [-4.15, 1.22, 0.75], target: [-0.9, 0.4, 0.3] },
          { id: "top", label: "Top", position: [0, 5.1, 0.85], target: [0, 0.3, 0.2] },
          { id: "detail", label: "Ribbed Back", position: [-1.45, 1.25, 2.1], target: [-0.25, 0.65, -0.25] },
        ],
      },
      {
        id: "emperor-u-shape",
        name: "Emperor U-Shape Grand Lounge",
        shortTag: "Grand U-Shape",
        collection: "Neo-Oriental Palace · 03",
        description:
          "Symmetrical dual-chaise U-shaped grand sectional with twin illuminated waterfall display sideboards, fluted LED headboard crest, and a centered solid-walnut tea table courtyard.",
        dimensionsCm: {
          width: 416,
          depth: 196,
          height: 98,
        },
        extrasLabel: "Center Table & Decor",
        extrasDescription: "Courtyard walnut table, medallion pillows & silk rug",
        supportsLed: true,
        supportsChaiseSide: false,
        supportsSofaBays: true,
        supportsSofaBackStyle: true,
        supportsTableSeats: false,
        supportsTimberProfile: false,
        supportsChairCustom: false,
        defaultPrimaryFinishId: "champagne-linen",
        defaultSecondaryFinishId: "royal-rosewood",
        defaultMetalFinishId: "champagne-gold",
        defaultShowExtras: true,
        defaultSofaBays: 5,
        defaultSofaBackStyle: "ribbed",
        defaultTableSeats: 6,
        defaultTimberProfile: "heavy",
        defaultChairBackStyle: "medallion-slat",
        defaultChairCushionId: "champagne-linen",
        defaultGlassCenterDesign: "medallion-lattice",
        cameraPresets: [
          { id: "hero", label: "3/4 View", position: [-3.7, 2.45, 4.25], target: [0, 0.44, 0.25] },
          { id: "front", label: "Front", position: [0, 1.55, 5.15], target: [0, 0.46, 0.2] },
          { id: "side", label: "Side Wing", position: [-4.85, 1.3, 0.45], target: [-1.1, 0.42, 0.3] },
          { id: "top", label: "Top", position: [0, 5.85, 0.9], target: [0, 0.3, 0.2] },
          { id: "detail", label: "Courtyard", position: [0.25, 1.4, 2.75], target: [0, 0.45, 0.25] },
        ],
      },
      {
        id: "oslo-nordic",
        name: "Oslo 3-Seater Sofa",
        shortTag: "Nordic 3-Seat",
        collection: "Nordic Minimal · 04",
        description:
          "Compact straight 3-seater with crowned multi-density cushions, tailored welt piping, and splayed solid-timber legs with metal ferrules.",
        dimensionsCm: {
          width: 224,
          depth: 94,
          height: 82,
        },
        extrasLabel: "Styling Accents",
        extrasDescription: "Throw pillows & woven studio rug",
        supportsLed: false,
        supportsChaiseSide: false,
        supportsSofaBays: false,
        supportsSofaBackStyle: false,
        supportsTableSeats: false,
        supportsTimberProfile: false,
        supportsChairCustom: false,
        defaultPrimaryFinishId: "oatmeal-boucle",
        defaultSecondaryFinishId: "natural-oak",
        defaultMetalFinishId: "champagne-gold",
        defaultShowExtras: true,
        defaultSofaBays: 3,
        defaultSofaBackStyle: "smooth",
        defaultTableSeats: 6,
        defaultTimberProfile: "standard",
        defaultChairBackStyle: "medallion-slat",
        defaultChairCushionId: "oatmeal-boucle",
        defaultGlassCenterDesign: "medallion-lattice",
        cameraPresets: [
          { id: "hero", label: "3/4 View", position: [2.55, 1.38, 2.75], target: [0, 0.42, 0] },
          { id: "front", label: "Front", position: [0, 0.92, 3.35], target: [0, 0.42, 0] },
          { id: "side", label: "Side", position: [3.2, 0.95, 0.05], target: [0, 0.42, 0] },
          { id: "top", label: "Top", position: [0, 3.65, 0.45], target: [0, 0.3, 0] },
          { id: "detail", label: "Detail", position: [1.22, 0.92, 1.28], target: [0.35, 0.5, 0.08] },
        ],
      },
    ],
  },
  "dining-table": {
    id: "dining-table",
    shortLabel: "Dining Table",
    primaryFinishLabel: "Tabletop Surface",
    primarySwatches: TABLE_TOP_SWATCHES,
    secondaryFinishLabel: "Solid Timber Frame",
    secondarySwatches: TABLE_BASE_SWATCHES,
    defaultConfig: {
      variantId: "imperial-walnut-table",
      primaryFinishId: "imperial-walnut",
      secondaryFinishId: "match-walnut",
      metalFinishId: "champagne-gold",
      showExtras: true,
      ledAccentOn: true,
      ledTone: "warm-gold",
      chaiseSide: "left",
      sofaBays: 4,
      sofaBackStyle: "smooth",
      tableSeats: 6,
      timberProfile: "heavy",
      chairBackStyle: "medallion-slat",
      chairCushionId: "champagne-linen",
      glassCenterDesign: "medallion-lattice",
    },
    variants: [
      {
        id: "imperial-walnut-table",
        name: "Imperial Solid-Pillar Dining Table",
        shortTag: "Solid Pillar",
        collection: "Neo-Oriental Heritage · 01",
        description:
          "Heavy solid-timber banquet table built on massive fluted square corner pillar legs, deep mortised apron beams with double metallic inlays & crest medallions, and thick matching high-back chairs.",
        dimensionsCm: {
          width: 234,
          depth: 112,
          height: 77,
        },
        extrasLabel: "Heavy Chairs & Tea Set",
        extrasDescription: "Thick high-back chairs matched to sofa & tea tray",
        supportsLed: true,
        supportsChaiseSide: false,
        supportsSofaBays: false,
        supportsSofaBackStyle: false,
        supportsTableSeats: true,
        supportsTimberProfile: true,
        supportsChairCustom: true,
        defaultPrimaryFinishId: "imperial-walnut",
        defaultSecondaryFinishId: "match-walnut",
        defaultMetalFinishId: "champagne-gold",
        defaultShowExtras: true,
        defaultSofaBays: 4,
        defaultSofaBackStyle: "smooth",
        defaultTableSeats: 6,
        defaultTimberProfile: "heavy",
        defaultChairBackStyle: "medallion-slat",
        defaultChairCushionId: "champagne-linen",
        defaultGlassCenterDesign: "medallion-lattice",
        cameraPresets: [
          { id: "hero", label: "3/4 View", position: [3.35, 1.98, 3.35], target: [0, 0.48, 0] },
          { id: "front", label: "Front", position: [0, 1.3, 4.25], target: [0, 0.48, 0] },
          { id: "side", label: "Head Chair", position: [4.1, 1.25, 0.15], target: [0, 0.5, 0] },
          { id: "top", label: "Top", position: [0, 4.8, 0.4], target: [0, 0.35, 0] },
          { id: "detail", label: "Pillar & Chair", position: [2.05, 1.15, 1.65], target: [0.95, 0.52, 0.12] },
        ],
      },
      {
        id: "sovereign-arch-table",
        name: "Sovereign Twin-Pier Banquet Table",
        shortTag: "Twin Pier",
        collection: "Neo-Oriental Palace · 02",
        description:
          "Monumental solid-wood dining table supported by dual heavy sculpted twin-column slab piers with vertical fluted wood panels, metallic inlay ribbons, central bridge stretcher, and matching chairs.",
        dimensionsCm: {
          width: 244,
          depth: 114,
          height: 77,
        },
        extrasLabel: "Heavy Chairs & Tea Set",
        extrasDescription: "Thick high-back chairs matched to sofa & tea tray",
        supportsLed: true,
        supportsChaiseSide: false,
        supportsSofaBays: false,
        supportsSofaBackStyle: false,
        supportsTableSeats: true,
        supportsTimberProfile: true,
        supportsChairCustom: true,
        defaultPrimaryFinishId: "royal-rosewood",
        defaultSecondaryFinishId: "match-rosewood",
        defaultMetalFinishId: "champagne-gold",
        defaultShowExtras: true,
        defaultSofaBays: 4,
        defaultSofaBackStyle: "smooth",
        defaultTableSeats: 8,
        defaultTimberProfile: "massive",
        defaultChairBackStyle: "upholstered-pad",
        defaultChairCushionId: "warm-taupe-leather",
        defaultGlassCenterDesign: "carved-floral",
        cameraPresets: [
          { id: "hero", label: "3/4 View", position: [3.55, 2.05, 3.55], target: [0, 0.48, 0] },
          { id: "front", label: "Front", position: [0, 1.32, 4.55], target: [0, 0.48, 0] },
          { id: "side", label: "End Pier", position: [4.35, 1.28, 0.18], target: [0, 0.48, 0] },
          { id: "top", label: "Top", position: [0, 5.15, 0.4], target: [0, 0.35, 0] },
          { id: "detail", label: "Sculpted Pier", position: [1.85, 0.95, 1.75], target: [0.7, 0.42, 0] },
        ],
      },
      {
        id: "aarhus-trestle-table",
        name: "Aarhus Trestle Dining Table",
        shortTag: "Nordic Trestle",
        collection: "Nordic Architectural · 03",
        description:
          "Six-to-eight seat dining table featuring a Swiss-chamfered solid plank top, mortised stretcher rail, and splayed trestle architecture.",
        dimensionsCm: {
          width: 210,
          depth: 100,
          height: 75,
        },
        extrasLabel: "4 Chairs & Centerpiece",
        extrasDescription: "Curved-back dining chairs & ceramic bowl",
        supportsLed: false,
        supportsChaiseSide: false,
        supportsSofaBays: false,
        supportsSofaBackStyle: false,
        supportsTableSeats: false,
        supportsTimberProfile: false,
        supportsChairCustom: false,
        defaultPrimaryFinishId: "white-oak",
        defaultSecondaryFinishId: "match-oak",
        defaultMetalFinishId: "champagne-gold",
        defaultShowExtras: false,
        defaultSofaBays: 4,
        defaultSofaBackStyle: "smooth",
        defaultTableSeats: 6,
        defaultTimberProfile: "standard",
        defaultChairBackStyle: "medallion-slat",
        defaultChairCushionId: "champagne-linen",
        defaultGlassCenterDesign: "fluted-gallery",
        cameraPresets: [
          { id: "hero", label: "3/4 View", position: [2.65, 1.58, 2.6], target: [0, 0.42, 0] },
          { id: "front", label: "Front", position: [0, 1.12, 3.45], target: [0, 0.42, 0] },
          { id: "side", label: "Side", position: [3.35, 1.1, 0.05], target: [0, 0.42, 0] },
          { id: "top", label: "Top", position: [0, 3.8, 0.35], target: [0, 0.35, 0] },
          { id: "detail", label: "Detail", position: [1.35, 1.02, 1.12], target: [0.55, 0.62, 0.12] },
        ],
      },
    ],
  },
};

export const FURNITURE_LIST: FurnitureSpec[] = [
  FURNITURE_CATALOG.sofa,
  FURNITURE_CATALOG["dining-table"],
];

export function getSwatchById(
  swatches: MaterialSwatch[],
  id: string
): MaterialSwatch {
  return swatches.find((s) => s.id === id) ?? swatches[0];
}

export function getMetalSwatchById(id: MetalFinishId): MetalSwatch {
  return (
    METAL_HARDWARE_SWATCHES.find((m) => m.id === id) ??
    METAL_HARDWARE_SWATCHES[0]
  );
}

export function isGlassFinishId(id: string): boolean {
  return id === "clear-glass" || id === "smoked-glass";
}

export function getVariantSpec(
  furnitureId: FurnitureId,
  variantId: FurnitureVariantId
): FurnitureVariantSpec {
  const spec = FURNITURE_CATALOG[furnitureId];
  return spec.variants.find((v) => v.id === variantId) ?? spec.variants[0];
}

/**
 * Computes exact live real-world dimensions (W × D × H cm) factoring in configurable bay/seat counts and timber bulk.
 */
export function getResolvedDimensionsCm(
  furnitureId: FurnitureId,
  config: FurnitureConfig
): { width: number; depth: number; height: number } {
  const variant = getVariantSpec(furnitureId, config.variantId);
  const base = { ...variant.dimensionsCm };

  if (variant.supportsSofaBays) {
    // Each seating bay is 72 cm + 56 cm combined waterfall armrests
    const bays = config.sofaBays;
    base.width = bays * 72 + 56;
  }

  if (variant.supportsTableSeats) {
    const lengthBySeats: Record<DiningSeatCount, number> = {
      4: 182,
      6: 234,
      8: 284,
    };
    const depthByBulk: Record<TimberProfile, number> = {
      standard: 106,
      heavy: 112,
      massive: 118,
    };
    const heightByBulk: Record<TimberProfile, number> = {
      standard: 76,
      heavy: 77,
      massive: 79,
    };
    base.width = lengthBySeats[config.tableSeats];
    base.depth = depthByBulk[config.timberProfile];
    base.height = heightByBulk[config.timberProfile];
  }

  return base;
}
