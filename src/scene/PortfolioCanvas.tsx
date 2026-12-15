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
import { Canvas, useThree, type GLProps, type Renderer } from "@react-three/fiber";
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
import {
  createProgressiveRenderer,
  detectRendererCapabilities,
  getInitialCapabilitiesSync,
} from "./renderer";
import SceneAssets, { clearFailedModels, preloadModels } from "./SceneAssets";
import SceneCamera from "./SceneCamera";
import SceneEnvironment from "./SceneEnvironment";
import { usePortfolioStore, type QualityLevel } from "./store";
import { ZONES } from "./world";
import ZoneLabelProjection from "./ZoneLabelProjection";

const PhysicsWorld = lazy(() => import("./PhysicsWorld"));
const DebugSceneTools = lazy(() => import("./DebugTools"));
const DebugOverlay = lazy(() =>
  import("./DebugTools").then((mod) => ({ default: mod.DebugOverlay })),
);

function RendererQualitySync({ quality }: { quality: QualityLevel }) {
  const { gl } = useThree();

  useEffect(() => {
    const canvas = gl.domElement;
    canvas.dataset.quality = quality;
    const pixelRatio =
      typeof gl.getPixelRatio === "function" ? gl.getPixelRatio() : 1;
    canvas.dataset.pixelRatio = String(Number(pixelRatio.toFixed(2)));
    if ("shadowMap" in gl && gl.shadowMap) {
      canvas.dataset.shadowMap = quality === "low" ? "basic" : "percentage";
    }
  }, [gl, quality]);

  return null;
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
  const flightTarget = usePortfolioStore((s) => s.flightTarget);
  const setFlightTarget = usePortfolioStore((s) => s.setFlightTarget);
  const debugMode = usePortfolioStore((s) => s.debugMode);
  const debugPhysics = usePortfolioStore((s) => s.debugPhysics);
  const quality = usePortfolioStore((s) => s.quality);
  const rendererBackend = usePortfolioStore((s) => s.rendererBackend);
  const webgpuAvailable = usePortfolioStore((s) => s.webgpuAvailable);
  const rendererFallback = usePortfolioStore((s) => s.rendererFallback);
  const muted = usePortfolioStore((s) => s.muted);
  const setHovered = usePortfolioStore((s) => s.setHovered);
  const clearSelection = usePortfolioStore((s) => s.clearSelection);
  const setRendererStatus = usePortfolioStore((s) => s.setRendererStatus);

  const [arrived, setArrived] = useState(false);
  const settle = useCallback(() => setArrived(true), []);
  const labels = useRef<(HTMLAnchorElement | null)[]>([]);
  const mapPointer = useRef<SVGGElement>(null);
  const [capabilities, setCapabilities] = useState(getInitialCapabilitiesSync);
  const [capabilitiesChecked, setCapabilitiesChecked] = useState(false);
  const [forcedWebGL2, setForcedWebGL2] = useState(false);
  const [lost, setLost] = useState(false);
  const [assetStates, setAssetStates] = useState(initialAssetStates);
  const [assetVersion, setAssetVersion] = useState(0);

  const supported = capabilities.webgl2 || (capabilities.preferred === "webgpu" && capabilities.webgpuAvailable);

  useEffect(() => {
    let active = true;
    void detectRendererCapabilities().then((detected) => {
      if (!active) return;
      setCapabilities(detected);
      setCapabilitiesChecked(true);
      if (detected.preferred !== "webgpu") {
        setRendererStatus({
          backend: detected.backend ?? "webgl2",
          webgpuAvailable: detected.webgpuAvailable,
          fallbackReason: detected.fallbackReason,
        });
      }
    });
    return () => {
      active = false;
    };
  }, [setRendererStatus]);

  const useAsyncProgressiveRenderer =
    capabilities.preferred === "webgpu" && !forcedWebGL2;

  const glConfig = useCallback<
    Extract<GLProps, (defaultProps: never) => Promise<Renderer>>
  >(
    (defaults) =>
      createProgressiveRenderer(defaults.canvas as HTMLCanvasElement, {
        onResolved: (resolution) => {
          setRendererStatus(resolution);
        },
        onRequireWebGL2Remount: () => {
          setForcedWebGL2(true);
        },
      }),
    [setRendererStatus],
  );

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

  if (
    capabilities.preferred === "webgpu" &&
    !capabilities.webgl2 &&
    !capabilitiesChecked
  ) {
    return (
      <div className="scene-message" role="status">
        Comprobando capacidades gráficas…
      </div>
    );
  }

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
      data-quality={quality}
      data-renderer-backend={rendererBackend}
      data-webgpu-available={String(webgpuAvailable)}
      data-renderer-fallback={rendererFallback}
      data-active-sensor={nearbyZone ?? "none"}
      data-physics-debug={String(debugPhysics || debugMode)}
      data-debug-mode={String(debugMode)}
      data-audio-muted={String(muted)}
      aria-label="Mundo 3D del portafolio"
    >
      <KeyboardControls map={KEYBOARD_CONTROLS_MAP}>
        <Canvas
          key={forcedWebGL2 ? "webgl2-fallback" : "primary"}
          shadows={quality === "low" ? "basic" : "percentage"}
          dpr={quality === "low" ? 1 : [1, 1.5]}
          gl={
            useAsyncProgressiveRenderer
              ? glConfig
              : {
                  antialias: true,
                  alpha: false,
                  powerPreference: "high-performance",
                }
          }
          onPointerMissed={(event) => {
            if (event.type === "click") clearSelection();
          }}
        >
          <RendererQualitySync quality={quality} />
          <SceneCamera />
          <SceneEnvironment assetsReady={assetsReady} />
          <Ground />
          <Suspense fallback={null}>
            <PhysicsWorld mapPointer={mapPointer} />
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
      {mode === "third-person" && (
        <div className="flight-map" role="group" aria-label="Orientar la nave hacia una isla">
          <span className="flight-map-title" aria-live="polite">
            {flightTarget ? `Rumbo a ${ZONES.find(z => z.id === flightTarget)?.label}` : "Elige el rumbo"}
          </span>
          <div className="flight-map-chart">
            <svg viewBox="-90 -56 180 112" aria-hidden="true">
              <path d="M-35 -25L35 25M-35 25L35 -25" stroke="currentColor" strokeDasharray="2 4" opacity=".45" />
              <circle r="17" fill="#d6e2be" stroke="#fffdf5" strokeWidth="2" />
              {ZONES.map(({ id, position: [x,,z], color }) => (
                <circle key={id} cx={x * 3} cy={z * 3} r="12" fill={color}
                  stroke={nearbyZone === id || flightTarget === id ? "currentColor" : "#fffdf5"} strokeWidth="2" />
              ))}
              <g ref={mapPointer}>
                <path d="M0 -10L8 8 0 5 -8 8Z" fill="#193b36" stroke="white" strokeWidth="2" strokeLinejoin="round" />
              </g>
            </svg>
            {ZONES.map(({ id, label }) => (
              <button key={id} type="button" aria-label={`Orientar nave hacia ${label}`}
                aria-pressed={flightTarget === id}
                disabled={nearbyZone === id}
                onMouseDown={event => event.preventDefault()}
                onClick={event => {
                  event.currentTarget.closest(".canvas-container")?.querySelector("canvas")?.focus({ preventScroll: true });
                  setFlightTarget(flightTarget === id ? null : id);
                }}>
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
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
      <div
        className={`world-labels${arrived ? " is-ready" : ""}${focus ? " has-focus" : ""}`}
        aria-label="Zonas del mundo"
      >
        {ZONES.map((zone, index) => (
          <a
            className={`world-label${focus === zone.id ? " is-active" : ""}${hovered === zone.id ? " is-hovered" : ""}`}
            href={ZONE_DESTINATIONS[zone.id]}
            hidden={mode === "third-person" && nearbyZone === zone.id}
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
