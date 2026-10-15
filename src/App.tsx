import { lazy, Suspense, useState } from 'react'
import Welcome from './ui/Welcome'
import SceneOverlay from './ui/SceneOverlay'
import SceneBoundary from './ui/SceneBoundary'

const PortfolioCanvas = lazy(() => import('./scene/PortfolioCanvas'))

export default function App() {
  const [exploring, setExploring] = useState(false)
  if (!exploring) return <Welcome onExplore={() => setExploring(true)} />
  return <main className="experience">
    <SceneBoundary><Suspense fallback={<div className="scene-message" role="status">Preparando tu espacio…</div>}>
      <PortfolioCanvas />
    </Suspense></SceneBoundary>
    <SceneOverlay onBack={() => setExploring(false)} />
  </main>
}
