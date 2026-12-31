import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "./fixtures";

const VIEWPORTS = { desktop: { width: 1280, height: 800 }, phone: { width: 390, height: 844 } };

async function loadDemo(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Load demo data" }).click();
  // the seed page already shows the doctors, so wait for something only the demo data has
  await page.waitForFunction(() => localStorage.getItem("clinova:data:v1")?.includes("Vikram Shah"));
}

/** Fails with a readable list of every WCAG 2.2 A/AA violation on the current page. */
async function expectAccessible(page: Page, where: string) {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  const report = violations.map((v) => `${v.id} (${v.impact}): ${v.help}\n    ${v.nodes.slice(0, 3).map((n) => `${n.target.join(" ")}  ${n.any[0]?.message ?? ""}`).join("\n    ")}`);
  expect(report, `${where}\n${report.join("\n")}`).toEqual([]);
}

/** On a phone, nothing may force sideways scrolling of the page. */
async function expectNoSidewaysScroll(page: Page, where: string) {
  const [scroll, client] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(scroll, `${where}: page is ${scroll}px wide in a ${client}px window`).toBeLessThanOrEqual(client);
}

for (const [device, size] of Object.entries(VIEWPORTS)) {
  test.describe(device, () => {
    test.use({ viewport: size });

    test(`patient screens (${device})`, async ({ page }) => {
      await loadDemo(page);
      for (const path of ["/", "/book", "/appointments", "/track", "/visits", "/waitlist", "/notifications", "/doctors/d1", "/design"]) {
        await page.goto(path);
        await page.getByRole("heading", { level: 1 }).or(page.getByRole("heading", { level: 2 })).first().waitFor();
        await expectAccessible(page, path);
        if (device === "phone") await expectNoSidewaysScroll(page, path);
      }
      await page.goto("/visits");
      await page.getByRole("link", { name: "Verification page" }).first().click();
      await expect(page.getByText(/Valid issued/)).toBeVisible();
      await expectAccessible(page, "/rx/[id]");
      if (device === "phone") await expectNoSidewaysScroll(page, "/rx/[id]");
    });

    test(`reception screens (${device})`, async ({ page }) => {
      await loadDemo(page);
      for (const path of ["/reception", "/reception/billing", "/reception/report", "/reception/schedule"]) {
        await page.goto(path);
        await page.getByRole("heading", { level: 1 }).first().waitFor();
        await expectAccessible(page, path);
        if (device === "phone") await expectNoSidewaysScroll(page, path);
      }
    });

    test(`doctor and display screens (${device})`, async ({ page }) => {
      await loadDemo(page);
      await page.goto("/doctor");
      await page.getByRole("link", { name: "Open consultation" }).click();
      await page.getByRole("heading", { name: /^Consultation ·/ }).waitFor();
      await page.getByLabel("Search medicines").fill("amox");
      await page.getByRole("button", { name: "+ Amoxicillin" }).click(); // shows the warnings panel and a prescription row
      await page.getByLabel("Allergies").fill("Penicillin");
      await expectAccessible(page, "/doctor/visit/[id]");
      if (device === "phone") await expectNoSidewaysScroll(page, "/doctor/visit/[id]");
      await page.goto("/doctor");
      await page.getByRole("heading", { level: 1 }).first().waitFor();
      await expectAccessible(page, "/doctor");
      if (device === "phone") await expectNoSidewaysScroll(page, "/doctor");
      await page.goto("/display");
      await page.getByRole("heading", { level: 1 }).first().waitFor();
      await expectAccessible(page, "/display");
    });
  });
}
