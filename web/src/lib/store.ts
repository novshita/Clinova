"use client";
import { create } from "zustand";
import { cancelAppointment, confirmLock, lockSlot, rescheduleAppointment, type Result } from "./booking";
import * as b from "./billing";
import * as q from "./queue";
import * as rx from "./rx";
import { DEMO_PATIENT_ID, DEMO_PATIENT_NAME, SAMPLE_PATIENTS, seedData } from "./seed";
import { localDate } from "./slots";
import { DataSchema, type Data, type DoctorStatus, type InvoiceLine, type Prescription, type PreVisit } from "./types";

export type Role = "patient" | "reception" | "doctor";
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
  doctorId: string; // which doctor this tab acts as in the doctor role
};

export const useStore = create<UI>(() => ({ data: null, now: Date.now(), date: localDate(Date.now()), rescheduleId: null, role: "patient", doctorId: "d1" }));

export function initStore() {
  const role = sessionStorage.getItem(ROLE_KEY) as Role | null;
  useStore.setState({ data: load(), now: Date.now(), role: role ?? "patient", doctorId: sessionStorage.getItem(DOCTOR_KEY) ?? "d1" });
  const onStorage = (e: StorageEvent) => e.key === KEY && useStore.setState({ data: load() });
  const tick = setInterval(() => {
    const now = Date.now();
    useStore.setState({ now });
    // a called patient who has not shown up in 3 minutes is skipped; re-checked under the lock, so tabs cannot double-skip
    const { data } = useStore.getState();
    if (data && q.overdueCalled(data, now).length) void mutate((d, n) => q.autoSkip(d, n));
  }, 1000);
  window.addEventListener("storage", onStorage);
  return () => {
    clearInterval(tick);
    window.removeEventListener("storage", onStorage);
  };
}

// Read-modify-write under a cross-tab lock, so two tabs can never both win a slot.
async function mutate<T extends object>(fn: (d: Data, now: number) => Result<T>): Promise<Result<T>> {
  const work = () => {
    const r = fn(load(), Date.now());
    if (r.ok) {
      localStorage.setItem(KEY, JSON.stringify(r.data));
      useStore.setState({ data: r.data });
    }
    return r;
  };
  return navigator.locks ? navigator.locks.request("clinova-data", work) : work();
}

const patientId = DEMO_PATIENT_ID;
export const actions = {
  lock: (doctorId: string, slotStart: string) => mutate((d, now) => lockSlot(d, { doctorId, slotStart, patientId }, now)),
  confirm: (appointmentId: string, preVisit: PreVisit) => mutate((d, now) => confirmLock(d, { appointmentId, patientId, preVisit }, now)),
  cancel: (id: string) => mutate((d) => cancelAppointment(d, { id, patientId })),
  reschedule: (id: string, slotStart: string) => mutate((d, now) => rescheduleAppointment(d, { id, patientId, slotStart }, now)),
  setDate: (date: string) => useStore.setState({ date }),
  setRescheduleId: (rescheduleId: string | null) => useStore.setState({ rescheduleId }),
  setRole: (role: Role) => {
    sessionStorage.setItem(ROLE_KEY, role);
    useStore.setState({ role });
  },
  setDoctorId: (doctorId: string) => {
    sessionStorage.setItem(DOCTOR_KEY, doctorId);
    useStore.setState({ doctorId });
  },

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
