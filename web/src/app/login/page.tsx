"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BTN_GHOST, BTN_PRIMARY, Eyebrow, Frame, LINE, MUTED, SHOTS } from "@/components/Landing";
import PageTitle from "@/components/PageTitle";
import { HOME } from "@/lib/roles";
import { findStaff, STAFF, STAFF_PASSWORD } from "@/lib/staff";
import { actions } from "@/lib/store";

type Who = "patient" | "staff";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FIELD = "mt-2 w-full !min-h-14 font-normal text-[#14262b]";
const CHOICE = "inline-flex min-h-14 w-full items-center justify-center gap-3 rounded-lg border-[1.5px] border-white/40 bg-white/5 text-lg font-bold text-white hover:bg-white/10";

function GoogleG() {
  return (
    <svg width="22" height="22" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z" />
      <path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
    </svg>
  );
}

export default function Login() {
  const router = useRouter();
  const [who, setWho] = useState<Who>("patient");
  const [show, setShow] = useState(false);
  const [chooser, setChooser] = useState(false); // the simulated Google account chooser
  const [gmail, setGmail] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function patientIn(mail: string) {
    await actions.signIn("patient", mail);
    router.push(HOME.patient);
  }
  async function googleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!EMAIL.test(gmail.trim())) return setError("Enter the email address of your Google account.");
    await patientIn(gmail.trim());
  }
  async function staffSubmit(e: React.FormEvent) {
    e.preventDefault();
    const acct = findStaff(email, password);
    if (!acct) return setError("That email and password do not match a staff account. Ask management for yours.");
    await actions.signIn(acct.role, acct.email, acct.doctorId);
    router.push(HOME[acct.role]);
  }
  const pick = (w: Who) => {
    setWho(w);
    setError("");
  };

  return (
    <div role="region" aria-label="Log in" tabIndex={0} className="fixed inset-0 z-40 overflow-auto bg-[#000000] text-white">
      <PageTitle>Log in</PageTitle>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ backgroundImage: "radial-gradient(50% 60% at 15% 30%, rgba(255,255,255,.06), transparent 70%), radial-gradient(40% 50% at 100% 100%, rgba(246,185,59,.12), transparent 70%)" }} />
      <header className="relative flex items-center justify-between px-5 py-3 md:px-8">
        <Link href="/" className="flex min-h-11 items-center gap-2.5 font-display text-xl font-extrabold uppercase tracking-tight">
          <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#f6b93b" /><path d="M16 8v16M8 16h16" stroke="#14262b" strokeWidth="4" strokeLinecap="round" /></svg>
          Clinova
        </Link>
        <div className="flex items-center gap-3">
          <a href="tel:112" className="hidden min-h-11 items-center px-3 text-sm font-semibold underline-offset-4 hover:underline sm:inline-flex">Emergency desk: call 112</a>
          <Link href="/" className={`${BTN_GHOST} !min-h-11 !px-4`}>Back to site</Link>
        </div>
      </header>

      <div className="relative mx-auto grid w-full max-w-7xl items-center gap-12 px-5 pb-16 pt-6 md:px-8 lg:min-h-[calc(100vh-4.25rem)] lg:grid-cols-[1.1fr_1fr] lg:pt-0">
        {/* left: the product */}
        <section className="hidden lg:block">
          <Eyebrow>One live queue, three roles</Eyebrow>
          <h1 className="text-[clamp(2.5rem,4.5vw,4.25rem)] leading-[1.04] tracking-tight">Welcome back.</h1>
          <p className={`mt-5 max-w-lg text-lg ${MUTED}`}>Patients book and track. Reception runs the board. Doctors call the next patient. Every screen shows the same truth within a second.</p>
          <div className="relative mt-10">
            <Frame shot={SHOTS.reception} priority className="[transform:perspective(1800px)_rotateY(6deg)]" />
            <Frame shot={SHOTS.tv} className="absolute -bottom-8 -right-4 w-[40%]" />
          </div>
        </section>

        {/* right: the form */}
        <section className={`rounded-xl border ${LINE} bg-[#1a1a1a] p-6 shadow-[0_30px_80px_-20px_rgba(0,0,0,.7)] sm:p-10`}>
          <div className="space-y-6">
            <div className="space-y-2">
              <h2 className="text-3xl sm:text-4xl">Log in</h2>
              <p className={MUTED}>Book visits, run the queue or see patients.</p>
            </div>

            <fieldset>
              <legend className="mb-2 text-xs font-extrabold uppercase tracking-[0.14em] text-[#f6b93b]">I am a</legend>
              <div role="radiogroup" className="flex gap-1 rounded-lg bg-white/10 p-1">
                {([["patient", "Patient"], ["staff", "Clinic staff"]] as const).map(([w, label]) => (
                  <button key={w} type="button" role="radio" aria-checked={who === w} onClick={() => pick(w)} className={`min-h-12 flex-1 rounded-md text-sm font-bold uppercase tracking-wide ${who === w ? "bg-white text-[#14262b]" : "text-white hover:bg-white/10"}`}>{label}</button>
                ))}
              </div>
            </fieldset>

            {error && <p role="alert" className="rounded-lg border-[1.5px] border-[#e8a8a4] bg-[#fdeceb] px-3 py-2 font-semibold text-[#8f1d17]">⚠ {error}</p>}

            {who === "patient" ? (
              <div className="space-y-4">
                {!chooser ? (
                  <button type="button" onClick={() => setChooser(true)} className={CHOICE}><GoogleG />Continue with Google</button>
                ) : (
                  <form onSubmit={googleSubmit} className={`space-y-3 rounded-lg border ${LINE} p-4`}>
                    <p className="flex items-center gap-2 font-bold"><GoogleG />Choose a Google account</p>
                    <label className="block font-bold">Google email
                      <input type="email" required autoComplete="email" autoFocus placeholder="you@gmail.com" value={gmail} onChange={(e) => setGmail(e.target.value)} className={FIELD} />
                    </label>
                    <p className={`text-sm ${MUTED}`}>Demo only: this does not contact Google, and any address works.</p>
                    <button className={`${BTN_PRIMARY} w-full !min-h-14`}>Continue</button>
                  </form>
                )}
                <div className={`flex items-center gap-4 text-sm ${MUTED}`} aria-hidden="true">
                  <span className="h-px flex-1 bg-white/15" />Or try it without an account<span className="h-px flex-1 bg-white/15" />
                </div>
                <button type="button" onClick={async () => { await actions.loadDemo(); await patientIn(""); }} className={`${BTN_PRIMARY} w-full !min-h-14 !text-base !normal-case !tracking-normal`}>Continue as the demo patient</button>
                <p className={`text-center text-sm ${MUTED}`}>Patients sign in with their Google account.</p>
              </div>
            ) : (
              <form onSubmit={staffSubmit} className="space-y-5">
                <label className="block font-bold">Work email
                  <input type="email" required autoComplete="username" placeholder="name@clinova.example" value={email} onChange={(e) => setEmail(e.target.value)} className={FIELD} />
                </label>
                <div>
                  <label htmlFor="pw" className="block font-bold">Password</label>
                  <div className="relative">
                    <input id="pw" type={show ? "text" : "password"} required autoComplete="current-password" placeholder="Your password" value={password} onChange={(e) => setPassword(e.target.value)} className={`${FIELD} pr-14`} />
                    <button type="button" aria-label={show ? "Hide password" : "Show password"} aria-pressed={show} onClick={() => setShow(!show)} className="absolute right-1.5 top-1/2 mt-1 grid size-11 -translate-y-1/2 place-items-center rounded-lg text-[#4a5e63] hover:text-[#14262b]">
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" />
                        {show && <path d="M4 4l16 16" />}
                      </svg>
                    </button>
                  </div>
                </div>
                <button className={`${BTN_PRIMARY} w-full !min-h-14`}>Login</button>
                <p className={`text-sm ${MUTED}`}>Reception and doctor accounts are created by the clinic&apos;s management.</p>
                <details className={`rounded-lg border ${LINE} p-3`}>
                  <summary className="min-h-11 cursor-pointer font-bold leading-[2.75rem]">Demo staff accounts</summary>
                  <p className={`text-sm ${MUTED}`}>Every account uses the password <code className="font-bold text-white">{STAFF_PASSWORD}</code>.</p>
                  <ul className="mt-2 space-y-1">
                    {STAFF.map((s) => (
                      <li key={s.email}>
                        <button type="button" className="min-h-11 text-left font-semibold text-[#f6b93b] underline" onClick={() => { setEmail(s.email); setPassword(STAFF_PASSWORD); setError(""); }}>{s.email}</button>
                        <span className={`text-sm ${MUTED}`}> · {s.role === "reception" ? "Reception" : `Doctor ${s.doctorId?.toUpperCase()}`}</span>
                      </li>
                    ))}
                  </ul>
                </details>
              </form>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
