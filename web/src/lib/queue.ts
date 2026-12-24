import type { Result } from "./booking";
import { createInvoice } from "./billing";
import { latestRx } from "./rx";
import { patientName } from "./profile";
import { DEMO_PATIENT_ID } from "./seed";
import { localDate } from "./slots";
import type { Data, DoctorStatus, Token, Visit } from "./types";

export const GRACE_MS = 15 * 60_000; // appointment keeps its place this long after its slot
export const CALL_TIMEOUT_MS = 3 * 60_000; // called patient must show up within this

const fail = (code: Extract<Result, { ok: false }>["code"], message: string) => ({ ok: false as const, code, message });
const patch = (d: Data, id: string, p: Partial<Token>): Data => ({ ...d, tokens: d.tokens.map((t) => (t.id === id ? { ...t, ...p } : t)) });
const setStatus = (d: Data, doctorId: string, status: DoctorStatus): Data => ({
  ...d,
  doctors: d.doctors.map((x) => (x.id === doctorId ? { ...x, status } : x)),
});
const slotMs = (s: string) => new Date(s).getTime();
const inRoom = (t: Token) => t.status === "CALLED" || t.status === "IN_CONSULTATION";

export const tokenLabel = (t: Pick<Token, "type" | "number">) =>
  `${{ APPOINTMENT: "A", WALK_IN: "W", FOLLOW_UP: "F", EMERGENCY: "E" }[t.type]}${String(t.number).padStart(2, "0")}`;

/* ---------- wait-time statistics ---------- */

export function consultStats(d: Data, doctorId: string) {
  const fallback = d.doctors.find((x) => x.id === doctorId)?.avgConsultMinutes ?? 10;
  const mins = d.tokens
    .filter((t) => t.doctorId === doctorId && t.status === "COMPLETED" && t.startedAt && t.completedAt)
    .sort((a, b) => b.completedAt! - a.completedAt!)
    .slice(0, 20)
    .map((t) => (t.completedAt! - t.startedAt!) / 60_000);
  if (mins.length < 5) return { avg: fallback, std: fallback * 0.2 }; // too few visits: trust the configured default
  const mean = mins.reduce((a, b) => a + b, 0) / mins.length;
  const std = Math.sqrt(mins.reduce((a, b) => a + (b - mean) ** 2, 0) / mins.length);
  // shortcut: demo visits last seconds, so floor the average at 2 min to keep estimates readable
  return { avg: Math.max(2, mean), std };
}

/* ---------- ordering ---------- */

/**
 * Order of waiting tokens: emergencies first; then scheduled tokens (on-time appointments by slot,
 * follow-ups by arrival) with walk-ins filling any gap big enough for one consult; late appointments
 * are demoted to walk-in order; a recalled token re-enters after the two tokens that were next when it was recalled.
 */
export function orderWaiting(waiting: Token[], avgMin: number, now: number): Token[] {
  const byIssue = (a: Token, b: Token) => a.issuedAt - b.issuedAt;
  const emergencies = waiting.filter((t) => t.type === "EMERGENCY").sort(byIssue);
  const recalled = waiting.filter((t) => t.type !== "EMERGENCY" && t.recalledAt).sort((a, b) => a.recalledAt! - b.recalledAt!);
  const rest = waiting.filter((t) => t.type !== "EMERGENCY" && !t.recalledAt);

  const late = (t: Token) => t.type === "APPOINTMENT" && !!t.slotStart && t.issuedAt > slotMs(t.slotStart) + GRACE_MS;
  const key = (t: Token) => (t.type === "APPOINTMENT" && t.slotStart ? slotMs(t.slotStart) : t.issuedAt);
  const sched = rest.filter((t) => (t.type === "APPOINTMENT" && !late(t)) || t.type === "FOLLOW_UP").sort((a, b) => key(a) - key(b));
  const walkIns = rest.filter((t) => t.type === "WALK_IN" || late(t)).sort(byIssue);

  const avgMs = avgMin * 60_000;
  const body: Token[] = [];
  let cursor = now;
  while (sched.length || walkIns.length) {
    const s = sched[0];
    const gapFits = s && walkIns.length && key(s) - cursor >= avgMs;
    const next = !s || gapFits ? walkIns.shift()! : sched.shift()!;
    body.push(next);
    cursor = Math.max(cursor, next === s ? key(s) : cursor) + avgMs;
  }
  const out = [...emergencies, ...body];
  for (const r of recalled) {
    // goes right after the last of its two blockers still waiting; if both are served, it is next
    const last = Math.max(-1, ...r.recallAfter.map((id) => out.findIndex((t) => t.id === id)));
    out.splice(last >= 0 ? last + 1 : emergencies.length, 0, r);
  }
  return out;
}

