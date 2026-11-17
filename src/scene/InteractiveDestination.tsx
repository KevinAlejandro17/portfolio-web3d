import { useRef, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import type { Mesh } from "three";
import { useInteraction } from "./useInteraction";

export default function InteractiveDestination({
  href,
  label,
  number,
  color = "#b55e3d",
  children,
}: {
  href: string;
  label?: string;
  number?: string;
  color?: string;
  children: ReactNode;
}) {
  const { hovered, handlers } = useInteraction(href);
  const ring = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    if (!hovered || !ring.current) return;
    const pulse = 1 + Math.sin(clock.elapsedTime * 4) * 0.035;
    ring.current.scale.set(pulse, pulse, 1);
    ring.current.rotation.z = clock.elapsedTime * 0.45;
  });
  return (
    <group {...handlers}>
      <group scale={hovered ? 1.03 : 1}>{children}</group>
      {hovered && (
        <>
          <mesh
            ref={ring}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, 0.08, 0]}
            raycast={() => {}}
          >
            <ringGeometry args={[1.75, 1.9, 48]} />
            <meshBasicMaterial color="#b55e3d" />
          </mesh>
          {label && (
            <Html
              position={[0, 2.55, 0]}
              center
              distanceFactor={15}
              style={{ pointerEvents: "none" }}
            >
              <div className="scene-3d-badge" style={{ borderColor: color }}>
                {number && <span className="badge-num">{number}</span>}
                <strong>{label}</strong>
                <span className="badge-cta">Explorar</span>
              </div>
            </Html>
          )}
        </>
      )}
    </group>
  );
}
