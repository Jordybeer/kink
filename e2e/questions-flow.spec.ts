import { expect, test } from "@playwright/test";
import { KINKS } from "@/lib/kinks";
import type { Profile } from "@/types";
import { PROFILE_ALEX, seedAndGo } from "./fixtures";

const SAFETY_COPY = "Spreek een tastbaar non-verbaal stopsignaal af en behoud omgevingsbewustzijn voor alarmen, verkeer en andere gevaren.";
const CUCKOLDING_ESSENCE = "Een afgesproken scenario waarin jij weet of ziet dat je partner seks heeft met een instemmende derde.";

function profileWithQuestions(id: string, name: string, kinkIds: string[]): Profile {
  const unanswered = new Set(kinkIds);
  return {
    ...PROFILE_ALEX,
    id,
    name,
    customKinks: [],
    questionnaireSetup: { mode: "deepDive", interests: [], version: 2 },
    entries: Object.fromEntries(
      KINKS.filter((kink) => !unanswered.has(kink.id)).map((kink) => [kink.id, { status: "maybe" as const, score: null, comment: "" }]),
    ),
  };
}

function profileWithOnlyQuestion(id: string, name: string, kinkId: string): Profile {
  return profileWithQuestions(id, name, [kinkId]);
}

const SAFETY_PROFILE = profileWithOnlyQuestion("pw-safety-003", "Safety", "sound_deprivation_give");
const CUCKOLDING_PROFILE = profileWithOnlyQuestion("pw-cuckolding-004", "Cuckolding", "cuckolding");
const SIMPLE_PROFILE = profileWithOnlyQuestion("pw-simple-005", "Simple", "orgasm_control");
const SELECTION_PROFILE = profileWithQuestions("pw-selection-006", "Selection", ["spanking_hand_give", "spanking_hand_receive"]);
const LONG_TITLE_PROFILE = profileWithOnlyQuestion("pw-long-title-007", "Long title", "spanking_implement_give");

async function stableControlGeometry(page: import("@playwright/test").Page) {
  const card = page.locator('[data-tour="kink-card"]');
  const names = [/Heel graag/i, /^Ja/, /Misschien/, /Voor hen/, /Harde grens/, /^Privé$/, /^Nieuwsgierig$/, /Later/];
  return Promise.all(names.map(async (name) => {
    const box = await card.getByRole("button", { name }).boundingBox();
    expect(box).not.toBeNull();
    return { y: box!.y, height: box!.height };
  }));
}

async function statusHintRightEdges(page: import("@playwright/test").Page) {
  return page.locator("[data-status-hint]").evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().right));
}

function expectSameGeometry(before: { y: number; height: number }[], after: { y: number; height: number }[]) {
  expect(after).toHaveLength(before.length);
  for (let index = 0; index < before.length; index += 1) {
    expect(Math.abs(after[index].y - before[index].y)).toBeLessThanOrEqual(1);
    expect(Math.abs(after[index].height - before[index].height)).toBeLessThanOrEqual(1);
  }
}

function expectAlignedRightEdges(edges: number[]) {
  expect(edges).toHaveLength(5);
  expect(Math.max(...edges) - Math.min(...edges)).toBeLessThanOrEqual(1);
}

test("questionnaire focus hands off to the dedicated questions route", async ({ page }) => {
  await seedAndGo(page, `/profile/${PROFILE_ALEX.id}?focus=questionnaire`, [PROFILE_ALEX]);
  await expect(page).toHaveURL(new RegExp(`/profile/${PROFILE_ALEX.id}/questions$`));
  await expect(page.getByTestId("questions-screen")).toBeVisible();
  const nav = page.getByLabel("Hoofdnavigatie");
  await expect(nav.getByText("Vragenlijst", { exact: true })).toBeVisible();
  await expect(nav).toContainText("Vragenlijst · Dynamic");
  await expect(page.getByRole("group", { name: "Status kiezen" })).toBeVisible();
});

