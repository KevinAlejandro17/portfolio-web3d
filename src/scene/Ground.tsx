import { BOUNDARIES } from "./physics";
import { Center, RoundedBox, Text3D } from "@react-three/drei";
import helvetikerBold from "three/examples/fonts/helvetiker_bold.typeface.json";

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
      <mesh position={[0, 0.1, 0]} receiveShadow>
        <cylinderGeometry args={[0.45, 0.45, 0.08, 32]} />
        <meshStandardMaterial color="#f7f0da" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.08, 0]}>
        <ringGeometry args={[0.96, 1.04, 48]} />
        <meshStandardMaterial color="#b55e3d" roughness={0.6} />
      </mesh>
      <Center position={[0, 0.17, 0]}>
        <Text3D
          font={helvetikerBold as unknown as string}
          size={0.26}
          height={0.045}
          bevelEnabled
          bevelSize={0.01}
          bevelThickness={0.012}
          rotation={[-Math.PI / 2, 0, 0]}
          castShadow
          receiveShadow
        >
          KA
          <meshStandardMaterial
            color="#193b36"
            metalness={0.22}
            roughness={0.42}
          />
        </Text3D>
      </Center>
    </group>
  );
}
