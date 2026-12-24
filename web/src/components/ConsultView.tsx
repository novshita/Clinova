"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import PageTitle from "@/components/PageTitle";
import { btn, btnPrimary, mmss, useRun } from "@/components/queue-ui";
import { tokenLabel } from "@/lib/queue";
import { ageFrom } from "@/lib/profile";
import { medicineById, searchMedicines } from "@/lib/medicines";
import { downloadRxPdf } from "@/lib/pdf";
import { checkRx, frequencyLabel, FREQUENCIES, historyFor, latestRx, plainText, timingLabel, type Work } from "@/lib/rx";
import { actions, useStore } from "@/lib/store";
import type { Prescription, RxItem, Visit } from "@/lib/types";

const KIND = { ALLERGY: "⚠ Allergy", INTERACTION: "⚠ Interaction", DUPLICATE: "⚠ Duplicate" };

export default function ConsultView({ visitId }: { visitId: string }) {
  const data = useStore((s) => s.data);
  if (!data) return <p className="text-slate-600">Loading…</p>;
  const visit = data.visits.find((v) => v.id === visitId);
  if (!visit) return <p>Visit not found.</p>;
  const rx = latestRx(data, visitId);
  // keyed so a new prescription version (revise) resets the local editing state
  return <ConsultForm key={`${visit.id}:${rx?.id}`} visit={visit} rx={rx} />;
}

