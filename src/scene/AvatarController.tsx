import { useEffect, useRef, Suspense } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  RigidBody,
  CapsuleCollider,
  useBeforePhysicsStep,
  type RapierRigidBody,
} from "@react-three/rapier";
import { Group, Vector3 } from "three";
import { AVATAR, SPAWN } from "./physics";
import { bindMovementInput, movementVector, type CameraMode } from "./input";
import { VisitorModel } from "./SceneAssets";
import { prefersReducedMotion } from "./world";

/** Velocity is metres/second; Rapier owns the fixed 60 Hz integration and vertical gravity. */
export default function AvatarController({
  mode,
  resetVersion,
}: {
  mode: CameraMode;
  resetVersion: number;
}) {
  const body = useRef<RapierRigidBody>(null);
  const visual = useRef<Group>(null);
  const keys = useRef(new Set<string>());
  const { camera, gl, size } = useThree();
  const target = useRef(new Vector3());
  const desired = useRef(new Vector3());
  useEffect(() => {
    const canvas = gl.domElement;
    canvas.dataset.cameraMode = mode;
    if (mode !== "third-person") {
      keys.current.clear();
      return;
    }
    canvas.tabIndex = 0;
    canvas.setAttribute(
      "aria-label",
      "Mover avatar. Usa WASD o flechas. Cámara de tercera persona.",
    );
    canvas.setAttribute("aria-describedby", "camera-help");
    return bindMovementInput(canvas, keys.current);
  }, [gl, mode]);
  useEffect(() => {
    keys.current.clear();
    body.current?.setTranslation(
      { x: SPAWN[0], y: SPAWN[1], z: SPAWN[2] },
      true,
    );
    body.current?.setLinvel({ x: 0, y: 0, z: 0 }, true);
  }, [resetVersion]);
  useBeforePhysicsStep(() => {
    const avatar = body.current;
    if (!avatar) return;
    const velocity = movementVector(
      mode === "third-person" ? keys.current : new Set(),
      AVATAR.speed,
    );
    avatar.setLinvel(
      { x: velocity.x, y: avatar.linvel().y, z: velocity.z },
      true,
    );
    if (visual.current && (velocity.x || velocity.z))
      visual.current.rotation.y = Math.atan2(-velocity.x, -velocity.z);
  });
  useFrame((state, delta) => {
    const avatar = body.current;
    if (!avatar) return;
    const p = avatar.translation();
    if (visual.current) {
      const linvel = avatar.linvel();
      const moving = Math.hypot(linvel.x, linvel.z) > 0.15;
      const reducedMotion = prefersReducedMotion();
      if (moving && !reducedMotion) {
        visual.current.position.y =
          Math.abs(Math.sin(state.clock.elapsedTime * 11)) * 0.045;
      } else {
        visual.current.position.y *= 0.8;
      }
    }
    // Bounded observable coordinates also support diagnosis without exposing mutable globals.
    const nextAvatarPos = [p.x, p.y, p.z].map((n) => n.toFixed(3)).join(",");
    if (gl.domElement.dataset.avatarPosition !== nextAvatarPos) {
      gl.domElement.dataset.avatarPosition = nextAvatarPos;
    }
    if (mode !== "third-person") return;
    const portrait = size.width < size.height;
    target.current.set(p.x, p.y + 0.35, p.z);
    desired.current.set(
      p.x,
      p.y + (portrait ? 4 : 3),
      p.z + (portrait ? 7 : 5),
    );
    camera.position.lerp(
      desired.current,
      1 - Math.exp(-8 * Math.min(delta, 0.1)),
    );
    camera.lookAt(target.current);
    gl.domElement.dataset.cameraPosition = camera.position
      .toArray()
      .map((n) => n.toFixed(3))
      .join(",");
  });
  return (
    <RigidBody
      ref={body}
      position={SPAWN}
      colliders={false}
      enabledRotations={[false, false, false]}
      ccd
      friction={0}
      restitution={0}
      name="visitor-avatar"
    >
      <CapsuleCollider args={[AVATAR.halfHeight, AVATAR.radius]} />
      <group ref={visual}>
        <Suspense
          fallback={
            <mesh>
              <capsuleGeometry
                args={[AVATAR.radius, AVATAR.halfHeight * 2, 6, 12]}
              />
              <meshStandardMaterial color="#234e44" />
            </mesh>
          }
        >
          <VisitorModel />
        </Suspense>
      </group>
    </RigidBody>
  );
}
