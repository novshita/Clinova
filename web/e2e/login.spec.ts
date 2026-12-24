import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("the login page has no accessibility violations, for patients and for staff", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" }); // scan the settled page, not a mid-fade frame
  await page.goto("/login");
  const scan = async () => (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`);
  expect(await scan()).toEqual([]);
  await page.getByRole("button", { name: "Continue with Google" }).click();
  expect(await scan()).toEqual([]);
  await page.getByRole("radio", { name: "Clinic staff" }).click();
  await page.getByText("Demo staff accounts").click();
  expect(await scan()).toEqual([]);
});

test("there is no role switch, and pages need a login", async ({ page }) => {
  await page.goto("/reception");
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByText("Viewing as")).toHaveCount(0);
});

test("staff sign in with a management email; wrong details are refused", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("radio", { name: "Clinic staff" }).click();
  await page.getByRole("button", { name: "Show password" }).click();
  await expect(page.locator("#pw")).toHaveAttribute("type", "text");
  await page.getByLabel("Work email").fill("frontdesk@clinova.example");
  await page.locator("#pw").fill("wrong");
  await page.getByRole("button", { name: "Login", exact: true }).click();
  await expect(page.getByText("do not match")).toBeVisible();

  await page.locator("#pw").fill("Clinova@2026");
  await page.getByRole("button", { name: "Login", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Clinic board" })).toBeVisible();
  await page.goto("/doctor"); // a full reload keeps the login but reception may not open the doctor screen
  await expect(page).toHaveURL(/\/reception/);
});

test("a doctor lands on their own queue", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("radio", { name: "Clinic staff" }).click();
  await page.getByLabel("Work email").fill("imran.qureshi@clinova.example");
  await page.locator("#pw").fill("Clinova@2026");
  await page.getByRole("button", { name: "Login", exact: true }).click();
  await expect(page.getByText("Dr. Imran Qureshi").first()).toBeVisible();
});

test("patients sign in with a Google email (simulated) or as the demo patient", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Continue with Google" }).click();
  await page.getByLabel("Google email").fill("meera@gmail.com");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.getByRole("heading", { name: /^Hello,/ })).toBeVisible();

  await page.goto("/login");
  await page.getByRole("button", { name: "Continue as the demo patient" }).click();
  await expect(page.getByRole("heading", { name: "Hello, Demo" })).toBeVisible();
});
