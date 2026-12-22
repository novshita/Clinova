import { describe, expect, it } from "vitest";
import type { Result } from "./booking";
import { addLine, balanceOf, createInvoice, dailyReport, invoiceForVisit, paidOf, recordPayment, totalOf } from "./billing";
import { callNext, completeToken, issueToken, startConsultation } from "./queue";
import { seedData } from "./seed";
import type { Data } from "./types";

const NOW = new Date(2027, 0, 4, 9, 0).getTime();
const MIN = 60_000;
const date = "2027-01-04";
function must<T extends object>(r: Result<T>): Extract<Result<T>, { ok: true }> {
  if (!r.ok) throw new Error(r.message);
  return r;
}
/** A walk-in seen by Dr. Asha Rao (fee 500) and finished 10 minutes later. */
function finishedVisit(d0: Data = seedData(), name = "P", at = NOW) {
  let d = must(issueToken(d0, { doctorId: "d1", type: "WALK_IN", patientName: name, patientId: "pat1", reason: "", allergies: "" }, at)).data;
  const c = must(callNext(d, "d1", at));
  const s = must(startConsultation(c.data, c.token.id, at));
  d = must(completeToken(s.data, c.token.id, at + 10 * MIN)).data;
  return { d, visitId: s.visit.id };
}

describe("invoice", () => {
  it("finishing a visit raises one invoice: fee plus tax, unpaid", () => {
    const { d, visitId } = finishedVisit();
    const inv = invoiceForVisit(d, visitId)!;
    expect(inv.lines).toEqual([{ description: "Consultation: Dr. Asha Rao", quantity: 1, unitPrice: 500 }]);
    expect([inv.tax, totalOf(inv), inv.status]).toEqual([25, 525, "UNPAID"]);
    expect(createInvoice(d, visitId, NOW).invoices).toHaveLength(1); // idempotent
  });

  it("extra lines change subtotal and tax, until a payment lands", () => {
    const { d, visitId } = finishedVisit();
    const inv = invoiceForVisit(d, visitId)!;
    const more = must(addLine(d, inv.id, { description: "Dressing", quantity: 2, unitPrice: 100 }));
    expect(totalOf(invoiceForVisit(more.data, visitId)!)).toBe(735); // 700 + 5%
    expect(addLine(d, inv.id, { description: " ", quantity: 1, unitPrice: 1 }).ok).toBe(false);
    expect(addLine(d, inv.id, { description: "x", quantity: 1.5, unitPrice: 1 }).ok).toBe(false);
    const paid = must(recordPayment(more.data, { invoiceId: inv.id, method: "CASH", amount: 100, outcome: "SUCCESS" }, NOW));
    expect(addLine(paid.data, inv.id, { description: "Late", quantity: 1, unitPrice: 1 }).ok).toBe(false);
  });
});

describe("payments", () => {
  it("part payment then the rest settles the invoice", () => {
    const { d, visitId } = finishedVisit();
    const inv = invoiceForVisit(d, visitId)!;
    const a = must(recordPayment(d, { invoiceId: inv.id, method: "UPI", amount: 200, outcome: "SUCCESS" }, NOW));
    expect(invoiceForVisit(a.data, visitId)!.status).toBe("PARTIAL");
    expect(balanceOf(a.data, invoiceForVisit(a.data, visitId)!)).toBe(325);
    const b = must(recordPayment(a.data, { invoiceId: inv.id, method: "CASH", amount: 325, outcome: "SUCCESS" }, NOW + 1));
    const done = invoiceForVisit(b.data, visitId)!;
    expect([done.status, done.paidAt, paidOf(b.data, inv.id)]).toEqual(["PAID", NOW + 1, 525]);
    expect(recordPayment(b.data, { invoiceId: inv.id, method: "CASH", amount: 1, outcome: "SUCCESS" }, NOW).ok).toBe(false);
  });

  it("rejects overpayment, zero and fractional amounts", () => {
    const { d, visitId } = finishedVisit();
    const id = invoiceForVisit(d, visitId)!.id;
    for (const amount of [526, 0, -5, 10.5]) expect(recordPayment(d, { invoiceId: id, method: "CASH", amount, outcome: "SUCCESS" }, NOW).ok).toBe(false);
  });

  it("a declined card payment is recorded but the invoice stays unpaid", () => {
    const { d, visitId } = finishedVisit();
    const id = invoiceForVisit(d, visitId)!.id;
    const r = must(recordPayment(d, { invoiceId: id, method: "CARD", amount: 525, outcome: "FAILED" }, NOW));
    expect(r.payment.status).toBe("FAILED");
    expect(r.payment.reference).toMatch(/^MOCK-/);
    expect(invoiceForVisit(r.data, visitId)!.status).toBe("UNPAID");
    expect(paidOf(r.data, id)).toBe(0);
    expect(must(recordPayment(r.data, { invoiceId: id, method: "CARD", amount: 525, outcome: "SUCCESS" }, NOW)).data.invoices[0].status).toBe("PAID");
  });
});

describe("daily report", () => {
  it("adds up seen patients, invoiced, collected and outstanding per day", () => {
    let { d } = finishedVisit(seedData(), "A");
    d = finishedVisit(d, "B", NOW + 30 * MIN).d;
    const [first] = d.invoices;
    d = must(recordPayment(d, { invoiceId: first.id, method: "CARD", amount: 525, outcome: "SUCCESS" }, NOW)).data;
    d = must(recordPayment(d, { invoiceId: d.invoices[1].id, method: "UPI", amount: 100, outcome: "SUCCESS" }, NOW)).data;
    d = must(recordPayment(d, { invoiceId: d.invoices[1].id, method: "UPI", amount: 50, outcome: "FAILED" }, NOW)).data;

    const r = dailyReport(d, date);
    expect([r.seen, r.invoiced, r.collected, r.outstanding, r.failedPayments]).toEqual([2, 1050, 625, 425, 1]);
    expect(r.byMethod).toEqual([{ method: "CASH", amount: 0 }, { method: "CARD", amount: 525 }, { method: "UPI", amount: 100 }]);
    expect(r.perDoctor[0]).toMatchObject({ seen: 2, invoiced: 1050, collected: 625, avgMinutes: 10 });
    expect(dailyReport(d, "2027-01-05")).toMatchObject({ seen: 0, invoiced: 0, collected: 0 });
  });
});
