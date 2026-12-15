import { lazy, Suspense, useEffect } from "react";
import { usePortfolioStore } from "./scene/store";
import ContentViews from "./ui/ContentViews";
import { navigate, useRoute } from "./ui/routes";
import SceneBoundary from "./ui/SceneBoundary";
import SceneOverlay from "./ui/SceneOverlay";
import Welcome from "./ui/Welcome";

const PortfolioCanvas = lazy(() => import("./scene/PortfolioCanvas"));

export default function App() {
  const { view, section } = useRoute();

  // A fresh visit to the world always starts from the overview without an active stop or card.
  useEffect(() => {
    if (view !== "exploracion") {
      const state = usePortfolioStore.getState();
      if (state.focus || state.nearbyZone || state.activeProp || state.hovered) {
        usePortfolioStore.setState({
          focus: null,
          nearbyZone: null,
          activeProp: null,
          hovered: null,
          avatarAnimation: "Idle",
        });
      }
    }
  }, [view]);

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
          <PortfolioCanvas />
        </Suspense>
      </SceneBoundary>
      <SceneOverlay onBack={() => navigate("#bienvenida")} />
    </main>
  );
}
