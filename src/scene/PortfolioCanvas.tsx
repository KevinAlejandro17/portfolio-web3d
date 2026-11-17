import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { Canvas } from "@react-three/fiber";
import { SceneUnavailable } from "../ui/SceneBoundary";
import SceneCamera from "./SceneCamera";
import SceneEnvironment from "./SceneEnvironment";
import Ground from "./Ground";
import type { CameraMode } from "./input";
import type { LightingPreset } from "./lighting";
const PhysicsWorld = lazy(() => import("./PhysicsWorld"));
import SceneAssets, { clearFailedModels, preloadModels } from "./SceneAssets";
import {
  ASSETS,
  initialAssetStates,
  type AssetId,
  type AssetState,
} from "./assets";
import CameraControls from "./CameraControls";
import ZoneLabelProjection from "./ZoneLabelProjection";
import { PROJECTS, projectHref, projectTitle } from "../content/portfolio";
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
  mode,
  preset = "daylight",
}: {
  resetVersion: number;
  mode: CameraMode;
  preset?: LightingPreset;
}) {
  const labels = useRef<(HTMLAnchorElement | null)[]>([]);
  const [supported] = useState(hasWebGL2);
  const [lost, setLost] = useState(false);
  const [assetStates, setAssetStates] = useState(initialAssetStates);
  const [assetVersion, setAssetVersion] = useState(0);
  const report = useCallback((id: AssetId, state: AssetState) => {
    setAssetStates((current) =>
      current[id] === state ? current : { ...current, [id]: state },
    );
  }, []);
  useEffect(() => {
    if (supported && !lost) preloadModels();
  }, [supported, lost, assetVersion]);
  const failedAssets = ASSETS.filter(
    (asset) => assetStates[asset.id] === "failed",
  );
  const assetsReady = ASSETS.every(
    (asset) => assetStates[asset.id] === "ready",
  );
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
    <div
      className="canvas-container"
      ref={observeContext}
      data-lighting-preset={preset}
      aria-label="Mundo 3D del portafolio"
    >
      <Canvas shadows dpr={[1, 1.5]} gl={{ antialias: true, alpha: false }}>
        <SceneCamera />
        <SceneEnvironment preset={preset} />
        <Ground />
        <Suspense fallback={null}>
          <PhysicsWorld mode={mode} resetVersion={resetVersion} />
        </Suspense>
        <SceneAssets key={assetVersion} report={report} />
        {mode === "orbit" && <CameraControls resetVersion={resetVersion} />}
        <ZoneLabelProjection labels={labels} />
      </Canvas>
      <div
        className={`asset-feedback ${assetsReady ? "sr-only" : ""}`}
        aria-live="polite"
      >
        {failedAssets.length ? (
          <>
            <p>
              Algunos elementos no se pudieron cargar. Puedes seguir explorando
              o <a href="#lista">consultar el portafolio en lista</a>.
            </p>
            <button
              onClick={() => {
                clearFailedModels(failedAssets.map((asset) => asset.id));
                setAssetStates(initialAssetStates());
                setAssetVersion((value) => value + 1);
              }}
            >
              Reintentar carga
            </button>
          </>
        ) : (
          <p>
            {assetsReady
              ? "El mundo está listo."
              : "Cargando detalles del mundo…"}
          </p>
        )}
      </div>
      <ul className="sr-only" aria-label="Estado de los elementos del mundo">
        {ASSETS.map((asset) => (
          <li
            key={asset.id}
            data-asset={asset.id}
            data-state={assetStates[asset.id]}
          >
            {asset.label}:{" "}
            {assetStates[asset.id] === "ready"
              ? "disponible"
              : assetStates[asset.id] === "failed"
                ? "no disponible"
                : "cargando"}
          </li>
        ))}
      </ul>
      <nav className="stand-alternatives" aria-label="Proyectos del mundo">
        {PROJECTS.map((project) => (
          <a key={project.id} href={projectHref(project.id)}>
            Abrir {projectTitle(project)}
          </a>
        ))}
      </nav>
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
