export type Role = "patient" | "reception" | "doctor";

export const HOME: Record<Role, string> = { patient: "/", reception: "/reception", doctor: "/doctor" };

// Public pages need no login: the sign-in page, the waiting-room TV, the prescription check page and the style guide.
const isPublic = (p: string) => p === "/login" || p === "/welcome" || p === "/display" || p === "/design" || p.startsWith("/rx/");
const under = (p: string, base: string) => p === base || p.startsWith(`${base}/`);
const PATIENT = ["/", "/book", "/doctors", "/appointments", "/track", "/visits", "/waitlist", "/notifications", "/emergency"];

/** Which screens a signed-in role may open. Everyone shares Profile and Settings. */
export function canOpen(role: Role, path: string): boolean {
  if (isPublic(path) || under(path, "/profile") || under(path, "/settings")) return true;
  if (role === "patient") return PATIENT.some((b) => (b === "/" ? path === "/" : under(path, b)));
  return under(path, role === "reception" ? "/reception" : "/doctor");
}

export const isPublicPath = isPublic;
