import { expect, test } from "@playwright/test";

test("reception, doctor and TV stay in sync; a doctor mid-patient cannot go on break", async ({ context }) => {
  const [reception, doctor, tv] = [await context.newPage(), await context.newPage(), await context.newPage()];
  await Promise.all([reception.goto("/reception"), doctor.goto("/doctor"), tv.goto("/display")]);

  await reception.getByRole("button", { name: "Add sample patients" }).click();
  await expect(doctor.getByText(/\d+ waiting\./)).toBeVisible();

  // spec target: state changes show on other screens within 1 second
  const t0 = Date.now();
  await doctor.getByRole("button", { name: "Call next patient" }).click();
  await expect(tv.getByText("please come in")).toBeVisible({ timeout: 1000 });
  expect(Date.now() - t0).toBeLessThan(1000);
  await expect(reception.getByText("called").first()).toBeVisible();

  await doctor.getByRole("button", { name: /Break/ }).click();
  await expect(doctor.getByText("Finish the current patient first.")).toBeVisible();

  await doctor.getByRole("button", { name: "Start consultation" }).click();
  await expect(tv.getByText("In consultation").first()).toBeVisible();

  // back to the queue without finishing is not possible: the doctor stays in consultation
  await doctor.goto("/doctor");
  await expect(doctor.getByText(/In consultation/).first()).toBeVisible();
});

test("a skipped patient lands on the recall list and can be recalled once", async ({ context }) => {
  const reception = await context.newPage();
  const doctor = await context.newPage();
  await Promise.all([reception.goto("/reception"), doctor.goto("/doctor")]);
  await reception.getByRole("button", { name: "Add sample patients" }).click();

  await doctor.getByRole("button", { name: "Call next patient" }).click();
  await doctor.getByRole("button", { name: /Skip/ }).click();
  await expect(doctor.getByText("Recall list")).toBeVisible();
  await doctor.getByRole("button", { name: "Recall" }).click();
  await expect(doctor.getByText("Recall list")).toBeHidden();
});

test("the patient tracker shows position and wait range for the demo patient", async ({ context }) => {
  const reception = await context.newPage();
  const patient = await context.newPage();
  await Promise.all([reception.goto("/reception"), patient.goto("/track")]);
  await reception.getByRole("button", { name: "Add sample patients" }).click();
  await reception.getByLabel(/demo patient/).check();
  await reception.getByRole("button", { name: "Issue token" }).click();
  await expect(patient.getByText(/ahead/)).toBeVisible();
  await expect(patient.getByText(/likely \d+ to \d+ min/)).toBeVisible();
});
