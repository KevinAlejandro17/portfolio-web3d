import { ZONES } from "./world";

export const GRAVITY: [number, number, number] = [0, -9.81, 0];
export const SPAWN: [number, number, number] = [0, 0.8, 4.4];
export const AVATAR = { radius: 0.28, halfHeight: 0.3, speed: 2.6 };
export const FLOOR = { position: [0, -0.3, 0], half: [6.5, 0.2, 5.5] } as const;
// Conservative solid footprints: the decorative plinths are obstacles, not steps.
export const OBSTACLES = ZONES.map((zone) => ({
  id: zone.id,
  position: [zone.position[0], 1.4, zone.position[2]] as [
    number,
    number,
    number,
  ],
  half: [1.8, 1.5, 1.7] as [number, number, number],
}));
// Walls enclose a rectangle inside the island's rounded edges; no corner gaps.
export const BOUNDARIES = [
  { id: "west", position: [-6.4, 1.2, 0], half: [0.1, 1.5, 5.5] },
  { id: "east", position: [6.4, 1.2, 0], half: [0.1, 1.5, 5.5] },
  { id: "north", position: [0, 1.2, -5.4], half: [6.5, 1.5, 0.1] },
  { id: "south", position: [0, 1.2, 5.4], half: [6.5, 1.5, 0.1] },
] satisfies {
  id: string;
  position: [number, number, number];
  half: [number, number, number];
}[];
