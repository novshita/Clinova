"use client";
import PageTitle from "@/components/PageTitle";
import Link from "next/link";
import { btnPrimary, mmss, StatusBadge, useRun } from "@/components/queue-ui";
import { CALL_TIMEOUT_MS, estimateFor, queueFor, tokenLabel } from "@/lib/queue";
import { localDate } from "@/lib/slots";
import { actions, patientId, useStore } from "@/lib/store";

export default function Track() {
  const { data, now } = useStore();
  const { run, alert } = useRun();
  if (!data) return <p className="text-slate-600">Loading…</p>;
  const today = localDate(now);
  const live = data.tokens.filter((t) => t.patientId === patientId && t.date === today && ["WAITING", "CALLED", "IN_CONSULTATION"].includes(t.status));
  const toCheckIn = data.appointments.filter(
    (a) => a.patientId === patientId && a.status === "CONFIRMED" && a.slotStart.startsWith(today) && !data.tokens.some((t) => t.appointmentId === a.id),
  );

  return (
    <div className="space-y-6 max-w-xl">
      <PageTitle>Live tracker</PageTitle>
      <h1 className="text-4xl">Live tracker</h1>
      {alert}
      {toCheckIn.map((a) => (
        <div key={a.id} className="rounded-xl border border-slate-200 bg-white p-4 flex items-center justify-between gap-3">
          <p className="text-sm">Your appointment at {a.slotStart.slice(11)} with {data.doctors.find((d) => d.id === a.doctorId)?.name}</p>
          <button className={btnPrimary} onClick={() => run(actions.checkIn(a.id))}>I’m here · check in</button>
        </div>
      ))}
      {live.length === 0 && toCheckIn.length === 0 && (
        <p className="text-slate-600">
          No active token today. <Link href="/book" className="underline">Book an appointment</Link>, or ask reception to issue a walk-in token for the demo patient.
        </p>
      )}
      {live.map((t) => {
        const doc = data.doctors.find((d) => d.id === t.doctorId)!;
        const est = estimateFor(data, t, now);
        const mine = t.status !== "WAITING";
        return (
          <section key={t.id} className="rounded-xl border border-slate-200 bg-white p-5 space-y-3" aria-live="polite">
            <div className="flex items-center justify-between gap-2">
              <p className="font-semibold">{doc.name}</p>
              <StatusBadge status={doc.status} />
            </div>
            <p className="text-sm text-slate-600">Your token</p>
            <p className="text-7xl font-extrabold font-display text-accent">{tokenLabel(t)}</p>
            {t.status === "CALLED" && (
              <p className="rounded-lg border-[1.5px] border-amber-400 bg-amber-100 px-3 py-2 text-amber-900 font-bold">
                ⚠ You are being called. Please go to {doc.name} now{t.calledAt ? ` (${mmss(CALL_TIMEOUT_MS - (now - t.calledAt))} left)` : ""}.
              </p>
            )}
            {t.status === "IN_CONSULTATION" && <p className="font-semibold text-sky-900">● Your consultation is in progress.</p>}
            {!mine && est && (
              <p>
                {est.position} {est.position === 1 ? "person" : "people"} ahead ·{" "}
                {est.position === 0 ? "you are next" : <>about <strong>{est.estimate} min</strong>, likely {est.low} to {est.high} min</>}
              </p>
            )}
            <p className="text-xs text-slate-600">{queueFor(data, t.doctorId, today, now).length} active in this queue.</p>
          </section>
        );
      })}
    </div>
  );
}
