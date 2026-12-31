"use client";
import PageHeader from "@/components/PageHeader";
import { btn, btnDanger, btnPrimary, btnQuiet } from "@/components/queue-ui";
import type { Token } from "@/lib/types";
import { TokenLine } from "@/components/queue-ui";

// The living style guide: every token and component below is the real one, so this page cannot drift from the app.
const COLORS: [group: string, items: [name: string, hex: string, use: string][]][] = [
  ["Brand", [["Teal (patient accent)", "#0b5f5f", "Primary actions, links, active nav"], ["Indigo (reception)", "#3a3f8c", "Accent when signed in as reception"], ["Pine (doctor)", "#25603a", "Accent when signed in as a doctor"], ["Saffron", "#f6b93b", "Highlights: called, logo cross"]]],
  ["Neutrals", [["Ink", "#14262b", "Body text and headings"], ["Ink muted", "#4a5e63", "Secondary text (6:1 on canvas)"], ["Line", "#cbd8d6", "Card and divider outlines"], ["Canvas", "#f3f7f6", "Page background"], ["Surface", "#ffffff", "Cards and fields"]]],
  ["Status", [["Success", "#1b5430", "Done, paid, approved"], ["Warning", "#7a2a00", "Allergy, attention"], ["Danger", "#8f1d17", "Emergency, errors"], ["Info", "#123f7a", "In consultation"]]],
];
const TYPE: [string, string, string][] = [
  ["Display", "var(--fs-display)", "Login hero only"], ["Heading 1", "var(--fs-h1)", "One per screen"], ["Heading 2", "var(--fs-h2)", "Card and section titles"],
  ["Heading 3", "var(--fs-h3)", "Sub-sections"], ["Body", "var(--fs-body)", "Default text, 16px"], ["Small", "var(--fs-small)", "Hints and meta"], ["Caption", "var(--fs-caption)", "Eyebrows and labels"],
];
const sample = (over: Partial<Token>): Token => ({ id: "x", doctorId: "d1", patientName: "Anil Deshmukh", date: "", number: 14, type: "APPOINTMENT", status: "WAITING", reason: "Fever and body ache", allergies: "", issuedAt: 0, recalls: 0, recallAfter: [], ...over });

const H = ({ children }: { children: string }) => <h2 className="mb-4 mt-2">{children}</h2>;