/** Active queue for one doctor and day: people in the room first (fixed), then waiting in order. */
export function queueFor(d: Data, doctorId: string, date: string, now: number): Token[] {
  const active = d.tokens.filter((t) => t.doctorId === doctorId && t.date === date);
  const room = active.filter(inRoom).sort((a, b) => (a.calledAt ?? 0) - (b.calledAt ?? 0));
  const waiting = orderWaiting(active.filter((t) => t.status === "WAITING"), consultStats(d, doctorId).avg, now);
  return [...room, ...waiting];
}

export const skippedFor = (d: Data, doctorId: string, date: string) =>
  d.tokens.filter((t) => t.doctorId === doctorId && t.date === date && t.status === "SKIPPED");

export function estimateFor(d: Data, token: Token, now: number) {
  const position = queueFor(d, token.doctorId, token.date, now).findIndex((t) => t.id === token.id);
  if (position < 0) return null;
  const { avg, std } = consultStats(d, token.doctorId);
  const estimate = Math.round(position * avg);
  const spread = Math.round(Math.min(position * std, estimate * 0.5));
  return { position, estimate, low: Math.max(0, estimate - spread), high: estimate + spread };
}

/* ---------- transitions ---------- */

export type IssueInput = {
  doctorId: string;
  type: Token["type"];
  patientName: string;
  patientId?: string;
  reason: string;
  allergies: string;
  appointmentId?: string;
  slotStart?: string;
};

export function issueToken(d: Data, i: IssueInput, now: number): Result<{ token: Token }> {
  const doc = d.doctors.find((x) => x.id === i.doctorId);
  if (!doc) return fail("NOT_FOUND", "Doctor not found.");
  if (doc.status === "OFF") return fail("BUSY", `${doc.name} is off today.`);
  const date = localDate(now);
  const number = Math.max(0, ...d.tokens.filter((t) => t.doctorId === i.doctorId && t.date === date).map((t) => t.number)) + 1;
  const token: Token = { id: crypto.randomUUID(), date, number, status: "WAITING", issuedAt: now, recalls: 0, recallAfter: [], ...i };
  return { ok: true, data: { ...d, tokens: [...d.tokens, token] }, token };
}

export function checkIn(d: Data, appointmentId: string, now: number): Result<{ token: Token }> {
  const a = d.appointments.find((x) => x.id === appointmentId);
  if (!a || a.status !== "CONFIRMED") return fail("NOT_FOUND", "Appointment not found.");
  if (a.slotStart.slice(0, 10) !== localDate(now)) return fail("BAD_STATE", "Check-in opens on the day of the appointment.");
  if (d.tokens.some((t) => t.appointmentId === a.id)) return fail("BAD_STATE", "Already checked in.");
  return issueToken(
    d,
    {
      doctorId: a.doctorId,
      type: "APPOINTMENT",
      patientId: a.patientId,
      patientName: a.patientId === DEMO_PATIENT_ID ? patientName(d) : "Patient",
      reason: a.preVisit?.symptoms ?? "",
      allergies: a.preVisit?.allergies ?? "",
      appointmentId: a.id,
      slotStart: a.slotStart,
    },
    now,
  );
}

const find = (d: Data, id: string) => d.tokens.find((t) => t.id === id);

export function callNext(d: Data, doctorId: string, now: number): Result<{ token: Token }> {
  const doc = d.doctors.find((x) => x.id === doctorId);
  if (!doc) return fail("NOT_FOUND", "Doctor not found.");
  if (doc.status !== "AVAILABLE") return fail("BUSY", `${doc.name} is not available (${doc.status.toLowerCase().replace("_", " ")}).`);
  const date = localDate(now);
  if (d.tokens.some((t) => t.doctorId === doctorId && t.date === date && inRoom(t))) return fail("BUSY", "Finish the current patient first.");
  const next = queueFor(d, doctorId, date, now).find((t) => t.status === "WAITING");
  if (!next) return fail("EMPTY", "Nobody is waiting.");
  const token = { ...next, status: "CALLED" as const, calledAt: now, recalledAt: undefined };
  return { ok: true, data: patch(d, next.id, token), token };
}

