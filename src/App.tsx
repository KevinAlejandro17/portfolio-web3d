import { lazy, Suspense, useState } from "react";
import Welcome from "./ui/Welcome";
import SceneOverlay from "./ui/SceneOverlay";
import SceneBoundary from "./ui/SceneBoundary";

const PortfolioCanvas = lazy(() => import("./scene/PortfolioCanvas"));

export default function App() {
  const [exploring, setExploring] = useState(false);
  const [resetVersion, setResetVersion] = useState(0);
  if (!exploring) return <Welcome onExplore={() => setExploring(true)} />;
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
          <PortfolioCanvas resetVersion={resetVersion} />
        </Suspense>
      </SceneBoundary>
      <SceneOverlay
        onBack={() => setExploring(false)}
        onReset={() => setResetVersion((value) => value + 1)}
      />
    </main>
  );
}
