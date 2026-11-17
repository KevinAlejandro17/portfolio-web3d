import {
  Component,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import { RoundedBox, useGLTF, useTexture } from "@react-three/drei";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import {
  Group,
  MathUtils,
  Mesh,
  MeshMatcapMaterial,
  MeshStandardMaterial,
  SRGBColorSpace,
} from "three";
import { ASSETS, MATCAP_URL, type AssetId, type AssetState } from "./assets";
import { ZONES, type Zone, type ZoneId } from "./world";
type Report = (id: AssetId, state: AssetState) => void;
const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
// These exports need no Draco decoder. Meshopt decoding is bundled, not fetched from a CDN.
export function preloadModels() {
  ASSETS.forEach((asset) => useGLTF.preload(asset.url, false, true));
}
export function clearFailedModels(ids: AssetId[]) {
  ASSETS.filter((asset) => ids.includes(asset.id)).forEach((asset) =>
    useGLTF.clear(asset.url),
  );
  if (ids.includes("skills")) useTexture.clear(MATCAP_URL);
}
function Model({
  asset,
  report,
  animateIdle = false,
}: {
  asset: (typeof ASSETS)[number];
  report: Report;
  animateIdle?: boolean;
}) {
  const { scene } = useGLTF(asset.url, false, true);
  const group = useRef<Group>(null);
  const instance = useMemo(() => {
    const copy = scene.clone(true);
    copy.traverse((obj) => {
      if (obj instanceof Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    return copy;
  }, [scene]);
  useFrame(({ clock }) => {
    if (!animateIdle || !group.current || prefersReducedMotion()) return;
    group.current.position.y = Math.sin(clock.elapsedTime * 1.6) * 0.018 + 0.018;
  });
  useEffect(() => report(asset.id, "ready"), [asset.id, report]);
  return (
    <group ref={group}>
      <primitive object={instance} dispose={null} />
    </group>
  );
}
function MatcapModel({
  asset,
  report,
}: {
  asset: (typeof ASSETS)[number];
  report: Report;
}) {
  const { scene } = useGLTF(asset.url, false, true);
  const matcap = useTexture(MATCAP_URL);
  const animatedGroup = useRef<Group>(null);
  const material = useMemo(() => {
    matcap.colorSpace = SRGBColorSpace;
    const result = new MeshMatcapMaterial({ matcap });
    result.name = "Copper_Matcap";
    return result;
  }, [matcap]);
  const instance = useMemo(() => {
    const copy = scene.clone(true);
    copy.traverse((obj) => {
      if (obj instanceof Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        const materials = Array.isArray(obj.material)
          ? obj.material
          : [obj.material];
        const replacements = materials.map((mat) =>
          mat.name === "Accent_Matcap" ? material : mat,
        );
        obj.material = Array.isArray(obj.material)
          ? replacements
          : replacements[0];
      }
    });
    return copy;
  }, [scene, material]);
  useFrame(({ clock }) => {
    if (!animatedGroup.current || prefersReducedMotion()) return;
    const t = clock.elapsedTime;
    animatedGroup.current.position.y = Math.sin(t * 1.8) * 0.045 + 0.045;
    animatedGroup.current.rotation.y = Math.sin(t * 0.8) * 0.16;
  });
  useEffect(() => {
    report(asset.id, "ready");
    return () => material.dispose();
  }, [asset.id, report, material]);
  return (
    <group ref={animatedGroup}>
      <primitive object={instance} dispose={null} />
    </group>
  );
}
function Placeholder({ failed = false }: { failed?: boolean }) {
  return (
    <mesh position={[0, 0.6, 0]}>
      <boxGeometry args={[1.1, 1.1, 1.1]} />
      <meshStandardMaterial color={failed ? "#aa7258" : "#a4b6a3"} wireframe />
    </mesh>
  );
}
class AssetBoundary extends Component<
  { id: AssetId; report: Report; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.report(this.props.id, "failed");
  }
  render() {
    return this.state.failed ? <Placeholder failed /> : this.props.children;
  }
}
// Reuse the original GLB and loader cache for the moving visitor. Failure stays local.
export function VisitorModel() {
  return (
    <group scale={0.4} position={[0, -0.58, 0]} rotation={[0, Math.PI, 0]}>
      <AssetBoundary id="avatar" report={() => {}}>
        <Model asset={ASSETS[0]} report={() => {}} />
      </AssetBoundary>
    </group>
  );
}
/**
 * A stop's plinth: a coloured rim that glows when the stop is hovered or
 * focused, and a small floating marker that grows to signal the active stop.
 */
function ZoneStage({
  zone,
  index,
  active,
  highlighted,
  onSelect,
  onHover,
  children,
}: {
  zone: Zone;
  index: number;
  active: boolean;
  highlighted: boolean;
  onSelect: (zone: ZoneId) => void;
  onHover: (zone: ZoneId | null) => void;
  children: ReactNode;
}) {
  const lift = useRef<Group>(null);
  const marker = useRef<Mesh>(null);
  const rim = useRef<MeshStandardMaterial>(null);
  useFrame(({ clock }, delta) => {
    const level = active ? 1 : highlighted ? 0.6 : 0;
    if (rim.current)
      rim.current.emissiveIntensity = MathUtils.damp(
        rim.current.emissiveIntensity,
        0.12 + level * 0.85,
        6,
        delta,
      );
    if (lift.current)
      lift.current.position.y = MathUtils.damp(
        lift.current.position.y,
        active ? 0.08 : 0,
        6,
        delta,
      );
    if (marker.current) {
      const t = clock.elapsedTime + index * 0.9;
      marker.current.rotation.y += delta * (0.6 + level);
      marker.current.position.y = 2.65 + Math.sin(t * 1.5) * 0.08;
      const scale = MathUtils.damp(
        marker.current.scale.x,
        1 + level * 0.6,
        6,
        delta,
      );
      marker.current.scale.setScalar(scale);
    }
  });
  const select = (event: ThreeEvent<MouseEvent>) => {
    // A drag that ends over a stop is an orbit, not a selection.
    if (event.delta > 6) return;
    event.stopPropagation();
    onSelect(zone.id);
  };
  return (
    <group
      name={`zone-${zone.id}`}
      position={zone.position}
      onClick={select}
      onPointerOver={(event) => {
        event.stopPropagation();
        onHover(zone.id);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        onHover(null);
        document.body.style.cursor = "";
      }}
    >
      <RoundedBox
        args={[3.86, 0.14, 3.66]}
        radius={0.07}
        smoothness={2}
        position={[0, -0.07, 0]}
        receiveShadow
      >
        <meshStandardMaterial
          ref={rim}
          color={zone.color}
          emissive={zone.color}
          emissiveIntensity={0.12}
          roughness={0.7}
        />
      </RoundedBox>
      <group ref={lift}>
        <RoundedBox
          args={[3.6, 0.16, 3.4]}
          radius={0.06}
          smoothness={2}
          position={[0, -0.02, 0]}
          receiveShadow
        >
          <meshStandardMaterial color="#f6f0df" roughness={0.9} />
        </RoundedBox>
        {children}
      </group>
      <mesh ref={marker} position={[0, 2.65, 0]} castShadow>
        <octahedronGeometry args={[0.13, 0]} />
        <meshStandardMaterial
          color={zone.color}
          emissive={zone.color}
          emissiveIntensity={0.6}
          roughness={0.35}
          flatShading
        />
      </mesh>
    </group>
  );
}
// Isolate failures by asset; cached glTF geometry and textures remain loader-owned.
export default function SceneAssets({
  report,
  focus,
  hovered,
  onSelect,
  onHover,
}: {
  report: Report;
  focus: ZoneId | null;
  hovered: ZoneId | null;
  onSelect: (zone: ZoneId) => void;
  onHover: (zone: ZoneId | null) => void;
}) {
  useEffect(() => () => void (document.body.style.cursor = ""), []);
  return (
    <group name="portfolio-assets">
      {ASSETS.map((asset) => {
        const index = ZONES.findIndex((item) => item.id === asset.zone);
        const zone = ZONES[index];
        return (
          <ZoneStage
            key={asset.id}
            zone={zone}
            index={index}
            active={focus === zone.id}
            highlighted={hovered === zone.id}
            onSelect={onSelect}
            onHover={onHover}
          >
            <AssetBoundary id={asset.id} report={report}>
              <Suspense fallback={<Placeholder />}>
                {asset.id === "skills" ? (
                  <MatcapModel asset={asset} report={report} />
                ) : (
                  <Model
                    asset={asset}
                    report={report}
                    animateIdle={asset.id === "avatar"}
                  />
                )}
              </Suspense>
            </AssetBoundary>
          </ZoneStage>
        );
      })}
    </group>
  );
}
