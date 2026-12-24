import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 } });

test("on a phone the links fold into a menu that opens, navigates and closes", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "My visits" })).toBeHidden(); // folded away
  await page.getByText("Menu", { exact: true }).click();
  await page.getByRole("link", { name: "My visits" }).click();
  await page.waitForURL(/\/visits/);
  await expect(page.getByRole("link", { name: "My visits" })).toBeHidden(); // closed again after navigating
  await expect(page.getByRole("heading", { name: "My visits" })).toBeVisible();
});

test("the skip link jumps past the navigation", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to main content" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.locator("#main")).toBeFocused();
});
