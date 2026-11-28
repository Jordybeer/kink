import { expect, test } from "@playwright/test";
import { seedAndGo } from "./fixtures";

test("journey entries preserve fictional state across candidate, theme and navigation", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedAndGo(page, "/hotter/journey/self", []);
  const world = page.locator(".journey-world");
  const original = await page.evaluate(() => localStorage.getItem("kink-profiles"));
  const maybe = page.getByRole("group", { name: "Jouw antwoord" }).getByRole("button", { name: /Misschien/ });
  await expect(page.getByRole("heading", { name: "Spreekt het je aan om samen af te spreken wie de leiding neemt?" })).toBeVisible();
  await maybe.click();
  await expect(maybe).toHaveAttribute("aria-pressed", "true");
  await page.locator(".journey-labdetails summary").click();
  await page.getByRole("group", { name: "Kleurwereld" }).getByRole("button", { name: "Velvet" }).click();
  await expect(world).toHaveAttribute("data-world", "velvet");
  await page.getByRole("group", { name: "Thema" }).getByRole("button", { name: "Donker" }).click();
  await expect(world).toHaveAttribute("data-preview-theme", "dark");
  await expect(maybe).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("navigation", { name: "Ervaringen" }).getByRole("link", { name: "Elkaar" }).click();
  await expect(page.getByRole("heading", { name: "Wie wil je ontdekken?" })).toBeVisible();
  await page.getByRole("navigation", { name: "Ervaringen" }).getByRole("link", { name: "Samen" }).click();
  await expect(page.getByRole("heading", { name: "Wat komt" })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("heading", { name: "Wie wil je ontdekken?" })).toBeVisible();
  await page.getByRole("navigation", { name: "Ervaringen" }).getByRole("link", { name: "Jezelf" }).click();
  await page.getByRole("link", { name: "Vergelijk met de materiaalproef" }).click();
  await expect(maybe).toHaveAttribute("aria-pressed", "true");
  expect(await page.evaluate(() => localStorage.getItem("kink-profiles"))).toBe(original);
  await page.reload();
  await expect(maybe).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("link", { name: "Materialenstudio" }).click();
  await expect(page.getByRole("heading", { name: "Voel het verschil." })).toBeVisible();
});

test("material and palette comparison preserves geometry and keyboard selection", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await seedAndGo(page, "/hotter/journey/self", []);
  const limit = page.getByRole("group", { name: "Jouw antwoord" }).getByRole("button", { name: /Harde grens/ });
  await limit.focus();
  await page.keyboard.press("Space");
  await expect(limit).toHaveAttribute("aria-pressed", "true");
  await page.locator(".journey-labdetails summary").click();
  const box = await limit.boundingBox();
  for (const material of ["Ingedrukt", "Verheven", "Dynamisch"]) {
    await page.getByRole("group", { name: "Materiaal" }).getByRole("button", { name: material }).click();
    await expect(limit).toHaveAttribute("aria-pressed", "true");
    const next = await limit.boundingBox();
    expect(Math.abs(next!.y - box!.y)).toBeLessThanOrEqual(1);
  }
  expect(await limit.evaluate(node => getComputedStyle(node, "::before").animationName)).toBe("none");
  expect(await page.locator(".journey-world").evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
  await page.getByRole("button", { name: "Volgende" }).click();
  await expect(page.getByRole("heading", { name: "Spreekt het je aan om afgesproken titels te gebruiken?" })).toBeVisible();
  await expect(limit).toHaveAttribute("aria-pressed", "false");
});

test("comparison private note is explicitly revealed and removed on hide", async ({ page }) => {
  await seedAndGo(page, "/hotter/journey/connection", []);
  await page.getByRole("button", { name: "Bekijk Noor" }).click();
  const note = page.getByText("Ik neem graag de tijd om iets nieuws te bespreken.", { exact: true });
  await expect(note).toHaveCount(0);
  await page.getByRole("button", { name: "Toon privénotitie" }).click();
  await expect(note).toBeVisible();
  await page.getByRole("button", { name: "Verberg privénotitie" }).click();
  await expect(note).toHaveCount(0);
  await page.getByRole("button", { name: "Terug naar vergelijking" }).click();
  await expect(page.getByText("Harde grens", { exact: true })).toBeVisible();
});

