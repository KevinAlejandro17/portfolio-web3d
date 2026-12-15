import { useEffect, useMemo, useRef } from "react";
import { useAnimations, useGLTF } from "@react-three/drei";
import {
  Group,
  LoopOnce,
  LoopRepeat,
  Mesh,
  type SkinnedMesh,
} from "three";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import { ASSETS, DRACO_DECODER_PATH } from "../assets";
import type { AvatarAnimation } from "../input";
import { prefersReducedMotion } from "../world";
import {
  NOOP_REPORT,
  configureBakedMaterials,
  type AssetReport,
} from "./utils";

const AVATAR_URL = ASSETS[0].url;

/**
 * Declarative gltfjsx-style component for avatar.glb.
 * Uses SkeletonUtils.clone so the pavilion statue and walking visitor retain independent rigs.
 */
export default function AvatarModel({
  report = NOOP_REPORT,
  animation = "Idle",
  hidePlinth = false,
  timeScale = 1,
}: {
  report?: AssetReport;
  animation?: AvatarAnimation;
  hidePlinth?: boolean;
  timeScale?: number;
}) {
  const { scene, animations } = useGLTF(AVATAR_URL, DRACO_DECODER_PATH, true);
  const group = useRef<Group>(null);
  const previousAnimation = useRef<AvatarAnimation | null>(null);

  const { plinth, plinthRiser, hips, skinnedParts } = useMemo(() => {
    const copy = SkeletonUtils.clone(scene) as Group;
    const plinthMesh = copy.getObjectByName("avatar_plinth") as
      | Mesh
      | undefined;
    const riserMesh = copy.getObjectByName("avatar_plinth_riser") as
      | Mesh
      | undefined;
    const hipsNode = copy.getObjectByName("Hips");
    const skinned: SkinnedMesh[] = [];

    copy.traverse((obj) => {
      if (obj instanceof Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        configureBakedMaterials(obj);
        if ("isSkinnedMesh" in obj && obj.isSkinnedMesh) {
          obj.frustumCulled = false;
          skinned.push(obj as SkinnedMesh);
        }
      }
    });

    return {
      plinth: plinthMesh,
      plinthRiser: riserMesh,
      hips: hipsNode,
      skinnedParts: skinned,
    };
  }, [scene]);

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

  useEffect(() => report("avatar", "ready"), [report]);

  return (
    <group ref={group} name="avatar-root" dispose={null}>
      {!hidePlinth && plinth && (
        <mesh
          name="avatar_plinth"
          geometry={plinth.geometry}
          material={plinth.material}
          castShadow
          receiveShadow
        />
      )}
      {!hidePlinth && plinthRiser && (
        <mesh
          name="avatar_plinth_riser"
          geometry={plinthRiser.geometry}
          material={plinthRiser.material}
          castShadow
          receiveShadow
        />
      )}
      {hips && <primitive object={hips} />}
      {skinnedParts.map((part, idx) => (
        <skinnedMesh
          key={`${part.name}-${idx}`}
          name={part.name || `avatar_character_${idx}`}
          geometry={part.geometry}
          material={part.material}
          skeleton={part.skeleton}
          bindMatrix={part.bindMatrix}
          castShadow
          receiveShadow
          frustumCulled={false}
        />
      ))}
    </group>
  );
}
