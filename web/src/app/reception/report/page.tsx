"use client";
import { Hero } from "@/components/Hero";
import PageHeader from "@/components/PageHeader";
import { dailyReport, rupees } from "@/lib/billing";
import { localDate } from "@/lib/slots";
import { useStore } from "@/lib/store";

export default function Report() {
  const { data, now } = useStore();
  if (!data) return <p className="text-slate-600">Loading…</p>;
  const date = localDate(now);
  const r = dailyReport(data, date);
  const tone = { Collected: "bg-emerald-100 text-emerald-900", Outstanding: "bg-amber-100 text-amber-900" } as Record<string, string>;
  const mark = { Collected: "before:content-['✔_']", Outstanding: "before:content-['ⓘ_']" } as Record<string, string>;
  const tile = (label: string, value: string | number, note?: string) => (
    <div className={`tile ${tone[label] ?? ""}`}>
      <p className={`font-semibold ${mark[label] ?? ""}`}>{label}</p>
      <p className="tile-value tabular-nums">{value}</p>
      {note && <p className="text-sm">{note}</p>}
    </div>
  );
  return (
    <div className="space-y-6">
      <PageHeader title="Daily report" lead={`Totals for ${date}.`} />
      <Hero eyebrow="Collected today" title={rupees(r.collected)} sub={`${r.seen} ${r.seen === 1 ? "patient" : "patients"} seen · ${rupees(r.outstanding)} still to collect`} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {tile("Patients seen", r.seen, `${r.noShows} no-show${r.noShows === 1 ? "" : "s"} · ${r.stillWaiting} still in queue`)}
        {tile("Invoiced", rupees(r.invoiced))}
        {tile("Collected", rupees(r.collected), r.byMethod.map((m) => `${m.method.toLowerCase()} ${rupees(m.amount)}`).join(" · "))}
        {tile("Outstanding", rupees(r.outstanding), r.failedPayments ? `${r.failedPayments} declined payment${r.failedPayments === 1 ? "" : "s"}` : undefined)}
      </div>
      <div role="region" aria-label="Per-doctor totals, scrollable" tabIndex={0} className="overflow-x-auto card !p-0">
        <table className="w-full text-sm">
          <caption className="sr-only">Per-doctor totals</caption>
          <thead className="bg-slate-50 text-left font-bold">
            <tr>{["Doctor", "Seen", "No-shows", "Avg visit", "Invoiced", "Collected"].map((h, i) => <th key={h} scope="col" className={`p-3 ${i > 0 ? "text-right" : ""}`}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {r.perDoctor.map((x) => (
              <tr key={x.doctor.id} className="border-t-[1.5px] border-slate-200">
                <th scope="row" className="p-3 text-left font-medium">{x.doctor.name}</th>
                <td className="p-3 text-right">{x.seen}</td>
                <td className="p-3 text-right">{x.noShows}</td>
                <td className="p-3 text-right">{x.seen ? `${x.avgMinutes.toFixed(1)} min` : "—"}</td>
                <td className="p-3 text-right tabular-nums">{rupees(x.invoiced)}</td>
                <td className="p-3 text-right tabular-nums">{rupees(x.collected)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
