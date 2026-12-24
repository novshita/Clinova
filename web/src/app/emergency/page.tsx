"use client";
import Link from "next/link";
import PageTitle from "@/components/PageTitle";
import { btn, btnPrimary } from "@/components/queue-ui";
import { CLINIC, NATIONAL_EMERGENCY, tel } from "@/lib/clinic";

const SIGNS = [
  "Chest pain or pressure",
  "Trouble breathing or choking",
  "Heavy bleeding that will not stop",
  "Face drooping, arm weakness or slurred speech",
  "Fainting, seizure or unresponsiveness",
  "Severe allergic reaction, or a serious injury",
];

export default function Emergency() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageTitle>Emergency help</PageTitle>
      <h1 className="text-4xl">Emergency help</h1>

      <section aria-labelledby="life" className="space-y-4 rounded-xl border-2 border-red-300 bg-red-50 p-6">
        <h2 id="life" className="text-2xl text-red-900"><span aria-hidden>⚠ </span>Life-threatening? Call {NATIONAL_EMERGENCY} now</h2>
        <ul className="grid gap-1.5 sm:grid-cols-2">
          {SIGNS.map((s) => <li key={s} className="flex gap-2 text-red-900"><span aria-hidden>•</span>{s}</li>)}
        </ul>
        <a href={tel(NATIONAL_EMERGENCY)} className="inline-flex min-h-16 w-full items-center justify-center gap-3 rounded-lg bg-[#b3261e] px-6 font-display text-2xl font-extrabold text-white hover:brightness-110 sm:w-auto">
          <span aria-hidden>📞</span>Call {NATIONAL_EMERGENCY}<span className="sr-only"> (emergency services)</span>
        </a>
      </section>

      <section aria-labelledby="clinic" className="space-y-3 rounded-xl border border-slate-200 bg-white p-6">
        <h2 id="clinic" className="text-2xl">Call the clinic</h2>
        <p className="text-slate-600">{CLINIC.name} · {CLINIC.address}</p>
        <p className="text-slate-600">Open {CLINIC.hours}. Emergency patients are always seen first.</p>
        <a href={tel(CLINIC.phone)} className={`${btnPrimary} !min-h-14 w-full text-lg sm:w-auto`}>
          <span aria-hidden>📞</span>Call {CLINIC.phone}
        </a>
      </section>

      <section aria-labelledby="urgent" className="space-y-3 rounded-xl border border-slate-200 bg-white p-6">
        <h2 id="urgent" className="text-2xl">Not an emergency, but you need to be seen soon?</h2>
        <p className="text-slate-600">Book the earliest open slot, or join the waitlist if the day is full.</p>
        <div className="flex flex-wrap gap-3">
          <Link href="/book" className={btnPrimary}>Book an appointment</Link>
          <Link href="/waitlist" className={btn}>Waitlist</Link>
        </div>
      </section>

      <p className="text-slate-600">This is a demo with synthetic data. It does not contact anyone and is not a medical service.</p>
    </div>
  );
}
