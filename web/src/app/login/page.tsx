"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import PageTitle from "@/components/PageTitle";
import { HOME } from "@/lib/roles";
import { findStaff, STAFF, STAFF_PASSWORD } from "@/lib/staff";
import { actions } from "@/lib/store";

type Who = "patient" | "staff";

// the page's own size scale, so the hero reads as one composition at any width
const rise = (d: number) => ({ "--d": `${d}s` }) as React.CSSProperties;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
    <div
      role="region"
      aria-label="Log in"
      tabIndex={0}
      className="fixed inset-0 z-40 overflow-auto bg-[#0c1a1d] text-white"
      style={{ backgroundImage: "radial-gradient(60rem 38rem at 8% 92%, rgba(246,185,59,.34), transparent 65%), radial-gradient(48rem 40rem at 70% -10%, rgba(11,95,95,.9), transparent 70%)" }}
    >
      <PageTitle>Log in</PageTitle>
      <div className="mx-auto flex min-h-full max-w-[96rem] flex-col gap-8 p-4 lg:flex-row lg:gap-0 lg:p-[1.125rem]">
        {/* hero */}
        <section className="flex flex-1 flex-col justify-between gap-10 px-2 py-4 sm:px-6 lg:px-14 lg:py-10">
          <div className="rise flex items-center justify-between gap-4" style={rise(0)}>
            <Link href="/" aria-label="Clinova home" className="flex min-h-11 items-center gap-3 font-display text-3xl font-extrabold">
              <svg width="44" height="44" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#f6b93b" /><path d="M16 8v16M8 16h16" stroke="#14262b" strokeWidth="4" strokeLinecap="round" /></svg>
              Clinova
            </Link>
            <Link href="/emergency" className="inline-flex min-h-11 items-center font-semibold text-[#fbae05]">Emergency? Call for help</Link>
          </div>

          <div className="space-y-6">
            {/* decorative stub: the object that carries a patient through the clinic */}
            <div aria-hidden className="rise stub max-w-sm !border-[#e0a92e] !bg-white/95 text-[#14262b] [&::after]:!bg-[#0f2226] [&::before]:!bg-[#0f2226]" style={rise(0.2)}>
              <span className="stub-num stub-called !text-3xl">A-14</span>
              <div className="flex-1 px-4 py-3">
                <p className="font-bold">Anil Deshmukh</p>
                <span className="chip chip-called mt-1"><span>◉</span>Called · Room 2</span>
              </div>
            </div>
            <h1 className="font-display text-4xl font-semibold leading-[1.12] tracking-tight sm:text-6xl">
              <span className="rise block" style={rise(0.35)}>Book smarter.</span>
              <span className="rise block" style={rise(0.45)}>Wait shorter.</span>
              <span className="rise block" style={rise(0.55)}>Heal sooner.</span>
            </h1>
            <p className="rise max-w-xl text-lg text-[#cbd8d6] sm:text-xl" style={rise(0.7)}>
              From booking to billing, Clinova keeps patients, reception and doctors on one live queue.
            </p>
          </div>
        </section>

        {/* card */}
        <section className="rise rise-card flex w-full flex-none items-center rounded-[1.25rem] bg-white p-6 text-[#14262b] sm:p-10 lg:w-[46rem] lg:p-14" style={rise(0.15)}>
          <div className="mx-auto w-full max-w-xl space-y-6">
            <div className="rise space-y-2" style={rise(0.4)}>
              <h2 className="text-4xl sm:text-5xl">Welcome back!</h2>
              <p className="text-lg text-slate-600">Log in to book visits, run the queue or see patients.</p>
            </div>

            <fieldset className="rise" style={rise(0.5)}>
              <legend className="mb-2 font-bold">I am a</legend>
              <div role="radiogroup" className="flex gap-1 rounded-2xl bg-slate-100 p-1">
                {([["patient", "Patient"], ["staff", "Clinic staff"]] as const).map(([w, label]) => (
                  <button key={w} type="button" role="radio" aria-checked={who === w} onClick={() => pick(w)} className={`min-h-12 flex-1 rounded-[10px] font-bold ${who === w ? "bg-[#0b5f5f] text-white" : "text-slate-900 hover:bg-white"}`}>{label}</button>
                ))}
              </div>
            </fieldset>

            {error && <p role="alert" className="rounded-lg border-[1.5px] border-red-300 bg-red-50 px-3 py-2 font-semibold text-red-900">⚠ {error}</p>}

            {who === "patient" ? (
              <div className="space-y-4">
                {!chooser ? (
                  <button type="button" onClick={() => setChooser(true)} className="rise inline-flex min-h-16 w-full items-center justify-center gap-3 rounded-full border-2 border-slate-400 bg-white text-lg font-bold hover:border-[#0b5f5f]" style={rise(0.6)}>
                    <GoogleG />Continue with Google
                  </button>
                ) : (
                  <form onSubmit={googleSubmit} className="space-y-3 rounded-xl border-2 border-slate-200 p-4">
                    <p className="flex items-center gap-2 font-bold"><GoogleG />Choose a Google account</p>
                    <label className="block font-bold">Google email
                      <input type="email" required autoComplete="email" autoFocus placeholder="you@gmail.com" value={gmail} onChange={(e) => setGmail(e.target.value)} className="mt-2 !min-h-14 w-full font-normal" />
                    </label>
                    <p className="text-slate-600">Demo only: this does not contact Google, and any address works.</p>
                    <button className="inline-flex min-h-14 w-full items-center justify-center rounded-full bg-[#161515] text-lg font-bold text-[#f6b93b] hover:brightness-125">Continue</button>
                  </form>
                )}
                <div className="rise flex items-center gap-4 text-slate-600" style={rise(0.7)} aria-hidden="true">
                  <span className="h-px flex-1 bg-slate-200" />Or try it without an account<span className="h-px flex-1 bg-slate-200" />
                </div>
                <button type="button" onClick={async () => { await actions.loadDemo(); await patientIn(""); }} className="rise inline-flex min-h-16 w-full items-center justify-center rounded-full border-2 border-slate-400 bg-white text-lg font-bold hover:border-[#0b5f5f]" style={rise(0.8)}>
                  Continue as the demo patient
                </button>
                <p className="text-center text-slate-600">Patients sign in with their Google account.</p>
              </div>
            ) : (
              <form onSubmit={staffSubmit} className="space-y-5">
                <label className="rise block font-bold" style={rise(0.58)}>Work email
                  <input type="email" required autoComplete="username" placeholder="name@clinova.example" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-2 !min-h-14 w-full font-normal" />
                </label>
                <div className="rise" style={rise(0.66)}>
                  <label htmlFor="pw" className="block font-bold">Password</label>
                  <div className="relative mt-2">
                    <input id="pw" type={show ? "text" : "password"} required autoComplete="current-password" placeholder="Input your password" value={password} onChange={(e) => setPassword(e.target.value)} className="!min-h-14 w-full pr-14 font-normal" />
                    <button type="button" aria-label={show ? "Hide password" : "Show password"} aria-pressed={show} onClick={() => setShow(!show)} className="absolute right-1.5 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-lg text-slate-600 hover:text-slate-900">
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" />
                        {show && <path d="M4 4l16 16" />}
                      </svg>
                    </button>
                  </div>
                </div>
                <button className="rise inline-flex min-h-16 w-full items-center justify-center rounded-full bg-[#161515] text-lg font-bold text-[#f6b93b] hover:shadow-lg hover:brightness-125" style={rise(0.74)}>Login</button>
                <p className="text-slate-600">Reception and doctor accounts are created by the clinic&apos;s management.</p>
                <details className="rounded-xl border-[1.5px] border-slate-200 p-3">
                  <summary className="min-h-11 cursor-pointer font-bold leading-[2.75rem]">Demo staff accounts</summary>
                  <p className="text-slate-600">Every account uses the password <code className="font-bold text-slate-900">{STAFF_PASSWORD}</code>.</p>
                  <ul className="mt-2 space-y-1">
                    {STAFF.map((s) => (
                      <li key={s.email}>
                        <button type="button" className="min-h-11 text-left font-semibold text-[#0b5f5f] underline" onClick={() => { setEmail(s.email); setPassword(STAFF_PASSWORD); setError(""); }}>{s.email}</button>
                        <span className="text-slate-600"> · {s.role === "reception" ? "Reception" : `Doctor ${s.doctorId?.toUpperCase()}`}</span>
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
