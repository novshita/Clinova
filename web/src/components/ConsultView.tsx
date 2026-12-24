"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import PageTitle from "@/components/PageTitle";
import { btn, btnPrimary, mmss, useRun } from "@/components/queue-ui";
import { medicineById, searchMedicines } from "@/lib/medicines";
import { downloadRxPdf } from "@/lib/pdf";
import { checkRx, frequencyLabel, FREQUENCIES, historyFor, latestRx, plainText, timingLabel, type Work } from "@/lib/rx";
import { actions, useStore } from "@/lib/store";
import type { Prescription, RxItem, Visit } from "@/lib/types";

const input = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm";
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

  return (
    <div className="space-y-6">
      <PageTitle>{`Consultation · ${visit.patientName}`}</PageTitle>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Consultation · {visit.patientName}</h1>
          <p className="text-sm text-slate-600">
            {doctor?.name} · reason: {visit.symptoms || "not given"}
            {!visit.completedAt && <> · in room {mmss(now - visit.startedAt)}</>}
          </p>
        </div>
        <Link href="/doctor" className="text-sm underline">Back to queue</Link>
      </div>
      {alert}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <h2 className="font-semibold">Patient details</h2>
            <label className="block text-sm">Allergies
              <input className={`${input} ${f.allergies ? "border-amber-400 bg-amber-50" : ""}`} value={f.allergies} onChange={(e) => setF({ ...f, allergies: e.target.value })} />
            </label>
            <label className="block text-sm">Current medicines
              <input className={input} value={f.currentMedicines} onChange={(e) => setF({ ...f, currentMedicines: e.target.value })} />
            </label>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {(["bp", "pulse", "temp", "weight"] as const).map((k) => (
                <label key={k} className="block text-sm">{{ bp: "BP (mmHg)", pulse: "Pulse (bpm)", temp: "Temp (°C)", weight: "Weight (kg)" }[k]}
                  <input className={input} value={f.vitals[k]} onChange={(e) => setF({ ...f, vitals: { ...f.vitals, [k]: e.target.value } })} />
                </label>
              ))}
            </div>
            <label className="block text-sm">Notes
              <textarea className={input} rows={3} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} />
            </label>
            <label className="block text-sm max-w-xs">Follow-up date
              <input type="date" className={input} value={f.followUpDate} onChange={(e) => setF({ ...f, followUpDate: e.target.value })} />
            </label>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-semibold">Prescription {rx && <span className="font-normal text-slate-600">· v{rx.version} {rx.status === "ISSUED" ? "issued" : "draft"}</span>}</h2>
            </div>

            {!locked && (
              <div className="space-y-2">
                <label className="block text-sm">Search medicines
                  <input className={input} value={q} placeholder="e.g. para, nsaid, antibiotic" onChange={(e) => setQ(e.target.value)} />
                </label>
                <ul className="flex flex-wrap gap-2">
                  {searchMedicines(q).slice(0, q ? 12 : 8).map((m) => (
                    <li key={m.id}><button className={btn} onClick={() => add(m.id)}>+ {m.name}</button></li>
                  ))}
                </ul>
              </div>
            )}

            {items.length === 0 && <p className="text-sm text-slate-600">No medicines yet.</p>}
            <ol className="space-y-3">
              {items.map((it, i) => {
                const med = medicineById(it.medicineId)!;
                const plain = plainText(it);
                return (
                  <li key={i} className="rounded-lg border border-slate-200 p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <strong>{med.name}</strong>
                      {!locked && <button className="text-sm text-red-700 underline" onClick={() => setItems(items.filter((_, n) => n !== i))}>Remove</button>}
                    </div>
                    <fieldset disabled={locked} className="grid grid-cols-2 gap-2 sm:grid-cols-5 text-sm">
                      <label>Strength
                        <select className={input} value={it.strength} onChange={(e) => patchItem(i, { strength: e.target.value })}>{med.strengths.map((s) => <option key={s}>{s}</option>)}</select>
                      </label>
                      <label>{med.form === "syrup" ? "ml" : `${med.form}s`}
                        <input type="number" min={0.5} step={0.5} className={input} value={it.qty} onChange={(e) => patchItem(i, { qty: Math.max(0.5, Number(e.target.value) || 0.5) })} />
                      </label>
                      <label>How often
                        <select className={input} value={it.frequency} onChange={(e) => patchItem(i, { frequency: e.target.value as RxItem["frequency"] })}>{FREQUENCIES.map((x) => <option key={x} value={x}>{frequencyLabel(x)}</option>)}</select>
                      </label>
                      <label>Timing
                        <select className={input} value={it.timing} onChange={(e) => patchItem(i, { timing: e.target.value as RxItem["timing"] })}>{(["AFTER_FOOD", "BEFORE_FOOD", "ANY"] as const).map((x) => <option key={x} value={x}>{timingLabel(x)}</option>)}</select>
                      </label>
                      <label>Days
                        <input type="number" min={1} className={input} value={it.durationDays} onChange={(e) => patchItem(i, { durationDays: Math.max(1, Math.round(Number(e.target.value)) || 1) })} />
                      </label>
                    </fieldset>
                    {!locked && (
                      <label className="block text-sm">Extra instructions (optional)
                        <input className={input} value={it.notes} onChange={(e) => patchItem(i, { notes: e.target.value })} />
                      </label>
                    )}
                    <p className="text-sm text-slate-700">{plain.en}</p>
                    <p lang="hi" className="text-sm text-slate-700">{plain.hi}</p>
                  </li>
                );
              })}
            </ol>

            {!locked && warnings.length > 0 && (
              <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 space-y-2" role="group" aria-label="Warnings">
                <h3 className="font-semibold text-amber-900">Warnings: acknowledge each to issue</h3>
                {warnings.map((w) => (
                  <label key={w.key} className="flex items-start gap-2 text-sm">
                    <input type="checkbox" className="mt-1" checked={acked.includes(w.key)} onChange={(e) => setAcked(e.target.checked ? [...acked, w.key] : acked.filter((k) => k !== w.key))} />
                    <span><strong>{KIND[w.kind]}.</strong> {w.message}</span>
                  </label>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              {!locked ? (
                <>
                  <button className={btn} onClick={save}>Save draft</button>
                  <button className={btnPrimary} disabled={!items.length || unacked.length > 0} onClick={() => run(actions.issueRx(visit.id, work))}>
                    Issue prescription{unacked.length > 0 && ` (${unacked.length} warning${unacked.length > 1 ? "s" : ""} to acknowledge)`}
                  </button>
                </>
              ) : (
                <>
                  <button className={btnPrimary} onClick={() => downloadRxPdf(rx!, visit, doctor)}>Download PDF</button>
                  <Link href={`/rx/${rx!.id}`} className="text-sm underline">Verification page</Link>
                  <button className={btn} onClick={() => run(actions.reviseRx(visit.id))}>Revise (new version)</button>
                </>
              )}
              {saved && <span className="text-sm text-slate-600" role="status">{saved}</span>}
            </div>
          </section>

          {!visit.completedAt && (
            <button className={btnPrimary} onClick={finish}>Save and finish visit</button>
          )}
        </div>

        <aside className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 h-fit">
          <h2 className="font-semibold">History</h2>
          {history.length === 0 && <p className="text-sm text-slate-600">No earlier visits on record.</p>}
          {history.map(({ visit: v, rx: r }) => (
            <div key={v.id} className="border-t border-slate-100 pt-2 text-sm space-y-1">
              <p className="font-medium">{v.date} · {v.symptoms || "no reason noted"}</p>
              {v.notes && <p className="text-slate-600">{v.notes}</p>}
              {r?.items.map((i, n) => <p key={n} className="text-slate-600">℞ {i.plain?.en}</p>)}
            </div>
          ))}
        </aside>
      </div>
    </div>
  );
}
