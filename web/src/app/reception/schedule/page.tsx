"use client";
import { Hero } from "@/components/Hero";
import PageHeader from "@/components/PageHeader";
import { useState } from "react";
import { btn, btnPrimary, mmss, useRun } from "@/components/queue-ui";
import { patientName } from "@/lib/profile";
import { actions, useStore } from "@/lib/store";

const input = "rounded-lg border border-slate-300 bg-surface px-2 py-1.5 text-sm";

export default function Schedule() {
  const { data, now } = useStore();
  const { run, alert } = useRun();
  const [doctorId, setDoctorId] = useState("");
  const [all, setAll] = useState(false);
  const [filled, setFilled] = useState("");
  if (!data) return <p className="text-slate-600">Loading…</p>;
  const doc = (id: string) => data.doctors.find((d) => d.id === id)?.name ?? id;
  const upcoming = data.appointments
    .filter((a) => a.status === "CONFIRMED" && new Date(a.slotEnd).getTime() > now && (!doctorId || a.doctorId === doctorId))
    .sort((a, b) => a.slotStart.localeCompare(b.slotStart));
  const shown = all ? upcoming : upcoming.slice(0, 12);
  const entries = [...data.waitlist].sort((a, b) => b.createdAt - a.createdAt);

  return (
    <div className="space-y-8">
      <PageHeader title="Appointments and waitlist" lead="Upcoming bookings for every doctor, and who is waiting for a cancelled slot." />
      {alert}
      <Hero eyebrow="Coming up" title={`${upcoming.length} upcoming · ${entries.filter((e) => e.status === "WAITING" || e.status === "OFFERED").length} waiting.`} sub="Cancel a booking here and the first person on that day's waitlist is offered it." />

      <section className="rounded-xl border border-dashed border-slate-400 bg-surface p-4 space-y-2">
        <h2 className="!text-xl">Demo helper</h2>
        <p className="text-sm text-slate-600">Books every open slot of Dr. Asha Rao&apos;s next working day for made-up patients. Then, as the patient, join that day&apos;s waitlist, and cancel one of these appointments here to send the offer.</p>
        <div className="flex items-center gap-3">
          <button className={btn} onClick={async () => { const r = await run(actions.fillNextDay("d1")); if (r.ok) setFilled(r.date); }}>Fully book Dr. Asha Rao&apos;s next working day</button>
          {filled && <span className="text-sm text-slate-600" role="status">Filled {filled}</span>}
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="!text-xl">Upcoming appointments ({upcoming.length})</h2>
          <label className="text-sm">
            <span className="sr-only">Filter by doctor</span>
            <select className={input} value={doctorId} onChange={(e) => setDoctorId(e.target.value)}>
              <option value="">All doctors</option>
              {data.doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </label>
        </div>
        {upcoming.length === 0 && <p className="text-sm text-slate-600">No upcoming appointments.</p>}
        <ul className="divide-y divide-slate-100 card !p-0">
          {shown.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
              <span><strong>{a.slotStart.replace("T", " ")}</strong> · {doc(a.doctorId)} · {a.patientName ?? (a.patientId === "patient-demo" ? patientName(data) : "Patient")}</span>
              <button className="rounded-lg border border-red-300 px-3 py-1 text-red-700 hover:bg-red-50" aria-label={`Cancel ${a.slotStart.replace("T", " ")} with ${doc(a.doctorId)}`} onClick={() => run(actions.staffCancel(a.id))}>Cancel</button>
            </li>
          ))}
        </ul>
        {upcoming.length > 12 && <button className={btn} onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${upcoming.length}`}</button>}
      </section>

      <section className="space-y-3">
        <h2 className="!text-xl">Waitlist ({entries.filter((e) => e.status === "WAITING" || e.status === "OFFERED").length} active)</h2>
        {entries.length === 0 && <p className="text-sm text-slate-600">Nobody is waiting.</p>}
        <ul className="divide-y divide-slate-100 card !p-0">
          {entries.map((e) => {
            const offer = data.offers.find((o) => o.entryId === e.id && o.status === "OFFERED" && o.expiresAt > now);
            return (
              <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
                <span>
                  <strong>{e.patientName}</strong> · {doc(e.doctorId)} · {e.from === e.to ? e.from : `${e.from} to ${e.to}`}
                  {offer && <span className="ml-2 text-accent">★ offered {offer.slotStart.replace("T", " ")}, {mmss(offer.expiresAt - now)} left</span>}
                </span>
                <span className="flex items-center gap-3">
                  <span className="text-slate-600">{{ WAITING: "● Waiting", OFFERED: "★ Offered", BOOKED: "✔ Booked", REMOVED: "✖ Removed" }[e.status]}</span>
                  {(e.status === "WAITING" || e.status === "OFFERED") && <button className={btnPrimary} onClick={() => run(actions.staffRemoveFromWaitlist(e.id))}>Remove</button>}
                </span>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
