"use client";
import PageTitle from "@/components/PageTitle";
import Link from "next/link";
import { useState } from "react";
import { btn, btnPrimary } from "@/components/queue-ui";
import DatePicker from "@/components/DatePicker";
import { getSlots } from "@/lib/booking";
import { useStore } from "@/lib/store";

export default function Book() {
  const { data, date, now } = useStore();
  const [specialty, setSpecialty] = useState("");
  const [language, setLanguage] = useState("");
  if (!data) return <p className="text-slate-600">Loading…</p>;

  const specialties = [...new Set(data.doctors.map((d) => d.specialty))].sort();
  const languages = [...new Set(data.doctors.flatMap((d) => d.languages))].sort();
  const rows = data.doctors
    .filter((d) => (!specialty || d.specialty === specialty) && (!language || d.languages.includes(language)))
    .map((d) => ({ d, open: getSlots(data, d.id, date, now).filter((s) => s.state === "open") }));

  const select = "min-w-48";
  return (
    <div className="space-y-6">
      <PageTitle>Book an appointment</PageTitle>
      <h1 className="text-4xl">Book an appointment</h1>
      <p className="text-slate-600">Pick a day, choose a doctor, then a time. Need help right now? <Link href="/emergency" className="font-bold text-red-900 underline">Emergency and clinic phone</Link></p>
      <div className="flex flex-wrap gap-3">
        <label className="text-sm">
          <span className="sr-only">Specialty</span>
          <select className={select} value={specialty} onChange={(e) => setSpecialty(e.target.value)}>
            <option value="">All specialties</option>
            {specialties.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label className="text-sm">
          <span className="sr-only">Language</span>
          <select className={select} value={language} onChange={(e) => setLanguage(e.target.value)}>
            <option value="">Any language</option>
            {languages.map((l) => <option key={l}>{l}</option>)}
          </select>
        </label>
      </div>
      <DatePicker />
      {rows.length === 0 && <p className="text-slate-600">No doctors match those filters.</p>}
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map(({ d, open }) => (
          <li key={d.id} className={`rounded-xl border bg-white p-5 space-y-4 ${open.length ? "border-slate-200" : "border-dashed border-slate-300"}`}>
            <div className="flex items-center gap-3.5">
              <span aria-hidden className="grid size-14 flex-none place-items-center rounded-full bg-accent-tint font-display text-xl font-extrabold text-accent">
                {d.name.replace("Dr. ", "").split(" ").map((w) => w[0]).join("")}
              </span>
              <div>
                <h2 className="text-xl">{d.name}</h2>
                <p className="text-slate-600">{d.specialty}</p>
              </div>
            </div>
            <ul className="flex flex-wrap gap-2" aria-label="Languages">
              {d.languages.map((l) => <li key={l} className="rounded-full border-[1.5px] border-slate-300 px-3 py-0.5 text-sm font-semibold">{l}</li>)}
            </ul>
            <p>
              {open.length ? <><span className="font-display text-3xl font-extrabold text-accent">{open.length}</span> <span className="font-bold">open slots</span></> : <span className="font-bold text-slate-600">No open slots this day</span>}
              {open.length > 0 && <span className="text-slate-600"> · next {open[0].start.slice(11)}</span>}
            </p>
            <Link href={`/doctors/${d.id}`} className={`${open.length ? btnPrimary : btn}`}>
              View slots
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
