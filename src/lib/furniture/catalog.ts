export type FurnitureId = "sofa" | "dining-table";

export type CameraPresetId = "hero" | "front" | "side" | "top" | "detail";

export type LightingPresetId = "daylight" | "golden" | "evening";

export type TextureKind =
  | "boucle"
  | "linen"
  | "velvet"
  | "leather"
  | "wood-oak"
  | "wood-walnut"
  | "wood-ash"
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
  primaryFinishId: string;
  secondaryFinishId: string;
  showExtras: boolean;
}

export interface FurnitureSpec {
  id: FurnitureId;
  shortLabel: string;
  name: string;
  collection: string;
  description: string;
  dimensionsCm: {
    width: number;
    depth: number;
    height: number;
  };
  primaryFinishLabel: string;
  primarySwatches: MaterialSwatch[];
  secondaryFinishLabel: string;
  secondarySwatches: MaterialSwatch[];
  extrasLabel: string;
  extrasDescription: string;
  defaultConfig: FurnitureConfig;
  cameraPresets: CameraPreset[];
}

export const SOFA_UPHOLSTERY_SWATCHES: MaterialSwatch[] = [
  {
    id: "oatmeal-boucle",
    name: "Oatmeal Bouclé",
    swatchHex: "#E3DDD2",
    baseHex: "#E2DCD1",
    accentHex: "#CEC5B7",
    roughness: 0.92,
    metalness: 0.0,
    sheen: 0.45,
    sheenHex: "#F7F3EC",
    textureKind: "boucle",
    pillowColors: ["#B87454", "#6B7465"],
  },
  {
    id: "sage-linen",
    name: "Sage Linen",
    swatchHex: "#879485",
    baseHex: "#839081",
    accentHex: "#6D7A6B",
    roughness: 0.88,
    metalness: 0.0,
    sheen: 0.35,
    sheenHex: "#B5C2B3",
    textureKind: "linen",
    pillowColors: ["#DDD4C6", "#5E534A"],
  },
  {
    id: "terracotta-velvet",
    name: "Terracotta Velvet",
    swatchHex: "#B3634B",
    baseHex: "#AE5E46",
    accentHex: "#8E4530",
    roughness: 0.72,
    metalness: 0.02,
    sheen: 0.85,
    sheenHex: "#DF9A82",
    textureKind: "velvet",
    pillowColors: ["#E5DCCA", "#4B4742"],
  },
  {
    id: "midnight-velvet",
    name: "Midnight Slate",
    swatchHex: "#344254",
    baseHex: "#324052",
    accentHex: "#243040",
    roughness: 0.74,
    metalness: 0.02,
    sheen: 0.82,
    sheenHex: "#667A94",
    textureKind: "velvet",
    pillowColors: ["#D4B591", "#CFC9BF"],
  },
  {
    id: "cognac-leather",
    name: "Cognac Saddle Leather",
    swatchHex: "#9A5B36",
    baseHex: "#975834",
    accentHex: "#7A4223",
    roughness: 0.44,
    metalness: 0.04,
    clearcoat: 0.22,
    textureKind: "leather",
    pillowColors: ["#E4DDD2", "#47433E"],
  },
];

export const SOFA_LEG_SWATCHES: MaterialSwatch[] = [
  {
    id: "natural-oak",
    name: "Natural White Oak",
    swatchHex: "#C9A679",
    baseHex: "#C7A478",
    accentHex: "#A48056",
    roughness: 0.56,
    metalness: 0.0,
    textureKind: "wood-oak",
  },
  {
    id: "smoked-walnut",
    name: "Smoked Walnut",
    swatchHex: "#5C402D",
    baseHex: "#5D402E",
    accentHex: "#3C271B",
    roughness: 0.5,
    metalness: 0.0,
    textureKind: "wood-walnut",
  },
  {
    id: "matte-black-steel",
    name: "Matte Black Steel",
    swatchHex: "#242528",
    baseHex: "#232528",
    accentHex: "#151618",
    roughness: 0.42,
    metalness: 0.78,
    textureKind: "matte-metal",
  },
];

