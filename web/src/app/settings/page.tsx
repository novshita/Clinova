"use client";
import { useState } from "react";
import { Hero } from "@/components/Hero";
import PageHeader from "@/components/PageHeader";
import { btn } from "@/components/queue-ui";
import { setSetting, useSettings, type Settings } from "@/lib/settings";
import { actions, useStore } from "@/lib/store";

const THEMES: [Settings["theme"], string][] = [["dark", "Dark"], ["light", "Light"], ["system", "Match device"]];
const SIZES: [Settings["textSize"], string][] = [["normal", "Normal"], ["large", "Large"], ["xlarge", "Extra large"]];
const LANGS: [Settings["rxLang"], string][] = [["en", "English"], ["hi", "हिंदी"]];

function Choice<T extends string>({ label, hint, value, options, onChange }: { label: string; hint?: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  const id = label.replace(/\s/g, "-").toLowerCase();
  return (
    <div className="space-y-2">
      <p id={id} className="font-bold">{label}</p>
      {hint && <p className="text-slate-600">{hint}</p>}
      <div role="radiogroup" aria-labelledby={id} className="inline-flex gap-1 rounded-2xl bg-slate-100 p-1">
        {options.map(([v, text]) => (
          <button key={v} type="button" role="radio" aria-checked={value === v} onClick={() => onChange(v)} className={`min-h-11 rounded-[10px] px-4 ${value === v ? "bg-accent font-bold text-on-accent" : "font-semibold text-slate-900 hover:bg-surface"}`}>{text}</button>
        ))}
      </div>
    </div>
  );
}

function Toggle({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input type="checkbox" className="mt-1 flex-none" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span><span className="block font-bold">{label}</span><span className="block text-slate-600">{hint}</span></span>
    </label>
  );
}

export default function SettingsPage() {
  const s = useSettings();
  const role = useStore((st) => st.role);
  const [done, setDone] = useState("");
  const card = "space-y-5 card";
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => {
    setSetting(k, v);
    setDone("Saved");
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" lead="These are stored in this browser only and apply to every role." actions={<p role="status" className="font-semibold text-emerald-900">{done && `✔ ${done}. Changes apply straight away.`}</p>} />

      <Hero eyebrow="Your setup" title={`${THEMES.find(([v]) => v === s.theme)?.[1]} theme · ${SIZES.find(([v]) => v === s.textSize)?.[1].toLowerCase()} text`} sub={`${s.reduceMotion ? "Reduced motion" : "Full motion"}${role === "patient" ? ` · pop-ups ${s.popups ? "on" : "off"} · prescriptions in ${LANGS.find(([v]) => v === s.rxLang)?.[1]}` : ""}`} />

      <section className={card} aria-labelledby="appearance">
        <h2 id="appearance">Appearance</h2>
        <Choice label="Theme" hint="Dark matches the website. Match device follows your phone or computer." value={s.theme} options={THEMES} onChange={(v) => set("theme", v)} />
        <Choice label="Text size" hint="Makes all text and buttons larger." value={s.textSize} options={SIZES} onChange={(v) => set("textSize", v)} />
        <Toggle label="Reduce motion" hint="Turns off fades and the pulsing on called tokens." checked={s.reduceMotion} onChange={(v) => set("reduceMotion", v)} />
      </section>

      {role === "patient" && (
        <>
          <section className={card} aria-labelledby="alerts">
            <h2 id="alerts">Notifications</h2>
            <Toggle label="Pop-up alerts" hint="Show a pop-up when a new notification arrives. The Notifications page always keeps the full list." checked={s.popups} onChange={(v) => set("popups", v)} />
          </section>
          <section className={card} aria-labelledby="rxlang">
            <h2 id="rxlang">Prescriptions</h2>
            <Choice label="Default language" hint="The language My visits opens in. You can still switch it there." value={s.rxLang} options={LANGS} onChange={(v) => set("rxLang", v)} />
          </section>
        </>
      )}

      <section className={card} aria-labelledby="data">
        <h2 id="data">Demo data</h2>
        <p className="text-slate-600">Everything in this demo is synthetic and lives in this browser. Loading demo data replaces what is here, including profile edits.</p>
        <div className="flex flex-wrap gap-3">
          <button className={btn} onClick={async () => { await actions.loadDemo(); setDone("Demo data loaded"); }}>Load demo data</button>
          <button className={`${btn} !border-red-300 !text-red-900 hover:!bg-red-50`} onClick={async () => { if (confirm("Erase all demo data in this browser?")) { await actions.resetAll(); setDone("All data erased"); } }}>Reset all data</button>
        </div>
      </section>
    </div>
  );
}