for (const [answer, nextTitle] of [
  ["Heel graag", "Titles & forms of address"],
  ["Harde grens", "Physical aftercare (cuddling, blankets)"],
  ["Later", "Physical aftercare (cuddling, blankets)"],
] as const) {
  test(`a fresh Dynamic round branches after ${answer}`, async ({ page }) => {
    const profile = { ...PROFILE_ALEX, entries: {}, customKinks: [] };
    await seedAndGo(page, `/profile/${profile.id}/questions`, [profile]);
    const title = page.getByTestId("question-title");
    await expect(title).toHaveText("D/s dynamic");
    await page.getByRole("button", { name: new RegExp(answer) }).click();
    await expect(title).toHaveText(nextTitle);
    await expect(page.getByRole("group", { name: "Status kiezen" }).getByRole("button", { pressed: true })).toHaveCount(0);

    if (answer === "Heel graag") {
      await page.getByRole("button", { name: /^Ja\b/ }).click();
      await expect(title).toHaveText("Physical aftercare (cuddling, blankets)");
      await page.getByRole("button", { name: /^Ja\b/ }).click();
      await expect(title).toHaveText("Shared cleanup / shower");
    }
  });
}

test("questions route locks the document while sheets keep their own scroll", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedAndGo(page, `/profile/${CUCKOLDING_PROFILE.id}/questions`, [CUCKOLDING_PROFILE]);

  const locked = await page.evaluate(() => ({
    rootOverflow: document.documentElement.style.overflow,
    rootOverscroll: document.documentElement.style.overscrollBehavior,
    rootHeight: document.documentElement.style.height,
    bodyOverflow: document.body.style.overflow,
    bodyOverscroll: document.body.style.overscrollBehavior,
    bodyPosition: document.body.style.position,
    bodyInset: document.body.style.inset,
  }));
  expect(locked).toEqual({
    rootOverflow: "hidden",
    rootOverscroll: "none",
    rootHeight: "100%",
    bodyOverflow: "hidden",
    bodyOverscroll: "none",
    bodyPosition: "fixed",
    bodyInset: "0px",
  });

  await page.evaluate(() => window.scrollTo(0, 240));
  expect(await page.evaluate(() => window.scrollY)).toBe(0);

  const card = page.locator('[data-tour="kink-card"]');
  await card.getByRole("button", { name: /Info & uitleg/ }).click();
  const dialog = page.getByRole("dialog", { name: "Info en uitleg bij Cuckolding" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute("data-sheet-variant", "surface");
  const dialogBox = await dialog.boundingBox();
  expect(dialogBox).not.toBeNull();
  expect(dialogBox!.height).toBeLessThan(650);
  await expect(dialog.getByTestId("question-detail-essence")).toBeVisible();
  await expect(dialog).toHaveCSS("touch-action", "auto");
  const sheetContent = dialog.getByTestId("sheet-scroll-body");
  await expect(sheetContent).toHaveCSS("overflow-y", "auto");
  await dialog.getByRole("button", { name: "Info & uitleg sluiten" }).click();

  await page.getByRole("link", { name: "Terug" }).click();
  await expect(page).toHaveURL(new RegExp(`/profile\\?id=${CUCKOLDING_PROFILE.id}$`));
  expect(await page.evaluate(() => ({
    rootOverflow: document.documentElement.style.overflow,
    rootHeight: document.documentElement.style.height,
    bodyOverflow: document.body.style.overflow,
    bodyPosition: document.body.style.position,
  }))).toEqual({ rootOverflow: "", rootHeight: "", bodyOverflow: "", bodyPosition: "" });
});

test("questionnaire width stays intimate in portrait and grows on landscape and tablet", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedAndGo(page, `/profile/${SELECTION_PROFILE.id}/questions`, [SELECTION_PROFILE]);
  const card = page.locator('[data-tour="kink-card"]');

  const portrait = await card.boundingBox();
  expect(portrait).not.toBeNull();
  expect(portrait!.width).toBeLessThanOrEqual(370);
  await expect(card).toHaveCSS("border-top-width", "0px");
  await expect(card).toHaveCSS("box-shadow", "none");
  await expect(card).toHaveCSS("padding-left", "0px");

  await page.setViewportSize({ width: 844, height: 390 });
  const landscape = await card.boundingBox();
  expect(landscape).not.toBeNull();
  expect(landscape!.width).toBeGreaterThanOrEqual(700);

  await page.setViewportSize({ width: 1024, height: 768 });
  const tablet = await card.boundingBox();
  await expect(card).toHaveCSS("border-top-width", "1px");
  expect(await card.evaluate((node) => getComputedStyle(node).boxShadow)).not.toBe("none");
  await expect(card).toHaveCSS("padding-left", "16px");
  expect(tablet).not.toBeNull();
  expect(tablet!.width).toBeGreaterThanOrEqual(820);
  expect(tablet!.width).toBeLessThanOrEqual(900);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)).toBe(false);
});

