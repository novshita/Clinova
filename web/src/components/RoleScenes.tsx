"use client";
import { useEffect, useState } from "react";

/* Three small animated scenes for the landing page, one per role. Each plays a four-frame story on a shared
   clock and loops. CSS transitions only; under reduced motion the last frame is shown still. */

const MUTED = "text-[#b5b5b5]";
const ease = "all .7s cubic-bezier(.2,.7,.2,1)";

/** Shared frame clock, 0..3. */
export function useFrame(ms = 1600) {
  const [reduce] = useState(() => typeof window !== "undefined" && (window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "reduce"));
  const [f, setF] = useState(reduce ? 3 : 0);
  useEffect(() => {
    if (reduce) return;
    const id = setInterval(() => setF((x) => (x + 1) % 4), ms);
    return () => clearInterval(id);
  }, [reduce, ms]);
  return f;
}

/** Patient: the wait shrinks, then the token is called. */
export function PatientScene({ f }: { f: number }) {
  const ahead = 3 - f;
  const called = f === 3;
  return (
    <div className="flex h-full flex-col justify-center gap-4 p-6">
      <div className={`flex items-center justify-between rounded-xl border-2 p-4 ${called ? "border-[#f6b93b] bg-[#f6b93b] text-[#14262b]" : "border-white/20 bg-white/5"}`} style={{ transition: ease }}>
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] opacity-70">Your token</p>
          <p className="font-display text-5xl font-extrabold leading-none">A-14</p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-extrabold" style={{ transition: ease }}>{called ? "Please come in" : `${ahead} ahead`}</p>
          <p className={called ? "font-semibold" : MUTED}>{called ? "Room 3 · Dr. Asha Rao" : `about ${ahead * 5} min`}</p>
        </div>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-[#f6b93b]" style={{ width: `${(f / 3) * 100}%`, transition: "width .7s cubic-bezier(.2,.7,.2,1)" }} /></div>
      <p className={`text-sm ${MUTED}`}>{called ? "A buzz on your phone and your number on the TV." : "Your place and wait, updated live. Step out for a coffee."}</p>
    </div>
  );
}

const LANES = [
  { doc: "Dr. Rao", tokens: ["W03", "W04", "W05"] },
  { doc: "Dr. Nair", tokens: ["W01", "W02"] },
  { doc: "Dr. Qureshi", tokens: ["A-14", "W06"] },
];
/** Reception: a walk-in joins, an emergency jumps the queue, a doctor calls next. */
export function ReceptionScene({ f }: { f: number }) {
  const chip = (t: string, tone: "wait" | "emerg" | "called" = "wait") => (
    <span key={t} className={`inline-flex h-8 items-center rounded-md border px-2 text-xs font-extrabold ${tone === "emerg" ? "border-[#b3261e] bg-[#b3261e] text-white" : tone === "called" ? "border-[#f6b93b] bg-[#f6b93b] text-[#14262b]" : "border-white/25 bg-white/5"}`} style={{ transition: ease }}>{t}</span>
  );
  return (
    <div className="flex h-full flex-col justify-center gap-2.5 p-6">
      {LANES.map((l, i) => {
        let toks = l.tokens.map((t) => chip(t));
        if (i === 0 && f >= 1) toks = [...toks, chip("W07")]; // walk-in joins
        if (i === 1 && f >= 2) toks = [chip("E03", "emerg"), ...toks]; // emergency goes first
        if (i === 2 && f >= 3) toks = [chip("A-14", "called"), ...toks.slice(1)]; // called next
        return (
          <div key={l.doc} className="flex items-center gap-3">
            <span className="w-20 shrink-0 text-sm font-bold">{l.doc}</span>
            <div className="flex flex-1 gap-1.5 overflow-hidden">{toks}</div>
          </div>
        );
      })}
      <p className={`mt-2 text-sm ${MUTED}`} style={{ transition: ease }}>{["Every doctor's queue on one board.", "A walk-in gets a token in two taps.", "An emergency goes straight to the front.", "A doctor calls next; the TV updates in under a second."][f]}</p>
    </div>
  );
}

/** Doctor: a medicine is added, a safety check blocks issuing until acknowledged, then it is issued. */
export function DoctorScene({ f }: { f: number }) {
  return (
    <div className="flex h-full flex-col justify-center gap-3 p-6">
      <div className="rounded-xl border border-white/20 bg-white/5 p-4">
        <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#f6b93b]">Prescription · Nisha Patel</p>
        <p className="mt-2 font-bold" style={{ transition: ease, opacity: f >= 0 ? 1 : 0 }}>℞ Amoxicillin 500 mg <span className={`font-normal ${MUTED}`}>· 1 capsule, 3 times a day, 5 days</span></p>
        <div className="mt-2 overflow-hidden" style={{ maxHeight: f >= 1 ? 48 : 0, transition: "max-height .7s cubic-bezier(.2,.7,.2,1)" }}>
          <label className={`inline-flex items-center gap-2 rounded-md border px-2 py-1.5 text-sm font-bold ${f >= 2 ? "border-white/25 bg-white/5" : "border-[#e8a8a4] bg-[#fdeceb] text-[#8f1d17]"}`} style={{ transition: ease }}>
            <span className={`grid size-4 place-items-center rounded-sm border ${f >= 2 ? "border-[#f6b93b] bg-[#f6b93b] text-[#14262b]" : "border-current"}`}>{f >= 2 ? "✓" : ""}</span>
            ⚠ Allergy: penicillin, {f >= 2 ? "acknowledged" : "acknowledge to continue"}
          </label>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <span className={`inline-flex min-h-10 items-center rounded-lg px-4 text-sm font-bold uppercase tracking-wide ${f >= 3 ? "bg-[#f6b93b] text-[#14262b]" : f >= 1 ? "bg-white/10 text-white/40" : "bg-[#f6b93b] text-[#14262b]"}`} style={{ transition: ease }}>{f >= 3 ? "Issued · v1" : "Issue prescription"}</span>
        <span className={`text-sm ${MUTED}`} style={{ transition: ease }}>{["Add a medicine from the catalogue.", "A warning blocks issuing.", "Acknowledged, and logged.", "Locked, with a QR code to verify."][f]}</span>
      </div>
    </div>
  );
}
