import { lazy, Suspense, useState } from "react";
import Welcome from "./ui/Welcome";
import SceneOverlay from "./ui/SceneOverlay";
import SceneBoundary from "./ui/SceneBoundary";
import ContentViews from "./ui/ContentViews";
import { navigate, useRoute } from "./ui/routes";

import type { CameraMode } from "./scene/input";

const PortfolioCanvas = lazy(() => import("./scene/PortfolioCanvas"));

export default function App() {
  const { view, section } = useRoute();
  const [mode, setMode] = useState<CameraMode>("orbit");
  const [resetVersion, setResetVersion] = useState(0);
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
          <PortfolioCanvas resetVersion={resetVersion} mode={mode} />
        </Suspense>
      </SceneBoundary>
      <SceneOverlay
        mode={mode}
        onModeChange={setMode}
        onBack={() => navigate("#bienvenida")}
        onReset={() => setResetVersion((value) => value + 1)}
      />
    </main>
  );
}
