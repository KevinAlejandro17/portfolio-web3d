import { expect, test } from "@playwright/test";
import { AVATAR, SPAWN } from "../src/scene/physics";
import {
  angleDifference, clearancePitch, createHelm, FLIGHT_STEP, flightVelocity, hoverHeight, steerShip, stickVector,
} from "../src/scene/flight";
import { ZONES } from "../src/scene/world";

function pilot(x = SPAWN[0], z = SPAWN[2]) {
  const p = { x, y: hoverHeight(x, z), z };
  let v = { x: 0, y: 0, z: 0 };
  return {
    p,
    fly(x: number, z: number, ticks = 1, lift = false) {
      for (let i = 0; i < ticks; i++) {
        v = flightVelocity(p, v, { x, z }, lift, FLIGHT_STEP);
        p.x += v.x * FLIGHT_STEP;
        p.y += v.y * FLIGHT_STEP;
        p.z += v.z * FLIGHT_STEP;
      }
      return v;
    },
  };
}

test("thrust builds progressively, counter-steering brakes and release parks without drift", () => {
  for (const speed of [AVATAR.speed, AVATAR.sprintSpeed]) {
    const ship = pilot();
    const initial = ship.fly(speed, 0);
    expect(initial.x).toBeGreaterThan(0);
    expect(initial.x).toBeLessThan(1);
    expect(ship.fly(speed, 0, 32).x).toBeCloseTo(speed, 1);
    const released = ship.p.x;
    expect(ship.fly(0, 0).x).toBeGreaterThan(0);
    expect(ship.fly(0, 0, 30).x).toBe(0);
    const coast = ship.p.x - released;
    expect(coast).toBeGreaterThan(0.2);
    expect(coast).toBeLessThan(speed === AVATAR.speed ? 0.55 : 1.1);
    const parked = ship.p.x;
    ship.fly(0, 0, 60);
    expect(ship.p.x).toBe(parked);
    ship.fly(-speed, 0, 30);
    expect(ship.fly(speed, 0, 12).x).toBeGreaterThan(0);
  }
  expect(angleDifference(Math.PI - 0.05, -Math.PI + 0.05)).toBeCloseTo(0.1);
});

test("boost clears the central lettering from both sides and eases to a stop at the edge", () => {
  const ship = pilot();
  for (const direction of [-1, 1]) {
    let crossed = false;
    for (let i = 0; i < 260; i++) {
      const v = ship.fly(0, direction * AVATAR.sprintSpeed);
      expect(Math.abs(v.y)).toBeLessThan(8);
      if (Math.abs(ship.p.z) < 1.5) {
        crossed = true;
        expect(ship.p.y).toBeGreaterThan(3.65);
      }
      expect(Math.abs(ship.p.z)).toBeLessThan(14.15);
    }
    expect(crossed).toBe(true);
    expect(ship.p.z).toBeCloseTo(14 * direction, 1);
    expect(ship.p.y).toBeCloseTo(SPAWN[1], 2);
  }
});

test("all approaches slow gently, allow precise corrections and clear the pavilion", () => {
  for (const { position: [x,,z] } of ZONES) {
    const ship = pilot(x, z - Math.sign(z) * 7);
    const south = Math.sign(z);
    let crossed = false;
    for (let i = 0; i < 140; i++) {
      const v = ship.fly(0, south * AVATAR.sprintSpeed);
      const remaining = (z - ship.p.z) * south;
      if (remaining > 2 && remaining < 3) expect(Math.abs(v.z)).toBeLessThan(4);
      if (Math.abs(remaining) < 1.8) {
        crossed = true;
        expect(ship.p.y).toBeGreaterThan(3.65);
      }
    }
    expect(crossed).toBe(true);
    const fine = pilot(x, z + 4);
    expect(fine.fly(0, -1, 30).z).toBeCloseTo(-1);
    const pos = { x, y: 1.1, z: z - 4 };
    expect(clearancePitch(pos, 0, 9, 0.3)).toBeGreaterThan(0.6);
  }
});

