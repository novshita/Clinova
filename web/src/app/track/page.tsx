"use client";
import PageHeader from "@/components/PageHeader";
import Link from "next/link";
import { Hero, heroGhost, heroSolid, LinkCard } from "@/components/Hero";
import { mmss, StatusBadge, useRun } from "@/components/queue-ui";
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
  const docOf = (id: string) => data.doctors.find((d) => d.id === id)!;

  return (
    <div className="space-y-6">
      <PageHeader title="Live tracker" lead="Your place in the queue, updated live." />
      {alert}
      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-5">
          {live.map((t) => {
            const doc = docOf(t.doctorId);
            const est = estimateFor(data, t, now);
            const called = t.status === "CALLED";
            return (
              <Hero key={t.id} live big eyebrow={`Your token · ${doc.name}`} title={tokenLabel(t)}
                sub={called ? <strong>⚠ You are being called. Please go to {doc.name} now{t.calledAt ? ` (${mmss(CALL_TIMEOUT_MS - (now - t.calledAt))} left)` : ""}.</strong>
                  : t.status === "IN_CONSULTATION" ? "● Your consultation is in progress."
                  : est && <>{est.position} {est.position === 1 ? "person" : "people"} ahead · {est.position === 0 ? "you are next" : <>about <strong>{est.estimate} min</strong>, likely {est.low} to {est.high} min</>}</>}
              >
                <p className="mt-4 text-sm opacity-80">{queueFor(data, t.doctorId, today, now).length} active in this queue.</p>
              </Hero>
            );
          })}
          {toCheckIn.map((a) => (
            <Hero key={a.id} eyebrow="Today" title={a.slotStart.slice(11)} sub={`${docOf(a.doctorId).name} · ${docOf(a.doctorId).specialty}. Check in when you arrive.`}
              actions={<button className={heroSolid} onClick={() => run(actions.checkIn(a.id))}>I’m here · check in</button>} />
          ))}
          {live.length === 0 && toCheckIn.length === 0 && (
            <Hero eyebrow="Right now" title="No active token today." sub="Book an appointment, or ask reception to issue a walk-in token for the demo patient."
              actions={<Link href="/book" className={heroGhost}>Book an appointment</Link>} />
          )}
        </div>
        <div className="grid content-start gap-3 sm:grid-cols-2 lg:grid-cols-1">
          {live.map((t) => <div key={t.id} className="card card-tight flex items-center justify-between gap-3"><span><span className="section-label block">Your doctor</span><span className="mt-1 block font-bold">{docOf(t.doctorId).name}</span></span><StatusBadge status={docOf(t.doctorId).status} /></div>)}
          <LinkCard href="/appointments" label="Appointments" value="Manage bookings" />
          <LinkCard href="/emergency" label="Need help now?" value="Emergency and clinic phone" tone="danger" />
        </div>
      </div>
    </div>
  );
}
