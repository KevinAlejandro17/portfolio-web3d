import { BOUNDARIES } from "./physics";
import { useMemo, useRef } from "react";
import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import {
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  Group,
  InstancedMesh,
  MeshStandardMaterial,
  Object3D,
  RingGeometry,
} from "three";
import { ZONES } from "./world";

// Shared, module-level geometry keeps the decorative props cheap.
const trunk = new CylinderGeometry(0.06, 0.09, 0.5, 6);
const foliage = new ConeGeometry(0.5, 1.1, 7);
const rock = new DodecahedronGeometry(0.3, 0);
const trunkMaterial = new MeshStandardMaterial({
  color: "#8a6f55",
  roughness: 1,
});
const rockMaterial = new MeshStandardMaterial({
  color: "#cfc6b0",
  roughness: 0.95,
  flatShading: true,
});
const leafMaterials = ["#7f9a7d", "#6a8c72", "#93ad8a"].map(
  (color) =>
    new MeshStandardMaterial({ color, roughness: 0.9, flatShading: true }),
);

// [x, z, scale] — kept to the rim so stops and walkways stay clear.
const TREES: [number, number, number][] = [
  [-6.2, -4.9, 1.1],
  [-5.4, -5.35, 0.8],
  [-6.35, -3.1, 0.85],
  [-6.3, 1.2, 0.9],
  [-6.15, 3.7, 1.05],
  [-5.5, 5.2, 0.75],
  [6.1, -5.0, 1.0],
  [6.35, -3.3, 0.8],
  [6.3, 1.4, 0.95],
  [6.1, 4.1, 1.1],
  [5.1, 5.35, 0.75],
  [-2.9, -5.4, 0.7],
  [2.4, -5.4, 0.85],
  [-2.6, 5.4, 0.7],
];
const ROCKS: [number, number, number][] = [
  [-4.6, -5.4, 0.7],
  [4.0, -5.5, 0.6],
  [-6.4, -0.6, 0.55],
  [6.45, -0.9, 0.7],
  [-4.3, 5.5, 0.6],
  [3.6, 5.5, 0.8],
];

function Tree({ x, z, s, i }: { x: number; z: number; s: number; i: number }) {
  return (
    <group position={[x, -0.1, z]} scale={s} rotation={[0, i * 1.7, 0]}>
      <mesh geometry={trunk} material={trunkMaterial} position={[0, 0.25, 0]} castShadow />
      <mesh
        geometry={foliage}
        material={leafMaterials[i % 3]}
        position={[0, 0.9, 0]}
        castShadow
        receiveShadow
      />
      <mesh
        geometry={foliage}
        material={leafMaterials[(i + 1) % 3]}
        position={[0, 1.35, 0]}
        scale={0.72}
        castShadow
      />
    </group>
  );
}

/** Paired paver tiles along the four walkways; one instanced draw call. */
function Walkways() {
  const tiles = useMemo(() => {
    const result: { x: number; z: number; r: number }[] = [];
    const lay = (axis: "x" | "z", sign: number, length: number) => {
      for (let d = 1.75, n = 0; d < length; d += 0.62, n++) {
        for (const side of [-0.24, 0.24]) {
          const along = sign * d;
          const across = side + (n % 2 ? 0.06 : -0.06);
          result.push({
            x: axis === "x" ? along : across,
            z: axis === "x" ? across : along,
            r: ((n * 37 + side * 50) % 11) * 0.02,
          });
        }
      }
    };
    lay("x", 1, 6.5);
    lay("x", -1, 6.5);
    lay("z", 1, 5.7);
    lay("z", -1, 5.5);
    return result;
  }, []);
  const ref = (mesh: InstancedMesh | null) => {
    if (!mesh) return;
    const dummy = new Object3D();
    tiles.forEach((tile, index) => {
      dummy.position.set(tile.x, -0.08, tile.z);
      dummy.rotation.set(0, tile.r, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, tiles.length]} receiveShadow>
      <boxGeometry args={[0.4, 0.05, 0.4]} />
      <meshStandardMaterial color="#f7f1df" roughness={0.9} />
    </instancedMesh>
  );
}

/** Central plaza: a compass of zone colours around a softly pulsing beacon. */
function Plaza() {
  const beacon = useRef<Group>(null);
  const arcs = useMemo(
    () =>
      ZONES.map((zone) => {
        const angle = Math.atan2(-zone.position[2], zone.position[0]);
        return {
          zone,
          geometry: new RingGeometry(1.08, 1.24, 32, 1, angle - 0.62, 1.24),
        };
      }),
    [],
  );
  useFrame(({ clock }) => {
    if (!beacon.current) return;
    const t = clock.elapsedTime;
    beacon.current.position.y = 1.05 + Math.sin(t * 1.4) * 0.07;
    beacon.current.rotation.y = t * 0.6;
  });
  return (
    <group name="plaza">
      <mesh position={[0, -0.05, 0]} receiveShadow>
        <cylinderGeometry args={[1.42, 1.5, 0.12, 48]} />
        <meshStandardMaterial color="#efe8d4" roughness={0.85} />
      </mesh>
      {arcs.map(({ zone, geometry }) => (
        <mesh
          key={zone.id}
          geometry={geometry}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.016, 0]}
        >
          <meshStandardMaterial
            color={zone.color}
            emissive={zone.color}
            emissiveIntensity={0.25}
            roughness={0.6}
          />
        </mesh>
      ))}
      <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.62, 0.7, 0.14, 40]} />
        <meshStandardMaterial color="#7f9a7d" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.3, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.11, 0.42, 12]} />
        <meshStandardMaterial color="#193b36" roughness={0.5} metalness={0.3} />
      </mesh>
      <group ref={beacon} position={[0, 1.05, 0]}>
        <mesh castShadow>
          <octahedronGeometry args={[0.2, 0]} />
          <meshStandardMaterial
            color="#f2c99a"
            emissive="#e7a978"
            emissiveIntensity={0.9}
            roughness={0.35}
            flatShading
          />
        </mesh>
      </group>
    </group>
  );
}

