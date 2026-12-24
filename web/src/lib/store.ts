"use client";
import { create } from "zustand";
import { confirmLock, lockSlot, type Result } from "./booking";
import * as b from "./billing";
import { buildDemoData } from "./demo";
import { useSettings } from "./settings";
import { markAllRead } from "./notifications";
import { patientName, saveProfile, setLoginEmail, type ProfileRole } from "./profile";
import * as q from "./queue";
import * as rx from "./rx";
import { DEMO_PATIENT_ID, DEMO_PATIENT_NAME, SAMPLE_PATIENTS, seedData } from "./seed";
import { localDate } from "./slots";
import { tickWork } from "./tick";
import * as w from "./waitlist";
import { DataSchema, type Data, type DoctorStatus, type InvoiceLine, type Profile, type Prescription, type PreVisit } from "./types";

import { type Role } from "./roles";
export type { Role };
const ROLE_KEY = "clinova:role"; // per tab (sessionStorage) so one browser can show three roles side by side
const DOCTOR_KEY = "clinova:doctor";

const KEY = "clinova:data:v1";

function load(): Data {
  try {
    const parsed = DataSchema.safeParse(JSON.parse(localStorage.getItem(KEY) ?? "null"));
    if (parsed.success) return parsed.data;
  } catch {}
  return seedData(); // missing or corrupt storage falls back to seed
}

type UI = {
  data: Data | null; // null until the client has read storage
  now: number;
  date: string; // date the patient is browsing
  rescheduleId: string | null;
  role: Role;
  signedIn: boolean; // a role is in this tab's session
  doctorId: string; // the doctor this tab is signed in as
  toasts: Toast[];
};
export type Toast = { id: string; title: string; body: string };

export const useStore = create<UI>(() => ({ data: null, now: Date.now(), date: localDate(Date.now()), rescheduleId: null, role: "patient", signedIn: false, doctorId: "d1", toasts: [] }));

export function initStore() {
  const role = sessionStorage.getItem(ROLE_KEY) as Role | null;
  useStore.setState({ data: load(), now: Date.now(), role: role ?? "patient", signedIn: role !== null, doctorId: sessionStorage.getItem(DOCTOR_KEY) ?? "d1" });
  const onStorage = (e: StorageEvent) => e.key === KEY && publish(useStore.getState().data, load());
  const tick = setInterval(() => {
    const now = Date.now();
    useStore.setState({ now });
    // time-driven work: no-show skips, expiring waitlist offers, reminders, wait-time alerts.
    // Checked here, then redone under the lock, so tabs cannot double-apply it.
    const { data } = useStore.getState();
    if (data && tickWork(data, now) !== data) void mutate((d, n) => ({ ok: true, data: tickWork(d, n) }));
  }, 1000);
  window.addEventListener("storage", onStorage);
  return () => {
    clearInterval(tick);
    window.removeEventListener("storage", onStorage);
  };
}

/** Stores new data and pops a toast for each notification that just arrived for the patient (patient tabs only). */
function publish(prev: Data | null, next: Data) {
  const seen = new Set(prev?.notifications.map((n) => n.id));
  const fresh = useStore.getState().role === "patient" && useSettings.getState().popups && prev ? next.notifications.filter((n) => n.userId === DEMO_PATIENT_ID && !seen.has(n.id)) : [];
  useStore.setState((s) => ({ data: next, toasts: [...s.toasts, ...fresh.map(({ id, title, body }) => ({ id, title, body }))] }));
  for (const n of fresh) setTimeout(() => actions.dismissToast(n.id), 8000);
}

// Read-modify-write under a cross-tab lock, so two tabs can never both win a slot.
async function mutate<T extends object>(fn: (d: Data, now: number) => Result<T>): Promise<Result<T>> {
  const work = () => {
    const before = load();
    const r = fn(before, Date.now());
    if (r.ok) {
      localStorage.setItem(KEY, JSON.stringify(r.data));
      publish(before, r.data);
    }
    return r;
  };
  return navigator.locks ? navigator.locks.request("clinova-data", work) : work();
}

/** Replaces everything (demo data or a clean slate) under the cross-tab lock. */
async function replaceAll(make: (now: number) => Data) {
  const work = () => {
    const data = make(Date.now());
    localStorage.setItem(KEY, JSON.stringify(data));
    useStore.setState({ data });
  };
  return navigator.locks ? navigator.locks.request("clinova-data", work) : work();
}

