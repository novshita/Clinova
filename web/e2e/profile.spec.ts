import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function loginAs(page: Page, role: "Patient" | "Reception" | "Doctor", email: string) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/login");
  await page.getByRole("radio", { name: role }).click();
  await page.getByLabel("Email").fill(email);
  await page.locator("#pw").fill("demo");
  await page.getByRole("button", { name: "Login", exact: true }).click();
  await page.getByRole("link", { name: "Profile" }).filter({ visible: true }).first().click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}

test("patient profile: validates, saves, and feeds the booking form and reception", async ({ page }) => {
  await loginAs(page, "Patient", "asha@mail.test");
  await expect(page.getByLabel(/^Email/).filter({ visible: true })).toHaveValue("asha@mail.test"); // the login became the profile email

  await page.getByLabel("Phone", { exact: true }).fill("12345");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Enter a 10-digit phone number.")).toBeVisible();

  await page.getByLabel("Full name").fill("Asha Kapoor");
  await page.getByLabel("Phone", { exact: true }).fill("98765 43210");
  await page.getByLabel("Allergies").fill("Penicillin");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText(/^✔ Saved at/)).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Asha Kapoor");

  // allergies pre-fill the pre-visit form
  await page.goto("/");
  await page.getByRole("link", { name: "View slots" }).first().click();
  await expect(page.getByRole("link", { name: "All doctors" })).toBeVisible(); // the doctor page has replaced home
  const open = page.locator("ul button:not([disabled])").filter({ visible: true });
  const days = page.getByRole("group", { name: "Choose date" }).filter({ visible: true }).getByRole("button");
  const settled = open.first().or(page.getByText(/has no slots on this day/));
  for (let i = 0; i < 7; i++) {
    await days.nth(i).click();
    await expect(settled).toBeVisible();
    if (await open.count()) break; // today may be over, or a closed day
  }
  await open.first().click();
  await expect(page.getByLabel(/^Allergies/)).toHaveValue("Penicillin");

  // reception sees the new name for the demo patient
  await page.goto("/login");
  await page.getByRole("radio", { name: "Reception" }).click();
  await page.getByLabel("Email").fill("desk@clinic.test");
  await page.locator("#pw").fill("x");
  await page.getByRole("button", { name: "Login", exact: true }).click();
  await expect(page.getByLabel(/demo patient/)).toBeVisible();
  await page.getByLabel(/demo patient/).check();
  await expect(page.getByLabel("Patient name")).toHaveValue("Asha Kapoor");
});

test("doctor profile edits the public card; reception profile saves staff details", async ({ page }) => {
  await loginAs(page, "Doctor", "dr.rao@clinic.test");
  await expect(page.getByLabel("Name", { exact: true })).toHaveAttribute("readonly", "");
  await page.getByLabel(/^Languages/).fill("English, Kannada");
  await page.getByLabel("About").fill("Updated bio.");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText(/^✔ Saved at/)).toBeVisible();
  await page.getByRole("radio", { name: "Patient" }).click();
  await expect(page.getByText("Kannada", { exact: true }).filter({ visible: true }).first()).toBeVisible();

  await page.getByRole("radio", { name: "Reception" }).click();
  await page.goto("/profile");
  await page.getByLabel("Staff ID").fill("FD-07");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText(/^✔ Saved at/)).toBeVisible();
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/login/);
});

for (const role of ["Patient", "Reception", "Doctor"] as const) {
  test(`${role} profile has no accessibility violations`, async ({ page }) => {
    await loginAs(page, role, "a11y@clinic.test");
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  });
}
