import { test, expect } from "@playwright/test";
import { ZONES } from "../src/scene/world";

test("direct HTML entry, sections and browser history work without loading the renderer", async ({
  page,
}) => {
  const resources: string[] = [];
  page.on("request", (request) => resources.push(request.url()));
  await page.goto("/#lista/habilidades");
  await expect(page.locator("#habilidades > h2")).toBeFocused();
  await expect(page.locator("canvas")).toHaveCount(0);
  expect(resources.some((url) => /PortfolioCanvas.*\.js/.test(url))).toBe(
    false,
  );
  await page
    .getByRole("navigation", { name: "Secciones del portafolio" })
    .getByRole("link", { name: "Proyectos" })
    .click();
  await expect(page.locator("#proyectos > h2")).toBeFocused();
  await page.getByRole("link", { name: "Ver proyecto Portafolio espacial" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Portafolio espacial",
  );
  await page.goBack();
  await expect(page).toHaveURL(/#lista\/proyectos$/);
  await expect(page.locator("#proyectos > h2")).toBeFocused();
  await page.reload();
  await expect(page.locator("#proyectos > h2")).toBeFocused();
  await page.goto("/#detalle/desconocido");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Proyecto no encontrado",
  );
});

test("public projects link to their sites and the degree project stays private", async ({ page }) => {
  await page.goto("/#galeria");
  await expect(page.locator(".project-card")).toHaveCount(5);
  for (const [title, url] of [
    ["Pizzería Verona", "https://pizzeriaverona.com.co/"],
    ["Bloomy", "https://bloomybeauty.com.co/"],
    ["Logística Águila", "https://logisticaaguila.com.co/"],
  ]) {
    await page.getByRole("link", { name: "Ver proyecto " + title }).click();
    await expect(page).toHaveTitle(title + " · Kevin Abadia");
    await expect(page.getByRole("link", { name: /Visitar sitio/ })).toHaveAttribute("href", url);
    await expect(page.locator(".detail-layout")).not.toContainText("pendiente");
    await expect(page.getByRole("heading", { name: "Participación" })).toBeVisible();
    if (title === "Logística Águila") {
      await expect(page.locator(".detail-main")).toContainText("Desarrollé el sitio completo");
    }
    if (title === "Pizzería Verona") {
      const photo = page.getByRole("img", { name: /registro de productos/ });
      await photo.scrollIntoViewIfNeeded();
      await expect(photo).toHaveJSProperty("naturalWidth", 1340);
      await expect(photo).toHaveJSProperty("naturalHeight", 850);
      await expect(page.getByRole("link", { name: /Ampliar imagen/ })).toHaveAttribute(
        "href", "/assets/media/verona-formulario.png",
      );
    }
    await page.getByRole("link", { name: "Volver a proyectos" }).click();
  }
  await page.getByRole("link", { name: /Ver proyecto Gestión curricular/ }).click();
  await expect(page.locator(".detail-layout")).toContainText("Universidad del Valle");
  await expect(page.locator('.detail-layout a:not([href^="#"])')).toHaveCount(0);
  await expect(page.locator(".detail-layout img")).toHaveCount(0);
});

test("welcome actions and each map destination remain in the same document", async ({
  page,
}) => {
  await page.goto("/");
  await page.evaluate(
    () => (document.documentElement.dataset.session = "same-document"),
  );
  await page.getByRole("link", { name: "Ir a proyectos", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Ideas puestas en práctica.",
  );
  for (const [zone, route, heading] of [
    ["Sobre mí", "sobre-mi", "Sobre mí"],
    ["Proyectos", "galeria", "Ideas puestas en práctica."],
    ["Habilidades", "lista/habilidades", "Todo el portafolio, a tu ritmo."],
    ["Contacto", "contacto", "Toda idea empieza conversando."],
  ]) {
    await page.evaluate(() => {
      location.hash = "#mapa";
    });
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Un mundo con cuatro paradas.",
    );
    await page
      .getByRole("navigation", { name: "Zonas del mapa" })
      .getByRole("link", { name: new RegExp(zone) })
      .click();
    await expect(page).toHaveURL(new RegExp(`#${route}$`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
    expect(
      await page.evaluate(() => document.documentElement.dataset.session),
    ).toBe("same-document");
  }
});

test("unsupported WebGL offers an operable HTML portfolio", async ({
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
  await page.goto("/#exploracion");
  await page
    .getByRole("alert")
    .getByRole("link", { name: "Abrir portafolio en lista" })
    .click();
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  await expect(page.locator("#contacto")).toContainText("GitHub");
});

test("world labels navigate and camera help keeps the view still", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/#exploracion");
  const about = page.locator("[data-zone=about]");
  await expect(about).toBeVisible();
  const initial = await about.getAttribute("style");
  const settings = page.getByRole("button", { name: "Ajustes" });
  await settings.focus();
  await page.keyboard.press("Enter");
  const summary = page.getByText("Controles de la cámara", { exact: true });
  await summary.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".camera-help")).toHaveAttribute("open", "");
  await expect(page.locator(".camera-help")).toContainText(
    "Flechas".toLowerCase(),
  );
  await page.keyboard.press("ArrowRight");
  await expect(about).toHaveAttribute("style", initial!);
  await page.keyboard.press("Enter");
  await expect(page.locator(".camera-help")).not.toHaveAttribute("open", "");
  await page.keyboard.press("Escape");
  await expect(settings).toBeFocused();
  await expect(summary).toBeHidden();
  await about.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#sobre-mi$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  expect(errors).toEqual([]);
});

test("scene panels group secondary actions and stay operable on small screens", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#exploracion");
  await expect(page.locator(".world-labels.is-ready")).toBeVisible();
  const sections = page.getByRole("button", { name: "Secciones" });
  const settings = page.getByRole("button", { name: "Ajustes" });
  const map = page.getByRole("link", { name: "Ver mapa" });
  const camera = page.getByLabel("Modo de cámara");
  await expect(map).toBeHidden();
  await expect(camera).toBeHidden();
  await expect(page.getByRole("link", { name: "Vista en lista" })).toBeVisible();
  await sections.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  const links = page.locator("#scene-sections ol a");
  await expect(links).toHaveCount(ZONES.length);
  await expect(links.first()).toBeFocused();
  await expect(map).toBeVisible();
  await settings.click();
  await expect(map).toBeHidden();
  await expect(camera).toBeVisible();
  await expect(page.getByRole("button", { name: "Ver colliders" })).toBeHidden();
  await page.setViewportSize({ width: 844, height: 390 });
  await page.getByText("Opciones técnicas").click();
  await expect(page.getByRole("button", { name: "Ver colliders" })).toBeVisible();
  await page.mouse.click(8, 100);
  await expect(camera).toBeHidden();
  await sections.click();
  await map.click();
  await expect(page).toHaveURL(/#mapa$/);
});

test("lost WebGL context retains list navigation and can be remounted", async ({
  page,
}) => {
  await page.goto("/#exploracion");
  await expect(page.locator("[data-zone=about]")).toBeVisible();
  await page
    .locator("canvas")
    .evaluate((canvas) =>
      canvas.dispatchEvent(new Event("webglcontextlost", { cancelable: true })),
    );
  await page
    .getByRole("alert")
    .getByRole("link", { name: "Abrir portafolio en lista" })
    .click();
  await expect(page.locator("#perfil")).toBeVisible();
  await page
    .getByRole("link", { name: "Volver al mundo", exact: true })
    .click();
  await expect(page.locator("[data-zone=about]")).toBeVisible();
});

test("all HTML destinations fit mobile and map positions remain discoverable", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const route of [
    "bienvenida",
    "mapa",
    "galeria",
    "sobre-mi",
    "contacto",
    "lista",
    "detalle/portafolio",
  ]) {
    await page.goto(`/#${route}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(390);
  }
  await page.goto("/#mapa");
  await page
    .getByText("Datos espaciales del blockout", { exact: true })
    .click();
  await expect(page.locator(".spatial-data")).toContainText(
    `x = ${ZONES[0].position[0]} · z = ${ZONES[0].position[2]}`,
  );
  await page.screenshot({ path: "work/map-mobile.png", fullPage: true });
});

test("guided tour flies between stops, exits with Escape and enters a zone", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/#exploracion");
  const about = page.locator("[data-zone=about]");
  await expect(about).toBeVisible();
  const overview = await about.getAttribute("style");
  await page.getByRole("button", { name: /Iniciar recorrido/ }).click();
  const tour = page.getByRole("group", { name: "Recorrido guiado" });
  await expect(tour.getByRole("link", { name: "Entrar a Sobre mí" })).toBeFocused();
  await expect(tour.getByRole("heading", { level: 2 })).toHaveText("Sobre mí");
  await expect(about).toHaveClass(/is-active/);
  await expect(page.getByRole("status")).toContainText("Parada 01 de 4");
  await expect.poll(() => about.getAttribute("style")).not.toBe(overview);
  await tour.getByRole("button", { name: "Parada siguiente" }).click();
  await expect(tour.getByRole("heading", { level: 2 })).toHaveText("Proyectos");
  await tour.getByRole("button", { name: "Parada anterior" }).click();
  await tour.getByRole("button", { name: "Parada anterior" }).click();
  await expect(tour.getByRole("heading", { level: 2 })).toHaveText("Contacto");
  await page.locator("canvas").focus();
  await page.keyboard.press("Escape");
  await expect(tour.getByRole("heading")).toHaveCount(0);
  await expect.poll(() => about.getAttribute("style")).toBe(overview);
  await page.getByRole("button", { name: /Iniciar recorrido/ }).click();
  await page.keyboard.press("Escape");
  await expect(tour.getByRole("button", { name: /Iniciar recorrido/ })).toBeFocused();
  await page.keyboard.press("Enter");
  await tour.getByRole("button", { name: "Ir a la parada 02: Proyectos" }).click();
  await tour.getByRole("link", { name: "Entrar a Proyectos" }).click();
  await expect(page).toHaveURL(/#galeria$/);
  expect(errors).toEqual([]);
});
