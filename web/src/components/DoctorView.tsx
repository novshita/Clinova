"use client";
import PageTitle from "@/components/PageTitle";
import { useRouter } from "next/navigation";
import { useState } from "react";
import DatePicker from "@/components/DatePicker";
import Link from "next/link";
import { btn, btnPrimary } from "@/components/queue-ui";
import { getSlots, LOCK_MS } from "@/lib/booking";
import { getProfile } from "@/lib/profile";
import { actions, patientId, useStore } from "@/lib/store";

const mmss = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

export default function DoctorView({ id }: { id: string }) {
  const router = useRouter();
  const { data, date, now, rescheduleId } = useStore();
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [form, setForm] = useState<{ symptoms: string; allergies: string | null; medicines: string }>({ symptoms: "", allergies: null, medicines: "" });
  if (!data) return <p className="text-slate-600">Loading…</p>;
  const doctor = data.doctors.find((d) => d.id === id);
  if (!doctor) return <p>Doctor not found.</p>;

  const profileAllergies = getProfile(data, "patient", id).allergies;
  const slots = getSlots(data, id, date, now).filter((s) => s.state !== "past");
  const lock = data.appointments.find(
    (a) => a.status === "LOCKED" && a.patientId === patientId && (a.lockExpiresAt ?? 0) > now,
  );
  const fullDay = slots.length > 0 && !slots.some((s) => s.state === "open") && !lock;
  const moving = rescheduleId ? data.appointments.find((a) => a.id === rescheduleId && a.doctorId === id) : undefined;

  async function pick(start: string) {
    setError("");
    const r = moving ? await actions.reschedule(moving.id, start) : await actions.lock(id, start);
    if (!r.ok) return setError(r.message);
    if (moving) {
      actions.setRescheduleId(null);
      router.push("/appointments");
    }
  }

  async function confirm(e: React.FormEvent) {
    e.preventDefault();
    if (!lock) return;
    setError("");
    if (!form.symptoms.trim()) return setError("Describe the reason for your visit.");
    const r = await actions.confirm(lock.id, { ...form, allergies: form.allergies ?? profileAllergies });
    if (!r.ok) return setError(r.message);
    setForm({ symptoms: "", allergies: null, medicines: "" });
    router.push("/appointments");
  }

  const mine = lock && lock.doctorId === id ? lock : undefined;
  const left = mine ? Math.max(0, (mine.lockExpiresAt ?? 0) - now) : 0;
  const ring = 2 * Math.PI * 42;
  const initials = doctor.name.replace("Dr. ", "").split(" ").map((w) => w[0]).join("");
  const openCount = slots.filter((s) => s.state === "open").length;
  return (
    <div className="space-y-5">
      <PageTitle>{doctor.name}</PageTitle>
      <Link href="/book" className="inline-flex min-h-11 items-center gap-1.5 font-bold text-accent">
        <span aria-hidden>‹</span> All doctors
      </Link>
      <div className="flex flex-wrap items-start gap-6">
        <section className="flex min-w-0 flex-[999_1_34rem] flex-col gap-5">
          <div className="flex items-center gap-4">
            <span aria-hidden className="grid size-[4.5rem] flex-none place-items-center rounded-full bg-accent-tint font-display text-2xl font-extrabold text-accent">{initials}</span>
            <div>
              <h1 className="text-4xl">{doctor.name}</h1>
              <p className="text-lg text-slate-600">{doctor.specialty} · {doctor.languages.join(", ")}</p>
            </div>
          </div>
          <p className="text-slate-600">{doctor.bio}</p>

          {moving && (
            <p className="rounded-lg border-[1.5px] border-sky-200 bg-sky-50 px-3 py-2 text-sky-900">
              Rescheduling your {moving.slotStart.replace("T", " ")} appointment. Pick a new slot.{" "}
              <button className="font-bold underline" onClick={() => actions.setRescheduleId(null)}>Stop rescheduling</button>
            </p>
          )}
          <DatePicker />
          {error && <p role="alert" className="rounded-lg border-[1.5px] border-red-300 bg-red-50 px-3 py-2 font-semibold text-red-900">⚠ {error}</p>}
          {info && <p role="status" className="rounded-lg border-[1.5px] border-emerald-200 bg-emerald-50 px-3 py-2 font-semibold text-emerald-900">✔ {info}</p>}
          {fullDay && (
            <p className="rounded-lg border-[1.5px] border-amber-300 bg-amber-50 px-3 py-2 text-amber-900">
              Every slot on this day is taken.{" "}
              <button
                className="font-bold underline"
                onClick={async () => {
                  setError("");
                  const r = await actions.joinWaitlist(id, date, date);
                  if (r.ok) setInfo("You are on the waitlist for this day. We will notify you if a slot opens.");
                  else setError(r.message);
                }}
              >
                Join the waitlist for this day
              </button>
            </p>
          )}

          <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-2xl">{new Date(`${date}T00:00`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}</h2>
              <span className="text-slate-600">{openCount} open</span>
            </div>
            {slots.length === 0 ? (
              <p className="text-slate-600">{doctor.name} has no slots on this day.</p>
            ) : (
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(7rem,1fr))] gap-2.5">
                {slots.map((s) => {
                  const sel = mine?.slotStart === s.start;
                  const taken = s.state === "taken" && !sel;
                  return (
                    <li key={s.start}>
                      <button
                        disabled={taken}
                        onClick={() => pick(s.start)}
                        aria-pressed={sel}
                        className={`flex min-h-14 w-full flex-col items-center justify-center rounded-lg border-2 px-2 font-bold ${
                          sel ? "border-accent bg-accent text-white"
                          : taken ? "cursor-not-allowed border-dashed border-slate-300 bg-slate-50 text-slate-600"
                          : "border-slate-400 bg-white hover:border-accent"
                        }`}
                      >
                        <span className={taken ? "line-through" : ""}>{sel && <span aria-hidden>✔ </span>}{s.start.slice(11)}</span>
                        {taken && <small className="text-xs font-semibold">Booked</small>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="flex items-center gap-2 text-slate-600"><span aria-hidden>◷</span> Choosing a time holds it for 2 minutes so nobody else can take it.</p>
          </div>
        </section>

        {mine && (
          <aside aria-label="Your hold" className="min-w-0 flex-[1_1_21rem]">
            <form onSubmit={confirm} className="space-y-5 rounded-xl border-2 border-accent bg-white p-6">
              <div role="timer" className="flex items-center gap-4">
                <div className="relative size-24 flex-none">
                  <svg viewBox="0 0 96 96" width="96" height="96" aria-hidden="true">
                    <circle cx="48" cy="48" r="42" fill="none" stroke="var(--accent-tint)" strokeWidth="9" />
                    <circle cx="48" cy="48" r="42" fill="none" stroke="var(--accent)" strokeWidth="9" strokeLinecap="round" strokeDasharray={ring} strokeDashoffset={ring * (1 - left / LOCK_MS)} transform="rotate(-90 48 48)" />
                  </svg>
                  <span className="absolute inset-0 grid place-items-center font-display text-2xl font-extrabold tabular-nums">{mmss(left)}</span>
                </div>
                <div>
                  <span className="chip chip-consult"><span aria-hidden>🔒</span>Held for you</span>
                  <h2 className="mt-2 text-2xl">{new Date(mine.slotStart).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}, {mine.slotStart.slice(11)}</h2>
                  <p className="text-slate-600">{doctor.name}</p>
                </div>
              </div>
              <label className="block font-bold">Reason for visit / symptoms
                <textarea className="mt-1.5 w-full font-normal" rows={2} value={form.symptoms} onChange={(e) => setForm({ ...form, symptoms: e.target.value })} />
              </label>
              <label className="block font-bold">Allergies (optional)
                <input className="mt-1.5 w-full font-normal" value={form.allergies ?? profileAllergies} onChange={(e) => setForm({ ...form, allergies: e.target.value })} />
              </label>
              <label className="block font-bold">Current medicines (optional)
                <input className="mt-1.5 w-full font-normal" value={form.medicines} onChange={(e) => setForm({ ...form, medicines: e.target.value })} />
              </label>
              <div className="flex flex-col gap-2.5">
                <button className={`${btnPrimary} w-full`}>Confirm booking</button>
                <button type="button" className={`${btn} w-full !border-slate-400 !text-slate-900`} onClick={() => actions.releaseLock(mine.id)}>Release this slot</button>
              </div>
              <p className="text-sm text-slate-600">You get a confirmation in Notifications. The hold ends when the timer reaches zero.</p>
            </form>
          </aside>
        )}
      </div>
    </div>
  );
}
