import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { NodeIO } from "@gltf-transform/core";
import { KHRDracoMeshCompression } from "@gltf-transform/extensions";
import draco3d from "draco3dgltf";
import RAPIER from "@dimforge/rapier3d-compat";
import {
  AVATAR,
  BOUNDARIES,
  COLLISION_GROUPS,
  FLOOR,
  GRAVITY,
  OBSTACLES,
  PLAZA_COLLIDER,
  PLAZA_DAIS_SURFACE,
  PLAZA_PROPS,
  SPAWN,
  ZONE_SENSORS,
} from "../src/scene/physics";
import {
  isSprintActive,
  movementVector,
  relativeMovementVector,
} from "../src/scene/input";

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

test("avatar.glb preserves Draco skinning (12 joints) and 4 animations (Idle, Walk, Run, Jump)", async () => {
  const io = new NodeIO()
    .registerExtensions([KHRDracoMeshCompression])
    .registerDependencies({
      "draco3d.decoder": await draco3d.createDecoderModule(),
    });
  const glb = await readFile("public/assets/models/avatar.glb");
  const doc = await io.readBinary(new Uint8Array(glb));
  const skins = doc.getRoot().listSkins();
  expect(skins).toHaveLength(1);

  const jointNames = skins[0].listJoints().map((j) => j.getName());
  for (const requiredJoint of [
    "Hips",
    "Spine",
    "Chest",
    "Head",
    "LeftUpperArm",
    "LeftLowerArm",
    "RightUpperArm",
    "RightLowerArm",
    "LeftUpperLeg",
    "LeftLowerLeg",
    "RightUpperLeg",
    "RightLowerLeg",
  ]) {
    expect(jointNames).toContain(requiredJoint);
  }
  expect(skins[0].getInverseBindMatrices()).toBeTruthy();

  const skinnedNodes = doc
    .getRoot()
    .listNodes()
    .filter((n) => n.getSkin() !== null);
  expect(skinnedNodes.length).toBeGreaterThanOrEqual(1);
  for (const prim of skinnedNodes[0].getMesh()!.listPrimitives()) {
    const jAttr = prim.getAttribute("JOINTS_0");
    const wAttr = prim.getAttribute("WEIGHTS_0");
    expect(jAttr).toBeTruthy();
    expect(wAttr).toBeTruthy();
    const wArr = wAttr!.getArray();
    for (let i = 0; i < wArr.length; i += 4) {
      expect(wArr[i] + wArr[i + 1] + wArr[i + 2] + wArr[i + 3]).toBeCloseTo(1, 2);
    }
  }

  const animNames = doc.getRoot().listAnimations().map((a) => a.getName());
  expect(animNames).toEqual(["Idle", "Walk", "Run", "Jump"]);
});

test("camera-relative movement rotates with yaw and sprint scales speed", () => {
  const north = relativeMovementVector(new Set(["KeyW"]), 0, AVATAR.speed);
  expect(north.x).toBeCloseTo(0, 6);
  expect(north.z).toBeCloseTo(-AVATAR.speed, 6);

  const westAfterTurn = relativeMovementVector(
    new Set(["KeyW"]),
    Math.PI / 2,
    AVATAR.sprintSpeed,
  );
  expect(westAfterTurn.x).toBeCloseTo(-AVATAR.sprintSpeed, 6);
  expect(westAfterTurn.z).toBeCloseTo(0, 5);

  const virtualForward = relativeMovementVector(new Set(), 0, AVATAR.speed, {
    moveX: 0,
    moveZ: -1,
  });
  expect(virtualForward.z).toBeCloseTo(-AVATAR.speed, 6);

  expect(isSprintActive(new Set(["ShiftLeft"]))).toBe(true);
  expect(isSprintActive(new Set(["KeyW"]), { sprint: true })).toBe(true);
  expect(isSprintActive(new Set(["KeyW"]), { sprint: false })).toBe(false);
});

test("Rapier zone sensors trigger intersections and dynamic orbs rest on plaza dais without snagging avatar", async () => {
  await RAPIER.init();
  const world = new RAPIER.World({
    x: GRAVITY[0],
    y: GRAVITY[1],
    z: GRAVITY[2],
  });
  const fixed = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(...FLOOR.half)
      .setTranslation(...FLOOR.position)
      .setCollisionGroups(COLLISION_GROUPS.world),
    fixed,
  );
  world.createCollider(
    RAPIER.ColliderDesc.cylinder(...PLAZA_DAIS_SURFACE.args)
      .setTranslation(...PLAZA_DAIS_SURFACE.position)
      .setCollisionGroups(COLLISION_GROUPS.plazaDais),
    fixed,
  );

  const sensor = ZONE_SENSORS.find((s) => s.zoneId === "projects")!;
  const sensorCollider = world.createCollider(
    RAPIER.ColliderDesc.cuboid(...sensor.half)
      .setTranslation(...sensor.position)
      .setSensor(true),
    fixed,
  );

  const avatar = world.createRigidBody(
    RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(...SPAWN)
      .lockRotations()
      .setCcdEnabled(true),
  );
  const avatarCollider = world.createCollider(
    RAPIER.ColliderDesc.capsule(AVATAR.halfHeight, AVATAR.radius)
      .setFriction(0)
      .setCollisionGroups(COLLISION_GROUPS.avatar),
    avatar,
  );

  const orbProp = PLAZA_PROPS[0];
  const orb = world.createRigidBody(
    RAPIER.RigidBodyDesc.dynamic().setTranslation(...orbProp.position),
  );
  world.createCollider(
    RAPIER.ColliderDesc.ball(orbProp.radius).setCollisionGroups(
      COLLISION_GROUPS.dynamicProp,
    ),
    orb,
  );

  try {
    world.timestep = 1 / 60;
    for (let step = 0; step < 90; step++) {
      avatar.setLinvel({ x: 0, y: avatar.linvel().y, z: -AVATAR.speed }, true);
      world.step();
    }
    expect(avatar.translation().y).toBeCloseTo(0.48, 1);
    expect(orb.translation().y).toBeCloseTo(0.09 + orbProp.radius, 1);
    expect(world.intersectionPair(sensorCollider, avatarCollider)).toBe(false);

    avatar.setTranslation(
      { x: sensor.position[0], y: 0.48, z: sensor.position[2] + 2.5 },
      true,
    );
    world.step();
    expect(world.intersectionPair(sensorCollider, avatarCollider)).toBe(true);
  } finally {
    world.free();
  }
});
