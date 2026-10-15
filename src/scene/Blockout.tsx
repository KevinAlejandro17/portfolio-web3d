import { ZONES } from './world'

/** Each primitive is a replaceable placeholder for a future portfolio zone. */
export default function Blockout() {
  return <group name="portfolio-blockout">
    {ZONES.map((zone) => <mesh key={zone.id} position={[zone.position[0], 0.8, zone.position[2]]}>
      <boxGeometry args={[2, 1.6, 2]} />
      <meshStandardMaterial color={zone.color} roughness={0.7} />
    </mesh>)}
  </group>
}
