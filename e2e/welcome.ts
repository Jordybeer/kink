import type { Page } from "@playwright/test";

export async function finishWelcome(page: Page) {
  for (const name of ["Begin", "Volgende", "Aan de slag"]) {
    await page.getByRole("button", { name, exact: true }).click();
  }
}
