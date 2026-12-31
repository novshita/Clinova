"use client";
import { useEffect, useState } from "react";
import { useReducedMotion } from "@/lib/motion";

/* Guided walkthroughs for the "How it works" section: a mock of the real screen, a pointer that moves and
   clicks, and a caption for every move. Each step has its own short script; it auto-plays and the dots let
   you jump. CSS only, no images. */

type Frame = { say: string; at: [x: number, y: number]; click?: boolean };
type Script = { frames: Frame[]; Screen: (p: { f: number }) => React.ReactNode };

const ink = "text-[#14262b]";
const muted = "text-[#4a5e63]";
const field = "mt-1 rounded-lg border-[1.5px] border-[#6b8084] bg-white px-2.5 py-2 text-sm";
const ease = "all .6s cubic-bezier(.2,.7,.2,1)";
const Btn = ({ on, children, dark }: { on?: boolean; children: React.ReactNode; dark?: boolean }) => (
  <span className={`inline-flex min-h-9 items-center rounded-lg border-2 px-3 text-sm font-bold ${on ? "border-[#0b5f5f] bg-[#0b5f5f] text-white" : dark ? "border-[#0b5f5f] bg-[#0b5f5f] text-white" : "border-[#0b5f5f] bg-white text-[#0b5f5f]"}`} style={{ transition: ease }}>{children}</span>
);
const Card = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => <div className={`rounded-xl border-[1.5px] border-[#cbd8d6] bg-white p-3 ${className}`}>{children}</div>;
const Nav = ({ items, on }: { items: string[]; on: number }) => (
  <div className="flex items-center gap-3 border-b-[1.5px] border-[#cbd8d6] bg-white px-3 py-2 text-xs font-semibold">
    <span className="flex items-center gap-1 font-display text-base font-extrabold text-[#0b5f5f]"><span className="grid size-5 place-items-center rounded-md bg-[#0b5f5f] text-[#f6b93b]">+</span>Clinova</span>
    {items.map((x, i) => <span key={x} className={`rounded-md px-2 py-1 ${i === on ? "bg-[#d6eeeb] text-[#0b5f5f]" : ""}`}>{x}</span>)}
  </div>
);

