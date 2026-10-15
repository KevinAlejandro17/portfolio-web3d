import { Canvas } from '@react-three/fiber'
import SceneCamera from './SceneCamera'
import SceneEnvironment from './SceneEnvironment'
import Ground from './Ground'
import Blockout from './Blockout'

/** Canvas owns the renderer; scene modules only own their respective objects. */
export default function PortfolioCanvas() {
  return <div style={{ position: 'fixed', inset: 0 }} aria-label="Mundo 3D del portafolio">
    <Canvas dpr={[1, 1.5]}>
      <SceneCamera />
      <SceneEnvironment />
      <Ground />
      <Blockout />
    </Canvas>
  </div>
}
