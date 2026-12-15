import { Component, Suspense, useEffect, useMemo, useRef, type ReactNode } from "react";
import {
  Center,
  PositionalAudio,
  useGLTF,

  Text3D,
  useTexture,
} from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import {
  CanvasTexture,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  IcosahedronGeometry,
  InstancedMesh,
  MathUtils,
  Mesh,
  MeshLambertMaterial,
  MirroredRepeatWrapping,
  Object3D,
  PositionalAudio as ThreePositionalAudio,
  RepeatWrapping,
  RingGeometry,
  SRGBColorSpace,
  Vector2,
  type Texture,
} from "three";
import {
  FONT_3D_URL,
  PLAZA_AUDIO_URL,
  STONE_COLOR_URL,
  STONE_DISPLACEMENT_URL,
  STONE_NORMAL_URL,
  STONE_OCCLUSION_URL,
  STONE_ROUGHNESS_URL,
} from "./assets";
import {
  PLAZA_BEACON_FRAGMENT_SHADER,
  createPlazaBeaconMaterial,
} from "./shaders/PlazaBeaconShader";

import { usePortfolioStore } from "./store";
import { ZONES, prefersReducedMotion } from "./world";

const NOOP_RAYCAST = () => {};
const skipRaycast = (group: Object3D | null) => {
  group?.traverse((child) => {
    if (child instanceof Mesh) child.raycast = NOOP_RAYCAST;
  });
};

const STONE_NORMAL_SCALE = new Vector2(0.45, 0.45);

interface GroundPbrMaps {
  meadow: { map: Texture };
  plaza: { map: Texture };
  dais: { map: Texture; normalMap: Texture; aoMap: Texture };
  rock: {
    map: Texture;
    normalMap: Texture;
    roughnessMap: Texture;
    aoMap: Texture;
    displacementMap: Texture;
  };
  border: { map: Texture; displacementMap: Texture };
}

function configureClone<T extends Texture>(
  source: T,
  rx: number,
  ry: number,
  wrap: typeof RepeatWrapping | typeof MirroredRepeatWrapping,
  isColor = false,
): T {
  const tex = source.clone() as T;
  if (isColor) tex.colorSpace = SRGBColorSpace;
  tex.wrapS = wrap;
  tex.wrapT = wrap;
  tex.repeat.set(rx, ry);
  tex.needsUpdate = true;
  return tex;
}

function useStoneGroundMaps(): GroundPbrMaps {
  const raw = useTexture({
    map: STONE_COLOR_URL,
    normalMap: STONE_NORMAL_URL,
    roughnessMap: STONE_ROUGHNESS_URL,
    aoMap: STONE_OCCLUSION_URL,
    displacementMap: STONE_DISPLACEMENT_URL,
  });

  const cloned = useMemo<GroundPbrMaps>(
    () => ({
      meadow: {
        map: configureClone(raw.map, 9, 8, MirroredRepeatWrapping, true),
      },
      plaza: {
        map: configureClone(raw.map, 4, 4, RepeatWrapping, true),
      },
      dais: {
        map: configureClone(raw.map, 3, 3, RepeatWrapping, true),
        normalMap: configureClone(raw.normalMap, 3, 3, RepeatWrapping),
        aoMap: configureClone(raw.aoMap, 3, 3, RepeatWrapping),
      },
      rock: {
        map: configureClone(raw.map, 2, 2, MirroredRepeatWrapping, true),
        normalMap: configureClone(raw.normalMap, 2, 2, MirroredRepeatWrapping),
        roughnessMap: configureClone(raw.roughnessMap, 2, 2, MirroredRepeatWrapping),
        aoMap: configureClone(raw.aoMap, 2, 2, MirroredRepeatWrapping),
        displacementMap: configureClone(raw.displacementMap, 2, 2, MirroredRepeatWrapping),
      },
      border: {
        map: configureClone(raw.map, 12, 1, RepeatWrapping, true),
        displacementMap: configureClone(raw.displacementMap, 12, 1, RepeatWrapping),
      },
    }),
    [raw],
  );

  useEffect(() => {
    return () => {
      const textures: Texture[] = [
        cloned.meadow.map,
        cloned.plaza.map,
        cloned.dais.map,
        cloned.dais.normalMap,
        cloned.dais.aoMap,
        cloned.rock.map,
        cloned.rock.normalMap,
        cloned.rock.roughnessMap,
        cloned.rock.aoMap,
        cloned.rock.displacementMap,
        cloned.border.map,
        cloned.border.displacementMap,
      ];
      for (const tex of textures) tex.dispose();
    };
  }, [cloned]);

  return cloned;
}

