import Link from "next/link";
import { btn } from "@/components/queue-ui";

/* The one lead element of a signed-in screen: an accent card with an eyebrow, a big title, a line under it
   and at most two actions. Everything else on the screen is secondary to it. */

export const heroSolid = `${btn} !border-surface !bg-surface !text-accent`;
export const heroGhost = `${btn} !border-current !bg-transparent !text-on-accent hover:!bg-white/10`;

export function Hero({ eyebrow, title, sub, actions, children, big, live }: { eyebrow: string; title: React.ReactNode; sub?: React.ReactNode; actions?: React.ReactNode; children?: React.ReactNode; big?: boolean; live?: boolean }) {
  return (
    <section aria-label={eyebrow} aria-live={live ? "polite" : undefined} className="flex flex-col justify-between gap-6 rounded-xl bg-accent p-6 text-on-accent shadow-[var(--shadow-md)] sm:p-8">
      <div>
        <p className="text-xs font-extrabold uppercase tracking-[0.14em] opacity-80">{eyebrow}</p>
        <p className={`mt-3 font-display font-extrabold leading-none ${big ? "text-[clamp(3.5rem,8vw,6rem)]" : "text-[clamp(2rem,4.5vw,3.25rem)] leading-[1.05]"}`}>{title}</p>
        {sub && <div className="mt-3 max-w-xl text-lg opacity-90">{sub}</div>}
        {children}
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </section>
  );
}

/** A compact secondary card that is one link: label, value, arrow. */
export function LinkCard({ href, label, value, note, tone }: { href: string; label: string; value: React.ReactNode; note?: React.ReactNode; tone?: "danger" }) {
  return (
    <Link href={href} className={`card card-tight card-link flex items-center gap-3 ${tone === "danger" ? "!border-red-300" : ""}`}>
      <span className="min-w-0 flex-1">
        <span className="section-label block">{label}</span>
        <span className={`mt-1 block font-bold ${tone === "danger" ? "text-red-900" : ""}`}>{value}</span>
        {note && <span className="block text-sm text-slate-600">{note}</span>}
      </span>
      <span aria-hidden="true" className="text-xl text-slate-400">→</span>
    </Link>
  );
}

/** A date like "Fri, 1 Jan" from YYYY-MM-DD. */
export const nice = (iso: string) => new Date(`${iso}T00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
