import { describe, expect, it } from "vitest";
import { confirmLock, getSlots, lockSlot, type Result } from "./booking";
import { callNext, completeToken, issueToken, startConsultation } from "./queue";
import { seedData } from "./seed";
import { dueReminders, delayAlerts, tickWork } from "./tick";
import { unreadFor } from "./notifications";
import { acceptOffer, cancelAndRelease, declineOffer, expireOffers, fillNextWorkingDay, joinWaitlist, leaveWaitlist, OFFER_MS, rescheduleAndRelease } from "./waitlist";
import type { Data } from "./types";

const MIN = 60_000;
const NOW = new Date(2027, 0, 4, 8, 0).getTime(); // Monday 08:00
const DAY = "2027-01-05"; // Tuesday
function must<T extends object>(r: Result<T>): Extract<Result<T>, { ok: true }> {
  if (!r.ok) throw new Error(r.message);
  return r;
}
const join = (d: Data, patientId: string, at = NOW) => must(joinWaitlist(d, { patientId, patientName: patientId, doctorId: "d1", from: DAY, to: DAY }, at));
/** Tuesday fully booked for Dr. Asha Rao by sample patients. */
const full = () => {
  const r = must(fillNextWorkingDay(seedData(), "d1", NOW));
  expect(r.date).toBe(DAY);
  return r.data;
};
const firstAppt = (d: Data) => d.appointments.find((a) => a.status === "CONFIRMED")!;
const cancel = (d: Data, at = NOW) => {
  const a = firstAppt(d);
  return { a, d: must(cancelAndRelease(d, { id: a.id }, at)).data };
};
const offers = (d: Data) => d.offers.filter((o) => o.status === "OFFERED");

describe("joining", () => {
  it("is refused while the doctor still has open slots, accepted once the day is full", () => {
    expect(joinWaitlist(seedData(), { patientId: "p", patientName: "p", doctorId: "d1", from: DAY, to: DAY }, NOW).ok).toBe(false);
    expect(join(full(), "p").entry.status).toBe("WAITING");
  });
  it("rejects past dates, long ranges and duplicates", () => {
    const d = full();
    expect(joinWaitlist(d, { patientId: "p", patientName: "p", doctorId: "d1", from: "2027-01-03", to: DAY }, NOW).ok).toBe(false);
    expect(joinWaitlist(d, { patientId: "p", patientName: "p", doctorId: "d1", from: DAY, to: "2027-02-20" }, NOW).ok).toBe(false);
    expect(joinWaitlist(join(d, "p").data, { patientId: "p", patientName: "p", doctorId: "d1", from: DAY, to: DAY }, NOW).ok).toBe(false);
  });
});

describe("backfill", () => {
  it("a cancelled slot goes to the first waiting patient, who has 10 minutes; nobody else can book it meanwhile", () => {
    let d = join(full(), "first").data;
    d = join(d, "second", NOW + MIN).data;
    const { a, d: after } = cancel(d);
    const [offer] = offers(after);
    expect([offer.patientId, offer.slotStart, offer.expiresAt]).toEqual(["first", a.slotStart, NOW + OFFER_MS]);
    expect(unreadFor(after, "first").map((n) => n.template)).toEqual(["WAITLIST_JOINED", "WAITLIST_OFFER"]);
    expect(unreadFor(after, "second").map((n) => n.template)).toEqual(["WAITLIST_JOINED"]);
    // reserved: shows as taken and cannot be locked by a stranger
    expect(getSlots(after, "d1", DAY, NOW).find((s) => s.start === a.slotStart)!.state).toBe("taken");
    expect(lockSlot(after, { doctorId: "d1", slotStart: a.slotStart, patientId: "stranger" }, NOW).ok).toBe(false);
  });

  it("accepting books the slot; the offer and entry are closed", () => {
    const { a, d } = cancel(join(full(), "first").data);
    const r = must(acceptOffer(d, offers(d)[0].id, "first", NOW + 2 * MIN));
    expect([r.appointment.slotStart, r.appointment.status, r.appointment.patientId]).toEqual([a.slotStart, "CONFIRMED", "first"]);
    expect(r.data.waitlist.find((e) => e.patientId === "first")!.status).toBe("BOOKED");
    expect(offers(r.data)).toHaveLength(0);
    expect(unreadFor(r.data, "first").at(-1)!.template).toBe("BOOKING_CONFIRMED");
  });

  it("only the offered patient can accept, and only in time", () => {
    const { d } = cancel(join(full(), "first").data);
    const id = offers(d)[0].id;
    expect(acceptOffer(d, id, "someone-else", NOW).ok).toBe(false);
    const late = acceptOffer(d, id, "first", NOW + OFFER_MS);
    expect(!late.ok && late.code).toBe("LOCK_EXPIRED");
  });

  it("declining passes the slot to the next patient; the decliner stays waiting for other slots", () => {
    let d = join(full(), "first").data;
    d = join(d, "second", NOW + MIN).data;
    const { a, d: offered } = cancel(d);
    const declined = must(declineOffer(offered, offers(offered)[0].id, "first", NOW + 3 * MIN)).data;
    expect(offers(declined).map((o) => [o.patientId, o.slotStart])).toEqual([["second", a.slotStart]]);
    expect(declined.waitlist.find((e) => e.patientId === "first")!.status).toBe("WAITING");
  });

  it("an unanswered offer expires and moves on; with nobody left the slot reopens", () => {
    let d = join(full(), "first").data;
    d = join(d, "second", NOW + MIN).data;
    const { a, d: offered } = cancel(d);
    expect(expireOffers(offered, NOW + OFFER_MS - 1)).toBe(offered); // nothing due: same object
    const next = expireOffers(offered, NOW + OFFER_MS);
    expect(offers(next).map((o) => o.patientId)).toEqual(["second"]);
    expect(next.offers.find((o) => o.patientId === "first")!.status).toBe("EXPIRED");
    expect(unreadFor(next, "first").some((n) => n.template === "WAITLIST_OFFER_EXPIRED")).toBe(true);
    const later = expireOffers(next, NOW + 2 * OFFER_MS);
    expect(offers(later)).toHaveLength(0);
    expect(getSlots(later, "d1", DAY, NOW + 2 * OFFER_MS).find((s) => s.start === a.slotStart)!.state).toBe("open");
    // the first patient is not offered the same slot again
    expect(later.offers.filter((o) => o.patientId === "first")).toHaveLength(1);
  });

  it("a patient waiting for a different doctor is not offered the slot", () => {
    let d = must(fillNextWorkingDay(full(), "d2", NOW)).data;
    d = must(joinWaitlist(d, { patientId: "other-doctor", patientName: "o", doctorId: "d2", from: DAY, to: DAY }, NOW)).data;
    const { a, d: after } = cancel(d);
    expect(offers(after)).toHaveLength(0);
    expect(getSlots(after, "d1", DAY, NOW).find((s) => s.start === a.slotStart)!.state).toBe("open");
  });

  it("leaving with an open offer hands it to the next patient", () => {
    let d = join(full(), "first").data;
    d = join(d, "second", NOW + MIN).data;
    const { d: offered } = cancel(d);
    const left = must(leaveWaitlist(offered, d.waitlist[0].id, "first", NOW + MIN)).data;
    expect(offers(left).map((o) => o.patientId)).toEqual(["second"]);
    expect(leaveWaitlist(left, d.waitlist[0].id, "first", NOW).ok).toBe(false);
  });

  it("rescheduling away frees the old slot for the waitlist too", () => {
    const d = join(full(), "first").data;
    const a = firstAppt(d);
    // Wednesday is not full, so the booking can move there; the Tuesday slot it leaves is offered
    const moved = must(rescheduleAndRelease(d, { id: a.id, patientId: a.patientId, slotStart: "2027-01-06T09:00" }, NOW));
    expect(offers(moved.data).map((o) => [o.patientId, o.slotStart])).toEqual([["first", a.slotStart]]);
  });
});

