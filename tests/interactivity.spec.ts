import { changeSceneSetting } from "./scene-controls";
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
async function animation(page: Page) {
  return await page.locator("canvas").getAttribute("data-avatar-animation");
}

test("movement stops on key release, focus loss, hidden tab and mode change; follow camera travels with avatar", async ({
  page,
}) => {
  await ready(page);
  await changeSceneSetting(page, "Modo de cámara", "third-person");
  const canvas = page.locator("canvas");
  await expect(canvas).toHaveAttribute("data-camera-mode", "third-person");
  await expect(canvas).toHaveAttribute("data-camera-position", /,/);
  await expect
    .poll(async () =>
      Math.abs((await camera(page))[2] - (await position(page))[2] - 7),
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
  await expect.poll(() => animation(page)).toBe("Idle");
  const parked = await position(page);
  // Normal release allows a short coast. Once parked there is no drift.
  expect(Math.abs(parked[2] - released[2])).toBeLessThan(0.55);
  await page.waitForTimeout(250);
  expect(Math.abs((await position(page))[2] - parked[2])).toBeLessThan(0.02);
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
    await page.keyboard.down("w");
    await page.waitForTimeout(120);
    if (lose === "window")
      await page.evaluate(() => window.dispatchEvent(new Event("blur")));
    if (lose === "canvas")
      await page
        .getByRole("link", { name: "Vista en lista", exact: true })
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
    expect(Math.abs((await position(page))[2] - stopped[2])).toBeLessThan(0.06);
    await page.keyboard.up("w");
    await page.keyboard.up("a");
    if (lose === "hidden")
      await page.evaluate(() => {
        delete (document as unknown as Record<string, unknown>).hidden;
      });
  }
  await canvas.focus();
  await page.keyboard.down("d");
  await changeSceneSetting(page, "Modo de cámara", "orbit");
  await page.keyboard.up("d");
  await expect(canvas).toHaveAttribute("data-camera-mode", "orbit");
  await expect.poll(() => position(page)).toEqual([0, 1.1, 4.55]);
  await changeSceneSetting(page, "Modo de cámara", "third-person");
  await page
    .getByRole("link", { name: "Vista en lista", exact: true })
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
  await page.getByRole("button", { name: "Secciones" }).click();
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
    await expect(page.getByRole("status")).toHaveText(
      name === "Experiencias 3D" ? "1 proyecto disponible" : "5 proyectos disponibles",
    );
  }
  await page.getByRole("link", { name: "Ver proyecto Portafolio espacial" }).click();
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
  await expect(page.locator(".contact-channels")).not.toContainText("pendiente");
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
  expect(card).toContain("Información pendiente.");
  expect(card).not.toContain("Tecnologías pendientes.");
  expect(detail).toContain("Información pendiente.");
  expect(detail).not.toContain("Ver repositorio");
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

test("ship clears the central island, changes direction and stays within flight bounds", async ({
  page,
}) => {
  await ready(page);
  await changeSceneSetting(page, "Modo de cámara", "third-person");
  await page.locator("canvas").focus();
  await page.keyboard.down("w");
  await expect.poll(async () => (await position(page))[2]).toBeLessThan(2.15);
  await expect.poll(async () => (await position(page))[1]).toBeGreaterThan(3.5);
  await expect.poll(async () => (await position(page))[2]).toBeLessThan(-2);
  await page.keyboard.up("w");
  const againstPlaza = (await position(page))[2];
  await page.keyboard.down("s");
  await expect
    .poll(async () => (await position(page))[2])
    .toBeGreaterThan(againstPlaza + 0.4);
  await expect
    .poll(async () => (await position(page))[2])
    .toBeGreaterThan(13.95);
  await page.waitForTimeout(300);
  expect((await position(page))[2]).toBeLessThan(14.3);
  expect((await position(page))[1]).toBeGreaterThan(0.4);
  await page.keyboard.up("s");
  await page.screenshot({ path: "work/sprint-3-boundary.png" });
});

test("third-person jump, sprint, orbital camera rotation and animation transitions (Idle -> Walk -> Run -> Jump)", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await ready(page);
  await changeSceneSetting(page, "Modo de cámara", "third-person");
  const canvas = page.locator("canvas");
  await expect(canvas).toHaveAttribute("data-avatar-animation", "Idle");
  await canvas.focus();

  // Walk
  await page.keyboard.down("w");
  await expect.poll(() => animation(page)).toBe("Walk");
  const walkStart = await position(page);
  // Software rendering can take more than 300 ms to publish the next frame.
  await expect
    .poll(async () => (await position(page))[2], { intervals: [100] })
    .toBeLessThan(walkStart[2] - 0.5);
  const walkEnd = await position(page);

  // Sprint (Shift)
  await page.keyboard.down("ShiftLeft");
  await expect.poll(() => animation(page)).toBe("Run");
  await expect
    .poll(async () => (await position(page))[2], { intervals: [100] })
    .toBeLessThan(walkEnd[2] - 1.0);
  await page.keyboard.up("ShiftLeft");
  await page.keyboard.up("w");
  await expect.poll(() => animation(page)).toBe("Idle");

  // Jump (Space)
  const preJumpY = (await position(page))[1];
  await page.keyboard.down("Space");
  await expect.poll(() => animation(page)).toBe("Jump");
  await expect
    .poll(async () => (await position(page))[1])
    .toBeGreaterThan(preJumpY + 0.45);
  await page.keyboard.up("Space");
  await expect.poll(() => animation(page)).toBe("Idle");
  await expect.poll(async () => (await position(page))[1]).toBeLessThan(preJumpY + 0.12);

  // Orbital camera rotation (Q key) + camera-relative forward movement
  const yawBefore = Number(await canvas.getAttribute("data-camera-yaw"));
  await page.keyboard.down("q");
  await expect
    .poll(async () => Number(await canvas.getAttribute("data-camera-yaw")))
    .toBeGreaterThan(yawBefore + 0.4);
  await page.keyboard.up("q");

  const rotStart = await position(page);
  await page.keyboard.down("w");
  await expect
    .poll(async () => Math.abs((await position(page))[0] - rotStart[0]))
    .toBeGreaterThan(0.25);
  await page.keyboard.up("w");
  expect(errors).toEqual([]);
});

