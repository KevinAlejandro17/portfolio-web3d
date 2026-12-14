import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MutableRefObject,
} from "react";
import { Canvas } from "@react-three/fiber";
import { useProgress } from "@react-three/drei";
import { SceneUnavailable } from "../ui/SceneBoundary";
import SceneCamera from "./SceneCamera";
import SceneEnvironment from "./SceneEnvironment";
import Ground from "./Ground";
import type { CameraMode, VirtualControlState } from "./input";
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
import { ZONES, type ZoneId } from "./world";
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
  focus,
  onFocus,
  debugPhysics = false,
  nearbyZone = null,
  virtualInputRef,
  onZoneEnter,
  onZoneExit,
}: {
  resetVersion: number;
  mode: CameraMode;
  preset?: LightingPreset;
  focus: ZoneId | null;
  onFocus: (zone: ZoneId | null) => void;
  debugPhysics?: boolean;
  nearbyZone?: ZoneId | null;
  virtualInputRef: MutableRefObject<VirtualControlState>;
  onZoneEnter?: (zone: ZoneId) => void;
  onZoneExit?: (zone: ZoneId) => void;
}) {
  const [hovered, setHovered] = useState<ZoneId | null>(null);
  const [arrived, setArrived] = useState(false);
  const settle = useCallback(() => setArrived(true), []);
  const labels = useRef<(HTMLAnchorElement | null)[]>([]);
  const [supported] = useState(hasWebGL2);
  const [lost, setLost] = useState(false);
  const [assetStates, setAssetStates] = useState(initialAssetStates);
  const [assetVersion, setAssetVersion] = useState(0);
  const { active: loadingActive, progress } = useProgress();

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
  const progressPercent = Math.min(
    100,
    Math.max(0, Math.round(assetsReady && !loadingActive ? 100 : progress)),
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
      data-active-sensor={nearbyZone ?? "none"}
      data-physics-debug={String(debugPhysics)}
      aria-label="Mundo 3D del portafolio"
    >
      <Canvas
        shadows="percentage"
        dpr={[1, 1.5]}
        gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
      >
        <SceneCamera />
        <SceneEnvironment preset={preset} focus={focus} />
        <Ground />
        <Suspense fallback={null}>
          <PhysicsWorld
            mode={mode}
            resetVersion={resetVersion}
            debug={debugPhysics}
            virtualInputRef={virtualInputRef}
            onZoneEnter={onZoneEnter}
            onZoneExit={onZoneExit}
          />
        </Suspense>
        <SceneAssets
          key={assetVersion}
          report={report}
          focus={focus}
          hovered={hovered}
          onSelect={onFocus}
          onHover={setHovered}
        />
        {mode === "orbit" && (
          <CameraControls
            resetVersion={resetVersion}
            focus={focus}
            onFocus={onFocus}
            onSettled={settle}
          />
        )}
        <ZoneLabelProjection labels={labels} visible={arrived} />
      </Canvas>
      <div
        className={`asset-feedback ${assetsReady ? "sr-only" : ""}`}
        aria-live="polite"
        data-loading-progress={progressPercent}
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
        ) : assetsReady ? (
          <p>El mundo está listo.</p>
        ) : (
          <div className="loading-progress">
            <p>Cargando detalles del mundo… {progressPercent}%</p>
            <div
              className="loading-bar"
              role="progressbar"
              aria-label="Progreso de carga del mundo 3D"
              aria-valuenow={progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <span style={{ width: `${progressPercent}%` }} />
            </div>
          </div>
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
      <div
        className={`world-labels${arrived ? " is-ready" : ""}${focus ? " has-focus" : ""}`}
        aria-label="Zonas del mundo"
      >
        {ZONES.map((zone, index) => (
          <a
            className={`world-label${focus === zone.id ? " is-active" : ""}${hovered === zone.id ? " is-hovered" : ""}`}
            href={ZONE_DESTINATIONS[zone.id]}
            data-zone={zone.id}
            key={zone.id}
            style={{ "--zone": zone.color } as CSSProperties}
            onPointerEnter={() => setHovered(zone.id)}
            onPointerLeave={() => setHovered(null)}
            onFocus={() => setHovered(zone.id)}
            onBlur={() => setHovered(null)}
            ref={(element) => {
              labels.current[index] = element;
            }}
          >
            <i aria-hidden="true" />
            <span>{zone.number}</span>
            {zone.label}
          </a>
        ))}
      </div>
    </div>
  );
}