function ConsultForm({ visit, rx }: { visit: Visit; rx?: Prescription }) {
  const { data, now } = useStore();
  const router = useRouter();
  const { run, alert } = useRun();
  const [f, setF] = useState({
    notes: visit.notes, vitals: visit.vitals, allergies: visit.allergies,
    currentMedicines: visit.currentMedicines, followUpDate: visit.followUpDate,
  });
  const [items, setItems] = useState<RxItem[]>(rx?.items ?? []);
  const [acked, setAcked] = useState<string[]>(rx?.ackedWarnings ?? []);
  const [q, setQ] = useState("");
  const [saved, setSaved] = useState("");

  const locked = rx?.status === "ISSUED";
  const doctor = data?.doctors.find((d) => d.id === visit.doctorId);
  const p = visit.patientId ? data?.profiles[visit.patientId] : undefined;
  const age = p ? ageFrom(p.dob, now) : null;
  const history = data ? historyFor(data, visit.patientId, visit.id) : [];
  const warnings = checkRx(items, f.allergies, f.currentMedicines);
  const unacked = warnings.filter((w) => !acked.includes(w.key));
  const work: Work = { visit: f, items, acked: acked.filter((k) => warnings.some((w) => w.key === k)) };

  const patchItem = (i: number, p: Partial<RxItem>) => setItems(items.map((x, n) => (n === i ? { ...x, ...p } : x)));
  const add = (id: string) => {
    const med = medicineById(id)!;
    setItems([...items, { medicineId: id, strength: med.strengths[0], qty: med.preset.qty, frequency: med.preset.frequency, timing: med.preset.timing, durationDays: med.preset.days, notes: "" }]);
    setQ("");
  };

  async function save() {
    const r = await run(actions.saveWork(visit.id, work));
    if (r.ok) setSaved(`Saved at ${new Date().toLocaleTimeString("en-IN")}`);
  }
  async function finish() {
    const r = await run(
      (async () => {
        const s = await actions.saveWork(visit.id, work);
        return s.ok ? actions.complete(visit.tokenId) : s;
      })(),
    );
    if (r.ok) router.push("/doctor");
  }

  const token = data?.tokens.find((t) => t.id === visit.tokenId);
  const field = "mt-1.5 w-full font-normal";
  const lbl = "block font-bold text-[15px]";
  const card = "rounded-xl border border-slate-200 bg-white p-5 space-y-3";
  return (
    <div className="space-y-5">
      <PageTitle>{`Consultation · ${visit.patientName}`}</PageTitle>
      <h1 className="sr-only">Consultation · {visit.patientName}</h1>
      {/* patient strip: the same token stub as the queue */}
      <div className="stub flex-wrap">
        <span className="stub-num !w-24 !text-3xl">{token ? tokenLabel(token) : "—"}</span>
        <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div>
            <p className="flex flex-wrap items-center gap-2.5 font-display text-3xl font-extrabold leading-tight">
              {visit.patientName}
              <span className={`chip ${visit.completedAt ? "chip-done" : "chip-consult"}`}><span aria-hidden>{visit.completedAt ? "✔" : "●"}</span>{visit.completedAt ? "Done" : "In consultation"}</span>
            </p>
            <p className="text-slate-600">
              {doctor?.name} · reason: {visit.symptoms || "not given"}
              {!visit.completedAt && <> · in room {mmss(now - visit.startedAt)}</>}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {f.allergies && <span className="chip !min-h-11 !border-2 !border-red-300 !bg-white !text-red-900 !text-base"><span aria-hidden>⚠</span>Allergy: {f.allergies}</span>}
            <Link href="/doctor" className={btn}>Back to queue</Link>
            {!visit.completedAt && <button className={btnPrimary} onClick={finish}>Save and finish visit</button>}
          </div>
        </div>
      </div>
      {alert}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(15rem,0.8fr)_minmax(18rem,1fr)_minmax(22rem,1.35fr)]">
        <div className="space-y-5">
          <aside className={card}>
            <h2 className="text-2xl">Patient details</h2>
            {!p ? <p className="text-slate-600">No details on file. Ask the patient and note them here.</p> : (
              <dl className="grid grid-cols-2 gap-x-3 gap-y-2">
                {([
                  ["Age", age === null ? "" : `${age} years`], ["Gender", p.gender], ["Blood group", p.bloodGroup], ["Phone", p.phone],
                  ["Emergency contact", [p.emergencyName, p.emergencyPhone].filter(Boolean).join(" · ")],
                ] as const).map(([k, v]) => (
                  <div key={k} className={k === "Emergency contact" ? "col-span-2" : ""}>
                    <dt className="text-sm text-slate-600">{k}</dt>
                    <dd className="font-bold">{v || "Not given"}</dd>
                  </div>
                ))}
              </dl>
            )}
          </aside>
          <aside className={card}>
            <h2 className="text-2xl">History</h2>
            {history.length === 0 && <p className="text-slate-600">No earlier visits on record.</p>}
            {history.map(({ visit: v, rx: r }) => (
              <div key={v.id} className="space-y-1 border-t-[1.5px] border-slate-200 pt-3">
                <p className="font-bold">{v.date} · {v.symptoms || "no reason noted"}</p>
                {v.notes && <p className="text-slate-600">{v.notes}</p>}
                {r?.items.map((i, n) => <p key={n} className="text-slate-600">℞ {i.plain?.en}</p>)}
              </div>
            ))}
          </aside>
          <section className={card}>
            <h2 className="text-2xl">Vitals</h2>
            <div className="grid grid-cols-2 gap-3">
              {(["bp", "pulse", "temp", "weight"] as const).map((k) => (
                <label key={k} className={lbl}>{{ bp: "BP (mmHg)", pulse: "Pulse (bpm)", temp: "Temp (°C)", weight: "Weight (kg)" }[k]}
                  <input className={field} value={f.vitals[k]} onChange={(e) => setF({ ...f, vitals: { ...f.vitals, [k]: e.target.value } })} />
                </label>
              ))}
            </div>
          </section>
        </div>

        <section className={card}>
          <h2 className="text-2xl">Consultation notes</h2>
          <label className={lbl}>Allergies
            <input className={`${field} ${f.allergies ? "!border-amber-400 !bg-amber-50" : ""}`} value={f.allergies} onChange={(e) => setF({ ...f, allergies: e.target.value })} />
          </label>
          <label className={lbl}>Current medicines
            <input className={field} value={f.currentMedicines} onChange={(e) => setF({ ...f, currentMedicines: e.target.value })} />
          </label>
          <label className={lbl}>Notes
            <textarea className={field} rows={9} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} />
          </label>
          {saved && <p className="text-slate-600" role="status">{saved}</p>}
        </section>

        <section className="space-y-4 rounded-xl border-2 border-accent bg-white p-5">
          <h2 className="text-2xl">Prescription {rx && <span className="font-sans text-base font-normal text-slate-600">· v{rx.version} {rx.status === "ISSUED" ? "issued" : "draft"}</span>}</h2>

          {!locked && (
            <div className="space-y-2">
              <label className={lbl}>Search medicines
                <input className={field} value={q} placeholder="e.g. para, nsaid, antibiotic" onChange={(e) => setQ(e.target.value)} />
              </label>
              <ul className="flex flex-wrap gap-2">
                {searchMedicines(q).slice(0, q ? 12 : 8).map((m) => (
                  <li key={m.id}><button className={btn} onClick={() => add(m.id)}>+ {m.name}</button></li>
                ))}
              </ul>
            </div>
          )}

          {items.length === 0 && <p className="text-slate-600">No medicines yet.</p>}
          <ol className="space-y-3">
            {items.map((it, i) => {
              const med = medicineById(it.medicineId)!;
              const plain = plainText(it);
              const flagged = warnings.some((w) => w.key.includes(it.medicineId));
              return (
                <li key={i} className={`space-y-2 rounded-xl border-2 p-4 ${flagged ? "border-red-300" : "border-slate-200"}`}>
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-lg">{med.name}</strong>
                    {!locked && <button className="min-h-11 rounded-lg border-[1.5px] border-slate-300 px-3 font-bold text-red-900" onClick={() => setItems(items.filter((_, n) => n !== i))}>Remove</button>}
                  </div>
                  <fieldset disabled={locked} className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    <label className={lbl}>Strength
                      <select className={field} value={it.strength} onChange={(e) => patchItem(i, { strength: e.target.value })}>{med.strengths.map((x) => <option key={x}>{x}</option>)}</select>
                    </label>
                    <label className={lbl}>{med.form === "syrup" ? "ml" : `${med.form}s`}
                      <input type="number" min={0.5} step={0.5} className={field} value={it.qty} onChange={(e) => patchItem(i, { qty: Math.max(0.5, Number(e.target.value) || 0.5) })} />
                    </label>
                    <label className={lbl}>How often
                      <select className={field} value={it.frequency} onChange={(e) => patchItem(i, { frequency: e.target.value as RxItem["frequency"] })}>{FREQUENCIES.map((x) => <option key={x} value={x}>{frequencyLabel(x)}</option>)}</select>
                    </label>
                    <label className={lbl}>Timing
                      <select className={field} value={it.timing} onChange={(e) => patchItem(i, { timing: e.target.value as RxItem["timing"] })}>{(["AFTER_FOOD", "BEFORE_FOOD", "ANY"] as const).map((x) => <option key={x} value={x}>{timingLabel(x)}</option>)}</select>
                    </label>
                    <label className={lbl}>Days
                      <input type="number" min={1} className={field} value={it.durationDays} onChange={(e) => patchItem(i, { durationDays: Math.max(1, Math.round(Number(e.target.value)) || 1) })} />
                    </label>
                  </fieldset>
                  {!locked && (
                    <label className={lbl}>Extra instructions (optional)
                      <input className={field} value={it.notes} onChange={(e) => patchItem(i, { notes: e.target.value })} />
                    </label>
                  )}
                  <p className="text-slate-700">{plain.en}</p>
                  <p lang="hi" className="text-slate-700">{plain.hi}</p>
                </li>
              );
            })}
          </ol>

          {!locked && warnings.length > 0 && (
            <div className="space-y-2.5 rounded-xl border-2 border-red-300 bg-red-50 p-4" role="group" aria-label="Warnings">
              <h3 className="text-lg text-red-900">Warnings: acknowledge each to issue</h3>
              {warnings.map((w) => (
                <label key={w.key} className="flex items-start gap-2.5 font-semibold text-red-900">
                  <input type="checkbox" className="mt-0.5 flex-none" checked={acked.includes(w.key)} onChange={(e) => setAcked(e.target.checked ? [...acked, w.key] : acked.filter((k) => k !== w.key))} />
                  <span><strong>{KIND[w.kind]}.</strong> {w.message}</span>
                </label>
              ))}
            </div>
          )}

          <label className={`${lbl} max-w-xs`}>Follow-up date
            <input type="date" className={field} value={f.followUpDate} onChange={(e) => setF({ ...f, followUpDate: e.target.value })} />
          </label>

          <div className="flex flex-wrap items-center gap-2.5">
            {!locked ? (
              <>
                <button className={btn} onClick={save}>Save draft</button>
                <button className={btnPrimary} disabled={!items.length || unacked.length > 0} onClick={() => run(actions.issueRx(visit.id, work))}>
                  Issue prescription{unacked.length > 0 && ` (${unacked.length} warning${unacked.length > 1 ? "s" : ""} to acknowledge)`}
                </button>
              </>
            ) : (
              <div className="w-full space-y-2.5 rounded-xl border-2 border-dashed border-slate-400 p-4">
                <p className="font-bold"><span aria-hidden>🔒</span> Version {rx!.version} is issued and locked</p>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button className={btnPrimary} onClick={() => downloadRxPdf(rx!, visit, doctor)}>Download PDF</button>
                  <Link href={`/rx/${rx!.id}`} className={btn}>Verification page</Link>
                  <button className={btn} onClick={() => run(actions.reviseRx(visit.id))}>Revise (new version)</button>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
