import { Component, Suspense, useEffect, useMemo, useRef, type ReactNode } from "react";
import {
  Center,
  Float,
  PositionalAudio,
  RoundedBox,
  Text3D,
  useTexture,
} from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import {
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
import { BOUNDARIES } from "./physics";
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
  walkway: { map: Texture };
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
      walkway: {
        map: configureClone(raw.map, 1, 1, RepeatWrapping, true),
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
        cloned.walkway.map,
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

// [x, z, scale] — kept along the outer rim of the 30 × 26 island so platforms, sightlines and walkways stay clear.
const TREES: [number, number, number][] = [
  [-12.8, -10.5, 1.35],
  [-11.6, -10.9, 1.0],
  [-12.9, -7.2, 1.15],
  [-12.9, -2.1, 1.05],
  [-12.8, 2.3, 1.1],
  [-12.7, 8.6, 1.2],
  [-11.4, 10.7, 0.95],
  [12.7, -10.5, 1.25],
  [11.4, -10.9, 0.95],
  [12.9, -6.8, 1.1],
  [12.9, -1.6, 1.0],
  [12.8, 2.2, 1.05],
  [12.6, 9.2, 1.15],
  [-5.6, -10.8, 1.1],
  [-2.8, -11.0, 0.9],
  [2.7, -11.0, 0.95],
  [5.4, -10.8, 1.15],
  [-4.8, 10.8, 0.85],
  [4.8, 10.8, 0.85],
];
const ROCKS: [number, number, number][] = [
  [-9.8, -10.8, 0.9],
  [9.6, -10.8, 0.85],
  [-12.8, 0.2, 0.8],
  [12.8, 0.4, 0.85],
  [-9.5, 10.8, 0.85],
  [9.5, 10.8, 0.9],
  [-3.8, -10.6, 0.7],
  [3.9, -10.6, 0.75],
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

/** Wide cobblestone avenues linking the central plaza with all 4 sections and the south gate. */
function Walkways({ maps }: { maps?: GroundPbrMaps["walkway"] }) {
  const tiles = useMemo(() => {
    const result: { x: number; z: number; r: number }[] = [];
    // Diagonal avenues from plaza perimeter (r = 4.2) toward each corner pavilion.
    ZONES.forEach((zone, zIndex) => {
      const len = Math.hypot(zone.position[0], zone.position[2]);
      const ux = zone.position[0] / len;
      const uz = zone.position[2] / len;
      const px = -uz;
      const pz = ux;
      for (let d = 4.25, n = 0; d <= 7.25; d += 0.62, n++) {
        for (const side of [-0.54, 0, 0.54]) {
          const jitter = (n % 2 ? 0.05 : -0.05) + (side === 0 ? 0.02 : 0);
          const lateral = side + jitter;
          result.push({
            x: ux * d + px * lateral,
            z: uz * d + pz * lateral,
            r: Math.atan2(ux, uz) + ((n * 19 + zIndex * 7) % 9) * 0.025,
          });
        }
      }
    });
    // South avenue from plaza (z = 4.25) straight to the entrance gate (z = 11.1).
    for (let z = 4.25, n = 0; z <= 11.05; z += 0.6, n++) {
      for (const side of [-0.56, 0, 0.56]) {
        result.push({
          x: side + (n % 2 ? 0.04 : -0.04),
          z,
          r: ((n * 23 + side * 30) % 11) * 0.02,
        });
      }
    }
    return result;
  }, []);

  const ref = (mesh: InstancedMesh | null) => {
    if (!mesh) return;
    const dummy = new Object3D();
    tiles.forEach((tile, index) => {
      dummy.position.set(tile.x, -0.055, tile.z);
      dummy.rotation.set(0, tile.r, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };

  return (
    <group ref={skipRaycast}>
      <instancedMesh ref={ref} args={[undefined, undefined, tiles.length]} receiveShadow>
        <boxGeometry args={[0.5, 0.08, 0.5]} />
        {maps ? (
          <meshLambertMaterial color="#f6efe0" map={maps.map} />
        ) : (
          <meshLambertMaterial color="#f6efe0" />
        )}
      </instancedMesh>
    </group>
  );
}

/** Curved stone bench seated along the plaza rim facing the central monument. */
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
  [-1.55, 3.25],
  [1.55, 3.25],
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
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 3.04, 0]}
        renderOrder={1}
        material={material}
      >
        <ringGeometry args={[0.55, 0.94, 48]} />
      </mesh>
    </group>
  );
}

/** Grand central plaza (r = 4.2m): stepped stone terrace, compass arcs, planter (r = 1.6m), tall monument (~3.4m). */
function Plaza({
  plazaMaps,
  daisMaps,
}: {
  plazaMaps?: GroundPbrMaps["plaza"];
  daisMaps?: GroundPbrMaps["dais"];
}) {
  const astrolabe = useRef<Mesh>(null);
  const reducedMotion = prefersReducedMotion();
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

  useFrame(({ clock }) => {
    if (astrolabe.current && !reducedMotion) {
      astrolabe.current.rotation.y = clock.elapsedTime * 0.55;
      astrolabe.current.rotation.x = Math.sin(clock.elapsedTime * 0.6) * 0.22;
    }
  });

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
      {/* Central planter (r = 1.6m) matching single CylinderCollider args={[0.3, 1.55]} */}
      <mesh position={[0, 0.19, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.6, 1.66, 0.28, 36]} />
        <meshLambertMaterial color="#d9cfba" />
      </mesh>
      <mesh position={[0, 0.21, 0]} receiveShadow>
        <cylinderGeometry args={[1.46, 1.48, 0.3, 36]} />
        <meshLambertMaterial color="#6e9072" />
      </mesh>
      {[
        [-1.02, -0.62, 0.24],
        [1.02, -0.62, 0.22],
        [-0.95, 0.68, 0.22],
        [0.95, 0.68, 0.24],
      ].map(([sx, sz, sr], idx) => (
        <mesh key={idx} position={[sx, 0.38, sz]}>
          <dodecahedronGeometry args={[sr, 0]} />
          <meshLambertMaterial color={idx % 2 ? "#7fa083" : "#90ad8b"} flatShading />
        </mesh>
      ))}
      {/* Tall central lighthouse monument (~3.4m) + spatial PositionalAudio */}
      <mesh position={[0, 0.48, 0]} receiveShadow>
        <cylinderGeometry args={[0.56, 0.72, 0.36, 8]} />
        <meshLambertMaterial color="#193b36" />
      </mesh>
      <mesh position={[0, 0.76, 0]} receiveShadow>
        <cylinderGeometry args={[0.42, 0.52, 0.22, 8]} />
        <meshLambertMaterial color="#f5efe1" />
      </mesh>
      <mesh position={[0, 1.62, 0]} castShadow>
        <cylinderGeometry args={[0.18, 0.32, 1.55, 8]} />
        <meshStandardMaterial color="#193b36" roughness={0.5} metalness={0.28} />
      </mesh>
      {[0.92, 1.65, 2.34].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <cylinderGeometry args={[0.28, 0.28, 0.08, 10]} />
          <meshStandardMaterial color="#d9ba71" roughness={0.26} metalness={0.72} />
        </mesh>
      ))}
      <mesh position={[0, 2.48, 0]} castShadow>
        <cylinderGeometry args={[0.38, 0.24, 0.14, 8]} />
        <meshStandardMaterial color="#193b36" roughness={0.42} metalness={0.35} />
      </mesh>
      {/* Floating crystal inside Drei Float (peak ~3.45m) */}
      <group position={[0, 3.04, 0]}>
        <Float
          enabled={!reducedMotion}
          speed={1.8}
          rotationIntensity={0.45}
          floatIntensity={0.45}
          floatingRange={[-0.08, 0.08]}
        >
          <mesh castShadow>
            <octahedronGeometry args={[0.4, 0]} />
            <meshStandardMaterial
              color="#f4cb96"
              emissive="#e7a978"
              emissiveIntensity={0.95}
              roughness={0.32}
              flatShading
            />
          </mesh>
        </Float>
        <mesh ref={astrolabe} rotation={[Math.PI / 3, 0, 0]}>
          <torusGeometry args={[0.62, 0.032, 10, 36]} />
          <meshStandardMaterial color="#d9ba71" roughness={0.22} metalness={0.8} />
        </mesh>
        <MediaErrorBoundary>
          <Suspense fallback={null}>
            <PlazaAmbientAudioContent />
          </Suspense>
        </MediaErrorBoundary>
      </group>
      {/* Carved 3D plaza nameplate */}
      <mesh position={[0, 0.72, 0.62]}>
        <boxGeometry args={[1.45, 0.38, 0.12]} />
        <meshLambertMaterial color="#193b36" />
      </mesh>
      <Suspense fallback={null}>
        <Center position={[0, 0.72, 0.7]}>
          <Text3D
            font={FONT_3D_URL}
            size={0.17}
            height={0.04}
            curveSegments={1}
            bevelEnabled
            bevelThickness={0.01}
            bevelSize={0.008}
            bevelSegments={1}
            raycast={NOOP_RAYCAST}
          >
            ATLAS 3D
            <meshLambertMaterial color="#faf8f1" />
          </Text3D>
        </Center>
      </Suspense>
      {PLAZA_BENCHES.map(([bx, bz], i) => (
        <CurvedBench key={i} x={bx} z={bz} />
      ))}
      {PLAZA_LANTERNS.map(([lx, lz], i) => (
        <GardenLantern key={i} x={lx} z={lz} />
      ))}
    </group>
  );
}

