import type { Result } from "./booking";
import type { Data, Invoice, InvoiceLine, Payment } from "./types";

export const TAX_RATE = 0.05; // demo rate; shown as "Tax" on every invoice
// shortcut: whole rupees only, no paise; switch to integer paise if fractional amounts are ever needed

const fail = (code: Extract<Result, { ok: false }>["code"], message: string) => ({ ok: false as const, code, message });

export const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;
export const subtotalOf = (lines: InvoiceLine[]) => lines.reduce((s, l) => s + l.quantity * l.unitPrice, 0);
const taxOf = (lines: InvoiceLine[]) => Math.round(subtotalOf(lines) * TAX_RATE);
export const totalOf = (inv: Pick<Invoice, "lines" | "tax">) => subtotalOf(inv.lines) + inv.tax;
export const paymentsFor = (d: Data, invoiceId: string) => d.payments.filter((p) => p.invoiceId === invoiceId);
export const paidOf = (d: Data, invoiceId: string) =>
  paymentsFor(d, invoiceId).filter((p) => p.status === "SUCCESS").reduce((s, p) => s + p.amount, 0);
export const balanceOf = (d: Data, inv: Invoice) => totalOf(inv) - paidOf(d, inv.id);
export const invoiceForVisit = (d: Data, visitId: string) => d.invoices.find((i) => i.visitId === visitId);

/** One invoice per visit, created when the visit finishes. Safe to call twice. */
export function createInvoice(d: Data, visitId: string, now: number): Data {
  const visit = d.visits.find((v) => v.id === visitId);
  const doctor = visit && d.doctors.find((x) => x.id === visit.doctorId);
  if (!visit || !doctor || invoiceForVisit(d, visitId)) return d;
  const lines: InvoiceLine[] = [{ description: `Consultation: ${doctor.name}`, quantity: 1, unitPrice: doctor.fee }];
  const invoice: Invoice = {
    id: crypto.randomUUID(), visitId, patientId: visit.patientId, patientName: visit.patientName, doctorId: visit.doctorId,
    date: visit.date, lines, tax: taxOf(lines), status: "UNPAID", issuedAt: now,
  };
  return { ...d, invoices: [...d.invoices, invoice] };
}

export function addLine(d: Data, invoiceId: string, line: InvoiceLine): Result {
  const inv = d.invoices.find((i) => i.id === invoiceId);
  if (!inv) return fail("NOT_FOUND", "Invoice not found.");
  if (paymentsFor(d, invoiceId).some((p) => p.status === "SUCCESS")) return fail("BAD_STATE", "This invoice already has a payment and can no longer change.");
  if (!line.description.trim()) return fail("BAD_STATE", "Describe the charge.");
  if (!Number.isInteger(line.quantity) || line.quantity < 1 || !Number.isInteger(line.unitPrice) || line.unitPrice < 0)
    return fail("BAD_STATE", "Quantity and price must be whole numbers.");
  const lines = [...inv.lines, { ...line, description: line.description.trim() }];
  return { ok: true, data: { ...d, invoices: d.invoices.map((i) => (i.id === inv.id ? { ...i, lines, tax: taxOf(lines) } : i)) } };
}

export type PayInput = { invoiceId: string; method: Payment["method"]; amount: number; outcome: Payment["status"] };

/** Records a payment attempt. A failed attempt is kept on record but changes nothing else. */
export function recordPayment(d: Data, i: PayInput, now: number): Result<{ payment: Payment }> {
  const inv = d.invoices.find((x) => x.id === i.invoiceId);
  if (!inv) return fail("NOT_FOUND", "Invoice not found.");
  if (inv.status === "PAID") return fail("BAD_STATE", "This invoice is already paid.");
  if (!Number.isInteger(i.amount) || i.amount < 1) return fail("BAD_STATE", "Enter a whole-rupee amount.");
  const balance = balanceOf(d, inv);
  if (i.amount > balance) return fail("BAD_STATE", `That is more than the balance of ${rupees(balance)}.`);
  const reference = `${i.method === "CASH" ? "CASH" : "MOCK"}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const payment: Payment = { id: crypto.randomUUID(), invoiceId: inv.id, method: i.method, amount: i.amount, status: i.outcome, reference, paidAt: now };
  let next: Data = { ...d, payments: [...d.payments, payment] };
  if (i.outcome === "SUCCESS") {
    const settled = i.amount === balance;
    next = { ...next, invoices: next.invoices.map((x) => (x.id === inv.id ? { ...x, status: settled ? "PAID" : "PARTIAL", paidAt: settled ? now : undefined } : x)) };
  }
  return { ok: true, data: next, payment };
}

/* ---------- daily report ---------- */

export function dailyReport(d: Data, date: string) {
  const day = d.tokens.filter((t) => t.date === date);
  const invoices = d.invoices.filter((i) => i.date === date);
  const ids = new Set(invoices.map((i) => i.id));
  const ok = d.payments.filter((p) => p.status === "SUCCESS" && ids.has(p.invoiceId));
  const mins = (t: { startedAt?: number; completedAt?: number }) => ((t.completedAt ?? 0) - (t.startedAt ?? 0)) / 60_000;

  const perDoctor = d.doctors.map((doc) => {
    const done = day.filter((t) => t.doctorId === doc.id && t.status === "COMPLETED");
    const inv = invoices.filter((i) => i.doctorId === doc.id);
    return {
      doctor: doc,
      seen: done.length,
      noShows: day.filter((t) => t.doctorId === doc.id && t.status === "NO_SHOW").length,
      avgMinutes: done.length ? done.reduce((s, t) => s + mins(t), 0) / done.length : 0,
      invoiced: inv.reduce((s, i) => s + totalOf(i), 0),
      collected: ok.filter((p) => inv.some((i) => i.id === p.invoiceId)).reduce((s, p) => s + p.amount, 0),
    };
  });
  const invoiced = perDoctor.reduce((s, x) => s + x.invoiced, 0);
  const collected = ok.reduce((s, p) => s + p.amount, 0);
  return {
    seen: day.filter((t) => t.status === "COMPLETED").length,
    noShows: day.filter((t) => t.status === "NO_SHOW").length,
    stillWaiting: day.filter((t) => t.status === "WAITING" || t.status === "CALLED" || t.status === "IN_CONSULTATION").length,
    invoiced,
    collected,
    outstanding: invoiced - collected,
    failedPayments: d.payments.filter((p) => p.status === "FAILED" && ids.has(p.invoiceId)).length,
    byMethod: (["CASH", "CARD", "UPI"] as const).map((m) => ({ method: m, amount: ok.filter((p) => p.method === m).reduce((s, p) => s + p.amount, 0) })),
    perDoctor,
  };
}
