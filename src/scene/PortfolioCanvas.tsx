import { useCallback, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { SceneUnavailable } from "../ui/SceneBoundary";
import SceneCamera from "./SceneCamera";
import SceneEnvironment from "./SceneEnvironment";
import Ground from "./Ground";
import Blockout from "./Blockout";
import CameraControls from "./CameraControls";
import ZoneLabelProjection from "./ZoneLabelProjection";
import { ZONES } from "./world";
import { ZONE_DESTINATIONS } from "../ui/routes";

function hasWebGL2() {
  try {
    const context = document.createElement("canvas").getContext("webgl2");
    context?.getExtension("WEBGL_lose_context")?.loseContext();
    return Boolean(context);
  } catch {
    return false;
  }
}

/** Canvas owns the renderer; scene modules only own their respective objects. */
export default function PortfolioCanvas({
  resetVersion,
}: {
  resetVersion: number;
}) {
  const labels = useRef<(HTMLAnchorElement | null)[]>([]);
  const [supported] = useState(hasWebGL2);
  const [lost, setLost] = useState(false);
  // Capture non-bubbling loss events before the scene's passive effects run.
  const observeContext = useCallback((node: HTMLDivElement | null) => {
    if (!node) return;
    const onLost = (event: Event) => {
      event.preventDefault();
      setLost(true);
    };
    node.addEventListener("webglcontextlost", onLost, true);
    return () => node.removeEventListener("webglcontextlost", onLost, true);
  }, []);
  if (!supported || lost)
    return (
      <SceneUnavailable
        message={
          lost
            ? "La conexión gráfica se interrumpió. Vuelve al inicio e inténtalo de nuevo."
            : undefined
        }
      />
    );
  return (
    <div className="canvas-container" ref={observeContext} aria-label="Mundo 3D del portafolio">
      <Canvas shadows dpr={[1, 1.5]} gl={{ antialias: true, alpha: false }}>
        <SceneCamera />
        <SceneEnvironment />
        <Ground />
        <Blockout />
        <CameraControls resetVersion={resetVersion} />
        <ZoneLabelProjection labels={labels} />
      </Canvas>
      <div className="world-labels" aria-label="Zonas del mundo">
        {ZONES.map((zone, index) => (
          <a
            className="world-label"
            href={ZONE_DESTINATIONS[zone.id]}
            data-zone={zone.id}
            key={zone.id}
            ref={(element) => {
              labels.current[index] = element;
            }}
          >
            <span>{zone.number}</span>
            {zone.label}
          </a>
        ))}
      </div>
    </div>
  );
}
