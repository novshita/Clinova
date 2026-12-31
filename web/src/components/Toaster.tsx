"use client";
import { actions, useStore } from "@/lib/store";

/** Short-lived pop-ups for new notifications. The inbox keeps the full history. */
export default function Toaster() {
  const toasts = useStore((s) => s.toasts);
  return (
    <div role="status" aria-live="polite" className="fixed bottom-4 right-4 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2">
      {toasts.map((t) => (
        <div key={t.id} className="rounded-xl border-2 border-accent bg-surface p-3.5 shadow-lg">
          <div className="flex items-start justify-between gap-2">
            <p className="font-semibold text-sm">{t.title}</p>
            <button aria-label="Dismiss" className="grid size-11 place-items-center rounded-lg border-[1.5px] border-slate-300 text-slate-900" onClick={() => actions.dismissToast(t.id)}>✕</button>
          </div>
          <p className="text-sm text-slate-700">{t.body}</p>
        </div>
      ))}
    </div>
  );
}
