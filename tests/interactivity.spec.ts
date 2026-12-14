import { test, expect, type Page } from "@playwright/test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ProjectCard, ProjectDetail } from "../src/content/PortfolioContent";
import { PerspectiveCamera, Vector3 } from "three";
import { CAMERA_TARGET, INITIAL_CAMERA, ZONES } from "../src/scene/world";
import {
  projectTitle,
  textOrPending,
  safeExternalUrl,
} from "../src/content/portfolio";
import { validateContact } from "../src/content/contact";

async function ready(page: Page) {
  await page.goto("/#exploracion");
  await expect(page.locator("[data-asset][data-state=ready]")).toHaveCount(4);
  await expect(page.locator("[data-zone=about]")).toBeVisible();
  await expect(page.locator("canvas")).toHaveAttribute(
    "data-avatar-position",
    /,/,
  );
}
async function position(page: Page) {
  return (await page.locator("canvas").getAttribute("data-avatar-position"))!
    .split(",")
    .map(Number);
}
async function camera(page: Page) {
  return (await page.locator("canvas").getAttribute("data-camera-position"))!
    .split(",")
    .map(Number);
}

test("movement stops on key release, focus loss, hidden tab and mode change; follow camera travels with avatar", async ({
  page,
}) => {
  await ready(page);
  await page.getByLabel("Modo de cámara").selectOption("third-person");
  const canvas = page.locator("canvas");
  await expect(canvas).toHaveAttribute("data-camera-mode", "third-person");
  await expect(canvas).toHaveAttribute("data-camera-position", /,/);
  await expect
    .poll(async () =>
      Math.abs((await camera(page))[2] - (await position(page))[2] - 5),
    )
    .toBeLessThan(0.05);
  await canvas.focus();
  const start = await position(page);
  await page.keyboard.down("w");
  await expect
    .poll(async () => (await position(page))[2])
    .toBeLessThan(start[2] - 0.35);
  await page.keyboard.up("w");
  const released = await position(page);
  await page.waitForTimeout(250);
  expect(Math.abs((await position(page))[2] - released[2])).toBeLessThan(0.12);
  const beforeCamera = await camera(page);
  await page.keyboard.down("s");
  await expect
    .poll(async () => (await position(page))[2])
    .toBeGreaterThan(released[2] + 0.3);
  await page.keyboard.up("s");
  await expect
    .poll(async () => (await camera(page))[2])
    .toBeGreaterThan(beforeCamera[2] + 0.15);
  for (const lose of ["window", "canvas", "hidden"]) {
    await canvas.focus();
    await page.keyboard.down("a");
    await page.waitForTimeout(120);
    if (lose === "window")
      await page.evaluate(() => window.dispatchEvent(new Event("blur")));
    if (lose === "canvas")
      await page
        .getByRole("link", { name: "Abrir Portafolio espacial", exact: true })
        .focus();
    if (lose === "hidden")
      await page.evaluate(() => {
        Object.defineProperty(document, "hidden", {
          configurable: true,
          value: true,
        });
        document.dispatchEvent(new Event("visibilitychange"));
      });
    await page.waitForTimeout(100);
    const stopped = await position(page);
    await page.waitForTimeout(220);
    expect(Math.abs((await position(page))[0] - stopped[0])).toBeLessThan(0.06);
    await page.keyboard.up("a");
    if (lose === "hidden")
      await page.evaluate(() => {
        delete (document as unknown as Record<string, unknown>).hidden;
      });
  }
  await canvas.focus();
  await page.keyboard.down("d");
  await page.getByLabel("Modo de cámara").selectOption("orbit");
  await page.keyboard.up("d");
  await expect(canvas).toHaveAttribute("data-camera-mode", "orbit");
  const stop = await position(page);
  await page.waitForTimeout(200);
  expect(Math.abs((await position(page))[0] - stop[0])).toBeLessThan(0.06);
  await page.getByLabel("Modo de cámara").selectOption("third-person");
  await page
    .getByRole("link", { name: "Abrir Portafolio espacial", exact: true })
    .focus();
  const htmlFocus = await position(page);
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("w");
  expect(Math.abs((await position(page))[0] - htmlFocus[0])).toBeLessThan(0.06);
  await page.getByRole("button", { name: "Volver al inicio" }).click();
  await page.getByRole("button", { name: "Explorar portafolio" }).click();
  await expect(canvas).toHaveAttribute("data-avatar-position", /,/);
  expect(Math.abs((await position(page))[0])).toBeLessThan(0.06);
});

