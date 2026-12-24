import { describe, expect, it } from "vitest";
import { cancelAppointment, confirmLock, getSlots, LOCK_MS, lockSlot, rescheduleAppointment } from "./booking";
import { seedData } from "./seed";
import type { PreVisit } from "./types";

const NOW = new Date(2027, 0, 4, 8, 0).getTime(); // Monday 08:00
const SLOT = "2027-01-04T09:00";
const pv: PreVisit = { symptoms: "cough", allergies: "", medicines: "" };

describe("slots", () => {
  it("generates Monday slots for d1 and marks past ones", () => {
    const s = getSlots(seedData(), "d1", "2027-01-04", NOW + 3 * 3600_000); // 11:00
    expect(s[0]).toMatchObject({ start: "2027-01-04T09:00", state: "past" });
    expect(s.some((x) => x.state === "open")).toBe(true);
  });
  it("has no slots on Sunday", () => {
    expect(getSlots(seedData(), "d1", "2027-01-03", NOW)).toEqual([]);
  });
});

describe("booking", () => {
  it("50 patients race for one slot: exactly one wins", () => {
    let data = seedData();
    let wins = 0;
    for (let n = 0; n < 50; n++) {
      const r = lockSlot(data, { doctorId: "d1", slotStart: SLOT, patientId: `p${n}` }, NOW);
      if (r.ok) {
        wins++;
        data = r.data;
      } else expect(r.code).toBe("SLOT_TAKEN");
    }
    expect(wins).toBe(1);
  });

  it("lock -> confirm makes a CONFIRMED appointment that blocks the slot", () => {
    const l = lockSlot(seedData(), { doctorId: "d1", slotStart: SLOT, patientId: "a" }, NOW);
    if (!l.ok) throw new Error("lock failed");
    const c = confirmLock(l.data, { appointmentId: l.appointment.id, patientId: "a", preVisit: pv }, NOW + 1000);
    expect(c.ok && c.appointment.status).toBe("CONFIRMED");
    if (!c.ok) return;
    const again = lockSlot(c.data, { doctorId: "d1", slotStart: SLOT, patientId: "b" }, NOW + 2000);
    expect(again.ok).toBe(false);
  });

  it("an expired lock frees the slot and cannot be confirmed", () => {
    const l = lockSlot(seedData(), { doctorId: "d1", slotStart: SLOT, patientId: "a" }, NOW);
    if (!l.ok) throw new Error();
    const later = NOW + LOCK_MS + 1;
    const c = confirmLock(l.data, { appointmentId: l.appointment.id, patientId: "a", preVisit: pv }, later);
    expect(!c.ok && c.code).toBe("LOCK_EXPIRED");
    expect(lockSlot(l.data, { doctorId: "d1", slotStart: SLOT, patientId: "b" }, later).ok).toBe(true);
  });

  it("a patient holds one lock at a time", () => {
    const a = lockSlot(seedData(), { doctorId: "d1", slotStart: SLOT, patientId: "a" }, NOW);
    if (!a.ok) throw new Error();
    const b = lockSlot(a.data, { doctorId: "d1", slotStart: "2027-01-04T09:12", patientId: "a" }, NOW);
    if (!b.ok) throw new Error();
    expect(b.data.appointments.filter((x) => x.status === "LOCKED")).toHaveLength(1);
    expect(lockSlot(b.data, { doctorId: "d1", slotStart: SLOT, patientId: "z" }, NOW).ok).toBe(true);
  });

  it("cancel frees the slot; only the owner can cancel", () => {
    const l = lockSlot(seedData(), { doctorId: "d1", slotStart: SLOT, patientId: "a" }, NOW);
    if (!l.ok) throw new Error();
    const c = confirmLock(l.data, { appointmentId: l.appointment.id, patientId: "a", preVisit: pv }, NOW);
    if (!c.ok) throw new Error();
    expect(cancelAppointment(c.data, { id: l.appointment.id, patientId: "evil" }, NOW).ok).toBe(false);
    const x = cancelAppointment(c.data, { id: l.appointment.id, patientId: "a" }, NOW);
    if (!x.ok) throw new Error();
    expect(lockSlot(x.data, { doctorId: "d1", slotStart: SLOT, patientId: "b" }, NOW).ok).toBe(true);
  });

  it("reschedule moves the booking and frees the old slot", () => {
    const l = lockSlot(seedData(), { doctorId: "d1", slotStart: SLOT, patientId: "a" }, NOW);
    if (!l.ok) throw new Error();
    const c = confirmLock(l.data, { appointmentId: l.appointment.id, patientId: "a", preVisit: pv }, NOW);
    if (!c.ok) throw new Error();
    const r = rescheduleAppointment(c.data, { id: l.appointment.id, patientId: "a", slotStart: "2027-01-04T09:24" }, NOW);
    if (!r.ok) throw new Error();
    expect(r.appointment.slotStart).toBe("2027-01-04T09:24");
    expect(lockSlot(r.data, { doctorId: "d1", slotStart: SLOT, patientId: "b" }, NOW).ok).toBe(true);
  });
});
