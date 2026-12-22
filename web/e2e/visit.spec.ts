import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";

test("consult, warning acknowledgement, issue, PDF, Hindi view, revise, finish", async ({ context }) => {
  const [reception, doctor, patient] = [await context.newPage(), await context.newPage(), await context.newPage()];
  await Promise.all([reception.goto("/reception"), doctor.goto("/doctor"), patient.goto("/visits")]);

  // demo patient with a penicillin allergy
  await reception.getByLabel(/demo patient/).check();
  await reception.getByLabel("Reason").fill("Sore throat");
  await reception.getByLabel("Allergies").fill("Penicillin");
  await reception.getByRole("button", { name: "Issue token" }).click();

  await doctor.getByRole("button", { name: "Call next patient" }).click();
  await doctor.getByRole("button", { name: "Start consultation" }).click();
  await doctor.waitForURL(/\/doctor\/visit\//);

  // amoxicillin + allergy: issuing is blocked until the warning is acknowledged
  await doctor.getByLabel("Search medicines").fill("amox");
  await doctor.getByRole("button", { name: "+ Amoxicillin" }).click();
  await doctor.getByLabel("Search medicines").fill("para");
  await doctor.getByRole("button", { name: "+ Paracetamol" }).click();
  const issue = doctor.getByRole("button", { name: /Issue prescription/ });
  await expect(issue).toBeDisabled();
  await expect(doctor.getByText(/allergy to "penicillin"/)).toBeVisible();
  await expect(doctor.getByText("Amoxicillin 250 mg: Take 1 capsule after food, morning, afternoon and night, for 5 days.")).toBeVisible();
  await expect(doctor.getByText("खाने के बाद 1 कैप्सूल, सुबह, दोपहर और रात, 5 दिन तक लें।")).toBeVisible();

  // an unissued draft blocks finishing the visit
  await doctor.getByRole("button", { name: "Save draft" }).click();
  await doctor.getByRole("button", { name: "Save and finish visit" }).click();
  await expect(doctor.getByText(/Issue the prescription/)).toBeVisible();

  await doctor.getByRole("checkbox", { name: /Allergy/ }).check();
  await doctor.getByLabel("Follow-up date").fill("2027-01-20");
  await expect(issue).toBeEnabled();
  await issue.click();
  await expect(doctor.getByText(/v1 issued/)).toBeVisible();

  const [download] = await Promise.all([doctor.waitForEvent("download"), doctor.getByRole("button", { name: "Download PDF" }).click()]);
  const pdf = readFileSync((await download.path())!);
  expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
  expect(pdf.includes("/Subtype /Image")).toBe(true); // the QR code

  // patient sees English, then Hindi, plus the follow-up date
  await expect(patient.getByText("Amoxicillin 250 mg: Take 1 capsule after food")).toBeVisible();
  await patient.getByRole("button", { name: "हिंदी" }).click();
  await expect(patient.getByText("खाने के बाद 1 कैप्सूल")).toBeVisible();
  await expect(patient.getByText(/Follow-up on/)).toContainText("2027-01-20");

  // revising keeps v1 on record but marks it superseded after v2 is issued
  const verify = await context.newPage();
  await verify.goto((await doctor.getByRole("link", { name: "Verification page" }).getAttribute("href"))!);
  await expect(verify.getByText(/Valid issued/)).toBeVisible();
  await doctor.getByRole("button", { name: "Revise (new version)" }).click();
  await expect(doctor.getByText(/v2 draft/)).toBeVisible();
  await doctor.getByRole("button", { name: "Remove" }).first().click(); // drop amoxicillin
  await doctor.getByRole("button", { name: "Issue prescription" }).click();
  await expect(doctor.getByText(/v2 issued/)).toBeVisible();
  await verify.reload();
  await expect(verify.getByText(/Superseded/)).toBeVisible();

  await doctor.getByRole("button", { name: "Save and finish visit" }).click();
  await doctor.waitForURL(/\/doctor$/);
  await expect(doctor.getByText("Nobody is waiting.")).toBeVisible();
});
