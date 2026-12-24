"use client";
import PageTitle from "@/components/PageTitle";
import { useRouter } from "next/navigation";
import { useState } from "react";
import DatePicker from "@/components/DatePicker";
import { getSlots } from "@/lib/booking";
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
  const [form, setForm] = useState({ symptoms: "", allergies: "", medicines: "" });
  if (!data) return <p className="text-slate-600">Loading…</p>;
  const doctor = data.doctors.find((d) => d.id === id);
  if (!doctor) return <p>Doctor not found.</p>;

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
    const r = await actions.confirm(lock.id, form);
    if (!r.ok) return setError(r.message);
    setForm({ symptoms: "", allergies: "", medicines: "" });
    router.push("/appointments");
  }

  const input = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm";
  return (
    <div className="space-y-6">
      <PageTitle>{doctor.name}</PageTitle>
      <div>
        <h1 className="text-2xl font-semibold">{doctor.name}</h1>
        <p className="text-slate-600">{doctor.specialty} · {doctor.languages.join(", ")}</p>
        <p className="text-sm text-slate-600 mt-1">{doctor.bio}</p>
      </div>

      {moving && (
        <p className="rounded-lg bg-sky-50 border border-sky-200 px-3 py-2 text-sm text-sky-900">
          Rescheduling your {moving.slotStart.replace("T", " ")} appointment. Pick a new slot.{" "}
          <button className="underline" onClick={() => actions.setRescheduleId(null)}>Stop rescheduling</button>
        </p>
      )}

      <DatePicker />
      {error && <p role="alert" className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-800">{error}</p>}

      {info && <p role="status" className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-sm text-emerald-900">{info}</p>}
      {fullDay && (
        <p className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Every slot on this day is taken.{" "}
          <button
            className="underline font-medium"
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
      {slots.length === 0 ? (
        <p className="text-slate-600">{doctor.name} has no slots on this day.</p>
      ) : (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-6">
          {slots.map((s) => {
            const mine = lock?.slotStart === s.start && lock.doctorId === id;
            return (
              <li key={s.start}>
                <button
                  disabled={s.state === "taken" && !mine}
                  onClick={() => pick(s.start)}
                  aria-pressed={mine}
                  className={`w-full rounded-lg border px-2 py-2 text-sm ${
                    mine ? "border-teal-700 bg-teal-700 text-white"
                    : s.state === "taken" ? "border-slate-200 bg-slate-100 text-slate-400 line-through cursor-not-allowed"
                    : "border-slate-300 bg-white hover:border-teal-600"
                  }`}
                >
                  {s.start.slice(11)}
                  {s.state === "taken" && !mine && <span className="sr-only"> (taken)</span>}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {lock && lock.doctorId === id && (
        <form onSubmit={confirm} className="rounded-xl border border-teal-200 bg-white p-4 space-y-3 max-w-xl">
          <div className="flex items-baseline justify-between">
            <h2 className="font-semibold">Pre-visit form · {lock.slotStart.replace("T", " ")}</h2>
            <p className="text-sm text-amber-800" role="timer">Held for {mmss((lock.lockExpiresAt ?? 0) - now)}</p>
          </div>
          <label className="block text-sm">Reason for visit / symptoms
            <textarea className={input} rows={2} value={form.symptoms} onChange={(e) => setForm({ ...form, symptoms: e.target.value })} />
          </label>
          <label className="block text-sm">Allergies (optional)
            <input className={input} value={form.allergies} onChange={(e) => setForm({ ...form, allergies: e.target.value })} />
          </label>
          <label className="block text-sm">Current medicines (optional)
            <input className={input} value={form.medicines} onChange={(e) => setForm({ ...form, medicines: e.target.value })} />
          </label>
          <button className="rounded-lg bg-teal-700 px-4 py-2 text-sm text-white hover:bg-teal-800">Confirm booking</button>
        </form>
      )}
    </div>
  );
}
