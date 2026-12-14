import { Suspense, useMemo, useRef } from "react";
import { Center, Float, RoundedBox, Text3D } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import {
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  RingGeometry,
} from "three";
import { FONT_3D_URL } from "./assets";
import { BOUNDARIES } from "./physics";
import { ZONES, prefersReducedMotion } from "./world";

const NOOP_RAYCAST = () => {};
const skipRaycast = (group: Object3D | null) => {
  group?.traverse((child) => {
    if (child instanceof Mesh) child.raycast = NOOP_RAYCAST;
  });
};

// Shared, module-level geometry keeps the decorative props cheap.
const trunk = new CylinderGeometry(0.08, 0.12, 0.7, 6);
const foliage = new ConeGeometry(0.65, 1.45, 7);
const rock = new DodecahedronGeometry(0.36, 0);
const trunkMaterial = new MeshStandardMaterial({ color: "#8a6f55", roughness: 1 });
const rockMaterial = new MeshStandardMaterial({
  color: "#cfc6b0",
  roughness: 0.95,
  flatShading: true,
});
const leafMaterials = ["#7f9a7d", "#6a8c72", "#93ad8a"].map(
  (color) =>
    new MeshStandardMaterial({ color, roughness: 0.9, flatShading: true }),
);

// [x, z, scale] — kept along the outer rim of the 30 × 26 island so platforms, sightlines and walkways stay clear.
const TREES: [number, number, number][] = [
  [-12.8, -10.5, 1.35],
  [-11.6, -10.9, 1.0],
  [-12.9, -7.2, 1.15],
  [-12.9, -2.1, 1.05],
  [-12.8, 2.3, 1.1],
  [-12.7, 8.6, 1.2],
  [-11.4, 10.7, 0.95],
  [12.7, -10.5, 1.25],
  [11.4, -10.9, 0.95],
  [12.9, -6.8, 1.1],
  [12.9, -1.6, 1.0],
  [12.8, 2.2, 1.05],
  [12.6, 9.2, 1.15],
  [-5.6, -10.8, 1.1],
  [-2.8, -11.0, 0.9],
  [2.7, -11.0, 0.95],
  [5.4, -10.8, 1.15],
  [-4.8, 10.8, 0.85],
  [4.8, 10.8, 0.85],
];
const ROCKS: [number, number, number][] = [
  [-9.8, -10.8, 0.9],
  [9.6, -10.8, 0.85],
  [-12.8, 0.2, 0.8],
  [12.8, 0.4, 0.85],
  [-9.5, 10.8, 0.85],
  [9.5, 10.8, 0.9],
  [-3.8, -10.6, 0.7],
  [3.9, -10.6, 0.75],
];

