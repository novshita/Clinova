"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import HeroFlow from "@/components/HeroFlow";
import StepTutorial from "@/components/StepTutorial";
import { DoctorScene, PatientScene, ReceptionScene, useFrame } from "@/components/RoleScenes";
import { useReducedMotion } from "@/lib/motion";
import { HOME } from "@/lib/roles";
import { useStore } from "@/lib/store";

/* The signed-out front door: a dark, editorial page led by real screenshots of the product.
   Photos: drop a file in public/landing/ and set its path below. Empty means the product visuals are used. */
const HERO_PHOTO = ""; // e.g. "/landing/hero.jpg", shown full-bleed behind the hero text with a dark overlay

const BG = "bg-[#000000]";
const ALT = "bg-[#121212]";
export const LINE = "border-white/15";
export const MUTED = "text-[#b5b5b5]";
const BTN = "inline-flex min-h-12 items-center justify-center gap-2 rounded-lg px-6 text-sm font-bold uppercase tracking-wide transition-colors";
export const BTN_PRIMARY = `${BTN} bg-[#f6b93b] text-[#14262b] hover:bg-[#ffd16b]`;
export const BTN_GHOST = `${BTN} border-[1.5px] border-white/40 text-white hover:bg-white/10`;
const WRAP = "mx-auto w-full max-w-7xl px-5 md:px-8";

const LINKS = [["How it works", "#how"], ["Specialties", "#specialties"], ["FAQ", "#faq"], ["Emergency: call 112", "tel:112"]] as const;

type Shot = { src: string; alt: string };
export const SHOTS = {
  reception: { src: "/landing/reception.jpg", alt: "Reception board with every doctor's live queue" },
  tv: { src: "/landing/tv.jpg", alt: "Waiting-room TV showing who is being served" },
} satisfies Record<string, Shot>;

/** A screenshot in a quiet browser frame. */
export function Frame({ shot, className = "", priority }: { shot: Shot; className?: string; priority?: boolean }) {
  return (
    <div className={`overflow-hidden rounded-xl border-[1.5px] ${LINE} bg-[#161616] shadow-[0_30px_80px_-20px_rgba(0,0,0,.7)] ${className}`}>
      <div className="flex gap-1.5 border-b border-white/10 px-3.5 py-2.5" aria-hidden="true">
        {[0, 1, 2].map((i) => <span key={i} className="size-2.5 rounded-full bg-white/25" />)}
      </div>
      <Image src={shot.src} alt={shot.alt} width={1920} height={1200} sizes="(min-width:1024px) 50vw, 100vw" priority={priority} className="block h-auto w-full" />
    </div>
  );
}

/** Fades and lifts into view once. Shown at once for reduced motion. */
function Reveal({ children, delay = 0, className = "" }: { children: React.ReactNode; delay?: number; className?: string }) {
  const [el, setEl] = useState<HTMLDivElement | null>(null);
  const [seen, setSeen] = useState(false);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (!el || reduce) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setSeen(true), io.disconnect()), { threshold: 0.12 });
    io.observe(el);
    return () => io.disconnect();
  }, [el, reduce]);
  const show = seen || reduce;
  return (
    <div ref={setEl} className={className} style={{ opacity: show ? 1 : 0, transform: show ? "none" : "translateY(28px)", transition: `opacity .7s cubic-bezier(.16,1,.3,1) ${delay}ms, transform .7s cubic-bezier(.16,1,.3,1) ${delay}ms` }}>
      {children}
    </div>
  );
}

export const Eyebrow = ({ children }: { children: React.ReactNode }) => <p className="mb-4 text-xs font-extrabold uppercase tracking-[0.14em] text-[#f6b93b]">{children}</p>;
const Arrow = () => <svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M2 12 12 2M5 2h7v7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>;

/** Where the visitor's sign-in button should go: the login page, or back into the app when already signed in. */
function usePortal() {
  const signedIn = useStore((s) => s.signedIn);
  const role = useStore((s) => s.role);
  return signedIn ? { href: HOME[role], label: "Back to my portal" } : { href: "/login", label: "Log in" };
}

