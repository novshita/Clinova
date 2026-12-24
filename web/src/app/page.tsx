"use client";
import Link from "next/link";
import PageTitle from "@/components/PageTitle";
import { btn, btnPrimary } from "@/components/queue-ui";
import { unreadFor } from "@/lib/notifications";
import { ageFrom, getProfile } from "@/lib/profile";
import { estimateFor, tokenLabel } from "@/lib/queue";
import { localDate } from "@/lib/slots";
import { patientId, useStore } from "@/lib/store";

const card = "rounded-xl border border-slate-200 bg-white p-5 space-y-3";

export default function Home() {
  const { data, now } = useStore();
  if (!data) return <p className="text-slate-600">Loading…</p>;
  const me = getProfile(data, "patient", "");
  const today = localDate(now);
  const doc = (id: string) => data.doctors.find((d) => d.id === id);
  const live = data.tokens.find((t) => t.patientId === patientId && t.date === today && ["WAITING", "CALLED", "IN_CONSULTATION"].includes(t.status));
  const next = data.appointments
    .filter((a) => a.patientId === patientId && a.status === "CONFIRMED" && a.slotStart >= `${today}T00:00`)
    .sort((a, b) => a.slotStart.localeCompare(b.slotStart))[0];
  const last = data.visits.filter((v) => v.patientId === patientId && v.completedAt).sort((a, b) => b.completedAt! - a.completedAt!)[0];
  const unread = unreadFor(data, patientId).length;
  const age = ageFrom(me.dob, now);
  // what a doctor will see when this patient comes in: the more filled, the less to ask at the desk
  const details = [["Date of birth", me.dob], ["Gender", me.gender], ["Blood group", me.bloodGroup], ["Phone", me.phone], ["Allergies", me.allergies], ["Emergency contact", me.emergencyPhone]] as const;
  const missing = details.filter(([, v]) => !v).map(([k]) => k);
  const first = me.name.split(" ")[0];

  return (
    <div className="space-y-6">
      <PageTitle>Home</PageTitle>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-4xl">Hello, {first}</h1>
          <p className="text-slate-600">Here is where your care stands today.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/book" className={btnPrimary}>Book an appointment</Link>
          <Link href="/emergency" className={`${btn} !border-red-300 !text-red-900`}>Emergency and clinic phone</Link>
        </div>
      </div>

      <div className="grid items-start gap-5 md:grid-cols-2">
        <section className={card} aria-labelledby="h-today">
          <h2 id="h-today" className="text-2xl">Today</h2>
          {live ? (
            <>
              <p className="flex flex-wrap items-center gap-3"><span className="stub-num !w-auto !px-3">{tokenLabel(live)}</span><span className="chip chip-wait">{{ WAITING: "Waiting", CALLED: "Called, please come in", IN_CONSULTATION: "In consultation" }[live.status as "WAITING"]}</span></p>
              <p>{doc(live.doctorId)?.name}{live.status === "WAITING" && <> · about {estimateFor(data, live, now)?.low}–{estimateFor(data, live, now)?.high} min</>}</p>
              <Link href="/track" className={btn}>Open live tracker</Link>
            </>
          ) : next?.slotStart.startsWith(today) ? (
            <>
              <p>Your appointment is at <b>{next.slotStart.slice(11)}</b> with {doc(next.doctorId)?.name}.</p>
              <Link href="/track" className={btnPrimary}>Check in at the clinic</Link>
            </>
          ) : <p className="text-slate-600">No visit today.</p>}
        </section>

        <section className={card} aria-labelledby="h-next">
          <h2 id="h-next" className="text-2xl">Next appointment</h2>
          {next ? (
            <>
              <p className="font-bold">{doc(next.doctorId)?.name} <span className="font-normal text-slate-600">· {doc(next.doctorId)?.specialty}</span></p>
              <p>{next.slotStart.replace("T", " at ")}</p>
              <Link href="/appointments" className={btn}>Manage appointments</Link>
            </>
          ) : <p className="text-slate-600">Nothing booked. <Link href="/book" className="font-bold underline">Find a doctor</Link></p>}
        </section>

        <section className={card} aria-labelledby="h-last">
          <h2 id="h-last" className="text-2xl">Last visit</h2>
          {last ? (
            <>
              <p className="font-bold">{last.date} · {doc(last.doctorId)?.name}</p>
              <p className="text-slate-600">{last.symptoms || "No reason noted"}</p>
              <Link href="/visits" className={btn}>My visits and prescriptions</Link>
            </>
          ) : <p className="text-slate-600">No visits yet.</p>}
        </section>

        <section className={card} aria-labelledby="h-notes">
          <h2 id="h-notes" className="text-2xl">Notifications</h2>
          <p>{unread > 0 ? <><b>{unread}</b> unread</> : "You are all caught up."}</p>
          <Link href="/notifications" className={btn}>Open notifications</Link>
        </section>
      </div>

      <section className={card} aria-labelledby="h-me">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="h-me" className="text-2xl">Your details, as your doctor sees them</h2>
          <Link href="/profile" className={btn}>{missing.length ? "Complete my details" : "Edit my details"}</Link>
        </div>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3">
          <div><dt className="text-sm text-slate-600">Age</dt><dd className="font-bold">{age === null ? "Not given" : `${age} years`}</dd></div>
          {details.filter(([k]) => k !== "Date of birth").map(([k, v]) => (
            <div key={k}><dt className="text-sm text-slate-600">{k}</dt><dd className="font-bold">{v || "Not given"}</dd></div>
          ))}
        </dl>
        {missing.length > 0 && <p className="text-slate-600">Add your {missing.join(", ").toLowerCase()} once, and every doctor can see it before you walk in.</p>}
      </section>
    </div>
  );
}
