import {
  Component,
  memo,
  Suspense,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import {
  Cloud,
  Clouds,
  ContactShadows,
  Environment,
  Sky,
  Sparkles,
  Stars,
  useEnvironment,
} from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import {
  BackSide,
  Color,
  Float32BufferAttribute,
  Group,
  MathUtils,
  Mesh,
  Object3D,
  Points,
  RectAreaLight as ThreeRectAreaLight,
  SphereGeometry,
  type SpotLight,
} from "three";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
import { CLOUD_TEXTURE_URL, ENV_HDR_URLS } from "./assets";
import { sceneLightRefs } from "./debugRefs";
import { LIGHTING_PRESETS, type LightingPreset } from "./lighting";
import { usePortfolioStore } from "./store";
import { ZONES, prefersReducedMotion, type ZoneId } from "./world";

let rectAreaUniformsInitialized = false;
function ensureRectAreaLightUniforms() {
  if (rectAreaUniformsInitialized) return;
  RectAreaLightUniformsLib.init();
  rectAreaUniformsInitialized = true;
}

const NOOP_RAYCAST = () => {};
const skipRaycast = (obj: Object3D | null) => {
  obj?.traverse((child) => {
    if (child instanceof Mesh || child instanceof Points) {
      child.raycast = NOOP_RAYCAST;
    }
  });
};

class EnvironmentErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * Baked one-shot contact shadows (`frames={1}`, `resolution={256}`) under the plaza and
 * the 4 static pavilions.
 *
 * BakeShadows evaluation: `<BakeShadows />` sets `gl.shadowMap.autoUpdate = false`, which would
 * freeze the real-time shadow of the third-person avatar, the dynamic plaza spheres, and the
 * kinematic compass dais (and could bake incomplete geometry while lazy `PhysicsWorld` loads).
 * Keeping `gl.shadowMap.autoUpdate = true` paired with memoized `<ContactShadows frames={1} />`
 * preserves dynamic shadows for moving actors while keeping static contact occlusion cheap under SwiftShader.
 */
export const StaticContactShadows = memo(function StaticContactShadows() {
  return (
    <group name="static-contact-shadows" ref={skipRaycast}>
      <ContactShadows
        ref={skipRaycast}
        position={[0, 0.094, 0]}
        scale={[22, 18]}
        frames={1}
        resolution={256}
        far={3.8}
        blur={1.8}
        opacity={0.32}
        color="#193b36"
        smooth={false}
      />
    </group>
  );
});

/** Vertical gradient dome: pairs with <Sky> in daylight and frames <Stars> in evening. */
function SkyDome({
  top,
  horizon,
  bottom,
  opacity = 1,
}: {
  top: string;
  horizon: string;
  bottom: string;
  opacity?: number;
}) {
  const geometry = useMemo(() => {
    const radius = 220;
    const sphere = new SphereGeometry(radius, 16, 12);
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

  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <mesh geometry={geometry} renderOrder={-1} raycast={NOOP_RAYCAST}>
      <meshBasicMaterial
        vertexColors
        side={BackSide}
        fog={false}
        depthWrite={false}
        toneMapped={false}
        transparent={opacity < 1}
        opacity={opacity}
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

function AtmosphereClouds({
  preset,
  quality,
}: {
  preset: LightingPreset;
  quality: "high" | "low";
}) {
  const group = useRef<Group>(null);
  const reducedMotion = prefersReducedMotion();
  const light = LIGHTING_PRESETS[preset];
  const clusters =
    quality === "low" ? CLOUD_CLUSTERS.slice(0, 3) : CLOUD_CLUSTERS;
  const segments = quality === "low" ? 2 : 4;
  const limit = quality === "low" ? 8 : 24;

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
      <Clouds ref={skipRaycast} texture={CLOUD_TEXTURE_URL} limit={limit} frustumCulled={false}>
        {clusters.map((cluster) => (
          <Cloud
            key={cluster.seed}
            seed={cluster.seed}
            segments={segments}
            position={cluster.position}
            bounds={cluster.bounds}
            scale={cluster.scale}
            volume={quality === "low" ? cluster.volume * 0.72 : cluster.volume}
            opacity={cluster.opacity * light.cloudOpacityScale}
            fade={16}
            growth={3}
            speed={reducedMotion ? 0 : 0.08}
            color={light.cloudColor}
          />
        ))}
      </Clouds>
    </group>
  );
}

/** Architectural spotlight aimed onto a single pavilion stop. */
function PavilionSpotLight({
  position,
  targetPosition,
  color,
  intensity,
  angle,
  penumbra,
  distance,
}: {
  position: [number, number, number];
  targetPosition: [number, number, number];
  color: string;
  intensity: number;
  angle: number;
  penumbra: number;
  distance: number;
}) {
  const target = useMemo(() => new Object3D(), []);
  useLayoutEffect(() => {
    target.position.set(...targetPosition);
    target.updateMatrixWorld();
  }, [target, targetPosition]);

  return (
    <>
      <primitive object={target} />
      <spotLight
        position={position}
        target={target}
        color={color}
        intensity={intensity}
        angle={angle}
        penumbra={penumbra}
        distance={distance}
        decay={2}
      />
    </>
  );
}

/** Dynamic hero spotlight tracking either the focused pavilion or the central lighthouse plaza. */
function FocusSpotLight({
  focus,
  baseIntensity,
}: {
  focus: ZoneId | null;
  baseIntensity: number;
}) {
  const target = useMemo(() => new Object3D(), []);
  const spotRef = useRef<SpotLight | null>(null);
  const focusedZone = ZONES.find((zone) => zone.id === focus) ?? null;

  const targetGoal = useMemo<[number, number, number]>(
    () =>
      focusedZone
        ? [focusedZone.position[0], 0.5, focusedZone.position[2]]
        : [0, 1.2, 0],
    [focusedZone],
  );
  const spotGoal = useMemo<[number, number, number]>(
    () =>
      focusedZone
        ? [
            focusedZone.position[0] * 0.86,
            9.4,
            focusedZone.position[2] + 3.1,
          ]
        : [0, 10.2, 3.0],
    [focusedZone],
  );
  const beamColor = useMemo(() => {
    if (!focusedZone) return "#fff2d6";
    return `#${new Color("#fff3db").lerp(new Color(focusedZone.color), 0.22).getHexString()}`;
  }, [focusedZone]);

  useLayoutEffect(() => {
    if (prefersReducedMotion()) {
      target.position.set(...targetGoal);
      target.updateMatrixWorld();
      spotRef.current?.position.set(...spotGoal);
    }
  }, [target, targetGoal, spotGoal]);

  useFrame((_, delta) => {
    const speed = prefersReducedMotion() ? 60 : 5.5;
    target.position.x = MathUtils.damp(target.position.x, targetGoal[0], speed, delta);
    target.position.y = MathUtils.damp(target.position.y, targetGoal[1], speed, delta);
    target.position.z = MathUtils.damp(target.position.z, targetGoal[2], speed, delta);
    target.updateMatrixWorld();

    const light = spotRef.current;
    if (light) {
      light.position.x = MathUtils.damp(light.position.x, spotGoal[0], speed, delta);
      light.position.y = MathUtils.damp(light.position.y, spotGoal[1], speed, delta);
      light.position.z = MathUtils.damp(light.position.z, spotGoal[2], speed, delta);
    }
  });

  return (
    <>
      <primitive object={target} />
      <spotLight
        ref={(node) => {
          spotRef.current = node;
          sceneLightRefs.focusSpot.current = node;
        }}
        position={[0, 10.2, 3.0]}
        target={target}
        color={beamColor}
        intensity={focusedZone ? baseIntensity : baseIntensity * 0.72}
        angle={focusedZone ? 0.42 : 0.48}
        penumbra={0.58}
        distance={26}
        decay={2}
      />
    </>
  );
}

/** Area wash illuminating the large screens and pedestals in 02 · Proyectos. */
function GalleryScreenAreaLight({
  intensity,
  color,
}: {
  intensity: number;
  color: string;
}) {
  const lightRef = useRef<ThreeRectAreaLight>(null);

  useLayoutEffect(() => {
    ensureRectAreaLightUniforms();
    const area = lightRef.current;
    if (area) {
      area.lookAt(8.15, 1.4, -6.15);
      area.updateMatrixWorld();
    }
  }, []);

  return (
    <rectAreaLight
      ref={lightRef}
      position={[8.15, 2.2, -4.35]}
      width={3.2}
      height={1.5}
      color={color}
      intensity={intensity}
    />
  );
}

export default function SceneEnvironment({
  assetsReady = false,
}: {
  assetsReady?: boolean;
}) {
  const preset = usePortfolioStore((s) => s.lighting);
  const focus = usePortfolioStore((s) => s.focus);
  const quality = usePortfolioStore((s) => s.quality);
  const debugOverrides = usePortfolioStore((s) => s.debugOverrides);

  const light = LIGHTING_PRESETS[preset];
  const reducedMotion = prefersReducedMotion();

  const isLowQuality = quality === "low";
  const ambientIntensity =
    debugOverrides?.ambient ?? light.ambient + (isLowQuality ? 0.08 : 0);
  const hemisphereIntensity = light.hemisphere + (isLowQuality ? 0.16 : 0);
  const sunIntensity = debugOverrides?.sunIntensity ?? light.sun;
  const environmentIntensity =
    debugOverrides?.environmentIntensity ?? light.environmentIntensity;
  const plazaBeacon = debugOverrides?.plazaBeacon ?? light.plazaBeacon;
  const fogNear = debugOverrides?.fogNear ?? 75;
  const fogFar = debugOverrides?.fogFar ?? 190;
  const shadowSize = isLowQuality ? 512 : light.shadowSize;
  const secondaryLightScale = isLowQuality ? 0.55 : 1;

  // Dispose directional shadow map render target whenever quality changes shadowSize so Three reallocates.
  useEffect(() => {
    const sun = sceneLightRefs.sun.current;
    if (!sun) return;
    sun.shadow.mapSize.set(shadowSize, shadowSize);
    if (sun.shadow.map) {
      sun.shadow.map.dispose();
      sun.shadow.map = null;
    }
    sun.shadow.needsUpdate = true;
  }, [shadowSize]);

  // Preload alternate local HDRI lazily after initial assets are ready so preset switching stays instant without delaying startup.
  useEffect(() => {
    if (!assetsReady || isLowQuality) return;
    useEnvironment.preload({ files: ENV_HDR_URLS.daylight });
    useEnvironment.preload({ files: ENV_HDR_URLS.evening });
  }, [assetsReady, isLowQuality]);

  const pavilionSpots = useMemo(
    () =>
      ZONES.map((zone) => {
        const tint = `#${new Color("#fff1d6")
          .lerp(new Color(zone.color), 0.28)
          .getHexString()}`;
        return {
          id: zone.id,
          color: tint,
          position: [
            zone.position[0] * 0.88,
            8.2,
            zone.position[2] + 2.8,
          ] as [number, number, number],
          target: [zone.position[0], 0.45, zone.position[2]] as [
            number,
            number,
            number,
          ],
        };
      }),
    [],
  );

  return (
    <>
      <color attach="background" args={[light.horizon]} />

      {!isLowQuality && (
        <EnvironmentErrorBoundary>
          <Suspense fallback={null}>
            <Environment
              files={ENV_HDR_URLS[preset]}
              environmentIntensity={environmentIntensity}
            />
          </Suspense>
        </EnvironmentErrorBoundary>
      )}

      {preset === "daylight" && light.sky && (
        <group ref={skipRaycast} renderOrder={-2}>
          <Sky
            distance={1000}
            sunPosition={light.sunPosition}
            turbidity={light.sky.turbidity}
            rayleigh={light.sky.rayleigh}
            mieCoefficient={light.sky.mieCoefficient}
            mieDirectionalG={light.sky.mieDirectionalG}
          />
        </group>
      )}

      <SkyDome
        top={light.zenith}
        horizon={light.horizon}
        bottom={light.nadir}
        opacity={preset === "daylight" ? 0.78 : 1}
      />

      {preset === "evening" && (
        <group ref={skipRaycast}>
          <Stars
            radius={95}
            depth={45}
            count={quality === "low" ? 1400 : 3200}
            factor={5.2}
            saturation={0.35}
            fade
            speed={reducedMotion ? 0 : 0.55}
          />
        </group>
      )}

      <fog attach="fog" args={[light.horizon, fogNear, fogFar]} />
      <ambientLight intensity={ambientIntensity} />
      <hemisphereLight
        args={[light.hemisphereSky, light.hemisphereGround, hemisphereIntensity]}
      />
      <directionalLight
        ref={sceneLightRefs.sun}
        position={light.sunPosition}
        color={light.sunColor}
        intensity={sunIntensity}
        castShadow
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-camera-left={-light.shadowExtent}
        shadow-camera-right={light.shadowExtent}
        shadow-camera-top={light.shadowExtent}
        shadow-camera-bottom={-light.shadowExtent}
        shadow-camera-near={1}
        shadow-camera-far={70}
        shadow-normalBias={0.04}
        shadow-radius={3}
      />
      <directionalLight
        position={[-16, 10, -14]}
        color={light.fillColor}
        intensity={light.fillIntensity}
      />

      {/* Overhead architectural spotlights: all 4 pavilions in evening + dynamic focus beacon in both presets */}
      {preset === "evening" &&
        pavilionSpots.map((spot) => (
          <PavilionSpotLight
            key={spot.id}
            position={spot.position}
            targetPosition={spot.target}
            color={spot.color}
            intensity={
              (focus === spot.id
                ? light.pavilionSpot * 1.45
                : light.pavilionSpot) * secondaryLightScale
            }
            angle={0.48}
            penumbra={0.62}
            distance={22}
          />
        ))}
      <FocusSpotLight
        focus={focus}
        baseIntensity={light.focusSpot * secondaryLightScale}
      />

      {/* Central lighthouse crystal glow */}
      <pointLight
        ref={sceneLightRefs.beaconPoint}
        position={[0, 3.3, 0]}
        color="#ffdba8"
        intensity={plazaBeacon * (isLowQuality ? 0.72 : 1)}
        distance={16}
        decay={2}
      />

      {/* Area light wash in front of the 02 · Proyectos gallery screens */}
      <GalleryScreenAreaLight
        intensity={light.rectAreaIntensity * (isLowQuality ? 0.5 : 1)}
        color={light.rectAreaColor}
      />

      <Suspense fallback={null}>
        <AtmosphereClouds preset={preset} quality={quality} />
      </Suspense>
      {!isLowQuality && (
        <group ref={skipRaycast}>
          <Sparkles
            count={32}
            scale={[28, 7, 24]}
            position={[0, 3.4, 0]}
            size={2.6}
            speed={reducedMotion ? 0 : 0.22}
            opacity={light.sparkleOpacity}
            color={light.sparkleColor}
            noise={0.7}
          />
        </group>
      )}
      {assetsReady && !isLowQuality && <StaticContactShadows />}
    </>
  );
}
