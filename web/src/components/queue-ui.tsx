"use client";
import { useState } from "react";
import type { Result } from "@/lib/booking";
import { tokenLabel } from "@/lib/queue";
import type { DoctorStatus, Token } from "@/lib/types";

// Status is never colour alone: every badge carries an icon and a text label.
const STATUS: Record<DoctorStatus, { icon: string; label: string; cls: string }> = {
  AVAILABLE: { icon: "✔", label: "Available", cls: "bg-emerald-100 text-emerald-900" },
  IN_CONSULTATION: { icon: "●", label: "In consultation", cls: "bg-sky-100 text-sky-900" },
  BREAK: { icon: "⏸", label: "On break", cls: "bg-amber-100 text-amber-900" },
  EMERGENCY: { icon: "⚠", label: "Emergency", cls: "bg-red-100 text-red-900" },
  OFF: { icon: "⏻", label: "Off", cls: "bg-slate-200 text-slate-700" },
};

export const statusLabel = (s: DoctorStatus) => STATUS[s].label;

export function StatusBadge({ status, big }: { status: DoctorStatus; big?: boolean }) {
  const m = STATUS[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-medium ${big ? "text-lg px-4 py-1" : "text-xs"} ${m.cls}`}>
      <span aria-hidden>{m.icon}</span>
      {m.label}
    </span>
  );
}

export function TokenLine({ t, extra }: { t: Token; extra?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
      <span className="font-mono font-semibold w-10">{tokenLabel(t)}</span>
      <span>{t.patientName}</span>
      {t.type === "EMERGENCY" && <span className="rounded bg-red-100 px-1.5 text-xs text-red-900">⚠ Emergency</span>}
      {t.allergies && <span className="rounded bg-amber-100 px-1.5 text-xs text-amber-900">⚠ Allergy: {t.allergies}</span>}
      {t.reason && <span className="text-slate-600">{t.reason}</span>}
      {extra}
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

export const btn = "rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm hover:border-teal-600 disabled:opacity-40 disabled:cursor-not-allowed";
export const btnPrimary = "rounded-lg bg-teal-700 px-3 py-1.5 text-sm text-white hover:bg-teal-800 disabled:opacity-40 disabled:cursor-not-allowed";
export const mmss = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