export default function Design() {
  return (
    <div className="space-y-12">
      <PageHeader title="Design system" eyebrow="Clinova" lead="Calm, legible and clear about status. Colour is never the only signal, every control is at least 44px, and text meets WCAG 2.2 AA. Everything below is the live component, not a picture of it." />

      <section aria-labelledby="principles">
        <H>Principles</H>
        <ol className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[
            ["Status first", "A patient, a nurse and a doctor all need to know one thing: what happens next. Status is a chip with colour, icon and word."],
            ["Calm, not clinical", "Mint paper and deep teal, with saffron only for moments that need attention."],
            ["Large and clear", "48px fields, 44px buttons, 16px minimum text, and a Text size setting that scales it all."],
            ["One thing at a time", "Each screen has one H1, one primary action and generous spacing between groups."],
          ].map(([t, d], i) => (
            <li key={t} className="card card-tight">
              <p className="section-label">0{i + 1}</p>
              <h3 className="mt-1">{t}</h3>
              <p className="mt-2 text-ink-muted">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="color">
        <H>Colour</H>
        <div className="space-y-6">
          {COLORS.map(([g, items]) => (
            <div key={g}>
              <p className="section-label mb-2">{g}</p>
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {items.map(([n, hex, use]) => (
                  <li key={n} className="card !p-0 overflow-hidden">
                    <div className="h-16 border-b-[1.5px] border-line" style={{ background: hex }} />
                    <div className="p-3">
                      <p className="font-bold">{n}</p>
                      <p className="text-small text-ink-muted"><code>{hex}</code></p>
                      <p className="mt-1 text-small">{use}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-3 text-ink-muted">Role accents swap with one attribute (<code>data-role</code>), so every button, link and active state follows the signed-in role.</p>
      </section>

      <section aria-labelledby="type">
        <H>Typography</H>
        <p className="mb-4 text-ink-muted">Bricolage Grotesque for headings, Figtree for text, Noto Sans Devanagari for Hindi. Sizes are rem tokens, so the Text size setting scales everything.</p>
        <div className="card divide-y-[1.5px] divide-line !p-0">
          {TYPE.map(([n, v, use]) => (
            <div key={n} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-6 py-4">
              <span style={{ fontSize: v, fontFamily: n.startsWith("Body") || n === "Small" || n === "Caption" ? undefined : "var(--font-bricolage)", fontWeight: n.startsWith("Body") || n === "Small" || n === "Caption" ? 500 : 800, lineHeight: 1.15 }}>{n}: Book smarter. Wait shorter.</span>
              <span className="text-small text-ink-muted">{use}</span>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="space">
        <H>Spacing, radius and elevation</H>
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="card">
            <h3>Spacing (4px base)</h3>
            <ul className="mt-3 space-y-2">
              {["1", "2", "3", "4", "6", "8", "12", "16"].map((n) => (
                <li key={n} className="flex items-center gap-3 text-small"><span className="w-14 text-ink-muted">space-{n}</span><span className="h-3 rounded bg-accent" style={{ width: `var(--space-${n})` }} /><span>{Number(n) * 4}px</span></li>
              ))}
            </ul>
          </div>
          <div className="card">
            <h3>Radius</h3>
            <ul className="mt-3 space-y-3">
              {[["Fields, buttons", "0.75rem"], ["Cards, tiles", "1.25rem"], ["Chips, avatars", "999px"]].map(([n, r]) => (
                <li key={n} className="flex items-center gap-3 text-small"><span className="size-10 border-2 border-accent bg-accent-tint" style={{ borderRadius: r }} />{n} <span className="text-ink-muted">{r}</span></li>
              ))}
            </ul>
          </div>
          <div className="card">
            <h3>Elevation</h3>
            <ul className="mt-3 grid grid-cols-2 gap-4">
              {["xs", "sm", "md", "lg"].map((n) => (
                <li key={n} className="grid h-16 place-items-center rounded-lg bg-surface text-small font-bold" style={{ boxShadow: `var(--shadow-${n})` }}>shadow-{n}</li>
              ))}
            </ul>
            <p className="mt-3 text-small text-ink-muted">Cards xs, hover and popovers md or lg. Outlines stay: they carry the structure, shadows add depth.</p>
          </div>
        </div>
      </section>

      <section aria-labelledby="buttons">
        <H>Buttons</H>
        <div className="card space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <button className={btnPrimary}>Primary action</button>
            <button className={btn}>Secondary</button>
            <button className={btnQuiet}>Quiet</button>
            <button className={btnDanger}>Destructive</button>
            <button className={btnPrimary} disabled>Disabled</button>
          </div>
          <p className="text-small text-ink-muted">One primary per screen. All are 44px tall with a visible focus ring and a pressed state.</p>
        </div>
      </section>

      <section aria-labelledby="status">
        <H>Status and tokens</H>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="card space-y-3">
            <h3>Status chips</h3>
            <p className="flex flex-wrap gap-2">
              <span className="chip chip-wait">⏳ Waiting</span><span className="chip chip-called">◉ Called</span><span className="chip chip-consult">● In consultation</span>
              <span className="chip chip-done">✔ Done</span><span className="chip chip-skip">↷ Skipped</span><span className="chip chip-emerg">⚠ Emergency</span><span className="chip chip-warn">⚠ Allergy</span>
            </p>
            <p className="text-small text-ink-muted">Always icon, word and colour together.</p>
          </div>
          <div className="space-y-3">
            <TokenLine t={sample({})} />
            <TokenLine t={sample({ status: "CALLED", number: 15, patientName: "Meera Nair" })} />
          </div>
        </div>
      </section>

      <section aria-labelledby="forms">
        <H>Forms, tiles and empty states</H>
        <div className="grid gap-6 lg:grid-cols-3">
          <form className="card space-y-3" onSubmit={(e) => e.preventDefault()}>
            <label className="block font-bold">Full name<input className="mt-1.5 w-full font-normal" placeholder="As on your ID" /></label>
            <label className="block font-bold">Blood group<select className="mt-1.5 w-full font-normal"><option>B+</option><option>O+</option></select></label>
            <p className="text-small text-ink-muted">Labels sit above fields. Errors say what to do, in words.</p>
          </form>
          <div className="grid grid-cols-2 gap-3 self-start">
            {[["12", "Patients seen"], ["₹ 8,400", "Collected"], ["3", "Waiting"], ["₹ 950", "Outstanding"]].map(([v, l]) => (
              <div key={l} className="tile"><p className="tile-value">{v}</p><p className="tile-label">{l}</p></div>
            ))}
          </div>
          <div className="empty self-start">
            <p className="font-bold text-ink">No visits yet</p>
            <p>Your prescriptions and bills appear here after your first visit.</p>
            <button className={btn}>Book an appointment</button>
          </div>
        </div>
      </section>
    </div>
  );
}
