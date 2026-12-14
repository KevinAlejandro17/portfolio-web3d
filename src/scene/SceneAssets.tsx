import {
  Component,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import {
  Center,
  Float,
  RoundedBox,
  Text3D,
  useAnimations,
  useGLTF,
  useTexture,
} from "@react-three/drei";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import {
  Group,
  LoopOnce,
  LoopRepeat,
  MathUtils,
  Mesh,
  MeshMatcapMaterial,
  MeshStandardMaterial,
  Object3D,
  SRGBColorSpace,
} from "three";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import type { AvatarAnimation } from "./input";
import {
  ASSETS,
  DRACO_DECODER_PATH,
  FONT_3D_URL,
  MATCAP_URL,
  type AssetId,
  type AssetState,
} from "./assets";
import { setCanvasCursor } from "./useInteraction";
import {
  ZONES,
  prefersReducedMotion,
  type Zone,
  type ZoneId,
} from "./world";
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
}

export function clearFailedModels(ids: AssetId[]) {
  ASSETS.filter((asset) => ids.includes(asset.id)).forEach((asset) =>
    useGLTF.clear(asset.url),
  );
  if (ids.includes("skills")) useTexture.clear(MATCAP_URL);
}

function configureBakedMaterials(mesh: Mesh) {
  const hasUv1 = Boolean(mesh.geometry.attributes.uv1);
  const materials = Array.isArray(mesh.material)
    ? mesh.material
    : [mesh.material];
  for (const mat of materials) {
    if (mat instanceof MeshStandardMaterial && mat.aoMap) {
      if (hasUv1) mat.aoMap.channel = 1;
      mat.aoMapIntensity = MathUtils.clamp(mat.aoMapIntensity || 0.62, 0.5, 0.72);
    }
  }
}

function Model({
  asset,
  report,
}: {
  asset: (typeof ASSETS)[number];
  report: Report;
}) {
  const { scene } = useGLTF(asset.url, DRACO_DECODER_PATH, true);
  const instance = useMemo(() => {
    const copy = scene.clone(true);
    copy.traverse((obj) => {
      if (obj instanceof Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        configureBakedMaterials(obj);
      }
    });
    return copy;
  }, [scene]);
  useEffect(() => report(asset.id, "ready"), [asset.id, report]);
  return <primitive object={instance} dispose={null} />;
}

function RiggedAvatarModel({
  asset,
  report,
  animation = "Idle",
  hidePlinth = false,
  timeScale = 1,
}: {
  asset: (typeof ASSETS)[number];
  report: Report;
  animation?: AvatarAnimation;
  hidePlinth?: boolean;
  timeScale?: number;
}) {
  const { scene, animations } = useGLTF(asset.url, DRACO_DECODER_PATH, true);
  const group = useRef<Group>(null);
  const previousAnimation = useRef<AvatarAnimation | null>(null);
  const instance = useMemo(() => {
    const copy = SkeletonUtils.clone(scene) as Group;
    copy.traverse((obj) => {
      if (
        hidePlinth &&
        (obj.name === "avatar_plinth" || obj.name === "avatar_plinth_riser")
      ) {
        obj.visible = false;
      }
      if (obj instanceof Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        if ("isSkinnedMesh" in obj && obj.isSkinnedMesh) {
          obj.frustumCulled = false;
        }
        configureBakedMaterials(obj);
      }
    });
    return copy;
  }, [scene, hidePlinth]);

  const { actions } = useAnimations(animations, group);

  useEffect(() => {
    const reducedMotion = prefersReducedMotion();
    const fadeDuration = reducedMotion ? 0 : 0.35;
    const prevName = previousAnimation.current;
    const prevAction = prevName ? actions[prevName] : undefined;
    const nextAction = actions[animation] ?? actions.Idle;

    if (prevAction && prevAction !== nextAction) {
      prevAction.fadeOut(fadeDuration);
    }
    if (nextAction) {
      nextAction.reset();
      if (animation === "Jump") {
        nextAction.setLoop(LoopOnce, 1);
        nextAction.clampWhenFinished = true;
      } else {
        nextAction.setLoop(LoopRepeat, Infinity);
        nextAction.clampWhenFinished = false;
      }
      nextAction.setEffectiveWeight(1);
      nextAction.setEffectiveTimeScale(reducedMotion ? 0 : timeScale);
      nextAction.fadeIn(fadeDuration).play();
    }
    previousAnimation.current = animation;
  }, [actions, animation, timeScale]);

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
  const { scene } = useGLTF(asset.url, DRACO_DECODER_PATH, true);
  const matcap = useTexture(MATCAP_URL);
  const animatedGroup = useRef<Group>(null);
  const kineticNode = useRef<Object3D | null>(null);
  const kineticBaseY = useRef(1.48);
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
        configureBakedMaterials(obj);
      }
    });
    const assembly = copy.getObjectByName("kinetic_assembly") ?? null;
    kineticNode.current = assembly;
    kineticBaseY.current = assembly ? assembly.position.y : 0;
    return copy;
  }, [scene, material]);
  useFrame(({ clock }) => {
    if (prefersReducedMotion()) return;
    const t = clock.elapsedTime;
    if (kineticNode.current) {
      kineticNode.current.position.y =
        kineticBaseY.current + Math.sin(t * 1.8) * 0.045;
      kineticNode.current.rotation.y = Math.sin(t * 0.8) * 0.22;
      return;
    }
    if (!animatedGroup.current) return;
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
        <RiggedAvatarModel
          asset={ASSETS[0]}
          report={() => {}}
          animation={animation}
          hidePlinth
        />
      </AssetBoundary>
    </group>
  );
}

