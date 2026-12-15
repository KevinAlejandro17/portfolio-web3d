import { useEffect, useRef } from "react";
import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import type { Group, Mesh, MeshStandardMaterial } from "three";
import { ASSETS, DRACO_DECODER_PATH } from "../assets";
import { prefersReducedMotion } from "../world";
import {
  NOOP_REPORT,
  configureMaterialRecord,
  type AssetReport,
} from "./utils";

const CONTACT_URL = ASSETS[3].url;

interface ContactGLTF {
  nodes: {
    contact_plinth: Mesh;
    contact_plinth_riser: Mesh;
    mail_post_left: Mesh;
    mail_post_right: Mesh;
    mail_box: Mesh;
    mail_roof_trim: Mesh;
    mail_slot: Mesh;
    envelope: Mesh;
    envelope_fold_left: Mesh;
    envelope_fold_right: Mesh;
    wax_seal: Mesh;
  };
  materials: {
    Stone_PBR: MeshStandardMaterial;
    Gold_PBR: MeshStandardMaterial;
    Screen_PBR: MeshStandardMaterial;
    Ivory_PBR: MeshStandardMaterial;
    Terracotta_PBR: MeshStandardMaterial;
  };
}

/** Declarative gltfjsx-style component for contact.glb with animated envelope assembly. */
export default function ContactModel({
  report = NOOP_REPORT,
  active = false,
  highlighted = false,
}: {
  report?: AssetReport;
  active?: boolean;
  highlighted?: boolean;
}) {
  const { nodes, materials } = useGLTF(
    CONTACT_URL,
    DRACO_DECODER_PATH,
    true,
  ) as unknown as ContactGLTF;
  const envelopeRef = useRef<Group>(null);

  useEffect(() => {
    configureMaterialRecord(materials);
    report("contact", "ready");
  }, [materials, report]);

  useFrame(({ clock }) => {
    if (!envelopeRef.current) return;
    if (prefersReducedMotion()) {
      envelopeRef.current.position.set(0, 0, 0);
      envelopeRef.current.rotation.set(0, 0, 0);
      return;
    }
    const lift = active ? 0.06 : highlighted ? 0.03 : 0;
    const wave = Math.sin(clock.elapsedTime * 2.2) * (active ? 0.025 : 0.01);
    envelopeRef.current.position.z = lift;
    envelopeRef.current.position.y = wave;
  });

  return (
    <group name="contact-root" dispose={null}>
      <mesh
        name="contact_plinth"
        geometry={nodes.contact_plinth.geometry}
        material={materials.Stone_PBR}
        castShadow
        receiveShadow
      />
      <mesh
        name="contact_plinth_riser"
        geometry={nodes.contact_plinth_riser.geometry}
        material={materials.Stone_PBR}
        receiveShadow
      />
      <mesh
        name="mail_post_left"
        geometry={nodes.mail_post_left.geometry}
        material={materials.Gold_PBR}
        castShadow
        receiveShadow
      />
      <mesh
        name="mail_post_right"
        geometry={nodes.mail_post_right.geometry}
        material={materials.Gold_PBR}
        castShadow
        receiveShadow
      />
      <mesh
        name="mail_box"
        geometry={nodes.mail_box.geometry}
        material={materials.Gold_PBR}
        castShadow
        receiveShadow
      />
      <mesh
        name="mail_roof_trim"
        geometry={nodes.mail_roof_trim.geometry}
        material={materials.Stone_PBR}
        receiveShadow
      />
      <mesh
        name="mail_slot"
        geometry={nodes.mail_slot.geometry}
        material={materials.Screen_PBR}
        receiveShadow
      />
      <group ref={envelopeRef} name="envelope_assembly">
        <mesh
          name="envelope"
          geometry={nodes.envelope.geometry}
          material={materials.Ivory_PBR}
          castShadow
          receiveShadow
        />
        <mesh
          name="envelope_fold_left"
          geometry={nodes.envelope_fold_left.geometry}
          material={materials.Screen_PBR}
        />
        <mesh
          name="envelope_fold_right"
          geometry={nodes.envelope_fold_right.geometry}
          material={materials.Screen_PBR}
        />
        <mesh
          name="wax_seal"
          geometry={nodes.wax_seal.geometry}
          material={materials.Terracotta_PBR}
        />
      </group>
    </group>
  );
}