class MediaErrorBoundary extends Component<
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

/** Spatial lighthouse chime controlled by store.muted (never auto-plays without user action). */
function PlazaAmbientAudioContent() {
  const soundRef = useRef<ThreePositionalAudio>(null);
  const muted = usePortfolioStore((s) => s.muted);
  const { gl } = useThree();

  useEffect(() => {
    gl.domElement.dataset.audioReady = "true";
    return () => {
      delete gl.domElement.dataset.audioReady;
    };
  }, [gl]);

  useEffect(() => {
    const sound = soundRef.current;
    if (!sound) return;
    if (muted) {
      try {
        if (sound.isPlaying) sound.pause();
      } catch {
        // Ignore pause errors when AudioContext was never resumed.
      }
      return;
    }
    try {
      const ctx = sound.context;
      if (ctx && ctx.state === "suspended") {
        void ctx.resume().catch(() => {});
      }
      sound.setVolume(0.3);
      if (sound.buffer && !sound.isPlaying) {
        sound.play();
      }
    } catch {
      // Ignore playback errors in environments without audio hardware.
    }
  }, [muted]);

  return (
    <PositionalAudio
      ref={soundRef}
      url={PLAZA_AUDIO_URL}
      distance={8}
      loop
      autoplay={false}
    />
  );
}

// Shared, module-level geometry keeps the decorative props cheap.
// Matte landscape surfaces use MeshLambertMaterial to avoid redundant per-pixel PMREM/LTC work across 1.4M background pixels.
const trunk = new CylinderGeometry(0.08, 0.12, 0.7, 6);
const foliage = new ConeGeometry(0.65, 1.45, 7);
const rock = new IcosahedronGeometry(0.36, 1);
const trunkMaterial = new MeshLambertMaterial({ color: "#8a6f55" });
const fallbackRockMaterial = new MeshLambertMaterial({
  color: "#cfc6b0",
  flatShading: true,
});
const leafMaterials = ["#7f9a7d", "#6a8c72", "#93ad8a"].map(
  (color) => new MeshLambertMaterial({ color, flatShading: true }),
);

const TREES: [number, number, number][] = [
  [-4.6,-2,1.25], [-4,-3.4,1.6], [-5.1,-0.8,0.8], [4.4,-2.8,1.55], [5,-1.4,1], [3.2,-4,0.82],
  ...ZONES.flatMap(({position:[x,,z]}): [number,number,number][] => [
    [x-4,z-1,1.2], [x-4.3,z+0.3,0.75], [x+4,z-1.35,1.45], [x+4.35,z,0.88]
  ])
];
const ROCKS: [number, number, number][] = [
  [-5,1,1.4],[-4.6,1.45,0.75],[4.9,1.35,1.5],[5.2,0.6,0.8],
  ...ZONES.flatMap(({position:[x,,z]}): [number,number,number][] => [
    [x+4,z+1.35,1.2],[x-4,z+1.55,0.8]
  ])
];

