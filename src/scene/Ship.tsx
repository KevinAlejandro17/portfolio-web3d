import { Clone, useGLTF } from "@react-three/drei";
import { Component, Suspense, type ReactNode, type RefObject } from "react";
import type { Group } from "three";

function Skimmer() {
  const { scene } = useGLTF("/assets/models/ship.glb");
  return <Clone object={scene} castShadow />;
}

class HullBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? <FallbackHull /> : this.props.children;
  }
}

/** Blender +Y maps to -Z. Keep the plume origins fixed at the nozzle exits. */
export default function Ship({ exhaust }: { exhaust: RefObject<Group | null> }) {
  return (
    <group name="airship">
      <HullBoundary>
        <Suspense fallback={<FallbackHull />}>
          <Skimmer />
        </Suspense>
      </HullBoundary>
      <group ref={exhaust} position={[0, 0, 1.085]} scale-z={0.12}>
        {[-0.716, 0.716].map(x => (
          <group key={x} position={[x, 0, 0]}>
            <mesh position={[0, 0, 0.5]} rotation={[Math.PI / 2, 0, 0]}>
              <coneGeometry args={[0.158, 1, 16]} />
              <meshBasicMaterial color="#35e5ff" transparent opacity={0.48}
                depthWrite={false} toneMapped={false} />
            </mesh>
            <mesh position={[0, 0, 0.33]} rotation={[Math.PI / 2, 0, 0]}>
              <coneGeometry args={[0.095, 0.68, 16]} />
              <meshBasicMaterial color="#e1ffff" toneMapped={false} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

function FallbackHull() {
  return (
    <>
      <mesh scale={[0.49,0.36,1.23]} castShadow>
        <sphereGeometry args={[1,20,12]} />
        <meshStandardMaterial color="#fff2cd" metalness={0.16} />
      </mesh>
      <mesh position={[0,0.24,-0.18]} scale={[0.38,0.35,0.64]} castShadow>
        <sphereGeometry args={[1,20,12]} />
        <meshStandardMaterial color="#12454d" metalness={0.6} roughness={0.18} />
      </mesh>
      {[-1,1].map(side => (
        <group key={side} position={[side*0.716,0,0.505]}>
          <mesh rotation={[0,-side*0.58,side*0.12]} scale={[0.86,0.12,0.43]} castShadow>
            <octahedronGeometry />
            <meshStandardMaterial color="#ef5724" flatShading />
          </mesh>
          <mesh rotation={[Math.PI/2,0,0]} castShadow>
            <cylinderGeometry args={[0.2,0.12,1.16,12]} />
            <meshStandardMaterial color="#b63a13" />
          </mesh>
          <mesh position={[0,0,0.58]}>
            <torusGeometry args={[0.18,0.046,8,16]} />
            <meshStandardMaterial color="#27353c" />
          </mesh>
        </group>
      ))}
    </>
  );
}
