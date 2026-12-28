// Re-captures the landing page screenshots from the running app (public/landing/*.jpg).
//   npm run build && npm run start -- -p 3100   then   node scripts/capture-landing.mjs
import { chromium } from "@playwright/test";
const OUT = "public/landing";
const BASE = process.env.BASE_URL ?? "http://localhost:3100";
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.5, reducedMotion: "reduce" });
await ctx.addInitScript(() => {
  const p = location.pathname;
  if (p.startsWith("/login") || p === "/display") return;
  const role = p.startsWith("/reception") ? "reception" : p.startsWith("/doctor") && !p.startsWith("/doctors") ? "doctor" : "patient";
  sessionStorage.setItem("clinova:role", role); sessionStorage.setItem("clinova:doctor", "d3");
});
const page = await ctx.newPage();
await page.goto(BASE + "/book");
await page.getByRole("button", { name: "Load demo data" }).click();
await page.waitForFunction(() => localStorage.getItem("clinova:data:v1")?.includes("Vikram Shah"));
// hide the toaster so no popups sit in the shots
await page.addStyleTag({ content: "[aria-live], .toaster, [role=status]{}" });
const shot = async (name, path, prep) => {
  await page.goto(BASE + path);
  await page.waitForTimeout(900);
  if (prep) await prep();
  await page.evaluate(() => document.querySelectorAll("[data-toast],[class*=toast]").forEach((e) => e.remove()));
  await page.screenshot({ path: `${OUT}/${name}.jpg`, type: "jpeg", quality: 82 });
  console.log("saved", name);
};
await page.goto(BASE + "/doctor");
const start = page.getByRole("button", { name: "Start consultation" }).filter({ visible: true });
if (await start.count()) await start.first().click();
const href = await page.locator("a", { hasText: "Open consultation" }).first().getAttribute("href");
await page.goto(BASE + href);
await page.waitForTimeout(900);
await page.getByLabel("Search medicines").fill("para"); await page.getByRole("button", { name: "+ Paracetamol" }).click();
await page.screenshot({ path: `${OUT}/consult.jpg`, type: "jpeg", quality: 82 }); console.log("saved consult");
await b.close();
