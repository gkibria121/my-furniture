import * as THREE from "three";
import type { FurnitureConfig, FurnitureId } from "@/lib/furniture/catalog";
import { buildSofaModel } from "@/lib/three/models/sofa";
import { buildDiningTableModel } from "@/lib/three/models/diningTable";

const MODEL_BUILDERS: Record<FurnitureId, (config: FurnitureConfig) => THREE.Group> = {
  sofa: buildSofaModel,
  "dining-table": buildDiningTableModel,
};

export function buildFurnitureModel(
  id: FurnitureId,
  config: FurnitureConfig
): THREE.Group {
  return MODEL_BUILDERS[id](config);
}
