import type { Result } from "./booking";
import { MEDICINES, medicineById, type Medicine } from "./medicines";
import type { AuditEntry, Data, Prescription, RxItem, Visit } from "./types";

const fail = (code: Extract<Result, { ok: false }>["code"], message: string) => ({ ok: false as const, code, message });

/* ---------- plain-language text (English + Hindi) ---------- */

const FREQ = {
  OD: { en: "once a day", hi: "दिन में एक बार" },
  BD: { en: "morning and night", hi: "सुबह और रात" },
  TDS: { en: "morning, afternoon and night", hi: "सुबह, दोपहर और रात" },
  SOS: { en: "only when needed", hi: "ज़रूरत पड़ने पर" },
};
const TIMING = {
  AFTER_FOOD: { en: "after food", hi: "खाने के बाद" },
  BEFORE_FOOD: { en: "before food", hi: "खाने से पहले" },
  ANY: { en: "", hi: "" },
};
const UNIT_HI = { tablet: "टैबलेट", capsule: "कैप्सूल", syrup: "ml" };

export const FREQUENCIES = Object.keys(FREQ) as RxItem["frequency"][];
export const frequencyLabel = (f: RxItem["frequency"]) => FREQ[f].en;
export const timingLabel = (t: RxItem["timing"]) => TIMING[t].en || "any time";

export function plainText(item: RxItem): { en: string; hi: string } {
  const med = medicineById(item.medicineId);
  const form = med?.form ?? "tablet";
  const name = `${med?.name ?? item.medicineId} ${item.strength}`;
  const unitEn = form === "syrup" ? "ml" : `${form}${item.qty > 1 ? "s" : ""}`;
  const days = item.durationDays;
  const t = TIMING[item.timing];
  const f = FREQ[item.frequency];
  const extra = item.notes.trim();
  return {
    en: `${name}: Take ${item.qty} ${unitEn}${t.en ? ` ${t.en}` : ""}, ${f.en}, for ${days} day${days > 1 ? "s" : ""}.${extra ? ` ${extra}` : ""}`,
    hi: `${name}: ${t.hi ? `${t.hi} ` : ""}${item.qty} ${UNIT_HI[form]}, ${f.hi}, ${days} दिन तक लें।${extra ? ` ${extra}` : ""}`,
  };
}

/* ---------- safety checks ---------- */

export type Warning = { key: string; kind: "ALLERGY" | "INTERACTION" | "DUPLICATE"; message: string };

const INTERACTIONS: [string, string, string][] = [
  ["nsaid", "anticoagulant", "NSAIDs with anticoagulants raise bleeding risk."],
  ["antiplatelet", "anticoagulant", "Antiplatelet with anticoagulant raises bleeding risk."],
  ["nsaid", "ace-inhibitor", "NSAIDs can blunt ACE inhibitors and strain the kidneys."],
];

const currentMedicineList = (text: string): Medicine[] => {
  const t = text.toLowerCase();
  return MEDICINES.filter((x) => t.includes(x.generic) || t.includes(x.name.toLowerCase()));
};

/** Allergy, interaction and duplicate-therapy warnings. Warnings never block; they must be acknowledged. */
export function checkRx(items: RxItem[], allergies: string, currentMedicines: string): Warning[] {
  const out: Warning[] = [];
  const meds = items.map((i) => medicineById(i.medicineId)).filter((x): x is Medicine => !!x);
  const allergyList = allergies.toLowerCase().split(/[,;\n]/).map((a) => a.trim()).filter(Boolean);

  for (const med of meds)
    for (const a of allergyList)
      if (med.allergyTags.some((t) => a.includes(t)) || a.includes(med.generic))
        out.push({ key: `ALLERGY:${med.id}:${a}`, kind: "ALLERGY", message: `${med.name}: patient reports an allergy to "${a}".` });

  // pairs where at least one side is newly prescribed (current-vs-current is not our business)
  const current = currentMedicineList(currentMedicines);
  const all = [...meds.map((med) => ({ med, now: true })), ...current.map((med) => ({ med, now: false }))];
  for (let i = 0; i < all.length; i++)
    for (let j = i + 1; j < all.length; j++) {
      const [a, b] = [all[i], all[j]];
      if (!a.now && !b.now) continue;
      const pair = [a.med.id, b.med.id].sort().join(":");
      const names = `${a.med.name} and ${b.med.name}`;
      if (a.med.class === b.med.class) out.push({ key: `DUPLICATE:${pair}`, kind: "DUPLICATE", message: `${names}: duplicate therapy (${a.med.class}).` });
      for (const [x, y, text] of INTERACTIONS)
        if ((a.med.tags.includes(x) && b.med.tags.includes(y)) || (a.med.tags.includes(y) && b.med.tags.includes(x)))
          out.push({ key: `INTERACTION:${pair}`, kind: "INTERACTION", message: `${names}: ${text}` });
    }
  return [...new Map(out.map((w) => [w.key, w])).values()];
}

/* ---------- lookups ---------- */

export const prescriptionsFor = (d: Data, visitId: string) =>
  d.prescriptions.filter((p) => p.visitId === visitId).sort((a, b) => b.version - a.version);