test("zone sensor detects arrival at Proyectos in third-person without blocking movement", async ({
  page,
}) => {
  await ready(page);
  await changeSceneSetting(page, "Modo de cámara", "third-person");
  const canvas = page.locator("canvas");
  await expect(page.locator(".canvas-container")).toHaveAttribute(
    "data-active-sensor",
    "none",
  );
  await canvas.focus();

  // Select a bearing, then use forward thrust to approach Proyectos.
  const course = page.getByRole("button", { name: "Orientar nave hacia Proyectos" });
  await course.click();
  await expect(canvas).toBeFocused();
  await expect(course).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.down("ShiftLeft");
  await page.keyboard.down("w");
  await expect(page.locator(".canvas-container")).toHaveAttribute(
    "data-active-sensor",
    "projects",
  );
  await page.keyboard.up("w");
  await page.keyboard.up("ShiftLeft");
  await expect(course).toHaveAttribute("aria-pressed", "false");
  const banner = page.locator('[data-sensor-zone="projects"]');
  await expect(banner).toBeVisible();
  await expect(
    banner.getByRole("link", { name: "Abrir Proyectos" }),
  ).toHaveAttribute("href", "#galeria");
  await expect(page.getByRole("group", { name: "Recorrido guiado" })).toBeHidden();

  // Back out along the same bearing without swinging the chase camera.
  const arrivedYaw = Number(await canvas.getAttribute("data-camera-yaw"));
  await page.keyboard.down("s");
  await expect.poll(async () => (await position(page))[0]).toBeLessThan(3.6);
  await page.keyboard.up("s");
  expect(Number(await canvas.getAttribute("data-camera-yaw"))).toBeCloseTo(arrivedYaw, 1);
  await expect(page.locator(".canvas-container")).toHaveAttribute(
    "data-active-sensor",
    "none",
  );
});

