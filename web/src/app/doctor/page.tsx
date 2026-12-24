"use client";
import PageTitle from "@/components/PageTitle";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { btn, btnPrimary, mmss, StatusBadge, TokenLine, useRun } from "@/components/queue-ui";
import { CALL_TIMEOUT_MS, queueFor, skippedFor } from "@/lib/queue";
import { localDate } from "@/lib/slots";
import { actions, useStore } from "@/lib/store";
import type { DoctorStatus } from "@/lib/types";

const SETTABLE: [DoctorStatus, string][] = [["AVAILABLE", "✔ Available"], ["BREAK", "⏸ Break"], ["EMERGENCY", "⚠ Emergency"], ["OFF", "⏻ Off"]];

export default function DoctorScreen() {
  const { data, now, doctorId } = useStore();
  const { run, alert } = useRun();
  const router = useRouter();
  if (!data) return <p className="text-slate-600">Loading…</p>;
  const doc = data.doctors.find((d) => d.id === doctorId) ?? data.doctors[0];
  const today = localDate(now);
  const queue = queueFor(data, doc.id, today, now);
  const room = queue.find((t) => t.status === "CALLED" || t.status === "IN_CONSULTATION");
  const waiting = queue.filter((t) => t.status === "WAITING");
  const skipped = skippedFor(data, doc.id, today);

  return (
    <div className="space-y-6">
      <PageTitle>My queue</PageTitle>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold">My queue</h1>
          <label className="text-sm">
            <span className="sr-only">Acting as doctor</span>
            <select className="rounded-lg border border-slate-300 bg-white px-2 py-1" value={doc.id} onChange={(e) => actions.setDoctorId(e.target.value)}>
              {data.doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </label>
        </div>
        <StatusBadge status={doc.status} big />
      </div>

      <div role="group" aria-label="Set my status" className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-3">
        <span className="self-center text-sm text-slate-600 mr-2">My status</span>
        {SETTABLE.map(([s, label]) => (
          <button key={s} aria-pressed={doc.status === s} className={doc.status === s ? btnPrimary : btn} onClick={() => run(actions.setStatus(doc.id, s))}>{label}</button>
        ))}
      </div>
      {alert}

      <section className="rounded-xl border border-slate-200 bg-white p-4 space-y-3" aria-live="polite">
        {!room && (
          <>
            <p className="text-slate-600">{waiting.length ? `${waiting.length} waiting.` : "Nobody is waiting."}</p>
            <button className={btnPrimary} disabled={!waiting.length} onClick={() => run(actions.callNext(doc.id))}>Call next patient</button>
          </>
        )}
        {room?.status === "CALLED" && (
          <>
            <h2 className="font-semibold">Called</h2>
            <TokenLine t={room} />
            <p className="text-sm text-amber-800">Skipped automatically in {mmss(CALL_TIMEOUT_MS - (now - (room.calledAt ?? now)))} if they do not arrive.</p>
            <div className="flex gap-2">
              <button
                className={btnPrimary}
                onClick={async () => {
                  const r = await run(actions.start(room.id));
                  if (r.ok) router.push(`/doctor/visit/${r.visit.id}`);
                }}
              >
                Start consultation
              </button>
              <button className={btn} onClick={() => run(actions.skip(room.id))}>Skip (no-show)</button>
            </div>
          </>
        )}
        {room?.status === "IN_CONSULTATION" && (
          <>
            <h2 className="font-semibold">In consultation · {mmss(now - (room.startedAt ?? now))}</h2>
            <TokenLine t={room} />
            {(() => {
              const visit = data.visits.find((v) => v.tokenId === room.id);
              return visit && <Link href={`/doctor/visit/${visit.id}`} className={`${btnPrimary} inline-block`}>Open consultation</Link>;
            })()}
          </>
        )}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
        <h2 className="font-semibold">Waiting ({waiting.length})</h2>
        <ol className="space-y-2">
          {waiting.map((t, i) => (
            <li key={t.id} className="flex gap-3"><span className="text-slate-600 w-5 text-sm">{i + 1}.</span><TokenLine t={t} /></li>
          ))}
        </ol>
        {skipped.length > 0 && <h3 className="pt-2 text-sm font-semibold">Recall list</h3>}
        {skipped.map((t) => (
          <TokenLine key={t.id} t={t} extra={t.recalls < 1 ? <button className={btn} onClick={() => run(actions.recall(t.id))}>Recall</button> : undefined} />
        ))}
      </section>
    </div>
  );
}
