import { Spherical, Vector3 } from "three";
import { CAMERA_TARGET, INITIAL_CAMERA } from "./world";

export const LIMITS = {
  minDistance: 16,
  maxDistance: 38,
  minPolar: 0.35,
  maxPolar: 1.2,
} as const;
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
  return new Vector3(...INITIAL_CAMERA).multiplyScalar(portrait ? 1.65 : 1);
}

/** Keyboard orbit obeys exactly the same bounds and target as pointer controls. */
export function navigateCamera(
  position: Vector3,
  key: string,
  portrait: boolean,
) {
  if (key === "Home") return initialCameraPosition(portrait);
  const target = new Vector3(...CAMERA_TARGET);
  const orbit = new Spherical().setFromVector3(position.clone().sub(target));
  if (key === "ArrowLeft") orbit.theta -= 0.12;
  if (key === "ArrowRight") orbit.theta += 0.12;
  if (key === "ArrowUp") orbit.phi -= 0.08;
  if (key === "ArrowDown") orbit.phi += 0.08;
  if (key === "+" || key === "=") orbit.radius *= 0.9;
  if (key === "-" || key === "_") orbit.radius *= 1.1;
  orbit.radius = clamp(orbit.radius, LIMITS.minDistance, LIMITS.maxDistance);
  orbit.phi = clamp(orbit.phi, LIMITS.minPolar, LIMITS.maxPolar);
  return new Vector3().setFromSpherical(orbit).add(target);
}