test("dynamic plaza spheres respond to impulse and Rapier debug toggles colliders", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await ready(page);
  const canvas = page.locator("canvas");
  await expect(canvas).toHaveAttribute("data-dynamic-impulses", "0");
  await expect(canvas).toHaveAttribute("data-plaza-orb-positions", /orb-cobalt/);
  const initialOrbs = await canvas.getAttribute("data-plaza-orb-positions");

  const view = page.viewportSize()!;
  const c = new PerspectiveCamera(40, view.width / view.height, 0.1, 320);
  c.position.set(...INITIAL_CAMERA);
  c.lookAt(...CAMERA_TARGET);
  c.updateMatrixWorld();
  const cobalt = new Vector3(3.12, 0.43, -0.35).project(c);
  const x = ((cobalt.x + 1) * view.width) / 2;
  const y = ((-cobalt.y + 1) * view.height) / 2;

  await page.mouse.move(x, y);
  await expect(canvas).toHaveCSS("cursor", "pointer");
  await page.mouse.click(x, y);

  await expect
    .poll(async () => Number(await canvas.getAttribute("data-dynamic-impulses")))
    .toBeGreaterThanOrEqual(1);
  await expect
    .poll(async () => await canvas.getAttribute("data-plaza-orb-positions"))
    .not.toBe(initialOrbs);

  await page.getByRole("button", { name: "Ajustes" }).click();
  await page.getByText("Opciones técnicas").click();
  const debugBtn = page.getByRole("button", { name: "Ver colliders" });
  await expect(debugBtn).toHaveAttribute("aria-pressed", "false");
  await debugBtn.click();
  await expect(debugBtn).toHaveAttribute("aria-pressed", "true");
  await expect(canvas).toHaveAttribute("data-physics-debug", "true");
  const kinBefore = await canvas.getAttribute("data-kinematic-y");
  await expect
    .poll(async () => await canvas.getAttribute("data-kinematic-y"))
    .not.toBe(kinBefore);
  await debugBtn.click();
  await expect(debugBtn).toHaveAttribute("aria-pressed", "false");
  expect(errors).toEqual([]);
});

test("mobile third-person virtual joystick and Sprint/Jump buttons drive the avatar without overflow", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await ready(page);
  await changeSceneSetting(page, "Modo de cámara", "third-person");
  const canvas = page.locator("canvas");
  const joystick = page.locator('[data-virtual-joystick="true"]');
  await expect(joystick).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBe(390);

  await page.getByRole("button", { name: "Acelerar" }).click();
  await expect(page.getByRole("button", { name: "Acelerar" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  const box = (await joystick.boundingBox())!;
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  const start = await position(page);

  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx, cy - 26, { steps: 5 });
  await expect.poll(() => animation(page)).toBe("Run");
  await expect
    .poll(async () => (await position(page))[2])
    .toBeLessThan(start[2] - 0.5);
  await page.mouse.up();

  await page.getByRole("button", { name: "Elevar" }).click();
  await expect.poll(() => animation(page)).toBe("Jump");
  await expect
    .poll(async () => (await position(page))[1])
    .toBeGreaterThan(start[1] + 0.35);
});

test("onPointerMissed clears focus and prop cards, onContextMenu focuses or resets, and onDoubleClick opens zone destination", async ({
  page,
}) => {
  const requests: string[] = [];
  const errors: string[] = [];
  page.on("request", (r) => requests.push(r.url()));
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });

  await ready(page);
  await expect(page.locator(".world-labels.is-ready")).toBeVisible();

  const view = page.viewportSize()!;
  const c = new PerspectiveCamera(40, view.width / view.height, 0.1, 320);
  c.position.set(...INITIAL_CAMERA);
  c.lookAt(...CAMERA_TARGET);
  c.updateMatrixWorld();

  // 1. Open guided tour focus and clear via onPointerMissed on empty sky
  await page.getByRole("button", { name: /Iniciar recorrido/ }).click();
  const tour = page.getByRole("group", { name: "Recorrido guiado" });
  await expect(tour.getByRole("heading", { level: 2 })).toHaveText("Sobre mí");
  await page.mouse.click(420, 145);
  await expect(tour.getByRole("heading")).toHaveCount(0);
  await page.waitForTimeout(1300);

  // 2. Open an interactive Html 3D prop card and close it via onPointerMissed
  const skillsZone = ZONES.find((zone) => zone.id === "skills")!;
  const orb = new Vector3(
    skillsZone.position[0],
    1.96,
    skillsZone.position[2] + 2.0,
  ).project(c);
  await page.mouse.click(
    ((orb.x + 1) * view.width) / 2,
    ((-orb.y + 1) * view.height) / 2,
  );
  const card = page.locator('[data-scene-card="Experiencia 3D"]');
  await expect(card).toBeVisible();
  await page.mouse.click(420, 145);
  await expect(card).toHaveCount(0);

  // 3. onContextMenu on a pavilion focuses that zone; onContextMenu on plaza clears focus
  const aboutZone = ZONES.find((zone) => zone.id === "about")!;
  const aboutDeck = new Vector3(
    aboutZone.position[0] + 2.6,
    0.1,
    aboutZone.position[2] + 1.8,
  ).project(c);
  const aboutX = ((aboutDeck.x + 1) * view.width) / 2;
  const aboutY = ((-aboutDeck.y + 1) * view.height) / 2;
  await page.mouse.click(aboutX, aboutY, { button: "right" });
  await expect(tour.getByRole("heading", { level: 2 })).toHaveText("Sobre mí");

  const plazaPoint = new Vector3(0, 0.14, 2.2).project(c);
  await page.mouse.click(
    ((plazaPoint.x + 1) * view.width) / 2,
    ((-plazaPoint.y + 1) * view.height) / 2,
    { button: "right" },
  );
  await expect(tour.getByRole("heading")).toHaveCount(0);
  await page.waitForTimeout(1300);

  // 4. onDoubleClick on a pavilion navigates directly to its HTML destination
  await page.mouse.dblclick(aboutX, aboutY);
  await expect(page).toHaveURL(/#sobre-mi$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();

  expect([...new Set(requests.map((url) => new URL(url).origin))]).toEqual([
    "http://127.0.0.1:4173",
  ]);
  expect(errors).toEqual([]);
});

