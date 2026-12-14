import { Suspense, useMemo, useRef } from "react";
import { Cloud, Clouds, Sparkles } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import {
  BackSide,
  Color,
  Float32BufferAttribute,
  Group,
  Mesh,
  Object3D,
  SphereGeometry,
} from "three";
import { CLOUD_TEXTURE_URL } from "./assets";
import { LIGHTING_PRESETS, type LightingPreset } from "./lighting";
import { prefersReducedMotion } from "./world";

const NOOP_RAYCAST = () => {};
const skipRaycast = (obj: Object3D | null) => {
  obj?.traverse((child) => {
    if (child instanceof Mesh) child.raycast = NOOP_RAYCAST;
  });
};

/** Vertical gradient dome: cheaper and calmer than an atmospheric sky shader. */
function SkyDome({
  top,
  horizon,
  bottom,
}: {
  top: string;
  horizon: string;
  bottom: string;
}) {
  const geometry = useMemo(() => {
    const radius = 220;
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
    <mesh geometry={geometry} renderOrder={-1} raycast={NOOP_RAYCAST}>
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

// [seed, position, bounds, scale, volume, opacity]
const CLOUD_CLUSTERS: readonly {
  seed: number;
  position: [number, number, number];
  bounds: [number, number, number];
  scale: number;
  volume: number;
  opacity: number;
}[] = [
  { seed: 11, position: [-20, -4.4, 8], bounds: [5.5, 1.6, 2.8], scale: 1.1, volume: 5.2, opacity: 0.85 },
  { seed: 23, position: [21, -4.8, -8], bounds: [6.0, 1.8, 3.0], scale: 1.2, volume: 5.5, opacity: 0.85 },
  { seed: 37, position: [3, -5.2, 18], bounds: [5.2, 1.5, 2.6], scale: 1.0, volume: 4.8, opacity: 0.82 },
  { seed: 41, position: [-14, -4.8, -18], bounds: [5.8, 1.6, 2.8], scale: 1.15, volume: 5.2, opacity: 0.82 },
  { seed: 53, position: [-34, 7, -26], bounds: [8.5, 2.4, 4.0], scale: 1.35, volume: 6.4, opacity: 0.78 },
  { seed: 67, position: [36, 9, -22], bounds: [9.0, 2.5, 4.2], scale: 1.4, volume: 6.6, opacity: 0.78 },
];

function AtmosphereClouds({ preset }: { preset: LightingPreset }) {
  const group = useRef<Group>(null);
  const reducedMotion = prefersReducedMotion();
  const cloudColor = preset === "evening" ? "#f5e3d6" : "#ffffff";
  useFrame((_, delta) => {
    if (group.current && !reducedMotion) group.current.rotation.y += delta * 0.005;
  });
  return (
    <group
      ref={(node) => {
        group.current = node;
        skipRaycast(node);
      }}
      name="clouds"
    >
      <Clouds texture={CLOUD_TEXTURE_URL} limit={48} frustumCulled={false}>
        {CLOUD_CLUSTERS.map((cluster) => (
          <Cloud
            key={cluster.seed}
            seed={cluster.seed}
            segments={8}
            position={cluster.position}
            bounds={cluster.bounds}
            scale={cluster.scale}
            volume={cluster.volume}
            opacity={cluster.opacity}
            fade={16}
            growth={3}
            speed={reducedMotion ? 0 : 0.08}
            color={cloudColor}
          />
        ))}
      </Clouds>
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
      <fog attach="fog" args={[light.horizon, 75, 190]} />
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
        shadow-camera-near={1}
        shadow-camera-far={70}
        shadow-normalBias={0.04}
        shadow-radius={3}
      />
      <directionalLight position={[-16, 10, -14]} color="#cfe3f0" intensity={0.55} />
      <pointLight position={[-8.0, 4.2, -6.2]} color="#b8e3c8" intensity={light.accents} distance={16} decay={2} />
      <pointLight position={[8.0, 4.2, -6.2]} color="#bacded" intensity={light.accents} distance={16} decay={2} />
      {preset === "evening" && (
        <>
          <pointLight position={[-8.0, 4.2, 6.2]} color="#f0c7b2" intensity={light.accents * 0.75} distance={15} decay={2} />
          <pointLight position={[8.0, 4.2, 6.2]} color="#f4dca6" intensity={light.accents * 0.75} distance={15} decay={2} />
          <pointLight position={[0, 3.6, 0]} color="#ffe1b0" intensity={light.accents * 0.65} distance={14} decay={2} />
        </>
      )}
      <Suspense fallback={null}>
        <AtmosphereClouds preset={preset} />
      </Suspense>
      <group ref={skipRaycast}>
        <Sparkles
          count={45}
          scale={[28, 7, 24]}
          position={[0, 3.4, 0]}
          size={2.6}
          speed={0.22}
          opacity={0.5}
          color="#fff3d6"
          noise={0.7}
        />
      </group>
    </>
  );
}
