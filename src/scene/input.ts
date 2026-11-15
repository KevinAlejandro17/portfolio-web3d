export type CameraMode = "orbit" | "third-person";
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
export const isMovementKey = (code: string) => code in DIRECTIONS;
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
      !isMovementKey(event.code)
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
