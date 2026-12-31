"use client";
import PageHeader from "@/components/PageHeader";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Hero, heroGhost, heroSolid } from "@/components/Hero";
import { btn, btnPrimary, mmss, TokenLine, useRun } from "@/components/queue-ui";
import { CALL_TIMEOUT_MS, queueFor, skippedFor, tokenLabel } from "@/lib/queue";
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
      <PageHeader title="My queue" lead={`${doc.name} · ${doc.specialty}`} />
      {alert}

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        {/* the one patient that matters right now */}
        {!room && (
          <Hero live eyebrow="Ready" title={waiting.length ? `${waiting.length} waiting.` : "Nobody is waiting."} sub={waiting.length ? `Next up: ${waiting[0].patientName}${waiting[0].reason ? ` · ${waiting[0].reason}` : ""}` : "New arrivals appear here the moment reception issues a token."}
            actions={<button className={heroSolid} disabled={!waiting.length} onClick={() => run(actions.callNext(doc.id))}>Call next patient</button>} />
        )}
        {room?.status === "CALLED" && (
          <Hero live big eyebrow={`Called · ${room.patientName}`} title={tokenLabel(room)}
            sub={<>{room.reason || "No reason given"}{room.allergies && <> · <strong>⚠ Allergy: {room.allergies}</strong></>}<br />Skipped automatically in {mmss(CALL_TIMEOUT_MS - (now - (room.calledAt ?? now)))} if they do not arrive.</>}
            actions={<>
              <button className={heroSolid} onClick={async () => { const r = await run(actions.start(room.id)); if (r.ok) router.push(`/doctor/visit/${r.visit.id}`); }}>Start consultation</button>
              <button className={heroGhost} onClick={() => run(actions.skip(room.id))}>Skip (no-show)</button>
            </>} />
        )}
        {room?.status === "IN_CONSULTATION" && (
          <Hero live big eyebrow={`In consultation · ${mmss(now - (room.startedAt ?? now))}`} title={tokenLabel(room)} sub={<>{room.patientName}{room.reason && <> · {room.reason}</>}</>}
            actions={(() => { const visit = data.visits.find((v) => v.tokenId === room.id); return visit && <Link href={`/doctor/visit/${visit.id}`} className={heroSolid}>Open consultation</Link>; })()} />
        )}

        <div className="grid content-start gap-3">
          <div role="group" aria-label="Set my status" className="card card-tight space-y-2">
            <p className="section-label">My status</p>
            <div className="flex flex-wrap gap-2">
              {SETTABLE.map(([s, label]) => (
                <button key={s} aria-pressed={doc.status === s} className={doc.status === s ? btnPrimary : btn} onClick={() => run(actions.setStatus(doc.id, s))}>{label}</button>
              ))}
            </div>
          </div>
          <div className="card card-tight"><span className="section-label block">Today</span><span className="mt-1 block font-bold">{waiting.length} waiting · {skipped.length} skipped</span></div>
        </div>
      </div>

      <section className="card space-y-3">
        <h2 className="!text-xl">Waiting ({waiting.length})</h2>
        <ol className="space-y-2">
          {waiting.map((t, i) => (
            <li key={t.id} className="flex gap-3"><span className="text-slate-600 w-5 text-sm">{i + 1}.</span><TokenLine t={t} /></li>
          ))}
        </ol>
        {skipped.length > 0 && <h3 className="pt-2 text-base">Recall list</h3>}
        {skipped.map((t) => (
          <TokenLine key={t.id} t={t} extra={t.recalls < 1 ? <button className={btn} onClick={() => run(actions.recall(t.id))}>Recall</button> : undefined} />
        ))}
      </section>
    </div>
  );
}
