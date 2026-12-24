import { describe, expect, it } from "vitest";
import { canOpen } from "./roles";
import { findStaff, STAFF_PASSWORD } from "./staff";

describe("who can open what", () => {
  it("patients get patient screens only, plus the shared ones", () => {
    for (const p of ["/", "/doctors/d1", "/appointments", "/track", "/visits", "/waitlist", "/notifications", "/emergency", "/profile", "/settings"]) expect(canOpen("patient", p), p).toBe(true);
    for (const p of ["/reception", "/reception/billing", "/doctor", "/doctor/visit/x"]) expect(canOpen("patient", p), p).toBe(false);
  });
  it("reception and doctors stay in their own area", () => {
    expect(canOpen("reception", "/reception/report")).toBe(true);
    expect(canOpen("reception", "/")).toBe(false);
    expect(canOpen("reception", "/doctor")).toBe(false);
    expect(canOpen("doctor", "/doctor/visit/abc")).toBe(true);
    expect(canOpen("doctor", "/reception")).toBe(false);
    expect(canOpen("doctor", "/emergency")).toBe(false);
  });
  it("the TV, login and prescription check pages are public", () => {
    for (const r of ["patient", "reception", "doctor"] as const) for (const p of ["/login", "/display", "/rx/abc"]) expect(canOpen(r, p)).toBe(true);
  });
});

describe("staff login", () => {
  it("accepts a management email with the right password, ignoring case and spaces", () => {
    expect(findStaff(" Asha.Rao@clinova.example ", STAFF_PASSWORD)).toMatchObject({ role: "doctor", doctorId: "d1" });
    expect(findStaff("frontdesk@clinova.example", STAFF_PASSWORD)?.role).toBe("reception");
  });
  it("rejects unknown emails and wrong passwords", () => {
    expect(findStaff("someone@gmail.com", STAFF_PASSWORD)).toBeUndefined();
    expect(findStaff("asha.rao@clinova.example", "wrong")).toBeUndefined();
  });
});