describe("time-driven notifications", () => {
  const book = (at: number, slotStart: string) => {
    const l = must(lockSlot(seedData(), { doctorId: "d1", slotStart, patientId: "pat" }, at));
    return must(confirmLock(l.data, { appointmentId: l.appointment.id, patientId: "pat", preVisit: { symptoms: "x", allergies: "", medicines: "" } }, at)).data;
  };

  it("booking confirmation, then a 24h reminder, then a 1h reminder, each exactly once", () => {
    let d = book(NOW, "2027-01-05T09:00");
    expect(unreadFor(d, "pat").map((n) => n.template)).toEqual(["BOOKING_CONFIRMED"]);
    expect(dueReminders(d, NOW)).toBe(d); // 25h away: too early
    d = dueReminders(d, NOW + 2 * 3_600_000); // 23h away
    expect(unreadFor(d, "pat").map((n) => n.template)).toEqual(["BOOKING_CONFIRMED", "REMINDER_24H"]);
    expect(dueReminders(d, NOW + 3 * 3_600_000)).toBe(d); // no repeat
    d = dueReminders(d, NOW + 24 * 3_600_000 + 30 * MIN); // 30 min away
    expect(unreadFor(d, "pat").at(-1)!.template).toBe("REMINDER_1H");
    expect(dueReminders(d, NOW + 24 * 3_600_000 + 40 * MIN)).toBe(d);
  });

  it("no reminders for cancelled or past appointments", () => {
    const d = book(NOW, "2027-01-05T09:00");
    expect(dueReminders({ ...d, appointments: d.appointments.map((a) => ({ ...a, status: "CANCELLED" as const })) }, NOW + 23 * 3_600_000).notifications).toBe(d.notifications);
    expect(dueReminders(d, new Date(2027, 0, 5, 9, 1).getTime())).toBe(d);
  });

  it("a wait estimate that moves more than 15 minutes notifies once, small moves do not", () => {
    let d: Data = seedData();
    const ids = ["a", "b", "c", "d"].map((n, i) => {
      const r = must(issueToken(d, { doctorId: "d4", type: "WALK_IN", patientName: n, patientId: `p-${n}`, reason: "", allergies: "" }, NOW + i));
      d = r.data;
      return r.token.id;
    });
    d = delayAlerts(d, NOW + 10); // baseline recorded, nothing sent
    expect(d.notifications).toHaveLength(0);
    expect(d.tokens.find((t) => t.id === ids[3])!.notifiedEstimate).toBe(60); // 3 ahead x 20 min
    // calling the first patient in changes nothing: they still count as ahead
    const first = must(callNext(d, "d4", NOW + 20));
    expect(delayAlerts(first.data, NOW + 25)).toBe(first.data);
    // once their visit is done, "d" has 2 ahead: 40 min, a shift of 20 > 15
    d = must(completeToken(must(startConsultation(first.data, first.token.id, NOW + 30)).data, first.token.id, NOW + 40)).data;
    d = delayAlerts(d, NOW + 50);
    expect(unreadFor(d, "p-d").map((n) => n.template)).toEqual(["WAIT_CHANGED"]);
    expect(delayAlerts(d, NOW + 60)).toBe(d); // no second alert at the same estimate
  });

  it("tickWork is a no-op when nothing is due", () => {
    const d = seedData();
    expect(tickWork(d, NOW)).toBe(d);
  });
});
