import AxeBuilder from "@axe-core/playwright";
import { chooseDate, dayOffset, signIn } from "./helpers";
import { expect, test, type Page } from "./fixtures";

async function loginAs(page: Page, role: "Patient" | "Reception" | "Doctor", email?: string) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await signIn(page, role, email);
  await page.getByRole("button", { name: /^Account menu/ }).click();
  await page.getByRole("link", { name: "Profile" }).click();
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
  await page.goto("/book");
  await page.getByRole("link", { name: "View slots" }).first().click();
  await expect(page.getByRole("link", { name: "All doctors" })).toBeVisible(); // the doctor page has replaced home
  const open = page.locator("ul button:not([disabled])").filter({ visible: true });
  const settled = open.first().or(page.getByText(/has no slots on this day/));
  for (let i = 0; i < 7; i++) {
    await chooseDate(page, dayOffset(i));
    await expect(settled).toBeVisible();
    if (await open.count()) break; // today may be over, or a closed day
  }
  await open.first().click();
  await expect(page.getByLabel(/^Allergies/)).toHaveValue("Penicillin");

  // reception sees the new name for the demo patient
  await signIn(page, "Reception");
  await expect(page.getByLabel(/demo patient/)).toBeVisible();
  await page.getByLabel(/demo patient/).check();
  await expect(page.getByLabel("Patient name")).toHaveValue("Asha Kapoor");
});

test("doctor profile edits the public card; reception profile saves staff details", async ({ page }) => {
  await loginAs(page, "Doctor", "asha.rao@clinova.example");
  await expect(page.getByLabel("Name", { exact: true })).toHaveAttribute("readonly", "");
  await page.getByLabel(/^Languages/).fill("English, Kannada");
  await page.getByLabel("About").fill("Updated bio.");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText(/^✔ Saved at/)).toBeVisible();
  await signIn(page, "Patient", "p@mail.test");
  await page.goto("/book");
  await expect(page.getByText("Kannada", { exact: true }).filter({ visible: true }).first()).toBeVisible();

  await signIn(page, "Reception");
  await page.goto("/profile");
  await page.getByLabel("Staff ID").fill("FD-07");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText(/^✔ Saved at/)).toBeVisible();
  await page.getByRole("button", { name: "Log out" }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/login/);
});

for (const role of ["Patient", "Reception", "Doctor"] as const) {
  test(`${role} profile has no accessibility violations`, async ({ page }) => {
    await loginAs(page, role, role === "Patient" ? "a11y@mail.test" : undefined);
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  });
}
