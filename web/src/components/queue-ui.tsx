"use client";
import { useState } from "react";
import type { Result } from "@/lib/booking";
import { tokenLabel } from "@/lib/queue";
import { ageFrom } from "@/lib/profile";
import { useStore } from "@/lib/store";
import type { DoctorStatus, Token } from "@/lib/types";

// Status is never colour alone: every badge carries an icon and a text label.
const STATUS: Record<DoctorStatus, { icon: string; label: string; cls: string }> = {
  AVAILABLE: { icon: "✔", label: "Available", cls: "chip-done" },
  IN_CONSULTATION: { icon: "●", label: "In consultation", cls: "chip-consult" },
  BREAK: { icon: "⏸", label: "On break", cls: "chip-wait" },
  EMERGENCY: { icon: "⚠", label: "Emergency", cls: "chip-emerg" },
  OFF: { icon: "⏻", label: "Off", cls: "chip-skip" },
};

export const statusLabel = (s: DoctorStatus) => STATUS[s].label;

export function StatusBadge({ status, big }: { status: DoctorStatus; big?: boolean }) {
  const m = STATUS[status];
  return (
    <span className={`chip ${big ? "!min-h-10 !text-lg !px-4" : ""} ${m.cls}`}>
      <span aria-hidden>{m.icon}</span>
      {m.label}
    </span>
  );
}

const TOKEN_CHIP: Record<string, [cls: string, icon: string, label: string]> = {
  WAITING: ["chip-wait", "◷", "Waiting"],
  CALLED: ["chip-called", "◉", "Called"],
  IN_CONSULTATION: ["chip-consult", "●", "In consultation"],
  COMPLETED: ["chip-done", "✔", "Done"],
  SKIPPED: ["chip-skip", "⏭", "Skipped"],
  NO_SHOW: ["chip-skip", "⏭", "No-show"],
  CANCELLED: ["chip-skip", "✕", "Cancelled"],
};

/** The token stub: one ticket shape on every screen. Status shows as colour, word and icon. */
export function TokenLine({ t, extra }: { t: Token; extra?: React.ReactNode }) {
  // staff screens only (never the waiting-room TV): age, gender and blood group from the patient's profile
  const p = useStore((s) => (t.patientId ? s.data?.profiles[t.patientId] : undefined));
  const now = useStore((s) => s.now);
  const age = p ? ageFrom(p.dob, now) : null;
  const facts = [age === null ? "" : `${age} y`, p?.gender, p?.bloodGroup && `Blood ${p.bloodGroup}`].filter(Boolean).join(" · ");
  const emerg = t.type === "EMERGENCY";
  const [cls, icon, label] = TOKEN_CHIP[t.status] ?? TOKEN_CHIP.WAITING;
  const tone = emerg ? "stub-emerg" : t.status === "CALLED" ? "stub-called" : t.status === "SKIPPED" ? "stub-skip" : "";
  return (
    <div className={`stub ${tone}`}>
      <span className="stub-num">{tokenLabel(t)}</span>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 px-3.5 py-2.5 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <span className="font-bold text-base">{t.patientName}</span>
          <span className="flex flex-wrap items-center gap-1.5">
            {emerg && <span className="chip chip-emerg"><span aria-hidden>⚠</span>Emergency</span>}
            <span className={`chip ${cls}`}><span aria-hidden>{icon}</span>{label}</span>
          </span>
        </div>
        {(t.reason || t.allergies) && (
          <p className="text-slate-600">
            {t.reason}
            {t.allergies && <span className="ml-2 font-semibold text-amber-900">⚠ Allergy: {t.allergies}</span>}
          </p>
        )}
        {facts && <p className="font-semibold">{facts}</p>}
        {extra && <div className="flex flex-wrap items-center gap-2">{extra}</div>}
      </div>
    </div>
  );
}

/** Runs an action and keeps its error message (if any) for display. */
export function useRun() {
  const [error, setError] = useState("");
  const run = async <T extends object>(p: Promise<Result<T>>) => {
    const r = await p;
    setError(r.ok ? "" : r.message);
    return r;
  };
  const alert = error ? (
    <p role="alert" className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-800">{error}</p>
  ) : null;
  return { run, alert };
}

export const btn = "btn btn-secondary";
export const btnPrimary = "btn btn-primary";
export const btnQuiet = "btn btn-quiet";
export const btnDanger = "btn btn-danger";
export const mmss = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
