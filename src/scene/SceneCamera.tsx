import { useEffect, useRef } from "react";
import { useThree } from "@react-three/fiber";
import { PerspectiveCamera } from "@react-three/drei";
import type { PerspectiveCamera as ThreePerspectiveCamera } from "three";
import { CAMERA_TARGET, INITIAL_CAMERA } from "./world";
import { initialCameraPosition } from "./navigation";

export default function SceneCamera() {
  const camera = useRef<ThreePerspectiveCamera>(null);
  const portrait = useThree((state) => state.size.width < state.size.height);
  useEffect(() => {
    if (!camera.current) return;
    camera.current.position.copy(initialCameraPosition(portrait));
    camera.current.lookAt(...CAMERA_TARGET);
    camera.current.updateProjectionMatrix();
  }, [portrait]);
  return (
    <PerspectiveCamera
      ref={camera}
      makeDefault
      position={INITIAL_CAMERA}
      fov={portrait ? 56 : 42}
      near={0.1}
      far={150}
    />
  );
}
