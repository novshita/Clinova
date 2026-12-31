import AxeBuilder from "@axe-core/playwright";
import { signIn } from "./helpers";
import { expect, test } from "./fixtures";

test("the user icon opens Profile, Settings and Log out; Escape closes it", async ({ page }) => {
  await page.goto("/");
  const trigger = page.getByRole("button", { name: /^Account menu/ });
  await trigger.click();
  await expect(page.getByRole("link", { name: "Profile" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Log out" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("link", { name: "Profile" })).toBeHidden();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await page.getByRole("link", { name: "Settings" }).click();
  await expect(page.getByRole("heading", { name: "Settings", level: 1 })).toBeVisible();
});

test("settings apply straight away and survive a reload; patient-only options stay with the patient", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/settings");
  await page.getByRole("radio", { name: "Large", exact: true }).click();
  await expect.poll(() => page.evaluate(() => document.documentElement.style.fontSize)).toBe("112.5%");
  await page.getByLabel("Reduce motion").check();
  await expect(page.locator("html")).toHaveAttribute("data-motion", "reduce");
  await page.getByRole("radio", { name: "हिंदी" }).click();
  const scan = async () => (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark"); // the default matches the website
  expect(await scan()).toEqual([]);
  await page.getByRole("radio", { name: "Light", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  expect(await scan()).toEqual([]); // both themes meet WCAG AA

  await page.reload();
  await expect(page.getByRole("radio", { name: "Large", exact: true })).toHaveAttribute("aria-checked", "true");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.goto("/visits");
  await expect(page.getByRole("button", { name: "हिंदी" })).toHaveAttribute("aria-pressed", "true");

  await signIn(page, "Reception");
  await page.goto("/settings");
  await expect(page.getByRole("heading", { name: "Prescriptions" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Appearance" })).toBeVisible();
});
