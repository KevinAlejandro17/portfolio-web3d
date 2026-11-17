import { useMemo, useRef } from "react";
import { Sparkles } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import {
  BackSide,
  Color,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  MeshStandardMaterial,
  SphereGeometry,
} from "three";
import { LIGHTING_PRESETS, type LightingPreset } from "./lighting";

/** Vertical gradient dome: cheaper and calmer than an atmospheric sky shader. */
function SkyDome({ top, horizon, bottom }: { top: string; horizon: string; bottom: string }) {
  const geometry = useMemo(() => {
    const radius = 120;
    const sphere = new SphereGeometry(radius, 32, 24);
    const [hi, mid, lo] = [top, horizon, bottom].map((c) => new Color(c));
    const colors: number[] = [];
    const position = sphere.attributes.position;
    for (let i = 0; i < position.count; i++) {
      const y = position.getY(i) / radius;
      const color =
        y > 0
          ? mid.clone().lerp(hi, Math.pow(y, 0.6))
          : mid.clone().lerp(lo, Math.pow(-y, 0.5));
      colors.push(color.r, color.g, color.b);
    }
    sphere.setAttribute("color", new Float32BufferAttribute(colors, 3));
    return sphere;
  }, [top, horizon, bottom]);
  return (
    <mesh geometry={geometry} renderOrder={-1}>
      <meshBasicMaterial
        vertexColors
        side={BackSide}
        fog={false}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  );
}

const puff = new IcosahedronGeometry(1, 1);
const cloudMaterial = new MeshStandardMaterial({
  color: "#ffffff",
  roughness: 1,
  flatShading: true,
  transparent: true,
  opacity: 0.92,
});
// [x, y, z, scale]: low ones drift under the island, far ones frame the horizon.
const CLOUDS: [number, number, number, number][] = [
  [-12, -5.6, 3, 1.2],
  [11, -6.2, -6, 1.4],
  [2, -6.8, 11, 1.1],
  [-7, -6.4, -11, 1.3],
  [-48, 4, -30, 3.2],
  [50, 7, -18, 3.6],
  [-30, 1, 48, 2.8],
  [38, 2, 42, 3],
];
function Cloud({ position, scale }: { position: [number, number, number]; scale: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh geometry={puff} material={cloudMaterial} scale={[1.3, 0.8, 1]} />
      <mesh geometry={puff} material={cloudMaterial} position={[1.2, -0.15, 0.2]} scale={[0.9, 0.6, 0.8]} />
      <mesh geometry={puff} material={cloudMaterial} position={[-1.15, -0.2, -0.1]} scale={[0.85, 0.55, 0.75]} />
      <mesh geometry={puff} material={cloudMaterial} position={[0.3, 0.45, -0.2]} scale={[0.7, 0.55, 0.6]} />
    </group>
  );
}
function Clouds() {
  const group = useRef<Group>(null);
  useFrame((_, delta) => {
    if (group.current) group.current.rotation.y += delta * 0.008;
  });
  return (
    <group ref={group} name="clouds">
      {CLOUDS.map(([x, y, z, s], i) => (
        <Cloud key={i} position={[x, y, z]} scale={s} />
      ))}
    </group>
  );
}

export default function SceneEnvironment({
  preset = "daylight",
}: {
  preset?: LightingPreset;
}) {
  const light = LIGHTING_PRESETS[preset];
  return (
    <>
      <color attach="background" args={[light.horizon]} />
      <SkyDome top={light.zenith} horizon={light.horizon} bottom={light.nadir} />
      <fog attach="fog" args={[light.horizon, 42, 110]} />
      <ambientLight intensity={light.ambient} />
      <hemisphereLight args={["#fdf8ec", "#a7b79a", light.hemisphere]} />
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
        shadow-radius={4}
      />
      <directionalLight position={[-8, 5, -6]} color="#cfe3f0" intensity={0.5} />
      <pointLight position={[-3.3, 3, -2.5]} color="#b8e3c8" intensity={light.accents} distance={9} decay={2} />
      <pointLight position={[3.1, 3, -2.5]} color="#bacded" intensity={light.accents} distance={9} decay={2} />
      <Clouds />
      <Sparkles
        count={45}
        scale={[15, 5, 13]}
        position={[0, 2.6, 0]}
        size={2.4}
        speed={0.25}
        opacity={0.55}
        color="#fff3d6"
        noise={0.6}
      />
    </>
  );
}
