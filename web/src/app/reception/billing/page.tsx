"use client";
import PageTitle from "@/components/PageTitle";
import { InvoiceCard } from "@/components/InvoiceCard";
import { useStore } from "@/lib/store";

export default function Billing() {
  const data = useStore((s) => s.data);
  if (!data) return <p className="text-slate-600">Loading…</p>;
  const sorted = [...data.invoices].sort((a, b) => b.issuedAt - a.issuedAt);
  const open = sorted.filter((i) => i.status !== "PAID");
  const paid = sorted.filter((i) => i.status === "PAID");

  return (
    <div className="space-y-8">
      <PageTitle>Billing</PageTitle>
      <h1 className="text-2xl font-semibold">Billing</h1>
      <p className="text-sm text-slate-600">An invoice is raised automatically when a doctor finishes a visit.</p>
      <section className="space-y-3">
        <h2 className="font-semibold">Outstanding ({open.length})</h2>
        {open.length === 0 && <p className="text-sm text-slate-600">Nothing to collect.</p>}
        <ul className="grid gap-4 md:grid-cols-2">{open.map((i) => <InvoiceCard key={i.id} inv={i} />)}</ul>
      </section>
      {paid.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-semibold">Paid ({paid.length})</h2>
          <ul className="grid gap-4 md:grid-cols-2">{paid.map((i) => <InvoiceCard key={i.id} inv={i} />)}</ul>
        </section>
      )}
    </div>
  );
}