test("audio mute toggle, video texture and lazy ?debug=1 mode (Leva, useHelper, R3F telemetry) work with zero console errors", async ({
  page,
}) => {
  const normalRequests: string[] = [];
  const errors: string[] = [];
  page.on("request", (r) => normalRequests.push(r.url()));
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });

  // Normal navigation: audio starts muted, video texture plays, no DebugTools/leva chunks fetched
  await ready(page);
  const canvas = page.locator("canvas");
  const container = page.locator(".canvas-container");
  await expect(canvas).toHaveAttribute("data-video-texture", "ready");
  await expect(canvas).toHaveAttribute("data-audio-ready", "true");
  await expect(container).toHaveAttribute("data-audio-muted", "true");
  await expect(page.locator("[data-debug-overlay]")).toHaveCount(0);
  expect(normalRequests.some((url) => /DebugTools|leva/i.test(url))).toBe(false);

  await page.getByRole("button", { name: "Ajustes" }).click();
  const audioBtn = page.getByRole("button", { name: "Sonido", exact: true });
  await expect(audioBtn).toHaveAttribute("aria-pressed", "false");
  await audioBtn.click();
  await expect(audioBtn).toHaveAttribute("aria-pressed", "true");
  await expect(container).toHaveAttribute("data-audio-muted", "false");
  await audioBtn.click();
  await expect(
    page.getByRole("button", { name: "Sonido", exact: true }),
  ).toHaveAttribute("aria-pressed", "false");
  await expect(container).toHaveAttribute("data-audio-muted", "true");

  // Debug navigation (?debug=1): lazy-loads DebugTools, Leva, light helpers, Physics debug and live telemetry
  const debugRequests: string[] = [];
  page.on("request", (r) => debugRequests.push(r.url()));
  await page.goto("/?debug=1#exploracion");
  await expect(page.locator("[data-asset][data-state=ready]")).toHaveCount(4);
  await expect(page.locator("[data-debug-overlay=true]")).toBeVisible();
  await expect(page.locator("[data-debug-perf=true]")).toBeVisible();
  await expect(page.locator("[data-debug-leva=true]")).toBeVisible();
  await expect(page.locator("canvas")).toHaveAttribute(
    "data-debug-tools",
    "active",
  );
  await expect(page.locator("canvas")).toHaveAttribute(
    "data-debug-helpers",
    "3",
  );
  await expect(page.locator("canvas")).toHaveAttribute(
    "data-physics-debug",
    "true",
  );
  await expect(page.getByText("Iluminación e IBL")).toBeVisible();
  await expect
    .poll(async () =>
      Number(await page.locator('[data-telemetry="fps"]').textContent()),
    )
    .toBeGreaterThan(0);
  await expect
    .poll(async () =>
      Number(await page.locator('[data-telemetry="calls"]').textContent()),
    )
    .toBeGreaterThan(0);
  await expect
    .poll(async () =>
      Number(await page.locator('[data-telemetry="triangles"]').textContent()),
    )
    .toBeGreaterThan(0);

  await page.screenshot({ path: "work/scene-debug.png" });
  expect([...new Set(debugRequests.map((url) => new URL(url).origin))]).toEqual([
    "http://127.0.0.1:4173",
  ]);
  expect(errors).toEqual([]);
});

