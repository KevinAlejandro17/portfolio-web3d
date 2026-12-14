import { useEffect, useRef, useState, Suspense, type MutableRefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  RigidBody,
  CapsuleCollider,
  useBeforePhysicsStep,
  useRapier,
  type RapierRigidBody,
} from "@react-three/rapier";
import { Group, MathUtils, Vector3 } from "three";
import { AVATAR, COLLISION_GROUPS, SPAWN } from "./physics";
import {
  bindMovementInput,
  isSprintActive,
  relativeMovementVector,
  yawDeltaFromKeys,
  type AvatarAnimation,
  type CameraMode,
  type VirtualControlState,
} from "./input";
import { VisitorModel } from "./SceneAssets";

const defaultCameraConfig = (portrait: boolean) => {
  const horiz = portrait ? 7 : 5;
  const height = (portrait ? 4 : 3) - 0.35;
  return {
    distance: Math.hypot(horiz, height),
    pitch: Math.atan2(height, horiz),
  };
};

/** Velocity is metres/second; Rapier owns the fixed 60 Hz integration and vertical gravity. */
export default function AvatarController({
  mode,
  resetVersion,
  virtualInputRef,
}: {
  mode: CameraMode;
  resetVersion: number;
  virtualInputRef: MutableRefObject<VirtualControlState>;
}) {
  const body = useRef<RapierRigidBody>(null);
  const visual = useRef<Group>(null);
  const keys = useRef(new Set<string>());
  const { camera, gl, size } = useThree();
  const { rapier, world } = useRapier();
  const portrait = size.width < size.height;

  const target = useRef(new Vector3());
  const desired = useRef(new Vector3());
  const rayOrigin = useRef(new Vector3());
  const rayDir = useRef(new Vector3());

  const defaults = defaultCameraConfig(portrait);
  const yawRef = useRef(0);
  const pitchRef = useRef(defaults.pitch);
  const distRef = useRef(defaults.distance);
  const jumpCooldownRef = useRef(0);
  const jumpActiveRef = useRef(false);
  const groundedRef = useRef(true);
  const animationRef = useRef<AvatarAnimation>("Idle");
  const [animation, setAnimation] = useState<AvatarAnimation>("Idle");

  const syncAnimation = (next: AvatarAnimation) => {
    if (gl.domElement.dataset.avatarAnimation !== next) {
      gl.domElement.dataset.avatarAnimation = next;
    }
    if (animationRef.current !== next) {
      animationRef.current = next;
      setAnimation(next);
    }
  };

  useEffect(() => {
    const canvas = gl.domElement;
    canvas.dataset.cameraMode = mode;
    if (!canvas.dataset.avatarAnimation) {
      canvas.dataset.avatarAnimation = "Idle";
    }
    if (mode !== "third-person") {
      keys.current.clear();
      virtualInputRef.current.moveX = 0;
      virtualInputRef.current.moveZ = 0;
      virtualInputRef.current.jumpQueued = false;
      syncAnimation("Idle");
      return;
    }
    canvas.tabIndex = 0;
    canvas.setAttribute(
      "aria-label",
      "Mover avatar. Usa WASD o flechas para caminar, Shift para correr, Espacio para saltar y Q, E o arrastra para girar la cámara.",
    );
    canvas.setAttribute("aria-describedby", "camera-help");
    const unbindKeys = bindMovementInput(canvas, keys.current);

    let activePointer: { id: number; x: number; y: number } | null = null;
    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      activePointer = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
      };
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!activePointer || activePointer.id !== event.pointerId) return;
      const dx = event.clientX - activePointer.x;
      const dy = event.clientY - activePointer.y;
      activePointer.x = event.clientX;
      activePointer.y = event.clientY;
      yawRef.current -= dx * 0.0065;
      pitchRef.current = MathUtils.clamp(
        pitchRef.current + dy * 0.0045,
        0.16,
        1.15,
      );
    };
    const endDrag = (event: PointerEvent) => {
      if (activePointer?.id === event.pointerId) activePointer = null;
    };
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      distRef.current = MathUtils.clamp(
        distRef.current + event.deltaY * 0.004,
        3.6,
        9.2,
      );
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);
    canvas.addEventListener("wheel", onWheel, { passive: false });

    return () => {
      unbindKeys();
      canvas.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", endDrag);
      window.removeEventListener("pointercancel", endDrag);
      canvas.removeEventListener("wheel", onWheel);
    };
  }, [gl, mode, virtualInputRef]);

  useEffect(() => {
    const cfg = defaultCameraConfig(portrait);
    yawRef.current = 0;
    pitchRef.current = cfg.pitch;
    distRef.current = cfg.distance;
  }, [mode, portrait, resetVersion]);

  useEffect(() => {
    keys.current.clear();
    virtualInputRef.current.moveX = 0;
    virtualInputRef.current.moveZ = 0;
    virtualInputRef.current.jumpQueued = false;
    jumpCooldownRef.current = 0;
    jumpActiveRef.current = false;
    body.current?.setTranslation(
      { x: SPAWN[0], y: SPAWN[1], z: SPAWN[2] },
      true,
    );
    body.current?.setLinvel({ x: 0, y: 0, z: 0 }, true);
    if (visual.current) visual.current.rotation.y = 0;
    syncAnimation("Idle");
  }, [resetVersion]);

  useBeforePhysicsStep(() => {
    const avatar = body.current;
    if (!avatar) return;
    const linvel = avatar.linvel();
    if (mode !== "third-person") {
      if (Math.abs(linvel.x) > 1e-4 || Math.abs(linvel.z) > 1e-4) {
        avatar.setLinvel({ x: 0, y: linvel.y, z: 0 }, true);
      }
      syncAnimation("Idle");
      return;
    }

    const stepDt = 1 / 60;
    if (jumpCooldownRef.current > 0) {
      jumpCooldownRef.current = Math.max(0, jumpCooldownRef.current - stepDt);
    }

    const pos = avatar.translation();
    const downRay = new rapier.Ray(
      { x: pos.x, y: pos.y, z: pos.z },
      { x: 0, y: -1, z: 0 },
    );
    const groundMaxToi = AVATAR.halfHeight + AVATAR.radius + 0.14;
    const groundHit = world.castRay(
      downRay,
      groundMaxToi,
      true,
      rapier.QueryFilterFlags.EXCLUDE_SENSORS,
      undefined,
      undefined,
      avatar,
      (col) => col.collisionGroups() !== COLLISION_GROUPS.plazaDais,
    );
    const grounded =
      groundHit !== null &&
      groundHit.timeOfImpact <= AVATAR.halfHeight + AVATAR.radius + 0.12 &&
      Math.abs(linvel.y) < 1.35;
    groundedRef.current = grounded;

    const virtualInput = virtualInputRef.current;
    const sprinting = isSprintActive(keys.current, virtualInput);
    const activeSpeed = sprinting ? AVATAR.sprintSpeed : AVATAR.speed;
    const velocity = relativeMovementVector(
      keys.current,
      yawRef.current,
      activeSpeed,
      virtualInput,
    );

    avatar.setLinvel({ x: velocity.x, y: linvel.y, z: velocity.z }, true);

    const wantsJump = keys.current.has("Space") || virtualInput.jumpQueued;
    if (wantsJump) virtualInput.jumpQueued = false;

    if (wantsJump && grounded && jumpCooldownRef.current <= 0) {
      jumpCooldownRef.current = 0.2;
      jumpActiveRef.current = true;
      groundedRef.current = false;
      avatar.applyImpulse(
        { x: 0, y: avatar.mass() * AVATAR.jumpSpeed, z: 0 },
        true,
      );
      syncAnimation("Jump");
    } else if (grounded && jumpCooldownRef.current <= 0) {
      jumpActiveRef.current = false;
    }

    const speedMag = Math.hypot(velocity.x, velocity.z);
    if (visual.current && speedMag > 0.05) {
      visual.current.rotation.y = Math.atan2(-velocity.x, -velocity.z);
    }

    if (!groundedRef.current && (jumpActiveRef.current || pos.y > 0.62)) {
      syncAnimation("Jump");
    } else if (speedMag > 0.15) {
      syncAnimation(sprinting ? "Run" : "Walk");
    } else {
      syncAnimation("Idle");
    }
  });

  useFrame((_, delta) => {
    const avatar = body.current;
    if (!avatar) return;
    const clampedDelta = Math.min(delta, 0.1);
    if (mode === "third-person") {
      const yawDelta = yawDeltaFromKeys(keys.current);
      if (yawDelta !== 0) {
        yawRef.current += yawDelta * 2.1 * clampedDelta;
      }
    }

    const p = avatar.translation();
    // Bounded observable coordinates also support diagnosis without exposing mutable globals.
    const nextAvatarPos = [p.x, p.y, p.z].map((n) => n.toFixed(3)).join(",");
    if (gl.domElement.dataset.avatarPosition !== nextAvatarPos) {
      gl.domElement.dataset.avatarPosition = nextAvatarPos;
    }
    if (mode !== "third-person") return;

    target.current.set(p.x, p.y + 0.35, p.z);
    const cosPitch = Math.cos(pitchRef.current);
    const sinPitch = Math.sin(pitchRef.current);
    const offsetX = Math.sin(yawRef.current) * cosPitch * distRef.current;
    const offsetY = sinPitch * distRef.current;
    const offsetZ = Math.cos(yawRef.current) * cosPitch * distRef.current;
    desired.current.set(
      target.current.x + offsetX,
      target.current.y + offsetY,
      target.current.z + offsetZ,
    );

    // Camera collision avoidance against fixed visible obstacles and ground (ignoring boundaries/sensors/dynamic orbs).
    rayOrigin.current.copy(target.current);
    rayDir.current.copy(desired.current).sub(target.current);
    const maxRayDist = rayDir.current.length();
    if (maxRayDist > 0.2) {
      rayDir.current.divideScalar(maxRayDist);
      const camRay = new rapier.Ray(
        {
          x: rayOrigin.current.x,
          y: rayOrigin.current.y,
          z: rayOrigin.current.z,
        },
        {
          x: rayDir.current.x,
          y: rayDir.current.y,
          z: rayDir.current.z,
        },
      );
      const camHit = world.castRay(
        camRay,
        maxRayDist,
        true,
        rapier.QueryFilterFlags.EXCLUDE_SENSORS,
        undefined,
        undefined,
        avatar,
        (collider) => {
          const parent = collider.parent();
          if (!parent || !parent.isFixed()) return false;
          const ud = parent.userData as { isBoundary?: boolean } | undefined;
          if (ud?.isBoundary) return false;
          if (collider.collisionGroups() === COLLISION_GROUPS.plazaDais)
            return false;
          return true;
        },
      );
      if (camHit !== null && camHit.timeOfImpact < maxRayDist) {
        const safeDist = Math.max(1.25, camHit.timeOfImpact - 0.35);
        desired.current
          .copy(target.current)
          .addScaledVector(rayDir.current, safeDist);
      }
    }
    if (desired.current.y < 0.35) desired.current.y = 0.35;

    camera.position.lerp(
      desired.current,
      1 - Math.exp(-8 * clampedDelta),
    );
    camera.lookAt(target.current);
    gl.domElement.dataset.cameraPosition = camera.position
      .toArray()
      .map((n) => n.toFixed(3))
      .join(",");
    gl.domElement.dataset.cameraYaw = yawRef.current.toFixed(3);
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
      collisionGroups={COLLISION_GROUPS.avatar}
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
          <VisitorModel animation={animation} />
        </Suspense>
      </group>
    </RigidBody>
  );
}
