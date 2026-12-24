import { totalOf, recordPayment } from "./billing";
import { confirmLock, getSlots, lockSlot, type Result } from "./booking";
import { markAllRead } from "./notifications";
import { callNext, completeToken, issueToken, setDoctorStatus, startConsultation } from "./queue";
import { issue, saveWork } from "./rx";
import { DEMO_PATIENT_ID, DEMO_PATIENT_NAME, seedData } from "./seed";
import { addDays, localDate } from "./slots";
import type { Data, Payment, RxItem } from "./types";
import { fillNextWorkingDay } from "./waitlist";

const MIN = 60_000;
const HOUR = 60 * MIN;
const NAMES = ["Anita Desai", "Rohit Nair", "Pooja Menon", "Sanjay Kulkarni", "Deepa Reddy", "Imran Sheikh", "Lata Bhatt", "Naveen Rao", "Shalini Joshi", "Tarun Malhotra", "Divya Pillai", "Harish Chandra", "Kiran Bedi", "Mala Sinha", "Omar Farooq", "Rekha Nambiar", "Suresh Babu", "Tanvi Shah"];
const REASONS = ["Fever", "Cough and cold", "Headache", "Stomach ache", "Skin rash", "Knee pain", "Routine checkup", "Blood pressure review", "Back pain", "Allergy symptoms"];

/** Small seeded generator so the demo data is the same shape every time. */
function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The demo builder only runs the same engine functions the app uses; a failure here is a bug, so it throws.
function ok<T extends object>(r: Result<T>): Extract<Result<T>, { ok: true }> {
  if (!r.ok) throw new Error(`demo data: ${r.message}`);
  return r;
}

type Visit = {
  doctorId: string; name: string; patientId?: string; reason: string; allergies?: string;
  at: number; mins: number; items?: RxItem[]; notes?: string; followUp?: string; pay?: Payment["method"];
};

/** One finished visit, played through the real rules at the given time. */
function visit(d: Data, v: Visit): Data {
  const issued = ok(issueToken(d, { doctorId: v.doctorId, type: "WALK_IN", patientName: v.name, patientId: v.patientId, reason: v.reason, allergies: v.allergies ?? "" }, v.at));
  const called = ok(callNext(issued.data, v.doctorId, v.at + 2 * MIN));
  const started = ok(startConsultation(called.data, called.token.id, v.at + 3 * MIN));
  const end = v.at + (3 + v.mins) * MIN;
  let x = started.data;
  if (v.items || v.notes || v.followUp) x = ok(saveWork(x, started.visit.id, { visit: { notes: v.notes ?? "", followUpDate: v.followUp ?? "" }, items: v.items ?? [], acked: [] }, end - MIN)).data;
  if (v.items?.length) x = ok(issue(x, started.visit.id, end - MIN)).data;
  x = ok(completeToken(x, called.token.id, end)).data;
  const inv = x.invoices.at(-1)!;
  return v.pay ? ok(recordPayment(x, { invoiceId: inv.id, method: v.pay, amount: totalOf(inv), outcome: "SUCCESS" }, end + 4 * MIN)).data : x;
}

const rx = (medicineId: string, strength: string, frequency: RxItem["frequency"], days: number, timing: RxItem["timing"] = "AFTER_FOOD"): RxItem =>
  ({ medicineId, strength, qty: 1, frequency, timing, durationDays: days, notes: "" });

