import { useEffect, useRef, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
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

function ContextLifecycle({ onLost }: { onLost: () => void }) {
  const gl = useThree((state) => state.gl);
  useEffect(() => {
    const lost = (event: Event) => {
      event.preventDefault();
      onLost();
    };
    gl.domElement.addEventListener("webglcontextlost", lost);
    return () => gl.domElement.removeEventListener("webglcontextlost", lost);
  }, [gl, onLost]);
  return null;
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
    <div className="canvas-container" aria-label="Mundo 3D del portafolio">
      <Canvas shadows dpr={[1, 1.5]} gl={{ antialias: true, alpha: false }}>
        <ContextLifecycle onLost={() => setLost(true)} />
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
