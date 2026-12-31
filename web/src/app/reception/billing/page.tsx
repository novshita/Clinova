"use client";
import { useState } from "react";
import PageHeader from "@/components/PageHeader";
import { Hero } from "@/components/Hero";
import { InvoiceCard, InvoiceStatus } from "@/components/InvoiceCard";
import { rupees, totalOf } from "@/lib/billing";
import { useStore } from "@/lib/store";

export default function Billing() {
  const data = useStore((s) => s.data);
  const [tab, setTab] = useState<"open" | "paid">("open");
  const [picked, setPicked] = useState("");
  if (!data) return <p className="text-slate-600">Loading…</p>;
  const sorted = [...data.invoices].sort((a, b) => b.issuedAt - a.issuedAt);
  const open = sorted.filter((i) => i.status !== "PAID");
  const paid = sorted.filter((i) => i.status === "PAID");
  const list = tab === "open" ? open : paid;
  const current = list.find((i) => i.id === picked) ?? list[0];

  const tabCls = (on: boolean) => `min-h-12 flex-1 rounded-lg border-2 border-accent px-3 font-bold ${on ? "bg-accent text-on-accent" : "bg-surface text-accent"}`;
  return (
    <div className="space-y-6">
      <PageHeader title="Billing" lead="An invoice is raised automatically when a doctor finishes a visit." />
      <Hero eyebrow="To collect" title={rupees(open.reduce((n, i) => n + totalOf(i), 0))} sub={`${open.length} outstanding · ${paid.length} paid`} />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(18rem,0.8fr)_minmax(0,1.6fr)]">
        <section aria-label="Invoices" className="space-y-3">
          <div className="flex gap-2">
            <button aria-pressed={tab === "open"} className={tabCls(tab === "open")} onClick={() => setTab("open")}>Outstanding ({open.length})</button>
            <button aria-pressed={tab === "paid"} className={tabCls(tab === "paid")} onClick={() => setTab("paid")}>Paid ({paid.length})</button>
          </div>
          {list.length === 0 && <p className="text-slate-600">{tab === "open" ? "Nothing to collect." : "No payments yet."}</p>}
          <ul className="space-y-2.5">
            {list.map((i) => (
              <li key={i.id}>
                <button
                  aria-pressed={i.id === current?.id}
                  onClick={() => setPicked(i.id)}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl border-2 p-3.5 text-left ${i.id === current?.id ? "border-accent bg-accent-tint" : "border-slate-200 bg-surface hover:border-accent"}`}
                >
                  <span>
                    <span className="block font-bold">{i.patientName}</span>
                    <span className="block text-sm text-slate-600">{data.doctors.find((d) => d.id === i.doctorId)?.name} · {i.date}</span>
                  </span>
                  <span className="flex flex-col items-end gap-1">
                    <span className="font-display text-xl font-extrabold tabular-nums">{rupees(totalOf(i))}</span>
                    <InvoiceStatus status={i.status} />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
        {current && <InvoiceCard key={current.id} inv={current} />}
      </div>
    </div>
  );
}
