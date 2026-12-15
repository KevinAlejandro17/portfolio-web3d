import { useEffect, useMemo, useRef } from "react";
import { useGLTF, useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import {
  Group,
  MeshMatcapMaterial,
  SRGBColorSpace,
  type Mesh,
  type MeshStandardMaterial,
} from "three";
import { ASSETS, DRACO_DECODER_PATH, MATCAP_URL } from "../assets";
import { prefersReducedMotion } from "../world";
import {
  NOOP_REPORT,
  configureMaterialRecord,
  type AssetReport,
} from "./utils";

const SKILLS_URL = ASSETS[2].url;

interface SkillsGLTF {
  nodes: {
    skills_plinth: Mesh;
    skills_dais: Mesh;
    ring_support: Mesh;
    cradle_arm_left: Mesh;
    cradle_arm_right: Mesh;
    knowledge_ring: Mesh;
    knowledge_inner_ring: Mesh;
    knowledge_core: Mesh;
  };
  materials: {
    Stone_PBR: MeshStandardMaterial;
    Gold_PBR: MeshStandardMaterial;
    Blue_PBR: MeshStandardMaterial;
    Accent_Matcap: MeshStandardMaterial;
  };
}

/** Declarative gltfjsx-style component for skills.glb with Matcap kinetic rings and core. */
export default function SkillsModel({
  report = NOOP_REPORT,
  active = false,
}: {
  report?: AssetReport;
  active?: boolean;
}) {
  const { nodes, materials } = useGLTF(
    SKILLS_URL,
    DRACO_DECODER_PATH,
    true,
  ) as unknown as SkillsGLTF;
  const matcap = useTexture(MATCAP_URL);
  const kineticRef = useRef<Group>(null);
  const innerRingRef = useRef<Mesh>(null);

  const copperMatcap = useMemo(() => {
    matcap.colorSpace = SRGBColorSpace;
    const mat = new MeshMatcapMaterial({ matcap });
    mat.name = "Copper_Matcap";
    return mat;
  }, [matcap]);

  useEffect(() => {
    configureMaterialRecord(materials);
    report("skills", "ready");
    return () => copperMatcap.dispose();
  }, [materials, copperMatcap, report]);

  useFrame(({ clock }) => {
    if (prefersReducedMotion()) return;
    const t = clock.elapsedTime;
    if (kineticRef.current) {
      kineticRef.current.position.y = 1.48 + Math.sin(t * 1.8) * 0.045;
      kineticRef.current.rotation.y =
        Math.sin(t * 0.8) * (active ? 0.34 : 0.22);
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.z = t * (active ? 0.55 : 0.28);
    }
  });

  return (
    <group name="skills-root" dispose={null}>
      <mesh
        name="skills_plinth"
        geometry={nodes.skills_plinth.geometry}
        material={materials.Stone_PBR}
        castShadow
        receiveShadow
      />
      <mesh
        name="skills_dais"
        geometry={nodes.skills_dais.geometry}
        material={materials.Stone_PBR}
        receiveShadow
      />
      <mesh
        name="ring_support"
        geometry={nodes.ring_support.geometry}
        material={materials.Gold_PBR}
        castShadow
        receiveShadow
      />
      <mesh
        name="cradle_arm_left"
        geometry={nodes.cradle_arm_left.geometry}
        material={materials.Gold_PBR}
        castShadow
        receiveShadow
      />
      <mesh
        name="cradle_arm_right"
        geometry={nodes.cradle_arm_right.geometry}
        material={materials.Gold_PBR}
        castShadow
        receiveShadow
      />
      <group ref={kineticRef} name="kinetic_assembly" position={[0, 1.48, 0]}>
        <mesh
          name="knowledge_ring"
          geometry={nodes.knowledge_ring.geometry}
          material={copperMatcap}
          castShadow
          receiveShadow
        />
        <mesh
          ref={innerRingRef}
          name="knowledge_inner_ring"
          geometry={nodes.knowledge_inner_ring.geometry}
          material={materials.Gold_PBR}
        />
        <mesh
          name="knowledge_core"
          geometry={nodes.knowledge_core.geometry}
          material={materials.Blue_PBR}
          castShadow
          receiveShadow
        />
      </group>
    </group>
  );
}