const patientId = DEMO_PATIENT_ID;
export const actions = {
  lock: (doctorId: string, slotStart: string) => mutate((d, now) => lockSlot(d, { doctorId, slotStart, patientId }, now)),
  confirm: (appointmentId: string, preVisit: PreVisit) => mutate((d, now) => confirmLock(d, { appointmentId, patientId, preVisit }, now)),
  // dropping your own unconfirmed hold: no notification, no waitlist offer
  releaseLock: (id: string) => mutate((d) => ({ ok: true as const, data: { ...d, appointments: d.appointments.filter((a) => !(a.id === id && a.status === "LOCKED" && a.patientId === patientId)) } })),
  cancel: (id: string) => mutate((d, now) => w.cancelAndRelease(d, { id, patientId }, now)),
  reschedule: (id: string, slotStart: string) => mutate((d, now) => w.rescheduleAndRelease(d, { id, patientId, slotStart }, now)),
  staffCancel: (id: string) => mutate((d, now) => w.cancelAndRelease(d, { id }, now)), // reception may cancel any appointment

  // waitlist and notifications
  joinWaitlist: (doctorId: string, from: string, to: string) => mutate((d, now) => w.joinWaitlist(d, { patientId, patientName: patientName(d), doctorId, from, to }, now)),
  leaveWaitlist: (entryId: string) => mutate((d, now) => w.leaveWaitlist(d, entryId, patientId, now)),
  staffRemoveFromWaitlist: (entryId: string) => mutate((d, now) => w.leaveWaitlist(d, entryId, undefined, now)),
  acceptOffer: (offerId: string) => mutate((d, now) => w.acceptOffer(d, offerId, patientId, now)),
  declineOffer: (offerId: string) => mutate((d, now) => w.declineOffer(d, offerId, patientId, now)),
  fillNextDay: (doctorId: string) => mutate((d, now) => w.fillNextWorkingDay(d, doctorId, now)),
  markAllRead: () => mutate((d) => ({ ok: true, data: markAllRead(d, patientId) })),
  loadDemo: () => replaceAll(buildDemoData),
  resetAll: () => replaceAll(seedData),
  dismissToast: (id: string) => useStore.setState((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  // profile and login: accounts are demo-only, so there is no password to check or store
  saveProfile: (role: ProfileRole, p: Profile) => mutate((d, now) => saveProfile(d, role, useStore.getState().doctorId, p, now)),
  // the role comes from how someone signed in (Google for patients, a management account for staff), never from a switch
  signIn: async (role: Role, email: string, doctorId = "d1") => {
    sessionStorage.setItem(ROLE_KEY, role);
    sessionStorage.setItem(DOCTOR_KEY, doctorId);
    useStore.setState({ role, doctorId, signedIn: true });
    if (email.trim()) await mutate((d) => ({ ok: true, data: setLoginEmail(d, role, doctorId, email) }));
  },
  signOut: () => {
    sessionStorage.removeItem(ROLE_KEY);
    sessionStorage.removeItem(DOCTOR_KEY);
    useStore.setState({ role: "patient", signedIn: false, doctorId: "d1" });
  },
  setDate: (date: string) => useStore.setState({ date }),
  setRescheduleId: (rescheduleId: string | null) => useStore.setState({ rescheduleId }),
  // queue
  issue: (i: q.IssueInput) => mutate((d, now) => q.issueToken(d, i, now)),
  checkIn: (appointmentId: string) => mutate((d, now) => q.checkIn(d, appointmentId, now)),
  callNext: (doctorId: string) => mutate((d, now) => q.callNext(d, doctorId, now)),
  start: (tokenId: string) => mutate((d, now) => q.startConsultation(d, tokenId, now)),
  complete: (tokenId: string) => mutate((d, now) => q.completeToken(d, tokenId, now)),
  skip: (tokenId: string) => mutate((d) => q.skipToken(d, tokenId)),
  recall: (tokenId: string) => mutate((d, now) => q.recallToken(d, tokenId, now)),
  setStatus: (doctorId: string, status: DoctorStatus) => mutate((d) => q.setDoctorStatus(d, doctorId, status)),
  // billing
  addInvoiceLine: (invoiceId: string, line: InvoiceLine) => mutate((d) => b.addLine(d, invoiceId, line)),
  pay: (i: b.PayInput) => mutate((d, now) => b.recordPayment(d, i, now)),

  // consultation and prescriptions
  saveWork: (visitId: string, w: rx.Work) => mutate((d, now) => rx.saveWork(d, visitId, w, now)),
  issueRx: (visitId: string, w: rx.Work) =>
    mutate((d, now): Result<{ prescription?: Prescription }> => {
      const saved = rx.saveWork(d, visitId, w, now);
      return saved.ok ? rx.issue(saved.data, visitId, now) : saved;
    }),
  reviseRx: (visitId: string) => mutate((d, now) => rx.revise(d, visitId, now)),
  addSamples: () =>
    mutate((d, now) => {
      const docs = d.doctors.filter((x) => x.status === "AVAILABLE").slice(0, 3);
      let data = d;
      SAMPLE_PATIENTS.forEach(([patientName, reason, allergies], i) => {
        const doc = docs[i % docs.length];
        if (!doc) return;
        const r = q.issueToken(data, { doctorId: doc.id, type: "WALK_IN", patientName, reason, allergies }, now + i);
        if (r.ok) data = r.data;
      });
      return { ok: true as const, data };
    }),
};
export { DEMO_PATIENT_NAME };
export { patientId };
