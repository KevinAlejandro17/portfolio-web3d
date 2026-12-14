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
      point.set(zone.position[0], 0.15, zone.position[2] + 3.2).project(camera);
      const nextVis =
        !visible || point.z > 1 || point.z < -1 ? "hidden" : "visible";
      const nextTransform = `translate(-50%, -50%) translate(${round(((point.x + 1) * size.width) / 2)}px, ${round(((-point.y + 1) * size.height) / 2)}px)`;
      if (label.style.visibility !== nextVis) label.style.visibility = nextVis;
      if (label.style.transform !== nextTransform)
        label.style.transform = nextTransform;
    });
  });
  return null;
}