test("stand raycasting highlights and opens the verified project; keyboard alternative opens same detail", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await ready(page);
  const view = page.viewportSize()!;
  const c = new PerspectiveCamera(40, view.width / view.height, 0.1, 320);
  c.position.set(...INITIAL_CAMERA);
  c.lookAt(...CAMERA_TARGET);
  c.updateMatrixWorld();
  const projectsZone = ZONES.find((zone) => zone.id === "projects")!;
  const p = new Vector3(
    projectsZone.position[0] + 0.15,
    1.52,
    projectsZone.position[2] + 0.55,
  ).project(c);
  const x = ((p.x + 1) * view.width) / 2,
    y = ((-p.y + 1) * view.height) / 2;
  await page.mouse.move(x, y);
  await expect(page.locator("canvas")).toHaveCSS("cursor", "pointer");
  await page.screenshot({ path: "work/sprint-3-stand-hover.png" });
  await page.mouse.move(2, view.height / 2);
  await expect(page.locator("canvas")).not.toHaveCSS("cursor", "pointer");
  await page.mouse.click(x, y);
  await expect(page).toHaveURL(/#detalle\/portafolio$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  await expect(
    page.getByRole("heading", { name: "Tecnologías", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Ver repositorio (nueva pestaña)" }),
  ).toHaveAttribute(
    "href",
    "https://github.com/KevinAlejandro17/portfolio-web3d",
  );
  await page.goto("/#exploracion");
  const link = page.getByRole("link", {
    name: "Abrir Portafolio espacial",
    exact: true,
  });
  await link.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#detalle\/portafolio$/);
  expect(errors).toEqual([]);
});

test("interactive zone prop opens contextual Html 3D card with verified content", async ({
  page,
}) => {
  const errors: string[] = [];
  const requests: string[] = [];
  page.on("request", (r) => requests.push(r.url()));
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await ready(page);
  const view = page.viewportSize()!;
  const c = new PerspectiveCamera(40, view.width / view.height, 0.1, 320);
  c.position.set(...INITIAL_CAMERA);
  c.lookAt(...CAMERA_TARGET);
  c.updateMatrixWorld();
  const skillsZone = ZONES.find((zone) => zone.id === "skills")!;
  const orb = new Vector3(
    skillsZone.position[0],
    1.96,
    skillsZone.position[2] + 2.0,
  ).project(c);
  const x = ((orb.x + 1) * view.width) / 2;
  const y = ((-orb.y + 1) * view.height) / 2;
  await page.mouse.move(x, y);
  await expect(page.locator("canvas")).toHaveCSS("cursor", "pointer");
  await page.mouse.click(x, y);
  const card = page.locator('[data-scene-card="Experiencia 3D"]');
  await expect(card).toBeVisible();
  await expect(card).toContainText("Three.js, React Three Fiber, Drei y Rapier");
  await page.screenshot({ path: "work/scene-prop-card.png" });
  await card.getByRole("link", { name: "Ver habilidades" }).click();
  await expect(page).toHaveURL(/#lista\/habilidades$/);
  expect([...new Set(requests.map((url) => new URL(url).origin))]).toEqual([
    "http://127.0.0.1:4173",
  ]);
  expect(errors).toEqual([]);
});

test("gallery filters survive details, reload and history; profile and skills stay readable without WebGL", async ({
  page,
}) => {
  const requests: string[] = [];
  page.on("request", (r) => requests.push(r.url()));
  await page.goto("/#galeria");
  for (const name of ["Todos", "Interfaces web", "Experiencias 3D"]) {
    await page.getByRole("button", { name, exact: true }).click();
    await expect(
      page.getByRole("button", { name, exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("status")).toHaveText("1 proyecto disponible");
  }
  await page.getByRole("link", { name: "Ver proyecto", exact: true }).click();
  await page
    .getByRole("link", { name: "Volver a proyectos", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Experiencias 3D", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Experiencias 3D", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.goto("/#sobre-mi");
  await expect(
    page.getByRole("region", { name: "Perfil de Kevin Abadia" }),
  ).toContainText("Soy Kevin Abadia");
  await expect(
    page.getByRole("region", { name: "Habilidades del portafolio" }),
  ).toContainText("Rapier");
  await page.goto("/#lista/habilidades");
  await expect(page.locator("#habilidades > h2")).toBeFocused();
  expect(
    requests.some((url) => /PhysicsWorld|PortfolioCanvas|\.glb|wasm/.test(url)),
  ).toBe(false);
});

async function fill(page: Page) {
  await page.getByLabel("Nombre", { exact: true }).fill("Visitante de prueba");
  await page
    .getByLabel("Correo electrónico", { exact: true })
    .fill("visitor@example.com");
  await page
    .getByLabel("Mensaje", { exact: true })
    .fill("Mensaje de prueba sin entrega real.");
}

test("contact validation and demonstration never send; professional links and pending channels are explicit", async ({
  page,
}) => {
  let sends = 0;
  await page.route("**/api/contact", async (route) => {
    sends++;
    await route.fulfill({ status: 503, json: { accepted: false } });
  });
  await page.goto("/#contacto");
  await page
    .getByRole("button", { name: "Enviar mensaje", exact: true })
    .click();
  await expect(page.getByLabel("Nombre", { exact: true })).toBeFocused();
  await expect(page.getByLabel("Nombre", { exact: true })).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await fill(page);
  await page.getByLabel("Correo electrónico", { exact: true }).fill("invalid");
  await page
    .getByRole("button", { name: "Enviar mensaje", exact: true })
    .click();
  await expect(
    page.getByLabel("Correo electrónico", { exact: true }),
  ).toBeFocused();
  await fill(page);
  await page
    .getByRole("button", {
      name: "Probar validación (sin enviar)",
      exact: true,
    })
    .click();
  await expect(page.getByRole("status")).toHaveText(
    "Demostración validada. No se ha enviado ningún mensaje.",
  );
  expect(sends).toBe(0);
  await page
    .getByRole("button", { name: "Enviar mensaje", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText(
    "pendiente de configurar",
  );
  expect(sends).toBe(1);
  const github = page.getByRole("link", { name: /Abrir GitHub de Kevin/ });
  await expect(github).toHaveAttribute("target", "_blank");
  await expect(github).toHaveAttribute(
    "href",
    "https://github.com/KevinAlejandro17",
  );
  await expect(page.locator(".contact-channels")).toContainText(
    "LinkedIn: pendiente",
  );
});

test("contact loading, duplicate prevention, rejected response and accepted response use server evidence", async ({
  page,
}) => {
  const keys: string[] = [];
  let outcome: "failure" | "unconfirmed" | "accepted" = "failure";
  await page.route("**/api/contact", async (route) => {
    keys.push(route.request().headers()["idempotency-key"]);
    await new Promise((resolve) => setTimeout(resolve, 400));
    await route.fulfill({
      status: outcome === "failure" ? 502 : 200,
      json:
        outcome === "accepted"
          ? { accepted: true, id: "test-provider-id" }
          : { accepted: false },
    });
  });
  await page.goto("/#contacto");
  await fill(page);
  const send = page.getByRole("button", {
    name: "Enviar mensaje",
    exact: true,
  });
  await send.click();
  await expect(page.getByRole("form")).toHaveAttribute("aria-busy", "true");
  await expect(
    page.getByRole("button", { name: "Enviando…", exact: true }),
  ).toBeDisabled();
  await page.getByRole("form").evaluate((form) => {
    form.dispatchEvent(
      new Event("submit", { bubbles: true, cancelable: true }),
    );
  });
  await expect(page.getByRole("status")).toContainText("No se pudo confirmar");
  expect(keys).toHaveLength(1);
  outcome = "unconfirmed";
  await send.click();
  await expect(page.getByRole("status")).toContainText("No se pudo confirmar");
  outcome = "accepted";
  await send.click();
  await expect(page.getByRole("status")).toContainText(
    "El servicio aceptó tu mensaje",
  );
  expect(keys).toHaveLength(3);
  expect(new Set(keys).size).toBe(1);
  await expect(page.getByLabel("Mensaje", { exact: true })).toHaveValue(
    "Mensaje de prueba sin entrega real.",
  );
});

test("incomplete data is readable and contact boundaries are validated", () => {
  const incomplete = { id: "incompleto", categories: [] };
  const card = renderToStaticMarkup(
    createElement(ProjectCard, { project: incomplete }),
  );
  const detail = renderToStaticMarkup(
    createElement(ProjectDetail, { project: incomplete }),
  );
  expect(card).toContain("Proyecto sin título");
  expect(card).toContain("Tecnologías pendientes.");
  expect(detail).toContain("Información pendiente.");
  expect(detail).toContain("Ver repositorio");
  expect(detail).not.toContain('href="undefined"');
  expect(projectTitle()).toBe("Proyecto sin título");
  expect(textOrPending("  ")).toBe("Información pendiente.");
  expect(safeExternalUrl("javascript:alert(1)")).toBeUndefined();
  expect(
    validateContact({ name: " ", email: "a@b", message: "short" }),
  ).toHaveProperty("email");
  expect(
    validateContact({
      name: "Kevin",
      email: "a@example.com",
      message: "mensaje completo",
    }),
  ).toEqual({});
});

test("keyboard-driven avatar collides with the plaza, changes direction and stays inside the island", async ({
  page,
}) => {
  await ready(page);
  await page.getByLabel("Modo de cámara").selectOption("third-person");
  await page.locator("canvas").focus();
  await page.keyboard.down("w");
  await expect.poll(async () => (await position(page))[2]).toBeLessThan(2.15);
  await page.waitForTimeout(350);
  expect((await position(page))[2]).toBeGreaterThan(1.75);
  await page.keyboard.up("w");
  const againstPlaza = (await position(page))[2];
  await page.keyboard.down("s");
  await expect
    .poll(async () => (await position(page))[2])
    .toBeGreaterThan(againstPlaza + 0.4);
  await expect
    .poll(async () => (await position(page))[2])
    .toBeGreaterThan(10.95);
  await page.waitForTimeout(300);
  expect((await position(page))[2]).toBeLessThan(11.3);
  expect((await position(page))[1]).toBeGreaterThan(0.4);
  await page.keyboard.up("s");
  await page.screenshot({ path: "work/sprint-3-boundary.png" });
});
