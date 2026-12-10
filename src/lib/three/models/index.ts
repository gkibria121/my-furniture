import * as THREE from "three";
import type {
  FurnitureConfig,
  FurnitureId,
  FurnitureVariantId,
} from "@/lib/furniture/catalog";
import { buildSofaModel } from "@/lib/three/models/sofa";
import { buildDiningTableModel } from "@/lib/three/models/diningTable";
import { buildImperialSectionalSofa } from "@/lib/three/models/imperialSofa";
import { buildImperialDiningTable } from "@/lib/three/models/imperialDiningTable";

const VARIANT_BUILDERS: Record<
  FurnitureVariantId,
  (config: FurnitureConfig) => THREE.Group
> = {
  "imperial-fluted": buildImperialSectionalSofa,
  "dynasty-ribbed": buildImperialSectionalSofa,
  "emperor-u-shape": buildImperialSectionalSofa,
  "oslo-nordic": buildSofaModel,
  "imperial-walnut-table": buildImperialDiningTable,
  "sovereign-arch-table": buildImperialDiningTable,
  "aarhus-trestle-table": buildDiningTableModel,
};

export function buildFurnitureModel(
  _id: FurnitureId,
  config: FurnitureConfig
): THREE.Group {
  return VARIANT_BUILDERS[config.variantId](config);
}
