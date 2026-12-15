import { Spherical, Vector3 } from "three";
import { CAMERA_TARGET, INITIAL_CAMERA, ZONES, type ZoneId } from "./world";

export interface CameraLimits {
  minDistance: number;
  maxDistance: number;
  minPolar: number;
  maxPolar: number;
}
export const LIMITS = {
  minDistance: 22,
  maxDistance: 68,
  minPolar: 0.35,
  maxPolar: 1.2,
} as const satisfies CameraLimits;
/** A focused stop lets the visitor come closer, with the same tilt bounds. */
export const FOCUS_LIMITS = {
  ...LIMITS,
  minDistance: 8,
} as const satisfies CameraLimits;
export const CAMERA_KEYS = [
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "+",
  "=",
  "-",
  "_",
  "Home",
];
const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export function initialCameraPosition(portrait: boolean) {
  return new Vector3(...INITIAL_CAMERA).multiplyScalar(portrait ? 1.51 : 1);
}
export const overviewTarget = () => new Vector3(...CAMERA_TARGET);

/** Opening shot: higher and swung around, so the arrival reads as a sweep. */
export function introCameraPosition(portrait: boolean) {
  const target = overviewTarget();
  const orbit = new Spherical().setFromVector3(
    initialCameraPosition(portrait).sub(target),
  );
  orbit.theta -= 1.1;
  orbit.phi = clamp(orbit.phi - 0.45, LIMITS.minPolar, LIMITS.maxPolar);
  orbit.radius = Math.min(orbit.radius * 1.25, LIMITS.maxDistance);
  return new Vector3().setFromSpherical(orbit).add(target);
}

/** Close, slightly angled framing of one stop; frames the full 7.2 × 6.2 pavilion. */
export function zoneView(id: ZoneId, portrait: boolean) {
  const zone = ZONES.find((item) => item.id === id)!;
  // Aim slightly above the deck and forward so the full pavilion clears the bottom tour card.
  const target = new Vector3(zone.position[0], 0.85, zone.position[2] + 0.6);
  const orbit = new Spherical(
    portrait ? 18 : 13.5,
    0.92,
    // Northern stops swing wider so the southern stops don't block the view.
    Math.sign(zone.position[0]) * (zone.position[2] < 0 ? 0.68 : 0.45),
  );
  return {
    target,
    position: new Vector3().setFromSpherical(orbit).add(target),
  };
}

/** Keyboard orbit obeys exactly the same bounds and target as pointer controls. */
export function navigateCamera(
  position: Vector3,
  key: string,
  portrait: boolean,
  target: Vector3 = overviewTarget(),
  limits: CameraLimits = LIMITS,
) {
  if (key === "Home") return initialCameraPosition(portrait);
  const orbit = new Spherical().setFromVector3(position.clone().sub(target));
  if (key === "ArrowLeft") orbit.theta -= 0.12;
  if (key === "ArrowRight") orbit.theta += 0.12;
  if (key === "ArrowUp") orbit.phi -= 0.08;
  if (key === "ArrowDown") orbit.phi += 0.08;
  if (key === "+" || key === "=") orbit.radius *= 0.9;
  if (key === "-" || key === "_") orbit.radius *= 1.1;
  orbit.radius = clamp(orbit.radius, limits.minDistance, limits.maxDistance);
  orbit.phi = clamp(orbit.phi, limits.minPolar, limits.maxPolar);
  return new Vector3().setFromSpherical(orbit).add(target);
}
