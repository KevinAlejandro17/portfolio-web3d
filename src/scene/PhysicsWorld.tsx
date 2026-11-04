import {
  Physics,
  RigidBody,
  CuboidCollider,
  CylinderCollider,
} from "@react-three/rapier";
import { BOUNDARIES, FLOOR, GRAVITY, OBSTACLES } from "./physics";

import AvatarController from "./AvatarController";
import type { CameraMode } from "./input";
export default function PhysicsWorld({
  mode,
  resetVersion,
}: {
  mode: CameraMode;
  resetVersion: number;
}) {
  return (
    <Physics gravity={GRAVITY} timeStep={1 / 60}>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider position={[...FLOOR.position]} args={[...FLOOR.half]} />
        {[...OBSTACLES, ...BOUNDARIES].map((obstacle) => (
          <CuboidCollider
            key={obstacle.id}
            position={obstacle.position}
            args={obstacle.half}
          />
        ))}
        <CylinderCollider args={[0.15, 0.96]} position={[0, 0, 0]} />
      </RigidBody>
      <AvatarController mode={mode} resetVersion={resetVersion} />
    </Physics>
  );
}
