"use client";
import { useEffect, useRef, useState } from "react";
import { actions, useStore } from "@/lib/store";
import { addDays, localDate } from "@/lib/slots";

// shortcut: the 90-day window is only enforced here in the picker, not in the booking rules; move it there if staff can book beyond it
const WINDOW_DAYS = 90;
const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const pad = (n: number) => String(n).padStart(2, "0");
const monthKey = (d: string) => d.slice(0, 7);
const shiftMonth = (key: string, n: number) => {
  const [y, m] = key.split("-").map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
};
const longDate = (d: string) => new Date(`${d}T00:00`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

/** A date field that opens a month calendar: any day from today to 90 days ahead, with month arrows. */
export default function DatePicker() {
  const { date, now } = useStore();
  const [view, setView] = useState(monthKey(date));
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) trigger.current?.focus();
  };
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", away);
    box.current?.querySelector<HTMLElement>("[aria-pressed=true]")?.focus(); // keyboard users land on the chosen day
    return () => document.removeEventListener("mousedown", away);
  }, [open]);
  const today = localDate(now);
  const last = addDays(today, WINDOW_DAYS);

  const [y, m] = view.split("-").map(Number);
  const first = new Date(y, m - 1, 1);
  const lead = (first.getDay() + 6) % 7; // Monday-first grid
  const count = new Date(y, m, 0).getDate();
  const cells = [...Array<null>(lead).fill(null), ...Array.from({ length: count }, (_, i) => `${view}-${pad(i + 1)}`)];

  const arrow = "grid size-11 place-items-center rounded-lg border-2 border-slate-400 font-bold hover:border-accent disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-400";
  return (
    <div ref={box} className="relative inline-block" onKeyDown={(e) => e.key === "Escape" && open && close()}>
      <span id="date-label" className="mb-1.5 block font-bold text-[15px]">Choose a date</span>
      <button
        ref={trigger}
        id="date-trigger"
        type="button"
        aria-expanded={open}
        aria-controls="date-panel"
        aria-describedby="date-label"
        onClick={() => { setView(monthKey(date)); setOpen(!open); }}
        className="flex min-h-12 w-full min-w-72 items-center justify-between gap-3 rounded-xl border-[1.5px] border-slate-400 bg-surface px-4 font-semibold hover:border-accent"
      >
        <span><span aria-hidden>📅 </span>{longDate(date)}{date === today ? " (today)" : ""}</span>
        <span aria-hidden>{open ? "▴" : "▾"}</span>
      </button>
      {open && (
    <div id="date-panel" role="group" aria-label="Calendar" className="absolute left-0 z-30 mt-2 w-[min(22rem,calc(100vw-2rem))] space-y-3 rounded-xl border-2 border-accent bg-surface p-4 shadow-lg">
      <div className="flex items-center justify-between gap-2">
        <button type="button" aria-label="Previous month" className={arrow} disabled={view <= monthKey(today)} onClick={() => setView(shiftMonth(view, -1))}>‹</button>
        <h2 className="text-xl" aria-live="polite">{first.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</h2>
        <button type="button" aria-label="Next month" className={arrow} disabled={view >= monthKey(last)} onClick={() => setView(shiftMonth(view, 1))}>›</button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEK.map((w) => <span key={w} className="py-1 text-sm font-bold text-slate-600">{w}</span>)}
        {cells.map((d, i) =>
          d === null ? (
            <span key={`b${i}`} />
          ) : (
            <button
              key={d}
              type="button"
              data-date={d}
              aria-label={longDate(d) + (d === today ? ", today" : "")}
              aria-pressed={d === date}
              disabled={d < today || d > last}
              onClick={() => { actions.setDate(d); close(); }}
              className={`grid min-h-11 place-items-center rounded-lg border-2 font-bold tabular-nums disabled:cursor-not-allowed disabled:border-transparent disabled:text-slate-400 ${
                d === date ? "border-accent bg-accent text-on-accent"
                : d === today ? "border-accent bg-accent-tint text-accent"
                : "border-transparent hover:border-accent"
              }`}
            >
              {Number(d.slice(8))}
            </button>
          ),
        )}
      </div>
      <p className="text-sm text-slate-600">You can book up to {WINDOW_DAYS} days ahead.</p>
    </div>
      )}
    </div>
  );
}
