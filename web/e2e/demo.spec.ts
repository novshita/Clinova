import { expect, test } from "./fixtures";

test("demo data fills every screen, and reset clears it", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Load demo data" }).click();
  await page.waitForFunction(() => localStorage.getItem("clinova:data:v1")?.includes("Vikram Shah"));

  await page.goto("/reception");
  await expect(page.getByText("Vikram Shah")).toBeVisible();
  await expect(page.getByText("On break")).toBeVisible(); // Dr. Kavya Iyer
  await page.goto("/reception/billing");
  await expect(page.getByText("Meena Iyer").first()).toBeVisible(); // finished today, not yet billed
  await page.goto("/visits");
  await expect(page.getByText("Fever and body ache")).toBeVisible(); // the demo patient's history
  await page.goto("/display");
  await expect(page.getByText("please come in")).toBeVisible(); // Dr. Meera Nair has called someone

  await page.goto("/");
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Reset all data" }).click();
  await page.waitForFunction(() => !localStorage.getItem("clinova:data:v1")?.includes("Vikram Shah"));
  await page.goto("/visits");
  await expect(page.getByText("No visits yet", { exact: true })).toBeVisible();
});
