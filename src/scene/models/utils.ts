import { MathUtils, MeshStandardMaterial, type Material, type Mesh } from "three";
import type { AssetId, AssetState } from "../assets";

export type AssetReport = (id: AssetId, state: AssetState) => void;
export const NOOP_REPORT: AssetReport = () => {};

export function configureBakedMaterial(material: Material) {
  if (material instanceof MeshStandardMaterial && material.aoMap) {
    material.aoMap.channel = 1;
    material.aoMapIntensity = MathUtils.clamp(
      material.aoMapIntensity || 0.62,
      0.5,
      0.72,
    );
  }
}

export function configureBakedMaterials(mesh: Mesh) {
  const materials = Array.isArray(mesh.material)
    ? mesh.material
    : [mesh.material];
  for (const mat of materials) {
    if (mat) configureBakedMaterial(mat);
  }
}

export function configureMaterialRecord(
  materials: Record<string, Material | undefined>,
) {
  for (const mat of Object.values(materials)) {
    if (mat) configureBakedMaterial(mat);
  }
}
