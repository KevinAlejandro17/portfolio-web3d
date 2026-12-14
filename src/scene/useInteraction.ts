import { useCallback, useEffect, useId, useState } from "react";
import { useThree, type ThreeEvent } from "@react-three/fiber";

const activeCursors = new WeakMap<HTMLCanvasElement, Set<string>>();

export function setCanvasCursor(
  canvas: HTMLCanvasElement,
  key: string,
  active: boolean,
) {
  let set = activeCursors.get(canvas);
  if (!set) {
    set = new Set();
    activeCursors.set(canvas, set);
  }
  if (active) set.add(key);
  else set.delete(key);
  canvas.style.cursor = set.size > 0 ? "pointer" : "";
}

export interface InteractionOptions {
  href?: string;
  onActivate?: () => void;
  onHoverChange?: (hovered: boolean) => void;
}

/** Shared pointer semantics for interactive 3D props and destinations; HTML links share the same hrefs. */
export function useInteraction(options: string | InteractionOptions) {
  const normalized: InteractionOptions =
    typeof options === "string" ? { href: options } : options;
  const { href, onActivate, onHoverChange } = normalized;
  const [hovered, setHovered] = useState(false);
  const { gl } = useThree();
  const key = useId();

  const updateHover = useCallback(
    (next: boolean) => {
      setHovered(next);
      onHoverChange?.(next);
    },
    [onHoverChange],
  );

  useEffect(() => {
    const canvas = gl.domElement;
    if (!hovered) {
      setCanvasCursor(canvas, key, false);
      return;
    }
    const clear = () => updateHover(false);
    setCanvasCursor(canvas, key, true);
    canvas.addEventListener("pointerleave", clear);
    canvas.addEventListener("pointercancel", clear);
    window.addEventListener("blur", clear);
    return () => {
      setCanvasCursor(canvas, key, false);
      canvas.removeEventListener("pointerleave", clear);
      canvas.removeEventListener("pointercancel", clear);
      window.removeEventListener("blur", clear);
    };
  }, [gl, hovered, key, updateHover]);

  return {
    hovered,
    handlers: {
      onPointerOver: (event: ThreeEvent<PointerEvent>) => {
        event.stopPropagation();
        updateHover(true);
      },
      onPointerOut: (event: ThreeEvent<PointerEvent>) => {
        event.stopPropagation();
        updateHover(false);
      },
      onClick: (event: ThreeEvent<MouseEvent>) => {
        event.stopPropagation();
        if (event.delta > 6) return;
        updateHover(false);
        if (onActivate) onActivate();
        else if (href) window.location.hash = href;
      },
    },
  };
}
