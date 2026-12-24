import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./fixtures";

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


test("the date field opens a calendar, closes on Escape and on choosing a day", async ({ page }) => {
  await page.goto("/book");
  const trigger = page.locator("#date-trigger");
  await expect(page.getByRole("group", { name: "Calendar" })).toHaveCount(0);
  await trigger.click();
  await expect(page.getByRole("group", { name: "Calendar" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("group", { name: "Calendar" })).toBeHidden();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await page.getByRole("button", { name: "Next month" }).click();
  await page.locator("[data-date]:not([disabled])").first().click();
  await expect(trigger).toContainText(/\d{4}/);
  await expect(page.getByRole("group", { name: "Calendar" })).toBeHidden();
});
