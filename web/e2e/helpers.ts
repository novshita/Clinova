import { expect, type Page } from "@playwright/test";

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** The date `offset` days from today, as YYYY-MM-DD. */
export const dayOffset = (offset: number) => iso(new Date(Date.now() + offset * 86_400_000));

/** Opens the date field's calendar, pages forward to the month, and picks the date. */
export async function chooseDate(page: Page, date: string) {
  const trigger = page.locator("#date-trigger").filter({ visible: true });
  await trigger.waitFor(); // appears once the store has loaded
  await trigger.click();
  const group = page.getByRole("group", { name: "Calendar" }).filter({ visible: true });
  const day = group.locator(`[data-date="${date}"]`);
  for (let i = 0; i < 4 && !(await day.count()); i++) await group.getByRole("button", { name: "Next month" }).click();
  await day.click();
  await expect(group).toBeHidden(); // choosing a day closes the calendar
}

const PASSWORD = "Clinova@2026"; // the demo staff password, see src/lib/staff.ts
const DEFAULT_EMAIL = { Patient: "", Reception: "frontdesk@clinova.example", Doctor: "asha.rao@clinova.example" };

/** Logs in through the login page. Patients use a (simulated) Google email, or the demo patient when none is given. */
export async function signIn(page: Page, role: "Patient" | "Reception" | "Doctor", email = DEFAULT_EMAIL[role]) {
  await page.goto("/login");
  if (role === "Patient") {
    if (email) {
      await page.getByRole("button", { name: "Continue with Google" }).click();
      await page.getByLabel("Google email").fill(email);
      await page.getByRole("button", { name: "Continue", exact: true }).click();
    } else await page.getByRole("button", { name: "Continue as the demo patient" }).click();
  } else {
    await page.getByRole("radio", { name: "Clinic staff" }).click();
    await page.getByLabel("Work email").fill(email);
    await page.locator("#pw").fill(PASSWORD);
    await page.getByRole("button", { name: "Login", exact: true }).click();
  }
}
