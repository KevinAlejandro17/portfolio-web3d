import { test, expect } from "@playwright/test";
import RAPIER from "@dimforge/rapier3d-compat";
import {
  AVATAR,
  BOUNDARIES,
  FLOOR,
  GRAVITY,
  OBSTACLES,
  PLAZA_COLLIDER,
  SPAWN,
} from "../src/scene/physics";
import { movementVector } from "../src/scene/input";

test("Rapier gravity, every solid footprint, sliding and four limits hold at different frame rates", async () => {
  await RAPIER.init();
  const world = new RAPIER.World({
    x: GRAVITY[0],
    y: GRAVITY[1],
    z: GRAVITY[2],
  });
  const fixed = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
  for (const o of [FLOOR, ...OBSTACLES, ...BOUNDARIES]) {
    world.createCollider(
      RAPIER.ColliderDesc.cuboid(...o.half).setTranslation(...o.position),
      fixed,
    );
  }
  world.createCollider(
    RAPIER.ColliderDesc.cylinder(...PLAZA_COLLIDER.args).setTranslation(
      ...PLAZA_COLLIDER.position,
    ),
    fixed,
  );
  const avatar = world.createRigidBody(
    RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(...SPAWN)
      .lockRotations()
      .setCcdEnabled(true),
  );
  world.createCollider(
    RAPIER.ColliderDesc.capsule(AVATAR.halfHeight, AVATAR.radius)
      .setFriction(0)
      .setRestitution(0),
    avatar,
  );
  const walk = (x: number, z: number, seconds: number, fps = 60) => {
    world.timestep = 1 / fps;
    for (let step = 0; step < seconds * fps; step++) {
      avatar.setLinvel({ x, y: avatar.linvel().y, z }, true);
      world.step();
    }
  };
  const place = (x: number, z: number) => {
    avatar.setTranslation({ x, y: 0.8, z }, true);
    avatar.setLinvel({ x: 0, y: 0, z: 0 }, true);
    walk(0, 0, 1);
  };
  try {
    walk(0, 0, 2);
    expect(avatar.translation().y).toBeCloseTo(0.48, 1);
    for (const fps of [30, 60, 120]) {
      place(0, SPAWN[2]);
      walk(AVATAR.speed, 0, 0.5, fps);
      expect(avatar.translation().x).toBeCloseTo(AVATAR.speed * 0.5, 1);
    }
    for (const obstacle of OBSTACLES) {
      const [x, , z] = obstacle.position;
      place(x, z > 0 ? z + obstacle.half[2] + 2.5 : z - obstacle.half[2] - 2.5);
      walk(0, z > 0 ? -AVATAR.speed : AVATAR.speed, 3);
      expect(Math.abs(avatar.translation().z - z)).toBeGreaterThan(
        obstacle.half[2] + 0.24,
      );
      const before = avatar.translation().x;
      walk(x > 0 ? -AVATAR.speed : AVATAR.speed, 0, 0.5);
      expect(Math.abs(avatar.translation().x - before)).toBeGreaterThan(0.5);
    }
    for (const [x, z] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 1],
      [-1, -1],
    ]) {
      place(0, SPAWN[2]);
      const keys = new Set([
        ...(x > 0 ? ["KeyD"] : x < 0 ? ["KeyA"] : []),
        ...(z > 0 ? ["KeyS"] : z < 0 ? ["KeyW"] : []),
      ]);
      const v = movementVector(keys, AVATAR.speed);
      walk(v.x, v.z, 10);
      expect(Math.abs(avatar.translation().x)).toBeLessThan(13.3);
      expect(Math.abs(avatar.translation().z)).toBeLessThan(11.3);
      expect(avatar.translation().y).toBeGreaterThan(0.4);
    }
  } finally {
    world.free();
  }
});

test("movement is normalized, aliases do not accumulate and opposites cancel", () => {
  for (const keys of [["KeyW"], ["KeyW", "KeyD"], ["KeyW", "ArrowUp"]]) {
    const v = movementVector(new Set(keys), AVATAR.speed);
    expect(Math.hypot(v.x, v.z)).toBeCloseTo(AVATAR.speed, 8);
  }
  expect(
    movementVector(new Set(["KeyW", "KeyS", "KeyA", "KeyD"]), AVATAR.speed),
  ).toEqual({ x: 0, z: 0 });
});