test("stick has a quiet center, fine travel and a circular limit", () => {
  expect(stickVector(2, 1, 30)).toEqual({ x: 0, z: 0 });
  expect(stickVector(3.1, 0, 30).x).toBeLessThan(0.01);
  expect(stickVector(15, 0, 30).x).toBeLessThan(0.4);
  const full = stickVector(80, -80, 30);
  expect(Math.hypot(full.x, full.z)).toBeCloseTo(1);
});

test("a banked turn changes thrust before the camera settles, reversing preserves heading", () => {
  const helm = createHelm();
  const pos = { x: 0, z: 0 };
  const drive = (turn: number, throttle: number) =>
    steerShip(helm, pos, { turn, throttle }, AVATAR.speed, undefined, false);
  for (let i = 0; i < 40; i++) drive(-1, 1);
  const command = drive(-1, 1);
  expect(command.bank).toBeLessThan(0);
  expect(command.x).toBeGreaterThan(5);
  expect(helm.cameraYaw - helm.heading).toBeGreaterThan(0);
  expect(helm.cameraYaw - helm.heading).toBeLessThan(0.18);
  for (let i = 0; i < 40; i++) drive(0, 0);
  const bearing = helm.heading;
  expect(helm.cameraYaw).toBeCloseTo(bearing, 3);
  expect(drive(0, -1).x).toBeLessThan(-3);
  expect(helm.heading).toBeCloseTo(bearing, 3);
});

test("bearings from spawn reach all four islands even with immediate forward thrust", () => {
  for (const zone of ZONES) {
    const ship = pilot();
    const helm = createHelm();
    const [x,,z] = zone.position;
    for (let i = 0; i < 330; i++) {
      const cmd = steerShip(helm, ship.p, { turn: 0, throttle: 1 }, AVATAR.speed, zone, false);
      ship.fly(cmd.x, cmd.z);
      if (Math.hypot(x - ship.p.x, z - ship.p.z) < 4) break;
    }
    expect(Math.hypot(x - ship.p.x, z - ship.p.z)).toBeLessThan(4);
  }
});

test("two fingers can steer, hold altitude and release independently", async ({page, browserName}) => {
  test.skip(browserName !== "chromium", "Uses Chromium touch emulation");
  await page.setViewportSize({width: 390, height: 844});
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 3 });
  await page.goto("/#exploracion");
  const canvas = page.locator("canvas");
  await expect(canvas).toHaveAttribute("data-avatar-position", /,/);
  await page.locator(".pilot-toggle").click();
  await expect(canvas).toHaveCSS("touch-action", "none");
  const pad = (await page.locator(".virtual-joystick").boundingBox())!;
  const lift = (await page.getByRole("button", { name: "Elevar" }).boundingBox())!;
  const stick = { x: pad.x + pad.width / 2 + 12, y: pad.y + pad.height / 2 - 22, id: 1 };
  const button = { x: lift.x + lift.width / 2, y: lift.y + lift.height / 2, id: 2 };
  const pos = async () => (await canvas.getAttribute("data-avatar-position"))!.split(",").map(Number);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", ...touchPoints: typeof stick[]) =>
    cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
  await touch("touchStart", stick);
  await touch("touchStart", stick, button);
  await expect.poll(async () => (await pos())[1]).toBeGreaterThan(6);
  await expect.poll(async () => (await pos())[0]).toBeGreaterThan(1);
  await touch("touchEnd", stick);
  await page.waitForTimeout(800);
  expect((await pos())[1]).toBeGreaterThan(6);
  await touch("touchEnd");
  await expect.poll(async () => (await pos())[1]).toBeLessThan(5.6);
  const yawBefore = Number(await canvas.getAttribute("data-camera-yaw"));
  await touch("touchStart", {x: 190, y: 420, id: 3});
  await touch("touchMove", {x: 100, y: 420, id: 3});
  await touch("touchEnd");
  await expect.poll(async () => Number(await canvas.getAttribute("data-camera-yaw"))).toBeGreaterThan(yawBefore + 0.6);
});

