import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("log in picks a role, shows the password on request, and has no accessibility violations", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" }); // scan the settled page, not a mid-fade frame
  await page.goto("/login");
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);

  await page.getByRole("button", { name: "Show password" }).click();
  await expect(page.locator("#pw")).toHaveAttribute("type", "text");
  await page.getByLabel("Email").fill("front@desk.test");
  await page.locator("#pw").fill("anything");
  await page.getByRole("radio", { name: "Reception" }).click();
  await page.getByRole("button", { name: "Login", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Clinic board" })).toBeVisible();
});

test("the demo button loads sample data and opens the patient home", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Continue as the demo patient" }).click();
  await expect(page.getByRole("heading", { name: "Book an appointment" })).toBeVisible();
  await expect(page.getByText("Dr. Asha Rao").first()).toBeVisible();
});
