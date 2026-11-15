import { Sky } from "@react-three/drei";
import { LIGHTING_PRESETS, type LightingPreset } from "./lighting";

export default function SceneEnvironment({
  preset = "daylight",
}: {
  preset?: LightingPreset;
}) {
  const light = LIGHTING_PRESETS[preset];
  return (
    <>
      <color attach="background" args={[light.sky]} />
      <Sky
        distance={4500}
        sunPosition={light.sunPosition}
        turbidity={4}
        rayleigh={0.35}
        mieCoefficient={0.004}
      />
      <fog attach="fog" args={[light.sky, 45, 100]} />
      <ambientLight intensity={light.ambient} />
      <hemisphereLight args={["#f8f4e8", "#9bad91", light.hemisphere]} />
      <directionalLight
        position={light.sunPosition}
        intensity={light.sun}
        castShadow
        shadow-mapSize={[light.shadowSize, light.shadowSize]}
        shadow-camera-left={-light.shadowExtent}
        shadow-camera-right={light.shadowExtent}
        shadow-camera-top={light.shadowExtent}
        shadow-camera-bottom={-light.shadowExtent}
        shadow-camera-near={0.5}
        shadow-camera-far={40}
        shadow-normalBias={0.04}
      />
      <pointLight
        position={[-3.3, 3, -2.5]}
        color="#b8e3c8"
        intensity={light.accents}
        distance={9}
        decay={2}
      />
      <pointLight
        position={[3.1, 3, -2.5]}
        color="#bacded"
        intensity={light.accents}
        distance={9}
        decay={2}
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