/** Entrance gate on the south walkway: where the guided route begins. */
function Gate() {
  return (
    <group name="gate" position={[0, -0.1, 5.4]} scale={0.8}>
      {[-0.75, 0.75].map((x) => (
        <mesh key={x} position={[x, 0.65, 0]} castShadow>
          <boxGeometry args={[0.13, 1.3, 0.13]} />
          <meshStandardMaterial color="#193b36" roughness={0.6} />
        </mesh>
      ))}
      <mesh position={[0, 1.36, 0]} castShadow>
        <boxGeometry args={[1.9, 0.12, 0.2]} />
        <meshStandardMaterial color="#b36e58" roughness={0.6} />
      </mesh>
      <mesh position={[0, 1.18, 0]}>
        <boxGeometry args={[1.5, 0.06, 0.1]} />
        <meshStandardMaterial color="#193b36" roughness={0.6} />
      </mesh>
    </group>
  );
}

/** A floating island: grass slab, earth strata and a faceted rocky keel. */
export default function Ground() {
  return (
    <group name="ground">
      {BOUNDARIES.map((wall) => (
        <mesh
          key={wall.id}
          position={[wall.position[0], -0.02, wall.position[2]]}
          receiveShadow
        >
          <boxGeometry args={[wall.half[0] * 2, 0.16, wall.half[2] * 2]} />
          <meshStandardMaterial color="#7f9a7d" />
        </mesh>
      ))}
      <RoundedBox
        args={[14, 0.6, 12]}
        radius={0.4}
        smoothness={4}
        position={[0, -0.4, 0]}
        receiveShadow
      >
        <meshStandardMaterial color="#dfe2ca" roughness={0.95} />
      </RoundedBox>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.095, 0]} receiveShadow>
        <planeGeometry args={[13.1, 11.1]} />
        <meshStandardMaterial color="#e6e6cf" roughness={1} />
      </mesh>
      <RoundedBox
        args={[13.5, 0.8, 11.5]}
        radius={0.38}
        smoothness={3}
        position={[0, -1.0, 0]}
      >
        <meshStandardMaterial color="#cdb995" roughness={1} />
      </RoundedBox>
      <RoundedBox
        args={[12.6, 0.6, 10.6]}
        radius={0.3}
        smoothness={2}
        position={[0, -1.6, 0]}
      >
        <meshStandardMaterial color="#b49c78" roughness={1} />
      </RoundedBox>
      <mesh
        position={[0, -3.35, 0]}
        rotation={[Math.PI, Math.PI / 4, 0]}
        scale={[1, 1, 0.84]}
      >
        <coneGeometry args={[8.6, 3.0, 4, 1]} />
        <meshStandardMaterial color="#9f8865" roughness={1} flatShading />
      </mesh>
      <mesh position={[1.4, -4.6, -0.8]} rotation={[Math.PI, 0.3, 0]}>
        <coneGeometry args={[2.2, 2.2, 5, 1]} />
        <meshStandardMaterial color="#8e7859" roughness={1} flatShading />
      </mesh>
      <Walkways />
      <Plaza />
      <Gate />
      {TREES.map(([x, z, s], i) => (
        <Tree key={i} x={x} z={z} s={s} i={i} />
      ))}
      {ROCKS.map(([x, z, s], i) => (
        <mesh
          key={i}
          geometry={rock}
          material={rockMaterial}
          position={[x, -0.05, z]}
          scale={[s, s * 0.7, s]}
          rotation={[0, i * 1.3, 0]}
          castShadow
          receiveShadow
        />
      ))}
    </group>
  );
}