test("answered question persists across a reload without document-width overflow", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await seedAndGo(page, `/profile/${PROFILE_ALEX.id}/questions`, [PROFILE_ALEX]);
  const nav = page.getByLabel("Hoofdnavigatie");
  const cardTitle = page.locator('[data-tour="kink-card"] h2');
  const firstQuestion = await cardTitle.innerText();
  await page.getByRole("button", { name: /Heel graag/i }).click();
  await expect(cardTitle).not.toHaveText(firstQuestion);
  await expect(nav).toContainText("Vragenlijst · Dynamic");
  await page.reload();
  await page.waitForLoadState("networkidle");
  await expect(page.getByTestId("questions-screen")).toBeVisible();
  await expect(cardTitle).not.toHaveText(firstQuestion);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)).toBe(false);
});

test("question change keeps a stable visual shell without a full-content fade", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedAndGo(page, `/profile/${PROFILE_ALEX.id}/questions`, [PROFILE_ALEX]);
  const card = page.locator('[data-tour="kink-card"]');
  const content = card.getByTestId("question-content");
  const title = card.locator("h2");
  const firstQuestion = await title.innerText();
  const progressFill = page.getByTestId("questions-top-progress-fill");
  await expect(content).toHaveCSS("opacity", "1");
  // Only the thin progress fill interpolates; the question shell stays opaque and fixed.
  await expect(progressFill).toHaveCSS("transition-property", "width");
  await expect(progressFill).toHaveCSS("transition-duration", "0.3s");
  await content.evaluate((node) => { (window as typeof window & { __questionContentNode?: Element }).__questionContentNode = node; });
  await card.getByRole("button", { name: /Heel graag/i }).click();
  await page.waitForTimeout(40);
  await expect(content).toHaveCSS("opacity", "1");
  await expect(title).not.toHaveText(firstQuestion);
  expect(await content.evaluate((node) => (window as typeof window & { __questionContentNode?: Element }).__questionContentNode === node)).toBe(true);
});

test("question changes use one concise live announcement outside the controls", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedAndGo(page, `/profile/${SELECTION_PROFILE.id}/questions`, [SELECTION_PROFILE]);
  const card = page.locator('[data-tour="kink-card"]');
  const announcement = page.getByTestId("question-announcement");
  const firstTitle = await card.getByTestId("question-title").innerText();

  await expect(announcement).toHaveAttribute("role", "status");
  await expect(announcement).toHaveAttribute("aria-live", "polite");
  await expect(announcement).toHaveAttribute("aria-atomic", "true");
  await expect(announcement).toContainText(firstTitle);
  await expect(card).not.toHaveAttribute("aria-live", /.+/);
  await expect(announcement.locator("button")).toHaveCount(0);

  await card.getByRole("button", { name: /Heel graag/i }).click();
  await expect(announcement).not.toContainText(firstTitle);
  await expect(announcement).toContainText("Nieuwe vraag:");
});

