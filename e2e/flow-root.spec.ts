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
