import { cancelAppointment, getSlots, rescheduleAppointment, type Result } from "./booking";
import { notify } from "./notifications";
import { SAMPLE_PATIENTS } from "./seed";
import { addDays, generateSlots, localDate } from "./slots";
import type { Appointment, Data, WaitlistEntry, WaitlistOffer } from "./types";

export const OFFER_MS = 10 * 60_000; // how long a waitlisted patient has to answer an offer
const MAX_RANGE_DAYS = 14;

const fail = (code: Extract<Result, { ok: false }>["code"], message: string) => ({ ok: false as const, code, message });
const doctorName = (d: Data, id: string) => d.doctors.find((x) => x.id === id)?.name ?? "your doctor";
const when = (slotStart: string) => `${slotStart.slice(0, 10)} at ${slotStart.slice(11)}`;
const active = (e: WaitlistEntry) => e.status === "WAITING" || e.status === "OFFERED";

export function joinWaitlist(
  d: Data,
  i: { patientId: string; patientName: string; doctorId: string; from: string; to: string },
  now: number,
): Result<{ entry: WaitlistEntry }> {
  if (!d.doctors.some((x) => x.id === i.doctorId)) return fail("NOT_FOUND", "Doctor not found.");
  if (i.from < localDate(now) || i.to < i.from || i.to > addDays(i.from, MAX_RANGE_DAYS - 1))
    return fail("BAD_STATE", `Pick dates from today onward, at most ${MAX_RANGE_DAYS} days apart.`);
  if (d.waitlist.some((e) => active(e) && e.patientId === i.patientId && e.doctorId === i.doctorId && e.from <= i.to && i.from <= e.to))
    return fail("BAD_STATE", "You are already on this doctor's waitlist for those dates.");
  for (let day = i.from; day <= i.to; day = addDays(day, 1))
    if (getSlots(d, i.doctorId, day, now).some((s) => s.state === "open"))
      return fail("BAD_STATE", `${doctorName(d, i.doctorId)} still has open slots on ${day}. Book one directly.`);
  const entry: WaitlistEntry = { id: crypto.randomUUID(), ...i, status: "WAITING", createdAt: now };
  const next = notify({ ...d, waitlist: [...d.waitlist, entry] }, {
    userId: i.patientId, template: "WAITLIST_JOINED", title: "You are on the waitlist",
    body: `${doctorName(d, i.doctorId)}, ${i.from === i.to ? i.from : `${i.from} to ${i.to}`}. We will tell you if a slot opens.`, link: "/waitlist",
  }, now);
  return { ok: true, data: next, entry };
}

/**
 * A slot has just become free: offer it to the first waiting patient whose dates fit and who has not
 * already been offered this slot. The slot is reserved for them (see getSlots) for OFFER_MS.
 */
export function releaseSlot(d: Data, doctorId: string, slotStart: string, now: number): Data {
  const date = slotStart.slice(0, 10);
  const slot = getSlots(d, doctorId, date, now).find((s) => s.start === slotStart);
  if (!slot || slot.state !== "open") return d;
  const tried = new Set(d.offers.filter((o) => o.doctorId === doctorId && o.slotStart === slotStart).map((o) => o.entryId));
  const entry = d.waitlist
    .filter((e) => e.status === "WAITING" && e.doctorId === doctorId && e.from <= date && date <= e.to && !tried.has(e.id))
    .sort((a, b) => a.createdAt - b.createdAt)[0];
  if (!entry) return d;
  const offer: WaitlistOffer = {
    id: crypto.randomUUID(), entryId: entry.id, patientId: entry.patientId, doctorId, slotStart, slotEnd: slot.end,
    expiresAt: now + OFFER_MS, status: "OFFERED", createdAt: now,
  };
  return notify(
    { ...d, offers: [...d.offers, offer], waitlist: d.waitlist.map((e) => (e.id === entry.id ? { ...e, status: "OFFERED" as const } : e)) },
    { userId: entry.patientId, template: "WAITLIST_OFFER", title: "A slot opened up", body: `${doctorName(d, doctorId)}, ${when(slotStart)}. Accept within ${OFFER_MS / 60_000} minutes.`, link: "/waitlist", key: `offer:${offer.id}` },
    now,
  );
}

export function acceptOffer(d: Data, offerId: string, patientId: string, now: number): Result<{ appointment: Appointment }> {
  const offer = d.offers.find((o) => o.id === offerId);
  if (!offer) return fail("NOT_FOUND", "Offer not found.");
  if (offer.patientId !== patientId) return fail("FORBIDDEN", "This offer is not yours.");
  if (offer.status !== "OFFERED") return fail("BAD_STATE", "This offer is no longer open.");
  if (offer.expiresAt <= now) return fail("LOCK_EXPIRED", "This offer has expired.");
  // final guard, like the unique (doctor, slot) constraint
  if (d.appointments.some((a) => a.doctorId === offer.doctorId && a.slotStart === offer.slotStart && (a.status === "CONFIRMED" || (a.status === "LOCKED" && (a.lockExpiresAt ?? 0) > now))))
    return fail("SLOT_TAKEN", "Someone just took that slot.");
  const entry = d.waitlist.find((e) => e.id === offer.entryId);
  const appointment: Appointment = {
    id: crypto.randomUUID(), patientId, patientName: entry?.patientName, doctorId: offer.doctorId,
    slotStart: offer.slotStart, slotEnd: offer.slotEnd, status: "CONFIRMED", createdAt: now,
  };
  const next = notify({
    ...d,
    appointments: [...d.appointments, appointment],
    offers: d.offers.map((o) => (o.id === offer.id ? { ...o, status: "ACCEPTED" as const } : o)),
    waitlist: d.waitlist.map((e) => (e.id === offer.entryId ? { ...e, status: "BOOKED" as const } : e)),
  }, { userId: patientId, template: "BOOKING_CONFIRMED", title: "Booking confirmed", body: `${doctorName(d, offer.doctorId)}, ${when(offer.slotStart)}.`, link: "/appointments" }, now);
  return { ok: true, data: next, appointment };
}