test("questionnaire keeps repeated controls geometrically fixed across dynamic content", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedAndGo(page, `/profile/${PROFILE_ALEX.id}/questions`, [PROFILE_ALEX]);
  const card = page.locator('[data-tour="kink-card"]');
  const title = card.getByTestId("question-title");
  const firstTitle = await title.innerText();
  const before = await stableControlGeometry(page);
  const cardBefore = await card.boundingBox();
  const essenceBefore = await card.getByTestId("question-essence").boundingBox();
  expect(cardBefore).not.toBeNull();
  expect(essenceBefore).not.toBeNull();
  const lastAnswer = card.getByRole("button", { name: /Harde grens/ });
  await expect(lastAnswer).toBeInViewport();

  await card.getByRole("button", { name: /Heel graag/i }).click();
  await expect(title).not.toHaveText(firstTitle);
  const after = await stableControlGeometry(page);
  const cardAfter = await card.boundingBox();
  expect(cardAfter).not.toBeNull();
  expect(Math.abs(cardAfter!.height - cardBefore!.height)).toBeLessThanOrEqual(1);
  expectSameGeometry(before, after);
});

test("long questionnaire titles fit their fixed slot without borrowing from agreements", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedAndGo(page, `/profile/${LONG_TITLE_PROFILE.id}/questions`, [LONG_TITLE_PROFILE]);
  const card = page.locator('[data-tour="kink-card"]');
  const title = card.getByTestId("question-title");
  const titleSlot = card.getByTestId("question-title-slot");
  await expect(title).toHaveText("Spanking a partner (with an implement)");
  const titleMetrics = await title.evaluate((node) => ({ clientHeight: node.clientHeight, scrollHeight: node.scrollHeight }));
  const slotBox = await titleSlot.boundingBox();
  const agreementsBox = await card.getByTestId("question-agreements-label").boundingBox();
  expect(slotBox && agreementsBox).toBeTruthy();
  expect(titleMetrics.scrollHeight).toBeLessThanOrEqual(titleMetrics.clientHeight + 1);
  expect(slotBox!.y + slotBox!.height).toBeLessThan(agreementsBox!.y);
});

test("cuckolding keeps the exact visible essence when depth opens", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedAndGo(page, `/profile/${CUCKOLDING_PROFILE.id}/questions`, [CUCKOLDING_PROFILE]);
  const card = page.locator('[data-tour="kink-card"]');
  await expect(card.getByRole("heading", { name: "Cuckolding" })).toBeVisible();
  await expect(card.getByTestId("question-essence")).toHaveText(CUCKOLDING_ESSENCE);
  const details = card.getByRole("button", { name: /Info & uitleg/ });
  await expect(details).toBeVisible();
  const before = await stableControlGeometry(page);

  await details.click();
  const dialog = page.getByRole("dialog", { name: "Info en uitleg bij Cuckolding" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByTestId("question-detail-essence")).toHaveText(CUCKOLDING_ESSENCE);
  await expect(dialog).toContainText("De specifieke cuckolding-dynamiek wordt daarbij expliciet benoemd.");
  await expect(dialog).toContainText("Cuckolding / hotwifing");
  await dialog.getByRole("button", { name: "Info & uitleg sluiten" }).click();
  await expect(dialog).toBeHidden();
  await expect(card.getByRole("heading", { name: "Cuckolding" })).toBeVisible();
  expectSameGeometry(before, await stableControlGeometry(page));
});

test("simple questionnaire copy does not manufacture an info disclosure", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedAndGo(page, `/profile/${SIMPLE_PROFILE.id}/questions`, [SIMPLE_PROFILE]);
  const card = page.locator('[data-tour="kink-card"]');
  await expect(card.getByRole("heading", { name: "Orgasm control / permission" })).toBeVisible();
  await expect(card.getByTestId("question-info-disclosure")).toHaveCount(0);
});

test("category explainer teaches context without changing answers", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedAndGo(page, `/profile/${CUCKOLDING_PROFILE.id}/questions`, [CUCKOLDING_PROFILE]);
  const card = page.locator('[data-tour="kink-card"]');
  const before = await stableControlGeometry(page);
  await card.getByTestId("question-category-meta").click();
  const dialog = page.getByRole("dialog", { name: /Over / });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("vult niets voor je in");
  await dialog.getByRole("button", { name: "Group Play sluiten" }).click();
  expectSameGeometry(before, await stableControlGeometry(page));
});

