import { lazy, Suspense, useCallback, useRef, useState } from "react";
import Welcome from "./ui/Welcome";
import SceneOverlay from "./ui/SceneOverlay";
import SceneBoundary from "./ui/SceneBoundary";
import ContentViews from "./ui/ContentViews";
import { navigate, useRoute } from "./ui/routes";
import type { ZoneId } from "./scene/world";

import {
  createVirtualControlState,
  type CameraMode,
} from "./scene/input";
import type { LightingPreset } from "./scene/lighting";

const PortfolioCanvas = lazy(() => import("./scene/PortfolioCanvas"));

export default function App() {
  const { view, section } = useRoute();
  const [mode, setMode] = useState<CameraMode>("orbit");
  const [lighting, setLighting] = useState<LightingPreset>("daylight");
  const [resetVersion, setResetVersion] = useState(0);
  const [focus, setFocus] = useState<ZoneId | null>(null);
  const [nearbyZone, setNearbyZone] = useState<ZoneId | null>(null);
  const [debugPhysics, setDebugPhysics] = useState(
    () =>
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("debug") === "1",
  );
  const virtualInputRef = useRef(createVirtualControlState());
  const modeRef = useRef(mode);
  modeRef.current = mode;

  // A fresh visit to the world always starts from the overview.
  if (view !== "exploracion" && (focus || nearbyZone)) {
    if (focus) setFocus(null);
    if (nearbyZone) setNearbyZone(null);
  }

  const handleModeChange = useCallback((nextMode: CameraMode) => {
    setMode(nextMode);
    setFocus(null);
    setNearbyZone(null);
  }, []);

  const handleZoneEnter = useCallback((zone: ZoneId) => {
    if (modeRef.current !== "third-person") return;
    setNearbyZone(zone);
    setFocus(zone);
  }, []);

  const handleZoneExit = useCallback((zone: ZoneId) => {
    setNearbyZone((current) => (current === zone ? null : current));
    if (modeRef.current === "third-person") {
      setFocus((current) => (current === zone ? null : current));
    }
  }, []);

  if (view === "bienvenida")
    return <Welcome onExplore={() => navigate("#exploracion")} />;
  if (view !== "exploracion")
    return <ContentViews view={view} section={section} />;
  return (
    <main className="experience">
      <SceneBoundary>
        <Suspense
          fallback={
            <div className="scene-message" role="status">
              Preparando tu espacio…
            </div>
          }
        >
          <PortfolioCanvas
            resetVersion={resetVersion}
            mode={mode}
            preset={lighting}
            focus={focus}
            onFocus={setFocus}
            debugPhysics={debugPhysics}
            nearbyZone={nearbyZone}
            virtualInputRef={virtualInputRef}
            onZoneEnter={handleZoneEnter}
            onZoneExit={handleZoneExit}
          />
        </Suspense>
      </SceneBoundary>
      <SceneOverlay
        mode={mode}
        onModeChange={handleModeChange}
        lighting={lighting}
        onLightingChange={setLighting}
        onBack={() => navigate("#bienvenida")}
        focus={focus}
        onFocus={setFocus}
        nearbyZone={nearbyZone}
        debugPhysics={debugPhysics}
        onToggleDebugPhysics={() => setDebugPhysics((v) => !v)}
        virtualInputRef={virtualInputRef}
        onReset={() => {
          setFocus(null);
          setNearbyZone(null);
          setResetVersion((value) => value + 1);
        }}
      />
    </main>
  );
}
