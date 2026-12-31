"use client";
import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import { btn, btnPrimary } from "@/components/queue-ui";
import { unreadFor } from "@/lib/notifications";
import { ageFrom, getProfile } from "@/lib/profile";
import { estimateFor, tokenLabel } from "@/lib/queue";
import { localDate } from "@/lib/slots";
import Landing from "@/components/Landing";
import { patientId, useStore } from "@/lib/store";

const LIVE = { WAITING: "Waiting", CALLED: "Called, please come in", IN_CONSULTATION: "In consultation" } as const;
const nice = (iso: string) => new Date(`${iso}T00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });

/** A compact sidebar card that is one link: label, value, arrow. */
function LinkCard({ href, label, value, note, tone }: { href: string; label: string; value: React.ReactNode; note?: string; tone?: "danger" }) {
  return (
    <Link href={href} className={`card card-tight card-link flex items-center gap-3 ${tone === "danger" ? "!border-red-300" : ""}`}>
      <span className="min-w-0 flex-1">
        <span className="section-label block">{label}</span>
        <span className={`mt-1 block font-bold ${tone === "danger" ? "text-red-900" : ""}`}>{value}</span>
        {note && <span className="block text-sm text-slate-600">{note}</span>}
      </span>
      <span aria-hidden="true" className="text-xl text-slate-400">→</span>
    </Link>
  );
}

export default function Home() {
  const { data, now, signedIn } = useStore();
  if (!data) return <p className="text-slate-600">Loading…</p>;
  if (!signedIn) return <Landing />; // the public front door; signed-in patients get their dashboard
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
  const nextIsToday = next?.slotStart.startsWith(today);
  const est = live?.status === "WAITING" ? estimateFor(data, live, now) : null;
  const ghost = `${btn} !border-current !bg-transparent !text-on-accent hover:!bg-white/10`;
  const solid = `${btn} !border-surface !bg-surface !text-accent`;

  return (
    <div className="space-y-6">
      <PageHeader title={`Hello, ${first}`} lead="Here is where your care stands today." />

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        {/* the one thing that matters right now: a live token, today's appointment, or the way to book */}
        <section aria-labelledby="h-now" className="flex flex-col justify-between gap-6 rounded-xl bg-accent p-6 text-on-accent shadow-[var(--shadow-md)] sm:p-8">
          <div>
            <p id="h-now" className="text-xs font-extrabold uppercase tracking-[0.14em] opacity-80">{live ? "Right now" : nextIsToday ? "Today" : "Right now"}</p>
            {live ? (
              <>
                <p className="mt-3 font-display text-[clamp(3.5rem,8vw,6rem)] font-extrabold leading-none">{tokenLabel(live)}</p>
                <p className="mt-3 text-2xl font-bold">{LIVE[live.status as keyof typeof LIVE]}</p>
                <p className="mt-1 text-lg opacity-90">{doc(live.doctorId)?.name}{est && <> · about {est.low}–{est.high} min</>}</p>
              </>
            ) : nextIsToday && next ? (
              <>
                <p className="mt-3 font-display text-[clamp(3rem,7vw,5rem)] font-extrabold leading-none">{next.slotStart.slice(11)}</p>
                <p className="mt-3 text-2xl font-bold">{doc(next.doctorId)?.name}</p>
                <p className="mt-1 text-lg opacity-90">{doc(next.doctorId)?.specialty} · check in when you arrive</p>
              </>
            ) : (
              <>
                <p className="mt-3 font-display text-[clamp(2.25rem,5vw,3.5rem)] font-extrabold leading-[1.05]">No visit today.</p>
                <p className="mt-3 max-w-md text-lg opacity-90">{next ? `Your next appointment is ${nice(next.slotStart.slice(0, 10))} at ${next.slotStart.slice(11)} with ${doc(next.doctorId)?.name}.` : "Nothing booked yet. Find a doctor and pick a time that suits you."}</p>
              </>
            )}
          </div>
          <div className="flex flex-wrap gap-3">
            {live ? <Link href="/track" className={solid}>Open live tracker</Link> : nextIsToday ? <Link href="/track" className={solid}>Check in at the clinic</Link> : <Link href="/book" className={solid}>Book an appointment</Link>}
            {!live && !nextIsToday && next && <Link href="/appointments" className={ghost}>Manage appointments</Link>}
            {(live || nextIsToday) && <Link href="/book" className={ghost}>Book another</Link>}
          </div>
        </section>

        <div className="grid content-start gap-3 sm:grid-cols-2 lg:grid-cols-1">
          <LinkCard href="/appointments" label="Next appointment" value={next ? `${nice(next.slotStart.slice(0, 10))} · ${next.slotStart.slice(11)}` : "Nothing booked"} note={next ? `${doc(next.doctorId)?.name} · ${doc(next.doctorId)?.specialty}` : "Find a doctor"} />
          <LinkCard href="/notifications" label="Notifications" value={unread > 0 ? `${unread} unread` : "All caught up"} note="Confirmations, reminders and offers" />
          <LinkCard href="/emergency" label="Need help now?" value="Emergency and clinic phone" tone="danger" />
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-[1fr_1.4fr]">
        <section className="card space-y-3" aria-labelledby="h-last">
          <h2 id="h-last" className="!text-xl">Last visit</h2>
          {last ? (
            <>
              <p className="font-bold">{nice(last.date)} · {doc(last.doctorId)?.name}</p>
              <p className="text-slate-600">{last.symptoms || "No reason noted"}</p>
              <Link href="/visits" className={btn}>My visits and prescriptions</Link>
            </>
          ) : <div className="empty !p-4"><p>No visits yet. Your prescriptions and bills will appear here.</p></div>}
        </section>

        <section className="card space-y-3" aria-labelledby="h-me">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="h-me" className="!text-xl">Your details, as your doctor sees them</h2>
            <Link href="/profile" className={missing.length ? btnPrimary : btn}>{missing.length ? "Complete my details" : "Edit my details"}</Link>
          </div>
          <dl className="kv grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
            <div><dt>Age</dt><dd className={age === null ? "!font-normal text-slate-600" : ""}>{age === null ? "Not given" : `${age} years`}</dd></div>
            {details.filter(([k]) => k !== "Date of birth").map(([k, v]) => (
              <div key={k}><dt>{k}</dt><dd className={v ? "" : "!font-normal text-slate-600"}>{v || "Not given"}</dd></div>
            ))}
          </dl>
          {missing.length > 0 && <p className="text-sm text-slate-600">Add these once, and every doctor can see them before you walk in.</p>}
        </section>
      </div>
    </div>
  );
}
