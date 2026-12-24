"use client";
import PageTitle from "@/components/PageTitle";
import Link from "next/link";
import { useState } from "react";
import DatePicker from "@/components/DatePicker";
import { getSlots } from "@/lib/booking";
import { useStore } from "@/lib/store";

export default function Home() {
  const { data, date, now } = useStore();
  const [specialty, setSpecialty] = useState("");
  const [language, setLanguage] = useState("");
  if (!data) return <p className="text-slate-600">Loading…</p>;

  const specialties = [...new Set(data.doctors.map((d) => d.specialty))].sort();
  const languages = [...new Set(data.doctors.flatMap((d) => d.languages))].sort();
  const rows = data.doctors
    .filter((d) => (!specialty || d.specialty === specialty) && (!language || d.languages.includes(language)))
    .map((d) => ({ d, open: getSlots(data, d.id, date, now).filter((s) => s.state === "open") }));

  const select = "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm";
  return (
    <div className="space-y-6">
      <PageTitle>Find a doctor</PageTitle>
      <h1 className="text-2xl font-semibold">Find a doctor</h1>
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
      <ul className="grid gap-4 sm:grid-cols-2">
        {rows.map(({ d, open }) => (
          <li key={d.id} className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <div>
              <h2 className="font-semibold">{d.name}</h2>
              <p className="text-sm text-slate-600">{d.specialty} · {d.languages.join(", ")}</p>
            </div>
            <p className="text-sm">
              {open.length ? <span className="text-teal-800">{open.length} open slots</span> : <span className="text-slate-600">No open slots this day</span>}
              {open.length > 0 && <span className="text-slate-600"> · next {open[0].start.slice(11)}</span>}
            </p>
            <Link href={`/doctors/${d.id}`} className="inline-block rounded-lg bg-teal-700 px-3 py-1.5 text-sm text-white hover:bg-teal-800">
              View slots
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
