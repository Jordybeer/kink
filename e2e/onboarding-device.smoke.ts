import { expect, test, type Locator, type Page } from "@playwright/test";

async function expectInsideVisualViewport(locator: Locator) {
  await expect(locator).toBeVisible();
  await expect.poll(async () => locator.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    const visibleHeight = window.visualViewport?.height ?? window.innerHeight;
    return Math.max(0, -rect.top, rect.bottom - visibleHeight);
  })).toBeLessThanOrEqual(1);
}

async function expectNoHorizontalOverflow(page: Page) {
  const layout = await page.evaluate(() => ({
    bodyWidth: document.body.scrollWidth,
    documentWidth: document.documentElement.scrollWidth,
    viewportWidth: window.innerWidth,
  }));
  expect(Math.max(layout.bodyWidth, layout.documentWidth)).toBeLessThanOrEqual(layout.viewportWidth + 1);
}

async function expectCleanCopy(locator: Locator) {
  await expect(locator).not.toContainText(/konijnenhol|rabbit hole|—|–/i);
}

async function capture(page: Page, project: string, slug: string) {
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.screenshot({
    path: `test-results/device-screenshots/${project}/onboarding-${slug}.png`,
    fullPage: false,
  });
}

test("onboarding stays usable inside the browser viewport", async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  await page.reload();
  await page.waitForLoadState("networkidle");

  const dialog = page.getByRole("dialog", { name: /welkom bij kinksync/i });
  await expectInsideVisualViewport(dialog);
  await expectCleanCopy(dialog);

  await page.getByRole("button", { name: "Begin", exact: true }).click();
  await expect(page.getByRole("heading", { name: /leg jullie kaarten op tafel/i })).toBeVisible();
  await expectCleanCopy(dialog);
  await expectInsideVisualViewport(page.getByRole("button", { name: "Volgende" }));
  await expectNoHorizontalOverflow(page);
  await capture(page, testInfo.project.name, "together");
  await page.getByRole("button", { name: "Volgende" }).click();
  await expect(page.getByRole("heading", { name: /niet voor iedere pottenkijker/i })).toBeVisible();
  await expectCleanCopy(dialog);
  await capture(page, testInfo.project.name, "privacy");
  await page.getByRole("button", { name: "Aan de slag" }).click();
  await expect(page.getByRole("heading", { name: "18+?" })).toBeVisible();
  await expectCleanCopy(dialog);

  await page.getByRole("button", { name: /18\+/i }).click();
  await expect(page.getByRole("heading", { name: "Een PIN erop?" })).toBeVisible();
  await expectCleanCopy(dialog);
  await expectInsideVisualViewport(page.getByRole("button", { name: "PIN instellen" }));
  await expectInsideVisualViewport(page.getByRole("button", { name: "Niet nu" }));
  await expectNoHorizontalOverflow(page);
  await capture(page, testInfo.project.name, "pin");
  await page.getByRole("button", { name: "Niet nu" }).click();

  await expect(page.getByRole("heading", { name: /genoeg voorspel/i })).toBeVisible();
  await expectCleanCopy(dialog);
  const finish = page.getByTestId("onboarding-turn-dial");
  await expectInsideVisualViewport(finish);
  await expectNoHorizontalOverflow(page);
  await capture(page, testInfo.project.name, "finale");

  await finish.focus();
  await finish.press("Enter");
  await expect(page.getByRole("button", { name: /^Maak mijn profiel\b/ })).toBeVisible();
  await expect(dialog).toBeHidden();
});
