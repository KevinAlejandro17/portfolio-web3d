import { useEffect, useRef } from "react";
import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import type { Mesh, MeshStandardMaterial } from "three";
import { ASSETS, DRACO_DECODER_PATH } from "../assets";
import { prefersReducedMotion } from "../world";
import {
  NOOP_REPORT,
  configureMaterialRecord,
  type AssetReport,
} from "./utils";

const GALLERY_URL = ASSETS[1].url;

interface GalleryGLTF {
  nodes: {
    gallery_plinth: Mesh;
    gallery_plinth_riser: Mesh;
    display_post_left: Mesh;
    display_frame_left: Mesh;
    display_screen_left: Mesh;
    screen_bar_left_1: Mesh;
    screen_bar_left_2: Mesh;
    screen_bar_left_3: Mesh;
    display_post_right: Mesh;
    display_frame_right: Mesh;
    display_screen_right: Mesh;
    screen_card_right_top: Mesh;
    screen_card_right_bottom: Mesh;
    gallery_connector_beam: Mesh;
    gallery_center_pillar: Mesh;
  };
  materials: {
    Stone_PBR: MeshStandardMaterial;
    Blue_PBR: MeshStandardMaterial;
    Gold_PBR: MeshStandardMaterial;
    Screen_PBR: MeshStandardMaterial;
    Ivory_PBR: MeshStandardMaterial;
  };
}

/** Declarative gltfjsx-style component for gallery.glb with per-screen & bar control. */
export default function GalleryModel({
  report = NOOP_REPORT,
  active = false,
  highlighted = false,
}: {
  report?: AssetReport;
  active?: boolean;
  highlighted?: boolean;
}) {
  const { nodes, materials } = useGLTF(
    GALLERY_URL,
    DRACO_DECODER_PATH,
    true,
  ) as unknown as GalleryGLTF;

  const bar1 = useRef<Mesh>(null);
  const bar2 = useRef<Mesh>(null);
  const bar3 = useRef<Mesh>(null);

  useEffect(() => {
    configureMaterialRecord(materials);
    report("gallery", "ready");
  }, [materials, report]);

  useFrame(({ clock }) => {
    if (prefersReducedMotion()) return;
    const t = clock.elapsedTime;
    const boost = active || highlighted ? 0.14 : 0.05;
    if (bar1.current) bar1.current.scale.y = 1 + Math.sin(t * 2.1) * boost;
    if (bar2.current) bar2.current.scale.y = 1 + Math.sin(t * 2.1 + 1.1) * boost;
    if (bar3.current) bar3.current.scale.y = 1 + Math.sin(t * 2.1 + 2.2) * boost;
  });

  return (
    <group name="gallery-root" dispose={null}>
      <mesh
        name="gallery_plinth"
        geometry={nodes.gallery_plinth.geometry}
        material={materials.Stone_PBR}
        castShadow
        receiveShadow
      />
      <mesh
        name="gallery_plinth_riser"
        geometry={nodes.gallery_plinth_riser.geometry}
        material={materials.Stone_PBR}
        receiveShadow
      />

      {/* Left exhibition wing */}
      <mesh
        name="display_post_left"
        geometry={nodes.display_post_left.geometry}
        material={materials.Gold_PBR}
        castShadow
        receiveShadow
      />
      <mesh
        name="display_frame_left"
        geometry={nodes.display_frame_left.geometry}
        material={materials.Blue_PBR}
        castShadow
        receiveShadow
      />
      <mesh
        name="display_screen_left"
        geometry={nodes.display_screen_left.geometry}
        material={materials.Screen_PBR}
        receiveShadow
      />
      <mesh
        ref={bar1}
        name="screen_bar_left_1"
        geometry={nodes.screen_bar_left_1.geometry}
        material={materials.Ivory_PBR}
      />
      <mesh
        ref={bar2}
        name="screen_bar_left_2"
        geometry={nodes.screen_bar_left_2.geometry}
        material={materials.Gold_PBR}
      />
      <mesh
        ref={bar3}
        name="screen_bar_left_3"
        geometry={nodes.screen_bar_left_3.geometry}
        material={materials.Ivory_PBR}
      />

      {/* Right exhibition wing */}
      <mesh
        name="display_post_right"
        geometry={nodes.display_post_right.geometry}
        material={materials.Gold_PBR}
        castShadow
        receiveShadow
      />
      <mesh
        name="display_frame_right"
        geometry={nodes.display_frame_right.geometry}
        material={materials.Blue_PBR}
        castShadow
        receiveShadow
      />
      <mesh
        name="display_screen_right"
        geometry={nodes.display_screen_right.geometry}
        material={materials.Screen_PBR}
        receiveShadow
      />
      <mesh
        name="screen_card_right_top"
        geometry={nodes.screen_card_right_top.geometry}
        material={materials.Ivory_PBR}
      />
      <mesh
        name="screen_card_right_bottom"
        geometry={nodes.screen_card_right_bottom.geometry}
        material={materials.Gold_PBR}
      />

      {/* Connecting architectural bridge */}
      <mesh
        name="gallery_connector_beam"
        geometry={nodes.gallery_connector_beam.geometry}
        material={materials.Gold_PBR}
        castShadow
        receiveShadow
      />
      <mesh
        name="gallery_center_pillar"
        geometry={nodes.gallery_center_pillar.geometry}
        material={materials.Stone_PBR}
        castShadow
        receiveShadow
      />
    </group>
  );
}
