import { describe, expect, it } from "vitest";
import type { Result } from "./booking";
import { callNext, completeToken, issueToken, startConsultation } from "./queue";
import { checkRx, historyFor, isSuperseded, issue, latestIssued, latestRx, plainText, revise, saveWork } from "./rx";
import { seedData } from "./seed";
import type { Data, RxItem } from "./types";

const NOW = new Date(2027, 0, 4, 9, 0).getTime();
const item = (medicineId: string, over: Partial<RxItem> = {}): RxItem => ({
  medicineId, strength: "500 mg", qty: 1, frequency: "BD", timing: "AFTER_FOOD", durationDays: 5, notes: "", ...over,
});
function must<T extends object>(r: Result<T>): Extract<Result<T>, { ok: true }> {
  if (!r.ok) throw new Error(r.message);
  return r;
}
/** A started consultation for a walk-in with the given allergies / current medicines. */
function visitWith(allergies = "", currentMedicines = "") {
  let d: Data = must(issueToken(seedData(), { doctorId: "d1", type: "WALK_IN", patientName: "P", patientId: "pat1", reason: "cough", allergies }, NOW)).data;
  const c = must(callNext(d, "d1", NOW));
  const s = must(startConsultation(c.data, c.token.id, NOW));
  d = s.data;
  d = must(saveWork(d, s.visit.id, { visit: { currentMedicines }, items: [], acked: [] }, NOW)).data;
  return { d, visitId: s.visit.id, tokenId: c.token.id };
}

describe("plain language", () => {
  it("renders the spec example in English and Hindi", () => {
    const p = plainText(item("paracetamol", { strength: "500 mg" }));
    expect(p.en).toBe("Paracetamol 500 mg: Take 1 tablet after food, morning and night, for 5 days.");
    expect(p.hi).toBe("Paracetamol 500 mg: खाने के बाद 1 टैबलेट, सुबह और रात, 5 दिन तक लें।");
  });
  it("pluralises and handles syrup in ml", () => {
    expect(plainText(item("paracetamol", { qty: 2, durationDays: 1 })).en).toContain("2 tablets");
    expect(plainText(item("dextromethorphan", { qty: 5, strength: "10 mg/5 ml", timing: "ANY" })).en).toContain("Take 5 ml, morning");
  });
});

describe("warnings", () => {
  it("flags allergy by ingredient family", () => {
    expect(checkRx([item("amoxicillin")], "Penicillin", "").map((w) => w.kind)).toEqual(["ALLERGY"]);
    expect(checkRx([item("cotrimoxazole")], "Sulfa drugs", "").map((w) => w.kind)).toEqual(["ALLERGY"]);
    expect(checkRx([item("paracetamol")], "Penicillin", "")).toEqual([]);
  });
  it("flags an interaction with the patient's current medicine", () => {
    const w = checkRx([item("ibuprofen")], "", "taking Warfarin 2mg daily");
    expect(w.map((x) => x.kind)).toEqual(["INTERACTION"]);
  });
  it("flags interaction and duplicate within the prescription", () => {
    expect(checkRx([item("ibuprofen"), item("enalapril")], "", "").map((w) => w.kind)).toEqual(["INTERACTION"]);
    expect(checkRx([item("ibuprofen"), item("diclofenac")], "", "").map((w) => w.kind)).toEqual(["DUPLICATE"]);
  });
  it("does not warn about two medicines the patient already takes", () => {
    expect(checkRx([item("paracetamol")], "", "warfarin and ibuprofen")).toEqual([]);
  });
  it("has stable keys", () => {
    expect(checkRx([item("ibuprofen"), item("warfarin")], "", "")[0].key).toBe(checkRx([item("warfarin"), item("ibuprofen")], "", "")[0].key);
  });
});

