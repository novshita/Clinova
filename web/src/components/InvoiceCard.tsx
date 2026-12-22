"use client";
import { useState } from "react";
import { balanceOf, paidOf, paymentsFor, rupees, totalOf } from "@/lib/billing";
import { actions, useStore } from "@/lib/store";
import type { Invoice, Payment } from "@/lib/types";
import { btn, btnPrimary, useRun } from "./queue-ui";

// Status is never colour alone: icon plus label.
const STATUS = {
  PAID: { icon: "✔", label: "Paid", cls: "bg-emerald-100 text-emerald-900" },
  PARTIAL: { icon: "◐", label: "Part-paid", cls: "bg-amber-100 text-amber-900" },
  UNPAID: { icon: "●", label: "Unpaid", cls: "bg-slate-200 text-slate-800" },
};

export function InvoiceStatus({ status }: { status: Invoice["status"] }) {
  const m = STATUS[status];
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${m.cls}`}><span aria-hidden>{m.icon}</span>{m.label}</span>;
}

/** Read-only lines and totals; used by reception and by the patient's visit page. */
export function InvoiceTable({ inv }: { inv: Invoice }) {
  const data = useStore((s) => s.data)!;
  const paid = paidOf(data, inv.id);
  return (
    <table className="w-full text-sm">
      <caption className="sr-only">Invoice lines</caption>
      <tbody>
        {inv.lines.map((l, i) => (
          <tr key={i}>
            <td className="py-0.5">{l.description}{l.quantity > 1 && <span className="text-slate-500"> × {l.quantity}</span>}</td>
            <td className="py-0.5 text-right">{rupees(l.quantity * l.unitPrice)}</td>
          </tr>
        ))}
        <tr className="border-t border-slate-100 text-slate-600"><td>Tax</td><td className="text-right">{rupees(inv.tax)}</td></tr>
        <tr className="font-semibold"><td>Total</td><td className="text-right">{rupees(totalOf(inv))}</td></tr>
        {paid > 0 && <tr className="text-slate-600"><td>Paid</td><td className="text-right">{rupees(paid)}</td></tr>}
        {inv.status !== "PAID" && paid > 0 && <tr className="font-medium"><td>Balance</td><td className="text-right">{rupees(totalOf(inv) - paid)}</td></tr>}
      </tbody>
    </table>
  );
}

const input = "rounded-lg border border-slate-300 px-3 py-1.5 text-sm";

export function InvoiceCard({ inv }: { inv: Invoice }) {
  const data = useStore((s) => s.data)!;
  const { run, alert } = useRun();
  const doctor = data.doctors.find((d) => d.id === inv.doctorId);
  const balance = balanceOf(data, inv);
  const payments = paymentsFor(data, inv.id);
  const [line, setLine] = useState({ description: "", quantity: "1", unitPrice: "" });
  const [pay, setPay] = useState<{ method: Payment["method"]; amount: string; gateway: boolean } | null>(null);
  const locked = payments.some((p) => p.status === "SUCCESS");

  async function addLine(e: React.FormEvent) {
    e.preventDefault();
    const r = await run(actions.addInvoiceLine(inv.id, { description: line.description, quantity: Number(line.quantity), unitPrice: Number(line.unitPrice) }));
    if (r.ok) setLine({ description: "", quantity: "1", unitPrice: "" });
  }
  async function settle(outcome: Payment["status"]) {
    if (!pay) return;
    const r = await run(actions.pay({ invoiceId: inv.id, method: pay.method, amount: Number(pay.amount), outcome }));
    if (r.ok) setPay(null);
  }
  const start = (method: Payment["method"]) => setPay({ method, amount: String(balance), gateway: false });

  return (
    <li className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-semibold">{inv.patientName}</h3>
          <p className="text-sm text-slate-600">{doctor?.name} · {inv.date}</p>
        </div>
        <InvoiceStatus status={inv.status} />
      </div>
      <InvoiceTable inv={inv} />
      {payments.length > 0 && (
        <ul className="text-xs text-slate-500 space-y-0.5">
          {payments.map((p) => (
            <li key={p.id}>{p.status === "SUCCESS" ? "✔" : "✖ Declined:"} {rupees(p.amount)} by {p.method.toLowerCase()} · {p.reference}</li>
          ))}
        </ul>
      )}
      {alert}

      {inv.status !== "PAID" && !pay && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2" role="group" aria-label={`Take payment for ${inv.patientName}`}>
            <span className="self-center text-sm text-slate-600">Take payment:</span>
            {(["CASH", "CARD", "UPI"] as const).map((m) => <button key={m} className={btn} onClick={() => start(m)}>{m === "CASH" ? "Cash" : m === "CARD" ? "Card" : "UPI"}</button>)}
          </div>
          {!locked && (
            <form onSubmit={addLine} className="flex flex-wrap items-end gap-2 text-sm">
              <label>Add charge<input className={`${input} block`} placeholder="Description" value={line.description} onChange={(e) => setLine({ ...line, description: e.target.value })} /></label>
              <label>Qty<input type="number" min={1} className={`${input} block w-16`} value={line.quantity} onChange={(e) => setLine({ ...line, quantity: e.target.value })} /></label>
              <label>Price (₹)<input type="number" min={0} className={`${input} block w-24`} value={line.unitPrice} onChange={(e) => setLine({ ...line, unitPrice: e.target.value })} /></label>
              <button className={btn}>Add</button>
            </form>
          )}
        </div>
      )}

      {pay && !pay.gateway && (
        <div className="rounded-lg bg-slate-50 p-3 space-y-2">
          <label className="block text-sm">Amount (₹), balance {rupees(balance)}
            <input type="number" min={1} max={balance} className={`${input} block`} value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} />
          </label>
          <div className="flex gap-2">
            {pay.method === "CASH"
              ? <button className={btnPrimary} onClick={() => settle("SUCCESS")}>Record cash payment</button>
              : <button className={btnPrimary} onClick={() => setPay({ ...pay, gateway: true })}>Continue to {pay.method === "CARD" ? "card" : "UPI"} payment</button>}
            <button className={btn} onClick={() => setPay(null)}>Cancel</button>
          </div>
        </div>
      )}

      {pay?.gateway && (
        <div className="rounded-lg border border-dashed border-slate-400 bg-slate-50 p-3 space-y-2" role="group" aria-label="Mock payment gateway">
          <p className="text-sm font-medium">Mock payment gateway (test mode)</p>
          <p className="text-sm text-slate-600">Charging {rupees(Number(pay.amount))} by {pay.method === "CARD" ? "card" : "UPI"}. No real money moves. Pick the outcome to simulate.</p>
          <div className="flex gap-2">
            <button className={btnPrimary} onClick={() => settle("SUCCESS")}>Simulate approved</button>
            <button className={btn} onClick={() => settle("FAILED")}>Simulate declined</button>
          </div>
        </div>
      )}
    </li>
  );
}
