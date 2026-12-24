"use client";
import { actions, useStore } from "@/lib/store";
import { addDays, localDate } from "@/lib/slots";

const fmt = (d: string) =>
  new Date(`${d}T00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });

export default function DatePicker() {
  const { date, now } = useStore();
  const today = localDate(now);
  return (
    <div role="group" aria-label="Choose date" className="flex gap-2 overflow-x-auto pb-1">
      {Array.from({ length: 7 }, (_, i) => addDays(today, i)).map((d) => (
        <button
          key={d}
          onClick={() => actions.setDate(d)}
          aria-pressed={d === date}
          className={`min-h-12 shrink-0 rounded-lg border-2 px-3.5 font-bold ${
            d === date ? "border-accent bg-accent text-white" : "border-slate-400 bg-white hover:border-accent"
          }`}
        >
          {fmt(d)}
        </button>
      ))}
    </div>
  );
}