const SCRIPTS: Script[] = [
  {
    frames: [
      { say: "Open Book an appointment and pick a doctor.", at: [22, 46], click: true },
      { say: "Choose a date. Any day up to 90 days ahead.", at: [40, 56], click: true },
      { say: "Pick a time. It is held for you for 2 minutes.", at: [38, 74], click: true },
      { say: "Say why you are coming, and note any allergies.", at: [72, 60], click: true },
      { say: "Confirm. You get a confirmation in your inbox.", at: [78, 86], click: true },
    ],
    Screen: ({ f }) => (
      <div className={ink}>
        <Nav items={["Home", "Book an appointment", "My appointments"]} on={1} />
        <div className="grid grid-cols-[1.1fr_1fr] gap-3 p-3">
          <div>
            <p className="font-display text-lg font-extrabold">Dr. Meera Nair</p>
            <p className={`text-xs ${muted}`}>Dermatology · English, Malayalam</p>
            <p className="mt-2 text-xs font-bold">Choose a date</p>
            <div className={field} style={{ transition: ease, borderColor: f >= 1 ? "#0b5f5f" : undefined }}>{f >= 1 ? "Thu, 8 January 2027" : "Monday, 28 December (today)"}</div>
            <div className="mt-2 grid grid-cols-4 gap-1.5 text-center text-xs font-bold">
              {["15:00", "15:15", "15:30", "15:45", "16:00", "16:15", "16:30", "16:45"].map((t) => <span key={t} className={`rounded-md border-[1.5px] py-1.5 ${t === "15:30" && f >= 2 ? "border-[#0b5f5f] bg-[#0b5f5f] text-white" : "border-[#6b8084]"}`} style={{ transition: ease }}>{t}</span>)}
            </div>
            <p className={`mt-1.5 text-[11px] ${muted}`}>{f >= 2 ? <span className="chip chip-called !min-h-6 !text-[11px]">◉ Held for you · 1:58</span> : "Choosing a time holds it for 2 minutes."}</p>
          </div>
          <Card className="space-y-2" >
            <p className="text-xs font-bold">Reason for visit</p>
            <div className={field}>{f >= 3 ? "Rash on both arms, 3 days" : <span className={muted}>&nbsp;</span>}</div>
            <p className="text-xs font-bold">Allergies</p>
            <div className={field}>{f >= 3 ? "Penicillin" : <span className={muted}>&nbsp;</span>}</div>
            <div className="pt-1"><Btn on={f >= 4} dark>{f >= 4 ? "✔ Booked" : "Confirm booking"}</Btn></div>
          </Card>
        </div>
      </div>
    ),
  },
  {
    frames: [
      { say: "On the day, open Home. Your appointment is at the top.", at: [30, 50] },
      { say: "Tap Check in at the clinic when you arrive.", at: [26, 62], click: true },
      { say: "You get a token. It is also on the waiting-room TV.", at: [72, 52] },
      { say: "No booking? Reception issues a walk-in token at the desk.", at: [72, 80] },
      { say: "Follow the Live tracker: your place and the wait, updated live.", at: [40, 86], click: true },
    ],
    Screen: ({ f }) => (
      <div className={ink}>
        <Nav items={["Home", "Book an appointment", "Live tracker"]} on={f >= 4 ? 2 : 0} />
        <div className="grid grid-cols-[1fr_1fr] gap-3 p-3">
          <div className="space-y-3">
            <Card>
              <p className="font-display text-base font-extrabold">Today</p>
              <p className="text-xs">Your appointment is at <b>15:30</b> with Dr. Meera Nair.</p>
              <div className="mt-2"><Btn on={f >= 1} dark>{f >= 1 ? "✔ Checked in" : "Check in at the clinic"}</Btn></div>
            </Card>
            <Card className={f >= 4 ? "" : "opacity-40"} >
              <p className="text-xs font-bold">Live tracker</p>
              <p className="text-sm"><b>{f >= 4 ? "2 ahead" : "—"}</b> <span className={muted}>· about 10 min, likely 8 to 12</span></p>
              <div className="mt-1.5 h-1.5 rounded-full bg-[#e6eded]"><div className="h-full rounded-full bg-[#0b5f5f]" style={{ width: f >= 4 ? "40%" : "0%", transition: ease }} /></div>
            </Card>
          </div>
          <div className="space-y-3">
            <div className={`stub ${f >= 2 ? "" : "opacity-30"}`} style={{ transition: ease }}>
              <span className="stub-num !w-14 !text-xl">A-14</span>
              <div className="px-3 py-2 text-xs"><p className="font-bold">Demo Patient</p><span className="chip chip-wait !min-h-6 !text-[11px]">⏳ Waiting</span></div>
            </div>
            <Card className={f >= 3 ? "" : "opacity-40"} >
              <p className="text-xs font-bold">Reception · walk-in</p>
              <div className={field}>Patient name</div>
              <div className="mt-2"><Btn dark>Issue token</Btn></div>
            </Card>
          </div>
        </div>
      </div>
    ),
  },
  {
    frames: [
      { say: "The doctor presses Call next patient. The TV and reception update in under a second.", at: [24, 60], click: true },
      { say: "Start consultation. Your details, history and vitals are on one screen.", at: [26, 70], click: true },
      { say: "Add medicines from the catalogue with dose presets.", at: [68, 50], click: true },
      { say: "A safety check fires: the allergy warning must be acknowledged.", at: [72, 70], click: true },
      { say: "Issue. The prescription locks, with a QR code to verify it.", at: [78, 88], click: true },
    ],
    Screen: ({ f }) => (
      <div className={ink}>
        <Nav items={["My queue"]} on={0} />
        <div className="grid grid-cols-[1fr_1.2fr] gap-3 p-3">
          <div className="space-y-2">
            <div className={`stub ${f >= 1 ? "" : f >= 0 ? "stub-called" : ""}`} style={{ transition: ease }}>
              <span className="stub-num !w-14 !text-xl">A-14</span>
              <div className="px-3 py-2 text-xs"><p className="font-bold">Demo Patient</p><span className={`chip !min-h-6 !text-[11px] ${f >= 1 ? "chip-consult" : "chip-called"}`}>{f >= 1 ? "● In consultation" : "◉ Called"}</span></div>
            </div>
            <div className="flex flex-wrap gap-1.5"><Btn on={f === 0}>Call next patient</Btn><Btn on={f >= 1} dark>{f >= 1 ? "In room" : "Start consultation"}</Btn></div>
            <Card className={f >= 1 ? "" : "opacity-40"}><p className="text-xs font-bold">Patient details</p><p className="text-xs">30 years · Blood B+ · <span className="font-bold text-[#8f1d17]">Allergy: penicillin</span></p></Card>
          </div>
          <Card className={`space-y-2 ${f >= 2 ? "" : "opacity-40"}`}>
            <p className="text-xs font-bold">Prescription</p>
            <div className="flex flex-wrap gap-1"><Btn on={f >= 2}>+ Amoxicillin</Btn><Btn>+ Cetirizine</Btn></div>
            {f >= 2 && <p className="text-xs">Amoxicillin 500 mg · 1 capsule, 3 times a day, 5 days</p>}
            <div className="overflow-hidden" style={{ maxHeight: f >= 3 ? 40 : 0, transition: ease }}>
              <span className={`chip !min-h-7 !text-[11px] ${f >= 4 ? "chip-done" : "chip-warn"}`}>{f >= 4 ? "✔ Warning acknowledged" : "⚠ Allergy: penicillin · tick to continue"}</span>
            </div>
            <div className="pt-1"><Btn on={f >= 4} dark>{f >= 4 ? "✔ Issued · v1" : "Issue prescription"}</Btn></div>
          </Card>
        </div>
      </div>
    ),
  },
  {
    frames: [
      { say: "The moment the visit ends, an invoice is raised for you.", at: [26, 50] },
      { say: "At the desk, reception opens Billing and adds any extras.", at: [70, 40], click: true },
      { say: "Pay by cash, card or UPI. Card and UPI go through a gateway.", at: [66, 64], click: true },
      { say: "Approved. The invoice flips to Paid.", at: [72, 82], click: true },
      { say: "Your bill and prescription are in My visits, in English or Hindi.", at: [28, 84], click: true },
    ],
    Screen: ({ f }) => (
      <div className={ink}>
        <Nav items={f >= 1 && f < 4 ? ["Clinic board", "Billing", "Daily report"] : ["Home", "My visits"]} on={1} />
        <div className="grid grid-cols-[1fr_1.2fr] gap-3 p-3">
          <Card className="space-y-2">
            <p className="text-xs font-bold">Invoice INV-2041</p>
            <p className="font-display text-2xl font-extrabold">₹{f >= 1 ? "750" : "500"}</p>
            <p className={`text-xs ${muted}`}>Consultation ₹500{f >= 1 && " · Dressing ₹250"}</p>
            <span className={`chip !min-h-6 !text-[11px] ${f >= 3 ? "chip-done" : "chip-warn"}`} style={{ transition: ease }}>{f >= 3 ? "✔ Paid" : "ⓘ Outstanding"}</span>
            {f >= 4 && <p className="pt-1 text-xs"><b>My visits:</b> prescription + bill · <span className="chip chip-wait !min-h-6 !text-[11px]">हिंदी</span></p>}
          </Card>
          <Card className={`space-y-2 ${f >= 1 && f < 4 ? "" : "opacity-40"}`}>
            <p className="text-xs font-bold">Take payment</p>
            <div className="flex gap-1.5"><Btn>Cash</Btn><Btn>Card</Btn><Btn on={f >= 2}>UPI</Btn></div>
            <div className="overflow-hidden" style={{ maxHeight: f >= 2 ? 90 : 0, transition: ease }}>
              <div className="rounded-lg border-[1.5px] border-dashed border-[#6b8084] p-2 text-xs"><p className="font-bold">Mock gateway · ₹750</p><div className="mt-1.5 flex gap-1.5"><Btn on={f >= 3} dark>{f >= 3 ? "✔ Approved" : "Simulate approved"}</Btn><Btn>Declined</Btn></div></div>
            </div>
          </Card>
        </div>
      </div>
    ),
  },
];

