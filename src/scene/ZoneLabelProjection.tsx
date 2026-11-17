import { useMemo, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { Vector3 } from "three";
import { ZONES } from "./world";

const round = (value: number) => Math.round(value * 10) / 10;

/** Project positions into the existing HTML root, without extra React roots. */
export default function ZoneLabelProjection({
  labels,
  visible,
}: {
  labels: RefObject<(HTMLAnchorElement | null)[]>;
  /** Labels stay hidden until the opening camera move has landed. */
  visible: boolean;
}) {
  const point = useMemo(() => new Vector3(), []);
  useFrame(({ camera, size }) => {
    ZONES.forEach((zone, index) => {
      const label = labels.current[index];
      if (!label) return;
      point.set(zone.position[0], 0.15, zone.position[2] + 2.1).project(camera);
      label.style.visibility =
        !visible || point.z > 1 || point.z < -1 ? "hidden" : "visible";
      // Rounded so a settled camera writes an identical, stable transform.
      label.style.transform = `translate(-50%, -50%) translate(${round(((point.x + 1) * size.width) / 2)}px, ${round(((-point.y + 1) * size.height) / 2)}px)`;
    });
  });
  return null;
}
