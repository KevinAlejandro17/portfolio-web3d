import { Sky } from "@react-three/drei";

/** Procedural sky and local lights keep the initial world free of remote assets. */
export default function SceneEnvironment() {
  return (
    <>
      <color attach="background" args={["#e0e7dc"]} />
      <Sky
        distance={4500}
        sunPosition={[40, 18, -40]}
        turbidity={4}
        rayleigh={0.35}
        mieCoefficient={0.004}
      />
      <fog attach="fog" args={["#e0e7dc", 45, 100]} />
      <hemisphereLight args={["#f8f4e8", "#9bad91", 2]} />
      <directionalLight
        position={[4, 12, 7]}
        intensity={2.4}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-normalBias={0.04}
      />
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -1.4, 0]}
        receiveShadow
      >
        <planeGeometry args={[160, 160]} />
        <meshStandardMaterial color="#d8e0d0" roughness={1} />
      </mesh>
    </>
  );
}
