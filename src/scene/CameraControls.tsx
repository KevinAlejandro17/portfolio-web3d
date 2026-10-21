import { useEffect, useRef, type ComponentRef } from "react";
import { OrbitControls } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { CAMERA_TARGET } from "./world";
import { CAMERA_KEYS, LIMITS, navigateCamera } from "./navigation";

export default function CameraControls({
  resetVersion,
}: {
  resetVersion: number;
}) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const { camera, gl, size, invalidate } = useThree();
  const portrait = size.width < size.height;
  useEffect(() => {
    const orbit = controls.current;
    if (!orbit) return;
    orbit.target.set(...CAMERA_TARGET);
    camera.position.copy(navigateCamera(camera.position, "Home", portrait));
    orbit.update();
    invalidate();
  }, [camera, portrait, resetVersion, invalidate]);
  useEffect(() => {
    const canvas = gl.domElement;
    canvas.tabIndex = 0;
    canvas.setAttribute(
      "aria-label",
      "Explorar el mundo 3D. Usa las flechas para girar, más y menos para zoom, e Inicio para restablecer.",
    );
    canvas.setAttribute("aria-describedby", "camera-help");
    const focus = () => canvas.focus({ preventScroll: true });
    const keydown = (event: KeyboardEvent) => {
      if (
        !CAMERA_KEYS.includes(event.key) ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey
      )
        return;
      event.preventDefault();
      // Stop any residual damping before applying an exact keyboard step.
      const orbit = controls.current;
      if (!orbit) return;
      const damping = orbit.enableDamping;
      orbit.enableDamping = false;
      orbit.update();
      camera.position.copy(
        navigateCamera(camera.position, event.key, portrait),
      );
      camera.lookAt(...CAMERA_TARGET);
      orbit.update();
      orbit.enableDamping = damping;
      invalidate();
    };
    canvas.addEventListener("pointerdown", focus);
    canvas.addEventListener("keydown", keydown);
    return () => {
      canvas.removeEventListener("pointerdown", focus);
      canvas.removeEventListener("keydown", keydown);
    };
  }, [camera, gl, portrait, invalidate]);
  return (
    <OrbitControls
      ref={controls}
      makeDefault
      target={CAMERA_TARGET}
      enablePan={false}
      minDistance={LIMITS.minDistance}
      maxDistance={LIMITS.maxDistance}
      minPolarAngle={LIMITS.minPolar}
      maxPolarAngle={LIMITS.maxPolar}
      enableDamping={false}
      zoomSpeed={0.75}
      rotateSpeed={0.65}
    />
  );
}
