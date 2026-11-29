import { expect,test } from "@playwright/test";

test("Flow root works without onboarding, studio navigation or profile writes",async({page})=>{
  test.skip(process.env.FLOW_PREVIEW!=="1","Run with FLOW_PREVIEW=1 on the local server and test runner.");
  await page.setViewportSize({width:390,height:844});
  await page.goto("/");
  const root=page.locator("[data-flow-root]");
  await expect(root.locator(".discovery")).toHaveAttribute("data-discovery-step","lead:status");
  await expect(page.getByRole("navigation",{name:"Tabbladen"})).toHaveCount(0);
  await expect(page.locator("[data-home-masthead]")).toHaveCount(0);
  const before=await page.evaluate(()=>localStorage.getItem("kink-profiles"));
  await root.getByRole("button",{name:/Heel graag/}).click();
  await expect(root.locator(".discovery")).toHaveAttribute("data-discovery-step","titles:status");
  await expect(page).toHaveURL(/\/$/);
  expect(await page.evaluate(()=>localStorage.getItem("kink-profiles"))).toBe(before);
  await root.getByRole("button",{name:"Proefinstellingen"}).click();
  await page.getByRole("button",{name:"Donker",exact:true}).click();
  await expect(root.locator(".discovery")).toHaveAttribute("data-discovery-theme","dark");
  await page.getByRole("button",{name:"Opnieuw beginnen",exact:true}).click();
  await expect(root.locator(".discovery")).toHaveAttribute("data-discovery-step","lead:status");
});

test("Flow retains the five root targets and their geometry across a related handoff",async({page})=>{
  test.skip(process.env.FLOW_PREVIEW!=="1","Run with FLOW_PREVIEW=1.");
  await page.setViewportSize({width:390,height:844});await page.goto("/");
  const deck=page.locator("[data-flow-root] .discovery");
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
  await page.emulateMedia({reducedMotion:"reduce"});await page.goto("/");
  const deck=page.locator("[data-flow-root] .discovery");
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
  await page.setViewportSize({width:390,height:844});await page.goto("/");
  const root=page.locator("[data-flow-root]");
  await expect(root.locator(".discovery")).toHaveAttribute("data-discovery-step","lead:status");
  await root.getByRole("button",{name:"Proefinstellingen"}).click();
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
  await page.setViewportSize({width:390,height:844});await page.goto("/");
  const deck=page.locator("[data-flow-root] .discovery");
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