export function startConsultation(d: Data, tokenId: string, now: number): Result<{ visit: Visit }> {
  const t = find(d, tokenId);
  if (!t || t.status !== "CALLED") return fail("BAD_STATE", "Call the patient first.");
  const pre = d.appointments.find((a) => a.id === t.appointmentId)?.preVisit;
  const visit: Visit = {
    id: crypto.randomUUID(), tokenId, patientId: t.patientId, patientName: t.patientName, doctorId: t.doctorId, date: t.date,
    symptoms: t.reason, notes: "", vitals: { bp: "", pulse: "", temp: "", weight: "" }, followUpDate: "",
    allergies: t.allergies, currentMedicines: pre?.medicines ?? "", startedAt: now,
  };
  const next = setStatus(patch(d, tokenId, { status: "IN_CONSULTATION", startedAt: now }), t.doctorId, "IN_CONSULTATION");
  return { ok: true, data: { ...next, visits: [...next.visits, visit] }, visit };
}

export function completeToken(d: Data, tokenId: string, now: number): Result {
  const t = find(d, tokenId);
  if (!t || t.status !== "IN_CONSULTATION") return fail("BAD_STATE", "No consultation in progress.");
  const visit = d.visits.find((v) => v.tokenId === tokenId);
  const rx = visit && latestRx(d, visit.id);
  if (rx?.status === "DRAFT" && rx.items.length) return fail("BAD_STATE", "Issue the prescription (or remove its medicines) before finishing the visit.");
  const next = setStatus(patch(d, tokenId, { status: "COMPLETED", completedAt: now }), t.doctorId, "AVAILABLE");
  const finished = { ...next, visits: next.visits.map((v) => (v.tokenId === tokenId ? { ...v, completedAt: now } : v)) };
  return { ok: true, data: visit ? createInvoice(finished, visit.id, now) : finished }; // finishing a visit raises its invoice
}

/** A called patient who does not show: first miss -> recall list, second miss -> no-show. */
export function skipToken(d: Data, tokenId: string): Result {
  const t = find(d, tokenId);
  if (!t || t.status !== "CALLED") return fail("BAD_STATE", "Only a called patient can be skipped.");
  return { ok: true, data: patch(d, tokenId, { status: t.recalls >= 1 ? "NO_SHOW" : "SKIPPED" }) };
}

export function recallToken(d: Data, tokenId: string, now: number): Result {
  const t = find(d, tokenId);
  if (!t || t.status !== "SKIPPED") return fail("BAD_STATE", "Token is not on the recall list.");
  if (t.recalls >= 1) return fail("BAD_STATE", "A token can be recalled only once.");
  const recallAfter = queueFor(d, t.doctorId, t.date, now).filter((x) => x.status === "WAITING").slice(0, 2).map((x) => x.id);
  return { ok: true, data: patch(d, tokenId, { status: "WAITING", recalls: t.recalls + 1, recalledAt: now, recallAfter, calledAt: undefined }) };
}

export const overdueCalled = (d: Data, now: number) =>
  d.tokens.filter((t) => t.status === "CALLED" && now - (t.calledAt ?? now) >= CALL_TIMEOUT_MS);

export function autoSkip(d: Data, now: number): Result {
  const data = overdueCalled(d, now).reduce((acc, t) => {
    const r = skipToken(acc, t.id);
    return r.ok ? r.data : acc;
  }, d);
  return { ok: true, data };
}

export function setDoctorStatus(d: Data, doctorId: string, status: DoctorStatus): Result {
  if (status === "IN_CONSULTATION") return fail("BAD_STATE", "That status is set automatically.");
  if (d.tokens.some((t) => t.doctorId === doctorId && inRoom(t))) return fail("BUSY", "Finish the current patient first.");
  return { ok: true, data: setStatus(d, doctorId, status) };
}