/** Entrance gate on the south walkway [0, -0.1, 11.2], tall enough for third-person sightlines underneath. */
function Gate() {
  return (
    <group name="gate" position={[0, -0.1, 11.2]} ref={skipRaycast}>
      {[-1.75, 1.75].map((x, idx) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 0.2, 0]} receiveShadow>
            <boxGeometry args={[0.48, 0.4, 0.48]} />
            <meshLambertMaterial color="#d9cfba" />
          </mesh>
          <mesh position={[0, 2.15, 0]} castShadow>
            <boxGeometry args={[0.24, 3.9, 0.24]} />
            <meshLambertMaterial color="#193b36" />
          </mesh>
          {/* Open botanical DoubleSide hanging pennant on each gate pillar */}
          <mesh
            position={[idx === 0 ? -0.34 : 0.34, 3.05, 0]}
            rotation={[0, idx === 0 ? 0.12 : -0.12, 0]}
          >
            <planeGeometry args={[0.44, 1.45]} />
            <meshLambertMaterial
              color={idx === 0 ? "#6a9e8d" : "#b55e3d"}
              side={DoubleSide}
            />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 4.18, 0]} castShadow>
        <boxGeometry args={[4.2, 0.24, 0.36]} />
        <meshLambertMaterial color="#b55e3d" />
      </mesh>
      <mesh position={[0, 3.86, 0]}>
        <boxGeometry args={[3.5, 0.1, 0.18]} />
        <meshLambertMaterial color="#193b36" />
      </mesh>
      <mesh position={[0, 4.54, 0]} castShadow>
        <boxGeometry args={[3.2, 0.44, 0.22]} />
        <meshLambertMaterial color="#193b36" />
      </mesh>
      <Suspense fallback={null}>
        <Center position={[0, 4.54, 0.14]}>
          <Text3D
            font={FONT_3D_URL}
            size={0.22}
            height={0.04}
            curveSegments={1}
            bevelEnabled
            bevelThickness={0.01}
            bevelSize={0.008}
            bevelSegments={1}
            raycast={NOOP_RAYCAST}
          >
            BIENVENIDA
            <meshLambertMaterial color="#faf8f1" />
          </Text3D>
        </Center>
      </Suspense>
    </group>
  );
}