test("answer hints share one right edge and selection never steals their space", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedAndGo(page, `/profile/${SELECTION_PROFILE.id}/questions`, [SELECTION_PROFILE]);
  const card = page.locator('[data-tour="kink-card"]');
  const beforeGeometry = await stableControlGeometry(page);
  const beforeEdges = await statusHintRightEdges(page);
  expectAlignedRightEdges(beforeEdges);

  const yesButton = card.getByRole("button", { name: /Heel graag/i });
  // Assert the interaction contract rather than a Tailwind implementation detail.
  await expect(yesButton).toHaveCSS("transition-property", /transform/);
  const idleBackground = await yesButton.evaluate((node) => getComputedStyle(node).backgroundColor);
  const idleShadow = await yesButton.evaluate((node) => getComputedStyle(node).boxShadow);
  await yesButton.click();
  await page.waitForTimeout(40);
  const selectedIndicator = card.locator('[data-status-indicator="yes"]');
  await expect(selectedIndicator.locator("svg")).toBeVisible();
  expect(await yesButton.evaluate((node) => getComputedStyle(node).backgroundColor)).not.toBe(idleBackground);
  expect(await yesButton.evaluate((node) => getComputedStyle(node).boxShadow)).not.toBe(idleShadow);
  const afterEdges = await statusHintRightEdges(page);
  expectAlignedRightEdges(afterEdges);
  for (let index = 0; index < beforeEdges.length; index += 1) {
    expect(Math.abs(beforeEdges[index] - afterEdges[index])).toBeLessThanOrEqual(1);
  }
  expectSameGeometry(beforeGeometry, await stableControlGeometry(page));
});

test("optional agreements stay reachable, summarise both choices and reset for the next question", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedAndGo(page, `/profile/${SELECTION_PROFILE.id}/questions`, [SELECTION_PROFILE]);
  const card = page.locator('[data-tour="kink-card"]');
  const summary = card.getByTestId("question-agreements-label");
  const first = card.getByRole("button", { name: "Eerst vragen" });
  const experience = card.getByRole("button", { name: "Eerste keer" });
  const title = await card.getByTestId("question-title").innerText();

  await expect(summary).toContainText("Optioneel");
  await expect(first).toBeHidden();
  await summary.focus();
  await page.keyboard.press("Enter");
  await first.click();
  await experience.click();
  await expect(first).toHaveAttribute("aria-pressed", "true");
  await expect(experience).toHaveAttribute("aria-pressed", "true");
  await summary.click();
  await expect(first).toBeHidden();
  await expect(summary).toContainText("Eerst vragen · Eerste keer");
  await page.reload();
  await expect(summary).toContainText("Eerst vragen · Eerste keer");
  await summary.click();
  await card.getByRole("button", { name: /Heel graag/ }).click();
  await expect(card.getByTestId("question-title")).not.toHaveText(title);
  await expect(first).toBeHidden();
  await expect(summary).toContainText("Optioneel");
});

