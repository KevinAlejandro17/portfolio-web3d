import {
  Physics,
  RigidBody,
  CuboidCollider,
  CylinderCollider,
} from "@react-three/rapier";
import {
  BOUNDARIES,
  FLOOR,
  GRAVITY,
  OBSTACLES,
  PLAZA_COLLIDER,
} from "./physics";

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
        <CylinderCollider
          args={[...PLAZA_COLLIDER.args]}
          position={[...PLAZA_COLLIDER.position]}
        />
      </RigidBody>
      <AvatarController mode={mode} resetVersion={resetVersion} />
    </Physics>
  );
}
