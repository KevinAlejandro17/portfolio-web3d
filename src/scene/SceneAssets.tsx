import { useEffect, useMemo, useRef, Component, Suspense, type ReactNode } from "react";
import {
  Center,
  Float,
  RoundedBox,
  Text3D,
  useGLTF,
  useTexture,
} from "@react-three/drei";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Group, MathUtils, Mesh, MeshLambertMaterial } from "three";
import type { AvatarAnimation } from "./input";
import {
  ASSETS,
  DRACO_DECODER_PATH,
  FONT_3D_URL,
  MATCAP_URL,
  STONE_COLOR_URL,
  STONE_DISPLACEMENT_URL,
  STONE_NORMAL_URL,
  STONE_OCCLUSION_URL,
  STONE_ROUGHNESS_URL,
  type AssetId,
  type AssetState,
} from "./assets";
import AvatarModel from "./models/AvatarModel";
import ContactModel from "./models/ContactModel";
import GalleryModel from "./models/GalleryModel";
import SkillsModel from "./models/SkillsModel";
import { createZoneRingMaterial } from "./shaders/ZoneRingShader";
import { usePortfolioStore } from "./store";
import { setCanvasCursor } from "./useInteraction";
import {
  ZONES,
  prefersReducedMotion,
  type Zone,
  type ZoneId,
} from "./world";
import { ZONE_DESTINATIONS, navigate } from "../ui/routes";
import {
  AboutPavilion,
  ContactPavilion,
  ProjectsPavilion,
  SkillsPavilion,
} from "./ZonePavilions";

type Report = (id: AssetId, state: AssetState) => void;

// Ensure every Draco decode uses the local /draco/ decoder and never hits external CDNs.
useGLTF.setDecoderPath(DRACO_DECODER_PATH);

export function preloadModels() {
  ASSETS.forEach((asset) => useGLTF.preload(asset.url, DRACO_DECODER_PATH, true));
  useTexture.preload(MATCAP_URL);
  useTexture.preload([
    STONE_COLOR_URL,
    STONE_NORMAL_URL,
    STONE_ROUGHNESS_URL,
    STONE_OCCLUSION_URL,
    STONE_DISPLACEMENT_URL,
  ]);
}

export function clearFailedModels(ids: AssetId[]) {
  ASSETS.filter((asset) => ids.includes(asset.id)).forEach((asset) =>
    useGLTF.clear(asset.url),
  );
  if (ids.includes("skills")) useTexture.clear(MATCAP_URL);
}

