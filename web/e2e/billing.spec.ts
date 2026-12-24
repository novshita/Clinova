import { expect, test } from "@playwright/test";

test("finishing a visit raises an invoice; reception collects it; patient and report follow", async ({ context }) => {
  const [reception, doctor, patient] = [await context.newPage(), await context.newPage(), await context.newPage()];
  await Promise.all([reception.goto("/reception"), doctor.goto("/doctor"), patient.goto("/visits")]);

  // a visit with Dr. Asha Rao (fee ₹500), finished without a prescription
  await reception.getByLabel(/demo patient/).check();
  await reception.getByRole("button", { name: "Issue token" }).click();
  await doctor.getByRole("button", { name: "Call next patient" }).click();
  await doctor.getByRole("button", { name: "Start consultation" }).click();
  await doctor.getByRole("button", { name: "Save and finish visit" }).click();
  await doctor.waitForURL(/\/doctor$/);

  // the patient sees an unpaid bill right away: ₹500 + 5% tax
  await expect(patient.getByText("Consultation: Dr. Asha Rao")).toBeVisible();
  await expect(patient.getByText("₹525")).toBeVisible();
  await expect(patient.getByText("Pay at the reception desk.")).toBeVisible();

  await reception.goto("/reception/billing");
  await expect(reception.getByText("Outstanding (1)")).toBeVisible();
  await reception.getByPlaceholder("Description").fill("Dressing");
  await reception.getByLabel("Qty").fill("2");
  await reception.getByLabel("Price (₹)").fill("100");
  await reception.getByRole("button", { name: "Add", exact: true }).click();
  await expect(reception.getByText("₹735").first()).toBeVisible(); // 700 + 5%

  const take = reception.getByRole("group", { name: "Take payment for Demo Patient" });

  // overpayment is refused
  await take.getByRole("button", { name: "Cash" }).click();
  await reception.getByLabel(/^Amount/).fill("9999");
  await reception.getByRole("button", { name: "Record cash payment" }).click();
  await expect(reception.getByText(/more than the balance of ₹735/)).toBeVisible();
  await reception.getByRole("button", { name: "Cancel" }).click();

  // declined card: recorded, invoice still unpaid
  await take.getByRole("button", { name: "Card" }).click();
  await reception.getByRole("button", { name: "Continue to card payment" }).click();
  await reception.getByRole("button", { name: "Simulate declined" }).click();
  await expect(reception.getByText(/Declined: ₹735 by card/)).toBeVisible();
  await expect(reception.getByText("Unpaid").first()).toBeVisible();

  // approved card: paid, and it moves to the Paid list
  await take.getByRole("button", { name: "Card" }).click();
  await reception.getByRole("button", { name: "Continue to card payment" }).click();
  await reception.getByRole("button", { name: "Simulate approved" }).click();
  await expect(reception.getByText("Paid (1)")).toBeVisible();
  await expect(reception.getByText("Outstanding (0)")).toBeVisible();

  // the patient's other tab updates without a reload
  await expect(patient.getByText("Paid", { exact: true })).toBeVisible();
  await expect(patient.getByText("Pay at the reception desk.")).toBeHidden();

  await reception.goto("/reception/report");
  await expect(reception.getByText("Collected", { exact: true }).first().locator("..")).toContainText("₹735");
  await expect(reception.getByText("Outstanding", { exact: true }).first().locator("..")).toContainText("₹0");
  await expect(reception.getByText("Patients seen", { exact: true }).locator("..")).toContainText("1");
  await expect(reception.getByText(/1 declined payment/)).toBeVisible();
});
