import { describe, expect, it } from "vitest";
import type { Result } from "./booking";
import { autoSkip, callNext, CALL_TIMEOUT_MS, checkIn, completeToken, estimateFor, issueToken, queueFor, recallToken, setDoctorStatus, skipToken, startConsultation, tokenLabel, type IssueInput } from "./queue";
import { seedData } from "./seed";
import type { Data, Token } from "./types";

const MIN = 60_000;
const NOW = new Date(2027, 0, 4, 9, 0).getTime(); // Monday 09:00
const date = "2027-01-04";
const base = { doctorId: "d1", patientName: "P", reason: "", allergies: "" };

function must<T extends object>(r: Result<T>): Extract<Result<T>, { ok: true }> {
  if (!r.ok) throw new Error(r.message);
  return r;
}
function issue(d: Data, over: Partial<IssueInput>, at: number) {
  const r = must(issueToken(d, { ...base, type: "WALK_IN", ...over } as IssueInput, at));
  return { d: r.data, t: r.token };
}
const order = (d: Data, now = NOW) => queueFor(d, "d1", date, now).map((t) => t.patientName);

describe("ordering", () => {
  it("numbers tokens per doctor per day without gaps or repeats", () => {
    let d = seedData();
    const nums: number[] = [];
    for (let n = 0; n < 50; n++) {
      const r = issue(d, {}, NOW + n);
      d = r.d;
      nums.push(r.t.number);
    }
    expect(new Set(nums).size).toBe(50);
    expect(Math.max(...nums)).toBe(50);
  });

  it("walk-ins go by issue time; emergency jumps ahead of everyone waiting", () => {
    let d = seedData();
    d = issue(d, { patientName: "w1" }, NOW).d;
    d = issue(d, { patientName: "w2" }, NOW + MIN).d;
    d = issue(d, { patientName: "emg", type: "EMERGENCY" }, NOW + 2 * MIN).d;
    expect(order(d, NOW + 3 * MIN)).toEqual(["emg", "w1", "w2"]);
  });

  it("an on-time appointment is served before an earlier walk-in once its slot is due", () => {
    let d = seedData();
    d = issue(d, { patientName: "walk" }, NOW).d;
    d = issue(d, { patientName: "appt", type: "APPOINTMENT", slotStart: "2027-01-04T09:00" }, NOW + 5 * MIN).d;
    expect(order(d, NOW + 6 * MIN)).toEqual(["appt", "walk"]);
  });

  it("a walk-in fills the gap before a later appointment", () => {
    let d = seedData();
    d = issue(d, { patientName: "appt", type: "APPOINTMENT", slotStart: "2027-01-04T11:00" }, NOW).d;
    d = issue(d, { patientName: "walk" }, NOW + MIN).d;
    expect(order(d, NOW + 2 * MIN)).toEqual(["walk", "appt"]);
  });

  it("an appointment arriving past the grace window is demoted to walk-in order", () => {
    let d = seedData();
    d = issue(d, { patientName: "walk" }, NOW + 10 * MIN).d;
    d = issue(d, { patientName: "late", type: "APPOINTMENT", slotStart: "2027-01-04T09:00" }, NOW + 20 * MIN).d; // 20 min late
    expect(order(d, NOW + 21 * MIN)).toEqual(["walk", "late"]);
  });

  it("the patient in the room stays fixed even when an emergency arrives", () => {
    let d = seedData();
    d = issue(d, { patientName: "w1" }, NOW).d;
    d = must(callNext(d, "d1", NOW + MIN)).data;
    d = issue(d, { patientName: "emg", type: "EMERGENCY" }, NOW + 2 * MIN).d;
    expect(order(d, NOW + 3 * MIN)).toEqual(["w1", "emg"]);
  });
});

