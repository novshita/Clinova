import { describe, expect, it } from "vitest";
import { dailyReport } from "./billing";
import { getSlots } from "./booking";
import { buildDemoData } from "./demo";
import { queueFor } from "./queue";
import { historyFor, latestIssued } from "./rx";
import { DEMO_PATIENT_ID } from "./seed";
import { addDays, localDate } from "./slots";
import { DataSchema } from "./types";

// a spread of moments: weekday noon, Sunday night, just after midnight, Saturday morning
const MOMENTS = [new Date(2027, 0, 6, 12, 0), new Date(2027, 0, 10, 23, 30), new Date(2027, 0, 5, 0, 20), new Date(2027, 0, 9, 9, 0)].map((x) => x.getTime());

describe.each(MOMENTS)("demo data at %d", (now) => {
  const d = buildDemoData(now);
  const today = localDate(now);

  it("matches the schema and keeps its invariants", () => {
    expect(DataSchema.safeParse(JSON.parse(JSON.stringify(d))).success).toBe(true);
    const slots = d.appointments.filter((a) => a.status === "CONFIRMED").map((a) => `${a.doctorId}|${a.slotStart}`);
    expect(new Set(slots).size).toBe(slots.length); // nobody double-booked
    const nums = d.tokens.map((t) => `${t.doctorId}|${t.date}|${t.number}`);
    expect(new Set(nums).size).toBe(nums.length); // token numbers unique
  });

  it("has enough history for real wait estimates", () => {
    for (const doc of d.doctors) expect(d.tokens.filter((t) => t.doctorId === doc.id && t.status === "COMPLETED").length).toBeGreaterThanOrEqual(6);
  });

  it("gives the demo patient history, a prescription, paid bills and upcoming bookings", () => {
    const h = historyFor(d, DEMO_PATIENT_ID);
    expect(h).toHaveLength(2);
    expect(h.every((x) => latestIssued(d, x.visit.id)?.status === "ISSUED")).toBe(true);
    expect(d.invoices.filter((i) => i.patientId === DEMO_PATIENT_ID && i.status === "PAID")).toHaveLength(2);
    expect(d.appointments.filter((a) => a.patientId === DEMO_PATIENT_ID && a.status === "CONFIRMED").length).toBeGreaterThanOrEqual(1);
    expect(d.notifications.filter((n) => n.userId === DEMO_PATIENT_ID).every((n) => n.read)).toBe(true);
  });

  it("has a live queue today: someone in the room, someone called, an emergency first, a doctor on break", () => {
    expect(d.tokens.some((t) => t.doctorId === "d1" && t.status === "IN_CONSULTATION")).toBe(true);
    expect(d.tokens.some((t) => t.doctorId === "d3" && t.status === "CALLED")).toBe(true);
    expect(queueFor(d, "d2", today, now).find((t) => t.status === "WAITING")!.type).toBe("EMERGENCY");
    expect(d.doctors.find((x) => x.id === "d5")!.status).toBe("BREAK");
    const r = dailyReport(d, today);
    expect(r.seen).toBeGreaterThanOrEqual(2);
    expect(r.outstanding).toBeGreaterThan(0);
  });

  it("books out a day for Dr. Meera Nair so the waitlist can be tried", () => {
    const full = [1, 2, 3, 4, 5, 6, 7].map((n) => addDays(today, n)).filter((day) => getSlots(d, "d3", day, now).length && !getSlots(d, "d3", day, now).some((s) => s.state === "open"));
    expect(full.length).toBeGreaterThanOrEqual(1);
  });
});
