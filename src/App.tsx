import { lazy, Suspense, useState } from "react";
import Welcome from "./ui/Welcome";
import SceneOverlay from "./ui/SceneOverlay";
import SceneBoundary from "./ui/SceneBoundary";
import ContentViews from "./ui/ContentViews";
import { navigate, useRoute } from "./ui/routes";
import type { ZoneId } from "./scene/world";

const PortfolioCanvas = lazy(() => import("./scene/PortfolioCanvas"));

export default function App() {
  const { view, section } = useRoute();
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
            focus={focus}
            onFocus={setFocus}
          />
        </Suspense>
      </SceneBoundary>
      <SceneOverlay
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
