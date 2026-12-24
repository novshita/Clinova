"use client";
import PageTitle from "@/components/PageTitle";
import { StatusBadge } from "@/components/queue-ui";
import { queueFor, tokenLabel } from "@/lib/queue";
import { localDate } from "@/lib/slots";
import { useStore } from "@/lib/store";

export default function Display() {
  const { data, now } = useStore();
  if (!data) return <p className="text-slate-600">Loading…</p>;
  const today = localDate(now);
  const clock = new Date(now).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
  return (
    <div className="space-y-6 -my-4">
      <PageTitle>Now serving</PageTitle>
      <div className="flex items-baseline justify-between gap-3">
        <h1 className="text-2xl font-bold text-teal-800 sm:text-4xl">Clinova · Now serving</h1>
        <p className="whitespace-nowrap text-xl font-mono sm:text-3xl">{clock}</p>
      </div>
      <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3" aria-live="polite">
        {data.doctors.map((doc) => {
          const queue = queueFor(data, doc.id, today, now);
          const room = queue.find((t) => t.status === "CALLED" || t.status === "IN_CONSULTATION");
          const next = queue.filter((t) => t.status === "WAITING").slice(0, 3);
          return (
            <li key={doc.id} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-2xl font-semibold">{doc.name}</h2>
                  <p className="text-slate-600">{doc.specialty}</p>
                </div>
                <StatusBadge status={doc.status} big />
              </div>
              <p className="text-sm uppercase tracking-wide text-slate-600">Now serving</p>
              <p className="text-6xl font-bold font-mono">
                {room ? tokenLabel(room) : "—"}
                {room?.status === "CALLED" && <span className="ml-3 text-2xl font-sans text-amber-700">please come in</span>}
              </p>
              <p className="text-lg">
                <span className="text-slate-600">Next: </span>
                {next.length ? next.map((t) => tokenLabel(t)).join("  ·  ") : "—"}
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