test("flat question stage keeps all primary controls visible with unclipped copy", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedAndGo(page, `/profile/${CUCKOLDING_PROFILE.id}/questions`, [CUCKOLDING_PROFILE]);
  const card = page.locator('[data-tour="kink-card"]');
  await expect(card).toBeVisible();
  await expect(card.getByTestId("question-category-meta")).toBeVisible();
  const title = card.getByTestId("question-title");
  const essence = card.getByTestId("question-essence");
  await expect(title).toBeVisible();
  await expect(essence).toBeVisible();
  await expect(card.getByTestId("question-info-disclosure")).toBeVisible();
  const curious = card.getByRole("button", { name: "Nieuwsgierig" });
  await expect(curious).toBeVisible();
  await expect(card.getByRole("button", { name: "Privé" })).toBeVisible();
  await expect(card.getByTestId("question-agreements-label")).toContainText("Optioneel");
  await expect(card.getByTestId("question-progress")).toBeVisible();
  await expect(card.getByRole("group", { name: "Status kiezen" }).locator("button")).toHaveCount(5);

  const cardBox = await card.boundingBox();
  const topControlBox = await curious.boundingBox();
  const footerBox = await card.getByTestId("question-progress").boundingBox();
  const laterBox = await card.getByRole("button", { name: /Later/ }).boundingBox();
  expect(cardBox && topControlBox && footerBox && laterBox).toBeTruthy();
  expect(topControlBox!.y).toBeGreaterThanOrEqual(cardBox!.y - 1);
  expect(topControlBox!.y + topControlBox!.height).toBeLessThanOrEqual(cardBox!.y + cardBox!.height + 1);
  expect(Math.max(footerBox!.y + footerBox!.height, laterBox!.y + laterBox!.height)).toBeLessThanOrEqual(cardBox!.y + cardBox!.height + 1);
  expect(laterBox!.y + laterBox!.height).toBeLessThanOrEqual(await page.evaluate(() => window.visualViewport?.height ?? window.innerHeight) + 1);
  expect(await card.evaluate((node) => node.scrollHeight <= node.clientHeight + 1)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)).toBe(false);
  expect(await essence.evaluate((node) => node.scrollHeight <= node.clientHeight + 1)).toBe(true);

  const titleMetrics = await title.evaluate((node) => {
    const style = getComputedStyle(node);
    return { fontSize: Number.parseFloat(style.fontSize), lineHeight: Number.parseFloat(style.lineHeight), clientHeight: node.clientHeight, scrollHeight: node.scrollHeight };
  });
  expect(titleMetrics.lineHeight / titleMetrics.fontSize).toBeGreaterThanOrEqual(1.18);
  expect(titleMetrics.scrollHeight).toBeLessThanOrEqual(titleMetrics.clientHeight + 1);
});

test("questionnaire reflows at 200% text without clipping or horizontal scroll", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    document.documentElement.style.fontSize = "200%";
  });
  await seedAndGo(page, `/profile/${CUCKOLDING_PROFILE.id}/questions`, [CUCKOLDING_PROFILE]);
  const card = page.locator('[data-tour="kink-card"]');
  const title = card.getByTestId("question-title");
  const essence = card.getByTestId("question-essence");
  const statusCopy = card.locator(".status-option-label, [data-status-hint]");
  const later = card.getByRole("button", { name: /Later/ });

  await expect(title).toBeVisible();
  await expect(essence).toBeVisible();
  await expect(card.getByRole("group", { name: "Status kiezen" }).locator("button")).toHaveCount(5);
  expect(await title.evaluate((node) => node.scrollHeight <= node.clientHeight + 1)).toBe(true);
  expect(await essence.evaluate((node) => node.scrollHeight <= node.clientHeight + 1)).toBe(true);
  expect(await statusCopy.evaluateAll((nodes) => nodes.every((node) => node.scrollHeight <= node.clientHeight + 1))).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)).toBe(false);

  await later.scrollIntoViewIfNeeded();
  await expect(later).toBeInViewport();
});

test("safety guidance keeps its essential stop signal visible before the sheet opens", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedAndGo(page, `/profile/${SAFETY_PROFILE.id}/questions`, [SAFETY_PROFILE]);
  const card = page.locator('[data-tour="kink-card"]');
  await expect(card.getByRole("heading", { name: "Restricting a partner’s hearing" })).toBeVisible();
  await expect(card.getByTestId("question-essence")).toContainText("tastbaar stopsignaal");
  await expect(card.getByText(SAFETY_COPY, { exact: true })).toHaveCount(0);
  const disclosure = card.getByTestId("safety-disclosure");
  await expect(disclosure).toBeVisible();
  await disclosure.click();
  const dialog = page.getByRole("dialog", { name: "Veiligheid bij Restricting a partner’s hearing" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(SAFETY_COPY, { exact: true })).toBeVisible();
  await dialog.getByRole("button", { name: "Veiligheid sluiten" }).click();
  await expect(dialog).toBeHidden();
});

