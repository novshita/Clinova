"use client";
import PageTitle from "@/components/PageTitle";
import { useState } from "react";
import { btn, btnPrimary, mmss, useRun } from "@/components/queue-ui";
import { addDays, localDate } from "@/lib/slots";
import { actions, patientId, useStore } from "@/lib/store";

const input = "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm";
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

  return (
    <div className="space-y-8 max-w-2xl">
      <PageTitle>Waitlist</PageTitle>
      <h1 className="text-2xl font-semibold">Waitlist</h1>
      {alert}

      {offers.map((o) => (
        <section key={o.id} className="rounded-xl border-2 border-teal-600 bg-teal-50 p-4 space-y-3" aria-live="polite">
          <h2 className="font-semibold">★ A slot opened up</h2>
          <p>{doc(o.doctorId)?.name}, {o.slotStart.slice(0, 10)} at {o.slotStart.slice(11)}</p>
          <p className="text-sm text-amber-900" role="timer">Held for you: {mmss(o.expiresAt - now)}</p>
          <div className="flex gap-2">
            <button className={btnPrimary} onClick={() => run(actions.acceptOffer(o.id))}>Accept and book</button>
            <button className={btn} onClick={() => run(actions.declineOffer(o.id))}>No thanks</button>
          </div>
        </section>
      ))}

      <section className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
        <h2 className="font-semibold">Join a waitlist</h2>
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
        <h2 className="font-semibold">My waitlist entries</h2>
        {entries.length === 0 && <p className="text-sm text-slate-600">None yet.</p>}
        <ul className="space-y-2">
          {entries.map((e) => (
            <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3 text-sm">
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
