"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import PageTitle from "@/components/PageTitle";
import { actions, type Role } from "@/lib/store";

const HOME: Record<Role, string> = { patient: "/", reception: "/reception", doctor: "/doctor" };
const ROLES: [Role, string][] = [["patient", "Patient"], ["reception", "Reception"], ["doctor", "Doctor"]];

// the page's own size scale, so the hero reads as one composition at any width
const rise = (d: number) => ({ "--d": `${d}s` }) as React.CSSProperties;

export default function Login() {
  const router = useRouter();
  const [role, setRole] = useState<Role>("patient");
  const [show, setShow] = useState(false);
  const [email, setEmail] = useState("");

  async function enter(r: Role, mail = "") {
    await actions.signIn(r, mail);
    router.push(HOME[r]);
  }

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
            <span className="flex items-center gap-3 font-display text-3xl font-extrabold">
              <svg width="44" height="44" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#f6b93b" /><path d="M16 8v16M8 16h16" stroke="#14262b" strokeWidth="4" strokeLinecap="round" /></svg>
              Clinova
            </span>
            <Link href="/" className="inline-flex min-h-11 items-center font-semibold text-[#fbae05]">← Back to doctors</Link>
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
        <section data-role={role} className="rise rise-card flex w-full flex-none items-center rounded-[1.25rem] bg-white p-6 text-[#14262b] sm:p-10 lg:w-[46rem] lg:p-14" style={rise(0.15)}>
          <form
            className="mx-auto w-full max-w-xl space-y-6"
            onSubmit={(e) => { e.preventDefault(); void enter(role, email); }}
          >
            <div className="rise space-y-2" style={rise(0.4)}>
              <h2 className="text-4xl sm:text-5xl">Welcome back!</h2>
              <p className="text-lg text-slate-600">Log in to book visits, run the queue or see patients.</p>
            </div>

            <fieldset className="rise" style={rise(0.5)}>
              <legend className="mb-2 font-bold">Log in as</legend>
              <div role="radiogroup" className="flex gap-1 rounded-2xl bg-slate-100 p-1">
                {ROLES.map(([r, label]) => (
                  <button
                    key={r}
                    type="button"
                    role="radio"
                    aria-checked={role === r}
                    onClick={() => setRole(r)}
                    className={`min-h-12 flex-1 rounded-[10px] font-bold ${role === r ? "bg-accent text-white" : "text-slate-900 hover:bg-white"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </fieldset>

            <label className="rise block font-bold" style={rise(0.58)}>Email
              <input type="email" required autoComplete="email" placeholder="Input your email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-2 !min-h-14 w-full font-normal" />
            </label>

            <div className="rise" style={rise(0.66)}>
              <label htmlFor="pw" className="block font-bold">Password</label>
              <div className="relative mt-2">
                <input id="pw" type={show ? "text" : "password"} required autoComplete="current-password" placeholder="Input your password" className="!min-h-14 w-full pr-14 font-normal" />
                <button
                  type="button"
                  aria-label={show ? "Hide password" : "Show password"}
                  aria-pressed={show}
                  onClick={() => setShow(!show)}
                  className="absolute right-1.5 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-lg text-slate-600 hover:text-slate-900"
                >
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" />
                    {show && <path d="M4 4l16 16" />}
                  </svg>
                </button>
              </div>
            </div>

            <button className="rise inline-flex min-h-16 w-full items-center justify-center rounded-full bg-[#161515] text-lg font-bold text-[#f6b93b] hover:shadow-lg hover:brightness-125" style={rise(0.74)}>
              Login
            </button>

            <div className="rise flex items-center gap-4 text-slate-600" style={rise(0.82)} aria-hidden="true">
              <span className="h-px flex-1 bg-slate-200" />Or try it without an account<span className="h-px flex-1 bg-slate-200" />
            </div>

            <button
              type="button"
              className="rise inline-flex min-h-16 w-full items-center justify-center gap-2 rounded-full border-2 border-slate-400 bg-white text-lg font-bold hover:border-accent"
              style={rise(0.9)}
              onClick={async () => { await actions.loadDemo(); enter("patient"); }}
            >
              Continue as the demo patient
            </button>

            <p className="rise text-center text-slate-600" style={rise(0.98)}>
              Demo only: any email and password works, and data stays in this browser.
            </p>
          </form>
        </section>
      </div>
    </div>
  );
}
