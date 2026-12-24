import type { Result } from "./booking";
import { DEMO_PATIENT_ID, DEMO_PATIENT_NAME } from "./seed";
import type { Data, Profile } from "./types";

export type ProfileRole = "patient" | "reception" | "doctor";

const EMPTY: Profile = { name: "", email: "", phone: "", dob: "", gender: "", bloodGroup: "", allergies: "", emergencyName: "", emergencyPhone: "", staffId: "", registrationNo: "", bio: "", languages: "" };

/** Which stored profile a role acts as: the demo patient, the front desk, or the chosen doctor. */
export const profileId = (role: ProfileRole, doctorId: string) => (role === "patient" ? DEMO_PATIENT_ID : role === "reception" ? "reception" : doctorId);

/** The patient's display name everywhere a new record is made. */
export const patientName = (d: Data) => d.profiles[DEMO_PATIENT_ID]?.name || DEMO_PATIENT_NAME;

export function getProfile(d: Data, role: ProfileRole, doctorId: string): Profile {
  const doc = role === "doctor" ? d.doctors.find((x) => x.id === doctorId) : undefined;
  const base: Partial<Profile> =
    role === "patient" ? { name: DEMO_PATIENT_NAME }
    : role === "reception" ? { name: "Front Desk" }
    : { name: doc?.name ?? "", bio: doc?.bio ?? "", languages: doc?.languages.join(", ") ?? "" };
  return { ...EMPTY, ...base, ...d.profiles[profileId(role, doctorId)] };
}

/** Whole years since the date of birth, or null when it is not on file. */
export function ageFrom(dob: string, now: number): number | null {
  const b = new Date(`${dob}T00:00`);
  if (!dob || isNaN(b.getTime())) return null;
  const n = new Date(now);
  return n.getFullYear() - b.getFullYear() - (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate()) ? 1 : 0);
}

const bad = (message: string) => ({ ok: false as const, code: "INVALID" as const, message });
const digits = (s: string) => s.replace(/[\s\-()]/g, "").replace(/^\+91/, "");

/** Validates and stores a profile. A doctor's bio and languages also update the public doctor card. */
export function saveProfile(d: Data, role: ProfileRole, doctorId: string, p: Profile, now: number): Result {
  const name = p.name.trim();
  if (role !== "doctor" && name.length < 2) return bad("Enter your name.");
  if (p.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email.trim())) return bad("Enter a valid email address.");
  for (const [label, v] of [["phone number", p.phone], ["emergency contact number", p.emergencyPhone]] as const)
    if (v.trim() && !/^\d{10}$/.test(digits(v))) return bad(`Enter a 10-digit ${label}.`);
  if (p.dob && new Date(`${p.dob}T00:00`).getTime() > now) return bad("Date of birth cannot be in the future.");
  const languages = p.languages.split(",").map((l) => l.trim()).filter(Boolean);
  if (role === "doctor" && languages.length === 0) return bad("List at least one language.");

  const clean: Profile = { ...p, name: role === "doctor" ? getProfile(d, role, doctorId).name : name, email: p.email.trim(), phone: digits(p.phone), emergencyPhone: digits(p.emergencyPhone) };
  const doctors = role === "doctor" ? d.doctors.map((x) => (x.id === doctorId ? { ...x, bio: p.bio.trim(), languages } : x)) : d.doctors;
  return { ok: true, data: { ...d, doctors, profiles: { ...d.profiles, [profileId(role, doctorId)]: clean } } };
}

/** Records the email someone logged in with on that role's profile. */
export function setLoginEmail(d: Data, role: ProfileRole, doctorId: string, email: string): Data {
  const id = profileId(role, doctorId);
  return { ...d, profiles: { ...d.profiles, [id]: { ...getProfile(d, role, doctorId), email: email.trim() } } };
}
