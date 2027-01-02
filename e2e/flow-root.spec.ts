import { expect,test } from "@playwright/test";

const discoveryPath = "/hotter/journey/self/discovery";

test("Flow root restores the three original experiences without onboarding or real writes", async ({page}) => {
  test.skip(process.env.FLOW_PREVIEW!=="1", "Run with FLOW_PREVIEW=1.");
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({colorScheme:"light"});
  await page.goto("/");
  await expect(page).toHaveURL(/\/hotter\/journey$/);
  const world = page.locator(".journey-world");
  await expect(world).toHaveAttribute("data-world", "botanical");
  await expect(world).toHaveAttribute("data-preview-theme", "light");
  await expect(world.locator(".journey-chapters a")).toHaveCount(3);
  await expect(page.getByRole("navigation",{name:"Tabbladen"})).toHaveCount(0);
  await expect(page.locator("[data-home-masthead]")).toHaveCount(0);
  const before = await page.evaluate(()=>localStorage.getItem("kink-profiles"));
  const beforeMoments = await page.evaluate(()=>localStorage.getItem("kinksync-intimacy"));
  await world.getByRole("link",{name:/Creëer samen/}).click();
  await expect(page.getByRole("heading",{name:"Wat komt"})).toBeVisible();
  await page.getByRole("button", {name:"Bewerk Een avond samen"}).click();
  await page.getByLabel("Jouw notitie").fill("Een fictieve gedachte.");
  await world.locator(".journey-labdetails summary").click();
  await world.getByRole("button",{name:"Donker",exact:true}).click();
  await world.getByRole("navigation",{name:"Ervaringen"}).getByRole("link",{name:"Elkaar"}).click();
  await expect(page.getByRole("heading",{name:"Wie wil je ontdekken?"})).toBeVisible();
  await expect(world).toHaveAttribute("data-preview-theme","dark");
  await world.getByRole("navigation",{name:"Ervaringen"}).getByRole("link",{name:"Jezelf"}).click();
  await expect(page.getByRole("heading", {name:"Spreekt het je aan om samen af te spreken wie de leiding neemt?"})).toBeVisible();
  await world.getByRole("navigation",{name:"Ervaringen"}).getByRole("link",{name:"Samen"}).click();
  await expect(page.getByLabel("Jouw notitie")).toHaveValue("Een fictieve gedachte.");
  expect(await page.evaluate(()=>localStorage.getItem("kink-profiles"))).toBe(before);
  expect(await page.evaluate(()=>localStorage.getItem("kinksync-intimacy"))).toBe(beforeMoments);
  await page.goto("/contracts");
  await expect(page).toHaveURL(/\/hotter\/journey$/);
});

test("Flow keeps answer hints readable and limits emphasis to selected phrases", async ({page}) => {
  test.skip(process.env.FLOW_PREVIEW !== "1", "Run with FLOW_PREVIEW=1.");
  await page.setViewportSize({width: 390, height: 844});
  await page.emulateMedia({colorScheme: "dark"});
  await page.goto("/hotter/journey/self/conversation");
  const deck = page.locator(".journey-conversation");
  const hint = deck.locator(".journey-answertext small").first();
  await expect(hint).toBeVisible();
  const style = await hint.evaluate(el => {
    const css = getComputedStyle(el);
    return {size: parseFloat(css.fontSize), weight: Number(css.fontWeight)};
  });
  expect(style.size).toBeGreaterThanOrEqual(14);
  expect(style.weight).toBeGreaterThan(400);
  const answer = deck.getByRole("button", {name: /Heel graag/});
  await answer.press("Enter");
  await expect(deck.locator(".conversation-copy p .conversation-emphasis")).toBeVisible();
  await answer.press("Enter");
  await expect(deck).toHaveAttribute("data-topic", "aftercare_physical");
  await answer.press("Enter");
  await expect(deck).toHaveAttribute("data-topic", "aftercare_cleanup");
  await expect(deck.locator("h1 .conversation-emphasis")).toHaveCount(0);
});

test("new Discovery remains reachable and has its own reset", async ({page}) => {
  test.skip(process.env.FLOW_PREVIEW!=="1", "Run with FLOW_PREVIEW=1.");
  await page.goto("/");
  await page.getByRole("link",{name:"Nieuwe ontdekkingsproef"}).click();
  await expect(page).toHaveURL(new RegExp(discoveryPath+"$"));
  const root=page.locator(".journey-world");
  await expect(root.locator(".discovery")).toHaveAttribute("data-discovery-step","lead:status");
  const before=await page.evaluate(()=>localStorage.getItem("kink-profiles"));
  await root.getByRole("button",{name:/Heel graag/}).click();
  await expect(root.locator(".discovery")).toHaveAttribute("data-discovery-step","titles:status");
  expect(await page.evaluate(()=>localStorage.getItem("kink-profiles"))).toBe(before);
  await page.getByRole("button",{name:"Proefinstellingen"}).click();
  await page.getByRole("button",{name:"Donker",exact:true}).click();
  await expect(root.locator(".discovery")).toHaveAttribute("data-discovery-theme","dark");
  await page.getByRole("button",{name:"Opnieuw beginnen",exact:true}).click();
  await expect(root.locator(".discovery")).toHaveAttribute("data-discovery-step","lead:status");
});