function Nav() {
  const [open, setOpen] = useState(false);
  const portal = usePortal();
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);
  return (
    <>
      <header className={`fixed inset-x-0 top-0 z-50 flex items-center justify-between ${BG}/85 px-5 py-3 backdrop-blur-md md:px-8`}>
        <Link href="/" className="flex min-h-11 items-center gap-2.5 font-display text-xl font-extrabold uppercase tracking-tight text-white">
          <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#f6b93b" /><path d="M16 8v16M8 16h16" stroke="#14262b" strokeWidth="4" strokeLinecap="round" /></svg>
          Clinova
        </Link>
        <div className="flex items-center gap-2 md:gap-3">
          <a href="tel:112" className="hidden min-h-11 items-center px-3 text-sm font-semibold text-white underline-offset-4 hover:underline lg:inline-flex">Emergency desk: call 112</a>
          <Link href={portal.href} className={`${BTN_PRIMARY} !min-h-11 !px-4`}>{portal.label}</Link>
          <button aria-expanded={open} aria-controls="landing-menu" onClick={() => setOpen(!open)} className={`${BTN} !min-h-11 bg-white !px-4 text-[#14262b] hover:bg-[#e6eded]`}>{open ? "Close" : "Menu"}</button>
        </div>
      </header>
      <div className={`fixed inset-0 z-[60] ${open ? "" : "pointer-events-none"}`} inert={!open}>
        <button aria-label="Close menu" tabIndex={-1} onClick={() => setOpen(false)} className={`absolute inset-0 bg-black/50 backdrop-blur-sm transition-opacity duration-300 motion-reduce:transition-none ${open ? "opacity-100" : "opacity-0"}`} />
        <nav id="landing-menu" aria-label="Site" className={`absolute right-0 top-0 h-full w-[85%] max-w-sm border-l ${LINE} ${ALT} shadow-2xl transition-[transform,visibility] duration-500 ease-[cubic-bezier(.76,0,.24,1)] motion-reduce:transition-none ${open ? "visible translate-x-0" : "invisible translate-x-full"}`}>
          <div className="flex h-full flex-col justify-center gap-1 px-8">
            {LINKS.map(([label, href], i) => (
              <a key={label} href={href} onClick={() => setOpen(false)} style={{ transitionDelay: open ? `${100 + i * 60}ms` : "0ms" }}
                className={`inline-flex min-h-12 items-center font-display text-3xl font-extrabold text-white transition-all duration-500 hover:text-[#f6b93b] motion-reduce:transition-none ${open ? "translate-x-0 opacity-100" : "translate-x-8 opacity-0"}`}>{label}</a>
            ))}
            <Link href={portal.href} className={`${BTN_PRIMARY} mt-8 !min-h-14`}>{portal.label}</Link>
          </div>
        </nav>
      </div>
    </>
  );
}

const ROLES = [
  { who: "Patients", Scene: PatientScene, text: "Book a slot, watch your place in line from anywhere, and read your prescription in English or Hindi." },
  { who: "Reception", Scene: ReceptionScene, text: "See every doctor's queue, issue walk-in and emergency tokens, and take payment at the desk." },
  { who: "Doctors", Scene: DoctorScene, text: "Call the next patient, see their age, blood group and allergies, and issue a prescription with safety checks." },
] as const;

const STEPS = [
  { t: "Book", d: "Pick a doctor and a time. The slot is held for two minutes while you confirm, so nobody else can take it. Full day? Join the waitlist and get the next cancelled slot." },
  { t: "Check in", d: "Reception sees the arrival, gives a token and the board updates for everyone. Walk-ins and emergencies join the same queue, with emergencies first." },
  { t: "Consult", d: "The doctor calls the next patient, sees their details and history, and issues a prescription. Allergy and interaction warnings must be acknowledged." },
  { t: "Pay", d: "An invoice is raised the moment the visit ends. Reception takes cash, card or UPI, and the patient sees the bill and prescription online." },
] as const;


