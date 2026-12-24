"use client";
import PageTitle from "@/components/PageTitle";
import { useState } from "react";
import { btn, btnPrimary, StatusBadge, TokenLine, useRun } from "@/components/queue-ui";
import { consultStats, queueFor, skippedFor } from "@/lib/queue";
import { DEMO_PATIENT_ID } from "@/lib/seed";
import { localDate } from "@/lib/slots";
import { actions, DEMO_PATIENT_NAME, useStore } from "@/lib/store";

const input = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm";

export default function Reception() {
  const { data, now } = useStore();
  const { run, alert } = useRun();
  const [f, setF] = useState({ doctorId: "d1", name: "", reason: "", allergies: "", emergency: false, demo: false });
  if (!data) return <p className="text-slate-600">Loading…</p>;
  const today = localDate(now);

  const awaiting = data.appointments.filter(
    (a) => a.status === "CONFIRMED" && a.slotStart.startsWith(today) && !data.tokens.some((t) => t.appointmentId === a.id),
  );

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const name = f.demo ? DEMO_PATIENT_NAME : f.name.trim();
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
      <PageTitle>Clinic board</PageTitle>
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Clinic board</h1>
        <button className={btn} onClick={() => run(actions.addSamples())}>Add sample patients</button>
      </div>
      {alert}

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={submit} className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
          <h2 className="font-semibold">Walk-in or emergency token</h2>
          <label className="block text-sm">Doctor
            <select className={input} value={f.doctorId} onChange={(e) => setF({ ...f, doctorId: e.target.value })}>
              {data.doctors.map((d) => <option key={d.id} value={d.id}>{d.name} · {d.specialty}</option>)}
            </select>
          </label>
          <label className="block text-sm">Patient name
            <input className={input} disabled={f.demo} value={f.demo ? DEMO_PATIENT_NAME : f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          </label>
          <label className="block text-sm">Reason
            <input className={input} value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} />
          </label>
          <label className="block text-sm">Allergies
            <input className={input} value={f.allergies} onChange={(e) => setF({ ...f, allergies: e.target.value })} />
          </label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.emergency} onChange={(e) => setF({ ...f, emergency: e.target.checked })} /> Emergency (goes first)</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.demo} onChange={(e) => setF({ ...f, demo: e.target.checked })} /> This is the demo patient (trackable from the patient screen)</label>
          <button className={btnPrimary}>Issue token</button>
        </form>

        <section className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
          <h2 className="font-semibold">Appointments awaiting check-in today</h2>
          {awaiting.length === 0 && <p className="text-sm text-slate-600">None.</p>}
          <ul className="space-y-2">
            {awaiting.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 text-sm">
                <span>{a.slotStart.slice(11)} · {data.doctors.find((d) => d.id === a.doctorId)?.name}{a.preVisit && <span className="text-slate-600"> · {a.preVisit.symptoms}</span>}</span>
                <button className={`${btn} shrink-0 whitespace-nowrap`} onClick={() => run(actions.checkIn(a.id))}>Check in</button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <ul className="grid gap-4 md:grid-cols-2">
        {data.doctors.map((doc) => {
          const queue = queueFor(data, doc.id, today, now);
          const room = queue.find((t) => t.status === "CALLED" || t.status === "IN_CONSULTATION");
          const waiting = queue.filter((t) => t.status === "WAITING");
          const skipped = skippedFor(data, doc.id, today);
          const wait = Math.round(consultStats(data, doc.id).avg * queue.length);
          return (
            <li key={doc.id} className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-semibold">{doc.name}</h2>
                  <p className="text-sm text-slate-600">{doc.specialty}</p>
                </div>
                <StatusBadge status={doc.status} />
              </div>
              <p className="text-sm text-slate-600">
                {waiting.length} waiting{doc.status !== "OFF" && <> · a new arrival waits about {wait} min</>}
              </p>
              {room && (
                <div className="rounded-lg bg-sky-50 px-3 py-2">
                  <TokenLine t={room} extra={<span className="text-sky-900">{room.status === "CALLED" ? "called" : "in consultation"}</span>} />
                </div>
              )}
              <ol className="space-y-1.5">
                {waiting.slice(0, 5).map((t) => <li key={t.id}><TokenLine t={t} /></li>)}
              </ol>
              {waiting.length > 5 && <p className="text-xs text-slate-600">+{waiting.length - 5} more</p>}
              {skipped.map((t) => (
                <TokenLine key={t.id} t={t} extra={<><span className="text-amber-800">skipped</span>{t.recalls < 1 && <button className={btn} onClick={() => run(actions.recall(t.id))}>Recall</button>}</>} />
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
