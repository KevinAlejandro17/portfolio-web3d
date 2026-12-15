import type { KeyboardControlsEntry } from "@react-three/drei";

export type CameraMode = "orbit" | "third-person";
export type AvatarAnimation = "Idle" | "Walk" | "Run" | "Jump";

export type AvatarControlName =
  | "forward"
  | "backward"
  | "left"
  | "right"
  | "jump"
  | "sprint"
  | "rotateLeft"
  | "rotateRight";

export type AvatarControlsState = Record<AvatarControlName, boolean>;

export const KEYBOARD_CONTROLS_MAP: KeyboardControlsEntry<AvatarControlName>[] = [
  { name: "forward", keys: ["ArrowUp", "KeyW"] },
  { name: "backward", keys: ["ArrowDown", "KeyS"] },
  { name: "left", keys: ["ArrowLeft", "KeyA"] },
  { name: "right", keys: ["ArrowRight", "KeyD"] },
  { name: "jump", keys: ["Space"] },
  { name: "sprint", keys: ["ShiftLeft", "ShiftRight"] },
  { name: "rotateLeft", keys: ["KeyQ"] },
  { name: "rotateRight", keys: ["KeyE"] },
];

export interface VirtualControlState {
  moveX: number;
  moveZ: number;
  sprint: boolean;
  jumpQueued: boolean;
}

export const createVirtualControlState = (): VirtualControlState => ({
  moveX: 0,
  moveZ: 0,
  sprint: false,
  jumpQueued: false,
});

const DIRECTIONS: Record<string, [number, number]> = {
  KeyW: [0, -1],
  ArrowUp: [0, -1],
  KeyS: [0, 1],
  ArrowDown: [0, 1],
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
};

const ACTION_KEYS = new Set([
  "Space",
  "ShiftLeft",
  "ShiftRight",
  "KeyQ",
  "KeyE",
]);

export const isMovementKey = (code: string) => code in DIRECTIONS;
export const isAvatarControlKey = (code: string) =>
  isMovementKey(code) || ACTION_KEYS.has(code);

export function movementVector(keys: ReadonlySet<string>, speed: number) {
  let x = 0,
    z = 0;
  // Opposite directions cancel; aliases do not double the speed.
  const active = (a: string, b: string) => (keys.has(a) || keys.has(b) ? 1 : 0);
  x = active("KeyD", "ArrowRight") - active("KeyA", "ArrowLeft");
  z = active("KeyS", "ArrowDown") - active("KeyW", "ArrowUp");
  const length = Math.hypot(x, z) || 1;
  return { x: (x / length) * speed, z: (z / length) * speed };
}

export function relativeMovementVector(
  keys: ReadonlySet<string>,
  yaw: number,
  speed: number,
  virtualInput?: Pick<VirtualControlState, "moveX" | "moveZ">,
) {
  const active = (a: string, b: string) => (keys.has(a) || keys.has(b) ? 1 : 0);
  const keyRight = active("KeyD", "ArrowRight") - active("KeyA", "ArrowLeft");
  const keySouth = active("KeyS", "ArrowDown") - active("KeyW", "ArrowUp");
  const rightInput = keyRight + (virtualInput?.moveX ?? 0);
  const southInput = keySouth + (virtualInput?.moveZ ?? 0);
  const rawLen = Math.hypot(rightInput, southInput);
  if (rawLen < 1e-4) return { x: 0, z: 0 };
  const keyboardActive = keyRight !== 0 || keySouth !== 0;
  const scale = rawLen > 1 || keyboardActive ? rawLen : 1;
  const normRight = rightInput / scale;
  const normForward = -southInput / scale;
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  // When yaw = 0, forward is -Z (North) and right is +X (East).
  return {
    x: (normRight * cosY - normForward * sinY) * speed,
    z: (-normRight * sinY - normForward * cosY) * speed,
  };
}

export function relativeMovementFromControls(
  controls: Pick<AvatarControlsState, "forward" | "backward" | "left" | "right">,
  yaw: number,
  speed: number,
  virtualInput?: Pick<VirtualControlState, "moveX" | "moveZ">,
) {
  const keyRight = (controls.right ? 1 : 0) - (controls.left ? 1 : 0);
  const keySouth = (controls.backward ? 1 : 0) - (controls.forward ? 1 : 0);
  const rightInput = keyRight + (virtualInput?.moveX ?? 0);
  const southInput = keySouth + (virtualInput?.moveZ ?? 0);
  const rawLen = Math.hypot(rightInput, southInput);
  if (rawLen < 1e-4) return { x: 0, z: 0 };
  const keyboardActive = keyRight !== 0 || keySouth !== 0;
  const scale = rawLen > 1 || keyboardActive ? rawLen : 1;
  const normRight = rightInput / scale;
  const normForward = -southInput / scale;
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  return {
    x: (normRight * cosY - normForward * sinY) * speed,
    z: (-normRight * sinY - normForward * cosY) * speed,
  };
}

export function isSprintActive(
  keys: ReadonlySet<string>,
  virtualInput?: Pick<VirtualControlState, "sprint">,
) {
  return (
    keys.has("ShiftLeft") ||
    keys.has("ShiftRight") ||
    Boolean(virtualInput?.sprint)
  );
}

export function yawDeltaFromKeys(keys: ReadonlySet<string>) {
  return (keys.has("KeyQ") ? 1 : 0) - (keys.has("KeyE") ? 1 : 0);
}

export function yawDeltaFromControls(
  controls: Pick<AvatarControlsState, "rotateLeft" | "rotateRight">,
) {
  return (controls.rotateLeft ? 1 : 0) - (controls.rotateRight ? 1 : 0);
}

/** One input owner; keyup always clears even when focus has moved to HTML. */
export function bindMovementInput(
  canvas: HTMLCanvasElement,
  keys: Set<string>,
) {
  const clear = () => keys.clear();
  const down = (event: KeyboardEvent) => {
    if (
      event.target !== canvas ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      !isAvatarControlKey(event.code)
    )
      return;
    event.preventDefault();
    keys.add(event.code);
  };
  const up = (event: KeyboardEvent) => keys.delete(event.code);
  const focus = () => canvas.focus({ preventScroll: true });
  const hidden = () => {
    if (document.hidden) clear();
  };
  window.addEventListener("keydown", down);
  window.addEventListener("keyup", up);
  window.addEventListener("blur", clear);
  document.addEventListener("visibilitychange", hidden);
  canvas.addEventListener("blur", clear);
  canvas.addEventListener("pointerdown", focus);
  return () => {
    clear();
    window.removeEventListener("keydown", down);
    window.removeEventListener("keyup", up);
    window.removeEventListener("blur", clear);
    document.removeEventListener("visibilitychange", hidden);
    canvas.removeEventListener("blur", clear);
    canvas.removeEventListener("pointerdown", focus);
  };
}