/* Flat pictures for the specialties, drawn in code (no photo assets): two inks, the card's own colour shows through. */
const ART = {
  face: (
    <g><ellipse cx="50" cy="52" rx="26" ry="30" fill="#e0a876" /><path d="M24 48c-4-28 56-28 52 0-6-12-18-14-26-14s-20 2-26 14z" fill="#14262b" /><circle cx="40" cy="54" r="2.5" fill="#14262b" /><circle cx="60" cy="54" r="2.5" fill="#14262b" /><path d="M42 68q8 6 16 0" fill="none" stroke="#14262b" strokeWidth="2.5" strokeLinecap="round" /><circle cx="62" cy="62" r="2" fill="#b97a4b" /><circle cx="36" cy="64" r="1.5" fill="#b97a4b" /><circle cx="78" cy="40" r="9" fill="none" stroke="currentColor" strokeWidth="3" /><path d="M85 47l9 9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></g>
  ),
  stethoscope: (
    <g fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"><path d="M30 16v30a20 20 0 0 0 40 0V16" /><path d="M50 66v8a16 16 0 0 0 32 0V62" /><circle cx="82" cy="52" r="9" fill="#f6b93b" stroke="currentColor" /><path d="M24 14h12M64 14h12" /></g>
  ),
  baby: (
    <g><circle cx="50" cy="56" r="30" fill="#f6d3b3" /><path d="M50 26c-3-8-14-8-14 0 5-1 9 1 14 5 5-4 9-6 14-5 0-8-11-8-14 0z" fill="#14262b" /><circle cx="40" cy="56" r="3" fill="#14262b" /><circle cx="60" cy="56" r="3" fill="#14262b" /><path d="M40 68q10 8 20 0" fill="none" stroke="#14262b" strokeWidth="3" strokeLinecap="round" /><circle cx="32" cy="64" r="4" fill="#e8a8a4" /><circle cx="68" cy="64" r="4" fill="#e8a8a4" /></g>
  ),
  heart: (
    <g><path d="M50 86S14 64 14 38a18 18 0 0 1 36-4 18 18 0 0 1 36 4c0 26-36 48-36 48z" fill="#b3261e" /><path d="M20 50h16l5-10 8 22 6-12h20" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></g>
  ),
  mother: (
    <g><circle cx="46" cy="22" r="11" fill="#e0a876" /><path d="M30 92V56c0-12 6-20 16-20 9 0 16 6 18 14 6 4 10 10 10 18 0 9-6 16-16 16H30z" fill="#f6b93b" /><path d="M46 92V70" stroke="#14262b" strokeWidth="3" strokeLinecap="round" /><circle cx="66" cy="66" r="7" fill="#fff" /></g>
  ),
  bone: (
    <g><path d="M30 24a9 9 0 1 1 12 8l16 16a9 9 0 1 1 8 12 9 9 0 1 1-12-8L38 36a9 9 0 1 1-8-12z" fill="#fff" stroke="#14262b" strokeWidth="2" strokeLinejoin="round" transform="rotate(-10 50 50)" /><path d="M58 70l16 16M66 62l14 14" stroke="#f6b93b" strokeWidth="4" strokeLinecap="round" /></g>
  ),
};
const SPECIALTIES = [["General Medicine", ART.stethoscope], ["Pediatrics", ART.baby], ["Dermatology", ART.face], ["Cardiology", ART.heart], ["Gynecology", ART.mother], ["Orthopedics", ART.bone]] as const;

const FAQ = [
  ["Is this a real clinic system?", "No. Clinova is a working demo with synthetic data and no server. It is not a medical device and holds no real patient records."],
  ["Where does the data live?", "Only in your browser. Screens in different tabs stay in sync, and clearing site data resets the demo."],
  ["Who can log in?", "Patients sign in with their Google account (simulated in this demo). Reception and doctors use email accounts issued by the clinic's management."],
  ["Does it work for people with disabilities?", "Every screen is checked against WCAG 2.2 AA. Text size is adjustable, motion can be reduced, and nothing relies on colour alone."],
] as const;