export default function StepTutorial({ step }: { step: number }) {
  const reduce = useReducedMotion();
  const script = SCRIPTS[step];
  const n = script.frames.length;
  const [f, setF] = useState(0);
  const [key, setKey] = useState(step); // restart the script when the step changes
  if (key !== step) { setKey(step); setF(0); }
  const [manual, setManual] = useState(false); // once a dot is pressed, reduced motion no longer pins the last frame
  useEffect(() => {
    if (reduce) return;
    const id = setInterval(() => setF((x) => (x + 1) % n), 2600);
    return () => clearInterval(id);
  }, [reduce, n, step]);
  const shown = reduce && !manual ? n - 1 : f;
  const fr = script.frames[shown];

  return (
    <div className="overflow-hidden rounded-xl border border-white/15 bg-[#161616] shadow-[0_30px_80px_-20px_rgba(0,0,0,.9)]">
      <div className="flex gap-1.5 border-b border-white/10 px-3.5 py-2.5" aria-hidden="true">{[0, 1, 2].map((i) => <span key={i} className="size-2.5 rounded-full bg-white/25" />)}</div>
      <div className="relative bg-[#f3f7f6]" aria-hidden="true">
        <script.Screen f={shown} />
        {/* the pointer */}
        <div className="pointer-events-none absolute left-0 top-0" style={{ transform: `translate(${fr.at[0]}%, 0)`, width: "100%", height: "100%", transition: reduce ? "none" : "transform .7s cubic-bezier(.2,.7,.2,1)" }}>
          <div style={{ transform: `translateY(${fr.at[1]}%)`, height: "100%", transition: reduce ? "none" : "transform .7s cubic-bezier(.2,.7,.2,1)" }}>
            {fr.click && <span key={`${step}-${shown}`} className="absolute -left-3 -top-3 size-7 rounded-full border-2 border-[#f6b93b]" style={{ animation: reduce ? "none" : "ping 1s cubic-bezier(0,0,.2,1) 1" }} />}
            <svg width="22" height="26" viewBox="0 0 22 26" className="drop-shadow-md"><path d="M2 2 L2 20 L7 15 L10.5 23 L14 21.5 L10.5 14 L17 14 Z" fill="#14262b" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" /></svg>
          </div>
        </div>
      </div>
      <div className="flex items-center gap-3 border-t border-white/10 px-4 py-3">
        <div className="flex gap-1.5" role="group" aria-label="Tutorial frames">
          {script.frames.map((x, i) => <button key={i} aria-label={`Frame ${i + 1}: ${x.say}`} aria-current={i === shown} onClick={() => { setManual(true); setF(i); }} className={`h-2.5 rounded-full transition-all ${i === shown ? "w-6 bg-[#f6b93b]" : "w-2.5 bg-white/25 hover:bg-white/50"}`} />)}
        </div>
        <p className="text-sm text-white" aria-live="polite"><span className="mr-2 font-extrabold text-[#f6b93b]">{shown + 1}/{n}</span>{fr.say}</p>
      </div>
    </div>
  );
}
