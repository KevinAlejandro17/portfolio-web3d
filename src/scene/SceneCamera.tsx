import { useThree } from "@react-three/fiber";
import { PerspectiveCamera } from "@react-three/drei";
import { INITIAL_CAMERA } from "./world";

/** Lens only; CameraControls owns where the camera is and how it moves. */
export default function SceneCamera() {
  const portrait = useThree((state) => state.size.width < state.size.height);
  return (
    <PerspectiveCamera
      makeDefault
      position={INITIAL_CAMERA}
      fov={portrait ? 62 : 40}
      near={0.1}
      far={320}
    />
  );
}
