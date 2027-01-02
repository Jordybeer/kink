import { expect, test, type Page } from "@playwright/test";
import { PROFILE_ALEX, PROFILE_SAM, seedProfiles } from "./fixtures";

const THEME_STORAGE_KEY = "kinksync-color-theme";

async function expectTheme(page: Page, theme: "light" | "dark") {
  await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.documentElement).colorScheme))
    .toBe(theme);
}

async function openSettings(page: Page) {
  await page.getByRole("button", { name: "Instellingen", exact: true }).click();
  return page.getByRole("dialog", { name: "Instellingen" });
}

async function readContrastPairs(page: Page) {
  return page.evaluate(() => {
    const styles = getComputedStyle(document.documentElement);
    const read = (name: string) => styles.getPropertyValue(name).trim();
    const rgb = (value: string) => {
      const raw = value.replace("#", "");
      const hex = /^[0-9a-f]{3}$/i.test(raw)
        ? raw.split("").map((channel) => channel.repeat(2)).join("")
        : raw;
      if (!/^[0-9a-f]{6}$/i.test(hex)) throw new Error(`Expected a hex colour, got ${value}`);
      return [0, 2, 4].map((index) => Number.parseInt(hex.slice(index, index + 2), 16));
    };
    const luminance = (value: string) => rgb(value)
      .map((channel) => {
        const normalized = channel / 255;
        return normalized <= 0.04045
          ? normalized / 12.92
          : ((normalized + 0.055) / 1.055) ** 2.4;
      })
      .reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0);
    const contrast = (foreground: string, background: string) => {
      const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
      return (values[0] + 0.05) / (values[1] + 0.05);
    };

    return {
      primaryText: contrast(read("--text"), read("--bg")),
      secondaryText: contrast(read("--text2"), read("--surface")),
      accentText: contrast(read("--accent"), read("--surface3")),
      identityText: contrast(read("--accent2-text"), read("--surface3")),
      accentButton: contrast(read("--on-accent"), read("--accent")),
      filledButton: contrast(read("--on-accent-fill"), read("--accent-fill")),
      dangerButton: contrast(read("--on-danger-fill"), read("--danger-fill")),
      controlBoundaryOnFill: contrast(read("--control-border"), read("--surface2")),
      controlBoundaryOnSurface: contrast(read("--control-border"), read("--surface")),
    };
  });
}

async function readSceneControlGeometry(page: Page) {
  return page.evaluate(() => {
    const tokenProbe = document.createElement("span");
    tokenProbe.style.color = "var(--control-border)";
    document.body.appendChild(tokenProbe);
    const expectedBorder = getComputedStyle(tokenProbe).color;
    tokenProbe.remove();

    const read = (id: string) => {
      const element = document.getElementById(id);
      if (!(element instanceof HTMLElement)) throw new Error(`Missing #${id}`);
      const styles = getComputedStyle(element);
      return { borderColor: styles.borderColor, height: element.getBoundingClientRect().height };
    };

    return {
      expectedBorder,
      date: read("scene-date"),
      safeword: read("scene-safeword"),
      ownItem: read("scene-own-item"),
    };
  });
}

test("system mode follows the device while explicit choices persist", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await seedProfiles(page, [PROFILE_ALEX], { pinnedProfileId: PROFILE_ALEX.id });
  await expectTheme(page, "light");

  const settings = await openSettings(page);
  const system = settings.getByRole("radio", { name: "Systeem" });
  const light = settings.getByRole("radio", { name: "Licht" });
  const dark = settings.getByRole("radio", { name: "Donker" });
  await expect(system).toBeChecked();

  await dark.check();
  await expectTheme(page, "dark");
  expect(await page.evaluate((key) => localStorage.getItem(key), THEME_STORAGE_KEY)).toBe("dark");

  await page.reload();
  await expectTheme(page, "dark");

  await openSettings(page);
  await light.check();
  await page.emulateMedia({ colorScheme: "dark" });
  await expectTheme(page, "light");

  await settings.getByRole("radio", { name: "Systeem" }).check();
  await expectTheme(page, "dark");
  await page.emulateMedia({ colorScheme: "light" });
  await expectTheme(page, "light");
  await expect(system).toBeChecked();
});

