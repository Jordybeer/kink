import { expect, test } from "@playwright/test";
import { seedAndGo } from "./fixtures";
const path = "/hotter/journey/self/conversation";

test("explicit answer opens real follow-up; context flags remain topic scoped", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedAndGo(page, path, []);
  const deck = page.locator(".journey-conversation");
  await expect(deck).toHaveAttribute("data-topic", "dominance_submission");
  await expect(deck.getByRole("heading", { name: "Spreekt het je aan om samen af te spreken wie de leiding neemt?" })).toBeVisible();
  const original = await page.evaluate(() => localStorage.getItem("kink-profiles"));
  await deck.getByRole("button", { name: "Privé", exact: true }).click();
  await deck.getByRole("button", { name: "Eerst vragen", exact: true }).click();
  await deck.getByRole("group", { name: "Jouw antwoord" }).getByRole("button", { name: /Heel graag/ }).click();
  await expect(deck).toHaveAttribute("data-topic", "titels_aanspreekvormen");
  await expect(deck).toHaveAttribute("data-relation", "followup");
  await expect(deck.getByRole("heading", { name: "Spreekt het je aan om daar afgesproken titels bij te gebruiken?" })).toBeVisible();
  await expect(deck.getByRole("button", { name: "Privé", exact: true })).toHaveAttribute("aria-pressed", "false");
  await expect(deck.getByRole("button", { name: "Eerst vragen", exact: true })).toHaveAttribute("aria-pressed", "false");
  await expect(deck.locator(".journey-answer[aria-pressed=true]")).toHaveCount(0);
  await deck.getByRole("button", { name: "Voor nu klaar" }).click();
  await expect(page.getByRole("heading", { name: "Mijn perspectief" })).toBeVisible();
  await expect(page.getByText("Privéantwoord", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Verder ontdekken" }).click();
  await expect(deck).toHaveAttribute("data-topic", "titels_aanspreekvormen");
  expect(await page.evaluate(() => localStorage.getItem("kink-profiles"))).toBe(original);
});

test("hard boundary breaks topic, and deferral does not answer", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await seedAndGo(page, path, []);
  const deck = page.locator(".journey-conversation");
  await deck.getByRole("group", { name: "Jouw antwoord" }).getByRole("button", { name: /Harde grens/ }).click();
  await expect(deck).not.toHaveAttribute("data-topic", "dominance_submission");
  await expect(deck).not.toHaveAttribute("data-topic", "titels_aanspreekvormen");
  await expect(deck).toHaveAttribute("data-relation", "new");
  const deferred = await deck.getAttribute("data-topic");
  await deck.getByRole("button", { name: "Later", exact: true }).click();
  await expect(deck).not.toHaveAttribute("data-topic", deferred!);
  await deck.getByRole("button", { name: "Voor nu klaar" }).click();
  await expect(page.getByRole("heading", { name: "Voor later" })).toBeVisible();
  expect(await page.locator(".journey-world").evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
});

test("conversation resumes after visiting another experience", async ({ page }) => {
  await seedAndGo(page, path, []);
  const deck = page.locator(".journey-conversation");
  await deck.getByRole("button", { name: "Nieuwsgierig", exact: true }).click();
  await page.getByRole("navigation", { name: "Ervaringen" }).getByRole("link", { name: "Elkaar" }).click();
  await page.getByRole("navigation", { name: "Ervaringen" }).getByRole("link", { name: "Jezelf" }).click();
  await expect(deck).toHaveAttribute("data-topic", "dominance_submission");
  await expect(deck.getByRole("button", { name: "Nieuwsgierig", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(deck.getByRole("button", { name: "Nieuwsgierig", exact: true })).toHaveAttribute("aria-pressed", "false");
});

test("a note-only topic can be deferred, recovered and edited without choosing a status", async ({ page }) => {
  await seedAndGo(page, path, []);
  const deck = page.locator(".journey-conversation");
  const savedWords = "Ik wil dit eerst bespreken.";
  const answers = page.getByRole("group", { name: "Jouw antwoord" });
  const field = page.getByRole("textbox");
  const trigger = page.getByRole("button", { name: "In mijn woorden", exact: true });
  const reopen = page.getByRole("button", { name: "Mijn woorden bekijken", exact: true });
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(field).toBeFocused();
  await expect(answers).toHaveCount(0);
  await expect(page.locator(".journey-answer")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Later", exact: true })).toHaveCount(0);
  await field.fill(savedWords);
  await page.getByRole("button", { name: "Bewaar", exact: true }).click();
  await expect(reopen).toBeFocused();
  await expect(page.getByText(savedWords, { exact: true })).toHaveCount(0);
  await expect(page.locator("textarea")).toHaveCount(0);
  await expect(answers.locator('[aria-pressed="true"]')).toHaveCount(0);
  await page.getByRole("button", { name: "Later", exact: true }).click();
  await expect(deck).not.toHaveAttribute("data-topic", "dominance_submission");
  await page.getByRole("button", { name: "Vorige", exact: true }).click();
  await expect(deck).toHaveAttribute("data-topic", "dominance_submission");
  await reopen.click();
  await expect(field).toHaveValue(savedWords);
  await field.fill("Ongedaan maken.");
  await page.getByRole("button", { name: "Annuleer", exact: true }).click();
  await expect(reopen).toBeFocused();
  await reopen.click();
  await expect(field).toHaveValue(savedWords);
});

test("back restores a choice, forward resumes it and a correction invalidates the old follow-up", async ({ page }) => {
  await seedAndGo(page, path, []);
  const deck = page.locator(".journey-conversation");
  const answers = deck.getByRole("group", { name: "Jouw antwoord" });
  const yes = answers.getByRole("button", { name: /^Heel graag/ });
  const back = page.getByRole("button", { name: "Vorige", exact: true });
  await yes.click();
  await expect(deck).toHaveAttribute("data-topic", "titels_aanspreekvormen");
  await back.click();
  await expect(yes).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Verder", exact: true }).click();
  await expect(deck).toHaveAttribute("data-topic", "titels_aanspreekvormen");
  await expect(answers.locator('[aria-pressed="true"]')).toHaveCount(0);
  await back.click();
  await answers.getByRole("button", { name: /^Harde grens/ }).click();
  await expect(deck).not.toHaveAttribute("data-topic", "dominance_submission");
  await expect(deck).not.toHaveAttribute("data-topic", "titels_aanspreekvormen");
  await expect(deck).toHaveAttribute("data-relation", "new");
});

test("a draft interrupted by navigation is concealed and returns only on deliberate opening", async ({ page }) => {
  await seedAndGo(page, path, []);
  const nav = page.getByRole("navigation", { name: "Ervaringen" });
  const field = page.getByRole("textbox");
  const open = page.getByRole("button", { name: /In mijn woorden|Mijn woorden bekijken|Verder schrijven/i });
  const draft = "Een onafgemaakte eigen gedachte.";
  await open.click();
  await field.fill(draft);
  await nav.getByRole("link", { name: "Elkaar" }).click();
  await expect(page.getByText(draft, { exact: true })).toHaveCount(0);
  await nav.getByRole("link", { name: "Jezelf" }).click();
  await expect(page.locator("textarea")).toHaveCount(0);
  await open.click();
  await expect(field).toHaveValue(draft);
  await page.reload();
  await open.click();
  await expect(field).toHaveValue("");
});

test("entering the writer during acknowledgement cancels advancement", async ({ page }) => {
  await seedAndGo(page, path, []);
  const deck = page.locator(".journey-conversation");
  await page.clock.install();
  await page.clock.pauseAt(new Date(Date.now() + 1000));
  await deck.getByRole("button", { name: /^Misschien/ }).dispatchEvent("click");
  await deck.getByRole("button", { name: "In mijn woorden", exact: true }).dispatchEvent("click");
  await page.clock.runFor(400);
  await expect(page.getByRole("textbox")).toBeVisible();
  await page.getByRole("button", { name: "Annuleer", exact: true }).dispatchEvent("click");
  await expect(deck).toHaveAttribute("data-topic", "dominance_submission");
  await expect(deck.getByRole("button", { name: /^Misschien/ })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: "Verder", exact: true })).toBeVisible();
});

test("a second press begun on the outgoing topic cannot answer the incoming topic", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await seedAndGo(page, path, []);
  const deck = page.locator(".journey-conversation");
  const yes = deck.getByRole("button", { name: /^Heel graag/ });
  await yes.scrollIntoViewIfNeeded();
  const box = await yes.boundingBox();
  if (!box) throw new Error("Answer target is unavailable");
  await page.clock.install();
  await page.clock.pauseAt(new Date(Date.now() + 1000));
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.clock.runFor(150);
  await page.mouse.down();
  await page.clock.runFor(120);
  await expect(deck).toHaveAttribute("data-topic", "titels_aanspreekvormen");
  await page.mouse.up();
  await page.clock.runFor(400);
  await expect(deck).toHaveAttribute("data-topic", "titels_aanspreekvormen");
  await expect(deck.locator('.journey-answer[aria-pressed="true"]')).toHaveCount(0);
});

test("returning to explain Maybe brings the question and writer into reach", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 680 });
  await seedAndGo(page, path, []);
  const deck = page.locator(".journey-conversation");
  const heading = deck.getByRole("heading", { level: 1 });
  const writer = deck.getByRole("button", { name: "In mijn woorden", exact: true });
  const maybe = deck.getByRole("button", { name: /^Misschien/ });
  await maybe.click();
  await expect(deck).not.toHaveAttribute("data-topic", "dominance_submission");
  const back = deck.getByRole("button", { name: "Vorige", exact: true });
  await back.evaluate(button => button.scrollIntoView({ block: "center" }));
  await back.click();
  await expect(heading).toBeFocused();
  await expect(heading).toBeInViewport({ ratio: 1 });
  await expect(writer).toBeInViewport({ ratio: 1 });
  await expect(maybe).toHaveAttribute("aria-pressed", "true");
  const readingHeight = await deck.locator(".journey-questionhead").evaluate(el => el.clientHeight);
  await writer.click();
  await expect(deck.getByRole("textbox", { name: "Waar hangt dat voor jou van af?" })).toBeFocused();
  expect(await deck.locator(".journey-questionhead").evaluate(el => el.clientHeight)).toBeLessThan(readingHeight);
  await deck.getByRole("button", { name: "Annuleer" }).click();
  await expect(writer).toBeFocused();
  expect(await deck.locator(".journey-questionhead").evaluate(el => el.clientHeight)).toBe(readingHeight);
  await deck.getByRole("button", { name: "Verder", exact: true }).click();
  await expect(heading).toBeFocused();
  await expect(heading).toBeInViewport({ ratio: 1 });
});

test("follow-up ink stays on the distinguishing phrase across branches", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedAndGo(page, path, []);
  const deck = page.locator(".journey-conversation");
  const mark = deck.locator("p .conversation-emphasis");
  for (const [parent, target, phrase] of [
    ["dominance_submission", "titels_aanspreekvormen", "Vaste titels"],
    ["aftercare_physical", "aftercare_cleanup", "praktische vorm van nazorg"],
    ["spanking_hand_give", "spanking_implement_give", "afgesproken slagwerktuig"],
  ]) {
    await expect(deck).toHaveAttribute("data-topic", parent);
    await expect(mark).toHaveCount(0);
    await deck.locator('[data-status="yes"]').press("Enter");
    await expect(deck).toHaveAttribute("data-topic", target);
    await expect(deck.locator("h1 .conversation-emphasis")).toHaveCount(0);
    await expect(mark).toHaveText(phrase);
    await deck.locator('[data-status="yes"]').press("Enter");
  }
  await expect(deck).toHaveAttribute("data-relation", "new");
  await expect(mark).toHaveCount(0);
});
