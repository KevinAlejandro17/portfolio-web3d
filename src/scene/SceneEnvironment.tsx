export default function SceneEnvironment() {
  return <>
    <color attach="background" args={['#e4e9df']} />
    <ambientLight intensity={1.3} />
    <directionalLight position={[5, 12, 6]} intensity={2.5} />
  </>
}
