"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import PageTitle from "@/components/PageTitle";
import { btn, btnPrimary, useRun } from "@/components/queue-ui";
import { getProfile, profileId } from "@/lib/profile";
import { rupees } from "@/lib/billing";
import { actions, useStore, type Role } from "@/lib/store";
import type { Profile } from "@/lib/types";

const ROLE_LABEL: Record<Role, string> = { patient: "Patient", reception: "Reception", doctor: "Doctor" };
const GENDERS = ["", "Female", "Male", "Other", "Prefer not to say"];
const BLOOD = ["", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const lbl = "block font-bold text-[15px]";
const field = "mt-1.5 w-full font-normal";

export default function ProfilePage() {
  const { data, role, doctorId } = useStore();
  if (!data) return <p className="text-slate-600">Loading…</p>;
  // keyed so switching role or doctor reloads the form from that profile
  return <ProfileForm key={profileId(role, doctorId)} role={role} doctorId={doctorId} />;
}

function ProfileForm({ role, doctorId }: { role: Role; doctorId: string }) {
  const { data, now } = useStore();
  const router = useRouter();
  const { run, alert } = useRun();
  const stored = getProfile(data!, role, doctorId);
  const [p, setP] = useState<Profile>(stored);
  const [saved, setSaved] = useState("");
  const doc = role === "doctor" ? data!.doctors.find((d) => d.id === doctorId) : undefined;
  const set = (k: keyof Profile) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setSaved("");
    setP({ ...p, [k]: e.target.value });
  };
  const initials = stored.name.replace("Dr. ", "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const r = await run(actions.saveProfile(role, p));
    setSaved(r.ok ? `Saved at ${new Date(Date.now()).toLocaleTimeString("en-IN")}` : "");
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageTitle>My profile</PageTitle>
      <div className="flex flex-wrap items-center gap-4">
        <span aria-hidden className="grid size-20 flex-none place-items-center rounded-full bg-accent-tint font-display text-3xl font-extrabold text-accent">{initials}</span>
        <div className="min-w-0 flex-1">
          <h1 className="text-4xl">{stored.name}</h1>
          <p className="flex flex-wrap items-center gap-2 text-slate-600">
            <span className="chip chip-consult">{ROLE_LABEL[role]}</span>
            {doc && <span>{doc.specialty}</span>}
            <span>{stored.email || "No email on file"}</span>
          </p>
        </div>
        <button className={btn} onClick={() => { actions.signOut(); router.push("/login"); }}>Log out</button>
      </div>

      <form onSubmit={save} className="space-y-5">
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-2xl">Account</h2>
          <label className={lbl}>Email (your login)
            <input type="email" autoComplete="email" className={field} value={p.email} onChange={set("email")} />
          </label>
          <p className="text-slate-600">Demo accounts have no password. Your login is the email above, and it is stored only in this browser.</p>
        </section>

        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-2xl">Personal details</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {role === "doctor" ? (
              <>
                <label className={lbl}>Name
                  <input className={`${field} !bg-slate-50`} value={p.name} readOnly aria-describedby="fixed-note" />
                </label>
                <label className={lbl}>Specialty
                  <input className={`${field} !bg-slate-50`} value={doc?.specialty ?? ""} readOnly aria-describedby="fixed-note" />
                </label>
                <label className={lbl}>Consultation fee
                  <input className={`${field} !bg-slate-50`} value={rupees(doc?.fee ?? 0)} readOnly aria-describedby="fixed-note" />
                </label>
                <label className={lbl}>Registration number
                  <input className={field} value={p.registrationNo} onChange={set("registrationNo")} />
                </label>
              </>
            ) : (
              <label className={`${lbl} sm:col-span-2`}>Full name
                <input className={field} value={p.name} onChange={set("name")} autoComplete="name" />
              </label>
            )}
            <label className={lbl}>Phone
              <input type="tel" inputMode="tel" autoComplete="tel" className={field} value={p.phone} onChange={set("phone")} placeholder="10-digit mobile number" />
            </label>
            {role === "reception" && (
              <label className={lbl}>Staff ID
                <input className={field} value={p.staffId} onChange={set("staffId")} />
              </label>
            )}
            {role === "patient" && (
              <>
                <label className={lbl}>Date of birth
                  <input type="date" className={field} value={p.dob} max={new Date(now).toISOString().slice(0, 10)} onChange={set("dob")} />
                </label>
                <label className={lbl}>Gender
                  <select className={field} value={p.gender} onChange={set("gender")}>{GENDERS.map((g) => <option key={g} value={g}>{g || "Not set"}</option>)}</select>
                </label>
                <label className={lbl}>Blood group
                  <select className={field} value={p.bloodGroup} onChange={set("bloodGroup")}>{BLOOD.map((g) => <option key={g} value={g}>{g || "Not set"}</option>)}</select>
                </label>
              </>
            )}
          </div>
          {role === "doctor" && <p id="fixed-note" className="text-slate-600">Name, specialty and fee are set by the clinic.</p>}
        </section>

        {role === "patient" && (
          <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-2xl">Health and emergency contact</h2>
            <label className={lbl}>Allergies
              <input className={field} value={p.allergies} onChange={set("allergies")} placeholder="For example, Penicillin" />
            </label>
            <p className="text-slate-600">Pre-filled on your booking form so the doctor sees it.</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className={lbl}>Emergency contact name
                <input className={field} value={p.emergencyName} onChange={set("emergencyName")} />
              </label>
              <label className={lbl}>Emergency contact phone
                <input type="tel" inputMode="tel" className={field} value={p.emergencyPhone} onChange={set("emergencyPhone")} />
              </label>
            </div>
          </section>
        )}

        {role === "doctor" && (
          <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-2xl">Public profile</h2>
            <label className={lbl}>Languages (separate with commas)
              <input className={field} value={p.languages} onChange={set("languages")} />
            </label>
            <label className={lbl}>About
              <textarea className={field} rows={3} value={p.bio} onChange={set("bio")} />
            </label>
            <p className="text-slate-600">Shown to patients when they search for a doctor.</p>
          </section>
        )}

        {alert}
        <div className="flex flex-wrap items-center gap-3">
          <button className={btnPrimary}>Save profile</button>
          {saved && <span role="status" className="font-semibold text-emerald-900">✔ {saved}</span>}
        </div>
      </form>
    </div>
  );
}