test("Flow retains the five root targets and their geometry across a related handoff",async({page})=>{
  test.skip(process.env.FLOW_PREVIEW!=="1","Run with FLOW_PREVIEW=1.");
  await page.setViewportSize({width:390,height:844});await page.goto(discoveryPath);
  const deck=page.locator(".journey-world .discovery");
  await expect(deck).toHaveAttribute("data-discovery-step","lead:status");
  await page.evaluate(()=>document.fonts.ready);
  const answer=deck.getByRole("button",{name:/Heel graag/});
  await answer.evaluate(element=>element.setAttribute("data-motion-probe","same-target"));
  const geometry=()=>deck.locator(".discovery-answer").evaluateAll(elements=>elements.map(element=>({y:element.getBoundingClientRect().top+window.scrollY,w:element.getBoundingClientRect().width,h:element.getBoundingClientRect().height})));
  const before=await geometry();
  await answer.click();
  await expect(deck).toHaveAttribute("data-discovery-step","titles:status");
  await expect(answer).toHaveAttribute("data-motion-probe","same-target");
  await expect(deck.locator(".discovery-inner")).toHaveAttribute("data-relation","related");
  expect(await geometry()).toEqual(before);
  await deck.getByRole("button",{name:/Optioneel verder over Machtsdynamiek/}).click();
  await expect(deck.locator(".discovery-inner")).toHaveAttribute("data-relation","depth");
  await expect(deck.locator(".discovery-reading-copy")).toHaveCSS("animation-name","flow-depth");
});
test("Reduced motion keeps explicit selection without spatial animation",async({page})=>{
  test.skip(process.env.FLOW_PREVIEW!=="1","Run with FLOW_PREVIEW=1.");
  await page.setViewportSize({width:320,height:700});
  await page.emulateMedia({reducedMotion:"reduce"});await page.goto(discoveryPath);
  const deck=page.locator(".journey-world .discovery");
  await expect(deck).toHaveAttribute("data-discovery-step","lead:status");
  await deck.getByRole("button",{name:/Harde grens/}).click();
  await expect(deck).toHaveAttribute("data-discovery-step","cuffs:status");
  await expect(deck.locator(".discovery-reading-copy")).toHaveCSS("animation-name","none");
  await expect(deck.locator(".discovery-invitation")).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
});

test("Flow safety heading uses the dialog theme even when the OS is dark",async({page})=>{
  test.skip(process.env.FLOW_PREVIEW!=="1","Run with FLOW_PREVIEW=1.");
  await page.emulateMedia({colorScheme:"dark"});
  await page.setViewportSize({width:390,height:844});await page.goto(discoveryPath);
  const root=page.locator(".journey-world");
  await expect(root.locator(".discovery")).toHaveAttribute("data-discovery-step","lead:status");
  await page.getByRole("button",{name:"Proefinstellingen"}).click();
  await page.getByRole("button",{name:"Licht",exact:true}).click();
  await page.getByRole("button",{name:"Proefinstellingen sluiten"}).click();
  await root.getByRole("button",{name:"Betekenis en veiligheid"}).click();
  const dialog=page.getByRole("dialog",{name:"Betekenis en veiligheid"});
  await expect(dialog).toHaveAttribute("data-preview-theme","light");
  await expect(dialog.getByRole("heading",{name:"Betekenis en veiligheid"})).toHaveCSS("color","rgb(41, 31, 39)");
  await dialog.getByRole("button",{name:"Betekenis en veiligheid sluiten"}).click();
  await expect(root.locator(".discovery")).toHaveAttribute("data-discovery-step","lead:status");
});
test("Flow context keeps status independent and conceals private depth in overview",async({page})=>{
  test.skip(process.env.FLOW_PREVIEW!=="1","Run with FLOW_PREVIEW=1.");
  await page.setViewportSize({width:390,height:844});await page.goto(discoveryPath);
  const deck=page.locator(".journey-world .discovery");
  await expect(deck).toHaveAttribute("data-discovery-step","lead:status");
  await deck.getByRole("button",{name:"Context",exact:true}).click();
  await deck.getByRole("button",{name:"Privé",exact:true}).click();
  await expect(deck.getByRole("button",{name:"Privé",exact:true})).toHaveAttribute("aria-pressed","true");
  await deck.getByRole("button",{name:/Heel graag/}).click();
  await expect(deck.locator(".discovery-invitation")).toHaveCount(0);
  await deck.getByRole("button",{name:"Overzicht"}).click();
  const privateRow=deck.locator(".discovery-summary").filter({hasText:"Machtsdynamiek"});
  await expect(privateRow.getByText("Privéantwoord")).toBeVisible();
  await expect(privateRow.getByRole("button",{name:"Verder verkennen"})).toHaveCount(0);
});

test("Atelier preserves the authored identity handoff and honours reduced motion", async ({page}) => {
  test.skip(process.env.FLOW_PREVIEW!=="1", "Run with FLOW_PREVIEW=1.");
  await page.setViewportSize({width:390,height:844});
  await page.addInitScript(() => {
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (...args: Parameters<Element["animate"]>) {
      if (this.matches(".atelier-writersubject")) this.setAttribute("data-projection-observed", "true");
      return animate.apply(this,args);
    };
  });
  await page.goto("/hotter/journey/together/atelier");
  await page.evaluate(()=>document.fonts.ready);
  await page.getByRole("button",{name:"Bewerk Een avond samen"}).click();
  await expect(page.locator(".atelier-writersubject")).toHaveAttribute("data-projection-observed","true");
  await page.getByRole("button",{name:"Annuleren",exact:true}).click();
  await expect(page.getByRole("button",{name:"Bewerk Een avond samen"})).toBeFocused();
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.getByRole("button",{name:"Bewerk Een avond samen"}).click();
  await expect(page.getByLabel("Jouw notitie")).toBeVisible();
  await expect(page.locator(".atelier-writersubject")).not.toHaveAttribute("data-projection-observed","true");
});
