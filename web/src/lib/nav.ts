import type { Role } from "./roles";

/** The main navigation for each role: shown in the left sidebar on large screens and folded into Menu on small ones. */
export const NAV: Record<Role, [href: string, label: string][]> = {
  patient: [["/", "Home"], ["/book", "Book an appointment"], ["/appointments", "My appointments"], ["/track", "Live tracker"], ["/visits", "My visits"], ["/waitlist", "Waitlist"], ["/notifications", "Notifications"]],
  reception: [["/reception", "Clinic board"], ["/reception/schedule", "Appointments & waitlist"], ["/reception/billing", "Billing"], ["/reception/report", "Daily report"]],
  doctor: [["/doctor", "My queue"]],
};

/** Screens that take the whole window: no header, sidebar or footer. */
export const isFullScreen = (path: string, signedIn: boolean) => path === "/display" || path === "/login" || path === "/welcome" || (path === "/" && !signedIn);
