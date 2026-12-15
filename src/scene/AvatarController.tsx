import { useCallback, useEffect, useRef } from "react";
import { useKeyboardControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import {
  CapsuleCollider,
  RigidBody,
  useBeforePhysicsStep,
  type RapierRigidBody,
} from "@react-three/rapier";
import { Group, MathUtils, Vector3 } from "three";
import {
  isAvatarControlKey,
  pilotAxes,
  type AvatarAnimation,
  type AvatarControlName,
  type AvatarControlsState,
} from "./input";
import { AVATAR, COLLISION_GROUPS, SPAWN } from "./physics";
import { clearancePitch, createHelm, FLIGHT_STEP, flightVelocity, steerShip } from "./flight";
import Ship from "./Ship";
import { ZONES, prefersReducedMotion } from "./world";
import { usePortfolioStore } from "./store";
import { navigate, ZONE_DESTINATIONS } from "../ui/routes";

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
  const horiz = portrait ? 8 : 7;
  const height = (portrait ? 6 : 5) - 0.35;
  return {
    distance: Math.hypot(horiz, height),
    pitch: Math.atan2(height, horiz),
  };
};

/** Velocity is metres/second; Rapier owns the fixed 60 Hz integration and collision detection. */
export default function AvatarController({ mapPointer }: { mapPointer: React.RefObject<SVGGElement | null> }) {
  const mode = usePortfolioStore((s) => s.mode);
  const resetVersion = usePortfolioStore((s) => s.resetVersion);
  const virtualInput = usePortfolioStore((s) => s.virtualInput);
  const setStoreAnimation = usePortfolioStore((s) => s.setAvatarAnimation);

  const body = useRef<RapierRigidBody>(null);
  const visual = useRef<Group>(null);
  const exhaust = useRef<Group>(null);
  const pausedByBlurRef = useRef(false);
  const staleKeysRef = useRef<Set<AvatarControlName>>(new Set());
  const [subscribeKeys, getKeys] = useKeyboardControls<AvatarControlName>();

  const { camera, gl, size } = useThree();

  const portrait = size.width < size.height;

  const target = useRef(new Vector3());
  const desired = useRef(new Vector3());
  const lookAhead = useRef(new Vector3());
  const cameraBlend = useRef(0);
  const helm = useRef(createHelm());
  const reduced = useRef(prefersReducedMotion());

  const defaults = defaultCameraConfig(portrait);
  const cameraPitch = useRef(defaults.pitch);
  const zoom = useRef(defaults.distance);
  const pitchRef = useRef(defaults.pitch);
  const distRef = useRef(defaults.distance);
  const liftTime = useRef(0);
  const focus = usePortfolioStore(s => s.focus);
  const flight = useRef<{ from: Vector3; to: Vector3; start: number; duration: number } | null>(null);
  useEffect(() => {
    const ship = body.current;
    if (!ship || mode !== "orbit") {
      flight.current = null;
      return;
    }
    const zone = ZONES.find(item => item.id === focus);
    const from = new Vector3().copy(ship.translation());
    const to = zone ? new Vector3(zone.position[0], 1.05, zone.position[2]+2.65) : new Vector3(...SPAWN);
    ship.setLinvel({x:0,y:0,z:0}, true);
    flight.current = {
      from, to, start: performance.now(),
      duration: prefersReducedMotion() || from.distanceTo(to)<0.01 ? 0 : zone ? 1500 : 1200
    };
  }, [mode, focus, resetVersion]);
  const animationRef = useRef<AvatarAnimation>("Idle");

  const syncAnimation = useCallback(
    (next: AvatarAnimation) => {
      if (gl.domElement.dataset.avatarAnimation !== next) {
        gl.domElement.dataset.avatarAnimation = next;
      }
      if (animationRef.current !== next) {
        animationRef.current = next;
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

    let activePointer: { id: number; x: number; y: number } | null = null;
    const markStaleAndPause = () => {
      activePointer = null;
      const ship = body.current;
      if (ship && ship.isValid() && mode === "third-person") {
        ship.setLinvel({ x: 0, y: ship.linvel().y, z: 0 }, true);
      }
      helm.current.turnRate = helm.current.drag = liftTime.current = 0;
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
      "Pilotar nave. W avanza, S retrocede y A y D giran la nave. También puedes usar las flechas. Elige una isla en el minimapa para orientar la nave.",
    );
    canvas.setAttribute("aria-describedby", "camera-help");

    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.target !== canvas ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey
      ) {
        return;
      }
      if (event.key === "Enter" && !event.repeat) {
        const zone = usePortfolioStore.getState().nearbyZone;
        if (zone) {
          event.preventDefault();
          navigate(ZONE_DESTINATIONS[zone]);
        }
        return;
      }
      if (!isAvatarControlKey(event.code)) return;
      event.preventDefault();
      if (event.repeat) return;
      if (event.code === "Space") liftTime.current = 0.32;
      pausedByBlurRef.current = false;
      const ctrl = CODE_TO_CONTROL[event.code];
      if (ctrl) staleKeysRef.current.delete(ctrl);
    };
    const onCanvasFocus = () => {
      pausedByBlurRef.current = false;
    };
    const pauseWindow = () => {
      markStaleAndPause();
      usePortfolioStore.getState().setFlightTarget(null);
    };
    const onVisibility = () => {
      if (document.hidden) pauseWindow();
    };

    const onPointerDown = (event: PointerEvent) => {
      if (activePointer) return;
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
      helm.current.drag -= dx * (event.pointerType === "touch" ? 0.009 : 0.0065);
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
        portrait ? 6.5 : 5.5,
        14,
      );
    };

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotionChange = () => { reduced.current = motion.matches; };
    onMotionChange();
    motion.addEventListener("change", onMotionChange);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("blur", pauseWindow);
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
      motion.removeEventListener("change", onMotionChange);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("blur", pauseWindow);
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("blur", markStaleAndPause);
      canvas.removeEventListener("focus", onCanvasFocus);
      canvas.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", endDrag);
      window.removeEventListener("pointercancel", endDrag);
      canvas.removeEventListener("wheel", onWheel);
    };
  }, [gl, mode, portrait, virtualInput, getKeys, syncAnimation]);

  useEffect(() => {
    const cfg = defaultCameraConfig(portrait);
    pitchRef.current = cfg.pitch;
    zoom.current = distRef.current = cfg.distance;
    cameraPitch.current = cfg.pitch;
    cameraBlend.current = 0;
    helm.current.turnRate = helm.current.drag = 0;
    lookAhead.current.set(0, 0, 0);
  }, [mode, portrait, resetVersion]);

  useEffect(() => {
    helm.current = createHelm();
    visual.current?.rotation.set(0, 0, 0, "YXZ");
  }, [mode, resetVersion]);

  useEffect(() => {
    pausedByBlurRef.current = false;
    staleKeysRef.current.clear();
    virtualInput.moveX = 0;
    virtualInput.moveZ = 0;
    virtualInput.jumpQueued = false;
    liftTime.current = 0;
    if (resetVersion > 0) flight.current = null;
    body.current?.setTranslation(
      { x: SPAWN[0], y: SPAWN[1], z: SPAWN[2] },
      true,
    );
    body.current?.setLinvel({ x: 0, y: 0, z: 0 }, true);
    syncAnimation("Idle");
  }, [resetVersion, virtualInput, syncAnimation]);

  useBeforePhysicsStep(() => {
    const avatar = body.current;
    if (!avatar) return;
    if (mode !== "third-person") {
      const path = flight.current;
      if (!path) return;
      const t = path.duration ? MathUtils.clamp((performance.now() - path.start) / path.duration, 0, 1) : 1;
      const k = t < 0.5 ? 4*t*t*t : 1 - 4*(1-t)**3;
      const point = desired.current.lerpVectors(path.from, path.to, k);
      point.y += 4.4 * Math.sin(Math.PI*t);
      avatar.setTranslation(point,true);
      if (visual.current) visual.current.rotation.y = t === 1 ? 0 :
        Math.atan2(path.from.x-path.to.x, path.from.z-path.to.z) * (1-MathUtils.smoothstep(t,0.72,1));
      if (t === 1) flight.current = null;
      syncAnimation(t === 1 ? "Idle" : "Run");
      return;
    }

    const pos = avatar.translation();
    const controls = readEffectiveControls();
    const dt = FLIGHT_STEP;
    const sprinting = controls.sprint || virtualInput.sprint;
    const axes = pilotAxes(controls, virtualInput);
    const { flightTarget, setFlightTarget } = usePortfolioStore.getState();
    const override = axes.turn !== 0 || axes.throttle < 0 || Math.abs(helm.current.drag) > 0.005;
    if (override && flightTarget) setFlightTarget(null);
    const destination = !override && flightTarget
      ? ZONES.find(zone => zone.id === flightTarget)
      : undefined;
    const command = steerShip(
      helm.current, pos, axes, sprinting ? AVATAR.sprintSpeed : AVATAR.speed,
      destination, reduced.current,
    );
    if (virtualInput.jumpQueued) liftTime.current = 0.65;
    virtualInput.jumpQueued = false;
    const rising = controls.jump || virtualInput.liftHeld || liftTime.current > 0;
    liftTime.current = Math.max(0, liftTime.current - dt);

    const velocity = flightVelocity(pos, avatar.linvel(), command, rising, dt);
    avatar.setLinvel(velocity, true);
    const speed = Math.hypot(velocity.x, velocity.z);
    const rotation = visual.current?.rotation;
    if (rotation) {
      rotation.y = helm.current.heading;
      const bank = command.bank * Math.min(1, speed / 3);
      const pitch = velocity.y * 0.035 - speed * 0.013;
      rotation.z = MathUtils.damp(rotation.z, reduced.current ? 0 : bank, 10, dt);
      rotation.x = MathUtils.damp(rotation.x, reduced.current ? 0 : pitch, 9, dt);
    }
    syncAnimation(rising ? "Jump" : speed < 0.1 ? "Idle" : sprinting ? "Run" : "Walk");
  });

  useFrame((_, delta) => {
    const avatar = body.current;
    if (!avatar) return;
    const p = avatar.translation();
    // Bounded observable coordinates also support diagnosis without exposing mutable globals.
    const nextAvatarPos = [p.x, p.y, p.z].map((n) => n.toFixed(3)).join(",");
    if (gl.domElement.dataset.avatarPosition !== nextAvatarPos) {
      gl.domElement.dataset.avatarPosition = nextAvatarPos;
    }
    const velocity = avatar.linvel();
    const dt = Math.min(delta, 0.5);
    if (exhaust.current) {
      const speed = Math.hypot(velocity.x, velocity.z, velocity.y * 0.55);
      const power = mode === "orbit" ? Number(Boolean(flight.current)) : Math.min(1, speed / AVATAR.sprintSpeed);
      const scale = exhaust.current.scale;
      scale.z = MathUtils.damp(scale.z, 0.12 + 0.8 * power, 14, dt);
    }
    if (mode !== "third-person") return;

    // Use the same interpolated pose as the rendered ship, even above 60 fps.
    const center = visual.current?.parent?.position ?? p;
    const lead = reduced.current ? 0 : 0.14;
    desired.current.set(velocity.x * lead, 0, velocity.z * lead);
    lookAhead.current.lerp(desired.current, 1 - Math.exp(-7 * dt));
    target.current.copy(center).add(lookAhead.current);
    target.current.y += portrait ? 1.45 : 1.05;

    const { heading, cameraYaw: yaw } = helm.current;
    mapPointer.current?.setAttribute("transform",
      `translate(${center.x * 3} ${center.z * 3}) rotate(${-MathUtils.radToDeg(heading)})`,
    );
    const distance = zoom.current = MathUtils.damp(zoom.current, distRef.current, 12, dt);
    const safe = clearancePitch(center, yaw, distance, pitchRef.current);
    const pitch = cameraPitch.current = MathUtils.damp(
      cameraPitch.current, safe, safe > cameraPitch.current ? 14 : 6, dt,
    );
    const reach = Math.cos(pitch) * distance;
    desired.current.set(
      center.x + Math.sin(yaw) * reach,
      center.y + 0.35 + Math.sin(pitch) * distance,
      center.z + Math.cos(yaw) * reach,
    );
    cameraBlend.current = reduced.current ? 1 : Math.min(1, cameraBlend.current + dt / 0.65);
    camera.position.lerp(desired.current, cameraBlend.current === 1 ? 1 : 1 - Math.exp(-8 * dt));
    camera.lookAt(target.current);
    gl.domElement.dataset.cameraPosition = camera.position
      .toArray()
      .map((n) => n.toFixed(3))
      .join(",");
    gl.domElement.dataset.cameraYaw = yaw.toFixed(3);
    gl.domElement.dataset.shipHeading = heading.toFixed(3);
  });

  return (
    <RigidBody
      ref={body}
      position={SPAWN}
      colliders={false}
      enabledRotations={[false, false, false]}
      gravityScale={0}
      ccd
      friction={0}
      restitution={0}
      collisionGroups={COLLISION_GROUPS.avatar}
      name="visitor-avatar"
    >
      <CapsuleCollider sensor={mode === "orbit"} args={[AVATAR.halfHeight, AVATAR.radius]} />
      <group ref={visual}>
        <Ship exhaust={exhaust} />
      </group>
    </RigidBody>
  );
}
