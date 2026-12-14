import { useRef, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import type { Mesh } from "three";
import { useInteraction } from "./useInteraction";
import { prefersReducedMotion } from "./world";

export default function InteractiveDestination({
  href,
  onActivate,
  active = false,
  onClose,
  label,
  number,
  subtitle,
  detailText,
  ctaLabel,
  ctaHref,
  external = false,
  color = "#b55e3d",
  ringRadius = 1.35,
  htmlPosition = [0, 2.35, 0],
  distanceFactor = 14,
  children,
}: {
  href?: string;
  onActivate?: () => void;
  active?: boolean;
  onClose?: () => void;
  label?: string;
  number?: string;
  subtitle?: string;
  detailText?: string;
  ctaLabel?: string;
  ctaHref?: string;
  external?: boolean;
  color?: string;
  ringRadius?: number;
  htmlPosition?: [number, number, number];
  distanceFactor?: number;
  children: ReactNode;
}) {
  const { hovered, handlers } = useInteraction({ href, onActivate });
  const ring = useRef<Mesh>(null);
  const reducedMotion = prefersReducedMotion();

  useFrame(({ clock }) => {
    if ((!hovered && !active) || !ring.current) return;
    if (reducedMotion) {
      ring.current.scale.set(1, 1, 1);
      return;
    }
    const pulse = 1 + Math.sin(clock.elapsedTime * 4) * 0.035;
    ring.current.scale.set(pulse, pulse, 1);
    ring.current.rotation.z = clock.elapsedTime * 0.45;
  });

  const showHighlight = hovered || active;

  return (
    <group {...handlers}>
      <group scale={hovered && !active ? 1.03 : 1}>{children}</group>
      {showHighlight && (
        <mesh
          ref={ring}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.03, 0]}
          raycast={() => {}}
        >
          <ringGeometry args={[ringRadius, ringRadius + 0.14, 48]} />
          <meshBasicMaterial color={active ? color : "#b55e3d"} />
        </mesh>
      )}
      {hovered && !active && label && (
        <Html
          position={htmlPosition}
          center
          distanceFactor={distanceFactor}
          style={{ pointerEvents: "none" }}
        >
          <div className="scene-3d-badge" style={{ borderColor: color }}>
            {number && <span className="badge-num">{number}</span>}
            <strong>{label}</strong>
            <span className="badge-cta">{href ? "Explorar" : "Ver detalle"}</span>
          </div>
        </Html>
      )}
      {active && label && (
        <Html
          position={htmlPosition}
          center
          distanceFactor={distanceFactor}
          zIndexRange={[20, 0]}
        >
          <article
            className="scene-3d-card"
            data-scene-card={label}
            style={{ "--zone": color } as React.CSSProperties}
            onClick={(event) => event.stopPropagation()}
          >
            <header>
              <span>{subtitle || "DETALLE DE ZONA"}</span>
              {onClose && (
                <button
                  type="button"
                  className="scene-3d-card-close"
                  aria-label={`Cerrar ${label}`}
                  onClick={onClose}
                >
                  ×
                </button>
              )}
            </header>
            <h3>{label}</h3>
            {detailText && <p>{detailText}</p>}
            {ctaHref && ctaLabel && (
              <a
                className="scene-3d-card-cta"
                href={ctaHref}
                target={external ? "_blank" : undefined}
                rel={external ? "noopener noreferrer" : undefined}
              >
                {ctaLabel}
              </a>
            )}
          </article>
        </Html>
      )}
    </group>
  );
}