function TreesAndRocks() {
  const trunkRef = (mesh: InstancedMesh | null) => {
    if (!mesh) return;
    const dummy = new Object3D();
    TREES.forEach(([x, z, s], i) => {
      dummy.position.set(x, -0.1 + 0.35 * s, z);
      dummy.rotation.set(0, i * 1.7, 0);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  const lowLeafRefs = [0, 1, 2].map((groupIdx) => (mesh: InstancedMesh | null) => {
    if (!mesh) return;
    const dummy = new Object3D();
    let idx = 0;
    TREES.forEach(([x, z, s], i) => {
      if (i % 3 !== groupIdx) return;
      dummy.position.set(x, -0.1 + 1.25 * s, z);
      dummy.rotation.set(0, i * 1.7, 0);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx++, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
  const topLeafRefs = [0, 1, 2].map((groupIdx) => (mesh: InstancedMesh | null) => {
    if (!mesh) return;
    const dummy = new Object3D();
    let idx = 0;
    TREES.forEach(([x, z, s], i) => {
      if ((i + 1) % 3 !== groupIdx) return;
      dummy.position.set(x, -0.1 + 1.9 * s, z);
      dummy.rotation.set(0, i * 1.7, 0);
      dummy.scale.setScalar(s * 0.72);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx++, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
  const rockRef = (mesh: InstancedMesh | null) => {
    if (!mesh) return;
    const dummy = new Object3D();
    ROCKS.forEach(([x, z, s], i) => {
      dummy.position.set(x, -0.04, z);
      dummy.rotation.set(0, i * 1.3, 0);
      dummy.scale.set(s, s * 0.72, s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  const lowCounts = [0, 1, 2].map((g) => TREES.filter((_, i) => i % 3 === g).length);
  const topCounts = [0, 1, 2].map((g) => TREES.filter((_, i) => (i + 1) % 3 === g).length);

  return (
    <>
      <instancedMesh ref={trunkRef} args={[trunk, trunkMaterial, TREES.length]} castShadow />
      {[0, 1, 2].map((g) => (
        <instancedMesh
          key={`low-${g}`}
          ref={lowLeafRefs[g]}
          args={[foliage, leafMaterials[g], lowCounts[g]]}
          castShadow
          receiveShadow
        />
      ))}
      {[0, 1, 2].map((g) => (
        <instancedMesh
          key={`top-${g}`}
          ref={topLeafRefs[g]}
          args={[foliage, leafMaterials[g], topCounts[g]]}
        />
      ))}
      <instancedMesh ref={rockRef} args={[rock, rockMaterial, ROCKS.length]} castShadow receiveShadow />
    </>
  );
}

/** Wide cobblestone avenues linking the central plaza with all 4 sections and the south gate. */
function Walkways() {
  const tiles = useMemo(() => {
    const result: { x: number; z: number; r: number }[] = [];
    // Diagonal avenues from plaza perimeter (r = 4.2) toward each corner pavilion.
    ZONES.forEach((zone, zIndex) => {
      const len = Math.hypot(zone.position[0], zone.position[2]);
      const ux = zone.position[0] / len;
      const uz = zone.position[2] / len;
      const px = -uz;
      const pz = ux;
      for (let d = 4.25, n = 0; d <= 7.25; d += 0.62, n++) {
        for (const side of [-0.54, 0, 0.54]) {
          const jitter = (n % 2 ? 0.05 : -0.05) + (side === 0 ? 0.02 : 0);
          const lateral = side + jitter;
          result.push({
            x: ux * d + px * lateral,
            z: uz * d + pz * lateral,
            r: Math.atan2(ux, uz) + ((n * 19 + zIndex * 7) % 9) * 0.025,
          });
        }
      }
    });
    // South avenue from plaza (z = 4.25) straight to the entrance gate (z = 11.1).
    for (let z = 4.25, n = 0; z <= 11.05; z += 0.6, n++) {
      for (const side of [-0.56, 0, 0.56]) {
        result.push({
          x: side + (n % 2 ? 0.04 : -0.04),
          z,
          r: ((n * 23 + side * 30) % 11) * 0.02,
        });
      }
    }
    return result;
  }, []);

  const ref = (mesh: InstancedMesh | null) => {
    if (!mesh) return;
    const dummy = new Object3D();
    tiles.forEach((tile, index) => {
      dummy.position.set(tile.x, -0.055, tile.z);
      dummy.rotation.set(0, tile.r, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, tiles.length]} receiveShadow>
      <boxGeometry args={[0.5, 0.08, 0.5]} />
      <meshStandardMaterial color="#f6efe0" roughness={0.88} />
    </instancedMesh>
  );
}

/** Curved stone bench seated along the plaza rim facing the central monument. */
function CurvedBench({ x, z }: { x: number; z: number }) {
  const rotationY = Math.atan2(-x, -z);
  const segments = [-0.46, 0, 0.46];
  return (
    <group position={[x, 0.02, z]} rotation={[0, rotationY, 0]}>
      {[-0.5, 0.5].map((lx) => (
        <mesh key={lx} position={[lx, 0.2, 0.05]} castShadow>
          <boxGeometry args={[0.18, 0.36, 0.38]} />
          <meshStandardMaterial color="#193b36" roughness={0.75} />
        </mesh>
      ))}
      {segments.map((s, i) => (
        <group
          key={i}
          position={[s * 1.25, 0.4, Math.abs(s) * 0.16]}
          rotation={[0, -s * 0.36, 0]}
        >
          <mesh>
            <boxGeometry args={[0.52, 0.14, 0.46]} />
            <meshStandardMaterial color="#f4ecda" roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.18, -0.18]}>
            <boxGeometry args={[0.52, 0.24, 0.08]} />
            <meshStandardMaterial color="#193b36" roughness={0.7} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Botanical garden lantern post framing the plaza perimeter. */
function GardenLantern({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0.02, z]}>
      <mesh position={[0, 0.1, 0]}>
        <cylinderGeometry args={[0.18, 0.24, 0.2, 8]} />
        <meshStandardMaterial color="#cfc4ac" roughness={0.88} />
      </mesh>
      <mesh position={[0, 0.92, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.075, 1.5, 8]} />
        <meshStandardMaterial color="#193b36" roughness={0.55} metalness={0.25} />
      </mesh>
      <mesh position={[0, 1.78, 0]}>
        <cylinderGeometry args={[0.16, 0.14, 0.26, 6]} />
        <meshStandardMaterial
          color="#fdfcf7"
          emissive="#f4d28b"
          emissiveIntensity={0.85}
          roughness={0.35}
        />
      </mesh>
      <mesh position={[0, 1.98, 0]}>
        <coneGeometry args={[0.24, 0.18, 6]} />
        <meshStandardMaterial color="#193b36" roughness={0.5} />
      </mesh>
    </group>
  );
}

const PLAZA_BENCHES: [number, number][] = [
  [-1.55, -3.25],
  [1.55, -3.25],
  [-1.55, 3.25],
  [1.55, 3.25],
];

const PLAZA_LANTERNS: [number, number][] = [
  [-3.95, 0],
  [3.95, 0],
  [-1.25, 3.85],
  [1.25, 3.85],
];

/** Grand central plaza (r = 4.2m): stepped stone terrace, compass arcs, planter (r = 1.6m), tall monument (~3.4m). */
function Plaza() {
  const astrolabe = useRef<Mesh>(null);
  const reducedMotion = prefersReducedMotion();
  const arcs = useMemo(
    () =>
      ZONES.map((zone) => {
        const angle = Math.atan2(-zone.position[2], zone.position[0]);
        return {
          zone,
          geometry: new RingGeometry(2.1, 2.55, 40, 1, angle - 0.52, 1.04),
        };
      }),
    [],
  );

  useFrame(({ clock }) => {
    if (astrolabe.current && !reducedMotion) {
      astrolabe.current.rotation.y = clock.elapsedTime * 0.55;
      astrolabe.current.rotation.x = Math.sin(clock.elapsedTime * 0.6) * 0.22;
    }
  });

  return (
    <group name="plaza">
      {/* Outer stepped terrace (radius 4.2m, diameter 8.4m) */}
      <mesh position={[0, -0.03, 0]} receiveShadow>
        <cylinderGeometry args={[4.2, 4.38, 0.14, 64]} />
        <meshStandardMaterial color="#ebe3cd" roughness={0.88} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.042, 0]} receiveShadow>
        <ringGeometry args={[4.02, 4.2, 64]} />
        <meshStandardMaterial color="#c9bea2" roughness={0.9} />
      </mesh>
      {/* Inner upper stone dais */}
      <mesh position={[0, 0.05, 0]} receiveShadow>
        <cylinderGeometry args={[3.2, 3.35, 0.08, 64]} />
        <meshStandardMaterial color="#f5efe1" roughness={0.85} />
      </mesh>
      {/* Cartographic meridian rings */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.093, 0]}>
        <ringGeometry args={[2.8, 2.86, 72]} />
        <meshStandardMaterial color="#465a4f" roughness={0.8} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.093, 0]}>
        <ringGeometry args={[1.78, 1.84, 64]} />
        <meshStandardMaterial color="#9fb0a2" roughness={0.8} />
      </mesh>
      {/* Zone compass arcs */}
      {arcs.map(({ zone, geometry }) => (
        <mesh
          key={zone.id}
          geometry={geometry}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.095, 0]}
        >
          <meshStandardMaterial
            color={zone.color}
            emissive={zone.color}
            emissiveIntensity={0.28}
            roughness={0.55}
          />
        </mesh>
      ))}
      {/* Central planter (r = 1.6m) matching single CylinderCollider args={[0.3, 1.55]} */}
      <mesh position={[0, 0.19, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.6, 1.66, 0.28, 48]} />
        <meshStandardMaterial color="#d9cfba" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.21, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.46, 1.48, 0.3, 48]} />
        <meshStandardMaterial color="#6e9072" roughness={0.82} />
      </mesh>
      {[
        [-1.02, -0.62, 0.24],
        [1.02, -0.62, 0.22],
        [-0.95, 0.68, 0.22],
        [0.95, 0.68, 0.24],
      ].map(([sx, sz, sr], idx) => (
        <mesh key={idx} position={[sx, 0.38, sz]} castShadow>
          <dodecahedronGeometry args={[sr, 0]} />
          <meshStandardMaterial color={idx % 2 ? "#7fa083" : "#90ad8b"} roughness={0.88} flatShading />
        </mesh>
      ))}
      {/* Tall central lighthouse monument (~3.4m) */}
      <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.56, 0.72, 0.36, 8]} />
        <meshStandardMaterial color="#193b36" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.76, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.42, 0.52, 0.22, 8]} />
        <meshStandardMaterial color="#f5efe1" roughness={0.75} />
      </mesh>
      <mesh position={[0, 1.62, 0]} castShadow>
        <cylinderGeometry args={[0.18, 0.32, 1.55, 8]} />
        <meshStandardMaterial color="#193b36" roughness={0.5} metalness={0.28} />
      </mesh>
      {[0.92, 1.65, 2.34].map((y) => (
        <mesh key={y} position={[0, y, 0]} castShadow>
          <cylinderGeometry args={[0.28, 0.28, 0.08, 12]} />
          <meshStandardMaterial color="#d9ba71" roughness={0.4} metalness={0.45} />
        </mesh>
      ))}
      <mesh position={[0, 2.48, 0]} castShadow>
        <cylinderGeometry args={[0.38, 0.24, 0.14, 8]} />
        <meshStandardMaterial color="#193b36" roughness={0.5} metalness={0.25} />
      </mesh>
      {/* Floating crystal inside Drei Float (peak ~3.45m) */}
      <group position={[0, 3.04, 0]}>
        <Float
          enabled={!reducedMotion}
          speed={1.8}
          rotationIntensity={0.45}
          floatIntensity={0.45}
          floatingRange={[-0.08, 0.08]}
        >
          <mesh castShadow>
            <octahedronGeometry args={[0.4, 0]} />
            <meshStandardMaterial
              color="#f4cb96"
              emissive="#e7a978"
              emissiveIntensity={0.95}
              roughness={0.32}
              flatShading
            />
          </mesh>
        </Float>
        <mesh ref={astrolabe} rotation={[Math.PI / 3, 0, 0]}>
          <torusGeometry args={[0.62, 0.032, 10, 36]} />
          <meshStandardMaterial color="#d9ba71" roughness={0.38} metalness={0.55} />
        </mesh>
      </group>
      {/* Carved 3D plaza nameplate */}
      <mesh position={[0, 0.72, 0.62]} castShadow>
        <boxGeometry args={[1.45, 0.38, 0.12]} />
        <meshStandardMaterial color="#193b36" roughness={0.65} />
      </mesh>
      <Suspense fallback={null}>
        <Center position={[0, 0.72, 0.7]}>
          <Text3D
            font={FONT_3D_URL}
            size={0.17}
            height={0.04}
            curveSegments={4}
            bevelEnabled
            bevelThickness={0.01}
            bevelSize={0.008}
            bevelSegments={2}
            raycast={NOOP_RAYCAST}
          >
            ATLAS 3D
            <meshStandardMaterial color="#faf8f1" roughness={0.45} />
          </Text3D>
        </Center>
      </Suspense>
      {PLAZA_BENCHES.map(([bx, bz], i) => (
        <CurvedBench key={i} x={bx} z={bz} />
      ))}
      {PLAZA_LANTERNS.map(([lx, lz], i) => (
        <GardenLantern key={i} x={lx} z={lz} />
      ))}
    </group>
  );
}

/** Entrance gate on the south walkway [0, -0.1, 11.2], tall enough for third-person sightlines underneath. */
function Gate() {
  return (
    <group name="gate" position={[0, -0.1, 11.2]}>
      {[-1.75, 1.75].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.48, 0.4, 0.48]} />
            <meshStandardMaterial color="#d9cfba" roughness={0.85} />
          </mesh>
          <mesh position={[0, 2.15, 0]} castShadow>
            <boxGeometry args={[0.24, 3.9, 0.24]} />
            <meshStandardMaterial color="#193b36" roughness={0.6} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 4.18, 0]} castShadow>
        <boxGeometry args={[4.2, 0.24, 0.36]} />
        <meshStandardMaterial color="#b55e3d" roughness={0.6} />
      </mesh>
      <mesh position={[0, 3.86, 0]}>
        <boxGeometry args={[3.5, 0.1, 0.18]} />
        <meshStandardMaterial color="#193b36" roughness={0.6} />
      </mesh>
      <mesh position={[0, 4.54, 0]} castShadow>
        <boxGeometry args={[3.2, 0.44, 0.22]} />
        <meshStandardMaterial color="#193b36" roughness={0.6} />
      </mesh>
      <Suspense fallback={null}>
        <Center position={[0, 4.54, 0.14]}>
          <Text3D
            font={FONT_3D_URL}
            size={0.22}
            height={0.04}
            curveSegments={4}
            bevelEnabled
            bevelThickness={0.01}
            bevelSize={0.008}
            bevelSegments={2}
            raycast={NOOP_RAYCAST}
          >
            BIENVENIDA
            <meshStandardMaterial color="#faf8f1" roughness={0.45} />
          </Text3D>
        </Center>
      </Suspense>
    </group>
  );
}

/** Expanded floating island (30 × 26): meadow slab, earth strata, rocky keel, grand plaza and avenues. */
export default function Ground() {
  return (
    <group name="ground" ref={skipRaycast}>
      {BOUNDARIES.map((wall) => (
        <mesh
          key={wall.id}
          position={[wall.position[0], -0.02, wall.position[2]]}
          receiveShadow
        >
          <boxGeometry args={[wall.half[0] * 2, 0.18, wall.half[2] * 2]} />
          <meshStandardMaterial color="#678266" roughness={0.92} />
        </mesh>
      ))}
      <RoundedBox
        args={[30, 0.6, 26]}
        radius={0.24}
        smoothness={2}
        bevelSegments={2}
        position={[0, -0.4, 0]}
        receiveShadow
      >
        <meshStandardMaterial color="#d4cab2" roughness={0.95} />
      </RoundedBox>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.095, 0]} receiveShadow>
        <planeGeometry args={[28.4, 24.4]} />
        <meshStandardMaterial color="#a8bc9c" roughness={1} />
      </mesh>
      <RoundedBox
        args={[28.6, 0.85, 24.6]}
        radius={0.32}
        smoothness={2}
        bevelSegments={2}
        position={[0, -1.12, 0]}
      >
        <meshStandardMaterial color="#cdb995" roughness={1} />
      </RoundedBox>
      <RoundedBox
        args={[26.8, 0.7, 22.8]}
        radius={0.28}
        smoothness={2}
        bevelSegments={2}
        position={[0, -1.88, 0]}
      >
        <meshStandardMaterial color="#b49c78" roughness={1} />
      </RoundedBox>
      <mesh
        position={[0, -4.9, 0]}
        rotation={[Math.PI, Math.PI / 4, 0]}
        scale={[1, 1, 0.86]}
      >
        <coneGeometry args={[17.8, 5.4, 4, 1]} />
        <meshStandardMaterial color="#9f8865" roughness={1} flatShading />
      </mesh>
      <mesh position={[3.4, -6.2, -2.2]} rotation={[Math.PI, 0.35, 0]}>
        <coneGeometry args={[4.2, 4.0, 5, 1]} />
        <meshStandardMaterial color="#8e7859" roughness={1} flatShading />
      </mesh>
      <mesh position={[-4.2, -5.8, 2.6]} rotation={[Math.PI, -0.45, 0]}>
        <coneGeometry args={[3.4, 3.2, 5, 1]} />
        <meshStandardMaterial color="#968060" roughness={1} flatShading />
      </mesh>
      <Walkways />
      <Plaza />
      <Gate />
      <TreesAndRocks />
    </group>
  );
}
