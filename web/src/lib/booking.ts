import { notify } from "./notifications";
import { generateSlots, localSlot, type RawSlot } from "./slots";
import type { Appointment, Data, PreVisit } from "./types";

export const LOCK_MS = 2 * 60 * 1000;

export type Result<T = object> =
  | ({ ok: true; data: Data } & T)
  | { ok: false; code: "SLOT_TAKEN" | "INVALID_SLOT" | "LOCK_EXPIRED" | "NOT_FOUND" | "FORBIDDEN" | "BUSY" | "EMPTY" | "BAD_STATE" | "INVALID"; message: string };

const fail = (code: Extract<Result, { ok: false }>["code"], message: string) => ({ ok: false as const, code, message });

// Expired locks are dropped on every operation, so they never block a slot.
const prune = (d: Data, now: number): Data => ({
  ...d,
  appointments: d.appointments.filter((a) => !(a.status === "LOCKED" && (a.lockExpiresAt ?? 0) <= now)),
});

const holds = (a: Appointment) => a.status === "CONFIRMED" || a.status === "LOCKED";

export type SlotState = "open" | "taken" | "past";
export type Slot = RawSlot & { state: SlotState; lockedBy?: string };

export function getSlots(d: Data, doctorId: string, date: string, now: number): Slot[] {
  const live = prune(d, now).appointments.filter((a) => a.doctorId === doctorId && holds(a));
  const nowSlot = localSlot(now);
  // a slot offered to a waitlisted patient is reserved for them until the offer is answered or expires
  const offered = (start: string) => d.offers.some((o) => o.doctorId === doctorId && o.slotStart === start && o.status === "OFFERED" && o.expiresAt > now);
  return generateSlots(d.schedules.filter((s) => s.doctorId === doctorId), date).map((s) => {
    const held = live.find((a) => a.slotStart === s.start);
    const state: SlotState = s.start <= nowSlot ? "past" : held || offered(s.start) ? "taken" : "open";
    return { ...s, state, lockedBy: held?.patientId };
  });
}

function findOpen(d: Data, doctorId: string, slotStart: string, now: number) {
  const date = slotStart.slice(0, 10);
  return getSlots(d, doctorId, date, now).find((s) => s.start === slotStart);
}

const doctorName = (d: Data, id: string) => d.doctors.find((x) => x.id === id)?.name ?? "your doctor";
const when = (a: Pick<Appointment, "slotStart">) => `${a.slotStart.slice(0, 10)} at ${a.slotStart.slice(11)}`;

export function lockSlot(
  d0: Data,
  i: { doctorId: string; slotStart: string; patientId: string },
  now: number,
): Result<{ appointment: Appointment }> {
  // one active lock per patient: picking a new slot releases the old one
  const d = prune(
    { ...d0, appointments: d0.appointments.filter((a) => !(a.status === "LOCKED" && a.patientId === i.patientId)) },
    now,
  );
  const slot = findOpen(d, i.doctorId, i.slotStart, now);
  if (!slot || slot.state === "past") return fail("INVALID_SLOT", "That slot is not available.");
  if (slot.state === "taken") return fail("SLOT_TAKEN", "Someone just took that slot.");
  const appointment: Appointment = {
    id: crypto.randomUUID(),
    patientId: i.patientId,
    doctorId: i.doctorId,
    slotStart: slot.start,
    slotEnd: slot.end,
    status: "LOCKED",
    lockExpiresAt: now + LOCK_MS,
    createdAt: now,
  };
  return { ok: true, data: { ...d, appointments: [...d.appointments, appointment] }, appointment };
}

export function confirmLock(
  d0: Data,
  i: { appointmentId: string; patientId: string; preVisit: PreVisit },
  now: number,
): Result<{ appointment: Appointment }> {
  const lock = d0.appointments.find((a) => a.id === i.appointmentId);
  if (!lock) return fail("NOT_FOUND", "Booking not found.");
  if (lock.patientId !== i.patientId) return fail("FORBIDDEN", "Not your booking.");
  if (lock.status !== "LOCKED" || (lock.lockExpiresAt ?? 0) <= now) return fail("LOCK_EXPIRED", "Your hold on this slot expired.");
  // final guard, same role as the DB unique (doctor, slot) constraint
  if (d0.appointments.some((a) => a.id !== lock.id && a.status === "CONFIRMED" && a.doctorId === lock.doctorId && a.slotStart === lock.slotStart))
    return fail("SLOT_TAKEN", "Someone just took that slot.");
  const appointment: Appointment = { ...lock, status: "CONFIRMED", lockExpiresAt: undefined, preVisit: i.preVisit };
  const data = notify(
    prune({ ...d0, appointments: d0.appointments.map((a) => (a.id === lock.id ? appointment : a)) }, now),
    { userId: appointment.patientId, template: "BOOKING_CONFIRMED", title: "Booking confirmed", body: `${doctorName(d0, appointment.doctorId)}, ${when(appointment)}.`, link: "/appointments" },
    now,
  );
  return { ok: true, data, appointment };
}

/** Cancels a booking. Omit `patientId` for a staff cancellation (reception may cancel any appointment). */
export function cancelAppointment(d: Data, i: { id: string; patientId?: string }, now: number): Result {
  const a = d.appointments.find((x) => x.id === i.id);
  if (!a) return fail("NOT_FOUND", "Booking not found.");
  if (i.patientId && a.patientId !== i.patientId) return fail("FORBIDDEN", "Not your booking.");
  const cancelled = { ...d, appointments: d.appointments.map((x) => (x.id === i.id ? { ...x, status: "CANCELLED" as const } : x)) };
  const by = i.patientId ? "You cancelled" : "The clinic cancelled";
  return {
    ok: true,
    data: notify(cancelled, { userId: a.patientId, template: "BOOKING_CANCELLED", title: "Appointment cancelled", body: `${by} your visit with ${doctorName(d, a.doctorId)}, ${when(a)}.`, link: "/appointments" }, now),
  };
}

export function rescheduleAppointment(
  d0: Data,
  i: { id: string; patientId: string; slotStart: string },
  now: number,
): Result<{ appointment: Appointment }> {
  const d = prune(d0, now);
  const a = d.appointments.find((x) => x.id === i.id);
  if (!a || a.status !== "CONFIRMED") return fail("NOT_FOUND", "Booking not found.");
  if (a.patientId !== i.patientId) return fail("FORBIDDEN", "Not your booking.");
  const slot = findOpen(d, a.doctorId, i.slotStart, now);
  if (!slot || slot.state === "past") return fail("INVALID_SLOT", "That slot is not available.");
  if (slot.state === "taken") return fail("SLOT_TAKEN", "Someone just took that slot.");
  const appointment = { ...a, slotStart: slot.start, slotEnd: slot.end };
  const data = notify(
    { ...d, appointments: d.appointments.map((x) => (x.id === a.id ? appointment : x)) },
    { userId: a.patientId, template: "BOOKING_MOVED", title: "Appointment moved", body: `${doctorName(d, a.doctorId)}, now ${when(appointment)}.`, link: "/appointments" },
    now,
  );
  return { ok: true, data, appointment };
}
