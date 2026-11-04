import { useFrame } from "@react-three/fiber";
import { Vector3 } from "three";
import type { RefObject } from "react";
import { ZONES } from "./world";

/** Project positions into the existing HTML root, without extra React roots. */
export default function ZoneLabelProjection({
  labels,
}: {
  labels: RefObject<(HTMLAnchorElement | null)[]>;
}) {
  const point = new Vector3();
  useFrame(({ camera, size }) => {
    ZONES.forEach((zone, index) => {
      const label = labels.current[index];
      if (!label) return;
      point.set(zone.position[0], 0.15, zone.position[2] + 2.1).project(camera);
      label.style.visibility =
        point.z > 1 || point.z < -1 ? "hidden" : "visible";
      label.style.transform = `translate(-50%, -50%) translate(${((point.x + 1) * size.width) / 2}px, ${((-point.y + 1) * size.height) / 2}px)`;
    });
  });
  return null;
}
