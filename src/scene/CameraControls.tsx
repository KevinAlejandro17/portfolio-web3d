import { useCallback, useEffect, useRef, type ComponentRef } from "react";
import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { Spherical, Vector3 } from "three";
import {
  CAMERA_KEYS,
  FOCUS_LIMITS,
  LIMITS,
  initialCameraPosition,
  introCameraPosition,
  navigateCamera,
  overviewTarget,
  zoneView,
} from "./navigation";
import { usePortfolioStore } from "./store";
import { prefersReducedMotion } from "./world";

interface Flight {
  fromTarget: Vector3;
  toTarget: Vector3;
  from: Spherical;
  to: Spherical;
  /** Exact end position, so the last frame lands without rounding drift. */
  end: Vector3;
  start: number;
  duration: number;
  done?: () => void;
}
const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const offset = new Vector3();
const step = new Spherical();

/**
 * Orbit controls plus a small "flight" layer: every change of view (intro,
 * keyboard steps, reset and guided stops) eases along an orbit around the
 * moving target instead of jumping. Pointer or wheel input cancels a flight.
 */
export default function CameraControls({
  onSettled,
}: {
  onSettled: () => void;
}) {
  const resetVersion = usePortfolioStore((s) => s.resetVersion);
  const focus = usePortfolioStore((s) => s.focus);
  const setFocus = usePortfolioStore((s) => s.setFocus);

  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const flight = useRef<Flight | null>(null);
  const started = useRef(false);
  const focusRef = useRef(focus);
  const onFocusRef = useRef(setFocus);
  focusRef.current = focus;
  onFocusRef.current = setFocus;
  const { camera, gl, size, invalidate } = useThree();
  const canvasWasPiloted = useRef(gl.domElement.dataset.cameraMode === "third-person");
  const portrait = size.width < size.height;
  const limits = focus ? FOCUS_LIMITS : LIMITS;

  const finish = useCallback(() => {
    const orbit = controls.current;
    const current = flight.current;
    if (!orbit || !current) return;
    flight.current = null;
    orbit.enabled = true;
    orbit.update();
    current.done?.();
  }, []);

  const fly = useCallback(
    (position: Vector3, target: Vector3, duration: number, done?: () => void) => {
      const orbit = controls.current;
      if (!orbit) return;
      if (!flight.current) {
        // Apply any residual damping now so it cannot nudge the arrival.
        const damping = orbit.enableDamping;
        orbit.enableDamping = false;
        orbit.update();
        orbit.enableDamping = damping;
      }
      const fromTarget = orbit.target.clone();
      const from = new Spherical().setFromVector3(
        offset.copy(camera.position).sub(fromTarget),
      );
      const to = new Spherical().setFromVector3(
        offset.copy(position).sub(target),
      );
      // Take the short way round.
      while (to.theta - from.theta > Math.PI) to.theta -= Math.PI * 2;
      while (to.theta - from.theta < -Math.PI) to.theta += Math.PI * 2;
      flight.current = {
        fromTarget,
        toTarget: target.clone(),
        from,
        to,
        end: position.clone(),
        start: performance.now(),
        duration: prefersReducedMotion() ? 0 : duration * 1000,
        // Never drop a pending arrival callback (e.g. the intro's).
        done: done ?? flight.current?.done,
      };
      orbit.enabled = false;
      invalidate();
    },
    [camera, invalidate],
  );

  useFrame(() => {
    const current = flight.current;
    const orbit = controls.current;
    if (!current || !orbit) return;
    const t =
      current.duration <= 0
        ? 1
        : Math.min(1, (performance.now() - current.start) / current.duration);
    if (t >= 1) {
      orbit.target.copy(current.toTarget);
      camera.position.copy(current.end);
      camera.lookAt(orbit.target);
      finish();
      return;
    }
    const k = easeInOutCubic(t);
    orbit.target.lerpVectors(current.fromTarget, current.toTarget, k);
    step.set(
      current.from.radius + (current.to.radius - current.from.radius) * k,
      current.from.phi + (current.to.phi - current.from.phi) * k,
      current.from.theta + (current.to.theta - current.from.theta) * k,
    );
    camera.position.setFromSpherical(step).add(orbit.target);
    camera.lookAt(orbit.target);
  });

  // Intro on mount; afterwards every focus, reset or orientation change flies.
  useEffect(() => {
    const orbit = controls.current;
    if (!orbit) return;
    const view = focus
      ? zoneView(focus, portrait)
      : { position: initialCameraPosition(portrait), target: overviewTarget() };
    if (!started.current) {
      started.current = true;
      orbit.target.copy(view.target);
      if (!canvasWasPiloted.current) camera.position.copy(introCameraPosition(portrait));
      camera.lookAt(view.target);
      fly(view.position, view.target, canvasWasPiloted.current ? 1.2 : 2.4, onSettled);
      return;
    }
    fly(view.position, view.target, focus ? 1.5 : 1.2);
  }, [camera, focus, portrait, resetVersion, fly, onSettled]);

  useEffect(() => {
    const canvas = gl.domElement;
    const host = canvas.parentElement ?? canvas;
    canvas.tabIndex = 0;
    canvas.setAttribute(
      "aria-label",
      "Explorar el mundo 3D. Usa las flechas para girar, más y menos para zoom, Inicio para restablecer y Escape para salir de una parada.",
    );
    canvas.setAttribute("aria-describedby", "camera-help");
    const focusCanvas = () => canvas.focus({ preventScroll: true });
    // Capture phase runs before OrbitControls' own listeners on the canvas.
    const interrupt = (event: Event) => {
      if (event.target === canvas) finish();
    };
    const keydown = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "Escape" && focusRef.current) {
        event.preventDefault();
        onFocusRef.current(null);
        return;
      }
      if (!CAMERA_KEYS.includes(event.key)) return;
      event.preventDefault();
      const orbit = controls.current;
      if (!orbit) return;
      if (event.key === "Home") {
        if (focusRef.current) onFocusRef.current(null);
        else fly(initialCameraPosition(portrait), overviewTarget(), 0.9);
        return;
      }
      // Chain rapid presses from where the camera is heading, not where it is.
      const current = flight.current;
      const target = current ? current.toTarget : orbit.target.clone();
      const from = current ? current.end : camera.position;
      const next = navigateCamera(
        from,
        event.key,
        portrait,
        target,
        focusRef.current ? FOCUS_LIMITS : LIMITS,
      );
      fly(next, target, 0.35);
    };
    host.addEventListener("pointerdown", interrupt, true);
    host.addEventListener("wheel", interrupt, { capture: true, passive: true });
    canvas.addEventListener("pointerdown", focusCanvas);
    canvas.addEventListener("keydown", keydown);
    return () => {
      host.removeEventListener("pointerdown", interrupt, true);
      host.removeEventListener("wheel", interrupt, { capture: true });
      canvas.removeEventListener("pointerdown", focusCanvas);
      canvas.removeEventListener("keydown", keydown);
    };
  }, [camera, gl, portrait, fly, finish]);

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enablePan={false}
      minDistance={limits.minDistance}
      maxDistance={limits.maxDistance}
      minPolarAngle={limits.minPolar}
      maxPolarAngle={limits.maxPolar}
      enableDamping
      dampingFactor={0.09}
      zoomSpeed={0.75}
      rotateSpeed={0.6}
    />
  );
}
