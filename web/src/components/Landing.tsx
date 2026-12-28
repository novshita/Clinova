"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

/* The signed-out front door: a dark, editorial page led by real screenshots of the product.
   Photos: drop a file in public/landing/ and set its path below. Empty means the product visuals are used. */
const HERO_PHOTO = ""; // e.g. "/landing/hero.jpg", shown full-bleed behind the hero text with a dark overlay

const BG = "bg-[#0c1a1d]";
const ALT = "bg-[#102226]";
const LINE = "border-white/15";
const MUTED = "text-[#b8c7c8]";
const BTN = "inline-flex min-h-12 items-center justify-center gap-2 rounded-lg px-6 text-sm font-bold uppercase tracking-wide transition-colors";
const BTN_PRIMARY = `${BTN} bg-[#f6b93b] text-[#14262b] hover:bg-[#ffd16b]`;
const BTN_GHOST = `${BTN} border-[1.5px] border-white/40 text-white hover:bg-white/10`;
const WRAP = "mx-auto w-full max-w-7xl px-5 md:px-8";

const LINKS = [["How it works", "#how"], ["Screens", "#screens"], ["FAQ", "#faq"], ["Emergency: call 112", "tel:112"]] as const;

type Shot = { src: string; alt: string };
const SHOTS = {
  home: { src: "/landing/patient-home.jpg", alt: "Patient home: today's token, next appointment and personal details" },
  slots: { src: "/landing/patient-slots.jpg", alt: "Booking a slot with a doctor, held for two minutes" },
  reception: { src: "/landing/reception.jpg", alt: "Reception board with every doctor's live queue" },
  consult: { src: "/landing/consult.jpg", alt: "Consultation screen with patient details, notes and prescription" },
  billing: { src: "/landing/billing.jpg", alt: "Billing screen with outstanding and paid invoices" },
  doctor: { src: "/landing/doctor.jpg", alt: "Doctor's queue with call next patient" },
  tv: { src: "/landing/tv.jpg", alt: "Waiting-room TV showing who is being served" },
} satisfies Record<string, Shot>;