function Placeholder({ failed = false }: { failed?: boolean }) {
  return (
    <mesh position={[0, 0.9, 0]}>
      <boxGeometry args={[1.4, 1.4, 1.4]} />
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
export function VisitorModel({
  animation = "Idle",
}: {
  animation?: AvatarAnimation;
}) {
  return (
    <group scale={0.45} position={[0, -0.706, 0]} rotation={[0, Math.PI, 0]}>
      <AssetBoundary id="avatar" report={() => {}}>
        <AvatarModel animation={animation} hidePlinth />
      </AssetBoundary>
    </group>
  );
}

const NOOP_RAYCAST = () => {};

/**
 * Architectural 7.2 × 6.2 zone pavilion stage: glowing rim, stone deck,
 * corner bollards, 3D extruded zone title, floating beacon marker,
 * custom GLSL cartographic perimeter ring, click-to-focus, double-click-to-navigate,
 * and right-click context focus.
 */
function ZoneStage({
  zone,
  active,
  highlighted,
  onSelect,
  onHover,
  children,
}: {
  zone: Zone;
  active: boolean;
  highlighted: boolean;
  onSelect: (zone: ZoneId) => void;
  onHover: (zone: ZoneId | null) => void;
  children: ReactNode;
}) {
  const lift = useRef<Group>(null);
  const marker = useRef<Mesh>(null);
  const rim = useRef<MeshLambertMaterial>(null);
  const rendererBackend = usePortfolioStore((s) => s.rendererBackend);
  const { gl } = useThree();
  const reducedMotion = prefersReducedMotion();

  const ringMaterial = useMemo(
    () => createZoneRingMaterial(zone.color),
    [zone.color],
  );

  useEffect(() => {
    const canvas = gl.domElement;
    canvas.dataset.zoneRingShader =
      rendererBackend === "webgpu" ? "webgpu-fallback" : "active";
    return () => {
      setCanvasCursor(canvas, `stage-${zone.id}`, false);
      delete canvas.dataset.zoneRingShader;
      ringMaterial.dispose();
    };
  }, [gl, zone.id, ringMaterial, rendererBackend]);

  useFrame(({ clock }, delta) => {
    const level = active ? 1 : highlighted ? 0.6 : 0;
    const isLowQuality = usePortfolioStore.getState().quality === "low";
    const ringUniforms = ringMaterial.uniforms;
    ringUniforms.uTime.value = reducedMotion ? 0 : clock.elapsedTime;
    ringUniforms.uActive.value = MathUtils.damp(
      ringUniforms.uActive.value,
      active ? 1 : 0,
      7,
      delta,
    );
    ringUniforms.uHover.value = MathUtils.damp(
      ringUniforms.uHover.value,
      highlighted ? 1 : 0,
      8,
      delta,
    );
    ringUniforms.uLowQuality.value = isLowQuality ? 1 : 0;

    if (rim.current)
      rim.current.emissiveIntensity = MathUtils.damp(
        rim.current.emissiveIntensity,
        0.15 + level * 0.8,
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
      if (!reducedMotion) marker.current.rotation.y += delta * (0.6 + level);
      const scale = MathUtils.damp(
        marker.current.scale.x,
        1 + level * 0.55,
        6,
        delta,
      );
      marker.current.scale.setScalar(scale);
    }
  });

  const select = (event: ThreeEvent<MouseEvent>) => {
    if (event.delta > 6) return;
    event.stopPropagation();
    onSelect(zone.id);
  };

  const handleDoubleClick = (event: ThreeEvent<MouseEvent>) => {
    if (event.delta > 6) return;
    event.stopPropagation();
    navigate(ZONE_DESTINATIONS[zone.id]);
  };

  const handleContextMenu = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    event.nativeEvent.preventDefault();
    onSelect(zone.id);
  };

  return (
    <group
      name={`zone-${zone.id}`}
      position={zone.position}
      onClick={select}
      onDoubleClick={handleDoubleClick}
      onContextMenu={handleContextMenu}
      onPointerOver={(event) => {
        event.stopPropagation();
        onHover(zone.id);
        setCanvasCursor(gl.domElement, `stage-${zone.id}`, true);
      }}
      onPointerOut={() => {
        onHover(null);
        setCanvasCursor(gl.domElement, `stage-${zone.id}`, false);
      }}
    >
      <mesh
        name={`zone-ring-${zone.id}`}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.084, 0]}
        raycast={NOOP_RAYCAST}
        renderOrder={1}
        material={rendererBackend === "webgpu" ? undefined : ringMaterial}
      >
        <planeGeometry args={[9.0, 8.0]} />
        {rendererBackend === "webgpu" && (
          <meshBasicMaterial
            color={zone.color}
            transparent
            opacity={active ? 0.42 : highlighted ? 0.28 : 0.16}
            depthWrite={false}
          />
        )}
      </mesh>
      <RoundedBox
        args={[7.48, 0.16, 6.48]}
        radius={0.07}
        smoothness={1}
        bevelSegments={1}
        position={[0, -0.07, 0]}
        receiveShadow
      >
        <meshLambertMaterial
          ref={rim}
          color={zone.color}
          emissive={zone.color}
          emissiveIntensity={0.15}
        />
      </RoundedBox>
      <group ref={lift}>
        <RoundedBox
          args={[7.2, 0.18, 6.2]}
          radius={0.07}
          smoothness={1}
          bevelSegments={1}
          position={[0, -0.01, 0]}
          receiveShadow
        >
          <meshLambertMaterial color="#f6f0df" />
        </RoundedBox>
        {/* Corner architectural bollards */}
        {[
          [-3.28, -2.78],
          [3.28, -2.78],
          [-3.28, 2.78],
          [3.28, 2.78],
        ].map(([bx, bz], i) => (
          <mesh key={i} position={[bx, 0.28, bz]}>
            <cylinderGeometry args={[0.1, 0.13, 0.4, 8]} />
            <meshLambertMaterial color="#193b36" />
          </mesh>
        ))}
        {/* Back architectural sign arch with 3D beveled title */}
        <group position={[0, 0.08, -2.55]}>
          {(() => {
            const archHeight = zone.id === "contact" ? 2.85 : 3.55;
            return (
              <>
                {[-2.15, 2.15].map((px) => (
                  <mesh key={px} position={[px, archHeight / 2, 0]} castShadow>
                    <boxGeometry args={[0.14, archHeight, 0.14]} />
                    <meshLambertMaterial color="#193b36" />
                  </mesh>
                ))}
                <mesh position={[0, archHeight - 0.08, 0]} castShadow>
                  <boxGeometry args={[4.6, 0.44, 0.18]} />
                  <meshLambertMaterial color="#193b36" />
                </mesh>
                <mesh position={[0, archHeight - 0.33, 0]}>
                  <boxGeometry args={[4.4, 0.08, 0.2]} />
                  <meshLambertMaterial color={zone.color} />
                </mesh>
                <Suspense fallback={null}>
                  <Center position={[0, archHeight - 0.06, 0.11]}>
                    <Text3D
                      font={FONT_3D_URL}
                      size={0.21}
                      height={0.04}
                      curveSegments={1}
                      bevelEnabled
                      bevelThickness={0.01}
                      bevelSize={0.008}
                      bevelSegments={1}
                      raycast={() => {}}
                    >
                      {`${zone.number} · ${zone.label.toUpperCase()}`}
                      <meshLambertMaterial color="#faf8f1" />
                    </Text3D>
                  </Center>
                </Suspense>
              </>
            );
          })()}
        </group>
        {children}
      </group>
      <group position={[0, 4.45, 0]}>
        <Float
          enabled={!reducedMotion}
          speed={1.8}
          rotationIntensity={0.25}
          floatIntensity={0.35}
          floatingRange={[-0.08, 0.08]}
        >
          <mesh ref={marker}>
            <octahedronGeometry args={[0.22, 0]} />
            <meshLambertMaterial
              color={zone.color}
              emissive={zone.color}
              emissiveIntensity={0.65}
            />
          </mesh>
        </Float>
      </group>
    </group>
  );
}

