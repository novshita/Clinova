"use client";
import PageHeader from "@/components/PageHeader";
import { useState } from "react";
import { Hero, heroGhost, heroSolid } from "@/components/Hero";
import { btn, btnPrimary, mmss, useRun } from "@/components/queue-ui";
import { addDays, localDate } from "@/lib/slots";
import { actions, patientId, useStore } from "@/lib/store";

const input = "rounded-lg border border-slate-300 bg-surface px-3 py-2 text-sm";
const STATUS = { WAITING: "● Waiting", OFFERED: "★ Slot offered", BOOKED: "✔ Booked", REMOVED: "✖ Left" };

export default function Waitlist() {
  const { data, now } = useStore();
  const { run, alert } = useRun();
  const today = localDate(now);
  const [f, setF] = useState({ doctorId: "d1", from: addDays(today, 1), to: addDays(today, 1) });
  if (!data) return <p className="text-slate-600">Loading…</p>;
  const doc = (id: string) => data.doctors.find((d) => d.id === id);
  const offers = data.offers.filter((o) => o.patientId === patientId && o.status === "OFFERED" && o.expiresAt > now);
  const entries = data.waitlist.filter((e) => e.patientId === patientId).sort((a, b) => b.createdAt - a.createdAt);
  const active = entries.filter((e) => e.status === "WAITING" || e.status === "OFFERED");

  return (
    <div className="space-y-6">
      <PageHeader title="Waitlist" lead="For days with no open slots. A cancelled slot is offered to the first person waiting." />
      {alert}

      {offers.map((o) => (
        <section key={o.id} className="rounded-xl bg-accent p-6 text-on-accent shadow-[var(--shadow-md)] sm:p-8" aria-live="polite">
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] opacity-80">Offer · held for you</p>
          <h2 className="mt-3 !text-[clamp(2rem,4.5vw,3.25rem)] !leading-[1.05]">★ A slot opened up</h2>
          <p className="mt-3 text-lg opacity-90">{doc(o.doctorId)?.name}, {o.slotStart.slice(0, 10)} at {o.slotStart.slice(11)}</p>
          <p className="mt-1 font-bold" role="timer">Held for you: {mmss(o.expiresAt - now)}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button className={heroSolid} onClick={() => run(actions.acceptOffer(o.id))}>Accept and book</button>
            <button className={heroGhost} onClick={() => run(actions.declineOffer(o.id))}>No thanks</button>
          </div>
        </section>
      ))}
      {offers.length === 0 && (
        <Hero eyebrow="Waitlist" title={active.length ? `Waiting on ${active.length} ${active.length === 1 ? "list" : "lists"}.` : "Not on any waitlist."} sub={active.length ? "You get 10 minutes to take a slot when one is offered. Keep notifications on." : "Join one below when a doctor's day is fully booked."} />
      )}

      <section className="card card-tight space-y-3">
        <h2 className="!text-xl">Join a waitlist</h2>
        <p className="text-sm text-slate-600">Only for days with no open slots. If one is cancelled, the first person waiting gets 10 minutes to take it.</p>
        <form className="flex flex-wrap items-end gap-3 text-sm" onSubmit={(e) => { e.preventDefault(); run(actions.joinWaitlist(f.doctorId, f.from, f.to)); }}>
          <label>Doctor
            <select className={`${input} block`} value={f.doctorId} onChange={(e) => setF({ ...f, doctorId: e.target.value })}>
              {data.doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </label>
          <label>From<input type="date" min={today} className={`${input} block`} value={f.from} onChange={(e) => setF({ ...f, from: e.target.value, to: e.target.value > f.to ? e.target.value : f.to })} /></label>
          <label>To<input type="date" min={f.from} className={`${input} block`} value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} /></label>
          <button className={btnPrimary}>Join waitlist</button>
        </form>
      </section>

      <section className="space-y-2">
        <h2 className="!text-xl">My waitlist entries</h2>
        {entries.length === 0 && <p className="text-sm text-slate-600">None yet.</p>}
        <ul className="space-y-2">
          {entries.map((e) => (
            <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 card !p-3 text-sm">
              <span>{doc(e.doctorId)?.name} · {e.from === e.to ? e.from : `${e.from} to ${e.to}`}</span>
              <span className="flex items-center gap-3">
                <span>{STATUS[e.status]}</span>
                {(e.status === "WAITING" || e.status === "OFFERED") && <button className={btn} onClick={() => run(actions.leaveWaitlist(e.id))}>Leave</button>}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
