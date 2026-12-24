"use client";
import PageTitle from "@/components/PageTitle";
import { dailyReport, rupees } from "@/lib/billing";
import { localDate } from "@/lib/slots";
import { useStore } from "@/lib/store";

export default function Report() {
  const { data, now } = useStore();
  if (!data) return <p className="text-slate-600">Loading…</p>;
  const date = localDate(now);
  const r = dailyReport(data, date);
  const tile = (label: string, value: string | number, note?: string) => (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-sm text-slate-600">{label}</p>
      <p className="text-2xl font-semibold">{value}</p>
      {note && <p className="text-xs text-slate-600">{note}</p>}
    </div>
  );
  return (
    <div className="space-y-6">
      <PageTitle>Daily report</PageTitle>
      <h1 className="text-2xl font-semibold">Daily report · {date}</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {tile("Patients seen", r.seen, `${r.noShows} no-show${r.noShows === 1 ? "" : "s"} · ${r.stillWaiting} still in queue`)}
        {tile("Invoiced", rupees(r.invoiced))}
        {tile("Collected", rupees(r.collected), r.byMethod.map((m) => `${m.method.toLowerCase()} ${rupees(m.amount)}`).join(" · "))}
        {tile("Outstanding", rupees(r.outstanding), r.failedPayments ? `${r.failedPayments} declined payment${r.failedPayments === 1 ? "" : "s"}` : undefined)}
      </div>
      <div role="region" aria-label="Per-doctor totals, scrollable" tabIndex={0} className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <caption className="sr-only">Per-doctor totals</caption>
          <thead className="text-left text-slate-600">
            <tr>{["Doctor", "Seen", "No-shows", "Avg visit", "Invoiced", "Collected"].map((h, i) => <th key={h} scope="col" className={`p-3 ${i > 0 ? "text-right" : ""}`}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {r.perDoctor.map((x) => (
              <tr key={x.doctor.id} className="border-t border-slate-100">
                <th scope="row" className="p-3 text-left font-medium">{x.doctor.name}</th>
                <td className="p-3 text-right">{x.seen}</td>
                <td className="p-3 text-right">{x.noShows}</td>
                <td className="p-3 text-right">{x.seen ? `${x.avgMinutes.toFixed(1)} min` : "—"}</td>
                <td className="p-3 text-right">{rupees(x.invoiced)}</td>
                <td className="p-3 text-right">{rupees(x.collected)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
