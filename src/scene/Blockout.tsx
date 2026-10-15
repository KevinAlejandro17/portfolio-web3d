import { RoundedBox } from "@react-three/drei";
import { ZONES, type ZoneId } from "./world";

function ZoneShape({ id, color }: { id: ZoneId; color: string }) {
  const material = <meshStandardMaterial color={color} roughness={0.65} />;
  if (id === "about")
    return (
      <group>
        <RoundedBox
          args={[1.7, 3, 1.5]}
          position={[0, 1.55, 0]}
          radius={0.08}
          castShadow
          receiveShadow
        >
          {material}
        </RoundedBox>
        <mesh position={[0, 1.7, 0.76]}>
          <boxGeometry args={[0.8, 1.3, 0.04]} />
          <meshStandardMaterial color="#e7ebd6" />
        </mesh>
      </group>
    );
  if (id === "projects")
    return (
      <group>
        <RoundedBox
          args={[1.4, 2.4, 1.4]}
          position={[-0.6, 1.25, -0.25]}
          radius={0.06}
          castShadow
          receiveShadow
        >
          {material}
        </RoundedBox>
        <RoundedBox
          args={[1.2, 1.5, 1.2]}
          position={[0.9, 0.8, 0.65]}
          radius={0.06}
          castShadow
          receiveShadow
        >
          {material}
        </RoundedBox>
        <mesh position={[-0.6, 1.35, 0.46]}>
          <boxGeometry args={[0.85, 0.6, 0.03]} />
          <meshStandardMaterial color="#dae7ed" />
        </mesh>
      </group>
    );
  if (id === "skills")
    return (
      <group rotation={[0, -Math.PI / 6, 0]}>
        <mesh position={[0, 1.35, 0]} castShadow receiveShadow>
          <torusGeometry args={[1, 0.25, 16, 48]} />
          {material}
        </mesh>
        <mesh position={[0, 0.17, 0]} castShadow>
          <boxGeometry args={[1.8, 0.25, 0.7]} />
          {material}
        </mesh>
      </group>
    );
  return (
    <group>
      <RoundedBox
        args={[2, 1.25, 1.2]}
        position={[0, 0.68, 0]}
        radius={0.06}
        castShadow
        receiveShadow
      >
        {material}
      </RoundedBox>
      <mesh position={[0, 0.75, 0.61]} rotation={[0, 0, Math.PI / 4]}>
        <boxGeometry args={[0.6, 0.6, 0.02]} />
        <meshStandardMaterial color="#fbdf9e" />
      </mesh>
    </group>
  );
}

/** Replace ZoneShape with final assets while preserving coordinates and labels. */
export default function Blockout() {
  return (
    <group name="portfolio-blockout">
      {ZONES.map((zone) => (
        <group key={zone.id} name={`zone-${zone.id}`} position={zone.position}>
          <RoundedBox
            args={[3.6, 0.16, 3.4]}
            radius={0.12}
            position={[0, -0.02, 0]}
            receiveShadow
          >
            <meshStandardMaterial color="#f6f0df" roughness={0.95} />
          </RoundedBox>
          <ZoneShape id={zone.id} color={zone.color} />
        </group>
      ))}
    </group>
  );
}
