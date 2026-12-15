import { test, expect } from "@playwright/test";

test("models are lazy, local, reusable and ready with no browser errors", async ({
  page,
}) => {
  const requests: string[] = [];
  const errors: string[] = [];
  page.on("request", (r) => requests.push(r.url()));
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.goto("/");
  expect(requests.filter((url) => url.endsWith(".glb"))).toHaveLength(0);
  expect(requests.filter((url) => url.endsWith(".hdr"))).toHaveLength(0);
  expect(requests.filter((url) => url.endsWith(".wav") || url.endsWith(".webm"))).toHaveLength(0);
  expect(requests.some((url) => url.includes("/draco/") || url.endsWith(".wasm"))).toBe(false);
  expect(requests.some((url) => /DebugTools|leva/i.test(url))).toBe(false);
  await page.getByRole("button", { name: "Explorar portafolio" }).click();
  await expect(page.locator("[data-asset][data-state=ready]")).toHaveCount(4);
  await expect(
    page.getByText("El mundo está listo.", { exact: true }),
  ).toBeAttached();
  await expect(page.locator("[data-loading-progress]")).toHaveAttribute(
    "data-loading-progress",
    "100",
  );
  await expect(page.locator("canvas")).toHaveAttribute("data-video-texture", "ready");
  await expect(page.locator("canvas")).toHaveAttribute("data-audio-ready", "true");
  expect(requests.filter((url) => url.endsWith(".glb"))).toHaveLength(6);
  expect(requests.some((url) => url.includes("/draco/"))).toBe(true);
  expect(requests.some((url) => url.includes("gstatic.com"))).toBe(false);
  expect(requests.some((url) => /DebugTools|leva/i.test(url))).toBe(false);
  expect(requests.some((url) => url.includes("/assets/textures/cloud.png"))).toBe(true);
  expect(requests.some((url) => url.includes("/assets/textures/stone-color.png"))).toBe(true);
  expect(requests.some((url) => url.includes("/assets/textures/project-preview.png"))).toBe(true);
  expect(requests.some((url) => url.includes("/assets/media/plaza-chime.wav"))).toBe(true);
  expect(requests.some((url) => url.includes("/assets/media/portfolio-demo.webm"))).toBe(true);
  expect(requests.some((url) => url.includes("/assets/icons/portal-emblem.svg"))).toBe(true);
  expect(requests.some((url) => url.includes("/fonts/droid-sans-bold.typeface.json"))).toBe(true);
  expect(requests.some((url) => url.includes("/assets/env/daylight.hdr"))).toBe(true);
  expect([...new Set(requests.map((url) => new URL(url).origin))]).toEqual([
    "http://127.0.0.1:4173",
  ]);
  await page.screenshot({ path: "work/sprint-2-desktop.png" });
  await page.getByRole("button", { name: "Volver al inicio" }).click();
  await page.getByRole("button", { name: "Explorar portafolio" }).click();
  await expect(page.locator("[data-asset][data-state=ready]")).toHaveCount(4);
  expect(requests.filter((url) => url.endsWith(".glb"))).toHaveLength(6);
  expect(errors).toEqual([]);
});

test("a failed model keeps the other assets and navigation usable and can be retried", async ({
  page,
}) => {
  let fail = true;
  await page.route("**/assets/models/gallery.glb", (route) =>
    fail
      ? route.fulfill({ status: 503, body: "unavailable" })
      : route.continue(),
  );
  await page.goto("/#exploracion");
  await expect(page.locator("[data-asset=gallery]")).toHaveAttribute(
    "data-state",
    "failed",
  );
  await expect(page.locator("[data-asset][data-state=ready]")).toHaveCount(3);
  await expect(page.locator("canvas")).toBeVisible();
  await page.getByRole("button", { name: "Secciones" }).click();
  await expect(
    page.getByRole("link", { name: "Ver mapa", exact: true }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("alert")).toHaveCount(0);
  fail = false;
  await page.getByRole("button", { name: "Reintentar carga" }).click();
  await expect(page.locator("[data-asset][data-state=ready]")).toHaveCount(4);
  await expect(
    page.getByRole("button", { name: "Reintentar carga" }),
  ).toHaveCount(0);
  await page.locator("[data-zone=projects]").click();
  await expect(page).toHaveURL(/#galeria$/);
});

test("missing Matcap is isolated and recovers alongside portrait and landscape resize", async ({
  page,
}) => {
  let fail = true;
  await page.route("**/assets/textures/copper-matcap.png", (route) =>
    fail ? route.fulfill({ status: 404, body: "missing" }) : route.continue(),
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#exploracion");
  await expect(page.locator("[data-asset=skills]")).toHaveAttribute(
    "data-state",
    "failed",
  );
  await expect(page.locator("[data-asset=avatar]")).toHaveAttribute(
    "data-state",
    "ready",
  );
  fail = false;
  await page.getByRole("button", { name: "Reintentar carga" }).click();
  await expect(page.locator("[data-asset][data-state=ready]")).toHaveCount(4);
  await page.screenshot({ path: "work/sprint-2-mobile.png" });
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(page.locator("canvas")).toHaveJSProperty("clientWidth", 844);
  await page.screenshot({ path: "work/sprint-2-landscape.png" });
});
