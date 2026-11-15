import type { ReactNode } from "react";
import { useInteraction } from "./useInteraction";

export default function InteractiveDestination({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  const { hovered, handlers } = useInteraction(href);
  return (
    <group {...handlers}>
      <group scale={hovered ? 1.025 : 1}>{children}</group>
      {hovered && (
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.08, 0]}
          raycast={() => {}}
        >
          <ringGeometry args={[1.75, 1.9, 48]} />
          <meshBasicMaterial color="#b55e3d" />
        </mesh>
      )}
    </group>
  );
}
