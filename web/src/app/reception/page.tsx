"use client";
import PageHeader from "@/components/PageHeader";
import { useState } from "react";
import { Hero } from "@/components/Hero";
import { btn, btnPrimary, StatusBadge, TokenLine, useRun } from "@/components/queue-ui";
import { consultStats, queueFor, skippedFor } from "@/lib/queue";
import { DEMO_PATIENT_ID } from "@/lib/seed";
import { localDate } from "@/lib/slots";
import { ageFrom, getProfile, patientName } from "@/lib/profile";
import { actions, useStore } from "@/lib/store";

const input = "mt-1.5 w-full";

export default function Reception() {
  const { data, now } = useStore();
  const { run, alert } = useRun();
  const [f, setF] = useState({ doctorId: "d1", name: "", reason: "", allergies: "", emergency: false, demo: false });
  if (!data) return <p className="text-slate-600">Loading…</p>;
  const today = localDate(now);
  const me = getProfile(data, "patient", "");
  const age = ageFrom(me.dob, now);

  const totals = data.doctors.reduce((t, d) => {
    const q = queueFor(data, d.id, today, now);
    return { waiting: t.waiting + q.filter((x) => x.status === "WAITING").length, called: t.called + q.filter((x) => x.status === "CALLED").length, room: t.room + q.filter((x) => x.status === "IN_CONSULTATION").length, skipped: t.skipped + skippedFor(data, d.id, today).length, open: t.open + (d.status === "OFF" ? 0 : 1) };
  }, { waiting: 0, called: 0, room: 0, skipped: 0, open: 0 });
  const awaiting = data.appointments.filter(
    (a) => a.status === "CONFIRMED" && a.slotStart.startsWith(today) && !data.tokens.some((t) => t.appointmentId === a.id),
  );

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const name = f.demo ? patientName(data!) : f.name.trim();
    if (!name) return run(Promise.resolve({ ok: false, code: "INVALID_SLOT", message: "Enter the patient's name." }));
    await run(
      actions.issue({
        doctorId: f.doctorId,
        type: f.emergency ? "EMERGENCY" : "WALK_IN",
        patientName: name,
        patientId: f.demo ? DEMO_PATIENT_ID : undefined,
        reason: f.reason,
        allergies: f.allergies,
      }),
    );
    setF({ ...f, name: "", reason: "", allergies: "", emergency: false, demo: false });
  }

  return (
    <div className="space-y-8">
      <PageHeader title="Clinic board" lead="Every doctor, their queue and the wait for a new arrival." actions={<button className={btn} onClick={() => run(actions.addSamples())}>Add sample patients</button>} />
      {alert}

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <Hero live eyebrow="Right now" title={`${totals.waiting} waiting across ${totals.open} ${totals.open === 1 ? "doctor" : "doctors"}.`}
          sub={`${totals.room} with a doctor · ${totals.called} called · ${awaiting.length} to check in · ${totals.skipped} on recall lists`} />
        <section className="card space-y-3" aria-labelledby="h-awaiting">
          <h2 id="h-awaiting" className="!text-xl">Awaiting check-in today</h2>
          {awaiting.length === 0 && <p className="text-sm text-slate-600">None.</p>}
          <ul className="space-y-2">
            {awaiting.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 text-sm">
                <span><strong>{a.slotStart.slice(11)}</strong> · {data.doctors.find((d) => d.id === a.doctorId)?.name}{a.preVisit && <span className="text-slate-600"> · {a.preVisit.symptoms}</span>}</span>
                <button className={`${btn} shrink-0 whitespace-nowrap`} onClick={() => run(actions.checkIn(a.id))}>Check in</button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <form onSubmit={submit} className="card space-y-3">
        <h2 className="!text-xl">Walk-in or emergency token</h2>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <label className="block font-bold text-[15px]">Doctor
            <select className={input} value={f.doctorId} onChange={(e) => setF({ ...f, doctorId: e.target.value })}>
              {data.doctors.map((d) => <option key={d.id} value={d.id}>{d.name} · {d.specialty}</option>)}
            </select>
          </label>
          <label className="block font-bold text-[15px]">Patient name
            <input className={input} disabled={f.demo} value={f.demo ? patientName(data) : f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          </label>
          <label className="block font-bold text-[15px]">Reason
            <input className={input} value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} />
          </label>
          <label className="block font-bold text-[15px]">Allergies
            <input className={input} value={f.allergies} onChange={(e) => setF({ ...f, allergies: e.target.value })} />
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <label className="flex items-center gap-2.5"><input type="checkbox" checked={f.emergency} onChange={(e) => setF({ ...f, emergency: e.target.checked })} /> Emergency (goes first)</label>
          <label className="flex items-center gap-2.5"><input type="checkbox" checked={f.demo} onChange={(e) => setF({ ...f, demo: e.target.checked, allergies: e.target.checked && !f.allergies ? me.allergies : f.allergies })} /> This is the demo patient (trackable from the patient screen)</label>
          <button className={`${btnPrimary} ml-auto`}>Issue token</button>
        </div>
        {f.demo && <p className="rounded-lg bg-slate-100 px-3 py-2 font-semibold">{[age === null ? "" : `${age} years`, me.gender, me.bloodGroup && `Blood group ${me.bloodGroup}`, me.phone].filter(Boolean).join(" · ") || "No details on file for this patient."}</p>}
      </form>

      <h2 className="!text-xl">Doctors</h2>
      <ul className="grid items-start gap-5 md:grid-cols-2 xl:grid-cols-3">
        {data.doctors.map((doc) => {
          const queue = queueFor(data, doc.id, today, now);
          const room = queue.find((t) => t.status === "CALLED" || t.status === "IN_CONSULTATION");
          const waiting = queue.filter((t) => t.status === "WAITING");
          const skipped = skippedFor(data, doc.id, today);
          const wait = Math.round(consultStats(data, doc.id).avg * queue.length);
          return (
            <li key={doc.id} className="card space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="!text-xl">{doc.name}</h3>
                  <p className="text-sm text-slate-600">{doc.specialty}</p>
                </div>
                <StatusBadge status={doc.status} />
              </div>
              <p className="text-sm text-slate-600">
                {waiting.length} waiting{doc.status !== "OFF" && <> · a new arrival waits about {wait} min</>}
              </p>
              {room && <TokenLine t={room} />}
              <ol className="space-y-3">
                {waiting.slice(0, 5).map((t) => <li key={t.id}><TokenLine t={t} /></li>)}
              </ol>
              {waiting.length > 5 && <p className="text-xs text-slate-600">+{waiting.length - 5} more</p>}
              {skipped.map((t) => (
                <TokenLine key={t.id} t={t} extra={<>{t.recalls < 1 && <button className={btn} onClick={() => run(actions.recall(t.id))}>Recall</button>}</>} />
              ))}
              <div className="flex gap-2">
                <button className={btnPrimary} disabled={waiting.length === 0} onClick={() => run(actions.callNext(doc.id))}>Call next</button>
                {room?.status === "CALLED" && <button className={btn} onClick={() => run(actions.skip(room.id))}>Skip (no-show)</button>}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
