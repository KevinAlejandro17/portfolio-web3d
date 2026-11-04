import { BOUNDARIES } from "./physics";
import { RoundedBox } from "@react-three/drei";

/** A local island and intersecting paths organize the four replaceable zones. */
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
        smoothness={3}
        position={[0, -0.4, 0]}
        receiveShadow
      >
        <meshStandardMaterial color="#d8d6c3" roughness={0.95} />
      </RoundedBox>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.085, 0]}
        receiveShadow
      >
        <planeGeometry args={[12.9, 10.9]} />
        <meshStandardMaterial color="#e7e5d3" roughness={1} />
      </mesh>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.07, 0]}
        receiveShadow
      >
        <planeGeometry args={[1.1, 10.9]} />
        <meshStandardMaterial color="#faf5e5" roughness={1} />
      </mesh>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.06, 0]}
        receiveShadow
      >
        <planeGeometry args={[12.9, 1.1]} />
        <meshStandardMaterial color="#faf5e5" roughness={1} />
      </mesh>
      <mesh position={[0, 0, 0]} receiveShadow>
        <cylinderGeometry args={[0.9, 0.95, 0.15, 40]} />
        <meshStandardMaterial color="#7f9a7d" />
      </mesh>
      <mesh position={[0, 0.1, 0]}>
        <cylinderGeometry args={[0.45, 0.45, 0.08, 32]} />
        <meshStandardMaterial color="#f7f0da" />
      </mesh>
    </group>
  );
}