test("quality selector switches Alta/Baja (DPR, shadows, shader uniforms) with zero console errors or mobile overflow", async ({
  browser,
  page,
}, testInfo) => {
  const baseURL = testInfo.project.use.baseURL ?? "http://127.0.0.1:4173";

  // 1. High-DPI desktop context verifies real DPR scaling (1.5 in Alta vs 1 in Baja)
  const hiDpiContext = await browser.newContext({
    baseURL,
    viewport: { width: 1440, height: 1000 },
    deviceScaleFactor: 2,
  });
  const hiDpiPage = await hiDpiContext.newPage();
  const hiDpiErrors: string[] = [];
  const hiDpiRequests: string[] = [];
  hiDpiPage.on("request", (r) => hiDpiRequests.push(r.url()));
  hiDpiPage.on("pageerror", (error) => hiDpiErrors.push(error.message));
  hiDpiPage.on("console", (message) => {
    if (message.type() === "error") hiDpiErrors.push(message.text());
  });

  try {
    await hiDpiPage.goto("/#exploracion");
    await expect(
      hiDpiPage.locator("[data-asset][data-state=ready]"),
    ).toHaveCount(4);

    const container = hiDpiPage.locator(".canvas-container");
    const canvas = hiDpiPage.locator("canvas");
    await hiDpiPage.getByRole("button", { name: "Ajustes" }).click();
    const qualitySelect = hiDpiPage.getByLabel("Calidad gráfica");

    await expect(qualitySelect).toHaveValue("high");
    await expect(container).toHaveAttribute("data-quality", "high");
    await expect(canvas).toHaveAttribute("data-pixel-ratio", "1.5");
    await expect(canvas).toHaveAttribute("data-shadow-map", "percentage");
    await expect(canvas).toHaveAttribute("data-plaza-shader", "active");
    await expect(canvas).toHaveAttribute("data-zone-ring-shader", "active");
    await expect
      .poll(async () => (await canvas.evaluate((el) => el.width)))
      .toBe(2160);

    await qualitySelect.selectOption("low");
    await expect(container).toHaveAttribute("data-quality", "low");
    await expect(canvas).toHaveAttribute("data-pixel-ratio", "1");
    await expect(canvas).toHaveAttribute("data-shadow-map", "basic");
    await expect
      .poll(async () => (await canvas.evaluate((el) => el.width)))
      .toBe(1440);

    await qualitySelect.selectOption("high");
    await expect(container).toHaveAttribute("data-quality", "high");
    await expect(canvas).toHaveAttribute("data-pixel-ratio", "1.5");
    await expect(canvas).toHaveAttribute("data-shadow-map", "percentage");

    expect([
      ...new Set(hiDpiRequests.map((url) => new URL(url).origin)),
    ]).toEqual(["http://127.0.0.1:4173"]);
    expect(hiDpiErrors).toEqual([]);
  } finally {
    await hiDpiContext.close();
  }

  // 2. Mobile 390x844 layout keeps Calidad selector inside bounds with zero horizontal overflow
  const mobileErrors: string[] = [];
  page.on("pageerror", (error) => mobileErrors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") mobileErrors.push(message.text());
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await ready(page);
  await page.getByRole("button", { name: "Ajustes" }).click();
  const mobileQuality = page.getByLabel("Calidad gráfica");
  await expect(mobileQuality).toBeVisible();
  const box = (await mobileQuality.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(390);
  await mobileQuality.selectOption("low");
  await expect(page.locator(".canvas-container")).toHaveAttribute(
    "data-quality",
    "low",
  );
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBe(390);
  expect(mobileErrors).toEqual([]);
});

test("progressive WebGPU detection and failure fallback resolve cleanly to WebGL 2 with custom GLSL shaders and single origin", async ({
  page,
  browser,
}, testInfo) => {
  const baseURL = testInfo.project.use.baseURL ?? "http://127.0.0.1:4173";

  // 1. Standard #exploracion keeps WebGL 2 default and never fetches three.webgpu
  const normalRequests: string[] = [];
  const normalErrors: string[] = [];
  page.on("request", (r) => normalRequests.push(r.url()));
  page.on("pageerror", (error) => normalErrors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") normalErrors.push(message.text());
  });

  await ready(page);
  const container = page.locator(".canvas-container");
  const canvas = page.locator("canvas");
  await expect(container).toHaveAttribute("data-renderer-backend", "webgl2");
  await expect(container).toHaveAttribute(
    "data-webgpu-available",
    /^(true|false)$/,
  );
  await expect(canvas).toHaveAttribute("data-plaza-shader", "active");
  await expect(canvas).toHaveAttribute("data-zone-ring-shader", "active");
  expect(normalRequests.some((url) => /three\.webgpu/i.test(url))).toBe(false);
  expect([
    ...new Set(normalRequests.map((url) => new URL(url).origin)),
  ]).toEqual(["http://127.0.0.1:4173"]);
  expect(normalErrors).toEqual([]);

  // Release the first canvas before rendering the independent fallback cases.
  await page.close();

  // 2. Opt-in ?renderer=webgpu in headless Chromium without adapter falls back cleanly to WebGL 2
  const optInRequests: string[] = [];
  const optInErrors: string[] = [];
  const optInCtx = await browser.newContext({
    baseURL,
    viewport: { width: 1440, height: 1000 },
  });
  const optInPage = await optInCtx.newPage();
  optInPage.on("request", (r) => optInRequests.push(r.url()));
  optInPage.on("pageerror", (error) => optInErrors.push(error.message));
  optInPage.on("console", (message) => {
    if (message.type() === "error") optInErrors.push(message.text());
  });
  try {
    await optInPage.goto("/?renderer=webgpu#exploracion");
    await expect(
      optInPage.locator("[data-asset][data-state=ready]"),
    ).toHaveCount(4);
    await expect(optInPage.locator(".canvas-container")).toHaveAttribute(
      "data-renderer-backend",
      "webgl2",
    );
    await expect(optInPage.locator("canvas")).toHaveAttribute(
      "data-plaza-shader",
      "active",
    );
    await expect(optInPage.locator("canvas")).toHaveAttribute(
      "data-zone-ring-shader",
      "active",
    );
    expect([
      ...new Set(optInRequests.map((url) => new URL(url).origin)),
    ]).toEqual(["http://127.0.0.1:4173"]);
    expect(optInErrors).toEqual([]);
  } finally {
    await optInCtx.close();
  }

  // 3. Simulated WebGPU device init failure falls back cleanly to WebGL 2 without SceneBoundary crash
  const failCtx = await browser.newContext({
    baseURL,
    viewport: { width: 1440, height: 1000 },
  });
  const failPage = await failCtx.newPage();
  const failErrors: string[] = [];
  const failRequests: string[] = [];
  failPage.on("request", (r) => failRequests.push(r.url()));
  failPage.on("pageerror", (error) => failErrors.push(error.message));
  failPage.on("console", (message) => {
    if (message.type() === "error") failErrors.push(message.text());
  });
  await failPage.addInitScript(() => {
    Object.defineProperty(navigator, "gpu", {
      configurable: true,
      value: {
        requestAdapter: async () => ({
          requestDevice: async () => {
            throw new Error("Simulated WebGPU init failure");
          },
        }),
      },
    });
  });
  try {
    await failPage.goto("/?renderer=webgpu#exploracion");
    await expect(
      failPage.locator("[data-asset][data-state=ready]"),
    ).toHaveCount(4);
    await expect(failPage.locator(".canvas-container")).toHaveAttribute(
      "data-renderer-backend",
      "webgl2",
    );
    await expect(failPage.locator(".canvas-container")).toHaveAttribute(
      "data-renderer-fallback",
      "webgpu-init-failed",
    );
    await expect(failPage.locator("canvas")).toHaveAttribute(
      "data-plaza-shader",
      "active",
    );
    await expect(failPage.locator("canvas")).toHaveAttribute(
      "data-zone-ring-shader",
      "active",
    );
    expect([
      ...new Set(failRequests.map((url) => new URL(url).origin)),
    ]).toEqual(["http://127.0.0.1:4173"]);
    expect(failErrors).toEqual([]);
  } finally {
    await failCtx.close();
  }
});

test("guided ship docks at all four islands and returns to the launch pad", async ({ page }) => {
  await ready(page);
  const launch = await position(page);
  await page.locator(".tour-start:not(.pilot-toggle)").click();
  for (const [i, zone] of ZONES.entries()) {
    if (i) await page.getByRole("button", { name: "Parada siguiente" }).click();
    await expect.poll(() => position(page)).toEqual([
      zone.position[0], 1.05, Number((zone.position[2] + 2.65).toFixed(3)),
    ]);
  }
  await page.locator(".tour-close").click();
  await expect.poll(() => position(page)).toEqual(launch);
});
