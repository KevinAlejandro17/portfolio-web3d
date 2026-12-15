import { useThree } from "@react-three/fiber";
import { PerspectiveCamera } from "@react-three/drei";
import { INITIAL_CAMERA } from "./world";
import { usePortfolioStore } from "./store";

/** Lens only; CameraControls owns where the camera is and how it moves. */
export default function SceneCamera() {
  const aspect = useThree(({size}) => size.width / size.height);
  const portrait = aspect < 1;
  const piloting = usePortfolioStore((state) => state.mode === "third-person");
  const overviewFov = portrait ? Math.max(45, 2*Math.atan(0.29/aspect)*180/Math.PI) : Math.max(40, 2*Math.atan(0.48/aspect)*180/Math.PI);
  return (
    <PerspectiveCamera
      makeDefault
      position={INITIAL_CAMERA}
      fov={piloting ? Math.max(portrait ? 72 : 57, overviewFov) : overviewFov}
      near={0.1}
      far={320}
    />
  );
}
