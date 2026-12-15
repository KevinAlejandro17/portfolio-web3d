import type { Page } from "@playwright/test";

export async function changeSceneSetting(page: Page, label: string, value: string) {
  const settings = page.getByRole("button", { name: "Ajustes" });
  await settings.click();
  await page.getByLabel(label).selectOption(value);
  await settings.click();
}
