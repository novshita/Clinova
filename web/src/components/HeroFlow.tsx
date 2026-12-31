"use client";
import { useEffect, useState } from "react";

/* The landing hero: four glass cards floating in perspective, one per step of a visit (book, token, consult,
   prescription). Every few seconds the front card slides away and the next one rises forward. CSS only, no images. */

const STEPS = [
  { t: "Book a slot", d: "Dr. Meera Nair · Monday 15:00" },
  { t: "Your token", d: "A-14 · about 15 min" },
  { t: "Consultation", d: "Notes, vitals and safety checks" },
  { t: "Prescription", d: "Plain language, English and Hindi" },
] as const;
const MUTED = "text-[#b5b5b5]";

// where a card sits by its depth: 0 is the front, 3 has just left and is fading back to the rear
const POSE = [
  { transform: "translate3d(0,0,0) rotateY(-8deg) rotateX(3deg)", opacity: 1 },
  { transform: "translate3d(9%,-16%,-140px) rotateY(-8deg) rotateX(3deg)", opacity: 0.72 },
  { transform: "translate3d(18%,-32%,-280px) rotateY(-8deg) rotateX(3deg)", opacity: 0.42 },
  { transform: "translate3d(-24%,22%,-60px) rotateY(-14deg) rotateX(3deg) scale(.94)", opacity: 0 },
];

function Body({ i }: { i: number }) {
  if (i === 0) return (
    <div className="mt-4 grid grid-cols-4 gap-2 text-center text-sm font-bold">
      {["14:45", "15:00", "15:15", "15:30"].map((t) => <span key={t} className={`rounded-md border py-2 ${t === "15:00" ? "border-[#f6b93b] bg-[#f6b93b] text-[#14262b]" : "border-white/25"}`}>{t}</span>)}
    </div>
  );
  if (i === 1) return (
    <div className="mt-3 flex items-end justify-between gap-3">
      <span className="font-display text-6xl font-extrabold leading-none">A-14</span>
      <span className="chip chip-called">◉ Called · Room 3</span>
    </div>
  );
  if (i === 2) return (
    <div className="mt-4 space-y-2">
      <p><span className={MUTED}>BP</span> 120/80 · <span className={MUTED}>Pulse</span> 78 · <span className={MUTED}>Temp</span> 37.8 °C</p>
      <span className="chip chip-warn">⚠ Allergy: penicillin</span>
    </div>
  );
  return (
    <div className="mt-4 flex items-center justify-between gap-4">
      <div><p className="text-lg font-bold">℞ Paracetamol 500 mg</p><p className={MUTED}>1 tablet after food, 3 days</p></div>
      <svg width="56" height="56" viewBox="0 0 7 7" fill="#fff" aria-hidden="true">{[0, 1, 2, 4, 5, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 28, 30, 32, 34, 36, 38, 40, 42, 44, 46, 48].map((n) => <rect key={n} x={n % 7} y={Math.floor(n / 7)} width="1" height="1" />)}</svg>
    </div>
  );
}

export default function HeroFlow() {
  const [step, setStep] = useState(0);
  // read once on the client; the page is client-rendered so there is no server markup to match
  const [reduce] = useState(() => typeof window !== "undefined" && (window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "reduce"));
  useEffect(() => {
    if (reduce) return;
    const id = setInterval(() => setStep((s) => (s + 1) % 4), 3000);
    return () => clearInterval(id);
  }, [reduce]);

  return (
    <div role="img" aria-label="How a visit flows: book a slot, get a token, see the doctor, receive the prescription" className="relative mx-auto aspect-[5/4] w-full max-w-[32rem] [perspective:1400px]">
      <div className="float absolute inset-x-0 bottom-0 top-[26%] [transform-style:preserve-3d]" aria-hidden="true">
        {STEPS.map((s, i) => {
          const depth = (i - step + 4) % 4;
          const pose = POSE[depth];
          return (
            <div key={s.t} className="absolute inset-x-0 bottom-0 rounded-2xl border border-white/15 bg-[#1a1a1a]/95 p-5 shadow-[0_40px_90px_-20px_rgba(0,0,0,.9)] backdrop-blur sm:p-6"
              style={{ ...pose, zIndex: 4 - depth, transition: reduce ? "none" : "transform 1s cubic-bezier(.2,.7,.2,1), opacity 1s" }}>
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#f6b93b]">Step 0{i + 1} · {s.t}</p>
                <span className="flex gap-1">{STEPS.map((_, n) => <span key={n} className={`h-1.5 w-4 rounded-full ${n === i ? "bg-[#f6b93b]" : "bg-white/20"}`} />)}</span>
              </div>
              <Body i={i} />
              <p className={`mt-4 text-sm ${MUTED}`}>{s.d}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