/**
 * Architectural 7.2 × 6.2 zone pavilion stage: glowing rim, stone deck,
 * corner bollards, 3D extruded zone title and floating beacon marker.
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
  const rim = useRef<MeshStandardMaterial>(null);
  const { gl } = useThree();
  const reducedMotion = prefersReducedMotion();

  useEffect(() => {
    const canvas = gl.domElement;
    return () => setCanvasCursor(canvas, `stage-${zone.id}`, false);
  }, [gl, zone.id]);

  useFrame((_, delta) => {
    const level = active ? 1 : highlighted ? 0.6 : 0;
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

  return (
    <group
      name={`zone-${zone.id}`}
      position={zone.position}
      onClick={select}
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
      <RoundedBox
        args={[7.48, 0.16, 6.48]}
        radius={0.07}
        smoothness={1}
        bevelSegments={1}
        position={[0, -0.07, 0]}
        receiveShadow
      >
        <meshStandardMaterial
          ref={rim}
          color={zone.color}
          emissive={zone.color}
          emissiveIntensity={0.15}
          roughness={0.68}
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
          {zone.id === "projects" ? (
            <meshStandardMaterial color="#f6f0df" roughness={0.9} />
          ) : (
            <meshLambertMaterial color="#f6f0df" />
          )}
        </RoundedBox>
        {/* Corner architectural bollards */}
        {[
          [-3.28, -2.78],
          [3.28, -2.78],
          [-3.28, 2.78],
          [3.28, 2.78],
        ].map(([bx, bz], i) => (
          <group key={i} position={[bx, 0.08, bz]}>
            <mesh position={[0, 0.18, 0]}>
              <cylinderGeometry args={[0.1, 0.13, 0.36, 8]} />
              <meshLambertMaterial color="#193b36" />
            </mesh>
            <mesh position={[0, 0.4, 0]}>
              <sphereGeometry args={[0.1, 8, 6]} />
              <meshStandardMaterial color={zone.color} roughness={0.45} />
            </mesh>
          </group>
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
                  <meshStandardMaterial color={zone.color} roughness={0.45} />
                </mesh>
                <Suspense fallback={null}>
                  <Center position={[0, archHeight - 0.06, 0.11]}>
                    <Text3D
                      font={FONT_3D_URL}
                      size={0.21}
                      height={0.04}
                      curveSegments={2}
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
          <mesh ref={marker} castShadow>
            <octahedronGeometry args={[0.22, 0]} />
            <meshStandardMaterial
              color={zone.color}
              emissive={zone.color}
              emissiveIntensity={0.65}
              roughness={0.35}
              flatShading
            />
          </mesh>
        </Float>
      </group>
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
  return (
    <group name="portfolio-assets">
      {ASSETS.map((asset) => {
        const zone = ZONES.find((item) => item.id === asset.zone)!;
        const active = focus === zone.id;
        const model = (
          <AssetBoundary id={asset.id} report={report}>
            <Suspense fallback={<Placeholder />}>
              {asset.id === "skills" ? (
                <MatcapModel asset={asset} report={report} />
              ) : asset.id === "avatar" ? (
                <RiggedAvatarModel
                  asset={asset}
                  report={report}
                  animation="Idle"
                  timeScale={0.75}
                />
              ) : (
                <Model asset={asset} report={report} />
              )}
            </Suspense>
          </AssetBoundary>
        );

        return (
          <ZoneStage
            key={asset.id}
            zone={zone}
            active={active}
            highlighted={hovered === zone.id}
            onSelect={onSelect}
            onHover={onHover}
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