test("both palettes keep core text and controls at WCAG AA contrast", async ({ page }, testInfo) => {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await seedProfiles(page, [PROFILE_ALEX, PROFILE_SAM], { pinnedProfileId: PROFILE_ALEX.id });

  for (const theme of ["light", "dark"] as const) {
    await page.evaluate(({ key, theme: nextTheme }) => localStorage.setItem(key, nextTheme), {
      key: THEME_STORAGE_KEY,
      theme,
    });
    await page.goto("/");
    await expectTheme(page, theme);
    const pairs = await readContrastPairs(page);
    for (const [name, ratio] of Object.entries(pairs)) {
      const minimum = name.startsWith("controlBoundary") ? 3 : 4.5;
      expect(ratio, `${theme} ${name}`).toBeGreaterThanOrEqual(minimum);
    }

    await page.evaluate(async () => { await document.fonts.ready; });
    await page.screenshot({
      path: `screenshots/theme-rehearsal/${testInfo.project.name}/theme-${theme}-home.png`,
      fullPage: true,
    });

    if (theme === "dark") {
      const settings = await openSettings(page);
      await expect(settings).toBeVisible();
      await page.screenshot({
        path: `screenshots/theme-rehearsal/${testInfo.project.name}/theme-dark-settings.png`,
        fullPage: false,
      });
      await settings.getByRole("button", { name: "Instellingen sluiten" }).click();

      for (const route of [
        { slug: "profile", url: `/profile/${PROFILE_ALEX.id}` },
        { slug: "questions", url: `/profile/${PROFILE_ALEX.id}/questions` },
        { slug: "compare", url: `/compare?a=${PROFILE_ALEX.id}&b=${PROFILE_SAM.id}` },
      ]) {
        await page.goto(route.url);
        await expectTheme(page, "dark");
        await page.waitForLoadState("networkidle");
        if (route.slug === "profile") {
          await expect(page.getByRole("heading", { name: "Alex", exact: true }).first()).toBeVisible();
        } else if (route.slug === "questions") {
          await expect(page.getByTestId("questions-screen")).toBeVisible();
        } else {
          await expect(page.getByRole("heading", { name: "Profielen vergelijken" })).toBeVisible();
        }
        await page.evaluate(async () => { await document.fonts.ready; });
        await page.screenshot({
          path: `screenshots/theme-rehearsal/${testInfo.project.name}/theme-dark-${route.slug}.png`,
          fullPage: true,
        });
      }
    }

    await page.goto(`/scene?a=${PROFILE_ALEX.id}&b=${PROFILE_SAM.id}`);
    await expectTheme(page, theme);
    const dateControl = page.locator('input[type="date"]').first();
    await expect(dateControl).toBeVisible();
    await expect.poll(() => dateControl.evaluate((element) => getComputedStyle(element).colorScheme))
      .toBe(theme);

    const controls = await readSceneControlGeometry(page);
    expect(controls.date.borderColor).toBe(controls.expectedBorder);
    expect(controls.safeword.borderColor).toBe(controls.expectedBorder);
    expect(controls.ownItem.borderColor).toBe(controls.expectedBorder);
    expect(controls.date.height).toBeGreaterThanOrEqual(44);
    expect(controls.safeword.height).toBeGreaterThanOrEqual(44);
    expect(controls.ownItem.height).toBeGreaterThanOrEqual(44);

    await page.screenshot({
      path: `screenshots/theme-rehearsal/${testInfo.project.name}/theme-${theme}-scene.png`,
      fullPage: false,
    });
  }
});

test("the full app uses the dark palette before and after onboarding", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await expect(page.getByTestId("welcome-track")).toBeVisible();
  const expectNight = async () => {
    await expectTheme(page, "dark");
    await expect(page.locator("body")).toHaveCSS("background-color", "rgb(9, 9, 11)");
    const palette = await page.evaluate(() => {
      const css = getComputedStyle(document.documentElement);
      return ["--surface", "--identity-a", "--identity-b"].map(key => css.getPropertyValue(key).trim().toLowerCase());
    });
    expect(palette).toEqual(["#141315", "#96b5a7", "#d98d91"]);
  };
  await expectNight();
  await seedProfiles(page, [PROFILE_ALEX]);
  await expectNight();
  await page.goto(`/profile/${PROFILE_ALEX.id}/questions`);
  await expect(page.getByTestId("questions-screen")).toBeVisible();
  await expectNight();
});
