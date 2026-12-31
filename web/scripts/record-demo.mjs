// Records the demo script (docs/DEMO.md) as a video, driving one browser tab.
//   1. start the app:   npm run build && npm run start -- -p 3100   (or npm run dev)
//   2. record:          npm run demo:record            (BASE_URL=http://localhost:3000 to change the address)
// The video is saved under demo-video/ (not committed).
import { chromium } from "@playwright/test";

const BASE = process.env.BASE_URL ?? "http://localhost:3100";
const PAUSE = Number(process.env.PAUSE ?? 1400); // ms to linger so a viewer can read each screen

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, recordVideo: { dir: "demo-video", size: { width: 1280, height: 720 } } });
const page = await context.newPage();
const pause = (ms = PAUSE) => page.waitForTimeout(ms);
const step = async (title) => { console.log("•", title); await pause(); };
const STAFF = { reception: "frontdesk@clinova.example", doctor: "meera.nair@clinova.example" }; // demo accounts, see src/lib/staff.ts
let patientSeen = false;
const role = async (name) => {
  await page.goto(`${BASE}/login`);
  if (name === "patient" && !patientSeen) {
    patientSeen = true; // "Continue as the demo patient" reloads the demo data, so only use it once
    await page.getByRole("button", { name: "Continue as the demo patient" }).click();
  } else if (name === "patient") {
    await page.getByRole("button", { name: "Continue with Google" }).click();
    await page.getByLabel("Google email").fill("demo.patient@gmail.com");
    await page.getByRole("button", { name: "Continue", exact: true }).click();
  } else {
    await page.getByRole("radio", { name: "Clinic staff" }).click();
    await page.getByLabel("Work email").fill(STAFF[name]);
    await page.locator("#pw").fill("Clinova@2026");
    await page.getByRole("button", { name: "Login", exact: true }).click();
  }
  await pause(600);
};
// Next keeps the previous page mounted but hidden, so always target the visible element
const visible = (locator) => locator.filter({ visible: true });
const click = async (name, opts = {}) => { await visible(page.getByRole("button", { name, ...opts })).click(); await pause(600); };

await role("patient");
await page.getByRole("button", { name: "Load demo data" }).click();
await page.waitForFunction(() => localStorage.getItem("clinova:data:v1")?.includes("Vikram Shah"));

await step("Patient: home dashboard");
await page.getByRole("link", { name: "Book an appointment" }).first().click();
await step("Patient: find a doctor");
await page.getByRole("link", { name: "View slots" }).first().click();
await pause();
// late in the day there may be no slot left: page the calendar to the first day that has one
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
for (let i = 0; i < 14 && !(await page.locator("ul button:not([disabled])").count()); i++) {
  await visible(page.locator("#date-trigger")).click();
  const group = visible(page.getByRole("group", { name: "Calendar" }));
  const day = group.locator(`[data-date="${iso(new Date(Date.now() + (i + 1) * 86_400_000))}"]`);
  for (let n = 0; n < 2 && !(await day.count()); n++) await group.getByRole("button", { name: "Next month" }).click();
  await day.click();
  await pause(500);
}
await page.locator("ul button:not([disabled])").first().click();
await page.getByLabel(/Reason for visit/).fill("Cough for three days");
await pause();
await click("Confirm booking");
await step("Patient: appointment booked");

await role("reception");
await step("Reception: live clinic board");
await page.locator("form select").first().selectOption("d3");
await page.getByLabel(/demo patient/).check();
await page.getByLabel("Reason").fill("Sore throat");
await page.getByLabel("Allergies").fill("Penicillin");
await click("Issue token");
await step("Reception: walk-in token issued");

await role("patient");
await page.getByRole("link", { name: "Live tracker", exact: true }).click();
await step("Patient: live tracker with wait range");

await role("doctor"); // Dr. Meera Nair, d3
await step("Doctor: Dr. Meera Nair's queue");
await click("Start consultation");
await click("Save and finish visit");
await step("Doctor: first patient finished");
await click("Call next patient");
await step("Doctor: demo patient called");
await click("Start consultation");
await visible(page.getByLabel("Search medicines")).fill("amox");
await click("+ Amoxicillin");
await visible(page.getByLabel("Search medicines")).fill("cetir");
await click("+ Cetirizine");
await step("Doctor: allergy warning blocks issuing until acknowledged");
await visible(page.getByRole("checkbox", { name: /Allergy/ })).check();
await pause();
await click("Issue prescription");
await step("Doctor: prescription issued (locked, versioned)");
await click("Save and finish visit");

await role("patient");
await page.getByRole("link", { name: "My visits", exact: true }).click();
await step("Patient: prescription in plain language");
await click("हिंदी");
await step("Patient: Hindi version and unpaid bill");

await role("reception");
await page.getByRole("link", { name: "Billing", exact: true }).click();
await step("Reception: invoice raised automatically");
const take = page.getByRole("group", { name: /Take payment for Demo Patient/ });
await take.getByRole("button", { name: "Card" }).click();
await click("Continue to card payment");
await click("Simulate declined");
await step("Reception: declined card is recorded, invoice still unpaid");
await take.getByRole("button", { name: "Card" }).click();
await click("Continue to card payment");
await click("Simulate approved");
await step("Reception: paid");
await page.getByRole("link", { name: "Daily report", exact: true }).click();
await step("Reception: daily report");

await context.close(); // flushes the video
console.log("Video saved in demo-video/");
await browser.close();
