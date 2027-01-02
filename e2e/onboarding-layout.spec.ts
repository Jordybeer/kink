import { finishWelcome } from "./welcome";
import { expect, test } from "@playwright/test";

const IPHONE_VIEWPORTS = [
  { name: "compact", width: 320, height: 568 },
  { name: "standard", width: 390, height: 844 },
  { name: "large", width: 430, height: 932 },
] as const;

for (const viewport of IPHONE_VIEWPORTS) {
  test(`onboarding age gate stays reachable on ${viewport.name} iPhone viewport`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto("/");
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.waitForLoadState("networkidle");

    await finishWelcome(page);

    const artwork = page.getByTestId("setup-art");
    const title = page.getByRole("heading", { name: "18+?" });
    const ageCopy = page.getByText("Je moet wel 18 of ouder zijn.", { exact: true });
    const primaryAction = page.getByRole("button", { name: "Ik ben 18+", exact: true });
    const secondaryAction = page.getByRole("button", { name: "Ik ben jonger", exact: true });

    await expect(artwork).toBeVisible();
    await expect(artwork).toBeInViewport({ ratio: 1 });
    await expect(title).toBeVisible();
    await expect(ageCopy).toBeVisible();
    await expect(primaryAction).toBeVisible();
    await expect(secondaryAction).toBeVisible();

    const titleMargin = await title.evaluate((element) =>
      Number.parseFloat(getComputedStyle(element).marginTop),
    );
    expect(titleMargin).toBeLessThanOrEqual(0.25);

    const visibleHeight = await page.evaluate(() => window.visualViewport?.height ?? window.innerHeight);
    for (const action of [primaryAction, secondaryAction]) {
      const box = await action.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.y).toBeGreaterThanOrEqual(-1);
      expect(box!.y + box!.height).toBeLessThanOrEqual(visibleHeight + 1);
    }

    const overflow = await page.evaluate(() => ({
      horizontal: document.body.scrollWidth > document.body.clientWidth,
      vertical: document.body.scrollHeight - (window.visualViewport?.height ?? window.innerHeight),
    }));
    expect(overflow.horizontal).toBe(false);
    expect(overflow.vertical).toBeLessThanOrEqual(2);
  });
}

test("welcome follows scrolling and keeps setup gated on a compact screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/");
  const track = page.getByTestId("welcome-track");
  const dot = (step: number) => page.getByRole("button", { name: `Dia ${step} van 3` });
  await expect(dot(1)).toHaveAttribute("aria-current", "step");
  await expect(page.getByRole("heading", { name: "Waar verlang jij naar?" })).toBeVisible();
  for (const label of ["Heel graag", "Ja", "Misschien", "Voor hen", "Harde grens"]) {
    await expect(page.getByText(label, { exact: true }).first()).toBeInViewport();
  }
  await track.evaluate(node => node.scrollLeft = node.clientWidth);
  await expect(dot(2)).toHaveAttribute("aria-current", "step");
  await expect(page.getByRole("heading", { name: "Leg jullie kaarten op tafel." })).toBeVisible();
  await dot(3).click();
  await expect(dot(3)).toHaveAttribute("aria-current", "step");
  await expect(page.getByRole("heading", { name: "Voyeurs, wegwezen." })).toBeVisible();
  await expect(page.getByText(/je antwoorden blijven op dit toestel/i)).toBeInViewport();
  await expect(page.getByRole("button", { name: "Aan de slag" })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("heading", { name: "18+?" })).toHaveCount(0);
  await dot(1).click();
  await expect(dot(1)).toHaveAttribute("aria-current", "step");
});

test("rapid repeat taps cannot skip the PIN choice or advance beyond the dial", async ({ page }) => {
  await page.goto("/");
  await finishWelcome(page);
  for (const name of ["Ik ben 18+", "Niet nu"]) {
    const button = page.getByRole("button", { name, exact: true });
    await expect(button).toBeVisible();
    await button.evaluate((element: HTMLButtonElement) => {
      element.click();
      element.click();
    });
  }
  await expect(page.getByTestId("onboarding-turn-dial")).toBeInViewport();
});

test("PIN mismatch explains how to retry even with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/");
  await finishWelcome(page);
  for (const name of ["Ik ben 18+", "PIN instellen", ..."12341235"]) {
    await page.getByRole("button", { name, exact: true }).click();
  }
  const copy = page.getByTestId("onboarding-pin-copy");
  await expect(copy).toContainText("De codes verschillen.");
  await expect(page.getByTestId("onboarding-pin-pad")).toBeInViewport({ ratio: 1 });
  await page.getByRole("button", { name: "Terug", exact: true }).click();
  await page.getByRole("button", { name: "PIN instellen", exact: true }).click();
  await expect(copy).toContainText("Hou ze voor jezelf.");
});
