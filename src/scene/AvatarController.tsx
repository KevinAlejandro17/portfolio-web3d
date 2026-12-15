import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useKeyboardControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import {
  CapsuleCollider,
  RigidBody,
  useBeforePhysicsStep,
  useRapier,
  type RapierRigidBody,
} from "@react-three/rapier";
import { Group, MathUtils, Vector3 } from "three";
import {
  isAvatarControlKey,
  relativeMovementFromControls,
  yawDeltaFromControls,
  type AvatarAnimation,
  type AvatarControlName,
  type AvatarControlsState,
} from "./input";
import { AVATAR, COLLISION_GROUPS, SPAWN } from "./physics";
import { VisitorModel } from "./SceneAssets";
import { usePortfolioStore } from "./store";

const IDLE_CONTROLS: AvatarControlsState = {
  forward: false,
  backward: false,
  left: false,
  right: false,
  jump: false,
  sprint: false,
  rotateLeft: false,
  rotateRight: false,
};

const CODE_TO_CONTROL: Record<string, AvatarControlName> = {
  KeyW: "forward",
  ArrowUp: "forward",
  KeyS: "backward",
  ArrowDown: "backward",
  KeyA: "left",
  ArrowLeft: "left",
  KeyD: "right",
  ArrowRight: "right",
  Space: "jump",
  ShiftLeft: "sprint",
  ShiftRight: "sprint",
  KeyQ: "rotateLeft",
  KeyE: "rotateRight",
};

const defaultCameraConfig = (portrait: boolean) => {
  const horiz = portrait ? 7 : 5;
  const height = (portrait ? 4 : 3) - 0.35;
  return {
    distance: Math.hypot(horiz, height),
    pitch: Math.atan2(height, horiz),
  };
};

