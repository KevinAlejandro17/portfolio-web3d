import { changeSceneSetting } from "./scene-controls";
import { test, expect } from "@playwright/test";

test("desktop, mobile and landscape reading screens and camera modes remain operable", async ({
  page,
}) => {
  for (const [name, width, height] of [
    ["desktop", 1440, 1000],
    ["mobile", 390, 844],
    ["landscape", 844, 390],
  ] as const) {
    await page.setViewportSize({ width, height });
    for (const route of [
      "galeria",
      "detalle/portafolio",
      "sobre-mi",
      "contacto",
      "lista/habilidades",
    ]) {
      await page.goto(`/#${route}`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
      await page.screenshot({
        path: `work/sprint-3-${name}-${route.replace("/", "-")}.png`,
        fullPage: true,
      });
    }
    await page.goto("/#exploracion");
    await expect(page.locator("[data-asset][data-state=ready]")).toHaveCount(4);
    await expect(page.locator("canvas")).toHaveAttribute(
      "data-avatar-position",
      /,/,
    );
    await changeSceneSetting(page, "Modo de cámara", "orbit");
    await expect(page.locator("canvas")).toHaveAttribute(
      "data-camera-mode",
      "orbit",
    );
    await page.waitForTimeout(200);
    await page.screenshot({ path: `work/sprint-3-${name}-orbit.png` });
    await changeSceneSetting(page, "Modo de cámara", "third-person");
    await expect(page.locator("canvas")).toHaveAttribute(
      "data-camera-mode",
      "third-person",
    );
    await page.waitForTimeout(1000);
    await page.screenshot({ path: `work/sprint-3-${name}-third-person.png` });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
  }
});

test("lighting presets load local HDRIs without external CDNs and render daylight and starry evening scenes", async ({
  page,
}) => {
  const requests: string[] = [];
  const errors: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });

  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/#exploracion");
  await expect(page.locator("[data-asset][data-state=ready]")).toHaveCount(4);
  await expect(page.locator("[data-loading-progress]")).toHaveAttribute(
    "data-loading-progress",
    "100",
  );
  await expect(page.locator(".world-labels.is-ready")).toBeVisible();

  const container = page.locator(".canvas-container");
  const canvas = page.locator("canvas");
  await expect(container).toHaveAttribute("data-lighting-preset", "daylight");
  await expect(container).toHaveAttribute("data-quality", "high");
  await expect(container).toHaveAttribute("data-renderer-backend", "webgl2");
  await expect(canvas).toHaveAttribute("data-plaza-shader", "active");
  await expect(canvas).toHaveAttribute("data-zone-ring-shader", "active");
  expect(requests.some((url) => url.includes("/assets/env/daylight.hdr"))).toBe(
    true,
  );
  await page.waitForTimeout(250);
  await page.screenshot({ path: "work/scene-desktop.png" });

  await changeSceneSetting(page, "Ambiente de luz", "evening");
  await expect(container).toHaveAttribute("data-lighting-preset", "evening");
  await expect
    .poll(() =>
      requests.some((url) => url.includes("/assets/env/evening.hdr")),
    )
    .toBe(true);
  await page.waitForTimeout(450);
  await page.screenshot({ path: "work/scene-evening.png" });

  await page.getByRole("button", { name: /Iniciar recorrido/ }).click();
  const tour = page.getByRole("group", { name: "Recorrido guiado" });
  await tour.getByRole("button", { name: "Ir a la parada 02: Proyectos" }).click();
  await expect(tour.getByRole("heading", { level: 2 })).toHaveText(
    "Proyectos",
  );
  await page.waitForTimeout(1650);
  await page.screenshot({ path: "work/scene-evening-focus.png" });

  await changeSceneSetting(page, "Ambiente de luz", "daylight");
  await expect(container).toHaveAttribute("data-lighting-preset", "daylight");
  await tour.getByRole("button", { name: /Salir del recorrido/ }).click();
  await changeSceneSetting(page, "Calidad gráfica", "low");
  await expect(container).toHaveAttribute("data-quality", "low");
  await page.waitForTimeout(1200);
  await page.screenshot({ path: "work/scene-low-quality.png" });
  await changeSceneSetting(page, "Calidad gráfica", "high");
  await expect(container).toHaveAttribute("data-quality", "high");

  expect([...new Set(requests.map((url) => new URL(url).origin))]).toEqual([
    "http://127.0.0.1:4173",
  ]);
  expect(errors).toEqual([]);
});