test("a moment becomes a memory only on explicit action; writer cancel retains saved text", async ({ page }) => {
  await seedAndGo(page, "/hotter/journey/together", []);
  await page.getByRole("button", { name: "Gedachte toevoegen" }).click();
  await page.getByRole("textbox", { name: "Jouw gedachte" }).fill("Samen rustig beginnen.");
  await page.getByRole("button", { name: "Bewaar gedachte" }).click();
  await expect(page.getByText("Samen rustig beginnen.", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Gedachte bewerken" }).click();
  await page.getByRole("textbox", { name: "Jouw gedachte" }).fill("Niet bewaren.");
  await page.getByRole("button", { name: "Annuleren" }).click();
  await expect(page.getByText("Samen rustig beginnen.", { exact: true })).toBeVisible();
  await expect(page.getByText("Gepland", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Markeer als beleefd" }).click();
  await expect(page.getByText("Beleefd", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Een avond samen" })).toBeVisible();
  await expect(page.getByText("Samen rustig beginnen.", { exact: true })).toBeVisible();
});

test("a personal reflection belongs to one question and requires a deliberate reveal", async ({ page }) => {
  await seedAndGo(page, "/hotter/journey/self", []);
  const open = page.getByRole("button", { name: "In mijn woorden" });
  await open.click();
  const field = page.getByRole("textbox");
  await field.fill("Voor mij begint dat met een gesprek.");
  await page.getByRole("button", { name: "Bewaar", exact: true }).click();
  await expect(field).toHaveCount(0);
  await expect(page.locator('.journey-answer[aria-pressed=true]')).toHaveCount(0);
  await page.getByRole("button", { name: "Volgende" }).click();
  await open.click();
  await expect(field).toHaveValue("");
  await page.getByRole("button", { name: "Annuleer" }).click();
  await page.getByRole("button", { name: "Vorige" }).click();
  await page.getByRole("button", { name: "Mijn woorden bekijken" }).click();
  await expect(field).toHaveValue("Voor mij begint dat met een gesprek.");
});

test("the material study replaces the answer controls while writing and preserves an interrupted draft", async ({ page }) => {
  await seedAndGo(page, "/hotter/journey/self", []);
  const answers = page.getByRole("group", { name: "Jouw antwoord" });
  const open = page.getByRole("button", { name: "In mijn woorden" });
  await answers.getByRole("button", { name: /Misschien/ }).click();
  await open.click();
  await expect(answers).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Volgende" })).toHaveCount(0);
  const field = page.getByLabel("Waar hangt dat voor jou van af?");
  await expect(field).toBeFocused();
  await field.fill("Een voorwaarde voor mij.");
  await page.getByRole("navigation", { name: "Ervaringen" }).getByRole("link", { name: "Elkaar" }).click();
  await expect(page.getByRole("textbox")).toHaveCount(0);
  await page.goBack();
  await expect(page.getByText("Een voorwaarde voor mij.", { exact: true })).toHaveCount(0);
  await open.click();
  await expect(field).toHaveValue("Een voorwaarde voor mij.");
  await page.getByRole("button", { name: "Annuleer", exact: true }).click();
  await expect(open).toBeFocused();
  await open.click();
  await expect(field).toHaveValue("");
});

test("row and card layouts preserve all five answers and require manual progression", async ({ page }) => {
  await seedAndGo(page, "/hotter/journey/self", []);
  await page.locator(".journey-labdetails summary").click();
  const layout = page.getByRole("group", { name: "Antwoordweergave" });
  const answers = page.getByRole("group", { name: "Jouw antwoord" });
  for (const name of ["Lijst", "Kaarten"]) {
    await layout.getByRole("button", { name }).click();
    for (const button of await answers.getByRole("button").all()) {
      await button.click();
      await expect(button).toHaveAttribute("aria-pressed", "true");
      await expect(page.getByRole("heading", { name: "Spreekt het je aan om samen af te spreken wie de leiding neemt?" })).toBeVisible();
    }
    await expect(answers.getByRole("button", { name: /Harde grens/ })).toHaveAttribute("aria-pressed", "true");
  }
});

test("enlarged text leaves room for the topic and both ends of the answer scale", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await seedAndGo(page, "/hotter/journey/self", []);
  await page.addStyleTag({ content: "html { font-size: 200% !important }" });
  await page.evaluate(() => document.fonts.ready);
  const study = page.locator(".journey-self");
  const category = study.getByText("Dynamiek", { exact: true });
  const lines = await category.evaluate(element => {
    const range = document.createRange();
    range.selectNodeContents(element);
    return range.getClientRects().length;
  });
  expect(lines).toBe(1);
  const answer = study.getByRole("button", { name: /^Heel graag/ });
  const boundary = study.getByRole("button", { name: /^Harde grens/ });
  for (const choice of [answer, boundary]) {
    await choice.scrollIntoViewIfNeeded();
    await expect(choice).toBeInViewport({ ratio: 1 });
    await choice.click();
    await expect(choice).toHaveAttribute("aria-pressed", "true");
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("the journey experience opens on the content rather than a framed studio", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedAndGo(page, "/hotter/journey/self/conversation", []);
  const world = page.locator(".journey-world");
  const content = world.locator(".journey-content");
  const lab = world.locator(".journey-lab");
  await expect(world).toHaveAttribute("data-journey-surface", "experience");
  await expect(world).toHaveCSS("border-radius", "0px");
  expect(await world.evaluate(el => Math.round(el.getBoundingClientRect().width))).toBe(390);
  expect(await content.evaluate(el => !!(el.compareDocumentPosition(el.parentElement!.querySelector(".journey-lab")!) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
  await page.getByRole("navigation", { name: "Hoofdnavigatie" }).getByRole("button", { name: "Proefinstellingen" }).click();
  await expect(lab.locator("details")).toHaveAttribute("open", "");
  await expect(lab.locator("summary")).toBeFocused();
  await lab.getByRole("button", { name: "Donker", exact: true }).click();
  await expect(world).toHaveAttribute("data-preview-theme", "dark");
  await page.getByRole("navigation", { name: "Hoofdnavigatie" }).getByRole("link", { name: "Terug" }).click();
  await expect(world).toHaveAttribute("data-journey-surface", "studio");
});
