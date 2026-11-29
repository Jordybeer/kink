import { expect,test } from "@playwright/test";
import { seedAndGo } from "./fixtures";
const path="/hotter/journey/self/discovery";
test("fast path and optional role-specific depth without modes",async({page})=>{
  await page.setViewportSize({width:390,height:844});await seedAndGo(page,path,[]);
  const deck=page.locator(".discovery");
  const before=await page.evaluate(()=>localStorage.getItem("kink-profiles"));
  await deck.getByRole("button",{name:/Heel graag/}).click();
  await expect(deck).toHaveAttribute("data-discovery-step","titles:status");
  await deck.getByRole("button",{name:/Optioneel verder over Machtsdynamiek/}).click();
  await expect(deck).toHaveAttribute("data-discovery-step","lead:role");
  await deck.getByRole("button",{name:"Dat wisselt",exact:true}).click();
  await expect(deck).toHaveAttribute("data-discovery-step","lead:context-both");
  await deck.getByRole("button",{name:"Wat we vooraf afspreken"}).click();
  await expect(deck).toHaveAttribute("data-discovery-step","lead:words");
  await deck.getByRole("button",{name:"In mijn woorden"}).click();
  await deck.getByRole("textbox").fill("Eigen woorden");
  await deck.getByRole("button",{name:"Bewaar en verder"}).click();
  await expect(deck).toHaveAttribute("data-discovery-step","care:status");
  await deck.getByRole("button",{name:"Overzicht"}).click();
  await expect(deck.getByText("Eigen woorden",{exact:true})).toHaveCount(0);
  await deck.getByRole("button",{name:/Machtsdynamiek/}).click();
  await deck.getByRole("button",{name:/Harde grens/}).click();
  await expect(deck.locator(".discovery-invitation")).toHaveCount(0);
  expect(await page.evaluate(()=>localStorage.getItem("kink-profiles"))).toBe(before);
});
test("large text and direct status answers",async({page})=>{
  await page.setViewportSize({width:320,height:700});await page.emulateMedia({reducedMotion:"reduce"});await seedAndGo(page,path,[]);
  await page.addStyleTag({content:"html{font-size:200% !important}"});
  const deck=page.locator(".discovery");
  await deck.getByRole("button",{name:/Harde grens/}).click();
  await expect(deck).toHaveAttribute("data-discovery-step","cuffs:status");
  await deck.getByRole("button",{name:/Misschien/}).click();
  await expect(deck).toHaveAttribute("data-discovery-step","care:status");
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
});
test("revisited question starts below sticky navigation",async({page})=>{
  await page.setViewportSize({width:390,height:844});await seedAndGo(page,path,[]);
  const deck=page.locator(".discovery");
  await deck.getByRole("button",{name:/Heel graag/}).click();
  await expect(deck).toHaveAttribute("data-discovery-step","titles:status");
  await deck.getByRole("button",{name:"Vorige vraag"}).click();
  await expect(deck).toHaveAttribute("data-discovery-step","lead:status");
  const geometry=await page.evaluate(()=>({header:document.querySelector('[data-top-nav-variant="content"]')?.closest("header")?.getBoundingClientRect().bottom??0,title:document.querySelector(".discovery h1")?.getBoundingClientRect().top??0}));
  expect(geometry.title).toBeGreaterThanOrEqual(geometry.header);
});

test("related question retains its definition",async({page})=>{
  await page.setViewportSize({width:390,height:844});await seedAndGo(page,path,[]);
  const deck=page.locator(".discovery");
  await deck.getByRole("button",{name:/Heel graag/}).click();
  await expect(deck).toHaveAttribute("data-discovery-step","titles:status");
  await expect(deck.locator(".discovery-reading-copy p")).toContainText("Een aanspreekvorm die je samen kiest, los van andere afspraken.");
  await expect(deck.locator(".discovery-reading-copy p")).toContainText("Een aanspreekvorm kan een aparte plaats hebben");
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
});