test("questionnaire help stays inside a short visual viewport", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 480 });
  await seedAndGo(page, `/profile/${PROFILE_ALEX.id}/questions`, [PROFILE_ALEX]);
  const nav = page.getByLabel("Hoofdnavigatie");
  await nav.getByRole("button", { name: "Uitleg antwoordkeuzes" }).click();
  const dialog = page.getByRole("dialog", { name: "Uitleg keuzes" });
  await expect(dialog).toBeVisible();
  const visibleHeight = await page.evaluate(() => window.visualViewport?.height ?? window.innerHeight);
  await expect.poll(async () => {
    const box = await dialog.boundingBox();
    return box ? box.y + box.height : Number.POSITIVE_INFINITY;
  }).toBeLessThanOrEqual(visibleHeight + 1);
  await dialog.getByRole("button", { name: "Wat betekenen deze keuzes? sluiten", exact: true }).click();
});

test("questionnaire modes live in the context menu", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 480 });
  await seedAndGo(page, `/profile/${PROFILE_ALEX.id}/questions`, [PROFILE_ALEX]);
  const nav = page.getByLabel("Hoofdnavigatie");
  await expect(nav).toContainText("Vragenlijst · Dynamic");
  await nav.getByRole("button", { name: "Meer acties" }).click();
  await expect(page.getByRole("menuitemradio", { name: "Dynamic" })).toHaveAttribute("aria-checked", "true");
  await expect(page.getByRole("menuitemradio", { name: "Discover" })).toBeVisible();
  await expect(page.getByRole("menuitemradio", { name: "Deep Dive" })).toBeVisible();
});

test("only the immediate explanation gets ink, including with reduced motion", async ({ page }) => {
  const profile = { ...PROFILE_ALEX, entries: {}, customKinks: [] };
  await page.emulateMedia({ reducedMotion: "reduce" });
  await seedAndGo(page, `/profile/${profile.id}/questions`, [profile]);
  const ink = page.locator(".question-emphasis");
  await expect(ink).toHaveCount(0);
  await page.getByRole("button", { name: /Heel graag/ }).click();
  await expect(ink).toHaveText("Vaste titels");
  await expect(ink).toHaveCSS("animation-name", "none");
  await expect(page.getByTestId("question-title").locator("span")).toHaveCount(0);
  await expect(page.getByTestId("question-announcement")).toContainText("Vervolgvraag");
  await page.getByRole("button", { name: /Later/ }).click();
  await expect(ink).toHaveCount(0);
});

test("specific depth is optional, can be deferred and persists only an explicit answer", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const profile = profileWithQuestions("pw-depth", "Depth", ["kniekousen_fetish", "voetgeur"]);
  profile.questionnaireSetup = { mode: "dynamic", interests: [], version: 2 };
  profile.entries.lingerie = { status: "yes", comment: "" };
  profile.entries.feet = { status: "yes", comment: "", privateResponse: true };
  await seedAndGo(page, `/profile/${profile.id}/questions`, [profile]);
  const finish = page.getByTestId("questions-complete");
  await finish.getByRole("button", { name: "Verder ontdekken" }).click();
  const choice = finish.getByRole("button", { name: "Knee-high sock focus" });
  await expect(finish.getByText("Foot scent")).toHaveCount(0);
  await choice.click();
  await expect(page.getByTestId("question-progress")).toHaveText("Optionele vraag");
  await page.getByRole("button", { name: /Later/ }).click();
  await choice.click();
  await page.getByRole("button", { name: "Privé", exact: true }).click();
  await page.getByRole("button", { name: /Misschien/ }).click();
  await expect(finish).toBeVisible();
  await expect(choice).toHaveCount(0);
  await page.reload();
  await finish.getByRole("button", { name: "Verder ontdekken" }).click();
  await expect(choice).toHaveCount(0);
  await expect(finish.getByRole("button", {name: "Discover", exact:true})).toBeVisible();
});
