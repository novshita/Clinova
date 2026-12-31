"use client";
import PageHeader from "@/components/PageHeader";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Hero, heroGhost, heroSolid, LinkCard, nice } from "@/components/Hero";
import { btn, btnDanger } from "@/components/queue-ui";
import { actions, patientId, useStore } from "@/lib/store";
import type { Appointment } from "@/lib/types";

export default function Appointments() {
  const { data } = useStore();
  const router = useRouter();
  if (!data) return <p className="text-slate-600">Loading…</p>;
  const mine = data.appointments
    .filter((a) => a.patientId === patientId && a.status === "CONFIRMED")
    .sort((a, b) => a.slotStart.localeCompare(b.slotStart));
  const [next, ...later] = mine;
  const doc = (a: Appointment) => data.doctors.find((d) => d.id === a.doctorId);
  const reschedule = (a: Appointment) => { actions.setRescheduleId(a.id); router.push(`/doctors/${a.doctorId}`); };
  const cancel = (a: Appointment) => confirm("Cancel this appointment?") && actions.cancel(a.id);

  return (
    <div className="space-y-6">
      <PageHeader title="My appointments" lead="Upcoming visits, with a way to move or cancel them." />
      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        {next ? (
          <Hero eyebrow="Next appointment" title={`${nice(next.slotStart.slice(0, 10))} · ${next.slotStart.slice(11)}`}
            sub={<>{doc(next)?.name} · {doc(next)?.specialty}{next.preVisit && <><br />Reason: {next.preVisit.symptoms}</>}</>}
            actions={<><button className={heroSolid} onClick={() => reschedule(next)}>Reschedule</button><button className={heroGhost} onClick={() => cancel(next)}>Cancel</button></>} />
        ) : (
          <Hero eyebrow="Next appointment" title="No upcoming appointments." sub="Find a doctor and pick a time that suits you." actions={<Link href="/book" className={heroSolid}>Book an appointment</Link>} />
        )}
        <div className="grid content-start gap-3 sm:grid-cols-2 lg:grid-cols-1">
          <LinkCard href="/book" label="Book" value="Find a doctor" note="Same-day slots and up to 90 days ahead" />
          <LinkCard href="/waitlist" label="Full day?" value="Join a waitlist" note="Get the next cancelled slot" />
        </div>
      </div>
      {later.length > 0 && (
        <section className="space-y-3" aria-labelledby="h-later">
          <h2 id="h-later" className="!text-xl">Later ({later.length})</h2>
          <ul className="card divide-y divide-slate-100 !p-0">
            {later.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <p className="font-bold">{nice(a.slotStart.slice(0, 10))} · {a.slotStart.slice(11)} <span className="font-normal text-slate-600">· {doc(a)?.name}</span></p>
                  {a.preVisit && <p className="text-sm text-slate-600">Reason: {a.preVisit.symptoms}</p>}
                </div>
                <div className="flex gap-2">
                  <button className={btn} onClick={() => reschedule(a)}>Reschedule</button>
                  <button className={btnDanger} onClick={() => cancel(a)}>Cancel</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
