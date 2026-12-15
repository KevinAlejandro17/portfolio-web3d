import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import {
  BallCollider,
  CuboidCollider,
  CylinderCollider,
  Physics,
  RigidBody,
  type RapierRigidBody,
} from "@react-three/rapier";
import { Quaternion, Vector3 } from "three";
import AvatarController from "./AvatarController";
import { FLIGHT_STEP } from "./flight";
import {
  BOUNDARIES,
  COLLISION_GROUPS,
  FLOOR,
  GRAVITY,
  KINEMATIC_PLATFORM,
  OBSTACLES,
  PLAZA_COLLIDER,
  PLAZA_DAIS_SURFACE,
  PLAZA_PROPS,
  ZONE_SENSORS,
  type DynamicPlazaProp,
} from "./physics";
import { usePortfolioStore } from "./store";
import { setCanvasCursor } from "./useInteraction";
import { prefersReducedMotion } from "./world";

const UP_AXIS = new Vector3(0, 1, 0);

function DynamicPlazaOrb({
  prop,
  resetVersion,
  onImpulse,
  onPositionReport,
}: {
  prop: DynamicPlazaProp;
  resetVersion: number;
  onImpulse: (id: string) => void;
  onPositionReport: (id: string, x: number, y: number, z: number) => void;
}) {
  const body = useRef<RapierRigidBody>(null);
  const { camera, gl } = useThree();
  const dir = useMemo(() => new Vector3(), []);

  useEffect(() => {
    const canvas = gl.domElement;
    return () => setCanvasCursor(canvas, `orb-${prop.id}`, false);
  }, [gl, prop.id]);

  useEffect(() => {
    const rb = body.current;
    if (!rb) return;
    rb.setTranslation(
      { x: prop.position[0], y: prop.position[1], z: prop.position[2] },
      true,
    );
    rb.setLinvel({ x: 0, y: 0, z: 0 }, true);
    rb.setAngvel({ x: 0, y: 0, z: 0 }, true);
  }, [prop.position, resetVersion]);

  useFrame(() => {
    const rb = body.current;
    if (!rb) return;
    const t = rb.translation();
    if (t.y < -2) {
      rb.setTranslation(
        { x: prop.position[0], y: prop.position[1], z: prop.position[2] },
        true,
      );
      rb.setLinvel({ x: 0, y: 0, z: 0 }, true);
      rb.setAngvel({ x: 0, y: 0, z: 0 }, true);
    }
    onPositionReport(prop.id, t.x, t.y, t.z);
  });

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    if (event.delta > 6) return;
    event.stopPropagation();
    const rb = body.current;
    if (!rb) return;
    const t = rb.translation();
    dir.set(t.x - camera.position.x, 0, t.z - camera.position.z);
    if (dir.lengthSq() < 1e-4) dir.set(0, 0, -1);
    dir.normalize();
    const mass = rb.mass();
    rb.applyImpulse(
      { x: dir.x * mass * 4.8, y: mass * 4.2, z: dir.z * mass * 4.8 },
      true,
    );
    rb.applyTorqueImpulse(
      {
        x: -dir.z * mass * 0.45,
        y: mass * 0.28,
        z: dir.x * mass * 0.45,
      },
      true,
    );
    onImpulse(prop.id);
  };

  return (
    <RigidBody
      ref={body}
      name={`dynamic-${prop.id}`}
      type="dynamic"
      position={prop.position}
      colliders={false}
      restitution={0.58}
      friction={0.42}
      linearDamping={0.45}
      angularDamping={0.45}
      collisionGroups={COLLISION_GROUPS.dynamicProp}
      onCollisionEnter={({ other }) => {
        if (other.rigidBodyObject?.name !== "visitor-avatar") return;
        const rb = body.current;
        if (!rb) return;
        const t = rb.translation();
        const op = other.rigidBody?.translation();
        dir.set(t.x - (op?.x ?? 0), 0, t.z - (op?.z ?? 0));
        if (dir.lengthSq() < 1e-4) dir.set(0, 0, -1);
        dir.normalize();
        const mass = rb.mass();
        rb.applyImpulse(
          { x: dir.x * mass * 3.2, y: mass * 1.8, z: dir.z * mass * 3.2 },
          true,
        );
        rb.applyTorqueImpulse(
          {
            x: -dir.z * mass * 0.35,
            y: mass * 0.2,
            z: dir.x * mass * 0.35,
          },
          true,
        );
        onImpulse(prop.id);
      }}
    >
      <BallCollider args={[prop.radius]} />
      <group
        onClick={handleClick}
        onPointerOver={(event) => {
          event.stopPropagation();
          setCanvasCursor(gl.domElement, `orb-${prop.id}`, true);
        }}
        onPointerOut={() => {
          setCanvasCursor(gl.domElement, `orb-${prop.id}`, false);
        }}
      >
        <mesh castShadow receiveShadow>
          {prop.shape === "poly" ? (
            <dodecahedronGeometry args={[prop.radius, 0]} />
          ) : (
            <sphereGeometry args={[prop.radius, 16, 12]} />
          )}
          <meshStandardMaterial
            color={prop.color}
            roughness={0.42}
            metalness={0.18}
            flatShading={prop.shape === "poly"}
          />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0.35, 0]} castShadow>
          <torusGeometry args={[prop.radius * 1.03, 0.024, 8, 20]} />
          <meshStandardMaterial
            color={prop.accentColor}
            roughness={0.36}
            metalness={0.45}
          />
        </mesh>
      </group>
    </RigidBody>
  );
}

