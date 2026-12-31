import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test"; // plain test: no sign-in, so "/" is the public landing page

const scan = async (page: import("@playwright/test").Page) =>
  (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`);

for (const [device, size] of [["desktop", { width: 1280, height: 800 }], ["phone", { width: 390, height: 844 }]] as const) {
  test(`signed-out visitors see the landing page, accessible on ${device}`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: "Clinic care that runs on time." })).toBeVisible();
    expect(await scan(page)).toEqual([]);
    await page.getByRole("button", { name: "Menu", exact: true }).click();
    await expect(page.getByRole("link", { name: "How it works", exact: true })).toBeVisible();
    expect(await scan(page)).toEqual([]);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("link", { name: "How it works", exact: true })).toBeHidden();
  });
}

test("the steps open one at a time and play a tutorial", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const stepBtn = (name: string) => page.locator("#how h3 button", { hasText: name });
  await stepBtn("Check in").click();
  await expect(stepBtn("Check in")).toHaveAttribute("aria-expanded", "true");
  await expect(stepBtn("Book")).toHaveAttribute("aria-expanded", "false");
  // under reduced motion the tutorial rests on its last frame; the dots still step it by hand
  await expect(page.getByText(/^5\/5$/)).toBeVisible();
  await page.getByRole("button", { name: /^Frame 3:/ }).click();
  await expect(page.getByText("You get a token. It is also on the waiting-room TV.")).toBeVisible();
});

test("the call-to-action goes to log in, and other pages still need a login", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("link", { name: "Try the live demo" }).first().click();
  await expect(page).toHaveURL(/\/login/);
  await page.goto("/visits");
  await expect(page).toHaveURL(/\/login/);
});

test("a signed-in patient gets the dashboard at the same address, and the logo leads back to the website", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Continue as the demo patient" }).click();
  await expect(page.getByRole("heading", { name: /^Hello,/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Clinic care that runs on time." })).toHaveCount(0);
  await page.getByRole("link", { name: "Clinova website" }).click();
  await expect(page).toHaveURL(/\/welcome/);
  await expect(page.getByRole("heading", { name: "Clinic care that runs on time." })).toBeVisible();
  await page.getByRole("link", { name: "Back to my portal" }).first().click(); // signed in, so the website offers the way back
  await expect(page.getByRole("heading", { name: /^Hello,/ })).toBeVisible();
});