function TreesAndRocks({ rockMaps }: { rockMaps?: GroundPbrMaps["rock"] }) {
  const trunkRef = (mesh: InstancedMesh | null) => {
    if (!mesh) return;
    const dummy = new Object3D();
    TREES.forEach(([x, z, s], i) => {
      dummy.position.set(x, -0.1 + 0.35 * s, z);
      dummy.rotation.set(0, i * 1.7, 0);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  const lowLeafRefs = [0, 1, 2].map((groupIdx) => (mesh: InstancedMesh | null) => {
    if (!mesh) return;
    const dummy = new Object3D();
    let idx = 0;
    TREES.forEach(([x, z, s], i) => {
      if (i % 3 !== groupIdx) return;
      dummy.position.set(x, -0.1 + 1.25 * s, z);
      dummy.rotation.set(0, i * 1.7, 0);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx++, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
  const topLeafRefs = [0, 1, 2].map((groupIdx) => (mesh: InstancedMesh | null) => {
    if (!mesh) return;
    const dummy = new Object3D();
    let idx = 0;
    TREES.forEach(([x, z, s], i) => {
      if ((i + 1) % 3 !== groupIdx) return;
      dummy.position.set(x, -0.1 + 1.9 * s, z);
      dummy.rotation.set(0, i * 1.7, 0);
      dummy.scale.setScalar(s * 0.72);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx++, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
  const rockRef = (mesh: InstancedMesh | null) => {
    if (!mesh) return;
    const dummy = new Object3D();
    ROCKS.forEach(([x, z, s], i) => {
      dummy.position.set(x, -0.02, z);
      dummy.rotation.set(0, i * 1.3, 0);
      dummy.scale.set(s, s * 0.72, s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  const lowCounts = [0, 1, 2].map((g) => TREES.filter((_, i) => i % 3 === g).length);
  const topCounts = [0, 1, 2].map((g) => TREES.filter((_, i) => (i + 1) % 3 === g).length);

  return (
    <group ref={skipRaycast}>
      <instancedMesh ref={trunkRef} args={[trunk, trunkMaterial, TREES.length]} />
      {[0, 1, 2].map((g) => (
        <instancedMesh
          key={`low-${g}`}
          ref={lowLeafRefs[g]}
          args={[foliage, leafMaterials[g], lowCounts[g]]}
          castShadow
          receiveShadow
        />
      ))}
      {[0, 1, 2].map((g) => (
        <instancedMesh
          key={`top-${g}`}
          ref={topLeafRefs[g]}
          args={[foliage, leafMaterials[g], topCounts[g]]}
        />
      ))}
      {rockMaps ? (
        <instancedMesh ref={rockRef} args={[rock, undefined, ROCKS.length]} receiveShadow>
          <meshStandardMaterial
            color="#d8cfba"
            map={rockMaps.map}
            normalMap={rockMaps.normalMap}
            normalScale={STONE_NORMAL_SCALE}
            roughnessMap={rockMaps.roughnessMap}
            aoMap={rockMaps.aoMap}
            aoMapIntensity={0.55}
            displacementMap={rockMaps.displacementMap}
            displacementScale={0.07}
            displacementBias={-0.025}
            roughness={0.88}
            metalness={0.02}
          />
        </instancedMesh>
      ) : (
        <instancedMesh
          ref={rockRef}
          args={[rock, fallbackRockMaterial, ROCKS.length]}
          receiveShadow
        />
      )}
    </group>
  );
}

function CurvedBench({ x, z }: { x: number; z: number }) {
  const rotationY = Math.atan2(-x, -z);
  return (
    <group position={[x, 0.02, z]} rotation={[0, rotationY, 0]}>
      {[-0.5, 0.5].map((lx) => (
        <mesh key={lx} position={[lx, 0.2, 0.05]}>
          <boxGeometry args={[0.18, 0.36, 0.38]} />
          <meshLambertMaterial color="#193b36" />
        </mesh>
      ))}
      <mesh position={[0, 0.4, 0.06]}>
        <boxGeometry args={[1.65, 0.14, 0.46]} />
        <meshLambertMaterial color="#f4ecda" />
      </mesh>
      <mesh position={[0, 0.58, -0.13]}>
        <boxGeometry args={[1.65, 0.24, 0.08]} />
        <meshLambertMaterial color="#193b36" />
      </mesh>
    </group>
  );
}

/** Botanical garden lantern post framing the plaza perimeter. */
function GardenLantern({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0.02, z]}>
      <mesh position={[0, 0.1, 0]}>
        <cylinderGeometry args={[0.18, 0.24, 0.2, 8]} />
        <meshLambertMaterial color="#cfc4ac" />
      </mesh>
      <mesh position={[0, 0.92, 0]}>
        <cylinderGeometry args={[0.05, 0.075, 1.5, 8]} />
        <meshLambertMaterial color="#193b36" />
      </mesh>
      <mesh position={[0, 1.78, 0]}>
        <cylinderGeometry args={[0.16, 0.14, 0.26, 6]} />
        <meshLambertMaterial
          color="#fdfcf7"
          emissive="#f4d28b"
          emissiveIntensity={0.85}
        />
      </mesh>
      <mesh position={[0, 1.98, 0]}>
        <coneGeometry args={[0.24, 0.18, 6]} />
        <meshLambertMaterial color="#193b36" />
      </mesh>
    </group>
  );
}

const PLAZA_BENCHES: [number, number][] = [
  [-1.55, -3.25],
  [1.55, -3.25],
  [-3.1, 2.2],
  [3.1, 2.2],
];

const PLAZA_LANTERNS: [number, number][] = [
  [-3.95, 0],
  [3.95, 0],
  [-1.25, 3.85],
  [1.25, 3.85],
];

/** Custom GLSL cartographic aura rings around the central lighthouse & dais. */
function PlazaBeaconAura() {
  const rendererBackend = usePortfolioStore((s) => s.rendererBackend);
  const { gl } = useThree();
  const reducedMotion = prefersReducedMotion();

  const material = useMemo(() => createPlazaBeaconMaterial(), []);

  useEffect(() => {
    gl.domElement.dataset.plazaShader =
      rendererBackend === "webgpu"
        ? "webgpu-fallback"
        : PLAZA_BEACON_FRAGMENT_SHADER.length > 0
          ? "active"
          : "inactive";
    return () => {
      delete gl.domElement.dataset.plazaShader;
      material.dispose();
    };
  }, [gl, material, rendererBackend]);

  useFrame(({ clock }, delta) => {
    const { lighting, quality } = usePortfolioStore.getState();
    const isEvening = lighting === "evening";
    const isLow = quality === "low";
    const uniforms = material.uniforms;
    uniforms.uTime.value = reducedMotion ? 0 : clock.elapsedTime;
    uniforms.uEvening.value = MathUtils.damp(
      uniforms.uEvening.value,
      isEvening ? 1 : 0,
      5,
      delta,
    );
    uniforms.uIntensity.value = MathUtils.damp(
      uniforms.uIntensity.value,
      isEvening ? 0.52 : 0.36,
      5,
      delta,
    );
    uniforms.uLowQuality.value = isLow ? 1 : 0;
  });

  if (rendererBackend === "webgpu") {
    return (
      <group name="plaza-beacon-aura" ref={skipRaycast}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.097, 0]}>
          <ringGeometry args={[1.62, 2.78, 48]} />
          <meshBasicMaterial
            color="#d9ba71"
            transparent
            opacity={0.22}
            depthWrite={false}
            side={DoubleSide}
          />
        </mesh>
      </group>
    );
  }

  return (
    <group name="plaza-beacon-aura" ref={skipRaycast}>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.097, 0]}
        renderOrder={1}
        material={material}
      >
        <ringGeometry args={[1.62, 2.78, 64]} />
      </mesh>

    </group>
  );
}

function Plaza({
  plazaMaps,
  daisMaps,
}: {
  plazaMaps?: GroundPbrMaps["plaza"];
  daisMaps?: GroundPbrMaps["dais"];
}) {
  const arcs = useMemo(
    () =>
      ZONES.map((zone) => {
        const angle = Math.atan2(-zone.position[2], zone.position[0]);
        return {
          zone,
          geometry: new RingGeometry(2.1, 2.55, 40, 1, angle - 0.52, 1.04),
        };
      }),
    [],
  );

  useEffect(() => () => arcs.forEach((a) => a.geometry.dispose()), [arcs]);



  return (
    <group
      name="plaza"
      onClick={(event) => {
        if (event.delta > 6) return;
        event.stopPropagation();
        usePortfolioStore.getState().clearSelection();
      }}
      onContextMenu={(event) => {
        event.stopPropagation();
        event.nativeEvent.preventDefault();
        const state = usePortfolioStore.getState();
        if (state.focus || state.activeProp) {
          state.clearSelection();
        } else if (state.mode === "orbit") {
          state.resetWorld();
        }
      }}
    >
      {/* Outer stepped terrace (radius 4.2m, diameter 8.4m) */}
      <mesh position={[0, -0.03, 0]} receiveShadow>
        <cylinderGeometry args={[4.2, 4.38, 0.14, 40]} />
        {plazaMaps ? (
          <meshLambertMaterial color="#efe7d3" map={plazaMaps.map} />
        ) : (
          <meshLambertMaterial color="#ebe3cd" />
        )}
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.042, 0]}>
        <ringGeometry args={[4.02, 4.2, 40]} />
        <meshLambertMaterial color="#c9bea2" side={DoubleSide} />
      </mesh>
      {/* Inner upper stone dais */}
      <mesh position={[0, 0.05, 0]} receiveShadow>
        <cylinderGeometry args={[3.2, 3.35, 0.08, 40]} />
        {daisMaps ? (
          <meshLambertMaterial
            color="#f8f3e8"
            map={daisMaps.map}
            normalMap={daisMaps.normalMap}
            normalScale={STONE_NORMAL_SCALE}
            aoMap={daisMaps.aoMap}
            aoMapIntensity={0.44}
          />
        ) : (
          <meshLambertMaterial color="#f5efe1" />
        )}
      </mesh>
      {/* Cartographic meridian rings */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.093, 0]}>
        <ringGeometry args={[2.8, 2.86, 48]} />
        <meshLambertMaterial color="#465a4f" side={DoubleSide} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.093, 0]}>
        <ringGeometry args={[1.78, 1.84, 40]} />
        <meshLambertMaterial color="#9fb0a2" side={DoubleSide} />
      </mesh>
      {/* Zone compass arcs */}
      {arcs.map(({ zone, geometry }) => (
        <mesh
          key={zone.id}
          geometry={geometry}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.095, 0]}
        >
          <meshLambertMaterial
            color={zone.color}
            emissive={zone.color}
            emissiveIntensity={0.28}
            side={DoubleSide}
          />
        </mesh>
      ))}
      <PlazaBeaconAura />
      <group position={[0, 2.06, -0.35]} rotation={[-0.56, 0, 0]}>
        <Suspense fallback={null}>
          {["Kevin", "Abadia"].map((name, i) => (
            <Center key={name} position={[0, i ? -0.93 : 0.93, 0]}>
              <Text3D raycast={NOOP_RAYCAST} font={FONT_3D_URL} size={1.42} height={0.48} curveSegments={6}
                bevelEnabled bevelSize={0.035} bevelThickness={0.035} bevelSegments={2} castShadow>
                {name}
                <meshLambertMaterial attach="material-0" color="#073842" />
                <meshStandardMaterial attach="material-1" color="#df843a" roughness={0.52} />
              </Text3D>
            </Center>
          ))}
        </Suspense>
        <MediaErrorBoundary>
          <Suspense fallback={null}><PlazaAmbientAudioContent /></Suspense>
        </MediaErrorBoundary>
      </group>
      {PLAZA_BENCHES.map(([bx, bz], i) => (
        <CurvedBench key={i} x={bx} z={bz} />
      ))}
      {PLAZA_LANTERNS.map(([lx, lz], i) => (
        <GardenLantern key={i} x={lx} z={lz} />
      ))}
    </group>
  );
}

/** Each floating island has its own grass shelf, exposed strata and basalt keel. */
function Island({ radius, maps }: { radius: number; maps?: GroundPbrMaps }) {
  return (
    <group scale={[radius, radius, radius]} position={[0,-0.1,0]}>
      <mesh position={[0,-0.04,0]} receiveShadow castShadow>
        <cylinderGeometry args={[1,1.015,0.08,18]} />
        <meshLambertMaterial color="#a6c78e" map={maps?.meadow.map} flatShading />
      </mesh>
      <mesh position={[0,-0.145,0]} castShadow>
        <cylinderGeometry args={[1.01,0.93,0.14,18]} />
        <meshLambertMaterial color="#dbb98a" map={maps?.border.map} flatShading />
      </mesh>
      <mesh position={[0,-0.345,0]}>
        <cylinderGeometry args={[0.97,0.72,0.28,9]} />
        <meshLambertMaterial color="#957762" flatShading />
      </mesh>
      <mesh position={[0,-0.71,0]}>
        <cylinderGeometry args={[0.72,0.14,0.46,9]} />
        <meshLambertMaterial color="#65565a" flatShading />
      </mesh>
      {Array.from({length:9}, (_,i) => {
        const a = (i + 0.5) * 2 * Math.PI / 9;
        return (
          <mesh key={i} position={[0.69*Math.sin(a),-0.4,0.69*Math.cos(a)]}
            scale={[0.3,0.28 + (i*7 % 5)*0.065,0.28]} rotation={[0,a,0.15]}>
            <dodecahedronGeometry args={[1]} />
            <meshLambertMaterial color={i%2 ? "#84695a" : "#a08469"} flatShading />
          </mesh>
        );
      })}
    </group>
  );
}

function seaTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1024;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#23afbf";
  ctx.fillRect(0, 0, 1024, 1024);
  let seed = 71;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 620; i++) {
    const x = random() * 1024;
    const y = random() * 1024;
    const large = i < 330;
    ctx.fillStyle = large ? (i % 2 ? "#007cb811" : "#87ffe211") : "#dfffff80";
    const rx = large ? random() * 105 : 2 + random() * 14;
    const ry = large ? random() * 36 : 1 + random() * 1.9;
    // Wrap strokes that cross a tile edge.
    for (const dx of [0, x > 512 ? -1024 : 1024]) {
      for (const dy of [0, y > 512 ? -1024 : 1024]) {
        ctx.beginPath();
        ctx.ellipse(x + dx, y + dy, rx, ry, -.08, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(8, 8);
  return texture;
}

function Coast() {
  const { nodes } = useGLTF("/assets/models/coast.glb");
  const geometry = (nodes.Orchards as Mesh).geometry;
  const sea = useMemo(seaTexture, []);
  useEffect(() => () => sea.dispose(), [sea]);
  return (
    <group ref={skipRaycast}>
      <mesh geometry={geometry} receiveShadow castShadow>
        <meshStandardMaterial vertexColors flatShading roughness={1} envMapIntensity={0.18} />
      </mesh>
      <mesh position={[0,-1.72,0]} rotation={[-Math.PI/2,0,0]} receiveShadow>
        <planeGeometry args={[240,240]} />
        <meshLambertMaterial map={sea} />
      </mesh>
    </group>
  );
}

function GroundStructure({ maps }: { maps?: GroundPbrMaps }) {
  const fallback = (
    <group ref={skipRaycast}>
        <Island radius={6.35} maps={maps} />
        {ZONES.map(zone => (
          <group key={zone.id} position={zone.position}>
            <Island radius={5.1} maps={maps} />
          </group>
        ))}
      <TreesAndRocks rockMaps={maps?.rock} />
    </group>
  );
  return (
    <group name="archipelago">
      <group ref={skipRaycast}>
        <TextureErrorBoundary fallback={fallback}>
          <Suspense fallback={fallback}>
            <Coast />
          </Suspense>
        </TextureErrorBoundary>
        <mesh position={[0,0,4.55]} receiveShadow>
          <cylinderGeometry args={[1.43,1.5,0.22,32]} />
          <meshLambertMaterial color="#294b45" />
        </mesh>
        <mesh position={[0,0.12,4.55]} rotation={[-Math.PI/2,0,0]}>
          <ringGeometry args={[1.18,1.26,48]} />
          <meshBasicMaterial color="#ffcd75" />
        </mesh>
      </group>
      <Plaza plazaMaps={maps?.plaza} daisMaps={maps?.dais} />

    </group>
  );
}

function GroundWithPbr() {
  const maps = useStoneGroundMaps();
  return <GroundStructure maps={maps} />;
}

class TextureErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export default function Ground() {
  return (
    <TextureErrorBoundary fallback={<GroundStructure />}>
      <Suspense fallback={<GroundStructure />}>
        <GroundWithPbr />
      </Suspense>
    </TextureErrorBoundary>
  );
}