describe("call next / skip / recall", () => {
  it("cannot call while a patient is in the room, or when on break", () => {
    let d = seedData();
    d = issue(d, { patientName: "a" }, NOW).d;
    d = issue(d, { patientName: "b" }, NOW).d;
    d = must(callNext(d, "d1", NOW)).data;
    expect(callNext(d, "d1", NOW).ok).toBe(false);
    expect(setDoctorStatus(d, "d1", "BREAK").ok).toBe(false);
  });

  it("full visit: call -> start -> complete returns the doctor to AVAILABLE", () => {
    let d = issue(seedData(), {}, NOW).d;
    const c = must(callNext(d, "d1", NOW));
    d = must(startConsultation(c.data, c.token.id, NOW)).data;
    expect(d.doctors[0].status).toBe("IN_CONSULTATION");
    d = must(completeToken(d, c.token.id, NOW + 10 * MIN)).data;
    expect(d.doctors[0].status).toBe("AVAILABLE");
    expect(d.tokens[0].status).toBe("COMPLETED");
  });

  it("no-show after 3 min: SKIPPED, recalled after the next two tokens, second miss is NO_SHOW", () => {
    let d = seedData();
    for (const n of ["a", "b", "c", "d"]) d = issue(d, { patientName: n }, NOW).d;
    const c = must(callNext(d, "d1", NOW));
    d = must(autoSkip(c.data, NOW + CALL_TIMEOUT_MS)).data;
    expect(d.tokens.find((t) => t.id === c.token.id)!.status).toBe("SKIPPED");
    d = must(recallToken(d, c.token.id, NOW + 4 * MIN)).data;
    expect(order(d, NOW + 5 * MIN)).toEqual(["b", "c", "a", "d"]);
    // new arrivals must not push the recalled patient back
    d = issue(d, { patientName: "late-walk" }, NOW + 5 * MIN).d;
    expect(order(d, NOW + 6 * MIN)).toEqual(["b", "c", "a", "d", "late-walk"]);
    // serve b and c, then call a again after b and c are gone, miss again
    let e = d;
    for (const name of ["b", "c"]) {
      const x = must(callNext(e, "d1", NOW + 6 * MIN));
      e = must(completeToken(must(startConsultation(x.data, x.token.id, NOW)).data, x.token.id, NOW)).data;
      expect(x.token.patientName).toBe(name);
    }
    const again = must(callNext(e, "d1", NOW + 7 * MIN));
    expect(again.token.patientName).toBe("a");
    const missed = must(skipToken(again.data, again.token.id)).data;
    expect(missed.tokens.find((t) => t.id === again.token.id)!.status).toBe("NO_SHOW");
    expect(recallToken(missed, again.token.id, NOW).ok).toBe(false);
  });
});

describe("estimates and check-in", () => {
  it("uses the default duration with few visits and gives a range", () => {
    let d = seedData();
    for (const n of ["a", "b", "c"]) d = issue(d, { patientName: n }, NOW).d;
    const third = queueFor(d, "d1", date, NOW)[2];
    expect(estimateFor(d, third, NOW)).toMatchObject({ position: 2, estimate: 24 }); // 2 x default 12 min
    expect(estimateFor(d, queueFor(d, "d1", date, NOW)[0], NOW)).toMatchObject({ position: 0, estimate: 0 });
  });

  it("check-in creates one appointment token, once, only on the day", () => {
    const d = seedData();
    const appt = { id: "ap1", patientId: "p", doctorId: "d1", slotStart: "2027-01-04T10:00", slotEnd: "2027-01-04T10:12", status: "CONFIRMED" as const, createdAt: 0 };
    const withAppt = { ...d, appointments: [appt] };
    expect(checkIn(withAppt, "ap1", NOW - 24 * 60 * MIN).ok).toBe(false);
    const r = must(checkIn(withAppt, "ap1", NOW));
    expect((r.token as Token).type).toBe("APPOINTMENT");
    expect(tokenLabel(r.token)).toBe("A01");
    expect(checkIn(r.data, "ap1", NOW).ok).toBe(false);
  });

  it("refuses tokens for a doctor who is off", () => {
    const d = must(setDoctorStatus(seedData(), "d1", "OFF")).data;
    expect(issueToken(d, { ...base, type: "WALK_IN" }, NOW).ok).toBe(false);
  });
});
