import { lazy, Suspense, useState } from "react";
import Welcome from "./ui/Welcome";
import SceneOverlay from "./ui/SceneOverlay";
import SceneBoundary from "./ui/SceneBoundary";
import ContentViews from "./ui/ContentViews";
import { navigate, useRoute } from "./ui/routes";
import type { ZoneId } from "./scene/world";

import type { CameraMode } from "./scene/input";
import type { LightingPreset } from "./scene/lighting";

const PortfolioCanvas = lazy(() => import("./scene/PortfolioCanvas"));

export default function App() {
  const { view, section } = useRoute();
  const [mode, setMode] = useState<CameraMode>("orbit");
  const [lighting, setLighting] = useState<LightingPreset>("daylight");
  const [resetVersion, setResetVersion] = useState(0);
  const [focus, setFocus] = useState<ZoneId | null>(null);
  // A fresh visit to the world always starts from the overview.
  if (view !== "exploracion" && focus) setFocus(null);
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
          />
        </Suspense>
      </SceneBoundary>
      <SceneOverlay
        mode={mode}
        onModeChange={setMode}
        lighting={lighting}
        onLightingChange={setLighting}
        onBack={() => navigate("#bienvenida")}
        focus={focus}
        onFocus={setFocus}
        onReset={() => {
          setFocus(null);
          setResetVersion((value) => value + 1);
        }}
      />
    </main>
  );
}
