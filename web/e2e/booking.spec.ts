import { expect, test, type Page } from "@playwright/test";

// Picks the first of the next 7 days that has an open slot; returns its index so a second tab can pick the same day.
async function pickDayWithSlots(page: Page, from = 0) {
  const group = page.getByRole("group", { name: "Choose date" });
  await group.waitFor(); // appears once the store has loaded
  const days = group.getByRole("button");
  const open = page.locator("ul button:not([disabled])");
  for (let i = from; i < (await days.count()); i++) {
    await days.nth(i).click();
    await expect(open.first().or(page.getByText(/has no slots on this day/))).toBeVisible();
    if (await open.count()) return i;
  }
  throw new Error("no day with open slots");
}

test("a held slot follows the patient across tabs, becomes taken once confirmed, and is freed by cancelling", async ({ context }) => {
  const a = await context.newPage();
  const b = await context.newPage();
  await a.goto("/");
  await a.getByRole("link", { name: "View slots" }).first().click();
  await a.waitForURL(/\/doctors\/d1/);
  const day = await pickDayWithSlots(a);

  const slot = a.locator("ul button:not([disabled])").first();
  const time = (await slot.innerText()).trim();
  await slot.click();
  await expect(a.getByRole("timer")).toContainText("Held for");

  // second tab (same demo patient) sees the hold as theirs; different patients racing is covered by the unit test
  await b.goto("/doctors/d1");
  await pickDayWithSlots(b, day);
  await expect(b.getByRole("button", { name: new RegExp(`^${time}`) })).toHaveAttribute("aria-pressed", "true");

  await a.getByLabel(/Reason for visit/).fill("Cough for three days");
  await a.getByRole("button", { name: "Confirm booking" }).click();
  await a.waitForURL(/\/appointments/);
  await expect(a.getByText("Reason: Cough for three days")).toBeVisible();
  await expect(b.getByRole("button", { name: new RegExp(`^${time}`) })).toBeDisabled(); // confirmed: now plainly taken

  a.once("dialog", (d) => d.accept());
  await a.getByRole("button", { name: "Cancel" }).click();
  await expect(a.getByText("No upcoming appointments.")).toBeVisible();
  await expect(b.getByRole("button", { name: new RegExp(`^${time}`) })).toBeEnabled();
});

test("an incomplete pre-visit form is rejected", async ({ page }) => {
  await page.goto("/doctors/d1");
  await pickDayWithSlots(page);
  await page.locator("ul button:not([disabled])").first().click();
  await page.getByRole("button", { name: "Confirm booking" }).click();
  await expect(page.getByText("Describe the reason for your visit.")).toBeVisible();
});
