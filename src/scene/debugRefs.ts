import type { DirectionalLight, PointLight, SpotLight } from "three";

export const sceneLightRefs = {
  sun: { current: null as DirectionalLight | null },
  focusSpot: { current: null as SpotLight | null },
  beaconPoint: { current: null as PointLight | null },
};