// Isolate failures by asset; cached glTF geometry and textures remain loader-owned.
export default function SceneAssets({ report }: { report: Report }) {
  const focus = usePortfolioStore((s) => s.focus);
  const hovered = usePortfolioStore((s) => s.hovered);
  const setFocus = usePortfolioStore((s) => s.setFocus);
  const setHovered = usePortfolioStore((s) => s.setHovered);

  return (
    <group name="portfolio-assets">
      {ASSETS.map((asset) => {
        const zone = ZONES.find((item) => item.id === asset.zone)!;
        const active = focus === zone.id;
        const isHighlighted = hovered === zone.id;
        const model = (
          <AssetBoundary id={asset.id} report={report}>
            <Suspense fallback={<Placeholder />}>
              {asset.id === "avatar" && (
                <AvatarModel report={report} animation="Idle" timeScale={0.75} />
              )}
              {asset.id === "gallery" && (
                <GalleryModel
                  report={report}
                  active={active}
                  highlighted={isHighlighted}
                />
              )}
              {asset.id === "skills" && (
                <SkillsModel report={report} active={active} />
              )}
              {asset.id === "contact" && (
                <ContactModel
                  report={report}
                  active={active}
                  highlighted={isHighlighted}
                />
              )}
            </Suspense>
          </AssetBoundary>
        );

        return (
          <ZoneStage
            key={asset.id}
            zone={zone}
            active={active}
            highlighted={isHighlighted}
            onSelect={setFocus}
            onHover={setHovered}
          >
            {zone.id === "about" && (
              <AboutPavilion activeZone={active}>{model}</AboutPavilion>
            )}
            {zone.id === "projects" && (
              <ProjectsPavilion>{model}</ProjectsPavilion>
            )}
            {zone.id === "skills" && <SkillsPavilion>{model}</SkillsPavilion>}
            {zone.id === "contact" && <ContactPavilion>{model}</ContactPavilion>}
          </ZoneStage>
        );
      })}
    </group>
  );
}