/** Velocity is metres/second; Rapier owns the fixed 60 Hz integration and vertical gravity. */
export default function AvatarController() {
  const mode = usePortfolioStore((s) => s.mode);
  const resetVersion = usePortfolioStore((s) => s.resetVersion);
  const virtualInput = usePortfolioStore((s) => s.virtualInput);
  const setStoreAnimation = usePortfolioStore((s) => s.setAvatarAnimation);

  const body = useRef<RapierRigidBody>(null);
  const visual = useRef<Group>(null);
  const pausedByBlurRef = useRef(false);
  const staleKeysRef = useRef<Set<AvatarControlName>>(new Set());
  const [subscribeKeys, getKeys] = useKeyboardControls<AvatarControlName>();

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

  const syncAnimation = useCallback(
    (next: AvatarAnimation) => {
      if (gl.domElement.dataset.avatarAnimation !== next) {
        gl.domElement.dataset.avatarAnimation = next;
      }
      if (animationRef.current !== next) {
        animationRef.current = next;
        setAnimation(next);
        setStoreAnimation(next);
      }
    },
    [gl, setStoreAnimation],
  );

  const readEffectiveControls = useCallback((): AvatarControlsState => {
    const canvas = gl.domElement;
    if (
      mode !== "third-person" ||
      document.hidden ||
      pausedByBlurRef.current ||
      document.activeElement !== canvas
    ) {
      return IDLE_CONTROLS;
    }
    const raw = getKeys();
    if (staleKeysRef.current.size === 0) return raw;
    return {
      forward: raw.forward && !staleKeysRef.current.has("forward"),
      backward: raw.backward && !staleKeysRef.current.has("backward"),
      left: raw.left && !staleKeysRef.current.has("left"),
      right: raw.right && !staleKeysRef.current.has("right"),
      jump: raw.jump && !staleKeysRef.current.has("jump"),
      sprint: raw.sprint && !staleKeysRef.current.has("sprint"),
      rotateLeft: raw.rotateLeft && !staleKeysRef.current.has("rotateLeft"),
      rotateRight: raw.rotateRight && !staleKeysRef.current.has("rotateRight"),
    };
  }, [gl, mode, getKeys]);

  useEffect(() => {
    return subscribeKeys((state) => {
      for (const key of staleKeysRef.current) {
        if (!state[key]) staleKeysRef.current.delete(key);
      }
    });
  }, [subscribeKeys]);

  useEffect(() => {
    const canvas = gl.domElement;
    canvas.dataset.cameraMode = mode;
    if (!canvas.dataset.avatarAnimation) {
      canvas.dataset.avatarAnimation = "Idle";
    }

    const markStaleAndPause = () => {
      pausedByBlurRef.current = true;
      const current = getKeys();
      (Object.keys(current) as AvatarControlName[]).forEach((name) => {
        if (current[name]) staleKeysRef.current.add(name);
      });
    };

    if (mode !== "third-person") {
      markStaleAndPause();
      virtualInput.moveX = 0;
      virtualInput.moveZ = 0;
      virtualInput.jumpQueued = false;
      syncAnimation("Idle");
      return;
    }

    canvas.tabIndex = 0;
    canvas.setAttribute(
      "aria-label",
      "Mover avatar. Usa WASD o flechas para caminar, Shift para correr, Espacio para saltar y Q, E o arrastra para girar la cámara.",
    );
    canvas.setAttribute("aria-describedby", "camera-help");

    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.target !== canvas ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        !isAvatarControlKey(event.code)
      ) {
        return;
      }
      event.preventDefault();
      pausedByBlurRef.current = false;
      const ctrl = CODE_TO_CONTROL[event.code];
      if (ctrl) staleKeysRef.current.delete(ctrl);
    };
    const onCanvasFocus = () => {
      pausedByBlurRef.current = false;
    };
    const onVisibility = () => {
      if (document.hidden) markStaleAndPause();
    };

    let activePointer: { id: number; x: number; y: number } | null = null;
    const onPointerDown = (event: PointerEvent) => {
      canvas.focus({ preventScroll: true });
      pausedByBlurRef.current = false;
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

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("blur", markStaleAndPause);
    document.addEventListener("visibilitychange", onVisibility);
    canvas.addEventListener("blur", markStaleAndPause);
    canvas.addEventListener("focus", onCanvasFocus);
    canvas.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);
    canvas.addEventListener("wheel", onWheel, { passive: false });

    return () => {
      markStaleAndPause();
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("blur", markStaleAndPause);
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("blur", markStaleAndPause);
      canvas.removeEventListener("focus", onCanvasFocus);
      canvas.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", endDrag);
      window.removeEventListener("pointercancel", endDrag);
      canvas.removeEventListener("wheel", onWheel);
    };
  }, [gl, mode, virtualInput, getKeys, syncAnimation]);

  useEffect(() => {
    const cfg = defaultCameraConfig(portrait);
    yawRef.current = 0;
    pitchRef.current = cfg.pitch;
    distRef.current = cfg.distance;
  }, [mode, portrait, resetVersion]);

  useEffect(() => {
    pausedByBlurRef.current = false;
    staleKeysRef.current.clear();
    virtualInput.moveX = 0;
    virtualInput.moveZ = 0;
    virtualInput.jumpQueued = false;
    jumpCooldownRef.current = 0;
    jumpActiveRef.current = false;
    body.current?.setTranslation(
      { x: SPAWN[0], y: SPAWN[1], z: SPAWN[2] },
      true,
    );
    body.current?.setLinvel({ x: 0, y: 0, z: 0 }, true);
    if (visual.current) visual.current.rotation.y = 0;
    syncAnimation("Idle");
  }, [resetVersion, virtualInput, syncAnimation]);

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

    const controls = readEffectiveControls();
    const sprinting = controls.sprint || Boolean(virtualInput.sprint);
    const activeSpeed = sprinting ? AVATAR.sprintSpeed : AVATAR.speed;
    const velocity = relativeMovementFromControls(
      controls,
      yawRef.current,
      activeSpeed,
      virtualInput,
    );

    avatar.setLinvel({ x: velocity.x, y: linvel.y, z: velocity.z }, true);

    const wantsJump = controls.jump || virtualInput.jumpQueued;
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
      const yawDelta = yawDeltaFromControls(readEffectiveControls());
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
