export type FurnitureId = "sofa" | "dining-table";

export type FurnitureVariantId =
  | "imperial-fluted"
  | "dynasty-ribbed"
  | "oslo-nordic"
  | "imperial-walnut-table"
  | "aarhus-trestle-table";

export type CameraPresetId = "hero" | "front" | "side" | "top" | "detail";

export type LightingPresetId = "daylight" | "golden" | "evening";

export type ChaiseSide = "left" | "right";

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
  showExtras: boolean;
  ledAccentOn: boolean;
  chaiseSide: ChaiseSide;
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
  defaultPrimaryFinishId: string;
  defaultSecondaryFinishId: string;
  defaultShowExtras: boolean;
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
    id: "blackened-steel",
    name: "Blackened Steel",
    swatchHex: "#252629",
    baseHex: "#252629",
    accentHex: "#141517",
    roughness: 0.38,
    metalness: 0.84,
    textureKind: "matte-metal",
  },
  {
    id: "brushed-brass",
    name: "Brushed Champagne Brass",
    swatchHex: "#C8A96B",
    baseHex: "#C8A96B",
    accentHex: "#957842",
    roughness: 0.3,
    metalness: 0.9,
    textureKind: "brushed-brass",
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
      showExtras: true,
      ledAccentOn: true,
      chaiseSide: "left",
    },
    variants: [
      {
        id: "imperial-fluted",
        name: "Imperial Fluted L-Sectional",
        shortTag: "Fluted LED",
        collection: "Neo-Oriental Heritage · 01",
        description:
          "4-bay solid walnut L-sectional featuring an LED-lit fluted crest rail with gold fretwork emblem, full-length illuminated display waterfall armrest, brass-inlaid edges, and storage drawers.",
        dimensionsCm: {
          width: 348,
          depth: 196,
          height: 98,
        },
        extrasLabel: "Coffee Table & Decor",
        extrasDescription: "Matching walnut table, medallion pillows & rug",
        supportsLed: true,
        supportsChaiseSide: true,
        defaultPrimaryFinishId: "champagne-linen",
        defaultSecondaryFinishId: "imperial-walnut",
        defaultShowExtras: true,
        cameraPresets: [
          { id: "hero", label: "3/4 View", position: [-3.15, 2.15, 3.65], target: [0.05, 0.45, 0.25] },
          { id: "front", label: "Front", position: [0, 1.35, 4.65], target: [0, 0.48, 0.15] },
          { id: "side", label: "Chaise Side", position: [-4.15, 1.25, 0.55], target: [-0.85, 0.42, 0.35] },
          { id: "top", label: "Top", position: [0, 5.1, 0.85], target: [0, 0.3, 0.2] },
          { id: "detail", label: "Arm & Shelves", position: [-2.45, 1.12, 2.25], target: [-1.25, 0.45, 0.72] },
        ],
      },
      {
        id: "dynasty-ribbed",
        name: "Dynasty Ribbed L-Sectional",
        shortTag: "Ribbed Stepped",
        collection: "Neo-Oriental Heritage · 02",
        description:
          "Vertical channel-tufted leather back cushions paired with a segmented LED-glow crest rail, stepped dual-tier waterfall armrests with slatted brass-medallion drawer, and double gold plinth inlays.",
        dimensionsCm: {
          width: 346,
          depth: 192,
          height: 96,
        },
        extrasLabel: "Sash Pillows & Rug",
        extrasDescription: "Gold-sash pearl jacquard pillows & marble-veined rug",
        supportsLed: true,
        supportsChaiseSide: true,
        defaultPrimaryFinishId: "warm-taupe-leather",
        defaultSecondaryFinishId: "imperial-walnut",
        defaultShowExtras: true,
        cameraPresets: [
          { id: "hero", label: "3/4 View", position: [-3.25, 2.1, 3.55], target: [0.02, 0.44, 0.22] },
          { id: "front", label: "Front", position: [0, 1.32, 4.55], target: [0, 0.46, 0.15] },
          { id: "side", label: "Stepped Arm", position: [-4.05, 1.22, 0.75], target: [-0.9, 0.4, 0.3] },
          { id: "top", label: "Top", position: [0, 5.0, 0.85], target: [0, 0.3, 0.2] },
          { id: "detail", label: "Ribbed Back", position: [-1.45, 1.25, 2.1], target: [-0.25, 0.65, -0.25] },
        ],
      },
      {
        id: "oslo-nordic",
        name: "Oslo 3-Seater Sofa",
        shortTag: "Nordic 3-Seat",
        collection: "Nordic Minimal · 03",
        description:
          "Compact straight 3-seater with crowned multi-density cushions, tailored welt piping, and splayed solid-timber legs with brass ferrules.",
        dimensionsCm: {
          width: 224,
          depth: 94,
          height: 82,
        },
        extrasLabel: "Styling Accents",
        extrasDescription: "Throw pillows & woven studio rug",
        supportsLed: false,
        supportsChaiseSide: false,
        defaultPrimaryFinishId: "oatmeal-boucle",
        defaultSecondaryFinishId: "natural-oak",
        defaultShowExtras: true,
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
    secondaryFinishLabel: "Pedestal & Frame",
    secondarySwatches: TABLE_BASE_SWATCHES,
    defaultConfig: {
      variantId: "imperial-walnut-table",
      primaryFinishId: "imperial-walnut",
      secondaryFinishId: "match-walnut",
      showExtras: true,
      ledAccentOn: true,
      chaiseSide: "left",
    },
    variants: [
      {
        id: "imperial-walnut-table",
        name: "Imperial Brass-Inlaid Dining Table",
        shortTag: "Neo-Oriental",
        collection: "Neo-Oriental Dining · 01",
        description:
          "Architectural solid walnut dining table accented with a recessed brushed-gold perimeter inlay, dual fluted-slat curved wood pedestals with warm ambient under-glow, and brass plinth collars.",
        dimensionsCm: {
          width: 240,
          depth: 108,
          height: 76,
        },
        extrasLabel: "6 Chairs & Tea Set",
        extrasDescription: "Medallion walnut dining chairs & tea centerpiece",
        supportsLed: true,
        supportsChaiseSide: false,
        defaultPrimaryFinishId: "imperial-walnut",
        defaultSecondaryFinishId: "match-walnut",
        defaultShowExtras: true,
        cameraPresets: [
          { id: "hero", label: "3/4 View", position: [2.95, 1.78, 2.95], target: [0, 0.44, 0] },
          { id: "front", label: "Front", position: [0, 1.2, 3.85], target: [0, 0.44, 0] },
          { id: "side", label: "Side", position: [3.75, 1.15, 0.08], target: [0, 0.44, 0] },
          { id: "top", label: "Top", position: [0, 4.25, 0.35], target: [0, 0.35, 0] },
          { id: "detail", label: "Pedestal & Inlay", position: [1.55, 0.92, 1.45], target: [0.58, 0.46, 0.05] },
        ],
      },
      {
        id: "aarhus-trestle-table",
        name: "Aarhus Trestle Dining Table",
        shortTag: "Nordic Trestle",
        collection: "Nordic Architectural · 02",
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
        defaultPrimaryFinishId: "white-oak",
        defaultSecondaryFinishId: "match-oak",
        defaultShowExtras: false,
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

export function getVariantSpec(
  furnitureId: FurnitureId,
  variantId: FurnitureVariantId
): FurnitureVariantSpec {
  const spec = FURNITURE_CATALOG[furnitureId];
  return spec.variants.find((v) => v.id === variantId) ?? spec.variants[0];
}
