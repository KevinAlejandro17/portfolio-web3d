import { expect, test } from "@playwright/test";
import { Spherical, Vector3 } from "three";
import { CAMERA_TARGET } from "../src/scene/world";
import {
  initialCameraPosition,
  LIMITS,
  navigateCamera,
} from "../src/scene/navigation";

test("welcome loads first; explore and return preserve the document", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Ideas que toman",
  );
  await expect(page.getByText("Soy Kevin Abadia.")).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(0);
  await page.screenshot({ path: "work/welcome-desktop.png", fullPage: true });
  const documentToken = await page.evaluate(() => {
    const token = Math.random().toString();
    document.documentElement.dataset.documentToken = token;
    return token;
  });
  await page.getByRole("button", { name: "Explorar portafolio" }).click();
  await expect(page.locator("canvas")).toBeVisible();
  await expect(page.locator("[data-zone]")).toHaveCount(4);
  await expect(
    page.getByRole("heading", { name: "El mundo de Kevin." }),
  ).toBeFocused();
  await page.getByRole("button", { name: "Volver al inicio" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Ideas que toman",
  );
  expect(
    await page.evaluate(() => document.documentElement.dataset.documentToken),
  ).toBe(documentToken);
  expect(errors).toEqual([]);
});

test("keyboard and pointer rotate the world, reset restores the composition", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await page.getByRole("button", { name: "Explorar portafolio" }).click();
  const canvas = page.locator("canvas");
  await expect(canvas).toBeVisible();
  await expect(page.locator("[data-zone=about]")).toBeVisible();
  const initial = await page.locator("[data-zone=about]").boundingBox();
  await canvas.focus();
  await page.keyboard.press("ArrowRight");
  await expect
    .poll(
      async () => (await page.locator("[data-zone=about]").boundingBox())?.x,
    )
    .not.toBe(initial?.x);
  await page.keyboard.press("Home");
  await expect
    .poll(async () =>
      Math.abs(
        (await page.locator("[data-zone=about]").boundingBox())!.x - initial!.x,
      ),
    )
    .toBeLessThan(1);
  await page.mouse.move(720, 500);
  await page.mouse.down();
  await page.mouse.move(890, 540, { steps: 10 });
  await page.mouse.up();
  await expect
    .poll(
      async () => (await page.locator("[data-zone=about]").boundingBox())?.x,
    )
    .not.toBe(initial?.x);
  await page.getByRole("button", { name: "Restablecer vista" }).click();
  await expect
    .poll(async () =>
      Math.abs(
        (await page.locator("[data-zone=about]").boundingBox())!.x - initial!.x,
      ),
    )
    .toBeLessThan(1);
  await expect(page.getByRole("status")).toHaveText(
    "Vista inicial restablecida.",
  );
  await canvas.focus();
  for (let i = 0; i < 60; i++) await page.keyboard.press("+");
  await expect(canvas).toBeVisible();
  await expect(page.locator("[data-zone]")).toHaveCount(4);
  await page.keyboard.press("Home");
  await page.screenshot({ path: "work/scene-desktop.png" });
  expect(errors).toEqual([]);
});

test("portrait mobile and landscape resize keep the world proportional", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
  await page.screenshot({ path: "work/welcome-mobile.png", fullPage: true });
  await page.getByRole("button", { name: "Explorar portafolio" }).click();
  await expect(page.locator("[data-zone]")).toHaveCount(4);
  await expect(page.locator("[data-zone=about]")).toBeVisible();
  await expect
    .poll(async () => (await page.locator("canvas").boundingBox())?.width)
    .toBe(390);
  let bounds = await page.locator("canvas").boundingBox();
  expect(bounds?.width).toBe(390);
  expect(bounds?.height).toBe(844);
  for (const label of await page.locator("[data-zone]").all()) {
    const box = (await label.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(390);
    expect(box.y).toBeGreaterThan(145);
    expect(box.y + box.height).toBeLessThan(650);
  }
  await page.screenshot({ path: "work/scene-mobile.png" });
  await page.setViewportSize({ width: 844, height: 390 });
  await expect
    .poll(async () => (await page.locator("canvas").boundingBox())?.width)
    .toBe(844);
  bounds = await page.locator("canvas").boundingBox();
  expect(bounds?.height).toBe(390);
  await page.screenshot({ path: "work/scene-landscape.png" });
});

test("unsupported WebGL and lost context retain an escape to the welcome", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      ...args: Parameters<typeof original>
    ) {
      if (String(args[0]).includes("webgl")) return null;
      return original.apply(this, args);
    } as typeof original;
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Explorar portafolio" }).click();
  await expect(page.getByRole("alert")).toContainText(
    "Volvamos a la superficie",
  );
  await expect(page.locator("canvas")).toHaveCount(0);
  await page.getByRole("button", { name: "Volver al inicio" }).click();
  await expect(
    page.getByRole("button", { name: "Explorar portafolio" }),
  ).toBeVisible();
});

test("context interruption can be recovered by entering again", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Explorar portafolio" }).click();
  await expect(page.locator("[data-zone]")).toHaveCount(4);
  await page
    .locator("canvas")
    .evaluate((canvas) =>
      canvas.dispatchEvent(new Event("webglcontextlost", { cancelable: true })),
    );
  await expect(page.getByRole("alert")).toContainText(
    "La conexión gráfica se interrumpió",
  );
  await page.getByRole("button", { name: "Volver al inicio" }).click();
  await page.getByRole("button", { name: "Explorar portafolio" }).click();
  await expect(page.locator("[data-zone]")).toHaveCount(4);
});

test("camera bounds hold after repeated zoom and orbit inputs", () => {
  const target = new Vector3(...CAMERA_TARGET);
  for (const portrait of [false, true]) {
    for (const key of [
      "+",
      "-",
      "ArrowUp",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
    ]) {
      let position = initialCameraPosition(portrait);
      let minRadius = Infinity,
        maxRadius = -Infinity,
        minPhi = Infinity,
        maxPhi = -Infinity,
        minY = Infinity;
      for (let step = 0; step < 500; step++) {
        position = navigateCamera(position, key, portrait);
        const orbit = new Spherical().setFromVector3(
          position.clone().sub(target),
        );
        minRadius = Math.min(minRadius, orbit.radius);
        maxRadius = Math.max(maxRadius, orbit.radius);
        minPhi = Math.min(minPhi, orbit.phi);
        maxPhi = Math.max(maxPhi, orbit.phi);
        minY = Math.min(minY, position.y);
      }
      expect(minRadius).toBeGreaterThanOrEqual(LIMITS.minDistance - 1e-8);
      expect(maxRadius).toBeLessThanOrEqual(LIMITS.maxDistance + 1e-8);
      expect(minPhi).toBeGreaterThanOrEqual(LIMITS.minPolar - 1e-8);
      expect(maxPhi).toBeLessThanOrEqual(LIMITS.maxPolar + 1e-8);
      expect(minY).toBeGreaterThan(0);
      expect(
        navigateCamera(position, "Home", portrait).distanceTo(
          initialCameraPosition(portrait),
        ),
      ).toBe(0);
    }
  }
});
