import { useRef } from 'react';
import { Physics, RigidBody, CuboidCollider, CapsuleCollider, CylinderCollider, type RapierRigidBody } from '@react-three/rapier';
import { AVATAR, FLOOR, GRAVITY, OBSTACLES, SPAWN } from './physics';

function Avatar() {
  const body = useRef<RapierRigidBody>(null);
  return <RigidBody ref={body} position={SPAWN} colliders={false} enabledRotations={[false, false, false]} ccd friction={0} restitution={0} name="visitor-avatar">
    <CapsuleCollider args={[AVATAR.halfHeight, AVATAR.radius]} />
    <mesh castShadow><capsuleGeometry args={[AVATAR.radius, AVATAR.halfHeight * 2, 6, 12]} /><meshStandardMaterial color="#234e44" /></mesh>
    <mesh position={[0, 0.35, -0.24]}><sphereGeometry args={[0.08, 10, 8]} /><meshStandardMaterial color="#f6e6bd" /></mesh>
  </RigidBody>;
}
export default function PhysicsWorld() {
  return <Physics gravity={GRAVITY} timeStep={1 / 60}>
    <RigidBody type="fixed" colliders={false}>
      <CuboidCollider position={[...FLOOR.position]} args={[...FLOOR.half]} />
      {OBSTACLES.map(obstacle => <CuboidCollider key={obstacle.id} position={obstacle.position} args={obstacle.half} />)}
      <CylinderCollider args={[0.15, 0.96]} position={[0, 0, 0]} />
    </RigidBody>
    <Avatar />
  </Physics>;
}