/** A screenshot in a quiet browser frame. */
function Frame({ shot, className = "", priority }: { shot: Shot; className?: string; priority?: boolean }) {
  return (
    <div className={`overflow-hidden rounded-xl border-[1.5px] ${LINE} bg-[#0f2226] shadow-[0_30px_80px_-20px_rgba(0,0,0,.7)] ${className}`}>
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
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "reduce";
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

const Eyebrow = ({ children }: { children: React.ReactNode }) => <p className="mb-4 text-xs font-extrabold uppercase tracking-[0.14em] text-[#f6b93b]">{children}</p>;
const Arrow = () => <svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M2 12 12 2M5 2h7v7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>;

function Nav() {
  const [open, setOpen] = useState(false);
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
          <Link href="/login" className={`${BTN_PRIMARY} !min-h-11 !px-4`}>Log in</Link>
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
            <Link href="/login" className={`${BTN_PRIMARY} mt-8 !min-h-14`}>Log in</Link>
          </div>
        </nav>
      </div>
    </>
  );
}

const ROLES = [
  { who: "Patients", shot: SHOTS.home, text: "Book a slot, watch your place in line, and read your prescription in English or Hindi." },
  { who: "Reception", shot: SHOTS.reception, text: "See every doctor's queue, issue walk-in and emergency tokens, and take payment at the desk." },
  { who: "Doctors", shot: SHOTS.consult, text: "Call the next patient, see their age, blood group and allergies, and issue a prescription with safety checks." },
] as const;

const STEPS = [
  { t: "Book", shot: SHOTS.slots, d: "Pick a doctor and a time. The slot is held for two minutes while you confirm, so nobody else can take it. Full day? Join the waitlist and get the next cancelled slot." },
  { t: "Check in", shot: SHOTS.reception, d: "Reception sees the arrival, gives a token and the board updates for everyone. Walk-ins and emergencies join the same queue, with emergencies first." },
  { t: "Consult", shot: SHOTS.consult, d: "The doctor calls the next patient, sees their details and history, and issues a prescription. Allergy and interaction warnings must be acknowledged." },
  { t: "Pay", shot: SHOTS.billing, d: "An invoice is raised the moment the visit ends. Reception takes cash, card or UPI, and the patient sees the bill and prescription online." },
] as const;

const TABS = [
  { id: "patient", label: "Patient", shot: SHOTS.home, text: "Today's token and wait, the next appointment, last visit, notifications, and the personal details doctors will see." },
  { id: "reception", label: "Reception", shot: SHOTS.reception, text: "Every doctor with status, queue length and a wait estimate for the next arrival, plus walk-in and emergency tokens." },
  { id: "doctor", label: "Doctor", shot: SHOTS.doctor, text: "A calm queue: call next, start the consultation, skip a no-show, take a break. Nothing else on screen." },
  { id: "tv", label: "Waiting-room TV", shot: SHOTS.tv, text: "A large board for the waiting room: who is called, which room, and who is next. No names, only tokens." },
] as const;

const FAQ = [
  ["Is this a real clinic system?", "No. Clinova is a working demo with synthetic data and no server. It is not a medical device and holds no real patient records."],
  ["Where does the data live?", "Only in your browser. Screens in different tabs stay in sync, and clearing site data resets the demo."],
  ["Who can log in?", "Patients sign in with their Google account (simulated in this demo). Reception and doctors use email accounts issued by the clinic's management."],
  ["Does it work for people with disabilities?", "Every screen is checked against WCAG 2.2 AA. Text size is adjustable, motion can be reduced, and nothing relies on colour alone."],
] as const;

export default function Landing() {
  const [tab, setTab] = useState(0);
  const [step, setStep] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: React.KeyboardEvent) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    const n = (tab + d + TABS.length) % TABS.length;
    setTab(n);
    tabs.current[n]?.focus();
  };
  const t = TABS[tab];

  return (
    <div role="region" aria-label="Clinova" tabIndex={0} id="top" className={`fixed inset-0 z-40 overflow-auto ${BG} text-white`}>
      <Nav />

      {/* hero */}
      <section className="relative flex min-h-screen items-center overflow-hidden pb-16 pt-28">
        {HERO_PHOTO ? (
          <>
            <Image src={HERO_PHOTO} alt="" fill priority sizes="100vw" className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0c1a1d] via-[#0c1a1d]/80 to-transparent" />
          </>
        ) : (
          <div aria-hidden="true" className="absolute inset-0" style={{ backgroundImage: "radial-gradient(50% 60% at 85% 30%, rgba(11,95,95,.75), transparent 70%), radial-gradient(40% 50% at 0% 100%, rgba(246,185,59,.22), transparent 70%)" }} />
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
          <div className="relative">
            <Frame shot={SHOTS.reception} priority className="lg:[transform:perspective(1800px)_rotateY(-9deg)_rotateX(2deg)]" />
            <Frame shot={SHOTS.slots} className="absolute -bottom-8 -left-3 hidden w-[52%] sm:block lg:-left-14" />
            <Frame shot={SHOTS.tv} className="absolute -right-2 -top-8 hidden w-[34%] md:block lg:-right-6" />
          </div>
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
                <Reveal delay={i * 120} className={`h-full overflow-hidden rounded-xl border ${LINE} bg-[#13272c]`}>
                  <div className="h-52 overflow-hidden border-b border-white/10">
                    <Image src={r.shot.src} alt={r.shot.alt} width={1920} height={1200} sizes="(min-width:768px) 33vw, 100vw" className="h-full w-full object-cover object-top" />
                  </div>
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
          <Reveal><Frame shot={STEPS[step].shot} /></Reveal>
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

      {/* screens, tabbed */}
      <section id="screens" className="py-20 md:py-28">
        <div className={WRAP}>
          <Reveal className="mx-auto max-w-3xl text-center">
            <h2 className="text-[clamp(2rem,4.4vw,3.5rem)] leading-[1.08]">See every screen.</h2>
            <p className={`mt-5 text-lg ${MUTED}`}>These are the real screens, captured from the running app.</p>
          </Reveal>
          <div role="tablist" aria-label="Screens" onKeyDown={onKey} className="mt-10 flex flex-wrap justify-center gap-2">
            {TABS.map((x, i) => (
              <button key={x.id} ref={(el) => { tabs.current[i] = el; }} role="tab" id={`tab-${x.id}`} aria-selected={tab === i} aria-controls="screen-panel" tabIndex={tab === i ? 0 : -1} onClick={() => setTab(i)}
                className={`${BTN} !min-h-12 ${tab === i ? "bg-white text-[#14262b]" : "bg-white/10 text-white hover:bg-white/20"}`}>{x.label}</button>
            ))}
          </div>
          <div id="screen-panel" role="tabpanel" aria-labelledby={`tab-${t.id}`} className="mt-10 grid items-center gap-10 lg:grid-cols-[1.5fr_1fr]">
            <Frame shot={t.shot} />
            <div>
              <h3 className="text-3xl">{t.label}</h3>
              <p className={`mt-4 text-lg ${MUTED}`}>{t.text}</p>
              <Link href="/login" className={`${BTN_PRIMARY} mt-8`}>Open it in the demo <Arrow /></Link>
            </div>
          </div>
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
        <div aria-hidden="true" className="absolute inset-0" style={{ backgroundImage: "radial-gradient(45% 80% at 50% 120%, rgba(246,185,59,.25), transparent 70%)" }} />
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
          <Link href="/login" className="inline-flex min-h-11 items-center font-semibold text-white underline">Log in</Link>
        </div>
      </footer>
    </div>
  );
}
