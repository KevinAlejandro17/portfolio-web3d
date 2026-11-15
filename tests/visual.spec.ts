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
    await page.getByLabel("Modo de cámara").selectOption("orbit");
    await expect(page.locator("canvas")).toHaveAttribute(
      "data-camera-mode",
      "orbit",
    );
    await page.waitForTimeout(200);
    await page.screenshot({ path: `work/sprint-3-${name}-orbit.png` });
    await page.getByLabel("Modo de cámara").selectOption("third-person");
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
