import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { KeyboardControls, useProgress } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { PROJECTS, projectHref, projectTitle } from "../content/portfolio";
import { SceneUnavailable } from "../ui/SceneBoundary";
import { ZONE_DESTINATIONS } from "../ui/routes";
import {
  ASSETS,
  initialAssetStates,
  type AssetId,
  type AssetState,
} from "./assets";
import CameraControls from "./CameraControls";
import Ground from "./Ground";
import { KEYBOARD_CONTROLS_MAP } from "./input";
import SceneAssets, { clearFailedModels, preloadModels } from "./SceneAssets";
import SceneCamera from "./SceneCamera";
import SceneEnvironment from "./SceneEnvironment";
import { usePortfolioStore } from "./store";
import { ZONES } from "./world";
import ZoneLabelProjection from "./ZoneLabelProjection";

const PhysicsWorld = lazy(() => import("./PhysicsWorld"));
const DebugSceneTools = lazy(() => import("./DebugTools"));
const DebugOverlay = lazy(() =>
  import("./DebugTools").then((mod) => ({ default: mod.DebugOverlay })),
);

function hasWebGL2() {
  try {
    const context = document.createElement("canvas").getContext("webgl2");
    context?.getExtension("WEBGL_lose_context")?.loseContext();
    return Boolean(context);
  } catch {
    return false;
  }
}

function LoadingStatus({
  assetsReady,
  failedAssets,
  onRetry,
}: {
  assetsReady: boolean;
  failedAssets: readonly (typeof ASSETS)[number][];
  onRetry: () => void;
}) {
  const { active: loadingActive, progress } = useProgress();
  const progressPercent = Math.min(
    100,
    Math.max(0, Math.round(assetsReady && !loadingActive ? 100 : progress)),
  );

  return (
    <div
      className={`asset-feedback ${assetsReady ? "sr-only" : ""}`}
      aria-live="polite"
      data-loading-progress={progressPercent}
    >
      {failedAssets.length ? (
        <>
          <p>
            Algunos elementos no se pudieron cargar. Puedes seguir explorando o{" "}
            <a href="#lista">consultar el portafolio en lista</a>.
          </p>
          <button onClick={onRetry}>Reintentar carga</button>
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
  );
}

/** Canvas owns the renderer; scene modules read/update shared Zustand state directly. */
export default function PortfolioCanvas() {
  const mode = usePortfolioStore((s) => s.mode);
  const preset = usePortfolioStore((s) => s.lighting);
  const focus = usePortfolioStore((s) => s.focus);
  const hovered = usePortfolioStore((s) => s.hovered);
  const nearbyZone = usePortfolioStore((s) => s.nearbyZone);
  const debugMode = usePortfolioStore((s) => s.debugMode);
  const debugPhysics = usePortfolioStore((s) => s.debugPhysics);
  const quality = usePortfolioStore((s) => s.quality);
  const muted = usePortfolioStore((s) => s.muted);
  const setHovered = usePortfolioStore((s) => s.setHovered);
  const clearSelection = usePortfolioStore((s) => s.clearSelection);

  const [arrived, setArrived] = useState(false);
  const settle = useCallback(() => setArrived(true), []);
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
  const handleRetry = useCallback(() => {
    clearFailedModels(failedAssets.map((asset) => asset.id));
    setAssetStates(initialAssetStates());
    setAssetVersion((value) => value + 1);
  }, [failedAssets]);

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
      data-physics-debug={String(debugPhysics || debugMode)}
      data-debug-mode={String(debugMode)}
      data-audio-muted={String(muted)}
      aria-label="Mundo 3D del portafolio"
    >
      <KeyboardControls map={KEYBOARD_CONTROLS_MAP}>
        <Canvas
          shadows="basic"
          dpr={quality === "low" ? 1 : [1, 1.5]}
          gl={{ antialias: false, alpha: false, powerPreference: "high-performance" }}
          onPointerMissed={(event) => {
            if (event.type === "click") clearSelection();
          }}
        >
          <SceneCamera />
          <SceneEnvironment assetsReady={assetsReady} />
          <Ground />
          <Suspense fallback={null}>
            <PhysicsWorld />
          </Suspense>
          <SceneAssets key={assetVersion} report={report} />
          {mode === "orbit" && <CameraControls onSettled={settle} />}
          <ZoneLabelProjection labels={labels} visible={arrived} />
          {debugMode && (
            <Suspense fallback={null}>
              <DebugSceneTools />
            </Suspense>
          )}
        </Canvas>
      </KeyboardControls>

      {debugMode && (
        <Suspense fallback={null}>
          <DebugOverlay />
        </Suspense>
      )}

      <LoadingStatus
        assetsReady={assetsReady}
        failedAssets={failedAssets}
        onRetry={handleRetry}
      />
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
