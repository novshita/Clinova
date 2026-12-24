"use client";
import { useState } from "react";
import { balanceOf, paidOf, paymentsFor, rupees, totalOf } from "@/lib/billing";
import { actions, useStore } from "@/lib/store";
import type { Invoice, Payment } from "@/lib/types";
import { btn, btnPrimary, useRun } from "./queue-ui";

// Status is never colour alone: icon plus label.
const STATUS = {
  PAID: { icon: "✔", label: "Paid", cls: "chip-done" },
  PARTIAL: { icon: "◐", label: "Part-paid", cls: "chip-warn" },
  UNPAID: { icon: "ⓘ", label: "Unpaid", cls: "chip-warn" },
};

export function InvoiceStatus({ status }: { status: Invoice["status"] }) {
  const m = STATUS[status];
  return <span className={`chip ${m.cls}`}><span aria-hidden>{m.icon}</span>{m.label}</span>;
}

/** Read-only lines and totals; used by reception and by the patient's visit page. */
export function InvoiceTable({ inv }: { inv: Invoice }) {
  const data = useStore((s) => s.data)!;
  const paid = paidOf(data, inv.id);
  return (
    <table className="w-full">
      <caption className="sr-only">Invoice lines</caption>
      <tbody>
        {inv.lines.map((l, i) => (
          <tr key={i} className="border-b-[1.5px] border-slate-200">
            <td className="py-2">{l.description}{l.quantity > 1 && <span className="text-slate-600"> × {l.quantity}</span>}</td>
            <td className="py-2 text-right tabular-nums">{rupees(l.quantity * l.unitPrice)}</td>
          </tr>
        ))}
        <tr className="text-slate-600"><td className="py-2">Tax</td><td className="py-2 text-right tabular-nums">{rupees(inv.tax)}</td></tr>
        <tr className="font-display text-2xl font-extrabold"><td className="py-2">Total</td><td className="py-2 text-right tabular-nums">{rupees(totalOf(inv))}</td></tr>
        {paid > 0 && <tr className="text-slate-600"><td>Paid</td><td className="text-right">{rupees(paid)}</td></tr>}
        {inv.status !== "PAID" && paid > 0 && <tr className="font-medium"><td>Balance</td><td className="text-right">{rupees(totalOf(inv) - paid)}</td></tr>}
      </tbody>
    </table>
  );
}

const input = "mt-1.5 font-normal";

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
    <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-3xl">{inv.patientName}</h3>
          <p className="text-slate-600">{doctor?.name} · {inv.date}</p>
        </div>
        <InvoiceStatus status={inv.status} />
      </div>
      <InvoiceTable inv={inv} />
      {payments.length > 0 && (
        <ul className="space-y-1 text-sm text-slate-600">
          {payments.map((p) => (
            <li key={p.id}>{p.status === "SUCCESS" ? "✔" : "✖ Declined:"} {rupees(p.amount)} by {p.method.toLowerCase()} · {p.reference}</li>
          ))}
        </ul>
      )}
      {alert}

      {inv.status !== "PAID" && !pay && (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-3" role="group" aria-label={`Take payment for ${inv.patientName}`}>
            {(["CASH", "CARD", "UPI"] as const).map((m) => <button key={m} className={`${btn} !min-h-16 !text-lg`} onClick={() => start(m)}><span aria-hidden>{m === "CASH" ? "₹" : m === "CARD" ? "▭" : "▯"}</span>{m === "CASH" ? "Cash" : m === "CARD" ? "Card" : "UPI"}</button>)}
          </div>
          {!locked && (
            <form onSubmit={addLine} className="flex flex-wrap items-end gap-3 font-bold text-[15px]">
              <label>Add charge<input className={`${input} block w-full min-w-48`} placeholder="Description" value={line.description} onChange={(e) => setLine({ ...line, description: e.target.value })} /></label>
              <label>Qty<input type="number" min={1} className={`${input} block w-20`} value={line.quantity} onChange={(e) => setLine({ ...line, quantity: e.target.value })} /></label>
              <label>Price (₹)<input type="number" min={0} className={`${input} block w-28`} value={line.unitPrice} onChange={(e) => setLine({ ...line, unitPrice: e.target.value })} /></label>
              <button className={btn}>Add</button>
            </form>
          )}
        </div>
      )}

      {pay && !pay.gateway && (
        <div className="rounded-xl bg-slate-50 p-4 space-y-3">
          <label className="block font-bold">Amount (₹), balance {rupees(balance)}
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
        <div className="rounded-xl border-2 border-dashed border-slate-400 bg-slate-50 p-4 space-y-3" role="group" aria-label="Mock payment gateway">
          <p className="text-lg font-bold">Mock payment gateway (test mode)</p>
          <p className="text-slate-600">Charging {rupees(Number(pay.amount))} by {pay.method === "CARD" ? "card" : "UPI"}. No real money moves. Pick the outcome to simulate.</p>
          <div className="flex gap-2">
            <button className={btnPrimary} onClick={() => settle("SUCCESS")}><span aria-hidden>✔</span>Simulate approved</button>
            <button className={`${btn} !border-red-300 !text-red-900`} onClick={() => settle("FAILED")}><span aria-hidden>✕</span>Simulate declined</button>
          </div>
        </div>
      )}
    </div>
  );
}