function KinematicCompassPlatform() {
  const body = useRef<RapierRigidBody>(null);
  const quat = useMemo(() => new Quaternion(), []);
  const { gl } = useThree();

  useFrame(({ clock }) => {
    const rb = body.current;
    if (!rb) return;
    const reduced = prefersReducedMotion();
    const t = clock.elapsedTime;
    const y = reduced
      ? KINEMATIC_PLATFORM.basePosition[1]
      : KINEMATIC_PLATFORM.basePosition[1] +
        Math.sin(t * KINEMATIC_PLATFORM.speed) * KINEMATIC_PLATFORM.amplitudeY;
    rb.setNextKinematicTranslation({
      x: KINEMATIC_PLATFORM.basePosition[0],
      y,
      z: KINEMATIC_PLATFORM.basePosition[2],
    });
    if (reduced) {
      quat.identity();
    } else {
      quat.setFromAxisAngle(UP_AXIS, t * KINEMATIC_PLATFORM.spinSpeed);
    }
    rb.setNextKinematicRotation({
      x: quat.x,
      y: quat.y,
      z: quat.z,
      w: quat.w,
    });
    const nextY = y.toFixed(2);
    if (gl.domElement.dataset.kinematicY !== nextY) {
      gl.domElement.dataset.kinematicY = nextY;
    }
  });

  return (
    <RigidBody
      ref={body}
      type="kinematicPosition"
      name={KINEMATIC_PLATFORM.id}
      position={KINEMATIC_PLATFORM.basePosition}
      colliders={false}
      collisionGroups={COLLISION_GROUPS.world}
    >
      <CylinderCollider
        args={[KINEMATIC_PLATFORM.halfHeight, KINEMATIC_PLATFORM.radius]}
      />
      <group>
        <mesh receiveShadow castShadow>
          <cylinderGeometry
            args={[
              KINEMATIC_PLATFORM.radius,
              KINEMATIC_PLATFORM.radius + 0.06,
              KINEMATIC_PLATFORM.halfHeight * 2,
              32,
            ]}
          />
          <meshStandardMaterial color="#f5efe1" roughness={0.82} />
        </mesh>
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, KINEMATIC_PLATFORM.halfHeight + 0.004, 0]}
        >
          <ringGeometry
            args={[
              KINEMATIC_PLATFORM.radius * 0.72,
              KINEMATIC_PLATFORM.radius * 0.88,
              32,
            ]}
          />
          <meshStandardMaterial color="#193b36" roughness={0.62} />
        </mesh>
        <mesh position={[0, KINEMATIC_PLATFORM.halfHeight + 0.012, 0]}>
          <boxGeometry args={[0.14, 0.018, KINEMATIC_PLATFORM.radius * 1.1]} />
          <meshStandardMaterial
            color="#d9ba71"
            roughness={0.38}
            metalness={0.45}
          />
        </mesh>
        <mesh position={[0, KINEMATIC_PLATFORM.halfHeight + 0.012, 0]}>
          <boxGeometry args={[KINEMATIC_PLATFORM.radius * 1.1, 0.018, 0.14]} />
          <meshStandardMaterial
            color="#d9ba71"
            roughness={0.38}
            metalness={0.45}
          />
        </mesh>
      </group>
    </RigidBody>
  );
}