export default function Landing() {
  const [step, setStep] = useState(0);
  const portal = usePortal();
  const frame = useFrame();
  return (
    <div role="region" aria-label="Clinova" tabIndex={0} id="top" className={`fixed inset-0 z-40 overflow-auto ${BG} text-white`}>
      <Nav />

      {/* hero */}
      <section className="relative flex min-h-screen items-center overflow-hidden pb-16 pt-28">
        {HERO_PHOTO ? (
          <>
            <Image src={HERO_PHOTO} alt="" fill priority sizes="100vw" className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#000000] via-[#000000]/80 to-transparent" />
          </>
        ) : (
          <div aria-hidden="true" className="absolute inset-0" style={{ backgroundImage: "radial-gradient(50% 60% at 85% 30%, rgba(255,255,255,.06), transparent 70%), radial-gradient(40% 50% at 0% 100%, rgba(246,185,59,.14), transparent 70%)" }} />
        )}
        <div className={`${WRAP} relative grid items-center gap-12 lg:grid-cols-[1fr_1.15fr]`}>
          <div>
            <Eyebrow>For patients, reception and doctors</Eyebrow>
            <h1 className="text-[clamp(2.75rem,6vw,5.5rem)] leading-[1.02] tracking-tight">Clinic care that runs on time.</h1>
            <p className={`mt-6 max-w-xl text-lg ${MUTED}`}>One live queue from booking to billing. Patients book and track, reception runs the board, doctors call the next patient, and every screen shows the same truth within a second.</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/login" className={BTN_PRIMARY}>Try the live demo <Arrow /></Link>
              <a href="#how" className={BTN_GHOST}>See how it works</a>
            </div>
          </div>
          <div className="relative"><HeroFlow /></div>
        </div>
      </section>

      {/* proof strip */}
      <section aria-label="Key facts" className={`border-y ${LINE} ${ALT}`}>
        <dl className={`${WRAP} grid grid-cols-2 gap-y-8 py-10 lg:grid-cols-4`}>
          {[["2 min", "Slot held while you confirm"], ["Under 1 s", "For screens to stay in sync"], ["EN + हिंदी", "Prescriptions in plain language"], ["WCAG 2.2 AA", "Every screen checked"]].map(([n, l], i) => (
            <div key={n} className={`px-4 ${i ? "lg:border-l lg:border-white/15" : ""}`}>
              <dt className="font-display text-3xl font-extrabold md:text-4xl">{n}</dt>
              <dd className={`mt-1 text-sm ${MUTED}`}>{l}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* roles */}
      <section className="py-20 md:py-28">
        <div className={WRAP}>
          <Reveal className="mx-auto max-w-3xl text-center">
            <h2 className="text-[clamp(2rem,4.4vw,3.5rem)] leading-[1.08]">One system. Three people it works for.</h2>
            <p className={`mt-5 text-lg ${MUTED}`}>Each role signs in and sees only what it needs, from the same live queue.</p>
          </Reveal>
          <ul className="mt-14 grid gap-5 md:grid-cols-3">
            {ROLES.map((r, i) => (
              <li key={r.who}>
                <Reveal delay={i * 120} className={`h-full overflow-hidden rounded-xl border ${LINE} bg-[#1a1a1a]`}>
                  <div className="overflow-hidden border-b border-white/10" style={{ height: "15rem" }} aria-hidden="true"><r.Scene f={frame} /></div>
                  <div className="p-7">
                    <h3 className="text-2xl">{r.who}</h3>
                    <p className={`mt-3 ${MUTED}`}>{r.text}</p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* approach */}
      <section id="how" className={`${ALT} py-20 md:py-28`}>
        <div className={`${WRAP} grid items-center gap-12 lg:grid-cols-2`}>
          <Reveal><StepTutorial step={step} /></Reveal>
          <div>
            <Eyebrow>How it works</Eyebrow>
            <h2 className="text-[clamp(2rem,4.4vw,3.5rem)] leading-[1.08]">One flow, four steps.</h2>
            <div className={`mt-10 border-t ${LINE}`}>
              {STEPS.map((s, i) => (
                <div key={s.t} className={`border-b ${LINE}`}>
                  <h3>
                    <button aria-expanded={step === i} aria-controls={`step-${i}`} onClick={() => setStep(i)} className={`flex min-h-16 w-full items-center justify-between gap-4 text-left text-2xl transition-colors ${step === i ? "text-white" : "text-white/55 hover:text-white"}`}>
                      <span><span className="mr-4 text-sm text-[#f6b93b]">0{i + 1}</span>{s.t}</span>
                      <span aria-hidden="true" className={`transition-transform ${step === i ? "rotate-180" : ""}`}>⌄</span>
                    </button>
                  </h3>
                  <div id={`step-${i}`} role="region" aria-label={s.t} hidden={step !== i}><p className={`max-w-lg pb-6 ${MUTED}`}>{s.d}</p></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* specialties */}
      <section id="specialties" className="py-20 md:py-28">
        <div className={WRAP}>
          <Reveal className="mx-auto max-w-3xl text-center">
            <Eyebrow>Specialties</Eyebrow>
            <h2 className="text-[clamp(2rem,4.4vw,3.5rem)] leading-[1.08]">Six specialties. One queue.</h2>
            <p className={`mt-5 text-lg ${MUTED}`}>Every doctor in the clinic, bookable from the same place.</p>
          </Reveal>
          <ul className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SPECIALTIES.map(([name, art], i) => (
              <li key={name}>
                <Reveal delay={i * 80} className="h-full">
                  <Link href="/login" className={`group flex h-full flex-col rounded-xl border p-6 transition-colors ${i === 0 ? "border-[#f6b93b] bg-[#f6b93b] text-[#14262b]" : `${LINE} bg-[#1a1a1a] text-white hover:border-white/40`}`}>
                    <h3 className="text-2xl leading-tight md:text-3xl">{name}</h3>
                    <div className="mt-6 flex items-end justify-between gap-4">
                      <span aria-hidden="true" className={`grid size-11 shrink-0 place-items-center rounded-full border-[1.5px] text-sm font-semibold ${i === 0 ? "border-[#14262b]" : "border-white/60"}`}>0{i + 1}</span>
                      <svg viewBox="0 0 100 100" width="132" height="132" aria-hidden="true" className="shrink-0 transition-transform group-hover:scale-105">{art}</svg>
                    </div>
                  </Link>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* numbers */}
      <section className={`border-y ${LINE} ${ALT} py-20`}>
        <dl className={`${WRAP} grid gap-12 md:grid-cols-3`}>
          {[["< 1 s", "from a doctor's click to the TV and reception"], ["2 min", "a slot is held while a patient confirms"], ["10 min", "a waitlist offer stays open before the next person is asked"]].map(([n, l], i) => (
            <Reveal key={n} delay={i * 120}>
              <dt className="font-display text-[clamp(3rem,6vw,5rem)] font-extrabold leading-none text-[#f6b93b]">{n}</dt>
              <dd className={`mt-3 max-w-xs text-lg ${MUTED}`}>{l}</dd>
            </Reveal>
          ))}
        </dl>
      </section>

      {/* path */}
      <section className="py-20 md:py-28">
        <div className={WRAP}>
          <Eyebrow>From the door to the bill</Eyebrow>
          <h2 className="max-w-2xl text-[clamp(2rem,4.4vw,3.5rem)] leading-[1.08]">No guesswork. A clear, guided path.</h2>
          <ol className="mt-14 grid gap-10 md:grid-cols-4">
            {[["Book online or walk in", "Pick a time, or get a token at the desk."], ["Get a token, watch the wait", "A live position and a range, such as 12 to 18 minutes."], ["Be called, seen, prescribed", "The TV calls your token; the doctor sees your details."], ["Pay and take it home", "Pay at reception; the bill and prescription are online."]].map(([t2, d], i) => (
              <li key={t2}>
                <Reveal delay={i * 120}>
                  <div className="mb-5 flex items-center gap-3 text-sm font-extrabold tracking-widest text-[#f6b93b]">STEP 0{i + 1}<span className="h-px flex-1 bg-white/20" aria-hidden="true" /></div>
                  <h3 className="text-xl">{t2}</h3>
                  <p className={`mt-2 ${MUTED}`}>{d}</p>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* faq */}
      <section id="faq" className={`${ALT} py-20 md:py-28`}>
        <div className={`${WRAP} grid gap-12 lg:grid-cols-[1fr_1.4fr]`}>
          <div>
            <Eyebrow>Questions</Eyebrow>
            <h2 className="text-[clamp(2rem,4.4vw,3.5rem)] leading-[1.08]">Good to know.</h2>
          </div>
          <div className={`border-t ${LINE}`}>
            {FAQ.map(([q, a]) => (
              <details key={q} name="faq" className={`group border-b ${LINE}`}>
                <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 text-xl font-semibold marker:content-none"><span>{q}</span><span aria-hidden="true" className="text-2xl text-[#f6b93b] transition-transform group-open:rotate-45">+</span></summary>
                <p className={`max-w-xl pb-6 ${MUTED}`}>{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* closing call to action */}
      <section className="relative overflow-hidden py-24 text-center md:py-32">
        <div aria-hidden="true" className="absolute inset-0" style={{ backgroundImage: "radial-gradient(45% 80% at 50% 120%, rgba(246,185,59,.16), transparent 70%)" }} />
        <div className={`${WRAP} relative`}>
          <h2 className="mx-auto max-w-3xl text-[clamp(2.25rem,5vw,4.25rem)] leading-[1.05]">See it running in two minutes.</h2>
          <p className={`mx-auto mt-5 max-w-xl text-lg ${MUTED}`}>Log in as the demo patient, or as reception or a doctor, and follow one visit from booking to the bill.</p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Link href="/login" className={BTN_PRIMARY}>Try the live demo <Arrow /></Link>
            <a href="tel:112" className={BTN_GHOST}>Emergency: call 112</a>
          </div>
        </div>
      </section>

      <footer className={`border-t ${LINE} py-8`}>
        <div className={`${WRAP} flex flex-wrap items-center justify-between gap-4 text-sm ${MUTED}`}>
          <span className="font-display text-lg font-extrabold uppercase text-white">Clinova</span>
          <span>Demo with synthetic data. Not a medical device.</span>
          <Link href={portal.href} className="inline-flex min-h-11 items-center font-semibold text-white underline">{portal.label}</Link>
        </div>
      </footer>
    </div>
  );
}