/** A realistic clinic: three days of history, a live queue for today, bills, bookings and a full day to try the waitlist on. */
export function buildDemoData(now: number): Data {
  const sod = new Date(new Date(now).setHours(0, 0, 0, 0)).getTime(); // start of today
  const ago = (m: number) => Math.max(sod + MIN, now - m * MIN); // stays on today's date even just after midnight
  const rand = rng(7);
  const pick = <T,>(xs: T[]) => xs[Math.floor(rand() * xs.length)];
  let d = seedData();

  // history: two visits per doctor per day for three days, so wait estimates use real averages
  d.doctors.forEach((doc, di) => {
    for (let day = 3; day >= 1; day--)
      for (let n = 0; n < 2; n++) {
        const at = sod - day * 24 * HOUR + (9 + n * 1.5 + di * 0.1) * HOUR;
        d = visit(d, { doctorId: doc.id, name: pick(NAMES), reason: pick(REASONS), at, mins: Math.max(4, Math.round(doc.avgConsultMinutes + (rand() - 0.5) * 6)), pay: pick(["CASH", "CARD", "UPI"] as const) });
      }
  });

  // the demo patient's own history, with prescriptions and paid bills
  d = visit(d, {
    doctorId: "d1", name: DEMO_PATIENT_NAME, patientId: DEMO_PATIENT_ID, reason: "Fever and body ache", allergies: "Penicillin",
    at: sod - 21 * 24 * HOUR + 10 * HOUR, mins: 13, items: [rx("paracetamol", "500 mg", "TDS", 3)], notes: "Viral fever. Rest and plenty of fluids.", pay: "UPI",
  });
  d = visit(d, {
    doctorId: "d3", name: DEMO_PATIENT_NAME, patientId: DEMO_PATIENT_ID, reason: "Itchy rash on arms", allergies: "Penicillin",
    at: sod - 9 * 24 * HOUR + 11 * HOUR, mins: 16, items: [rx("cetirizine", "10 mg", "OD", 5, "ANY")], notes: "Contact dermatitis. Avoid the new soap.", followUp: addDays(localDate(now), 5), pay: "CARD",
  });

  // today, finished visits: one paid, one still to be billed
  d = visit(d, { doctorId: "d1", name: "Rahul Verma", reason: "Sore throat", at: ago(100), mins: 11, pay: "CASH" });
  d = visit(d, { doctorId: "d1", name: "Meena Iyer", reason: "Follow-up", at: ago(60), mins: 12 });

  // today, live queue
  const walkIn = (doctorId: string, name: string, reason: string, minutesAgo: number, allergies = "", type: "WALK_IN" | "EMERGENCY" = "WALK_IN") =>
    (d = ok(issueToken(d, { doctorId, type, patientName: name, reason, allergies }, ago(minutesAgo))).data);
  walkIn("d1", "Vikram Shah", "Persistent cough", 34);
  walkIn("d1", "Sunita Devi", "Headache", 30, "Penicillin");
  walkIn("d1", "Arjun Singh", "Back pain", 22);
  walkIn("d1", "Fatima Khan", "Skin rash", 12, "Sulfa drugs");
  d = ok(startConsultation(ok(callNext(d, "d1", ago(6))).data, d.tokens.find((t) => t.patientName === "Vikram Shah")!.id, ago(5))).data; // Vikram is in the room

  walkIn("d2", "Riya Sharma", "Fever", 25);
  walkIn("d2", "Kabir Das", "Vaccination", 15);
  walkIn("d2", "Zoya Ali", "Breathing difficulty", 3, "", "EMERGENCY");

  walkIn("d3", "Nisha Patel", "Rash follow-up", 20);
  d = ok(callNext(d, "d3", ago(1))).data; // called: shows "please come in" on the TV

  walkIn("d4", "Mohan Lal", "Chest discomfort", 18);
  walkIn("d4", "Geeta Rao", "Blood pressure review", 9);

  d = ok(setDoctorStatus(d, "d5", "BREAK")).data;
  d = ok(setDoctorStatus(d, "d6", "OFF")).data;

  // bookings: the demo patient has two upcoming visits and, if the day is not over, one today to check in for
  const book = (doctorId: string, fromDay: number, nth: number, patientId: string, symptoms: string, allergies = "") => {
    for (let n = fromDay; n < fromDay + 14; n++) {
      const date = addDays(localDate(now), n);
      const open = getSlots(d, doctorId, date, now).filter((s) => s.state === "open");
      if (open.length <= nth) continue;
      const l = ok(lockSlot(d, { doctorId, slotStart: open[nth].start, patientId }, now));
      d = ok(confirmLock(l.data, { appointmentId: l.appointment.id, patientId, preVisit: { symptoms, allergies, medicines: "" } }, now)).data;
      return;
    }
  };
  book("d1", 0, 2, DEMO_PATIENT_ID, "Review of cough", "Penicillin"); // today if a slot is left, else the next working day
  book("d4", 2, 3, DEMO_PATIENT_ID, "Routine heart checkup");
  ["d1", "d2", "d5"].forEach((doctorId, i) => book(doctorId, 1, 4 + i, `sample-${i}`, "Checkup"));

  // a fully booked day for the waitlist demo
  d = ok(fillNextWorkingDay(d, "d3", now)).data;

  return markAllRead(d, DEMO_PATIENT_ID); // no start-up toasts or badge: a clean inbox with history
}
