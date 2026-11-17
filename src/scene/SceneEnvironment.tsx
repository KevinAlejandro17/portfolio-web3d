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
        turbidity={light.turbidity}
        rayleigh={light.rayleigh}
        mieCoefficient={0.004}
      />
      <fog attach="fog" args={[light.sky, 45, 100]} />
      <ambientLight intensity={light.ambient} />
      <hemisphereLight
        args={[light.hemisphereSky, light.hemisphereGround, light.hemisphere]}
      />
      <directionalLight
        position={light.sunPosition}
        color={light.sunColor}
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
      <pointLight
        position={[-3.3, 3, 2.7]}
        color="#e8b298"
        intensity={light.accents}
        distance={9}
        decay={2}
      />
      <pointLight
        position={[3.1, 3, 2.7]}
        color="#edd38c"
        intensity={light.accents}
        distance={9}
        decay={2}
      />
      <pointLight
        position={[0, 1.4, 0]}
        color="#fff4da"
        intensity={light.plazaGlow}
        distance={6}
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
