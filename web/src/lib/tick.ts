import { autoSkip, estimateFor } from "./queue";
import { notify } from "./notifications";
import { expireOffers } from "./waitlist";
import type { Data } from "./types";

const HOUR = 3_600_000;
const SHIFT_MIN = 15; // tell a waiting patient again when their estimate moves by more than this

/** One reminder a day ahead and one an hour ahead, each sent once. Returns the same object if nothing is due. */
export function dueReminders(d: Data, now: number): Data {
  return d.appointments.reduce((acc, a) => {
    if (a.status !== "CONFIRMED") return acc;
    const ms = new Date(a.slotStart).getTime() - now;
    if (ms <= 0 || ms > 24 * HOUR) return acc;
    const near = ms <= HOUR;
    const doc = d.doctors.find((x) => x.id === a.doctorId)?.name ?? "your doctor";
    return notify(acc, {
      userId: a.patientId,
      template: near ? "REMINDER_1H" : "REMINDER_24H",
      title: near ? "Your appointment is in under an hour" : "Appointment reminder",
      body: `${doc}, ${a.slotStart.slice(0, 10)} at ${a.slotStart.slice(11)}. Check in on the day from the Live tracker.`,
      link: "/appointments",
      key: `${near ? "rem1" : "rem24"}:${a.id}`,
    }, now);
  }, d);
}

/** First sight of a waiting token records its estimate; after that, a shift of more than 15 minutes notifies the patient. */
export function delayAlerts(d: Data, now: number): Data {
  let next = d;
  const tokens = d.tokens.map((t) => {
    if (t.status !== "WAITING" || !t.patientId) return t;
    const e = estimateFor(d, t, now);
    if (!e) return t;
    if (t.notifiedEstimate === undefined) return { ...t, notifiedEstimate: e.estimate };
    if (Math.abs(e.estimate - t.notifiedEstimate) <= SHIFT_MIN) return t;
    next = notify(next, {
      userId: t.patientId, template: "WAIT_CHANGED", title: "Your wait time changed",
      body: `About ${e.estimate} min now (it was about ${t.notifiedEstimate}).`, link: "/track",
    }, now);
    return { ...t, notifiedEstimate: e.estimate };
  });
  return tokens.some((t, i) => t !== d.tokens[i]) ? { ...next, tokens } : next;
}

/** Everything that should happen as time passes. Idempotent; returns the same object when nothing changed. */
export function tickWork(d: Data, now: number): Data {
  const skipped = autoSkip(d, now);
  return delayAlerts(dueReminders(expireOffers(skipped.ok ? skipped.data : d, now), now), now);
}