export const TABLE_TOP_SWATCHES: MaterialSwatch[] = [
  {
    id: "white-oak",
    name: "Natural White Oak",
    swatchHex: "#C9A576",
    baseHex: "#C9A576",
    accentHex: "#A57F52",
    roughness: 0.52,
    metalness: 0.0,
    clearcoat: 0.08,
    textureKind: "wood-oak",
  },
  {
    id: "american-walnut",
    name: "American Walnut",
    swatchHex: "#694630",
    baseHex: "#694630",
    accentHex: "#442A1B",
    roughness: 0.46,
    metalness: 0.0,
    clearcoat: 0.12,
    textureKind: "wood-walnut",
  },
  {
    id: "ebonized-ash",
    name: "Ebonized Ash",
    swatchHex: "#2E2C2A",
    baseHex: "#2E2C2A",
    accentHex: "#1C1B1A",
    roughness: 0.54,
    metalness: 0.02,
    clearcoat: 0.06,
    textureKind: "wood-ash",
  },
  {
    id: "warm-travertine",
    name: "Honed Travertine",
    swatchHex: "#DDD2C0",
    baseHex: "#DDD2C0",
    accentHex: "#BDB09A",
    roughness: 0.62,
    metalness: 0.0,
    clearcoat: 0.05,
    textureKind: "travertine",
  },
];

export const TABLE_BASE_SWATCHES: MaterialSwatch[] = [
  {
    id: "match-oak",
    name: "Solid White Oak",
    swatchHex: "#C9A576",
    baseHex: "#C5A071",
    accentHex: "#A17C50",
    roughness: 0.56,
    metalness: 0.0,
    textureKind: "wood-oak",
  },
  {
    id: "match-walnut",
    name: "Solid Walnut",
    swatchHex: "#5F3E2A",
    baseHex: "#5E3E2A",
    accentHex: "#3C2518",
    roughness: 0.5,
    metalness: 0.0,
    textureKind: "wood-walnut",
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
    name: "Brushed Brass",
    swatchHex: "#BEA067",
    baseHex: "#C2A368",
    accentHex: "#927643",
    roughness: 0.32,
    metalness: 0.88,
    textureKind: "brushed-brass",
  },
];

export const FURNITURE_CATALOG: Record<FurnitureId, FurnitureSpec> = {
  sofa: {
    id: "sofa",
    shortLabel: "Sofa",
    name: "Oslo 3-Seater Sofa",
    collection: "Nordic Living · 01",
    description:
      "Deep-seated architectural silhouette with crowned multi-density cushions, tailored welt piping, and splayed solid-timber legs with brass ferrules.",
    dimensionsCm: {
      width: 224,
      depth: 94,
      height: 82,
    },
    primaryFinishLabel: "Upholstery",
    primarySwatches: SOFA_UPHOLSTERY_SWATCHES,
    secondaryFinishLabel: "Base & Legs",
    secondarySwatches: SOFA_LEG_SWATCHES,
    extrasLabel: "Styling Accents",
    extrasDescription: "Throw pillows & woven studio rug",
    defaultConfig: {
      primaryFinishId: "oatmeal-boucle",
      secondaryFinishId: "natural-oak",
      showExtras: true,
    },
    cameraPresets: [
      { id: "hero", label: "3/4 View", position: [2.55, 1.38, 2.75], target: [0, 0.42, 0] },
      { id: "front", label: "Front", position: [0, 0.92, 3.35], target: [0, 0.42, 0] },
      { id: "side", label: "Side", position: [3.2, 0.95, 0.05], target: [0, 0.42, 0] },
      { id: "top", label: "Top", position: [0, 3.65, 0.45], target: [0, 0.3, 0] },
      { id: "detail", label: "Detail", position: [1.22, 0.92, 1.28], target: [0.35, 0.5, 0.08] },
    ],
  },
  "dining-table": {
    id: "dining-table",
    shortLabel: "Dining Table",
    name: "Aarhus Dining Table",
    collection: "Architectural Dining · 02",
    description:
      "Six-to-eight seat dining table featuring a Swiss-chamfered solid plank top, mortised stretcher rail, and splayed trestle architecture.",
    dimensionsCm: {
      width: 210,
      depth: 100,
      height: 75,
    },
    primaryFinishLabel: "Tabletop Surface",
    primarySwatches: TABLE_TOP_SWATCHES,
    secondaryFinishLabel: "Trestle Base",
    secondarySwatches: TABLE_BASE_SWATCHES,
    extrasLabel: "Dining Setting",
    extrasDescription: "4 sculpted chairs & ceramic centerpiece",
    defaultConfig: {
      primaryFinishId: "white-oak",
      secondaryFinishId: "match-oak",
      showExtras: false,
    },
    cameraPresets: [
      { id: "hero", label: "3/4 View", position: [2.65, 1.58, 2.6], target: [0, 0.42, 0] },
      { id: "front", label: "Front", position: [0, 1.12, 3.45], target: [0, 0.42, 0] },
      { id: "side", label: "Side", position: [3.35, 1.1, 0.05], target: [0, 0.42, 0] },
      { id: "top", label: "Top", position: [0, 3.8, 0.35], target: [0, 0.35, 0] },
      { id: "detail", label: "Detail", position: [1.35, 1.02, 1.12], target: [0.55, 0.62, 0.12] },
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