describe("issuing", () => {
  it("cannot issue an empty or unacknowledged prescription; acknowledgements are logged", () => {
    const { d, visitId } = visitWith("Penicillin");
    expect(issue(must(saveWork(d, visitId, { visit: {}, items: [], acked: [] }, NOW)).data, visitId, NOW).ok).toBe(false);

    const items = [item("amoxicillin")];
    const draft = must(saveWork(d, visitId, { visit: {}, items, acked: [] }, NOW));
    const blocked = issue(draft.data, visitId, NOW);
    expect(!blocked.ok && blocked.message).toMatch(/Acknowledge every warning/);

    const key = checkRx(items, "Penicillin", "")[0].key;
    const acked = must(saveWork(draft.data, visitId, { visit: {}, items, acked: [key] }, NOW));
    expect(acked.data.audit.map((a) => a.action)).toEqual(["WARNING_ACKNOWLEDGED"]);
    const done = must(issue(acked.data, visitId, NOW));
    expect(done.prescription.status).toBe("ISSUED");
    expect(done.prescription.items[0].plain?.en).toContain("Amoxicillin");
    expect(done.data.audit.at(-1)?.action).toBe("PRESCRIPTION_ISSUED");
  });

  it("drops an acknowledgement once its warning no longer applies", () => {
    const { d, visitId } = visitWith("Penicillin");
    const key = checkRx([item("amoxicillin")], "Penicillin", "")[0].key;
    const r = must(saveWork(d, visitId, { visit: {}, items: [item("paracetamol")], acked: [key] }, NOW));
    expect(r.prescription?.ackedWarnings).toEqual([]);
  });

  it("an issued prescription is immutable; revising creates v2 and supersedes v1", () => {
    const { d, visitId } = visitWith();
    let x = must(saveWork(d, visitId, { visit: {}, items: [item("paracetamol")], acked: [] }, NOW)).data;
    x = must(issue(x, visitId, NOW)).data;
    const v1 = latestRx(x, visitId)!;
    // trying to change items on an issued prescription changes nothing
    x = must(saveWork(x, visitId, { visit: { notes: "n" }, items: [item("ibuprofen")], acked: [] }, NOW)).data;
    expect(latestRx(x, visitId)!.items[0].medicineId).toBe("paracetamol");
    expect(x.visits.find((v) => v.id === visitId)!.notes).toBe("n");

    x = must(revise(x, visitId, NOW + 1000)).data;
    const v2 = latestRx(x, visitId)!;
    expect([v2.version, v2.status]).toEqual([2, "DRAFT"]);
    x = must(saveWork(x, visitId, { visit: {}, items: [item("ibuprofen")], acked: [] }, NOW)).data;
    expect(latestIssued(x, visitId)!.version).toBe(1);
    x = must(issue(x, visitId, NOW + 2000)).data;
    expect(isSuperseded(x, x.prescriptions.find((p) => p.id === v1.id)!)).toBe(true);
    expect(latestIssued(x, visitId)!.version).toBe(2);
    expect(revise(must(saveWork(x, visitId, { visit: {}, items: [], acked: [] }, NOW)).data, visitId, NOW).ok).toBe(true);
  });
});

describe("visit lifecycle", () => {
  it("finishing is blocked by an unissued draft, then history shows the visit", () => {
    const { d, visitId, tokenId } = visitWith();
    const draft = must(saveWork(d, visitId, { visit: {}, items: [item("paracetamol")], acked: [] }, NOW)).data;
    expect(completeToken(draft, tokenId, NOW).ok).toBe(false);
    const issued = must(issue(draft, visitId, NOW)).data;
    const done = must(completeToken(issued, tokenId, NOW + 60_000)).data;
    const h = historyFor(done, "pat1");
    expect(h).toHaveLength(1);
    expect(h[0].rx?.status).toBe("ISSUED");
    expect(historyFor(done, "pat1", visitId)).toHaveLength(0);
    expect(historyFor(done, undefined)).toEqual([]);
  });
  it("a visit with no prescription can be finished", () => {
    const { d, tokenId } = visitWith();
    expect(completeToken(d, tokenId, NOW).ok).toBe(true);
  });
});
