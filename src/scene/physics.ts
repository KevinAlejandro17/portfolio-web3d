import { ZONES } from "./world";

export const GRAVITY: [number, number, number] = [0, -9.81, 0];
export const SPAWN: [number, number, number] = [0, 1.1, 4.55];
export const AVATAR = {
  radius: 0.28,
  halfHeight: 0.3,
  speed: 5.4,
  sprintSpeed: 8.6,
};

const bitmask = (groups: readonly number[]) =>
  groups.reduce((acc, group) => acc | (1 << group), 0);

export const packCollisionGroups = (
  memberships: readonly number[],
  filters: readonly number[],
) => ((bitmask(memberships) & 0xffff) << 16) | (bitmask(filters) & 0xffff);

export const COLLISION_GROUPS = {
  world: packCollisionGroups([0], [0, 2]),
  avatar: packCollisionGroups([0], [0, 2]),
  plazaDais: packCollisionGroups([1], [2]),
  dynamicProp: packCollisionGroups([2], [0, 1, 2]),
} as const;

export const FLOOR = {
  position: [0, -0.3, 0],
  half: [17, 0.2, 15],
} as const;
export const PLAZA_COLLIDER = {
  position: [0, 1.35, 0] as [number, number, number],
  args: [1.55, 1.55] as [number, number],
};
export const PLAZA_DAIS_SURFACE = {
  position: [0, 0.05, 0] as [number, number, number],
  args: [0.04, 3.2] as [number, number],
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
export const ZONE_SENSORS = ZONES.map((zone) => ({
  zoneId: zone.id,
  name: `zone-sensor-${zone.id}`,
  position: [zone.position[0], 3.2, zone.position[2]] as [
    number,
    number,
    number,
  ],
  half: [4.35, 3.6, 4.25] as [number, number, number],
}));

export interface DynamicPlazaProp {
  id: string;
  label: string;
  shape: "ball" | "poly";
  radius: number;
  color: string;
  accentColor: string;
  position: [number, number, number];
}

export const PLAZA_PROPS: readonly DynamicPlazaProp[] = [
  {
    id: "orb-sage",
    label: "Esfera cartográfica Verdigris",
    shape: "ball",
    radius: 0.32,
    color: "#6a9e8d",
    accentColor: "#d9ba71",
    position: [-3.12, 0.55, 0.35],
  },
  {
    id: "orb-cobalt",
    label: "Poliedro orbital Cobalto",
    shape: "poly",
    radius: 0.34,
    color: "#738fba",
    accentColor: "#faf8f1",
    position: [3.12, 0.55, -0.35],
  },
  {
    id: "orb-ochre",
    label: "Esfera solar Ocre",
    shape: "ball",
    radius: 0.3,
    color: "#d9ba71",
    accentColor: "#193b36",
    position: [0.35, 0.55, -2.7],
  },
];

export const KINEMATIC_PLATFORM = {
  id: "kinematic-compass-dais",
  basePosition: [0, 0.19, SPAWN[2]] as [number, number, number],
  halfHeight: 0.06,
  radius: 1.25,
  amplitudeY: 0.035,
  speed: 1.1,
  spinSpeed: 0.45,
} as const;
// Keep the flight envelope around all five islands.
export const BOUNDARIES = [
  { id: "west", position: [-16.6, 3, 0], half: [0.15, 4, 14.75] },
  { id: "east", position: [16.6, 3, 0], half: [0.15, 4, 14.75] },
  { id: "north", position: [0, 3, -14.6], half: [16.75, 4, 0.15] },
  { id: "south", position: [0, 3, 14.6], half: [16.75, 4, 0.15] },
] satisfies {
  id: string;
  position: [number, number, number];
  half: [number, number, number];
}[];
