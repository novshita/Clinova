import { test as base } from "@playwright/test";

export * from "@playwright/test";

// Every page opens already signed in, as the role the URL belongs to (patient-only, reception and doctor paths; shared paths keep the current one) (the role lives in sessionStorage,
// so each tab is its own login). /login is left alone so the login flow itself can be tested.
export const test = base.extend({
  context: async ({ context }, provide) => {
    await context.addInitScript(() => {
      const p = location.pathname;
      if (p.startsWith("/login")) return;
      const patientOnly = /^\/($|book|doctors|appointments|track|visits|waitlist|notifications)/.test(p);
      const role = p.startsWith("/reception") ? "reception" : p.startsWith("/doctor") && !p.startsWith("/doctors") ? "doctor" : patientOnly ? "patient" : null;
      if (role) {
        sessionStorage.setItem("clinova:role", role);
        sessionStorage.setItem("clinova:doctor", "d1");
      } else if (!sessionStorage.getItem("clinova:role") && p !== "/display" && !p.startsWith("/rx/")) {
        sessionStorage.setItem("clinova:role", "patient");
      }
    });
    await provide(context);
  },
});
