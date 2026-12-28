import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./fixtures";

test("patient home shows the details a doctor will see, and the doctor sees them in the consultation", async ({ context }) => {
  const [patient, reception, doctor] = [await context.newPage(), await context.newPage(), await context.newPage()];
  await patient.goto("/profile");
  const year = new Date().getFullYear() - 30;
  await patient.getByLabel("Date of birth").fill(`${year}-01-01`);
  await patient.getByLabel("Blood group").selectOption("B+");
  await patient.getByRole("button", { name: "Save profile" }).click();
  await expect(patient.getByText(/^✔ Saved at/)).toBeVisible();

  await patient.goto("/");
  await expect(patient.getByRole("heading", { name: /^Hello,/ })).toBeVisible();
  await expect(patient.getByText("Not given").first()).toBeVisible(); // phone, allergies... still empty
  await expect(patient.getByText("30 years")).toBeVisible();
  await expect(patient.getByText("B+", { exact: true })).toBeVisible();
  await patient.emulateMedia({ reducedMotion: "reduce" });
  const { violations } = await new AxeBuilder({ page: patient }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);

  await Promise.all([reception.goto("/reception"), doctor.goto("/doctor")]);
  await reception.getByLabel(/demo patient/).check();
  await expect(reception.getByText("30 years · Blood group B+")).toBeVisible(); // reception sees them while issuing
  await reception.getByLabel("Reason").fill("Cough");
  await reception.getByRole("button", { name: "Issue token" }).click();
  await patient.reload();
  await expect(patient.getByText("Called, please come in").or(patient.getByText("Waiting", { exact: true })).first()).toBeVisible();
  await expect(doctor.getByText("30 y · Blood B+").first()).toBeVisible(); // and in the doctor's queue
  await doctor.getByRole("button", { name: "Call next patient" }).click();
  await doctor.getByRole("button", { name: "Start consultation" }).click();
  await doctor.waitForURL(/\/doctor\/visit\//);
  await expect(doctor.getByRole("heading", { name: "Patient details" })).toBeVisible();
  await expect(doctor.getByText("30 years")).toBeVisible();
  await expect(doctor.getByText("B+", { exact: true })).toBeVisible();
});
