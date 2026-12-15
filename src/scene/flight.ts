import { MathUtils } from "three";
import { SPAWN } from "./physics";
import { ZONES, type Zone } from "./world";

type Planar = { x: number; z: number };
type Motion = Planar & { y: number };

export const FLIGHT_STEP = 1 / 60;
const { clamp, smoothstep, damp } = MathUtils;
const ceiling = 6.15;
const brake = 38;

export function angleDifference(from: number, to: number) {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

export function createHelm() {
  return { heading: 0, cameraYaw: 0, turnRate: 0, drag: 0 };
}

/** Integrate steering before thrust. Camera lag never feeds back into the helm. */
export function steerShip(
  helm: ReturnType<typeof createHelm>,
  pos: Planar,
  axes: { turn: number; throttle: number },
  speed: number,
  destination: Zone | undefined,
  reducedMotion: boolean,
) {
  const dt = FLIGHT_STEP;
  let rate = axes.turn * 2.15;
  let throttle = axes.throttle;
  if (destination) {
    const [x,,z] = destination.position;
    const error = angleDifference(helm.heading, Math.atan2(pos.x - x, pos.z - z));
    rate = clamp(error * 7, -2.4, 2.4);
    // Hold thrust during a U-turn, then ease it in as the island comes into view.
    throttle *= 1 - smoothstep(Math.abs(error), 0.12, 1.2);
  }
  helm.turnRate = damp(helm.turnRate, rate, rate === 0 ? 28 : 18, dt);
  const drag = clamp(helm.drag * (1 - Math.exp(-26 * dt)), -4 * dt, 4 * dt);
  helm.drag -= drag;
  const rotation = helm.turnRate * dt + drag;
  helm.heading += rotation;
  const lag = angleDifference(helm.cameraYaw, helm.heading);
  helm.cameraYaw += reducedMotion ? lag : lag * (1 - Math.exp(-13 * dt));
  // Reverse backs away from the island without flipping the camera.
  const thrust = throttle * speed * (throttle < 0 ? 0.7 : 1);
  return {
    x: -Math.sin(helm.heading) * thrust,
    z: -Math.cos(helm.heading) * thrust,
    bank: clamp(rotation / dt * 0.2, -0.46, 0.46),
  };
}

// A broad, continuous flight surface clears the lettering, canopies and roofs.
// It is independent of heading, so stopping over a building is safe too.
export function hoverHeight(x: number, z: number) {
  const plaza = Math.hypot(Math.max(0, Math.abs(x) - 2.2), z + 0.25);
  const base = SPAWN[1];
  let height = base + (4.65 - base) * (1 - smoothstep(plaza, 1.9, 4.8));
  for (const zone of ZONES) {
    const dx = x - zone.position[0];
    const dz = z - zone.position[2];
    const radius = Math.hypot(dx, dz);
    const canopy = 1 - smoothstep(radius, 4.35, 7.3);
    // Keep the open, southern approach lower than the tree-lined sides.
    const front = smoothstep(dz, 1.4, 4.6) * (1 - smoothstep(Math.abs(dx), 1, 4));
    const roof = 1 - smoothstep(radius, 1.25, 3.9);
    height = Math.max(height, base + canopy * (3.25 - 2.5 * front) + roof);
  }
  return height;
}

// Limit only the component pointing into the wall. Tangential input still slides.
function edgeSpeed(position: number, speed: number, limit: number) {
  const gap = Math.max(0, limit - Math.sign(speed) * position);
  return Math.sign(speed) * Math.min(Math.abs(speed), gap * 5);
}

export function flightVelocity(
  pos: Motion, velocity: Motion, command: Planar, lifting: boolean, dt: number,
): Motion {
  let { x, z } = command;
  const demand = Math.hypot(x, z);
  for (const zone of ZONES) {
    const dx = zone.position[0] - pos.x;
    const dz = zone.position[2] - pos.z;
    const distance = Math.hypot(dx, dz);
    if (distance >= 6.8 || !distance) continue;
    const inbound = (dx * x + dz * z) / distance;
    // Feather the last metres into a stop. Fine stick input and departures
    // retain full authority, and holding lift lets the pilot fly straight over.
    const approach = (1 - smoothstep(distance, 3.5, 6.8)) * (1 - smoothstep(pos.y, 5.35, ceiling));
    if (inbound > 3.1) {
      const scale = 1 - (1 - 3.1 / inbound) * approach;
      x *= scale;
      z *= scale;
    }
  }
  x = edgeSpeed(pos.x, x, 16);
  z = edgeSpeed(pos.z, z, 14);

  const dx = x - velocity.x;
  const dz = z - velocity.z;
  const change = Math.hypot(dx, dz);
  const reversing = velocity.x * x + velocity.z * z < 0;
  const slowing = Math.hypot(x, z) < Math.hypot(velocity.x, velocity.z);
  const acceleration = reversing ? 49 : !demand || slowing ? brake : 26;
  const fraction = change ? Math.min(1, acceleration * dt / change, 1 - Math.exp(-18 * dt)) : 0;
  x = change < 0.055 ? x : velocity.x + dx * fraction;
  z = change < 0.055 ? z : velocity.z + dz * fraction;

  // Anticipate climbs, never start a descent before passing the crest.
  const ground = hoverHeight(pos.x, pos.z);
  const ahead = hoverHeight(pos.x + x * 0.27, pos.z + z * 0.27);
  const altitude = lifting ? ceiling : Math.max(ground, ahead);
  const climb = clamp((altitude - pos.y) * 8, -5.2, 7.8);
  const y = damp(velocity.y, climb, 20, dt);
  return { x, y, z };
}

// Follow the terrain along the camera boom instead of collapsing the distance
// to the hull whenever a pavilion crosses the line of sight.
export function clearancePitch(pos: Motion, yaw: number, distance: number, pitch: number) {
  const sx = Math.sin(yaw);
  const sz = Math.cos(yaw);
  const reach = distance * Math.cos(pitch);
  let safe = pitch;
  for (let d = 0.75; d <= reach; d += 0.5) {
    const height = hoverHeight(pos.x + sx * d, pos.z + sz * d);
    safe = Math.max(safe, Math.atan2(height - pos.y - 0.45, d));
  }
  return Math.min(1.18, safe);
}

export function stickVector(dx: number, dy: number, radius: number) {
  const distance = Math.hypot(dx, dy);
  const strength = clamp((distance / radius - 0.1) / 0.9, 0, 1);
  const scale = strength * (0.55 + 0.45 * strength) / (distance || 1);
  return { x: dx * scale, z: dy * scale };
}