/** Declining passes the slot to the next waiting patient; the decliner stays on the waitlist for other slots. */
export function declineOffer(d: Data, offerId: string, patientId: string, now: number): Result {
  const offer = d.offers.find((o) => o.id === offerId);
  if (!offer) return fail("NOT_FOUND", "Offer not found.");
  if (offer.patientId !== patientId) return fail("FORBIDDEN", "This offer is not yours.");
  if (offer.status !== "OFFERED") return fail("BAD_STATE", "This offer is no longer open.");
  const closed: Data = {
    ...d,
    offers: d.offers.map((o) => (o.id === offerId ? { ...o, status: "DECLINED" as const } : o)),
    waitlist: d.waitlist.map((e) => (e.id === offer.entryId ? { ...e, status: "WAITING" as const } : e)),
  };
  return { ok: true, data: releaseSlot(closed, offer.doctorId, offer.slotStart, now) };
}

/** Leaving the waitlist. Omit `patientId` for staff. An open offer is handed on to the next patient. */
export function leaveWaitlist(d: Data, entryId: string, patientId: string | undefined, now: number): Result {
  const entry = d.waitlist.find((e) => e.id === entryId);
  if (!entry) return fail("NOT_FOUND", "Waitlist entry not found.");
  if (patientId && entry.patientId !== patientId) return fail("FORBIDDEN", "Not your waitlist entry.");
  if (!active(entry)) return fail("BAD_STATE", "That entry is already closed.");
  const open = d.offers.find((o) => o.entryId === entryId && o.status === "OFFERED");
  const closed: Data = {
    ...d,
    waitlist: d.waitlist.map((e) => (e.id === entryId ? { ...e, status: "REMOVED" as const } : e)),
    offers: d.offers.map((o) => (o === open ? { ...o, status: "DECLINED" as const } : o)),
  };
  return { ok: true, data: open ? releaseSlot(closed, open.doctorId, open.slotStart, now) : closed };
}

/** Offers nobody answered within the window pass to the next patient. Returns the same object if none are due. */
export function expireOffers(d: Data, now: number): Data {
  const due = d.offers.filter((o) => o.status === "OFFERED" && o.expiresAt <= now);
  if (!due.length) return d;
  let next: Data = {
    ...d,
    offers: d.offers.map((o) => (due.includes(o) ? { ...o, status: "EXPIRED" as const } : o)),
    waitlist: d.waitlist.map((e) => (due.some((o) => o.entryId === e.id) ? { ...e, status: "WAITING" as const } : e)),
  };
  for (const o of due) {
    next = notify(next, { userId: o.patientId, template: "WAITLIST_OFFER_EXPIRED", title: "Offer expired", body: `${doctorName(d, o.doctorId)}, ${when(o.slotStart)} was passed to the next person. You stay on the waitlist.`, link: "/waitlist" }, now);
    next = releaseSlot(next, o.doctorId, o.slotStart, now);
  }
  return next;
}

/* ---------- appointment changes that free a slot ---------- */

export function cancelAndRelease(d: Data, i: { id: string; patientId?: string }, now: number): Result {
  const a = d.appointments.find((x) => x.id === i.id);
  const r = cancelAppointment(d, i, now);
  return r.ok && a ? { ...r, data: releaseSlot(r.data, a.doctorId, a.slotStart, now) } : r;
}

export function rescheduleAndRelease(d: Data, i: { id: string; patientId: string; slotStart: string }, now: number): Result<{ appointment: Appointment }> {
  const old = d.appointments.find((x) => x.id === i.id);
  const r = rescheduleAppointment(d, i, now);
  return r.ok && old ? { ...r, data: releaseSlot(r.data, old.doctorId, old.slotStart, now) } : r;
}

/* ---------- demo helper ---------- */

/** Books every open slot of the doctor's next working day for made-up patients, so the waitlist can be tried. */
export function fillNextWorkingDay(d: Data, doctorId: string, now: number): Result<{ date: string }> {
  const schedules = d.schedules.filter((s) => s.doctorId === doctorId);
  for (let n = 1; n <= 14; n++) {
    const date = addDays(localDate(now), n);
    if (!generateSlots(schedules, date).length) continue;
    const open = getSlots(d, doctorId, date, now).filter((s) => s.state === "open");
    const booked: Appointment[] = open.map((s, i) => ({
      id: crypto.randomUUID(), patientId: `sample-${i}`, patientName: `${SAMPLE_PATIENTS[i % SAMPLE_PATIENTS.length][0]}`,
      doctorId, slotStart: s.start, slotEnd: s.end, status: "CONFIRMED", createdAt: now,
    }));
    return { ok: true, data: { ...d, appointments: [...d.appointments, ...booked] }, date };
  }
  return fail("NOT_FOUND", "No working day in the next two weeks.");
}
