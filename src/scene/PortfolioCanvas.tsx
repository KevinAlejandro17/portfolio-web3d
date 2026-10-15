import { useEffect, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { SceneUnavailable } from '../ui/SceneBoundary'
import SceneCamera from './SceneCamera'
import SceneEnvironment from './SceneEnvironment'
import Ground from './Ground'
import Blockout from './Blockout'

function hasWebGL2() {
  try {
    const context = document.createElement('canvas').getContext('webgl2')
    context?.getExtension('WEBGL_lose_context')?.loseContext()
    return Boolean(context)
  } catch { return false }
}

function ContextLifecycle({ onLost }: { onLost: () => void }) {
  const gl = useThree(state => state.gl)
  useEffect(() => {
    const lost = (event: Event) => { event.preventDefault(); onLost() }
    gl.domElement.addEventListener('webglcontextlost', lost)
    return () => gl.domElement.removeEventListener('webglcontextlost', lost)
  }, [gl, onLost])
  return null
}

/** Canvas owns the renderer; scene modules only own their respective objects. */
export default function PortfolioCanvas() {
  const [supported] = useState(hasWebGL2)
  const [lost, setLost] = useState(false)
  if (!supported || lost) return <SceneUnavailable message={lost ? 'La conexión gráfica se interrumpió. Vuelve al inicio e inténtalo de nuevo.' : undefined} />
  return <div className="canvas-container" aria-label="Mundo 3D del portafolio">
    <Canvas shadows dpr={[1, 1.5]} gl={{ antialias: true, alpha: false }}>
      <ContextLifecycle onLost={() => setLost(true)} />
      <SceneCamera />
      <SceneEnvironment />
      <Ground />
      <Blockout />
    </Canvas>
  </div>
}
