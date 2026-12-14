// Coverage, energy and accents are shared configuration, not duplicated on models.
export const LIGHTING_PRESETS = {
  daylight: {
    ambient: 0.35,
    hemisphere: 1.5,
    sun: 2.8,
    sunColor: "#fff1dc",
    sunPosition: [12, 24, 15] as [number, number, number],
    zenith: "#bcd6d6",
    horizon: "#eef0e4",
    nadir: "#d9dfcd",
    accents: 18,
    shadowSize: 2048,
    shadowExtent: 22,
  },
  evening: {
    ambient: 0.25,
    hemisphere: 1.0,
    sun: 1.9,
    sunColor: "#ffd2a8",
    sunPosition: [-14, 19, 10] as [number, number, number],
    zenith: "#9fb4cc",
    horizon: "#efd9c6",
    nadir: "#c9c3c4",
    accents: 28,
    shadowSize: 2048,
    shadowExtent: 22,
  },
} as const;
export type LightingPreset = keyof typeof LIGHTING_PRESETS;