test("steering overrides the map and camera follows the bow while hovering", async ({ page }) => {
  await page.goto("/#exploracion");
  const canvas = page.locator("canvas");
  await expect(canvas).toHaveAttribute("data-avatar-position", /,/);
  await page.locator(".pilot-toggle").click();
  const course = page.getByRole("button", { name: "Orientar nave hacia Sobre mí" });
  await course.click();
  await expect.poll(async () => Number(await canvas.getAttribute("data-ship-heading"))).toBeGreaterThan(0.65);
  await page.keyboard.down("ArrowRight");
  await expect(course).toHaveAttribute("aria-pressed", "false");
  await expect.poll(async () => Number(await canvas.getAttribute("data-ship-heading"))).toBeLessThan(-0.25);
  await page.keyboard.up("ArrowRight");
  await expect.poll(() => canvas.evaluate(el => {
    const yaw = Number(el.dataset.shipHeading);
    const [x,,z] = el.dataset.cameraPosition!.split(",").map(Number);
    const cameraYaw = Math.atan2(x, z - 4.55);
    return Math.abs(Math.atan2(Math.sin(cameraYaw - yaw), Math.cos(cameraYaw - yaw)));
  })).toBeLessThan(0.02);
  await expect(canvas).toHaveAttribute("data-avatar-position", "0.000,1.100,4.550");
});

test("piloting keeps the camera clear and Enter opens the nearby island with reduced motion", async ({page}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#exploracion");
  const canvas = page.locator("canvas");
  await expect(canvas).toHaveAttribute("data-avatar-position", /,/);
  await page.getByRole("button", { name: "Pilotar nave" }).click();
  await expect(canvas).toBeFocused();
  await page.getByRole("button", { name: "Orientar nave hacia Contacto" }).click();
  await page.keyboard.down("ArrowUp");
  await expect(page.locator('[data-sensor-zone="contact"]')).toBeVisible();
  await page.keyboard.up("ArrowUp");
  await expect(canvas).toHaveAttribute("data-avatar-animation", "Idle");
  const distance = await canvas.evaluate((el) => {
    const p = el.dataset.avatarPosition!.split(",").map(Number);
    const c = el.dataset.cameraPosition!.split(",").map(Number);
    return Math.hypot(...p.map((v, i) => v - c[i]));
  });
  expect(distance).toBeGreaterThan(7);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#contacto$/);
});

test("a touch pilot can choose a course and fly it with the stick in landscape", async ({page, browserName}) => {
  test.skip(browserName !== "chromium", "Uses Chromium touch emulation");
  await page.setViewportSize({ width: 844, height: 390 });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 2 });
  await page.goto("/#exploracion");
  await expect(page.locator("canvas")).toHaveAttribute("data-avatar-position", /,/);
  await page.locator(".pilot-toggle").click();
  const map = (await page.locator(".flight-map").boundingBox())!;
  expect(map.x + map.width).toBeLessThan(844 * 0.36);
  const course = page.getByRole("button", { name: "Orientar nave hacia Habilidades" });
  const target = (await course.boundingBox())!;
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [
    { x: target.x + target.width / 2, y: target.y + target.height / 2 }
  ] });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect(course).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Acelerar" }).click();
  await expect(course).toHaveAttribute("aria-pressed", "true");
  const pad = (await page.locator(".virtual-joystick").boundingBox())!;
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [
    { x: pad.x + pad.width / 2, y: pad.y + 10 }
  ] });
  await expect(page.locator('[data-sensor-zone="skills"]')).toBeVisible();
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect(page.locator('[data-zone="skills"]')).toBeHidden();
});