/** Subdivided outer stone ledge with displacementMap outside the walkable bounds. */
function PeripheralStoneLedges({ borderMaps }: { borderMaps: GroundPbrMaps["border"] }) {
  return (
    <group name="island-stone-rim" ref={skipRaycast}>
      {[-12.05, 12.05].map((z, i) => (
        <mesh
          key={`ns-${i}`}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, -0.09, z]}
        >
          <planeGeometry args={[28.2, 0.72, 16, 2]} />
          <meshLambertMaterial
            color="#d8cfba"
            map={borderMaps.map}
            displacementMap={borderMaps.displacementMap}
            displacementScale={0.055}
            displacementBias={-0.02}
          />
        </mesh>
      ))}
      {[-14.05, 14.05].map((x, i) => (
        <mesh
          key={`ew-${i}`}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[x, -0.09, 0]}
        >
          <planeGeometry args={[0.72, 23.4, 2, 16]} />
          <meshLambertMaterial
            color="#d8cfba"
            map={borderMaps.map}
            displacementMap={borderMaps.displacementMap}
            displacementScale={0.055}
            displacementBias={-0.02}
          />
        </mesh>
      ))}
    </group>
  );
}

function GroundStructure({ maps }: { maps?: GroundPbrMaps }) {
  return (
    <group name="ground">
      <group ref={skipRaycast}>
        {BOUNDARIES.map((wall) => (
          <mesh
            key={wall.id}
            position={[wall.position[0], -0.02, wall.position[2]]}
            receiveShadow
          >
            <boxGeometry args={[wall.half[0] * 2, 0.18, wall.half[2] * 2]} />
            <meshLambertMaterial color="#678266" />
          </mesh>
        ))}
        <RoundedBox
          args={[30, 0.6, 26]}
          radius={0.24}
          smoothness={1}
          bevelSegments={1}
          position={[0, -0.4, 0]}
        >
          <meshLambertMaterial color="#d4cab2" />
        </RoundedBox>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.095, 0]} receiveShadow>
          <planeGeometry args={[28.4, 24.4]} />
          {maps ? (
            <meshLambertMaterial color="#b4c8a6" map={maps.meadow.map} />
          ) : (
            <meshLambertMaterial color="#a8bc9c" />
          )}
        </mesh>
        <RoundedBox
          args={[28.6, 0.85, 24.6]}
          radius={0.32}
          smoothness={1}
          bevelSegments={1}
          position={[0, -1.12, 0]}
        >
          <meshLambertMaterial color="#cdb995" />
        </RoundedBox>
        <RoundedBox
          args={[26.8, 0.7, 22.8]}
          radius={0.28}
          smoothness={1}
          bevelSegments={1}
          position={[0, -1.88, 0]}
        >
          <meshLambertMaterial color="#b49c78" />
        </RoundedBox>
        <mesh
          position={[0, -4.9, 0]}
          rotation={[Math.PI, Math.PI / 4, 0]}
          scale={[1, 1, 0.86]}
        >
          <coneGeometry args={[17.8, 5.4, 4, 1]} />
          <meshLambertMaterial color="#9f8865" flatShading />
        </mesh>
        <mesh position={[3.4, -6.2, -2.2]} rotation={[Math.PI, 0.35, 0]}>
          <coneGeometry args={[4.2, 4.0, 5, 1]} />
          <meshLambertMaterial color="#8e7859" flatShading />
        </mesh>
        <mesh position={[-4.2, -5.8, 2.6]} rotation={[Math.PI, -0.45, 0]}>
          <coneGeometry args={[3.4, 3.2, 5, 1]} />
          <meshLambertMaterial color="#968060" flatShading />
        </mesh>
      </group>
      {maps && <PeripheralStoneLedges borderMaps={maps.border} />}
      <Walkways maps={maps?.walkway} />
      <Plaza plazaMaps={maps?.plaza} daisMaps={maps?.dais} />
      <Gate />
      <TreesAndRocks rockMaps={maps?.rock} />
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

/** Expanded floating island (30 × 26): meadow slab, PBR stone plaza/walkways/rocks, displaced rim, and spatial audio. */
export default function Ground() {
  return (
    <TextureErrorBoundary fallback={<GroundStructure />}>
      <Suspense fallback={<GroundStructure />}>
        <GroundWithPbr />
      </Suspense>
    </TextureErrorBoundary>
  );
}