export default function PhysicsWorld({ mapPointer }: { mapPointer: React.RefObject<SVGGElement | null> }) {
  const resetVersion = usePortfolioStore((s) => s.resetVersion);
  const debugPhysics = usePortfolioStore((s) => s.debugPhysics);
  const debugMode = usePortfolioStore((s) => s.debugMode);
  const enterSensorZone = usePortfolioStore((s) => s.enterSensorZone);
  const exitSensorZone = usePortfolioStore((s) => s.exitSensorZone);

  const debug = debugPhysics || debugMode;
  const { gl } = useThree();
  const impulseCount = useRef(0);
  const orbPositions = useRef<Record<string, string>>({});

  useEffect(() => {
    gl.domElement.dataset.physicsDebug = String(debug);
    if (!gl.domElement.dataset.dynamicImpulses) {
      gl.domElement.dataset.dynamicImpulses = "0";
    }
  }, [gl, debug]);

  const handleImpulse = (id: string) => {
    impulseCount.current += 1;
    gl.domElement.dataset.dynamicImpulses = String(impulseCount.current);
    gl.domElement.dataset.lastDynamicId = id;
  };

  const handleOrbPos = (id: string, x: number, y: number, z: number) => {
    const encoded = `${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)}`;
    if (orbPositions.current[id] === encoded) return;
    orbPositions.current[id] = encoded;
    gl.domElement.dataset.plazaOrbPositions = PLAZA_PROPS.map(
      (p) => `${p.id}:${orbPositions.current[p.id] ?? p.position.join(",")}`,
    ).join("|");
  };

  return (
    <Physics gravity={GRAVITY} timeStep={FLIGHT_STEP} updatePriority={-1} debug={debug}>
      {/* Fixed visible terrain, plaza & pavilion colliders */}
      <RigidBody
        type="fixed"
        colliders={false}
        collisionGroups={COLLISION_GROUPS.world}
      >
        <CuboidCollider position={[...FLOOR.position]} args={[...FLOOR.half]} />
        {OBSTACLES.map((obstacle) => (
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
        <CylinderCollider
          args={[...PLAZA_DAIS_SURFACE.args]}
          position={[...PLAZA_DAIS_SURFACE.position]}
          collisionGroups={COLLISION_GROUPS.plazaDais}
        />
      </RigidBody>

      {/* Invisible outer island boundary walls (excluded from camera raycasts) */}
      <RigidBody
        type="fixed"
        colliders={false}
        name="island-boundary"
        userData={{ isBoundary: true }}
        collisionGroups={COLLISION_GROUPS.world}
      >
        {BOUNDARIES.map((wall) => (
          <CuboidCollider
            key={wall.id}
            position={wall.position}
            args={wall.half}
          />
        ))}
      </RigidBody>

      {/* Zone proximity sensors (non-blocking trigger volumes around each pavilion) */}
      {ZONE_SENSORS.map((sensor) => (
        <RigidBody
          key={sensor.zoneId}
          type="fixed"
          colliders={false}
          name={sensor.name}
        >
          <CuboidCollider
            sensor
            position={sensor.position}
            args={sensor.half}
            onIntersectionEnter={({ other }) => {
              if (other.rigidBodyObject?.name === "visitor-avatar") {
                enterSensorZone(sensor.zoneId);
              }
            }}
            onIntersectionExit={({ other }) => {
              if (other.rigidBodyObject?.name === "visitor-avatar") {
                exitSensorZone(sensor.zoneId);
              }
            }}
          />
        </RigidBody>
      ))}

      {/* Interactive dynamic cartographic spheres / polyhedra in the central plaza */}
      {PLAZA_PROPS.map((prop) => (
        <DynamicPlazaOrb
          key={prop.id}
          prop={prop}
          resetVersion={resetVersion}
          onImpulse={handleImpulse}
          onPositionReport={handleOrbPos}
        />
      ))}

      {/* Rotating compass on the launch platform */}
      <KinematicCompassPlatform />

      <AvatarController mapPointer={mapPointer} />
    </Physics>
  );
}
