import { expect, test } from "./fixtures";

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

test("on a laptop the sidebar collapses to icons and remembers it", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect(nav.getByRole("link", { name: "My visits" })).toBeVisible();
  await page.getByRole("button", { name: "Collapse sidebar" }).click();
  await expect(page.getByRole("button", { name: "Expand sidebar" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "My visits" })).toBeVisible(); // still reachable, label read by screen readers
  await page.reload();
  await expect(page.getByRole("button", { name: "Expand sidebar" })).toBeVisible();
  await page.getByRole("button", { name: "Expand sidebar" }).click();
  await expect(page.getByRole("button", { name: "Collapse sidebar" })).toBeVisible();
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
