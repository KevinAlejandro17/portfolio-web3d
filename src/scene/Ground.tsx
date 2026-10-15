/** The blockout's local ground plane; replace independently from the world. */
export default function Ground() {
  return <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.15, 0]} receiveShadow>
    <planeGeometry args={[14, 12]} />
    <meshStandardMaterial color="#eee9da" roughness={0.9} />
  </mesh>
}
