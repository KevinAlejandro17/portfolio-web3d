// Coverage, energy and accents are shared configuration, not duplicated on models.
export const LIGHTING_PRESETS = {
  daylight: {
    ambient: 0.3,
    hemisphere: 1.5,
    sun: 2.8,
    sunColor: "#fff1dc",
    sunPosition: [5, 12, 7] as [number, number, number],
    zenith: "#bcd6d6",
    horizon: "#eef0e4",
    nadir: "#d9dfcd",
    accents: 10,
    shadowSize: 1024,
    shadowExtent: 11,
  },
  evening: {
    ambient: 0.22,
    hemisphere: 1.0,
    sun: 1.8,
    sunColor: "#ffd2a8",
    sunPosition: [-6, 9, 4] as [number, number, number],
    zenith: "#9fb4cc",
    horizon: "#efd9c6",
    nadir: "#c9c3c4",
    accents: 18,
    shadowSize: 1024,
    shadowExtent: 11,
  },
} as const;
export type LightingPreset = keyof typeof LIGHTING_PRESETS;
