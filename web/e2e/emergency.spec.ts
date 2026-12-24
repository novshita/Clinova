import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("a patient can book from the nav and reach the emergency and clinic call links from the home page", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Book an appointment" }).first()).toBeVisible();
  await page.getByRole("link", { name: "Emergency and clinic phone" }).click();
  await expect(page.getByRole("heading", { name: "Emergency help" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Call 112/ })).toHaveAttribute("href", "tel:112");
  await expect(page.getByRole("link", { name: /Call \+91/ })).toHaveAttribute("href", /^tel:\+91/);
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  await page.getByRole("link", { name: "Book an appointment" }).filter({ visible: true }).first().click();
  await expect(page.getByRole("heading", { name: "Book an appointment" })).toBeVisible();
});

