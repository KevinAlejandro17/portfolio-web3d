import { useEffect, useState } from "react";
import { useThree, type ThreeEvent } from "@react-three/fiber";

/** Shared pointer semantics for every scene destination; HTML links use the same href. */
export function useInteraction(href: string) {
  const [hovered, setHovered] = useState(false);
  const { gl } = useThree();
  useEffect(() => {
    if (!hovered) return;
    const canvas = gl.domElement;
    const clear = () => setHovered(false);
    canvas.style.cursor = "pointer";
    canvas.addEventListener("pointerleave", clear);
    canvas.addEventListener("pointercancel", clear);
    window.addEventListener("blur", clear);
    return () => {
      canvas.style.cursor = "";
      canvas.removeEventListener("pointerleave", clear);
      canvas.removeEventListener("pointercancel", clear);
      window.removeEventListener("blur", clear);
    };
  }, [gl, hovered]);
  return {
    hovered,
    handlers: {
      onPointerOver: (event: ThreeEvent<PointerEvent>) => {
        event.stopPropagation();
        setHovered(true);
      },
      onPointerOut: () => setHovered(false),
      onClick: (event: ThreeEvent<MouseEvent>) => {
        event.stopPropagation();
        if (event.delta <= 4) {
          setHovered(false);
          window.location.hash = href;
        }
      },
    },
  };
}
