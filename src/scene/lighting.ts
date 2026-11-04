// Coverage, energy and accents are shared configuration, not duplicated on models.
export const LIGHTING_PRESETS = {
  daylight: {
    ambient: 0.35,
    hemisphere: 1.7,
    sun: 2.6,
    sunPosition: [4, 12, 7] as [number, number, number],
    sky: "#e0e7dc",
    accents: 12,
    shadowSize: 1024,
    shadowExtent: 12,
  },
  evening: {
    ambient: 0.25,
    hemisphere: 1.1,
    sun: 1.6,
    sunPosition: [-6, 9, 4] as [number, number, number],
    sky: "#d1dbe1",
    accents: 18,
    shadowSize: 1024,
    shadowExtent: 12,
  },
} as const;
export type LightingPreset = keyof typeof LIGHTING_PRESETS;
