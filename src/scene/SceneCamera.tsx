import { PerspectiveCamera } from '@react-three/drei'
import { CAMERA_TARGET, INITIAL_CAMERA } from './world'

export default function SceneCamera() {
  return <PerspectiveCamera makeDefault position={INITIAL_CAMERA} fov={42} near={0.1} far={150}
    onUpdate={(camera) => camera.lookAt(...CAMERA_TARGET)} />
}
