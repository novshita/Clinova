import { expect, test, type BrowserContext } from "@playwright/test";

/** Reception fully books Dr. Asha Rao's next working day, the patient joins that day's waitlist,
 *  then reception cancels the earliest appointment, which sends the patient an offer. */
async function offerScenario(context: BrowserContext) {
  const reception = await context.newPage();
  const patient = await context.newPage();
  await Promise.all([reception.goto("/reception/schedule"), patient.goto("/waitlist")]);

  await reception.getByRole("button", { name: /Fully book Dr. Asha Rao/ }).click();
  const date = (await reception.getByText(/^Filled \d{4}-\d{2}-\d{2}$/).innerText()).replace("Filled ", "");

  await patient.getByLabel("From", { exact: true }).fill(date);
  await patient.getByLabel("To", { exact: true }).fill(date);
  await patient.getByRole("button", { name: "Join waitlist" }).click();
  await expect(patient.getByText("● Waiting")).toBeVisible();

  const firstRow = reception.locator("ul > li").filter({ hasText: date }).first();
  const time = ((await firstRow.innerText()).match(/\d{4}-\d{2}-\d{2} (\d{2}:\d{2})/) ?? [])[1];
  await firstRow.getByRole("button", { name: /^Cancel/ }).click();
  return { reception, patient, date, time };
}

test("a cancelled slot is offered to the waitlist; accepting books it", async ({ context }) => {
  const { reception, patient, date, time } = await offerScenario(context);

  await expect(patient.getByRole("heading", { name: /A slot opened up/ })).toBeVisible();
  await expect(patient.getByRole("timer")).toContainText("Held for you: 9:");
  await expect(patient.getByText("A slot opened up", { exact: true })).toBeVisible(); // the toast
  await expect(patient.getByRole("link", { name: /Notifications/ })).toContainText("2"); // joined + offer

  await patient.getByRole("button", { name: "Accept and book" }).click();
  await expect(patient.getByRole("heading", { name: /A slot opened up/ })).toBeHidden();
  await expect(patient.getByText("✔ Booked")).toBeVisible();

  await patient.goto("/appointments");
  await expect(patient.getByText(`${date} at ${time}`)).toBeVisible();
  await patient.goto("/notifications");
  await expect(patient.getByText("Booking confirmed").first()).toBeVisible();
  await patient.getByRole("button", { name: "Mark all read" }).click();
  await expect(patient.getByRole("link", { name: /Notifications/ })).not.toContainText("2");

  await expect(reception.getByText(`${date} ${time}`).locator("..")).toContainText("Demo Patient");
  await expect(reception.getByText("✔ Booked")).toBeVisible();
});

test("declining an offer reopens the slot for everyone", async ({ context }) => {
  const { patient, date, time } = await offerScenario(context);
  await patient.getByRole("button", { name: "No thanks" }).click();
  await expect(patient.getByRole("heading", { name: /A slot opened up/ })).toBeHidden();
  await expect(patient.getByText("● Waiting")).toBeVisible(); // still on the list for other slots

  await patient.goto("/doctors/d1");
  const dayIndex = Math.round((new Date(`${date}T00:00`).getTime() - new Date().setHours(0, 0, 0, 0)) / 86_400_000);
  await patient.getByRole("group", { name: "Choose date" }).getByRole("button").nth(dayIndex).click();
  const slot = patient.getByRole("button", { name: new RegExp(`^${time}`) });
  await expect(slot).toBeEnabled();
});

test("joining a waitlist is refused while the doctor still has open slots", async ({ page }) => {
  await page.goto("/waitlist");
  await page.getByRole("button", { name: "Join waitlist" }).click();
  await expect(page.getByText(/still has open slots/)).toBeVisible();
});
