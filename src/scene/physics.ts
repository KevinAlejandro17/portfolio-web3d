import { ZONES } from "./world";

export const GRAVITY: [number, number, number] = [0, -9.81, 0];
export const SPAWN: [number, number, number] = [0, 0.8, 9.2];
export const AVATAR = { radius: 0.28, halfHeight: 0.3, speed: 4.2 };
export const FLOOR = {
  position: [0, -0.3, 0],
  half: [14.0, 0.2, 12.0],
} as const;
export const PLAZA_COLLIDER = {
  position: [0, 0, 0] as [number, number, number],
  args: [0.3, 1.55] as [number, number],
};
// Obstacles hug each zone's central sculpture so the wide 7.2 × 6.2 deck stays walkable.
export const OBSTACLES = ZONES.map((zone) => ({
  id: zone.id,
  position: [zone.position[0], 1.4, zone.position[2] - 0.2] as [
    number,
    number,
    number,
  ],
  half: [2.0, 1.6, 1.5] as [number, number, number],
}));
// Walls enclose a rectangle inside the 30 × 26 island's rounded edges; no corner gaps.
export const BOUNDARIES = [
  { id: "west", position: [-13.6, 1.2, 0], half: [0.15, 1.5, 11.75] },
  { id: "east", position: [13.6, 1.2, 0], half: [0.15, 1.5, 11.75] },
  { id: "north", position: [0, 1.2, -11.6], half: [13.75, 1.5, 0.15] },
  { id: "south", position: [0, 1.2, 11.6], half: [13.75, 1.5, 0.15] },
] satisfies {
  id: string;
  position: [number, number, number];
  half: [number, number, number];
}[];
