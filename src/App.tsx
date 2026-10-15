import { lazy, Suspense, useState } from 'react'
import Welcome from './ui/Welcome'
import SceneOverlay from './ui/SceneOverlay'

const PortfolioCanvas = lazy(() => import('./scene/PortfolioCanvas'))

export default function App() {
  const [exploring, setExploring] = useState(false)
  if (!exploring) return <Welcome onExplore={() => setExploring(true)} />
  return <main className="experience">
    <Suspense fallback={<div className="scene-message" role="status">Preparando tu espacio…</div>}>
      <PortfolioCanvas />
    </Suspense>
    <SceneOverlay onBack={() => setExploring(false)} />
  </main>
}
