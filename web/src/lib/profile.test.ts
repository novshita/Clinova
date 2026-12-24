import { describe, expect, it } from "vitest";
import { ageFrom, getProfile, patientName, saveProfile, setLoginEmail } from "./profile";
import { seedData } from "./seed";

const NOW = Date.parse("2026-12-24T10:00");
const base = () => getProfile(seedData(), "patient", "d1");

describe("profiles", () => {
  it("falls back to role defaults and doctor card values", () => {
    const d = seedData();
    expect(getProfile(d, "patient", "d1").name).toBe("Demo Patient");
    expect(getProfile(d, "reception", "d1").name).toBe("Front Desk");
    expect(getProfile(d, "doctor", "d3")).toMatchObject({ name: "Dr. Meera Nair", languages: "English, Malayalam" });
  });

  it("saves a patient profile, and the new name reaches new records", () => {
    const d = seedData();
    const r = saveProfile(d, "patient", "d1", { ...base(), name: " Asha K ", phone: "+91 98765-43210", allergies: "Penicillin" }, NOW);
    if (!r.ok) throw new Error(r.message);
    expect(patientName(r.data)).toBe("Asha K");
    expect(getProfile(r.data, "patient", "d1")).toMatchObject({ phone: "9876543210", allergies: "Penicillin" });
  });

  it("rejects bad input", () => {
    const d = seedData();
    const fails = (p: object, role: "patient" | "doctor" = "patient") => {
      const r = saveProfile(d, role, "d1", { ...getProfile(d, role, "d1"), ...p }, NOW);
      return r.ok ? "ok" : r.message;
    };
    expect(fails({ name: "A" })).toMatch(/name/);
    expect(fails({ email: "nope" })).toMatch(/email/);
    expect(fails({ phone: "12345" })).toMatch(/10-digit phone/);
    expect(fails({ emergencyPhone: "12345" })).toMatch(/emergency/);
    expect(fails({ dob: "2027-01-01" })).toMatch(/future/);
    expect(fails({ languages: " , " }, "doctor")).toMatch(/language/);
  });

  it("a doctor's bio and languages update the public card; name stays fixed", () => {
    const d = seedData();
    const r = saveProfile(d, "doctor", "d1", { ...getProfile(d, "doctor", "d1"), name: "Hacker", bio: "New bio", languages: "English, Kannada" }, NOW);
    if (!r.ok) throw new Error(r.message);
    expect(r.data.doctors[0]).toMatchObject({ name: "Dr. Asha Rao", bio: "New bio", languages: ["English", "Kannada"] });
  });

  it("login stores the email without touching other fields", () => {
    const d = setLoginEmail(seedData(), "reception", "d1", " desk@clinic.test ");
    expect(getProfile(d, "reception", "d1")).toMatchObject({ email: "desk@clinic.test", name: "Front Desk" });
  });
});

describe("ageFrom", () => {
  const now = new Date("2026-06-15T10:00").getTime();
  it("counts whole years, not yet reached this year's birthday", () => {
    expect(ageFrom("1996-06-15", now)).toBe(30);
    expect(ageFrom("1996-06-16", now)).toBe(29);
    expect(ageFrom("", now)).toBeNull();
  });
});