export const latestRx = (d: Data, visitId: string): Prescription | undefined => prescriptionsFor(d, visitId)[0];
export const latestIssued = (d: Data, visitId: string) => prescriptionsFor(d, visitId).find((p) => p.status === "ISSUED");
export const isSuperseded = (d: Data, p: Prescription) =>
  p.status === "ISSUED" && d.prescriptions.some((x) => x.visitId === p.visitId && x.status === "ISSUED" && x.version > p.version);

/** Earlier finished visits of the same patient, newest first, each with its latest issued prescription. */
export function historyFor(d: Data, patientId: string | undefined, excludeVisitId?: string) {
  if (!patientId) return [];
  return d.visits
    .filter((v) => v.patientId === patientId && v.completedAt && v.id !== excludeVisitId)
    .sort((a, b) => b.startedAt - a.startedAt)
    .map((visit) => ({ visit, rx: latestIssued(d, visit.id) }));
}

/* ---------- transitions ---------- */

// a draft never carries frozen plain-language text; issuing writes it
const bare = (i: RxItem): RxItem => ({ ...i, plain: undefined });

const audit = (d: Data, a: Omit<AuditEntry, "id">): Data => ({ ...d, audit: [...d.audit, { id: crypto.randomUUID(), ...a }] });

export type Work = {
  visit: Partial<Pick<Visit, "notes" | "vitals" | "allergies" | "currentMedicines" | "followUpDate">>;
  items: RxItem[];
  acked: string[];
};

/** Saves notes/vitals and the draft prescription. Acknowledgements are logged the moment they are saved. */
export function saveWork(d0: Data, visitId: string, w: Work, now: number): Result<{ prescription?: Prescription }> {
  const visit = d0.visits.find((v) => v.id === visitId);
  if (!visit) return fail("NOT_FOUND", "Visit not found.");
  const patched: Visit = { ...visit, ...w.visit };
  let d: Data = { ...d0, visits: d0.visits.map((v) => (v.id === visitId ? patched : v)) };

  const latest = latestRx(d, visitId);
  if (latest?.status === "ISSUED") return { ok: true, data: d, prescription: latest }; // immutable: only visit notes change
  if (!latest && w.items.length === 0) return { ok: true, data: d };

  const current = new Set(checkRx(w.items, patched.allergies, patched.currentMedicines).map((x) => x.key));
  const acked = w.acked.filter((k) => current.has(k)); // drop acknowledgements of warnings that no longer apply
  const prescription: Prescription = {
    id: latest?.id ?? crypto.randomUUID(),
    visitId,
    doctorId: visit.doctorId,
    version: latest?.version ?? 1,
    status: "DRAFT",
    items: w.items.map(bare),
    ackedWarnings: acked,
    createdAt: latest?.createdAt ?? now,
  };
  d = { ...d, prescriptions: [...d.prescriptions.filter((p) => p.id !== prescription.id), prescription] };
  for (const key of acked.filter((k) => !(latest?.ackedWarnings ?? []).includes(k)))
    d = audit(d, { at: now, actor: `doctor:${visit.doctorId}`, action: "WARNING_ACKNOWLEDGED", entity: "prescription", entityId: prescription.id, detail: key });
  return { ok: true, data: d, prescription };
}

export function issue(d: Data, visitId: string, now: number): Result<{ prescription: Prescription }> {
  const visit = d.visits.find((v) => v.id === visitId);
  const rx = latestRx(d, visitId);
  if (!visit || !rx) return fail("NOT_FOUND", "No prescription to issue.");
  if (rx.status !== "DRAFT") return fail("BAD_STATE", "This prescription is already issued.");
  if (rx.items.length === 0) return fail("BAD_STATE", "Add at least one medicine.");
  const missing = checkRx(rx.items, visit.allergies, visit.currentMedicines).filter((w) => !rx.ackedWarnings.includes(w.key));
  if (missing.length) return fail("BAD_STATE", `Acknowledge every warning before issuing (${missing.length} left).`);
  const prescription: Prescription = { ...rx, status: "ISSUED", issuedAt: now, items: rx.items.map((i) => ({ ...i, plain: plainText(i) })) };
  const next = audit({ ...d, prescriptions: d.prescriptions.map((p) => (p.id === rx.id ? prescription : p)) }, {
    at: now, actor: `doctor:${visit.doctorId}`, action: "PRESCRIPTION_ISSUED", entity: "prescription", entityId: rx.id, detail: `v${rx.version}, ${rx.items.length} item(s)`,
  });
  return { ok: true, data: next, prescription };
}

/** Issued prescriptions never change; an edit starts a new draft version. */
export function revise(d: Data, visitId: string, now: number): Result<{ prescription: Prescription }> {
  const rx = latestRx(d, visitId);
  if (!rx || rx.status !== "ISSUED") return fail("BAD_STATE", "Only an issued prescription can be revised.");
  const prescription: Prescription = {
    id: crypto.randomUUID(), visitId, doctorId: rx.doctorId, version: rx.version + 1, status: "DRAFT",
    items: rx.items.map(bare), ackedWarnings: [], createdAt: now,
  };
  const next = audit({ ...d, prescriptions: [...d.prescriptions, prescription] }, {
    at: now, actor: `doctor:${rx.doctorId}`, action: "PRESCRIPTION_REVISED", entity: "prescription", entityId: prescription.id, detail: `v${rx.version} -> v${prescription.version}`,
  });
  return { ok: true, data: next, prescription };
}
